-- Phase 20: the launch event counts the hosts who *received* the passes, not
-- the taps that spent them.
--
-- Until now "the first 30 hosts" was counted from `featured_passes` — one row
-- per pass actually used. A host who joined the event but had not yet spent a
-- pass did not take a seat, and the board could still say 30 places were open
-- after 30 hosts had joined. This migration gives the event its own roster.
--
--   1. `featured_launch_claims` — one row per host given the two free passes,
--      with how they came in (posted a room, received one from the operator,
--      or spent a pass while an older database had no claim for them).
--   2. A claim is granted automatically, once, while a seat is open and the
--      event runs: when a host publishes their own room (`listings` insert
--      trigger) and when the operator hands a room over on `/admin`
--      (`admin_transfer_listing_ownership`).
--   3. Operator and internal accounts stay outside the event: anyone with the
--      admin role, and any `haewon…` address (the Zwi Partner proxy account
--      and the operator's own test logins).
--   4. `zwi_launch_boost_status()` reports `hosts_claimed` from the roster and
--      tells the caller whether they are on it (`mine_claimed`).
--   5. `use_launch_boost_pass()` only spends a pass for a claimed host; a host
--      whose seat is already taken keeps the passes they were given, a new
--      host cannot take a 31st seat.
--   6. Hosts who already had a live room when this ran are written into the
--      roster once, so the December hosts who are already on the board count.
--
-- Additive and safe to run twice.

-- --------------------------------------------------------------- the roster
create table if not exists public.featured_launch_claims (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  granted_at timestamptz not null default now(),
  source text not null default 'post' check (source in ('post', 'transfer', 'pass', 'backfill'))
);
create index if not exists featured_launch_claims_granted_idx
  on public.featured_launch_claims (granted_at);

alter table public.featured_launch_claims enable row level security;
-- No policy and no grant: the roster is read only through the functions below,
-- which run as the owner, so no member can count, add or remove a seat.
revoke all on public.featured_launch_claims from public, anon, authenticated;
grant all on public.featured_launch_claims to service_role;

-- --------------------------------------------------------------- who is out
-- The operator's own logins and the proxy account that posts rooms for people
-- outside Zwi are never one of the 30 hosts. The check reads `auth.users`, so
-- it stays a definer function and is never callable from the browser.
create or replace function public.zwi_launch_host_excluded(p_user_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select p_user_id is null
      or public.has_role(p_user_id, 'admin')
      or exists (
        select 1 from auth.users u
         where u.id = p_user_id
           and lower(u.email) like 'haewon%'
      );
$$;
revoke execute on function public.zwi_launch_host_excluded(uuid) from public, anon, authenticated;
grant execute on function public.zwi_launch_host_excluded(uuid) to service_role;

-- --------------------------------------------------------------- a new claim
-- True when the host holds a seat, including one they already held. A seat is
-- handed out only while fewer than 30 are taken and the event still runs; once
-- the roster is full, a later host gets false and keeps posting without passes.
create or replace function public.zwi_launch_claim_host(p_user_id uuid, p_source text default 'post')
returns boolean language plpgsql security definer set search_path = public as $$
declare
  v_taken integer;
  v_source text := case
    when p_source in ('post', 'transfer', 'pass', 'backfill') then p_source
    else 'post'
  end;
begin
  if p_user_id is null then
    return false;
  end if;
  if exists (select 1 from public.featured_launch_claims c where c.user_id = p_user_id) then
    return true;
  end if;
  if public.zwi_launch_host_excluded(p_user_id) then
    return false;
  end if;
  if now() > timestamptz '2026-12-31 23:59:59+01' then
    return false;
  end if;

  -- Two inserts racing for seat 30 are serialised, so the roster never holds 31.
  perform pg_advisory_xact_lock(hashtext('zwi_launch_claims'));
  select count(*) into v_taken from public.featured_launch_claims;
  if v_taken >= 30 then
    return false;
  end if;

  insert into public.featured_launch_claims (user_id, source)
  values (p_user_id, v_source)
  on conflict (user_id) do nothing;
  return true;
end $$;
revoke execute on function public.zwi_launch_claim_host(uuid, text) from public, anon, authenticated;
grant execute on function public.zwi_launch_claim_host(uuid, text) to service_role;

-- A host who publishes their own room joins the event by doing so. The trigger
-- never blocks the insert: a claim that fails still leaves the room live.
create or replace function public.listings_launch_claim()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  begin
    perform public.zwi_launch_claim_host(new.owner_id, 'post');
  exception when others then
    null;
  end;
  return new;
end $$;
revoke execute on function public.listings_launch_claim() from public, anon, authenticated;
drop trigger if exists listings_launch_claim_trg on public.listings;
create trigger listings_launch_claim_trg after insert on public.listings
  for each row execute function public.listings_launch_claim();

-- --------------------------------------------------------------- status
-- What `/`, `/post`, `/account` and the city pages show: how many of the 30
-- host places are taken, whether the viewer holds one, and how many passes
-- they have left (nulls while signed out).
create or replace function public.zwi_launch_boost_status()
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'host_limit', 30,
    'hosts_claimed', (select count(*) from public.featured_launch_claims),
    'per_host', 2,
    'mine_claimed', case
      when auth.uid() is null then null
      else exists (select 1 from public.featured_launch_claims c where c.user_id = auth.uid())
    end,
    'mine_excluded', case
      when auth.uid() is null then null
      else public.zwi_launch_host_excluded(auth.uid())
    end,
    'mine_used', case
      when auth.uid() is null then null
      else (
        select count(*) from public.featured_passes p
         where p.source = 'launch' and p.user_id = auth.uid()
      )
    end
  );
$$;
revoke execute on function public.zwi_launch_boost_status() from public;
grant execute on function public.zwi_launch_boost_status()
  to anon, authenticated, service_role;

-- --------------------------------------------------------------- spend a pass
-- One tap on one of the host's own rooms: +7 days on top of whatever boost the
-- room already has, while the host holds a seat and has a pass left. A seat
-- already taken survives the roster filling up; a host with no seat gets one
-- here only if a seat is still open. Operator accounts are outside the event.
create or replace function public.use_launch_boost_pass(p_listing_id uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_owner uuid;
  v_until timestamptz;
  v_used integer;
  v_hosts integer;
  v_new timestamptz;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'reason', 'signin');
  end if;
  perform pg_advisory_xact_lock(hashtext('zwi_launch_boost_pass'));

  select l.owner_id, l.featured_until into v_owner, v_until
    from public.listings l where l.id = p_listing_id for update;
  if not found then
    return jsonb_build_object('ok', false, 'reason', 'not_found');
  end if;
  if v_owner <> v_uid then
    return jsonb_build_object('ok', false, 'reason', 'not_owner');
  end if;

  if not exists (select 1 from public.featured_launch_claims c where c.user_id = v_uid) then
    if not public.zwi_launch_claim_host(v_uid, 'pass') then
      select count(*) into v_hosts from public.featured_launch_claims;
      return jsonb_build_object(
        'ok', false,
        'reason', case when public.zwi_launch_host_excluded(v_uid) then 'internal' else 'sold_out' end,
        'hosts_claimed', v_hosts,
        'host_limit', 30
      );
    end if;
  end if;

  select count(*) into v_used
    from public.featured_passes p
   where p.source = 'launch' and p.user_id = v_uid;
  if v_used >= 2 then
    return jsonb_build_object('ok', false, 'reason', 'used_all',
                              'mine_used', v_used, 'per_host', 2);
  end if;

  v_new := greatest(coalesce(v_until, now()), now()) + interval '7 days';

  insert into public.featured_passes (listing_id, user_id, days, source, featured_until)
  values (p_listing_id, v_uid, 7, 'launch', v_new);

  update public.listings
     set featured_until = v_new,
         featured_granted_via = 'launch'
   where id = p_listing_id;

  select count(*) into v_hosts from public.featured_launch_claims;

  return jsonb_build_object('ok', true,
    'featured_until', v_new,
    'mine_used', v_used + 1,
    'mine_claimed', true,
    'per_host', 2,
    'hosts_claimed', v_hosts,
    'host_limit', 30);
end $$;
revoke execute on function public.use_launch_boost_pass(uuid) from public, anon;
grant execute on function public.use_launch_boost_pass(uuid) to authenticated, service_role;

-- ------------------------------------------------------- handed-over rooms
-- The operator's transfer on `/admin` now also puts the new owner on the roster:
-- a host who received a room this way is a December host like any other. The
-- rest of the function (the guard bypass, clearing the outside contact, moving
-- the conversations) is unchanged from migration 0015.
create or replace function public.admin_transfer_listing_ownership(
  p_listing_id uuid,
  p_new_owner_id uuid,
  p_clear_external_contact boolean default true
)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  previous_owner uuid;
  previous_contact text;
  wanted_contact boolean := coalesce(p_clear_external_contact, true);
  moved integer := 0;
  claimed boolean := false;
begin
  if not public.has_role(auth.uid(), 'admin') then
    raise exception 'Not allowed' using errcode = 'insufficient_privilege';
  end if;

  select owner_id, external_contact into previous_owner, previous_contact
  from public.listings where id = p_listing_id;
  if previous_owner is null then
    raise exception 'Listing not found' using errcode = 'no_data_found';
  end if;

  if not exists (select 1 from public.profiles where id = p_new_owner_id) then
    raise exception 'The new owner has no profile yet' using errcode = 'no_data_found';
  end if;

  if previous_owner = p_new_owner_id then
    raise exception 'This room already belongs to that person' using errcode = 'check_violation';
  end if;

  perform set_config('app.system', 'on', true);

  update public.listings
     set owner_id = p_new_owner_id,
         external_contact = case when wanted_contact then null else external_contact end
   where id = p_listing_id;

  update public.conversations
     set owner_id = p_new_owner_id
   where listing_id = p_listing_id
     and owner_id = previous_owner;
  get diagnostics moved = row_count;

  claimed := public.zwi_launch_claim_host(p_new_owner_id, 'transfer');

  return jsonb_build_object(
    'ok', true,
    'listing_id', p_listing_id,
    'previous_owner_id', previous_owner,
    'new_owner_id', p_new_owner_id,
    'external_contact_cleared', wanted_contact and previous_contact is not null,
    'conversations_moved', moved,
    'launch_claim', claimed
  );
end $$;
revoke execute on function public.admin_transfer_listing_ownership(uuid, uuid, boolean)
  from public, anon;
grant execute on function public.admin_transfer_listing_ownership(uuid, uuid, boolean)
  to authenticated, service_role;

-- --------------------------------------------------------------- backfill
-- Hosts who already had a room on the board when the roster arrived take their
-- seat now, earliest listing first, capped at the 30. Operator and internal
-- accounts are filtered out by `zwi_launch_host_excluded`.
insert into public.featured_launch_claims (user_id, granted_at, source)
select l.owner_id, min(l.created_at), 'backfill'
  from public.listings l
 where l.status in ('active', 'rented')
   and l.created_at <= timestamptz '2026-12-31 23:59:59+01'
   and not public.zwi_launch_host_excluded(l.owner_id)
 group by l.owner_id
 order by min(l.created_at)
 limit 30
on conflict (user_id) do nothing;
