# Zwihome — notes for whoever works here next

Zwihome (쯔비홈) is the Seoul board. It was forked from the German Zwi app but is
a separate product: separate repository, its own Supabase project
(`zwihome-kr`, ref `dpmmfhnjfrfrcxzayxys`, Seoul region) and its own Worker.

**Nothing here reads or writes the German database** (`getzwi.de` runs on Lovable
Cloud, project `kaqwodfgoujkvnnzpdon`). A Seoul room can never appear on
getzwi.de and a German room can never appear here.

## Where it runs

- Live: https://zwihome.zwihome-kr.workers.dev (Cloudflare Workers, free plan,
  worker name `zwihome`, account `haewonlim.w@gmail.com`)
- Database, auth, photo storage: Supabase project `zwihome-kr`
  (`https://dpmmfhnjfrfrcxzayxys.supabase.co`, bucket `listing-photos`,
  15 languages, rent/deposit limits in won)
- Netlify is no longer used for this site (the free credits ran out).

## Code map

- `src/lib/listings.server.ts` — the only reader of the `listings` table; a
  photo is either a `listing-photos` path (signed) or an absolute URL.
- `src/data/kr-listings.ts` — the six opening sample rooms, already seeded into
  the database (`scripts/seed-samples.mjs`); the board itself reads the table.
  They are `status='hidden'` now, and `isSampleRoom()` in `listings.ts` also
  keeps any room titled `[샘플]` off the board and the sitemap.
- `src/routes/auth.tsx` — email/password, Google and Kakao. Google and Kakao go
  through `supabase.auth.signInWithOAuth`; a provider without app keys in the
  Supabase dashboard answers with an error and the button says so.
- `src/lib/listing-form.ts`, `src/routes/post.tsx`,
  `src/routes/listings.$id_.edit.tsx` — posting and editing a room (won amounts,
  전입신고/외국인등록 instead of the German Anmeldung).
- `src/routes/messages.$id.tsx`, `src/components/message-dialog.tsx` — member to
  member chat.
- `src/routes/admin.tsx` — operator dashboard; the address in
  `public.admin_emails` (migration 0001) becomes admin on sign-up.
- `src/lib/cities.ts` / `src/lib/districts.ts` — Seoul's 19 areas.
- Money is won: `formatEuro()` in `src/lib/i18n.ts` renders `₩650,000`.

## Database

`supabase/migrations/` holds the German migration series with two Korean
changes baked in: the rent/deposit ranges are won (`0 … 10,000,000` monthly,
`0 … 100,000,000` deposit) and every language check accepts all fifteen board
languages (0022 carries the newest three). `0019_backfill_translations.sql` is skipped (it backfills German
listing ids that do not exist here).

```bash
node scripts/apply-sql.mjs                 # apply every migration over the Management API
node scripts/seed-samples.mjs              # the six opening sample rooms
```

The sandbox cannot open a raw Postgres connection (port 5432 is refused), so SQL
goes through `https://api.supabase.com/v1/projects/<ref>/database/query` with the
Management token the vault holds as `SUPABASE_MGMT_PAT`.

## Deploy

```bash
npx vite build                              # Nitro writes .output (Cloudflare module preset)
CLOUDFLARE_API_TOKEN=... CLOUDFLARE_ACCOUNT_ID=... sh scripts/deploy-cf.sh
```

`scripts/deploy-cf.sh` fixes the worker name, the runtime variables
(`SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `APP_BASE_URL`) and the
compatibility date (Cloudflare refuses a date past its own UTC clock) right
before upload. Secrets live on the Worker, not in the repo:

- `ZWI_VERIFICATION_SECRET` — the server gate for the SECURITY DEFINER RPCs
- `GEMINI_API_KEY` — translations of new rooms

## Supabase settings that matter

- Site URL `https://zwihome.zwihome-kr.workers.dev`, redirect allow-list includes
  `/auth` (password reset returns there and the page asks for the new password).
- `mailer_autoconfirm` is on: sign-up returns a session immediately. With a real
  SMTP sender (Resend) later, turn confirmation back on.
- OAuth callback for Google/Kakao:
  `https://dpmmfhnjfrfrcxzayxys.supabase.co/auth/v1/callback`

## Not switched on yet

- Kakao and Google login: the buttons and code are in place; the provider keys
  (Kakao REST API key + Client Secret, Google client id/secret) still have to be
  pasted into the Supabase dashboard.
- Email sending (`RESEND_API_KEY`, `RESEND_FROM_EMAIL`): verification badges,
  chat-by-mail and saved-search alerts say so on screen instead of failing.
- The featured boost quotes the won price (₩5,000 / 7 days) in every language;
  paid checkout is still not wired, so the December launch hands out free
  passes.
