select
  (select count(*) from information_schema.tables where table_schema = 'public') as public_tables,
  (select count(*) from public.listings) as listings,
  (select string_agg(id, ',') from storage.buckets) as buckets,
  (select pg_get_constraintdef(oid) from pg_constraint where conname = 'listings_language_check') as lang_check,
  (select pg_get_constraintdef(oid) from pg_constraint where conname = 'listings_rent_warm_check') as rent_check,
  (select pg_get_constraintdef(oid) from pg_constraint where conname = 'listings_deposit_check') as deposit_check,
  (select count(*) from public.admin_emails) as admin_emails;
