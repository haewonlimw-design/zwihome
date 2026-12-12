create type public.app_role as enum ('admin', 'user');

-- profiles
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'Member',
  language text not null default 'en' check (language in ('ko','en','zh','de','ja','es','fr','it','tr','vi','pt','hi')),
  created_at timestamptz not null default now()
);
grant select on public.profiles to anon, authenticated;
grant insert, update on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;
create policy "Anyone can read profiles" on public.profiles for select to anon, authenticated using (true);
create policy "Members insert own profile" on public.profiles for insert to authenticated with check (id = (select auth.uid()));
create policy "Members update own profile" on public.profiles for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));
create index profiles_created_at_idx on public.profiles (created_at);

-- roles
create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

create policy "Members read own roles" on public.user_roles for select to authenticated
  using (user_id = (select auth.uid()));

-- bans
create table public.banned_users (
  user_id uuid primary key,
  reason text not null default '',
  created_at timestamptz not null default now()
);
grant select, insert, delete on public.banned_users to authenticated;
grant all on public.banned_users to service_role;
alter table public.banned_users enable row level security;
create policy "Admins read bans" on public.banned_users for select to authenticated using ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins add bans" on public.banned_users for insert to authenticated with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins remove bans" on public.banned_users for delete to authenticated using ((select public.has_role((select auth.uid()), 'admin')));

create or replace function public.is_banned(_user_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.banned_users where user_id = _user_id)
$$;
revoke execute on function public.is_banned(uuid) from public, anon;
grant execute on function public.is_banned(uuid) to authenticated, service_role;

-- signup trigger
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name, language)
  values (
    new.id,
    left(coalesce(
      nullif(new.raw_user_meta_data->>'display_name', ''),
      nullif(new.raw_user_meta_data->>'full_name', ''),
      nullif(new.raw_user_meta_data->>'name', ''),
      'Member'), 40),
    case when new.raw_user_meta_data->>'language' in ('ko','en','zh','de','ja','es','fr','it','tr','vi','pt','hi') then new.raw_user_meta_data->>'language' else 'en' end
  )
  on conflict (id) do nothing;
  return new;
end $$;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- listings
create table public.listings (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (char_length(title) between 3 and 140),
  description text not null default '' check (char_length(description) <= 6000),
  district text not null,
  move_in date not null,
  move_out date not null,
  rent_warm integer not null check (rent_warm between 0 and 10000000),
  rent_kalt integer check (rent_kalt between 0 and 10000000),
  deposit integer not null default 0 check (deposit between 0 and 100000000),
  anmeldung text not null default 'negotiable' check (anmeldung in ('yes','no','negotiable')),
  furnished boolean not null default true,
  room_type text not null default 'wg' check (room_type in ('wg','studio','flat')),
  language text not null default 'en' check (language in ('ko','en','zh','de','ja','es','fr','it','tr','vi','pt','hi')),
  visibility text not null default 'all' check (visibility in ('all','language')),
  status text not null default 'active' check (status in ('active','rented','hidden')),
  lat double precision not null,
  lng double precision not null,
  photos text[] not null default '{}',
  report_count integer not null default 0,
  created_at timestamptz not null default now(),
  check (move_out >= move_in)
);
create index listings_owner_idx on public.listings (owner_id, created_at desc);
create index listings_status_idx on public.listings (status, created_at desc);
grant select on public.listings to anon;
grant select, insert, update, delete on public.listings to authenticated;
grant all on public.listings to service_role;
alter table public.listings enable row level security;
create policy "Visitors read public listings" on public.listings for select to anon
  using (status in ('active','rented'));
create policy "Members read listings" on public.listings for select to authenticated
  using (status in ('active','rented') or owner_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));
create policy "Members post listings" on public.listings for insert to authenticated
  with check (owner_id = (select auth.uid()) and status = 'active' and report_count = 0 and not (select public.is_banned((select auth.uid()))));
create policy "Owners and admins update listings" on public.listings for update to authenticated
  using (owner_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')))
  with check (owner_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));
create policy "Owners and admins delete listings" on public.listings for delete to authenticated
  using (owner_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));

create or replace function public.listings_guard()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if current_setting('app.system', true) = 'on' or auth.uid() is null or public.has_role(auth.uid(), 'admin') then
    return new;
  end if;
  new.report_count := old.report_count;
  new.owner_id := old.owner_id;
  if old.status = 'hidden' then
    new.status := 'hidden';
  elsif new.status = 'hidden' then
    new.status := old.status;
  end if;
  return new;
end $$;
revoke execute on function public.listings_guard() from public, anon, authenticated;
create trigger listings_guard_trg before update on public.listings
  for each row execute function public.listings_guard();

-- translations
create table public.listing_translations (
  listing_id uuid not null references public.listings(id) on delete cascade,
  lang text not null check (lang in ('ko','en','zh','de','ja','es','fr','it','tr','vi','pt','hi')),
  title text not null,
  description text not null default '',
  primary key (listing_id, lang)
);
grant select on public.listing_translations to anon;
grant select, insert, update, delete on public.listing_translations to authenticated;
grant all on public.listing_translations to service_role;
alter table public.listing_translations enable row level security;
create policy "Read translations of visible listings" on public.listing_translations for select to anon, authenticated
  using (listing_id in (select id from public.listings));
