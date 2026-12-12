create table public.admin_emails (
  email text primary key
);
grant all on public.admin_emails to service_role;
alter table public.admin_emails enable row level security;
insert into public.admin_emails (email) values ('haewonlim.w@gmail.com');

create or replace function public.grant_admin_if_listed()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.email_confirmed_at is not null
     and exists (select 1 from public.admin_emails where email = lower(new.email)) then
    insert into public.user_roles (user_id, role) values (new.id, 'admin')
    on conflict (user_id, role) do nothing;
  end if;
  return new;
end $$;
revoke execute on function public.grant_admin_if_listed() from public, anon, authenticated;
create trigger on_auth_user_admin_grant after insert or update of email_confirmed_at on auth.users
  for each row execute function public.grant_admin_if_listed();
