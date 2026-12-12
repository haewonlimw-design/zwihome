-- Phase 17: the operator sees who signed up, newest first.
--
-- The numbers tab already counts new members per day; this adds the names
-- behind those numbers, so the operator can tell an internal/test account
-- (Zwi Partner, the haewon+… addresses) from a real visitor at a glance, and
-- see whether that member agreed to the optional mail (the `email_alerts`
-- metadata the sign-up form and `/account` write).
--
-- A profile carries no mail address, so the list joins auth.users inside a
-- definer function that only an admin may run and hands the address back to
-- the operator alone — the same shape and the same gate as
-- admin_search_people (migration 0015). Reads only; nothing is written.
-- Additive and safe to run twice.

-- The return shape gained columns while this was being written, and Postgres
-- cannot replace a return type in place, so the function is recreated.
drop function if exists public.admin_members(integer);

create or replace function public.admin_members(p_limit integer default 100)
returns table (
  id uuid,
  display_name text,
  email text,
  signed_up_at timestamptz,
  last_seen_at timestamptz,
  listings_count bigint,
  alerts_count bigint,
  email_alerts boolean,
  is_banned boolean
)
language plpgsql stable security definer set search_path = public as $$
declare
  cap integer := least(greatest(coalesce(p_limit, 100), 1), 500);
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
    u.last_sign_in_at,
    (select count(*) from public.listings l where l.owner_id = p.id),
    (select count(*) from public.saved_alerts a where a.user_id = p.id),
    coalesce((u.raw_user_meta_data->>'email_alerts')::boolean, false),
    exists (select 1 from public.banned_users b where b.user_id = p.id)
  from public.profiles p
  join auth.users u on u.id = p.id
  order by p.created_at desc
  limit cap;
end $$;
revoke execute on function public.admin_members(integer) from public, anon;
grant execute on function public.admin_members(integer) to authenticated, service_role;
