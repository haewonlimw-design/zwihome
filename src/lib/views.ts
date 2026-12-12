/**
 * A room's opens are counted once per browser tab session: the detail page can
 * mount twice (React's strict mode, a restored history entry) and the visitor
 * reloading the same room is not a new reader.
 *
 * Zwihome's opening board has no server counter, so the number a room already
 * carries is what the page shows; this keeps the once-per-session rule ready
 * for the day a Seoul database counts too.
 */
const viewKey = (listingId: string) => `zwi.viewed.${listingId}`;

function sessionStore(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.sessionStorage;
  } catch {
    // A browser that blocks storage still counts one open per page load.
    return null;
  }
}

/** True the first time a room is opened in this session, false for every repeat. */
export function firstViewOf(listingId: string, storage: Storage | null = sessionStore()): boolean {
  if (!listingId) return false;
  if (!storage) return true;
  try {
    if (storage.getItem(viewKey(listingId)) !== null) return false;
    storage.setItem(viewKey(listingId), "1");
    return true;
  } catch {
    return true;
  }
}

/** No server counter on the opening board: the room keeps the number it has. */
export async function recordListingView(listingId: string): Promise<number | null> {
  firstViewOf(listingId);
  return null;
}
