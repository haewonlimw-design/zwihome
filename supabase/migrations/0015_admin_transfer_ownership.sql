-- Phase 15: the operator hands a room over to the person it belongs to.
--
-- Proxy-posted rooms (Jeannette, Carlos, Romit, Aida) were published by the
-- operator's Zwi Partner account, so the person who actually has the room
-- cannot answer in Zwi chat: `external_contact` is set and the room shows the
-- outside contact instead. Once that person signs in with Google, the operator
-- moves the room to their account and clears the contact in the same step, and
-- the room's Zwi chat opens.
--
-- Nothing here changes any listing on its own: the two functions only run when
-- the operator calls them from /admin, and every call is gated on the admin
-- role in public.user_roles (the same rule the rest of the dashboard uses).
-- Additive and safe to run twice.

-- ------------------------------------------------------------ people lookup
-- The dashboard picks the new owner out of the members who signed up. A
-- profile carries no mail address (profiles are readable by everyone), so the
-- lookup joins auth.users inside a definer function that only an admin may run
-- and returns the address to the operator alone. An empty query answers the
-- newest members, which is who a just-arrived host is.
create or replace function public.admin_search_people(p_query text, p_limit integer default 8)
returns table (
  id uuid,
  display_name text,
  email text,
  signed_up_at timestamptz,
  listings_count bigint
)
language plpgsql stable security definer set search_path = public as $$
declare
  q text := btrim(coalesce(p_query, ''));
  cap integer := least(greatest(coalesce(p_limit, 8), 1), 25);
begin
  if not public.has_role(auth.uid(), 'admin') then
    raise exception 'Not allowed' using errcode = 'insufficient_privilege';
  end if;

  return query
  select
    p.id,
    p.display_name,
    lower(u.email)::text,
    p.created_at,
    (select count(*) from public.listings l where l.owner_id = p.id)
  from public.profiles p
  join auth.users u on u.id = p.id
  where q = ''
     or position(lower(q) in lower(coalesce(u.email, ''))) > 0
     or position(lower(q) in lower(p.display_name)) > 0
  order by p.created_at desc
  limit cap;
end $$;
revoke execute on function public.admin_search_people(text, integer) from public, anon;
grant execute on function public.admin_search_people(text, integer) to authenticated, service_role;

-- --------------------------------------------------------- ownership transfer
-- One call moves the room and, by default, clears the outside contact so the
-- new owner's Zwi chat opens in the same breath. The `app.system` setting is
-- what lets the write through `listings_guard` (which otherwise keeps
-- owner_id) and `listings_contact_guard`; it lasts only for this transaction.
-- Conversations already on the room follow the room to its new owner, so the
-- previous account keeps no window into them.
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

  return jsonb_build_object(
    'ok', true,
    'listing_id', p_listing_id,
    'previous_owner_id', previous_owner,
    'new_owner_id', p_new_owner_id,
    'external_contact_cleared', wanted_contact and previous_contact is not null,
    'conversations_moved', moved
  );
end $$;
revoke execute on function public.admin_transfer_listing_ownership(uuid, uuid, boolean) from public, anon;
grant execute on function public.admin_transfer_listing_ownership(uuid, uuid, boolean)
  to authenticated, service_role;
