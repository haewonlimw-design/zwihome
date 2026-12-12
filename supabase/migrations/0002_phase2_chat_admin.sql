-- Phase 2: chat safety (personal blocks), the fourth listing status, the photo
-- bucket, and the operator's overview numbers.
-- Everything here is additive; nothing in 0000 or 0001 is rewritten except the
-- listing status check, which is replaced with a wider one.

-- personal blocks: a member can stop another person from writing to them.
create table public.blocked_users (
  user_id uuid not null references public.profiles(id) on delete cascade,
  blocked_user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, blocked_user_id),
  check (user_id <> blocked_user_id)
);
create index blocked_users_blocked_idx on public.blocked_users (blocked_user_id);
grant select, insert, delete on public.blocked_users to authenticated;
grant all on public.blocked_users to service_role;
alter table public.blocked_users enable row level security;
create policy "Members read own blocks" on public.blocked_users for select to authenticated
  using (user_id = (select auth.uid()));
create policy "Members add own blocks" on public.blocked_users for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "Members remove own blocks" on public.blocked_users for delete to authenticated
  using (user_id = (select auth.uid()));

-- A conversation where either side blocked the other accepts no new messages,
-- from either side, so a block cannot be talked around.
create or replace function public.messages_block_guard()
returns trigger language plpgsql security definer set search_path = public as $$
declare _conversation public.conversations;
begin
  select * into _conversation from public.conversations where id = new.conversation_id;
  if _conversation.id is null then
    return new;
  end if;
  if exists (
    select 1 from public.blocked_users b
    where (b.user_id = _conversation.owner_id and b.blocked_user_id = _conversation.renter_id)
       or (b.user_id = _conversation.renter_id and b.blocked_user_id = _conversation.owner_id)
  ) then
    raise exception 'Conversation is blocked';
  end if;
  return new;
end $$;
revoke execute on function public.messages_block_guard() from public, anon, authenticated;
create trigger messages_block_guard_trg before insert on public.messages
  for each row execute function public.messages_block_guard();

-- A listing whose stay has passed gets its own status, so the operator can tell
-- an expired room from one the poster marked as rented or a moderator hid.
alter table public.listings drop constraint if exists listings_status_check;
alter table public.listings add constraint listings_status_check
  check (status in ('active', 'rented', 'hidden', 'expired'));

-- The photo bucket the app uploads to. Creating it when it already exists is a
-- no-op; the policies live in 0000.
insert into storage.buckets (id, name, public)
values ('listing-photos', 'listing-photos', false)
on conflict (id) do nothing;

-- Everything the operator dashboard shows above the daily table.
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
    (select count(*) from public.listings where status = 'active' and move_out >= current_date),
    (select count(*) from public.listings where status = 'expired' or (status = 'active' and move_out < current_date)),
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
