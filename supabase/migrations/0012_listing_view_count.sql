-- Phase 12: how often a room was opened ("몇 번 조회했는지"), free for everyone.
-- Additive and safe to run twice; the app keeps working without this file (a
-- room then reads as never opened and nothing is counted).

alter table public.listings add column if not exists view_count integer not null default 0;
alter table public.listings drop constraint if exists listings_view_count_check;
alter table public.listings
  add constraint listings_view_count_check check (view_count >= 0);
create index if not exists listings_view_count_idx on public.listings (view_count desc);

-- One open is one count. Security definer because a visitor may not update a
-- room they do not own; the function only adds 1 to the counter it is given and
-- answers the new total (-1 when there is no such active room). Doing the
-- arithmetic in the database keeps two readers from overwriting each other.
create or replace function public.zwi_listing_view(p_listing_id uuid)
returns integer
language plpgsql security definer set search_path = public as $$
declare
  total integer;
begin
  if p_listing_id is null then
    return -1;
  end if;

  update public.listings
     set view_count = view_count + 1
   where id = p_listing_id
     and status = 'active'
  returning view_count into total;

  return coalesce(total, -1);
end $$;
revoke execute on function public.zwi_listing_view(uuid) from public;
grant execute on function public.zwi_listing_view(uuid) to anon, authenticated, service_role;
