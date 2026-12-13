-- Phase 22: Uzbek, Nepali and Mongolian boards.
--
-- The UI has spoken fifteen languages since the language switch grew uz / ne /
-- mn, but the four language checks dated from migration 0018 still listed only
-- the twelve of 2026-12. An Uzbek room, a Nepali saved search or an `mn`
-- translation row would have been refused by the database while the client
-- offered the language. This recreates all four checks with the fifteen board
-- languages and lets new members sign up in any of them.
--
-- Additive and safe to run twice.

-- ------------------------------------------------------------- languages
alter table public.listings drop constraint if exists listings_language_check;
alter table public.listings
  add constraint listings_language_check
  check (language in (
    'ko', 'en', 'vi', 'zh', 'uz', 'ne', 'mn',
    'ja', 'de', 'es', 'fr', 'it', 'tr', 'pt', 'hi'
  ));

alter table public.listing_translations drop constraint if exists listing_translations_lang_check;
alter table public.listing_translations
  add constraint listing_translations_lang_check
  check (lang in (
    'ko', 'en', 'vi', 'zh', 'uz', 'ne', 'mn',
    'ja', 'de', 'es', 'fr', 'it', 'tr', 'pt', 'hi'
  ));

alter table public.saved_alerts drop constraint if exists saved_alerts_language_check;
alter table public.saved_alerts
  add constraint saved_alerts_language_check
  check (language in (
    'ko', 'en', 'vi', 'zh', 'uz', 'ne', 'mn',
    'ja', 'de', 'es', 'fr', 'it', 'tr', 'pt', 'hi'
  ));

alter table public.profiles drop constraint if exists profiles_language_check;
alter table public.profiles
  add constraint profiles_language_check
  check (language in (
    'ko', 'en', 'vi', 'zh', 'uz', 'ne', 'mn',
    'ja', 'de', 'es', 'fr', 'it', 'tr', 'pt', 'hi'
  ));

-- New members may sign up in any of the fifteen languages.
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
    case when new.raw_user_meta_data->>'language'
           in ('ko','en','vi','zh','uz','ne','mn','ja','de','es','fr','it','tr','pt','hi')
         then new.raw_user_meta_data->>'language' else 'en' end
  )
  on conflict (id) do nothing;
  return new;
end $$;
