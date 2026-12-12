-- Phase 6: close the badge-forgery hole, cap the AI spend, and stop three
-- anonymous reports from silently hiding a competitor's room.
--
-- Everything is additive. Before this file the app keeps working: the two
-- verification functions of 0005 are simply replaced here by gated versions.

-- ---------------------------------------------------------------- server gate
-- Only Zwi's own server may create or confirm a verification code. The server
-- holds a random secret in its hosting environment (ZWI_VERIFICATION_SECRET)
-- and sends it with every call; this table stores only its SHA-256, and no
-- client can read it.
create table if not exists public.server_credentials (
  name text primary key,
  value_hash text not null check (value_hash ~ '^[a-f0-9]{64}$'),
  created_at timestamptz not null default now()
);
alter table public.server_credentials enable row level security;
revoke all on public.server_credentials from anon, authenticated;
grant all on public.server_credentials to service_role;

insert into public.server_credentials (name, value_hash)
values ('verification', '636ef8993b87ae5f9f89b286e818b3426eca7e8df349b827cfc89a8895699744')
on conflict (name) do update set value_hash = excluded.value_hash;

create or replace function public.zwi_server_ok(p_name text, p_secret text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.server_credentials c
     where c.name = p_name
       and c.value_hash = encode(sha256(convert_to(coalesce(p_secret, ''), 'UTF8')), 'hex')
  )
$$;
revoke execute on function public.zwi_server_ok(text, text) from public, anon, authenticated;

-- The ungated versions of 0005 are dropped outright, so no client can reach a
-- permissive copy of them.
drop function if exists public.zwi_verification_request(text, text, text, timestamptz);
drop function if exists public.zwi_verification_cancel();
drop function if exists public.zwi_verification_confirm(text);

-- Members may still *call* these (the server passes their own JWT, which is how
-- auth.uid() knows whose badge it is), but without the server secret every call
-- comes back 'forbidden' — no membership, no email, no badge.
create or replace function public.zwi_verification_request(
  p_secret text,
  p_domain text,
  p_kind text,
  p_code_hash text,
  p_expires_at timestamptz
) returns text
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  recent integer;
begin
  if uid is null then return 'not_authenticated'; end if;
  if not public.zwi_server_ok('verification', p_secret) then return 'forbidden'; end if;
  if p_kind is null or p_kind not in ('student', 'work') then return 'invalid'; end if;
  if p_domain is null or char_length(lower(p_domain)) < 3 or char_length(p_domain) > 120 then
    return 'invalid';
  end if;
  if p_code_hash is null or p_code_hash !~ '^[a-f0-9]{64}$' then return 'invalid'; end if;
  if p_expires_at is null
     or p_expires_at <= now()
     or p_expires_at > now() + interval '20 minutes' then
    return 'invalid';
  end if;

  -- Codes live 15 minutes; a day of history is plenty to keep.
  delete from public.verification_codes
   where user_id = uid and created_at < now() - interval '1 day';

  select count(*) into recent
    from public.verification_codes
   where user_id = uid and created_at > now() - interval '1 hour';
  if recent >= 5 then return 'rate_limited'; end if;

  update public.verification_codes
     set consumed_at = now()
   where user_id = uid and consumed_at is null;

  insert into public.verification_codes (user_id, email_domain, kind, code_hash, expires_at)
  values (uid, lower(p_domain), p_kind, lower(p_code_hash), p_expires_at);

  return 'ok';
end $$;
revoke execute on function public.zwi_verification_request(text, text, text, text, timestamptz)
  from public, anon;
grant execute on function public.zwi_verification_request(text, text, text, text, timestamptz)
  to authenticated, service_role;

create or replace function public.zwi_verification_cancel(p_secret text)
returns text
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid();
begin
  if uid is null then return 'not_authenticated'; end if;
  if not public.zwi_server_ok('verification', p_secret) then return 'forbidden'; end if;
  update public.verification_codes set consumed_at = now()
   where user_id = uid and consumed_at is null;
  return 'ok';
end $$;
revoke execute on function public.zwi_verification_cancel(text) from public, anon;
grant execute on function public.zwi_verification_cancel(text) to authenticated, service_role;

create or replace function public.zwi_verification_confirm(p_secret text, p_code_hash text)
returns text
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  pending public.verification_codes;
begin
  if uid is null then return 'not_authenticated'; end if;
  if not public.zwi_server_ok('verification', p_secret) then return 'forbidden'; end if;
  if p_code_hash is null then return 'invalid'; end if;

  select * into pending
    from public.verification_codes
   where user_id = uid and consumed_at is null
   order by created_at desc
   limit 1;

  if not found or pending.expires_at <= now() then return 'expired'; end if;
  if pending.attempts >= 5 then
    update public.verification_codes set consumed_at = now() where id = pending.id;
    return 'too_many';
  end if;

  update public.verification_codes
     set attempts = attempts + 1
   where id = pending.id;

  if lower(p_code_hash) <> pending.code_hash then return 'invalid'; end if;

  update public.verification_codes
     set consumed_at = now(), attempts = pending.attempts + 1
   where id = pending.id;

  perform set_config('zwi.verify', 'on', true);
  update public.profiles
     set verified_type = pending.kind,
         verified_org = pending.email_domain,
         verified_at = now()
   where id = uid;

  return 'ok';
end $$;
revoke execute on function public.zwi_verification_confirm(text, text) from public, anon;
grant execute on function public.zwi_verification_confirm(text, text) to authenticated, service_role;

-- ------------------------------------------------------------------- AI quota
-- Ten AI calls an hour per member, so one account cannot run up the bill.
-- Every call records itself in a table no client can read.
create table if not exists public.ai_usage (
  id bigserial primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
create index if not exists ai_usage_user_idx on public.ai_usage (user_id, created_at desc);
alter table public.ai_usage enable row level security;
revoke all on public.ai_usage from anon, authenticated;
grant all on public.ai_usage to service_role;

create or replace function public.zwi_ai_take(
  p_limit integer default 10,
  p_window interval default '1 hour'
) returns boolean
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  used integer;
begin
  if uid is null then return false; end if;
  -- Housekeeping: nothing older than two days is needed for any window.
  delete from public.ai_usage where created_at < now() - interval '2 days';
  select count(*) into used
    from public.ai_usage
   where user_id = uid and created_at > now() - coalesce(p_window, interval '1 hour');
  if used >= coalesce(p_limit, 10) then return false; end if;
  insert into public.ai_usage (user_id) values (uid);
  return true;
end $$;
revoke execute on function public.zwi_ai_take(integer, interval) from public, anon;
grant execute on function public.zwi_ai_take(integer, interval) to authenticated, service_role;

-- ------------------------------------------------------- reports stay visible
-- Three reports used to hide a room automatically, which let anyone take a
-- competitor down. Now a report only raises the count the operator sees; the
-- room stays up until an admin hides it in /admin.
create or replace function public.reports_after_insert()
returns trigger language plpgsql security definer set search_path = public as $$
declare _count integer;
begin
  if new.listing_id is not null then
    select count(*) into _count from public.reports where listing_id = new.listing_id;
    perform set_config('app.system', 'on', true);
    update public.listings
      set report_count = _count
      where id = new.listing_id;
    perform set_config('app.system', 'off', true);
  end if;
  return new;
end $$;
revoke execute on function public.reports_after_insert() from public, anon, authenticated;
