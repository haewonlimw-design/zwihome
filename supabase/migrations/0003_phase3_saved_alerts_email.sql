-- Phase 3: saved-search email alerts.
-- A saved search now remembers every filter of the search screen (rent range and
-- type, deposit, furnished, room type, board scope) instead of only dates,
-- district, a rent ceiling and Anmeldung; and every email that went out is
-- logged, so a room is never announced twice to the same search.
--
-- Everything is additive. The app keeps working without this file: the search
-- page falls back to the older columns and delivery is skipped, but emails only
-- start once this migration and the email keys are in place.

-- more of the search screen's filters on a saved search
alter table public.saved_alerts
  add column if not exists min_rent integer check (min_rent between 0 and 20000),
  add column if not exists rent_type text not null default 'warm' check (rent_type in ('warm','kalt')),
  add column if not exists deposit integer check (deposit between 0 and 100000000),
  add column if not exists furnished boolean not null default false,
  add column if not exists room_type text check (room_type in ('wg','studio','flat')),
  add column if not exists scope text not null default 'all' check (scope in ('all','language')),
  add column if not exists last_notified_at timestamptz;

-- which emails went out: one row per (saved search, room), so retries and the
-- cron sweep can run as often as they like without double-sending
create table if not exists public.alert_deliveries (
  id uuid primary key default gen_random_uuid(),
  alert_id uuid not null references public.saved_alerts(id) on delete cascade,
  listing_id uuid not null references public.listings(id) on delete cascade,
  recipient text not null,
  status text not null default 'sent' check (status in ('sent','failed','skipped')),
  error text,
  created_at timestamptz not null default now(),
  unique (alert_id, listing_id)
);
create index if not exists alert_deliveries_listing_idx
  on public.alert_deliveries (listing_id, status);
create index if not exists alert_deliveries_created_idx
  on public.alert_deliveries (created_at desc);

-- Members may see the emails sent for their own searches; only the server
-- (service role) writes here.
grant select on public.alert_deliveries to authenticated;
grant all on public.alert_deliveries to service_role;
alter table public.alert_deliveries enable row level security;
create policy "Members read own alert emails" on public.alert_deliveries
  for select to authenticated
  using (
    exists (
      select 1 from public.saved_alerts a
      where a.id = alert_deliveries.alert_id
        and a.user_id = (select auth.uid())
    )
  );

-- The deliverability note in the account page and the operator dashboard both
-- count on a recent-ish index for the sweep.
create index if not exists saved_alerts_last_notified_idx
  on public.saved_alerts (last_notified_at);
