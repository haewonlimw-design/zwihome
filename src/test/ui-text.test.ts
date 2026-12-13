import { describe, expect, it } from "vitest";

import { countActiveFilters } from "@/components/filter-bar";
import { STRINGS, LANGS, interpolate, langFromTag, translate, type Lang } from "@/lib/i18n";
import { LEGAL } from "@/lib/legal";

describe("UI strings", () => {
  const english = Object.keys(STRINGS.en);

  it("has no empty text in any language", () => {
    for (const lang of LANGS) {
      for (const key of english) {
        const value = STRINGS[lang][key as keyof typeof STRINGS.en];
        expect(value, `${lang}:${key}`).toBeTruthy();
      }
    }
  });

  it("keeps the same keys in every language", () => {
    for (const lang of LANGS) {
      expect(Object.keys(STRINGS[lang]).sort()).toEqual(english.sort());
    }
  });

  it("fills placeholders and leaves unknown ones alone", () => {
    expect(interpolate("{n} rooms", { n: 3 })).toBe("3 rooms");
    expect(interpolate("© {year} Zwihome", {})).toBe("© {year} Zwihome");
    expect(translate("ko", "results.count", { n: 2 })).toContain("2");
  });

  it("prints no count of the launch places left in any language", () => {
    // The roster still holds the first 30 hosts, but no screen says how many
    // are left, so the old tally strings are gone rather than unused.
    for (const lang of LANGS) {
      const strings = STRINGS[lang] as Record<string, string>;
      for (const key of ["launch.seatsLeft", "launch.seatsCaption", "launch.spots"])
        expect(strings[key], `${lang}:${key}`).toBeUndefined();
      for (const [key, value] of Object.entries(strings))
        expect(value, `${lang}:${key}`).not.toMatch(/\{n\}\s*\/\s*30|\d+\s*\/\s*30/);
    }
  });

  it("maps browser tags to one of the fifteen languages", () => {
    expect(langFromTag("ko-KR")).toBe("ko");
    expect(langFromTag("zh-Hans-CN")).toBe("zh");
    expect(langFromTag("de-DE")).toBe("de");
    expect(langFromTag("ja-JP")).toBe("ja");
    expect(langFromTag("es-419")).toBe("es");
    expect(langFromTag("fr-FR")).toBe("fr");
    expect(langFromTag("it-CH")).toBe("it");
    expect(langFromTag("pt-BR")).toBe("pt");
    expect(langFromTag("tr-TR")).toBe("tr");
    expect(langFromTag("vi_VN")).toBe("vi");
    expect(langFromTag("hi-IN")).toBe("hi");
    expect(langFromTag("uz-UZ")).toBe("uz");
    expect(langFromTag("uz-Cyrl")).toBe("uz");
    expect(langFromTag("ne-NP")).toBe("ne");
    expect(langFromTag("mn-MN")).toBe("mn");
    // A language Zwihome does not speak reads as English, never as a guess.
    expect(langFromTag("nl-NL")).toBe("en");
    expect(langFromTag("")).toBe("en");
  });

  it("speaks fifteen languages, each in its own words", () => {
    expect(LANGS).toHaveLength(15);
    expect(translate("ja", "nav.search")).toBe("検索");
    expect(translate("es", "nav.search")).toBe("Buscar");
    expect(translate("fr", "nav.search")).toBe("Rechercher");
    expect(translate("it", "nav.search")).toBe("Cerca");
    expect(translate("pt", "nav.search")).toBe("Buscar");
    expect(translate("tr", "nav.search")).toBe("Ara");
    expect(translate("vi", "nav.search")).toBe("Tìm");
    expect(translate("hi", "nav.search")).toBe("खोजें");
    expect(translate("uz", "nav.search")).toBe("Qidirish");
    expect(translate("ne", "nav.search")).toBe("खोज्नुहोस्");
    expect(translate("mn", "nav.search")).toBe("Хайх");
  });
});

describe("Legal documents", () => {
  it("exists in all three languages with sections", () => {
    for (const page of ["impressum", "privacy", "terms"] as const) {
      for (const lang of LANGS) {
        const doc = LEGAL[page][lang];
        expect(doc.title, `${page}:${lang}`).toBeTruthy();
        expect(doc.intro, `${page}:${lang}`).toBeTruthy();
        expect(doc.sections.length, `${page}:${lang}`).toBeGreaterThan(2);
        for (const section of doc.sections) {
          expect(section.heading).toBeTruthy();
          expect(section.paragraphs.length).toBeGreaterThan(0);
        }
      }
    }
  });
});

describe("Operator details on the legal pages", () => {
  const text = (page: "impressum" | "privacy" | "terms", lang: Lang) =>
    [
      LEGAL[page][lang].intro,
      ...LEGAL[page][lang].sections.flatMap((section) => [section.heading, ...section.paragraphs]),
    ].join(" ");

  it("prints the real postal address and leaves no placeholder bracket", () => {
    for (const page of ["impressum", "privacy", "terms"] as const) {
      for (const lang of LANGS) {
        const body = text(page, lang);
        expect(body, `${page}:${lang}`).not.toMatch(/\[[^\]]*\]/);
        if (page === "impressum") {
          expect(body, `${page}:${lang}`).toContain("Haewon Lim");
          expect(body, `${page}:${lang}`).toContain("haewonlim.w@gmail.com");
        }
      }
    }
  });

  it("names one operator, with no invented phone, register or VAT number", () => {
    for (const lang of LANGS) {
      const body = text("impressum", lang);
      expect(body, lang).toContain("Haewon Lim");
      expect(body, lang).toContain("haewonlim.w@gmail.com");
      expect(body, lang).not.toMatch(/USt-IdNr|Umsatzsteuer|Handelsregister|Tel\.|Telefon:/);
    }
  });

  it("states the operator line and no placeholder or postal address", () => {
    for (const lang of LANGS) {
      const body = text("impressum", lang);
      expect(body, lang).not.toMatch(/c\/o/i);
      expect(body, lang).toContain("Haewon Lim");
    }
  });
});

describe("Active filter count", () => {
  it("counts changed filters but not the map view", () => {
    expect(countActiveFilters({})).toBe(0);
    expect(countActiveFilters({ view: "map" })).toBe(0);
    expect(countActiveFilters({ district: "Mitte", max: 700 })).toBe(2);
    expect(countActiveFilters({ city: "Berlin", district: "Mitte" })).toBe(2);
    expect(countActiveFilters({ from: "2027-01-01", furn: true, scope: "mine" })).toBe(2);
  });
});