create policy "Owners add translations" on public.listing_translations for insert to authenticated
  with check (listing_id in (select id from public.listings where owner_id = (select auth.uid())));
create policy "Owners update translations" on public.listing_translations for update to authenticated
  using (listing_id in (select id from public.listings where owner_id = (select auth.uid())))
  with check (listing_id in (select id from public.listings where owner_id = (select auth.uid())));
create policy "Owners delete translations" on public.listing_translations for delete to authenticated
  using (listing_id in (select id from public.listings where owner_id = (select auth.uid())));

-- conversations
create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings(id) on delete cascade,
  renter_id uuid not null references public.profiles(id) on delete cascade,
  owner_id uuid not null references public.profiles(id) on delete cascade,
  last_message_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique (listing_id, renter_id)
);
create index conversations_renter_idx on public.conversations (renter_id, last_message_at desc);
create index conversations_owner_idx on public.conversations (owner_id, last_message_at desc);
grant select, insert on public.conversations to authenticated;
grant all on public.conversations to service_role;
alter table public.conversations enable row level security;
create policy "Participants read conversations" on public.conversations for select to authenticated
  using (renter_id = (select auth.uid()) or owner_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));
create policy "Members start conversations" on public.conversations for insert to authenticated
  with check (renter_id = (select auth.uid()) and not (select public.is_banned((select auth.uid()))));

create or replace function public.conversations_set_owner()
returns trigger language plpgsql security definer set search_path = public as $$
declare _owner uuid;
begin
  select owner_id into _owner from public.listings where id = new.listing_id and status in ('active','rented');
  if _owner is null then raise exception 'Listing not available'; end if;
  if _owner = new.renter_id then raise exception 'You cannot message your own listing'; end if;
  new.owner_id := _owner;
  return new;
end $$;
revoke execute on function public.conversations_set_owner() from public, anon, authenticated;
create trigger conversations_set_owner_trg before insert on public.conversations
  for each row execute function public.conversations_set_owner();

-- messages
create or replace function public.fraud_terms(_body text)
returns text[] language sql immutable set search_path = public as $$
  select coalesce(array_agg(t), '{}'::text[])
  from unnest(array[
    '선입금','입금 먼저','먼저 입금','계약금 먼저','열쇠 택배','택배로 열쇠','키 택배','해외','웨스턴 유니온',
    'western union','moneygram','overseas','abroad','wire transfer','send the key','keys by mail','key by mail','mail the key','gift card','bitcoin','crypto','vorkasse','pay in advance','deposit first','airbnb link',
    '先付','先转账','定金先','押金先','西联','邮寄钥匙','寄钥匙','快递钥匙','海外','国外'
  ]) as t
  where position(t in lower(_body)) > 0
$$;

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 2000),
  flagged boolean not null default false,
  flagged_terms text[] not null default '{}',
  created_at timestamptz not null default now()
);
create index messages_conversation_idx on public.messages (conversation_id, created_at);
create index messages_flagged_idx on public.messages (created_at desc) where flagged;
create index messages_sender_idx on public.messages (sender_id);
grant select, insert on public.messages to authenticated;
grant all on public.messages to service_role;
alter table public.messages enable row level security;
create policy "Participants read messages" on public.messages for select to authenticated
  using (
    conversation_id in (select id from public.conversations where renter_id = (select auth.uid()) or owner_id = (select auth.uid()))
    or (select public.has_role((select auth.uid()), 'admin'))
  );
create policy "Participants send messages" on public.messages for insert to authenticated
  with check (
    sender_id = (select auth.uid())
    and conversation_id in (select id from public.conversations where renter_id = (select auth.uid()) or owner_id = (select auth.uid()))
    and not (select public.is_banned((select auth.uid())))
  );

create or replace function public.messages_before_insert()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  new.flagged_terms := public.fraud_terms(new.body);
  new.flagged := coalesce(array_length(new.flagged_terms, 1), 0) > 0;
  new.created_at := now();
  update public.conversations set last_message_at = now() where id = new.conversation_id;
  return new;
end $$;
revoke execute on function public.messages_before_insert() from public, anon, authenticated;
create trigger messages_before_insert_trg before insert on public.messages
  for each row execute function public.messages_before_insert();

alter publication supabase_realtime add table public.messages;

-- reports
create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  listing_id uuid references public.listings(id) on delete cascade,
  message_id uuid references public.messages(id) on delete cascade,
  reason text not null default '' check (char_length(reason) <= 1000),
  status text not null default 'open' check (status in ('open','approved','hidden','banned')),
  created_at timestamptz not null default now(),
  check ((listing_id is not null) <> (message_id is not null)),
  unique (reporter_id, listing_id),
  unique (reporter_id, message_id)
);
create index reports_status_idx on public.reports (status, created_at desc);
create index reports_listing_idx on public.reports (listing_id);
create index reports_message_idx on public.reports (message_id);
grant select, insert, update on public.reports to authenticated;
grant all on public.reports to service_role;
alter table public.reports enable row level security;
create policy "Reporters and admins read reports" on public.reports for select to authenticated
  using (reporter_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));
