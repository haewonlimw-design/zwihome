-- Phase 11: a member can keep rooms in a list of their own ("찜한 방").
-- One row per (member, room); the app never reads anyone else's rows.
-- Everything here is additive and safe to run twice; the app keeps working
-- without this file (the heart then stores nothing and the account section
-- stays empty).

create table if not exists public.listing_favorites (
  user_id uuid not null references public.profiles(id) on delete cascade,
  listing_id uuid not null references public.listings(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, listing_id)
);

-- The list reads newest-saved first; the second index serves the cascade when
-- a room is deleted.
create index if not exists listing_favorites_user_created_idx
  on public.listing_favorites (user_id, created_at desc);
create index if not exists listing_favorites_listing_idx
  on public.listing_favorites (listing_id);

grant select, insert, delete on public.listing_favorites to authenticated;
grant all on public.listing_favorites to service_role;

alter table public.listing_favorites enable row level security;

drop policy if exists "Members read own favorites" on public.listing_favorites;
create policy "Members read own favorites" on public.listing_favorites
  for select to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "Members save own favorites" on public.listing_favorites;
create policy "Members save own favorites" on public.listing_favorites
  for insert to authenticated
  with check (user_id = (select auth.uid()));

drop policy if exists "Members remove own favorites" on public.listing_favorites;
create policy "Members remove own favorites" on public.listing_favorites
  for delete to authenticated
  using (user_id = (select auth.uid()));
