-- Phase 18: the launch month's Featured boost.
--
-- A room can be boosted to the top of the board for a week at €5. Paid
-- checkout is not built yet, so December's launch gives the first 30 hosts two
-- free 7-day passes each (€10 worth), one tap per pass, and a pass stacks: two
-- taps keep the room up for 14 days.
--
-- Two things are added, and one old limit is lifted:
--   1. `listings.featured_until` (+ how it was granted) — the one fact the
--      board sorts on and every card draws.
--   2. `featured_passes` — one row per pass actually used, the only place the
--      "first 30 hosts, two each" rule is counted. It is not readable through
--      the API; the two functions below read it as the table's owner.
--   3. The four language checks of migration 0007 still listed only ko/en/zh/de,
--      while the app has spoken twelve languages since commit 53b3916: a
--      Japanese room or a `ja` translation would have been rejected. All four
--      checks are recreated with the twelve board languages.
--
-- Additive and safe to run twice.

-- --------------------------------------------------------------- featured
alter table public.listings add column if not exists featured_until timestamptz;
alter table public.listings add column if not exists featured_granted_via text;

do $$
begin
  if not exists (
    select 1 from pg_constraint
     where conname = 'listings_featured_granted_via_check'
       and conrelid = 'public.listings'::regclass
  ) then
    alter table public.listings
      add constraint listings_featured_granted_via_check
      check (featured_granted_via is null or featured_granted_via in ('launch', 'admin'));
  end if;
end $$;

create index if not exists listings_featured_idx
  on public.listings (featured_until desc nulls last)
  where featured_until is not null;

-- ------------------------------------------------------------- languages
alter table public.listings drop constraint if exists listings_language_check;
alter table public.listings
  add constraint listings_language_check
  check (language in ('ko', 'en', 'zh', 'de', 'ja', 'es', 'fr', 'it', 'vi', 'tr', 'pt', 'hi'));

alter table public.listing_translations drop constraint if exists listing_translations_lang_check;
alter table public.listing_translations
  add constraint listing_translations_lang_check
  check (lang in ('ko', 'en', 'zh', 'de', 'ja', 'es', 'fr', 'it', 'vi', 'tr', 'pt', 'hi'));

alter table public.saved_alerts drop constraint if exists saved_alerts_language_check;
alter table public.saved_alerts
  add constraint saved_alerts_language_check
  check (language in ('ko', 'en', 'zh', 'de', 'ja', 'es', 'fr', 'it', 'vi', 'tr', 'pt', 'hi'));

alter table public.profiles drop constraint if exists profiles_language_check;
alter table public.profiles
  add constraint profiles_language_check
  check (language in ('ko', 'en', 'zh', 'de', 'ja', 'es', 'fr', 'it', 'vi', 'tr', 'pt', 'hi'));

-- New members may sign up in any of the twelve languages.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name, language)
  values (
    new.id,
    left(coalesce(
      nullif(new.raw_user_meta_data->>'display_name', ''),
      nullif(new.raw_user_meta_data->>'full_name', ''),
      nullif(new.raw_user_meta_data->>'name', ''),
      'Member'), 40),
    case when new.raw_user_meta_data->>'language'
           in ('ko','en','zh','de','ja','es','fr','it','vi','tr','pt','hi')
         then new.raw_user_meta_data->>'language' else 'en' end
  )
  on conflict (id) do nothing;
  return new;
end $$;
revoke execute on function public.handle_new_user() from public, anon, authenticated;

-- --------------------------------------------------------------- passes
create table if not exists public.featured_passes (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  days integer not null default 7 check (days between 1 and 31),
  source text not null default 'launch' check (source in ('launch', 'admin')),
  featured_until timestamptz not null,
  created_at timestamptz not null default now()
);
create index if not exists featured_passes_user_idx
  on public.featured_passes (user_id, created_at desc);
create index if not exists featured_passes_source_idx
  on public.featured_passes (source, user_id);

alter table public.featured_passes enable row level security;
-- No policy and no grant: the counters are read only through the functions
-- below, which run as the owner, so no member can count or forge passes.
revoke all on public.featured_passes from public, anon, authenticated;
grant all on public.featured_passes to service_role;

-- What the board, `/post` and `/account` show: how many of the 30 host seats
-- are taken and how many passes the caller has left (null when signed out).
create or replace function public.zwi_launch_boost_status()
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'host_limit', 30,
    'hosts_claimed', (
      select count(distinct p.user_id) from public.featured_passes p where p.source = 'launch'
    ),
    'per_host', 2,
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

-- One tap on one of the host's own rooms: +7 days on top of whatever boost the
-- room already has, while the host has a pass left and one of the 30 seats is
-- open. The advisory lock serialises two taps racing for seat 30.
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

  select count(*) into v_used
    from public.featured_passes p
   where p.source = 'launch' and p.user_id = v_uid;
  if v_used >= 2 then
    return jsonb_build_object('ok', false, 'reason', 'used_all',
                              'mine_used', v_used, 'per_host', 2);
  end if;

  if v_used = 0 then
    select count(distinct p.user_id) into v_hosts
      from public.featured_passes p where p.source = 'launch';
    if v_hosts >= 30 then
      return jsonb_build_object('ok', false, 'reason', 'sold_out', 'host_limit', 30);
    end if;
  end if;

  v_new := greatest(coalesce(v_until, now()), now()) + interval '7 days';

  insert into public.featured_passes (listing_id, user_id, days, source, featured_until)
  values (p_listing_id, v_uid, 7, 'launch', v_new);

  update public.listings
     set featured_until = v_new,
         featured_granted_via = 'launch'
   where id = p_listing_id;

  select count(distinct p.user_id) into v_hosts
    from public.featured_passes p where p.source = 'launch';

  return jsonb_build_object('ok', true,
    'featured_until', v_new,
    'mine_used', v_used + 1,
    'per_host', 2,
    'hosts_claimed', v_hosts,
    'host_limit', 30);
end $$;
revoke execute on function public.use_launch_boost_pass(uuid) from public, anon;
grant execute on function public.use_launch_boost_pass(uuid) to authenticated, service_role;

-- The operator's own switch: turn a boost on for a chosen number of days, or
-- off with 0/null. Nothing else in the app changes `featured_until` by hand.
create or replace function public.admin_set_featured(
  p_listing_id uuid,
  p_days integer default 7
) returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_days integer := coalesce(p_days, 7);
  v_until timestamptz;
begin
  if not public.has_role(auth.uid(), 'admin') then
    raise exception 'Not allowed' using errcode = 'insufficient_privilege';
  end if;

  if v_days <= 0 then
    update public.listings
       set featured_until = null,
           featured_granted_via = null
     where id = p_listing_id;
    return jsonb_build_object('ok', true, 'featured_until', null);
  end if;

  v_days := least(v_days, 90);
  update public.listings
     set featured_until = now() + (v_days || ' days')::interval,
         featured_granted_via = 'admin'
   where id = p_listing_id
   returning featured_until into v_until;

  if v_until is null then
    return jsonb_build_object('ok', false, 'reason', 'not_found');
  end if;
  return jsonb_build_object('ok', true, 'featured_until', v_until);
end $$;
revoke execute on function public.admin_set_featured(uuid, integer) from public, anon;
grant execute on function public.admin_set_featured(uuid, integer) to authenticated, service_role;
