import { createClient } from "@supabase/supabase-js";

import type { Database } from "@/integrations/supabase/types";

import { isSampleRoom, type Listing } from "./listings";
import { isMoveOutKind } from "./filters";
import { isLang, type Lang } from "./i18n";
import { priceUnitFrom } from "./price-unit";
import { roomSize } from "./room-size";

// `listing_favorites` links rooms and profiles too, so embedding the poster
// needs the room's own owner key named; without it PostgREST finds two paths.
const POSTER = "profiles!listings_owner_id_fkey(display_name, verified_type, verified_org)";

const COLUMNS = `id, owner_id, title, description, city, district, move_in, move_out, move_out_kind, rent_warm, price_unit, rent_kalt, deposit, anmeldung, furnished, room_type, size_sqm, language, visibility, only_original_language, status, view_count, contact_click_count, favorite_count, featured_until, lat, lng, photos, external_contact, created_at, ${POSTER}, listing_translations(lang, title, description)`;

// A database still without migration 0004 has no `city`; the search page keeps
// working and every room reads as Berlin until it is applied.
const COLUMNS_LEGACY = `id, owner_id, title, description, district, move_in, move_out, rent_warm, rent_kalt, deposit, anmeldung, furnished, room_type, language, visibility, status, lat, lng, photos, created_at, ${POSTER}, listing_translations(lang, title, description)`;

