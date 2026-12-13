/**
 * `/sitemap.xml` as data.
 *
 * The sitemap is built here rather than in the route so what a crawler is told
 * can be tested: the fixed pages in every language, one entry per city page
 * with all its language versions declared as alternates, and every room that
 * is still open. All addresses are absolute and built from `SITE_URL`, so an
 * entry can never point at the Netlify preview host by accident.
 */
import { CITY_PAGES, cityAlternates, cityPageUrl } from "./city-page";
import { LANGS } from "./i18n";
import { SITE_URL } from "./site";

export type SitemapEntry = {
  loc: string;
  lastmod?: string;
  /** The page's other language versions, declared where the URL is listed. */
  alternates?: { hreflang: string; href: string }[];
};

/** Pages a visitor can open without signing in. */
export const SITEMAP_PAGES = [
  "/",
  "/about",
  "/safety",
  "/contact",
  "/post",
  "/impressum",
  "/privacy",
  "/terms",
] as const;

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export function fixedEntries(): SitemapEntry[] {
  const entries: SitemapEntry[] = SITEMAP_PAGES.map((page) => ({ loc: `${SITE_URL}${page}` }));
  // The board reads the visiting language from `?lang=`, so each one is its own URL.
  for (const lang of LANGS) entries.push({ loc: `${SITE_URL}/?lang=${lang}` });
  return entries;
}

/**
 * One entry per city, carrying every language version and the x-default, so a
 * crawler reads these as one page in fifteen languages rather than fifteen copies
 * of one page.
 */
export function cityEntries(): SitemapEntry[] {
  return CITY_PAGES.map((page) => ({
    loc: cityPageUrl(page.slug),
    alternates: cityAlternates(page.slug),
  }));
}

export function roomEntries(rooms: { id: string; created_at?: string }[]): SitemapEntry[] {
  return rooms.map((room) => ({
    loc: `${SITE_URL}/listings/${room.id}`,
    ...(room.created_at ? { lastmod: room.created_at.slice(0, 10) } : {}),
  }));
}

export function renderSitemap(entries: SitemapEntry[]): string {
  const lines = entries.map((entry) => {
    const lastmod = entry.lastmod ? `<lastmod>${escapeXml(entry.lastmod)}</lastmod>` : "";
    const alternates = (entry.alternates ?? [])
      .map(
        (alternate) =>
          `<xhtml:link rel="alternate" hreflang="${escapeXml(alternate.hreflang)}" href="${escapeXml(alternate.href)}"/>`,
      )
      .join("");
    return `  <url><loc>${escapeXml(entry.loc)}</loc>${lastmod}${alternates}</url>`;
  });
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
    ...lines,
    "</urlset>",
    "",
  ].join("\n");
}

/** Every address the sitemap lists, in the order it lists them. */
export function sitemapEntries(rooms: { id: string; created_at?: string }[]): SitemapEntry[] {
  return [...fixedEntries(), ...cityEntries(), ...roomEntries(rooms)];
}
