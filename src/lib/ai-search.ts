/**
 * The sentence search: what the AI may return, and how that becomes the search
 * screen's filters. Pure, so the conversion is unit tested and the server
 * function only has to add the model call and the quota.
 */
import { isCity } from "./cities";
import { DISTRICT_NAMES } from "./districts";
import type { Anmeldung, Filters, RoomType } from "./filters";
import { monthlyEquivalent, priceUnitFrom, type PriceUnit } from "./price-unit";

export type ParsedSearch = {
  city: string;
  district: string;
  startDate: string;
  endDate: string;
  minRent: number | null;
  maxRent: number | null;
  rentType: "warm" | "kalt" | "unknown";
  anmeldung: "yes" | "no" | "negotiable" | "unknown";
  roomType: "wg" | "studio" | "flat" | "unknown";
  furnished: boolean | null;
  /** The period the rent figures refer to; every budget is compared monthly. */
  priceUnit: PriceUnit;
};

const DATE = /^\d{4}-\d{2}-\d{2}$/;

function dateOrUndefined(value: string): string | undefined {
  return DATE.test(value) ? value : undefined;
}

function euro(value: number | null): number | undefined {
  if (value === null || !Number.isFinite(value) || value < 0) return undefined;
  return Math.round(value);
}

/**
 * Turns the model's answer into `Filters` for the search URL. A budget given
 * per week or per night is converted to the monthly figure the filters use, so
 * "bis 300 € pro Woche" still finds a room at 1 200 € Warmmiete.
 */
export function searchToFilters(parsed: ParsedSearch): Filters {
  const filters: Filters = {};
  const from = dateOrUndefined(parsed.startDate);
  const to = dateOrUndefined(parsed.endDate);
  if (from) filters.from = from;
  if (to) filters.to = to;

  if (isCity(parsed.city)) filters.city = parsed.city;
  const district = parsed.district.trim();
  if (district !== "") {
    if (filters.city === "Berlin") {
      if (DISTRICT_NAMES.includes(district)) filters.district = district;
    } else if (filters.city) {
      filters.district = district;
    }
  }

  const unit = priceUnitFrom(parsed.priceUnit);
  const min = euro(parsed.minRent);
  const max = euro(parsed.maxRent);
  if (min !== undefined) filters.min = Math.round(monthlyEquivalent(min, unit));
  if (max !== undefined) filters.max = Math.round(monthlyEquivalent(max, unit));
  if (filters.min !== undefined || filters.max !== undefined) {
    if (parsed.rentType === "kalt") filters.rentType = "kalt";
  }

  if (parsed.anmeldung !== "unknown") filters.anm = parsed.anmeldung as Anmeldung;
  if (parsed.roomType !== "unknown") filters.type = parsed.roomType as RoomType;
  if (parsed.furnished === true) filters.furn = true;
  return filters;
}

/** How many conditions the sentence actually produced (0 means "no filter"). */
export function filterCount(filters: Filters): number {
  let count = 0;
  if (filters.from) count += 1;
  if (filters.to) count += 1;
  if (filters.city) count += 1;
  if (filters.district) count += 1;
  if (filters.min !== undefined) count += 1;
  if (filters.max !== undefined) count += 1;
  if (filters.anm) count += 1;
  if (filters.type) count += 1;
  if (filters.furn) count += 1;
  return count;
}

/**
 * A short, stable key for a guest's IP so the quota table never stores the
 * address itself. FNV-1a, enough to keep visitors apart in a rate limit.
 */
export function guestKey(ip: string): string {
  const value = `zwi-search:${ip.trim() || "unknown"}`;
  let hash = 0x811c9dc5;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(36);
}

/** The client address out of the usual proxy headers. */
export function clientIp(headers: { get(name: string): string | null }): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return headers.get("x-real-ip")?.trim() || headers.get("cf-connecting-ip")?.trim() || "";
}
