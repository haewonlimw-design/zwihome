-- Phase 10: a room's stay can be open-ended (`기한 없음`) or have no fixed end
-- yet (`종료일 미정`). Such a room stores no end date at all, and
-- `move_out_kind` says which of the two it is. Additive and safe to run twice.

-- ------------------------------------------------------- end date and kind
alter table public.listings alter column move_out drop not null;
alter table public.listings add column if not exists move_out_kind text;

-- Rooms that were already posted all have a fixed end date.
update public.listings
   set move_out_kind = case when move_out is null then 'open_ended' else 'fixed' end
 where move_out_kind is null;

alter table public.listings alter column move_out_kind set default 'fixed';
alter table public.listings alter column move_out_kind set not null;

alter table public.listings drop constraint if exists listings_move_out_kind_check;
alter table public.listings add constraint listings_move_out_kind_check
  check (move_out_kind in ('fixed', 'open_ended', 'tbd'));

-- The end date belongs to a fixed stay only, so the column and the kind can
-- never disagree.
alter table public.listings drop constraint if exists listings_move_out_kind_date_check;
alter table public.listings add constraint listings_move_out_kind_date_check
  check (
    (move_out_kind = 'fixed' and move_out is not null)
    or (move_out_kind <> 'fixed' and move_out is null)
  );

-- 0000's unnamed check (move_out >= move_in) becomes nullable-aware.
alter table public.listings drop constraint if exists listings_move_out_check;
alter table public.listings add constraint listings_move_out_check
  check (move_out is null or move_out >= move_in);

-- ------------------------------------------------------- operator numbers
-- A room with no end date is active for as long as it says it is available; only
-- a room with a date behind today has run out.
create or replace function public.admin_totals()
returns table (
  listings_total bigint,
  listings_active bigint,
  listings_expired bigint,
  conversations_total bigint,
  conversations_active bigint,
  messages_total bigint,
  messages_flagged bigint,
  reports_open bigint,
  alerts_total bigint,
  visitors_28d bigint,
  signups_total bigint
)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.has_role(auth.uid(), 'admin') then
    raise exception 'Not allowed';
  end if;
  return query
  select
    (select count(*) from public.listings),
    (select count(*) from public.listings
      where status = 'active' and (move_out is null or move_out >= current_date)),
    (select count(*) from public.listings
      where status = 'expired'
         or (status = 'active' and move_out is not null and move_out < current_date)),
    (select count(*) from public.conversations),
    (select count(*) from public.conversations where last_message_at > now() - interval '7 days'),
    (select count(*) from public.messages),
    (select count(*) from public.messages where flagged),
    (select count(*) from public.reports where status = 'open'),
    (select count(*) from public.saved_alerts),
    (select count(distinct visitor_id) from public.page_visits where day > current_date - 28),
    (select count(*) from public.profiles);
end $$;
revoke execute on function public.admin_totals() from public, anon;
grant execute on function public.admin_totals() to authenticated, service_role;
