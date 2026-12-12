-- Phase 14: how many members saved a room ("찜 N"). The count lives on the room
-- itself, so the board and the room page can show it to anyone — a visitor who
-- is not signed in included — while `listing_favorites` keeps who saved what to
-- the member who saved it. Additive and safe to run twice; without this file the
-- app keeps working and every room reads as never saved.

alter table public.listings add column if not exists favorite_count integer not null default 0;
alter table public.listings drop constraint if exists listings_favorite_count_check;
alter table public.listings
  add constraint listings_favorite_count_check check (favorite_count >= 0);

-- One save is one count, one unsave takes it back. Security definer because the
-- member saving a room does not own the room and may not update it; the trigger
-- only moves the counter. Doing the arithmetic in the database keeps two readers
-- saving at the same time from overwriting each other.
create or replace function public.zwi_favorite_count() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    update public.listings
       set favorite_count = favorite_count + 1
     where id = new.listing_id;
    return new;
  end if;
  if tg_op = 'DELETE' then
    update public.listings
       set favorite_count = greatest(favorite_count - 1, 0)
     where id = old.listing_id;
    return old;
  end if;
  return null;
end $$;
revoke execute on function public.zwi_favorite_count() from public;

drop trigger if exists listing_favorites_count on public.listing_favorites;
create trigger listing_favorites_count
  after insert or delete on public.listing_favorites
  for each row execute function public.zwi_favorite_count();

-- One pass over the rooms that were saved before the counter existed.
update public.listings l
   set favorite_count = saved.n
  from (
    select listing_id, count(*) as n
      from public.listing_favorites
     group by listing_id
  ) saved
 where l.id = saved.listing_id
   and l.favorite_count <> saved.n;

update public.listings l
   set favorite_count = 0
 where l.favorite_count <> 0
   and not exists (select 1 from public.listing_favorites f where f.listing_id = l.id);
