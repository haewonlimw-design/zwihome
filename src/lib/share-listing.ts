/**
 * Where a shared room points.
 *
 * The address carries the reader's board language, so the person who opens the
 * link lands in the same language the sharer was reading, instead of the
 * browser's own guess. The caller hands in the origin, which is the live site
 * in the browser and the test's own string in a test.
 */
import type { Lang } from "./i18n";

export function listingShareUrl(id: string, lang: Lang, origin: string): string {
  const base = origin.replace(/\/+$/, "");
  return `${base}/listings/${id}?lang=${lang}`;
}
