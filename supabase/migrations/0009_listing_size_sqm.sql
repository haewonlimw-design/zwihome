-- Phase 9: a room can say how big it is. Additive and safe to run twice.

-- --------------------------------------------------------------- room size
-- Whole square metres. Rooms posted before this migration stay unknown (null),
-- and the UI simply leaves the figure out.
alter table public.listings add column if not exists size_sqm integer;

do $$
begin
  if exists (
    select 1 from pg_constraint
     where conname = 'listings_size_sqm_check'
       and conrelid = 'public.listings'::regclass
  ) then
    alter table public.listings drop constraint listings_size_sqm_check;
  end if;
  alter table public.listings
    add constraint listings_size_sqm_check
    check (size_sqm is null or (size_sqm >= 1 and size_sqm <= 1000));
end $$;
