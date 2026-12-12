-- Phase 16: one door for the server, so saved-search alerts and chat mail work
-- without a service-role key.
--
-- Both features read other members' rows (saved searches, profile, login
-- address), which RLS keeps away from the publishable key. These four narrow
-- SECURITY DEFINER functions replace SUPABASE_SERVICE_ROLE_KEY. The gate is
-- migration 0006's: the server sends ZWI_VERIFICATION_SECRET as p_secret and
-- zwi_server_ok('verification', p_secret) compares its SHA-256 with
-- server_credentials; without it every call raises 'unauthorized'.
-- Additive, safe to run twice, and no table, policy or grant of the app changes.

-- saved-search alerts -------------------------------------------------------

create or replace function public.zwi_alert_context(p_secret text, p_listing_id uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
begin
  if p_secret is null or not public.zwi_server_ok('verification', p_secret) then
    raise exception 'unauthorized' using errcode = '42501';
  end if;
  if p_listing_id is null then
    return jsonb_build_object('listing', null, 'alerts', '[]'::jsonb,
                              'sent', '[]'::jsonb, 'titles', '[]'::jsonb);
  end if;
  return jsonb_build_object(
    'listing', (select to_jsonb(l) from public.listings l where l.id = p_listing_id),
    'alerts', coalesce((
      select jsonb_agg(to_jsonb(a) || jsonb_build_object('email', u.email)
                       order by a.created_at desc)
        from (select * from public.saved_alerts order by created_at desc limit 2000) a
        left join auth.users u on u.id = a.user_id
    ), '[]'::jsonb),
    'sent', coalesce((
      select jsonb_agg(d.alert_id) from public.alert_deliveries d
       where d.listing_id = p_listing_id and d.status = 'sent'
    ), '[]'::jsonb),
    'titles', coalesce((
      select jsonb_agg(to_jsonb(t)) from public.listing_translations t
       where t.listing_id = p_listing_id
    ), '[]'::jsonb)
  );
end $$;
revoke execute on function public.zwi_alert_context(text, uuid) from public;
grant execute on function public.zwi_alert_context(text, uuid)
  to anon, authenticated, service_role;

create or replace function public.zwi_alert_record(
  p_secret text, p_alert_id uuid, p_listing_id uuid, p_recipient text,
  p_status text, p_error text default null, p_notified boolean default false
) returns text language plpgsql security definer set search_path = public as $$
begin
  if p_secret is null or not public.zwi_server_ok('verification', p_secret) then
    raise exception 'unauthorized' using errcode = '42501';
  end if;
  if p_alert_id is null or p_listing_id is null then return 'invalid'; end if;
  if p_status is null or p_status not in ('sent','failed','skipped') then return 'invalid'; end if;
  insert into public.alert_deliveries (alert_id, listing_id, recipient, status, error)
  values (p_alert_id, p_listing_id, coalesce(p_recipient, ''), p_status, p_error)
  on conflict (alert_id, listing_id) do update
     set recipient = excluded.recipient, status = excluded.status, error = excluded.error
   where excluded.status = 'sent';
  if p_notified and p_status = 'sent' then
    update public.saved_alerts set last_notified_at = now() where id = p_alert_id;
  end if;
  return 'ok';
end $$;
revoke execute on function public.zwi_alert_record(text, uuid, uuid, text, text, text, boolean)
  from public;
grant execute on function public.zwi_alert_record(text, uuid, uuid, text, text, text, boolean)
  to anon, authenticated, service_role;

create or replace function public.zwi_alert_recent_listings(
  p_secret text, p_hours integer default 48, p_limit integer default 50
) returns jsonb language plpgsql security definer set search_path = public as $$
declare
  win interval := make_interval(hours => greatest(1, least(coalesce(p_hours, 48), 720)));
  lim integer := greatest(1, least(coalesce(p_limit, 50), 500));
begin
  if p_secret is null or not public.zwi_server_ok('verification', p_secret) then
    raise exception 'unauthorized' using errcode = '42501';
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object('id', x.id) order by x.created_at asc)
      from (select l.id, l.created_at from public.listings l
             where l.status = 'active' and l.created_at >= now() - win
             order by l.created_at asc limit lim) x
  ), '[]'::jsonb);
end $$;
revoke execute on function public.zwi_alert_recent_listings(text, integer, integer) from public;
grant execute on function public.zwi_alert_recent_listings(text, integer, integer)
  to anon, authenticated, service_role;

-- chat notifications --------------------------------------------------------

create or replace function public.zwi_chat_context(
  p_secret text, p_message_id uuid, p_throttle_minutes integer default 10
) returns jsonb language plpgsql security definer set search_path = public as $$
declare
  msg public.messages;
  con public.conversations;
  recipient uuid;
  minutes integer := greatest(1, least(coalesce(p_throttle_minutes, 10), 1440));
begin
  if p_secret is null or not public.zwi_server_ok('verification', p_secret) then
    raise exception 'unauthorized' using errcode = '42501';
  end if;
  select * into msg from public.messages where id = p_message_id;
  if msg.id is null then return jsonb_build_object('found', false); end if;
  select * into con from public.conversations where id = msg.conversation_id;
  if con.id is null then
    return jsonb_build_object('found', false, 'message', to_jsonb(msg));
  end if;
  recipient := case when con.owner_id = msg.sender_id then con.renter_id else con.owner_id end;
  return jsonb_build_object(
    'found', true,
    'message', to_jsonb(msg),
    'conversation', to_jsonb(con),
    'recipient', (
      select to_jsonb(pr) || jsonb_build_object('email', u.email)
        from public.profiles pr left join auth.users u on u.id = pr.id
       where pr.id = recipient
    ),
    'sender_name', (select pr.display_name from public.profiles pr where pr.id = msg.sender_id),
    'listing_title', (select l.title from public.listings l where l.id = con.listing_id),
    'titles', coalesce((
      select jsonb_agg(to_jsonb(t)) from public.listing_translations t
       where t.listing_id = con.listing_id
    ), '[]'::jsonb),
    'recent_sent', exists (
      select 1 from public.chat_email_log g
       where g.conversation_id = con.id and g.recipient_id = recipient
         and g.status = 'sent' and g.created_at > now() - make_interval(mins => minutes)
    )
  );
end $$;
revoke execute on function public.zwi_chat_context(text, uuid, integer) from public;
grant execute on function public.zwi_chat_context(text, uuid, integer)
  to anon, authenticated, service_role;

create or replace function public.zwi_chat_log(
  p_secret text, p_conversation_id uuid, p_recipient_id uuid, p_message_id uuid,
  p_status text, p_error text default null
) returns text language plpgsql security definer set search_path = public as $$
begin
  if p_secret is null or not public.zwi_server_ok('verification', p_secret) then
    raise exception 'unauthorized' using errcode = '42501';
  end if;
  if p_conversation_id is null or p_recipient_id is null or p_message_id is null then
    return 'invalid';
  end if;
  if p_status is null or p_status not in ('sent','failed','skipped') then return 'invalid'; end if;
  insert into public.chat_email_log (conversation_id, recipient_id, message_id, status, error)
  values (p_conversation_id, p_recipient_id, p_message_id, p_status, p_error)
  on conflict (message_id) do nothing;
  delete from public.chat_email_log where created_at < now() - interval '90 days';
  return 'ok';
end $$;
revoke execute on function public.zwi_chat_log(text, uuid, uuid, uuid, text, text) from public;
grant execute on function public.zwi_chat_log(text, uuid, uuid, uuid, text, text)
  to anon, authenticated, service_role;

select pg_notify('pgrst', 'reload schema');
