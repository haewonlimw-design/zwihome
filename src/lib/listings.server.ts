/**
 * The Seoul board's data source.
 *
 * Zwihome runs on its own room list — `src/data/kr-listings.ts` — rather than
 * the German database, so a Seoul room can never appear on getzwi.de and a
 * German room can never appear here. The functions keep the shape the rest of
 * the app already expects (`Listing`, `ListingText`, `ListingEntry`), so
 * connecting a real Seoul database later is a change to this file alone.
 */
import type { Lang } from "./i18n";
import type { Listing } from "./listings";
import { KR_LISTINGS } from "@/data/kr-listings";

function byNewest(a: Listing, b: Listing): number {
  return a.created_at < b.created_at ? 1 : a.created_at > b.created_at ? -1 : 0;
}

/**
 * Every room on the board, or the rooms named by id (any status, so a room that
 * was rented or hidden meanwhile is still named by a link or a saved list).
 */
export async function loadListings(idOrIds?: string | string[]): Promise<Listing[]> {
  const ids = typeof idOrIds === "string" ? [idOrIds] : idOrIds;
  const rooms = [...KR_LISTINGS].sort(byNewest);
  if (ids && ids.length > 0) return rooms.filter((room) => ids.includes(room.id));
  return rooms.filter((room) => room.status === "active");
}

/** A listing's own words, for the original/translation toggle. */
export type ListingText = {
  id: string;
  title: string;
  description: string;
  language: Lang;
  /** The host asked for their own words only: never translated. */
  only_original_language: boolean;
  translations: { lang: Lang; title: string; description: string }[];
};

export async function loadListingText(id: string): Promise<ListingText | null> {
  const room = KR_LISTINGS.find((listing) => listing.id === id);
  if (!room) return null;
  return {
    id: room.id,
    title: room.title,
    description: room.description,
    language: room.language,
    only_original_language: room.only_original_language,
    translations: room.translations,
  };
}

/** What the sitemap needs from a room: its address and when it last changed. */
export type ListingEntry = { id: string; created_at: string };

/** Every active room's id and publish time — what `/sitemap.xml` lists. */
export async function loadActiveListingEntries(limit = 2000): Promise<ListingEntry[]> {
  return KR_LISTINGS.filter((room) => room.status === "active")
    .sort(byNewest)
    .slice(0, limit)
    .map((room) => ({ id: room.id, created_at: room.created_at }));
}