function publicClient() {
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
  return createClient<Database>(process.env["SUPABASE_URL"]!, key, {
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    // Opaque sb_ keys are not JWTs: send only apikey, not the default Authorization bearer.
    global: {
      fetch: (input, init) => {
        const h = new Headers(init?.headers);
        if (key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`) {
          h.delete("Authorization");
        }
        h.set("apikey", key);
        return fetch(input, { ...init, headers: h });
      },
    },
  });
}

type Client = ReturnType<typeof publicClient>;

async function signPhotos(sb: Client, paths: string[]): Promise<Map<string, string>> {
  const map = new Map<string, string>();
  if (paths.length === 0) return map;
  const { data } = await sb.storage.from("listing-photos").createSignedUrls(paths, 60 * 60 * 24);
  for (const item of data ?? []) {
    if (item.path && item.signedUrl) map.set(item.path, item.signedUrl);
  }
  return map;
}

type PublicProfile = {
  display_name?: string;
  verified_type?: string;
  verified_org?: string;
} | null;

function ownerVerified(profile: PublicProfile): Listing["owner_verified"] {
  const type = profile?.verified_type;
  return type === "student" || type === "work" ? type : "none";
}

function ownerOrg(profile: PublicProfile): string | null {
  const org = profile?.verified_org;
  return typeof org === "string" && org !== "" ? org : null;
}

export async function loadListings(idOrIds?: string | string[]): Promise<Listing[]> {
  const sb = publicClient();
  // One id answers a room link, several answer a saved list (any status, so a
  // room that was rented or hidden meanwhile is still named); none is the board.
  const ids = typeof idOrIds === "string" ? [idOrIds] : idOrIds;
  const run = async (columns: string) => {
    let query = sb
      .from("listings")
      .select(columns)
      .order("created_at", { ascending: false })
      .limit(300);
    query = ids && ids.length > 0 ? query.in("id", ids) : query.eq("status", "active");
    return await query;
  };
  let columns = COLUMNS;
  let result = await run(columns);
  if (result.error && /city/i.test(result.error.message)) {
    console.warn("[listings] city column missing (migration 0004); reading rooms without an area");
    columns = COLUMNS_LEGACY;
    result = await run(columns);
  }
  if (result.error && /external_contact/i.test(result.error.message)) {
    // No migration 0008 yet: rooms load without a proxy contact.
    console.warn("[listings] external_contact missing (migration 0008)");
    columns = columns.replace("photos, external_contact,", "photos,");
    result = await run(columns);
  }
  if (result.error && /move_out_kind/i.test(result.error.message)) {
    // No migration 0010 yet: every room has a fixed end date.
    console.warn("[listings] move_out_kind missing (migration 0010)");
    columns = columns.replace("move_out, move_out_kind,", "move_out,");
    result = await run(columns);
  }
  if (result.error && /size_sqm/i.test(result.error.message)) {
    // No migration 0009 yet: rooms load without a floor area.
    console.warn("[listings] size_sqm missing (migration 0009)");
    columns = columns.replace("room_type, size_sqm,", "room_type,");
    result = await run(columns);
  }
  if (result.error && /view_count/i.test(result.error.message)) {
    // No migration 0012 yet: a room reads as never opened.
    console.warn("[listings] view_count missing (migration 0012)");
    columns = columns.replace("status, view_count,", "status,");
    result = await run(columns);
  }
  if (result.error && /contact_click_count/i.test(result.error.message)) {
    // No migration 0013 yet: a proxy room reads as never contacted.
    console.warn("[listings] contact_click_count missing (migration 0013)");
    columns = columns.replace(", contact_click_count", "");
    result = await run(columns);
  }
  if (result.error && /favorite_count/i.test(result.error.message)) {
    // No migration 0014 yet: every room reads as unsaved.
    console.warn("[listings] favorite_count missing (migration 0014)");
    columns = columns.replace(", favorite_count", "");
    result = await run(columns);
  }
  if (result.error && /featured_until/i.test(result.error.message)) {
    // No migration 0018 yet: no room is boosted.
    console.warn("[listings] featured_until missing (migration 0018)");
    columns = columns.replace(", featured_until", "");
    result = await run(columns);
  }
  if (result.error && /only_original_language/i.test(result.error.message)) {
    // No migration 0021 yet: every room is translated and shown in any language.
    console.warn("[listings] only_original_language missing (migration 0021)");
    columns = columns.replace("visibility, only_original_language,", "visibility,");
    result = await run(columns);
  }
  if (result.error && /price_unit/i.test(result.error.message)) {
    // No migration 0007 yet: every room reads as a monthly rent.
    console.warn("[listings] price_unit missing (migration 0007)");
    columns = columns.replace("rent_warm, price_unit,", "rent_warm,");
    result = await run(columns);
  }
  if (result.error && /verified_(type|org)/i.test(result.error.message)) {
    // No migration 0005 yet: rooms load without badges.
    console.warn("[listings] verification columns missing (migration 0005)");
    columns = columns.replace(POSTER, "profiles!listings_owner_id_fkey(display_name)");
    result = await run(columns);
  }
  if (result.error) {
    console.error("[listings] load failed", result.error.message);
    return [];
  }
  const data = result.data as unknown as Record<string, unknown>[];
  const urls = await signPhotos(
    sb,
    data.flatMap((r) => (r["photos"] as string[]).filter((p) => !/^https?:\/\//.test(p))),
  );
  const rooms = data.map((r) => ({
    id: String(r["id"]),
    owner_id: String(r["owner_id"]),
    owner_name: (r["profiles"] as { display_name?: string } | null)?.display_name ?? "Member",
    owner_verified: ownerVerified(r["profiles"] as PublicProfile),
    owner_org: ownerOrg(r["profiles"] as PublicProfile),
    title: String(r["title"]),
    description: String(r["description"] ?? ""),
    // The opening board's demo rooms are marked in the title, not in a column.
    sample: isSampleRoom(String(r["title"] ?? "")),
    city: typeof r["city"] === "string" && r["city"] !== "" ? r["city"] : "Seoul",
    district: String(r["district"]),
    move_in: String(r["move_in"]),
    move_out: typeof r["move_out"] === "string" && r["move_out"] !== "" ? r["move_out"] : null,
    move_out_kind: isMoveOutKind(r["move_out_kind"])
      ? r["move_out_kind"]
      : r["move_out"]
        ? "fixed"
        : "open_ended",
    rent_warm: Number(r["rent_warm"]),
    price_unit: priceUnitFrom(r["price_unit"]),
    rent_kalt: typeof r["rent_kalt"] === "number" ? r["rent_kalt"] : null,
    deposit: Number(r["deposit"]),
    external_contact:
      typeof r["external_contact"] === "string" && r["external_contact"].trim() !== ""
        ? r["external_contact"].trim()
        : null,
    anmeldung: r["anmeldung"] as Listing["anmeldung"],
    furnished: r["furnished"] === true,
    room_type: r["room_type"] as Listing["room_type"],
    size_sqm: typeof r["size_sqm"] === "number" ? roomSize(r["size_sqm"]) : null,
    language: r["language"] as Listing["language"],
    visibility: r["visibility"] as Listing["visibility"],
    only_original_language: r["only_original_language"] === true,
    status: r["status"] as Listing["status"],
    view_count: typeof r["view_count"] === "number" ? r["view_count"] : 0,
    contact_click_count:
      typeof r["contact_click_count"] === "number" ? r["contact_click_count"] : 0,
    favorite_count: typeof r["favorite_count"] === "number" ? r["favorite_count"] : 0,
    featured_until:
      typeof r["featured_until"] === "string" && r["featured_until"] !== ""
        ? r["featured_until"]
        : null,
    lat: Number(r["lat"]),
    lng: Number(r["lng"]),
    photos: (r["photos"] as string[]).flatMap((p) => {
      // A photo is either a path in the listing-photos bucket (signed here) or
      // an absolute URL, which the opening sample rooms use.
      if (/^https?:\/\//.test(p)) return [p];
      const u = urls.get(p);
      return u ? [u] : [];
    }),
    created_at: String(r["created_at"]),
    translations: (
      r["listing_translations"] as { lang: string; title: string; description: string }[]
    ).map((t) => ({
      lang: t.lang as Listing["language"],
      title: t.title,
      description: t.description,
    })),
  }));
  // The board never shows a sample room: a visitor reads the real offer or an
  // honest empty board, never a room nobody rents. A link to one still opens
  // (the id query above), where the page says it is an example.
  return ids && ids.length > 0 ? rooms : rooms.filter((room) => !room.sample);
}

/** A listing's own words, for translating it without signing its photos. */
export type ListingText = {
  id: string;
  title: string;
  description: string;
  language: Lang;
  /** The host asked for their own words only: never translated. */
  only_original_language: boolean;
  translations: { lang: Lang; title: string; description: string }[];
};

/**
 * One listing's title, description and stored translations, read with the same
 * publishable-key client the board uses. Null when the room is not there (or
 * not visible to a visitor).
 */
export async function loadListingText(id: string): Promise<ListingText | null> {
  const sb = publicClient();
  const { data, error } = await sb
    .from("listings")
    .select(
      "id, title, description, language, only_original_language, listing_translations(lang, title, description)",
    )
    .eq("id", id)
    .maybeSingle();
  if (error || !data) {
    if (error) console.warn("[listings] text load failed", error.message);
    return null;
  }
  const row = data as unknown as Record<string, unknown>;
  const language = isLang(row["language"]) ? row["language"] : "en";
  return {
    id: String(row["id"]),
    title: String(row["title"] ?? ""),
    description: String(row["description"] ?? ""),
    language,
    only_original_language: row["only_original_language"] === true,
    translations: (
      (row["listing_translations"] ?? []) as { lang: string; title: string; description: string }[]
    )
      .filter((t) => isLang(t.lang))
      .map((t) => ({ lang: t.lang as Lang, title: t.title, description: t.description })),
  };
}

/** What the sitemap needs from a room: its address and when it last changed. */
export type ListingEntry = { id: string; created_at: string };

/**
 * Every active room's id and publish time, without signing photos — what
 * `/sitemap.xml` lists. An unreadable board gives an empty list rather than a
 * failed sitemap, so search engines still get the fixed pages.
 */
export async function loadActiveListingEntries(limit = 2000): Promise<ListingEntry[]> {
  try {
    const sb = publicClient();
    const { data, error } = await sb
      .from("listings")
      .select("id, title, created_at")
      .eq("status", "active")
      .order("created_at", { ascending: false })
      .limit(limit);
    if (error) {
      console.warn("[listings] sitemap load failed", error.message);
      return [];
    }
    return (data ?? [])
      .filter((r) => !isSampleRoom(String((r as Record<string, unknown>)["title"] ?? "")))
      .map((r) => ({
        id: String((r as Record<string, unknown>)["id"]),
        created_at: String((r as Record<string, unknown>)["created_at"] ?? ""),
      }));
  } catch (error) {
    console.warn("[listings] sitemap load failed", error);
    return [];
  }
}
