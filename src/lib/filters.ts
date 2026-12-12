import { isCity, OTHER_CITY } from "./cities";
import type { Lang } from "./i18n";
import { monthlyEquivalent, priceUnitFrom, type PriceUnit } from "./price-unit";

export type Anmeldung = "yes" | "no" | "negotiable";
export type RoomType = "wg" | "studio" | "flat";

/**
 * How a room's stay ends: on a date the poster gave (`fixed`), never within
 * the sublet (`open_ended`, stored as no end date), or at a date the poster
 * does not know yet (`tbd`). The two latter kinds keep `move_out` empty.
 */
export type MoveOutKind = "fixed" | "open_ended" | "tbd";

export function isMoveOutKind(value: unknown): value is MoveOutKind {
  return value === "fixed" || value === "open_ended" || value === "tbd";
}

export type Filters = {
  from?: string;
  to?: string;
  /** A German city from `cities.ts`; unset means all of Germany. */
  city?: string;
  district?: string;
  min?: number;
  max?: number;
  rentType?: "kalt";
  deposit?: number;
  anm?: Anmeldung;
  furn?: boolean;
  type?: RoomType;
  /**
   * Kept in the URL of older links, but no longer filters anything: every
   * listing shows on one pool while the language boards are switched off.
   */
  scope?: "mine";
  view?: "map";
};

export type Filterable = {
  move_in: string;
  /** Empty when the poster has no end date, or not one yet (`move_out_kind`). */
  move_out: string | null;
  /** Missing on records read before migration 0010: a fixed end date. */
  move_out_kind?: MoveOutKind;
  title?: string;
  description?: string;
  city: string;
  district: string;
  rent_warm: number;
  rent_kalt: number | null;
  deposit: number;
  anmeldung: Anmeldung;
  furnished: boolean;
  room_type: RoomType;
  language: Lang;
  visibility: "all" | "language";
  /**
   * Set by a host who wants the room in their own words only: it shows to a
   * reader of `language` and to nobody else, and is never translated. Missing
   * on records read before migration 0021, which behave as `false`.
   */
  only_original_language?: boolean;
  status: string;
  /** Missing on records read before migration 0007: a monthly rent. */
  price_unit?: PriceUnit;
};

const DATE = /^\d{4}-\d{2}-\d{2}$/;

function num(v: unknown): number | undefined {
  const n = typeof v === "number" ? v : typeof v === "string" && v !== "" ? Number(v) : NaN;
  return Number.isFinite(n) && n >= 0 ? Math.round(n) : undefined;
}

/** Reads filters from raw URL search params, dropping anything invalid. */
export function parseFilters(s: Record<string, unknown>): Filters {
  const f: Filters = {};
  const from = s["from"];
  const to = s["to"];
  const district = s["district"];
  const city = s["city"];
  if (typeof from === "string" && DATE.test(from)) f.from = from;
  if (typeof to === "string" && DATE.test(to)) f.to = to;
  if (isCity(city)) f.city = city;
  if (typeof district === "string" && district) f.district = district;
  const min = num(s["min"]);
  const max = num(s["max"]);
  const deposit = num(s["deposit"]);
  if (min !== undefined) f.min = min;
  if (max !== undefined) f.max = max;
  if (deposit !== undefined) f.deposit = deposit;
  if (s["rentType"] === "kalt") f.rentType = "kalt";
  const anm = s["anm"];
  if (anm === "yes" || anm === "no" || anm === "negotiable") f.anm = anm;
  if (s["furn"] === true || s["furn"] === "true") f.furn = true;
  const type = s["type"];
  if (type === "wg" || type === "studio" || type === "flat") f.type = type;
  if (s["scope"] === "mine") f.scope = "mine";
  if (s["view"] === "map") f.view = "map";
  return f;
}

/** The listing's stay overlaps the wanted stay (dates are ISO yyyy-mm-dd, so strings compare). */
export function datesOverlap(
  listing: { move_in: string; move_out: string | null },
  from?: string,
  to?: string,
): boolean {
  // A room with no end date (`기한 없음` / `종료일 미정`) runs past every wanted
  // end, so only its move-in can rule it out.
  if (from && listing.move_out !== null && listing.move_out < from) return false;
  if (to && listing.move_in > to) return false;
  return true;
}

/** Lower case, no German umlauts or accents, so "Großziethen" reads as "grossziethen". */
function plain(value: string): string {
  return value
    .toLowerCase()
    .replace(/ß/g, "ss")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .normalize("NFC")
    .trim();
}

/**
 * A town outside the covered cities is only known by what the poster wrote into
 * the neighbourhood field and into the title and description ("Teltow",
 * "Brandenburg an der Havel", "2-room flat in Großziethen"). The wanted place
 * matches when either side contains the other, so "Brandenburg" also finds
 * "Brandenburg an der Havel".
 */
function placeMatches(
  listing: { district: string; title?: string; description?: string },
  wanted: string,
): boolean {
  const needle = plain(wanted);
  if (needle === "") return true;
  const district = plain(listing.district);
  if (district !== "" && (district.includes(needle) || needle.includes(district))) return true;
  return [listing.title ?? "", listing.description ?? ""].some((value) =>
    plain(value).includes(needle),
  );
}

/**
 * While the language boards are switched off, every room appears in the one
 * shared pool. Kept as a function so the rule has one name and old saved
 * searches keep working.
 */
export function onBoard(
  _listing: { language: Lang; visibility: "all" | "language" },
  _viewerLang: Lang,
  _scope: "mine" | "all",
): boolean {
  return true;
}

export function matchesFilters(l: Filterable, f: Filters, viewerLang: Lang): boolean {
  if (l.status !== "active") return false;
  if (!onBoard(l, viewerLang, f.scope ?? "all")) return false;
  // A room the host posted in their own language only is not translated and
  // not shown to anyone reading another language: not on the board, not in the
  // map, not in a sentence search, and not in a saved-search mail (an alert
  // comes through here with the language its owner saved). The price of that
  // choice is a smaller audience, which the post form says out loud.
  if (l.only_original_language === true && l.language !== viewerLang) return false;
  if (!datesOverlap(l, f.from, f.to)) return false;
  if (f.city && l.city !== f.city) return false;
  if (f.district) {
    // A Berlin neighbourhood is a fixed name; anywhere else the district field
    // holds whatever town the poster typed, so it is read as a place name.
    if (f.city === OTHER_CITY) {
      if (!placeMatches(l, f.district)) return false;
    } else if (l.district !== f.district) {
      return false;
    }
  }
  if (f.min !== undefined || f.max !== undefined) {
    const unit = priceUnitFrom(l.price_unit);
    const raw = f.rentType === "kalt" ? l.rent_kalt : l.rent_warm;
    if (raw === null) return false;
    // The budget in the filter is a monthly figure; a weekly or nightly price
    // is compared by what it comes to over a month.
    const rent = monthlyEquivalent(raw, unit);
    if (f.min !== undefined && rent < f.min) return false;
    if (f.max !== undefined && rent > f.max) return false;
  }
  if (f.deposit !== undefined && l.deposit > f.deposit) return false;
  if (f.anm) {
    // "Possible" is the wider promise: a landlord who left the Anmeldung open to
    // discussion (negotiable) can still give one, so those rooms count as
    // possible too. Choosing "negotiable" or "not possible" stays exact.
    if (f.anm === "yes") {
      if (l.anmeldung !== "yes" && l.anmeldung !== "negotiable") return false;
    } else if (l.anmeldung !== f.anm) {
      return false;
    }
  }
  if (f.furn && !l.furnished) return false;
  if (f.type && l.room_type !== f.type) return false;
  return true;
}
