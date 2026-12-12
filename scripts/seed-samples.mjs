/**
 * Seeds the six Seoul sample rooms (the ones the board opened with) into the
 * zwihome-kr database, so the live board is not empty on the first day.
 *
 * They keep the `[샘플]` mark and belong to one clearly named sample host. When
 * real rooms arrive, delete that host — the cascade takes its rooms with it.
 *
 * Usage: node scripts/seed-samples.mjs
 */
import { readFile, writeFile, mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { transform } from "esbuild";

const PROJECT_REF = process.env.SUPABASE_KR_REF ?? "dpmmfhnjfrfrcxzayxys";
const token = process.env.SUPABASE_MGMT_PAT;
const HOST_ID = "10000000-0000-4000-8000-00000000a001";

async function runSql(sql, label) {
  const res = await fetch(`https://api.supabase.com/v1/projects/${PROJECT_REF}/database/query`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ query: sql }),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`${label}: HTTP ${res.status} ${text.slice(0, 800)}`);
  return text;
}

const src = await readFile("src/data/kr-listings.ts", "utf8");
const js = await transform(src, { loader: "ts", format: "esm", target: "es2022" });
const dir = await mkdtemp(path.join(tmpdir(), "seed-"));
const file = path.join(dir, "kr-listings.mjs");
await writeFile(file, js.code.replace(/from\s+["']@\/lib\/listings["']/g, "from 'data:text/javascript,export {}'"));
const { KR_LISTINGS } = await import(file);

const quote = (v) => (v === null || v === undefined ? "null" : `'${String(v).replace(/'/g, "''")}'`);
const num = (v) => (v === null || v === undefined ? "null" : String(v));
const bool = (v) => (v ? "true" : "false");
const arr = (v) => `array[${v.map((x) => quote(x)).join(",")}]::text[]`;

const rows = KR_LISTINGS.map(
  (l) => `(
    ${quote(l.id)}, ${quote(HOST_ID)}, ${quote(l.title)}, ${quote(l.description)},
    ${quote(l.district)}, ${quote(l.city)}, ${quote(l.move_in)}, ${l.move_out ? quote(l.move_out) : "null"},
    ${quote(l.move_out_kind ?? "fixed")}, ${num(l.rent_warm)}, ${quote(l.price_unit ?? "month")},
    ${num(l.rent_kalt)}, ${num(l.deposit)}, ${num(l.size_sqm)}, ${quote(l.external_contact)},
    ${quote(l.anmeldung)}, ${bool(l.furnished)}, ${quote(l.room_type)}, ${quote(l.language)},
    ${quote(l.visibility)}, ${bool(l.only_original_language)}, ${quote(l.status)},
    ${num(l.lat)}, ${num(l.lng)}, ${arr(l.photos)}, ${quote(l.created_at)},
    ${num(l.view_count ?? 0)}, ${num(l.contact_click_count ?? 0)}, ${num(l.favorite_count ?? 0)}
  )`,
);

const sql = `
insert into auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
values ('${HOST_ID}', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'sample-host@zwihome.example', crypt(gen_random_uuid()::text, gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"display_name":"샘플 호스트"}', now(), now())
on conflict (id) do nothing;

update public.profiles set display_name = '샘플 호스트', language = 'ko' where id = '${HOST_ID}';

insert into public.listings (
  id, owner_id, title, description, district, city, move_in, move_out, move_out_kind,
  rent_warm, price_unit, rent_kalt, deposit, size_sqm, external_contact, anmeldung,
  furnished, room_type, language, visibility, only_original_language, status,
  lat, lng, photos, created_at, view_count, contact_click_count, favorite_count
) values
${rows.join(",\n")}
on conflict (id) do nothing;

${KR_LISTINGS.flatMap((l) =>
  (l.translations ?? []).map(
    (t) =>
      `insert into public.listing_translations (listing_id, lang, title, description) values (${quote(l.id)}, ${quote(t.lang)}, ${quote(t.title)}, ${quote(t.description)}) on conflict (listing_id, lang) do nothing;`,
  ),
).join("\n")}

select count(*) as listings from public.listings;
`;

console.log(await runSql(sql, "seed"));