create policy "Members file reports" on public.reports for insert to authenticated
  with check (
    reporter_id = (select auth.uid()) and status = 'open'
    and (listing_id is null or listing_id in (select id from public.listings))
    and (message_id is null or message_id in (select id from public.messages))
  );
create policy "Admins resolve reports" on public.reports for update to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')))
  with check ((select public.has_role((select auth.uid()), 'admin')));

create or replace function public.reports_after_insert()
returns trigger language plpgsql security definer set search_path = public as $$
declare _count integer;
begin
  if new.listing_id is not null then
    select count(*) into _count from public.reports where listing_id = new.listing_id;
    perform set_config('app.system', 'on', true);
    update public.listings
      set report_count = _count,
          status = case when _count >= 3 and status = 'active' then 'hidden' else status end
      where id = new.listing_id;
    perform set_config('app.system', 'off', true);
  end if;
  return new;
end $$;
revoke execute on function public.reports_after_insert() from public, anon, authenticated;
create trigger reports_after_insert_trg after insert on public.reports
  for each row execute function public.reports_after_insert();

-- illegal content notices (DSA)
create table public.content_notices (
  id uuid primary key default gen_random_uuid(),
  url text not null default '' check (char_length(url) <= 500),
  description text not null check (char_length(description) between 10 and 4000),
  contact_name text not null default '' check (char_length(contact_name) <= 120),
  contact_email text not null default '' check (char_length(contact_email) <= 200),
  status text not null default 'open' check (status in ('open','closed')),
  created_at timestamptz not null default now()
);
grant insert on public.content_notices to anon;
grant select, insert, update on public.content_notices to authenticated;
grant all on public.content_notices to service_role;
alter table public.content_notices enable row level security;
create policy "Anyone can submit a notice" on public.content_notices for insert to anon, authenticated
  with check (status = 'open' and char_length(description) >= 10);
create policy "Admins read notices" on public.content_notices for select to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins close notices" on public.content_notices for update to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')))
  with check ((select public.has_role((select auth.uid()), 'admin')));

-- saved alerts
create table public.saved_alerts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  move_in date,
  move_out date,
  district text,
  max_rent integer,
  anmeldung text check (anmeldung in ('yes','no','negotiable')),
  language text not null default 'en' check (language in ('ko','en','zh','de','ja','es','fr','it','tr','vi','pt','hi')),
  created_at timestamptz not null default now()
);
create index saved_alerts_user_idx on public.saved_alerts (user_id, created_at desc);
create index saved_alerts_created_idx on public.saved_alerts (created_at);
grant select, insert, delete on public.saved_alerts to authenticated;
grant all on public.saved_alerts to service_role;
alter table public.saved_alerts enable row level security;
create policy "Members read own alerts" on public.saved_alerts for select to authenticated using (user_id = (select auth.uid()));
create policy "Members save alerts" on public.saved_alerts for insert to authenticated with check (user_id = (select auth.uid()));
create policy "Members delete own alerts" on public.saved_alerts for delete to authenticated using (user_id = (select auth.uid()));

-- visits
create table public.page_visits (
  visitor_id text not null check (char_length(visitor_id) between 8 and 64),
  day date not null default current_date,
  primary key (visitor_id, day)
);
create index page_visits_day_idx on public.page_visits (day);
grant insert on public.page_visits to anon, authenticated;
grant all on public.page_visits to service_role;
alter table public.page_visits enable row level security;
create policy "Anyone records a visit" on public.page_visits for insert to anon, authenticated
  with check (day = current_date and char_length(visitor_id) >= 8);

-- admin metrics
create or replace function public.admin_daily_metrics()
returns table (day date, visitors bigint, signups bigint, alerts bigint, listings bigint)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.has_role(auth.uid(), 'admin') then
    raise exception 'Not allowed';
  end if;
  return query
  select d::date,
    (select count(*) from public.page_visits v where v.day = d::date),
    (select count(*) from public.profiles p where p.created_at::date = d::date),
    (select count(*) from public.saved_alerts a where a.created_at::date = d::date),
    (select count(*) from public.listings l where l.created_at::date = d::date)
  from generate_series(current_date - 13, current_date, interval '1 day') as d
  order by d desc;
end $$;
revoke execute on function public.admin_daily_metrics() from public, anon;
grant execute on function public.admin_daily_metrics() to authenticated, service_role;

-- photo storage
create policy "Anyone can view listing photos" on storage.objects for select to anon, authenticated
  using (bucket_id = 'listing-photos');
create policy "Members upload own listing photos" on storage.objects for insert to authenticated
  with check (bucket_id = 'listing-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Members delete own listing photos" on storage.objects for delete to authenticated
  using (bucket_id = 'listing-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
