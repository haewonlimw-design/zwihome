/**
 * The city landing pages: one SEO page per covered city, `/city/$slug`.
 *
 * A city's page is its own address — `berlin`, `mannheim`, `munich` — built
 * from the city's English name so it reads the same in a link everywhere, with
 * the German spelling accepted as an alias (`muenchen` → `munich`). Everything
 * here is pure so the title, the description, the counts and the addresses can
 * be tested without a browser; the route only renders them.
 *
 * The keyword a page is written around depends on the reader's language: a
 * Korean speaker searches `베를린 단기임대` or `쯔비셴`, an English speaker
 * `Berlin sublet` or `Zwischenmiete`, a Chinese speaker `柏林短租`, and a German
 * speaker `Zwischenmiete Berlin`. The four strings live in `src/lib/i18n.ts`
 * under `city.*`, so the copy is translated with the rest of the UI.
 */
import { CITIES, cityLabel, findCity, type CityEntry } from "./cities";
import { LANGS, formatEuro, translate, type Lang } from "./i18n";
import { monthlyEquivalent, priceUnitFrom, type PriceUnit } from "./price-unit";
import { siteUrl } from "./site";

/** How a city's name becomes a URL: `München` → `munich`, `Gießen` → `giessen`. */
function slugify(value: string): string {
  return value
    .replace(/ä/g, "ae")
    .replace(/ö/g, "oe")
    .replace(/ü/g, "ue")
    .replace(/ß/g, "ss")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export type CityPage = {
  city: CityEntry;
  /** The canonical slug: the city's English name, ASCII only. */
  slug: string;
  /** Spellings that still lead here, such as `muenchen` or `halle-saale`. */
  aliases: string[];
};

function pageFor(city: CityEntry): CityPage {
  const slug = slugify(city.label.en ?? city.name);
  const aliases = new Set<string>();
  if (slugify(city.name) !== slug) aliases.add(slugify(city.name));
  // A reader often types just the district: `/city/mapo` should reach the
  // Hongdae/Sinchon page instead of a 404.
  const district = slugify((city.label.en ?? city.name).split("·")[0] ?? "");
  if (district && district !== slug) aliases.add(district);
  if (city.label.de) {
    const official = slugify(city.label.de);
    if (official !== slug) aliases.add(official);
  }
  return { city, slug, aliases: [...aliases] };
}

/** Every city with a page, in the catalogue's order (popular first). */
export const CITY_PAGES: CityPage[] = CITIES.map(pageFor);

const BY_SLUG = new Map<string, CityPage>(CITY_PAGES.map((page) => [page.slug, page]));
const BY_ALIAS = new Map<string, CityPage>(
  CITY_PAGES.flatMap((page) => page.aliases.map((alias) => [alias, page] as const)),
);

/**
 * The page a slug names, and whether it is the canonical spelling. `undefined`
 * means no city of ours — the caller answers 404 rather than a guess.
 */
export function resolveCitySlug(raw: string): { page: CityPage; canonical: boolean } | undefined {
  const slug = slugify(raw);
  if (slug === "") return undefined;
  const exact = BY_SLUG.get(slug);
  if (exact) return { page: exact, canonical: true };
  const alias = BY_ALIAS.get(slug);
  if (alias) return { page: alias, canonical: false };
  return undefined;
}

/** A city's own path, without a language: `/city/berlin`. */
export function cityPath(slug: string): string {
  return `/city/${slug}`;
}

/** A city's absolute address, in one language when one is named. */
export function cityPageUrl(slug: string, lang?: Lang): string {
  return siteUrl(lang ? `${cityPath(slug)}?lang=${lang}` : cityPath(slug));
}

/** Every language version plus the x-default the page declares. */
export function cityAlternates(slug: string): { hreflang: string; href: string }[] {
  return [
    ...LANGS.map((lang) => ({ hreflang: lang, href: cityPageUrl(slug, lang) })),
    { hreflang: "x-default", href: cityPageUrl(slug) },
  ];
}

/** The listing fields a city's numbers are counted from. */
export type CityRoom = {
  city: string;
  anmeldung: string;
  rent_warm: number;
  price_unit?: PriceUnit | null;
};

export type CityStats = {
  /** Rooms of this city on the board right now. */
  rooms: number;
  /** Of those, the ones where Anmeldung is possible (not just negotiable). */
  anmeldung: number;
  /** Average monthly rent, rounded to €10; null when the city has no room. */
  averageRent: number | null;
};

/** The rooms a city's page lists, in the board's own order. */
export function roomsInCity<T extends CityRoom>(rooms: T[], city: string): T[] {
  return rooms.filter((room) => room.city === city);
}

/**
 * What a city's page says at the top: how many rooms, how many take Anmeldung,
 * and what a month costs there. A weekly or nightly rent is counted at its
 * monthly equivalent, the same rule the search budget uses.
 */
export function cityStats(rooms: CityRoom[], city: string): CityStats {
  const mine = roomsInCity(rooms, city);
  const rents = mine
    .map((room) => monthlyEquivalent(room.rent_warm, priceUnitFrom(room.price_unit)))
    .filter((rent) => Number.isFinite(rent) && rent > 0);
  const average =
    rents.length > 0 ? Math.round(rents.reduce((a, b) => a + b, 0) / rents.length / 10) * 10 : null;
  return {
    rooms: mine.length,
    anmeldung: mine.filter((room) => room.anmeldung === "yes").length,
    averageRent: average,
  };
}

/**
 * The `<title>` and description a search result and a pasted link show. The
 * name is written in the reader's language (`뮌헨`, `Munich`, `慕尼黑`,
 * `München`), and the numbers are the city's own, so a thin city says so
 * instead of repeating a promise the board cannot keep.
 */
export function citySeo(
  city: CityEntry,
  lang: Lang,
  stats: CityStats,
): { title: string; description: string } {
  const name = cityLabel(city.name, lang);
  const title = translate(lang, "city.title", { city: name });
  const vars = { city: name, rooms: stats.rooms, rent: formatEuro(stats.averageRent ?? 0) };
  if (stats.rooms === 0) {
    return { title, description: translate(lang, "city.descriptionEmpty", { city: name }) };
  }
  // One room reads differently from several in every language — "1 Anzeigen"
  // is not German — so the singular has its own sentence.
  return {
    title,
    description:
      stats.rooms === 1
        ? translate(lang, "city.descriptionOne", vars)
        : translate(lang, "city.description", vars),
  };
}

/** The city behind a slug, for tests and for routes that already resolved one. */
export function cityOfSlug(slug: string): CityEntry | undefined {
  const resolved = resolveCitySlug(slug);
  return resolved?.page.city;
}

/** Kept for callers that hold a stored city name and want its page. */
export function pageOfCity(name: string): CityPage | undefined {
  const city = findCity(name);
  return city ? BY_SLUG.get(slugify(city.label.en ?? city.name)) : undefined;
}
