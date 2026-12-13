import { describe, expect, it } from "vitest";

import {
  CITY_PAGES,
  cityAlternates,
  cityPageUrl,
  citySeo,
  cityStats,
  resolveCitySlug,
  roomsInCity,
} from "@/lib/city-page";
import { CITIES, cityLabel, findCity } from "@/lib/cities";
import { LANGS, translate } from "@/lib/i18n";
import { cityEntries, fixedEntries, renderSitemap, sitemapEntries } from "@/lib/sitemap";
import { SITE_URL } from "@/lib/site";

const HONGDAE = findCity("Mapo · Hongdae/Sinchon")!;
const ANAM = findCity("Seongbuk · Anam/KU")!;
const GANGNAM = findCity("Gangnam")!;

const ROOMS = [
  {
    city: "Mapo · Hongdae/Sinchon",
    anmeldung: "yes",
    rent_warm: 650000,
    price_unit: "month" as const,
  },
  {
    city: "Mapo · Hongdae/Sinchon",
    anmeldung: "negotiable",
    rent_warm: 820000,
    price_unit: "month" as const,
  },
  {
    city: "Mapo · Hongdae/Sinchon",
    anmeldung: "yes",
    rent_warm: 150000,
    price_unit: "week" as const,
  },
  { city: "Gangnam", anmeldung: "yes", rent_warm: 950000 },
];

describe("Seoul area landing pages", () => {
  it("gives every covered area one page, and no two the same address", () => {
    expect(CITY_PAGES).toHaveLength(CITIES.length);
    expect(CITY_PAGES).toHaveLength(19);
    const slugs = CITY_PAGES.map((page) => page.slug);
    expect(new Set(slugs).size).toBe(CITY_PAGES.length);
    for (const page of CITY_PAGES) {
      expect(page.slug, page.city.name).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
    }
    expect(slugs).toContain("gangnam");
    expect(slugs).toContain("mapo-hongdae-sinchon");
    expect(slugs).toContain("seongbuk-anam-ku");
    expect(slugs).toContain("jongno-hyehwa");
    expect(slugs).toContain("gwanak-snu");
    expect(slugs).toContain("dongjak-chung-ang-soongsil");
  });

  it("reads an address back to its area, accepting a shorter spelling", () => {
    const gangnam = resolveCitySlug("gangnam");
    expect(gangnam?.page.city.name).toBe("Gangnam");
    expect(gangnam?.canonical).toBe(true);

    const hongdae = resolveCitySlug("mapo-hongdae-sinchon");
    expect(hongdae?.page.city.name).toBe("Mapo · Hongdae/Sinchon");

    // A reader may type the district alone.
    expect(resolveCitySlug("mapo")?.page.city.name).toBe("Mapo · Hongdae/Sinchon");

    // Not an area of ours: the page answers 404 rather than a guess.
    expect(resolveCitySlug("berlin")).toBeUndefined();
    expect(resolveCitySlug("")).toBeUndefined();
    expect(resolveCitySlug("---")).toBeUndefined();
  });

  it("counts the rooms in one area, the 전입신고 ones and the rent there", () => {
    expect(roomsInCity(ROOMS, "Mapo · Hongdae/Sinchon")).toHaveLength(3);
    // Only a room that says yes counts: "negotiable" is not a promise.
    const stats = cityStats(ROOMS, "Mapo · Hongdae/Sinchon");
    expect(stats.rooms).toBe(3);
    expect(stats.anmeldung).toBe(2);
    // A weekly rent is counted at its monthly equivalent (₩150,000 × 52 / 12).
    expect(stats.averageRent).toBeCloseTo(
      Math.round((650000 + 820000 + (150000 * 52) / 12) / 3),
      -2,
    );
    expect(cityStats(ROOMS, "Gangnam")).toEqual({ rooms: 1, anmeldung: 1, averageRent: 950000 });
    expect(cityStats(ROOMS, "Nowon")).toEqual({ rooms: 0, anmeldung: 0, averageRent: null });
  });

  it("writes the title and description around the words each language searches", () => {
    const stats = cityStats(ROOMS, "Mapo · Hongdae/Sinchon");
    const ko = citySeo(HONGDAE, "ko", stats);
    expect(ko.title).toContain("마포 · 홍대/신촌");
    expect(ko.title).toContain("단기임대");
    expect(ko.description).toContain("3");
    expect(ko.description).toContain("전입신고");

    const en = citySeo(HONGDAE, "en", stats);
    expect(en.title).toContain("Mapo · Hongdae/Sinchon");
    expect(en.title.toLowerCase()).toContain("sublet");

    const zh = citySeo(HONGDAE, "zh", stats);
    expect(zh.title).toContain("麻浦");
    expect(zh.title).toContain("短租");

    const ja = citySeo(ANAM, "ja", stats);
    expect(ja.title).toContain("城北");

    // One room gets its own sentence in every language.
    const one = cityStats(ROOMS, "Gangnam");
    for (const lang of LANGS) {
      expect(citySeo(GANGNAM, lang, one).description, lang).not.toMatch(
        /1 Anzeigen|1 rooms|1개 매물/,
      );
    }
  });

  it("says there is nothing there yet, instead of promising rooms", () => {
    const nowon = findCity("Nowon")!;
    const empty = cityStats(ROOMS, "Nowon");
    for (const lang of LANGS) {
      const seo = citySeo(nowon, lang, empty);
      expect(seo.title, lang).toContain(cityLabel("Nowon", lang));
      expect(seo.description, lang).toBe(
        translate(lang, "city.descriptionEmpty", { city: cityLabel("Nowon", lang) }),
      );
      expect(seo.description, lang).not.toMatch(/\{rooms\}|\{anmeldung\}|\{rent\}/);
      expect(seo.description, lang).not.toMatch(/0 rooms|매물 0개|现有 0 套|0 Anzeigen/);
    }
  });

  it("points every language version at the Seoul site and names the one default", () => {
    const alternates = cityAlternates("gangnam");
    expect(alternates).toHaveLength(16);
    expect(alternates.map((a) => a.hreflang).sort()).toEqual(
      [
        "de",
        "en",
        "es",
        "fr",
        "hi",
        "it",
        "ja",
        "ko",
        "mn",
        "ne",
        "pt",
        "tr",
        "uz",
        "vi",
        "x-default",
        "zh",
      ].sort(),
    );
    for (const alternate of alternates) {
      expect(alternate.href.startsWith(`${SITE_URL}/city/gangnam`)).toBe(true);
    }
    expect(cityPageUrl("gangnam", "ko")).toBe(`${SITE_URL}/city/gangnam?lang=ko`);
    expect(cityPageUrl("gangnam")).toBe(`${SITE_URL}/city/gangnam`);
  });
});

