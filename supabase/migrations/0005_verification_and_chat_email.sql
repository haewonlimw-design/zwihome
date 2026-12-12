-- Phase 5: verified student/work badges and chat email notifications.
--
-- Everything is additive and the app keeps working without this file: the
-- account page hides the verification card, no badge is shown and chat emails
-- are simply not sent.
--
-- Two things are kept away from members on purpose:
--   * the 6-digit codes: public.verification_codes has no policy at all, so
--     neither `anon` nor `authenticated` can read or write it. The two
--     SECURITY DEFINER functions below are the only door, and they never return
--     a code, only a status.
--   * the verification fields on public.profiles: members may update their own
--     profile row (that is how the display name is saved), so a trigger blocks
--     every change of verified_type / verified_org / verified_at that does not
--     come from the confirmation function.

-- Public badge fields. The raw email address is never stored on the public
-- profile: only the institution/company domain, which is what the badge shows.
alter table public.profiles
  add column if not exists verified_type text not null default 'none'
    check (verified_type in ('none', 'student', 'work')),
  add column if not exists verified_org text
    check (verified_org is null or char_length(verified_org) between 1 and 120),
  add column if not exists verified_at timestamptz,
  add column if not exists chat_email_notifications boolean not null default true;

comment on column public.profiles.verified_type is
  'Public badge: none | student | work. Set only by zwi_verification_confirm().';
comment on column public.profiles.verified_org is
  'The verified email domain (e.g. hfm-berlin.de). The address itself is never public.';
comment on column public.profiles.chat_email_notifications is
  'Whether a new chat message also sends one email to this member.';

-- Members may edit their own profile row; these three columns are not theirs.
create or replace function public.zwi_profiles_guard_verification()
returns trigger language plpgsql as $$
begin
  if coalesce(current_setting('zwi.verify', true), '') = 'on' then
    return new;
  end if;
  if new.verified_type is distinct from old.verified_type
     or new.verified_org is distinct from old.verified_org
     or new.verified_at is distinct from old.verified_at then
    raise exception 'verified_type, verified_org and verified_at are managed by Zwi'
      using errcode = '42501';
  end if;
  return new;
end $$;
revoke execute on function public.zwi_profiles_guard_verification() from public, anon, authenticated;

drop trigger if exists zwi_profiles_guard_verification_trg on public.profiles;
create trigger zwi_profiles_guard_verification_trg before update on public.profiles
  for each row execute function public.zwi_profiles_guard_verification();

-- One row per requested code. Only the hash is stored, never the code itself.
create table if not exists public.verification_codes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  email_domain text not null check (char_length(email_domain) between 3 and 120),
  kind text not null check (kind in ('student', 'work')),
  code_hash text not null check (code_hash ~ '^[a-f0-9]{64}$'),
  attempts integer not null default 0,
  expires_at timestamptz not null,
  consumed_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists verification_codes_user_idx
  on public.verification_codes (user_id, created_at desc);

alter table public.verification_codes enable row level security;
-- No policy on purpose: nothing but the functions below reaches this table.
revoke all on public.verification_codes from anon, authenticated;
grant all on public.verification_codes to service_role;

-- Writes a pending code for the signed-in member.
-- Returns: 'ok' | 'rate_limited' | 'not_authenticated' | 'invalid'
create or replace function public.zwi_verification_request(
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

  select count(*) into recent
    from public.verification_codes
   where user_id = uid and created_at > now() - interval '1 hour';
  if recent >= 5 then return 'rate_limited'; end if;

  -- Only the newest code counts, so an older one cannot be confirmed later.
  update public.verification_codes
     set consumed_at = now()
   where user_id = uid and consumed_at is null;

  insert into public.verification_codes (user_id, email_domain, kind, code_hash, expires_at)
  values (uid, lower(p_domain), p_kind, lower(p_code_hash), p_expires_at);

  return 'ok';
end $$;
revoke execute on function public.zwi_verification_request(text, text, text, timestamptz)
  from public, anon;
grant execute on function public.zwi_verification_request(text, text, text, timestamptz)
  to authenticated;

-- Forgets the pending code (used when the mail could not be sent).
create or replace function public.zwi_verification_cancel()
returns void
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid();
begin
  if uid is null then return; end if;
  update public.verification_codes
     set consumed_at = now()
   where user_id = uid and consumed_at is null;
end $$;
revoke execute on function public.zwi_verification_cancel() from public, anon;
grant execute on function public.zwi_verification_cancel() to authenticated;

-- Checks the code and, when it matches, writes the badge onto the profile.
-- Returns: 'ok' | 'invalid' | 'expired' | 'too_many' | 'not_authenticated'
create or replace function public.zwi_verification_confirm(p_code_hash text)
returns text
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  pending public.verification_codes;
begin
  if uid is null then return 'not_authenticated'; end if;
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

  -- The guard trigger lets this one update through.
  perform set_config('zwi.verify', 'on', true);
  update public.profiles
     set verified_type = pending.kind,
         verified_org = pending.email_domain,
         verified_at = now()
   where id = uid;

  return 'ok';
end $$;
revoke execute on function public.zwi_verification_confirm(text) from public, anon;
grant execute on function public.zwi_verification_confirm(text) to authenticated;

-- One row per chat email actually handed to the mail provider. Also the
-- throttle: at most one email per conversation and recipient every 10 minutes.
create table if not exists public.chat_email_log (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  recipient_id uuid not null references public.profiles(id) on delete cascade,
  message_id uuid not null unique references public.messages(id) on delete cascade,
  status text not null default 'sent' check (status in ('sent', 'failed', 'skipped')),
  error text,
  created_at timestamptz not null default now()
);
create index if not exists chat_email_log_recent_idx
  on public.chat_email_log (conversation_id, recipient_id, created_at desc);

alter table public.chat_email_log enable row level security;
-- Written by the server (service role) only; never read by the app.
revoke all on public.chat_email_log from anon, authenticated;
grant all on public.chat_email_log to service_role;
