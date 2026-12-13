import { queryOptions } from "@tanstack/react-query";

import type { Anmeldung, MoveOutKind, RoomType } from "./filters";
import { LANG_LOCALE, translate, type Lang } from "./i18n";
import type { PriceUnit } from "./price-unit";
import { fetchListing, fetchListings } from "./listings.functions";

export type ListingStatus = "active" | "rented" | "hidden" | "expired";

export type Listing = {
  id: string;
  owner_id: string;
  owner_name: string;
  /** 🎓 student / 💼 work badge of the poster, when they verified. */
  owner_verified: "none" | "student" | "work";
  owner_org: string | null;
  title: string;
  description: string;
  /** German city; every listing carries one (older rooms are Berlin). */
  city: string;
  district: string;
  move_in: string;
  /** Null when the poster chose `기한 없음` or `종료일 미정` (see `move_out_kind`). */
  move_out: string | null;
  /** `fixed`, `open_ended` or `tbd`; older rooms are fixed. */
  move_out_kind: MoveOutKind;
  rent_warm: number;
  /** What the rent figure is for; monthly unless the poster said otherwise. */
  price_unit: PriceUnit;
  rent_kalt: number | null;
  deposit: number;
  /** Floor area in whole ㎡, when the poster gave one (older rooms: null). */
  size_sqm: number | null;
  /** Set only on proxy-posted rooms; such a room is arranged outside Zwihome. */
  external_contact: string | null;
  anmeldung: Anmeldung;
  furnished: boolean;
  room_type: RoomType;
  language: Lang;
  visibility: "all" | "language";
  /** The host keeps the room in its own words: no translation, own language only. */
  only_original_language: boolean;
  status: ListingStatus;
  /** How often the room's page was opened; free for every plan. */
  view_count: number;
  /** How often a visitor took a proxy room's outside contact; 0 elsewhere. */
  contact_click_count: number;
  /** How many members saved the room; public, and 0 on older rooms. */
  favorite_count: number;
  /** When a paid or launch boost runs out; null on every room without one. */
  featured_until: string | null;
  /**
   * The rent figure is the all-in monthly total: 관리비 and internet are already
   * inside it. Zwihome shows this on every card, so the number a reader
   * compares is the number they will actually pay.
   */
  fees_included?: boolean;
  /** A demo room from the opening board, not a real offer. */
  sample?: boolean;
  lat: number;
  lng: number;
  photos: string[];
  created_at: string;
  translations: { lang: Lang; title: string; description: string }[];
};

/**
 * The opening board's demo rooms are marked in their title — `[샘플] …` or
 * `[Sample] …` — because the table has no sample column. The board and the
 * sitemap leave them out, and a visitor who opens one by link is told it is an
 * example instead of being offered a contact form for a room nobody rents.
 */
export function isSampleRoom(title: string): boolean {
  return /^\s*\[\s*(샘플|sample)\s*\]/i.test(title);
}

export const listingsQuery = queryOptions({
  queryKey: ["listings"],
  queryFn: () => fetchListings(),
  staleTime: 30_000,
});

export const listingQuery = (id: string) =>
  queryOptions({
    queryKey: ["listings", id],
    queryFn: () => fetchListing({ data: { id } }),
    staleTime: 30_000,
  });

/** Title and description in the viewer's language when a translation exists. */
export function localized(l: Listing, lang: Lang, showOriginal = false) {
  const tr = l.language === lang ? undefined : l.translations.find((x) => x.lang === lang);
  if (!tr || showOriginal) {
    return { title: l.title, description: l.description, translated: false, hasTranslation: !!tr };
  }
  return { title: tr.title, description: tr.description, translated: true, hasTranslation: true };
}

export function formatDate(iso: string, lang: Lang): string {
  const date = new Date(`${iso}T00:00:00Z`);
  const own = ownDate(date, lang, true);
  if (own) return own;
  const locale = LANG_LOCALE[lang];
  return date.toLocaleDateString(locale, {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

/**
 * Dates for the three languages whose month names a browser does not always
 * carry: Chromium falls back to the system locale (a Korean "1월 2일" on a
 * Nepali page) or prints a pattern letter ("M01" in Uzbek). Their own tables
 * spell the date the way the rest of the page does.
 */
const OWN_MONTHS: Partial<Record<Lang, string[]>> = {
  uz: ["yan", "fev", "mar", "apr", "may", "iyun", "iyul", "avg", "sen", "okt", "noy", "dek"],
  ne: [
    "जनवरी",
    "फेब्रुअरी",
    "मार्च",
    "अप्रिल",
    "मे",
    "जुन",
    "जुलाई",
    "अगस्ट",
    "सेप्टेम्बर",
    "अक्टोबर",
    "नोभेम्बर",
    "डिसेम्बर",
  ],
};

const NEPALI_DIGITS = ["०", "१", "२", "३", "४", "५", "६", "७", "८", "९"];

/** A number in the digits the language prints: Nepali writes its own. */
function ownNumber(value: number, lang: Lang): string {
  const text = String(value);
  if (lang !== "ne") return text;
  return text.replace(/\d/g, (digit) => NEPALI_DIGITS[Number(digit)] ?? digit);
}

/** The date in the language's own words, or null for a language Intl handles. */
function ownDate(date: Date, lang: Lang, withYear: boolean): string | null {
  if (lang === "mn") {
    const day = `${date.getUTCMonth() + 1}-р сарын ${date.getUTCDate()}`;
    return withYear ? `${date.getUTCFullYear()} оны ${day}` : day;
  }
  const months = OWN_MONTHS[lang];
  if (!months) return null;
  const month = months[date.getUTCMonth()] ?? "";
  if (lang === "uz") {
    return withYear
      ? `${date.getUTCDate()}-${month}, ${date.getUTCFullYear()}`
      : `${date.getUTCDate()}-${month}`;
  }
  const day = ownNumber(date.getUTCDate(), lang);
  return withYear
    ? `${month} ${day}, ${ownNumber(date.getUTCFullYear(), lang)}`
    : `${month} ${day}`;
}

/**
 * The stay as a card, a detail row or a mail line shows it: a date range, or
 * "1 Feb 2027 – No end date" / "… – End date TBD" when the poster left the end
 * open. A room without a stored kind but without a date reads as open-ended.
 */
export function stayLabel(
  moveIn: string,
  moveOut: string | null,
  kind: MoveOutKind | null | undefined,
  lang: Lang,
): string {
  const from = formatDate(moveIn, lang);
  if (moveOut) return `${from} – ${formatDate(moveOut, lang)}`;
  return `${from} – ${translate(lang, kind === "tbd" ? "dates.tbd" : "dates.openEnded")}`;
}

/** A day and month without the year, for the one-line metadata under a card. */
export function shortDate(iso: string, lang: Lang): string {
  const date = new Date(`${iso}T00:00:00Z`);
  const own = ownDate(date, lang, false);
  if (own) return own;
  const locale = LANG_LOCALE[lang];
  return date.toLocaleDateString(locale, {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
}

/**
 * The stay as a card shows it on one line ("2월 1일 – 7월 31일"): the same range
 * as `stayLabel` without the year, so place, dates and size fit on one line.
 */
export function cardStayLabel(
  moveIn: string,
  moveOut: string | null,
  kind: MoveOutKind | null | undefined,
  lang: Lang,
): string {
  const from = shortDate(moveIn, lang);
  if (moveOut) return `${from} – ${shortDate(moveOut, lang)}`;
  return `${from} – ${translate(lang, kind === "tbd" ? "dates.tbd" : "dates.openEnded")}`;
}
