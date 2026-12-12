import { useCallback, useEffect, useMemo, useState } from "react";

/**
 * Saved rooms on Zwihome.
 *
 * The Seoul board opens without accounts, so a heart is kept in this browser
 * (`localStorage`) instead of a member row. The shape is the same as the German
 * board's `listing_favorites` (`listing_id`, `created_at`), so switching to a
 * database later only changes where the list is read and written.
 */
export type FavoriteRow = { listing_id: string; created_at: string };

const KEY = "zwi-kr.favorites";

function read(): FavoriteRow[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (row): row is FavoriteRow =>
          typeof row === "object" &&
          row !== null &&
          typeof (row as FavoriteRow).listing_id === "string" &&
          typeof (row as FavoriteRow).created_at === "string",
      )
      .slice(0, 200);
  } catch {
    return [];
  }
}

const listeners = new Set<() => void>();

function write(rows: FavoriteRow[]) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(rows));
  } catch {
    // A browser that blocks storage keeps the heart for this page only.
  }
  for (const listener of listeners) listener();
}

/** The saved rooms after saving (`favorite: true`) or unsaving one room. */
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

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** The ids of the rooms this browser saved. */
export function useFavoriteIds(): Set<string> {
  const [rows, setRows] = useState<FavoriteRow[]>(read);
  useEffect(() => subscribe(() => setRows(read())), []);
  return useMemo(() => new Set(rows.map((row) => row.listing_id)), [rows]);
}

/** The saved rooms themselves, newest first. */
export function useFavoriteRows(): FavoriteRow[] {
  const [rows, setRows] = useState<FavoriteRow[]>(read);
  useEffect(() => subscribe(() => setRows(read())), []);
  return rows;
}

type Toggle = { listingId: string; favorite: boolean };

/** Saves or unsaves a room and answers `{toggle, pendingId}` for the button. */
export function useToggleFavorite(): {
  toggle: (input: Toggle) => void;
  pendingId: string | null;
} {
  const [pendingId, setPendingId] = useState<string | null>(null);
  const toggle = useCallback((input: Toggle) => {
    setPendingId(input.listingId);
    const rows = applyFavorite(read(), input.listingId, input.favorite);
    write(rows);
    setPendingId(null);
  }, []);
  return { toggle, pendingId };
}
