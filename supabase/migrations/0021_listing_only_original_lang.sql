-- Phase 21: "show only in the language I wrote".
--
-- A host can publish a room that stays in its own words: it appears on the
-- board, the map, the sentence search and in saved-search mails only for a
-- reader whose language is the post's own language, `/listings/$id` shows the
-- original with a notice instead of a translation, and publishing with the
-- option on skips the eleven-language translation.
--
-- Additive and safe to run twice; clients older than this migration ignore the
-- column. The migration journal stops at 0003, so this file is applied as
-- direct SQL (Lovable SQL editor) as well as recorded here.

alter table public.listings
  add column if not exists only_original_language boolean not null default false;

comment on column public.listings.only_original_language is
  'Set by the host: the room is shown only to readers of the language it was written in and is never translated (migration 0021).';

-- Every existing room keeps the old behaviour (translated and listed
-- everywhere); the default is what does that, so no backfill is needed.
