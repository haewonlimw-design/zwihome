-- Phase 7: a rent can be monthly, weekly or nightly, and German joins the four
-- boards. Everything is additive and safe to run twice.

-- ------------------------------------------------------------- price unit
-- Existing rooms read as monthly rents, which is what they were.
alter table public.listings
  add column if not exists price_unit text not null default 'month';

do $$
begin
  if exists (
    select 1 from pg_constraint
     where conname = 'listings_price_unit_check'
       and conrelid = 'public.listings'::regclass
  ) then
    alter table public.listings drop constraint listings_price_unit_check;
  end if;
  alter table public.listings
    add constraint listings_price_unit_check check (price_unit in ('month', 'week', 'day'));
end $$;

-- ------------------------------------------------------------- German board
-- The check constraints of 0000 only knew ko/en/zh, so a German-language
-- listing would be rejected. Recreate them with `de`.
alter table public.listings drop constraint if exists listings_language_check;
alter table public.listings
  add constraint listings_language_check check (language in ('ko', 'en', 'zh', 'de'));

alter table public.listing_translations drop constraint if exists listing_translations_lang_check;
alter table public.listing_translations
  add constraint listing_translations_lang_check check (lang in ('ko', 'en', 'zh', 'de'));

alter table public.saved_alerts drop constraint if exists saved_alerts_language_check;
alter table public.saved_alerts
  add constraint saved_alerts_language_check check (language in ('ko', 'en', 'zh', 'de'));

alter table public.profiles drop constraint if exists profiles_language_check;
alter table public.profiles
  add constraint profiles_language_check check (language in ('ko', 'en', 'zh', 'de'));

-- New members may sign up with German as their language.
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
    case when new.raw_user_meta_data->>'language' in ('ko','en','zh','de') then new.raw_user_meta_data->>'language' else 'en' end
  )
  on conflict (id) do nothing;
  return new;
end $$;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
