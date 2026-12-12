-- Phase 4: Zwi covers all of Germany, not only Berlin.
-- Every room now carries a city. Existing rows were Berlin-only, so the column
-- starts with that default and every saved search without a city means "all of
-- Germany" (null), which is what the search screen sends when no city is picked.
--
-- Everything is additive. The app keeps working without this file: the search
-- page falls back to reading Berlin rooms, saved searches save without a city
-- and the mail doesn't mention one.

alter table public.listings
  add column if not exists city text not null default 'Berlin'
    check (char_length(city) between 1 and 60);

-- The search page filters on the city together with the status it always asks
-- for, newest first.
create index if not exists listings_city_idx
  on public.listings (city, status, created_at desc);

alter table public.saved_alerts
  add column if not exists city text
    check (city is null or char_length(city) between 1 and 60);
