import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/integrations/supabase/types";

import type { Listing } from "./listings";
import { loadListings } from "./listings.server";

/** How many saved rooms the account page shows. */
export const FAVORITES_LIMIT = 200;

/**
 * The rooms the caller saved, newest save first. The rows are read with the
 * caller's own token, so the policies hand back only that member's list; the
 * rooms themselves load the same way a shared room link does.
 */
export async function loadFavoriteListings(
  supabase: SupabaseClient<Database>,
  userId: string,
): Promise<Listing[]> {
  const { data, error } = await supabase
    .from("listing_favorites")
    .select("listing_id, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(FAVORITES_LIMIT);
  if (error) {
    console.error("[favorites] read failed", error.message);
    return [];
  }
  const ids = (data ?? []).map((row) => row.listing_id);
  if (ids.length === 0) return [];
  const rooms = await loadListings(ids);
  const order = new Map(ids.map((id, index) => [id, index]));
  return rooms.sort((a, b) => (order.get(a.id) ?? ids.length) - (order.get(b.id) ?? ids.length));
}