describe("sitemap", () => {
  it("lists every area page with its language versions", () => {
    const cities = cityEntries();
    expect(cities).toHaveLength(CITY_PAGES.length);
    const locs = cities.map((entry) => entry.loc);
    expect(locs).toContain(`${SITE_URL}/city/gangnam`);
    expect(locs).toContain(`${SITE_URL}/city/mapo-hongdae-sinchon`);
    for (const entry of cities) {
      expect(entry.loc.startsWith(`${SITE_URL}/city/`), entry.loc).toBe(true);
      expect(entry.alternates).toHaveLength(16);
    }
  });

  it("lists the fixed pages and the rooms on the Seoul host, never a preview host", () => {
    const entries = sitemapEntries([{ id: "abc", created_at: "2026-12-12T10:00:00Z" }]);
    const fixed = fixedEntries();
    expect(fixed.map((entry) => entry.loc)).toContain(`${SITE_URL}/`);
    expect(fixed.map((entry) => entry.loc)).toContain(`${SITE_URL}/?lang=ko`);
    expect(entries.at(-1)).toEqual({
      loc: `${SITE_URL}/listings/abc`,
      lastmod: "2026-12-12",
    });
    expect(SITE_URL).toBe("https://zwihome.zwihome-kr.workers.dev");

    const xml = renderSitemap(entries);
    expect(xml).toContain('xmlns:xhtml="http://www.w3.org/1999/xhtml"');
    expect(xml).toContain(
      '<xhtml:link rel="alternate" hreflang="ko" href="https://zwihome.zwihome-kr.workers.dev/city/gangnam?lang=ko"/>',
    );
    expect(xml).not.toContain("getzwi.de");
    expect(xml).toContain("<lastmod>2026-12-12</lastmod>");
  });
});
