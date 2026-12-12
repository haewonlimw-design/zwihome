-- Phase 13: how often a visitor took a proxy room's outside contact ("문의
-- 클릭"). Additive and safe to run twice; the app keeps working without this
-- file (a room then reads as never contacted).

alter table public.listings add column if not exists contact_click_count integer not null default 0;
alter table public.listings drop constraint if exists listings_contact_click_count_check;
alter table public.listings
  add constraint listings_contact_click_count_check check (contact_click_count >= 0);

-- One press is one count. Security definer because a visitor may not update a
-- room they do not own; the function only adds 1 to the counter of a room that
-- actually has an outside contact and answers the new total (-1 when there is
-- no such active room). Doing the arithmetic in the database keeps two readers
-- from overwriting each other, the same way `zwi_listing_view` does for opens.
create or replace function public.zwi_listing_contact_click(p_listing_id uuid)
returns integer
language plpgsql security definer set search_path = public as $$
declare
  total integer;
begin
  if p_listing_id is null then
    return -1;
  end if;

  update public.listings
     set contact_click_count = contact_click_count + 1
   where id = p_listing_id
     and status = 'active'
     and external_contact is not null
  returning contact_click_count into total;

  return coalesce(total, -1);
end $$;
revoke execute on function public.zwi_listing_contact_click(uuid) from public;
grant execute on function public.zwi_listing_contact_click(uuid)
  to anon, authenticated, service_role;
