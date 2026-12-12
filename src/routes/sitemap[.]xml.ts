import { createFileRoute } from "@tanstack/react-router";

import { loadActiveListingEntries } from "@/lib/listings.server";
import { renderSitemap, sitemapEntries } from "@/lib/sitemap";

/**
 * `/sitemap.xml` — the fixed pages, the 57 city pages and every room that is
 * still open, so a search engine can walk the board without crawling filters.
 * Rooms are read with the board's own publishable-key client; a failed read
 * still returns the fixed pages rather than an error.
 */
export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: async () => {
        const rooms = await loadActiveListingEntries();
        return new Response(renderSitemap(sitemapEntries(rooms)), {
          status: 200,
          headers: {
            "content-type": "application/xml; charset=utf-8",
            "cache-control": "public, max-age=3600, s-maxage=3600",
          },
        });
      },
    },
  },
});
