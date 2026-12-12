import { createServerFn } from "@tanstack/react-start";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

import { loadFavoriteListings } from "./favorites.server";

/** The account page's saved rooms; only the caller's own list is returned. */
export const fetchFavoriteListings = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => loadFavoriteListings(context.supabase, context.userId));
