import { queryOptions, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo } from "react";
import { toast } from "sonner";

import { useAuth } from "@/hooks/use-auth";
import { useLang } from "@/hooks/use-lang";
import { supabase } from "@/integrations/supabase/client";

/** One saved room: the row `listing_favorites` keeps for a member. */
export type FavoriteRow = { listing_id: string; created_at: string };

/** Query key of a member's saved rooms; the room list hangs below it. */
export const favoritesKey = (userId: string | null) => ["favorites", userId ?? "guest"] as const;

/** The rooms themselves, as the account page shows them. */
export const favoriteRoomsKey = (userId: string | null) =>
  [...favoritesKey(userId), "rooms"] as const;

/**
 * The saved rooms after saving (`favorite: true`) or unsaving one room: the new
 * save goes to the top, an unsave drops the row, and saving twice keeps one row.
 */
export function applyFavorite(
  rows: FavoriteRow[],
  listingId: string,
  favorite: boolean,
  now = new Date().toISOString(),
): FavoriteRow[] {
  const rest = rows.filter((row) => row.listing_id !== listingId);
  if (!favorite) return rest;
  return [{ listing_id: listingId, created_at: now }, ...rest];
}

export function favoritesQueryOptions(userId: string | null) {
  return queryOptions({
    queryKey: favoritesKey(userId),
    enabled: !!userId,
    staleTime: 30_000,
    queryFn: async (): Promise<FavoriteRow[]> => {
      if (!userId) return [];
      const { data, error } = await supabase
        .from("listing_favorites")
        .select("listing_id, created_at")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(200);
      if (error) throw error;
      return (data ?? []) as FavoriteRow[];
    },
  });
}

/** The ids of the rooms the viewer saved; empty for a visitor. */
export function useFavoriteIds(): Set<string> {
  const { user } = useAuth();
  const query = useQuery(favoritesQueryOptions(user?.id ?? null));
  return useMemo(() => new Set((query.data ?? []).map((row) => row.listing_id)), [query.data]);
}

type Toggle = { listingId: string; favorite: boolean };

/**
 * Saves or unsaves a room: the heart flips at once, the row is written in the
 * background, and a failed write puts the heart back where it was.
 */
export function useToggleFavorite() {
  const { t } = useLang();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const key = favoritesKey(user?.id ?? null);

  const mutation = useMutation({
    mutationFn: async ({ listingId, favorite }: Toggle) => {
      if (!user) throw new Error("signed out");
      if (favorite) {
        const { error } = await supabase
          .from("listing_favorites")
          .insert({ user_id: user.id, listing_id: listingId });
        // 23505: the room is already saved (a double tap, or another tab).
        if (error && error.code !== "23505") throw error;
        return;
      }
      const { error } = await supabase
        .from("listing_favorites")
        .delete()
        .eq("user_id", user.id)
        .eq("listing_id", listingId);
      if (error) throw error;
    },
    onMutate: async ({ listingId, favorite }) => {
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<FavoriteRow[]>(key) ?? [];
      queryClient.setQueryData(key, applyFavorite(previous, listingId, favorite));
      return { previous };
    },
    onError: (_error, _vars, context) => {
      if (context) queryClient.setQueryData(key, context.previous);
      toast.error(t("favorite.error"));
    },
    // The room list below the ids is rebuilt from the database either way.
    onSettled: () => queryClient.invalidateQueries({ queryKey: key }),
  });

  return {
    toggle: (listingId: string, favorite: boolean) => mutation.mutate({ listingId, favorite }),
    /** The room whose write is still in flight, if any. */
    pendingId: mutation.isPending ? (mutation.variables?.listingId ?? null) : null,
  };
}
