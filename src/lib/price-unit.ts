/**
 * What a rent figure means: a monthly rent (the normal Zwischenmiete case), a
 * weekly one or a nightly one. The database keeps `listings.price_unit` with
 * `'month'` as the default, so every room that existed before the column reads
 * as monthly.
 */
import type { TKey } from "./i18n";

export type PriceUnit = "month" | "week" | "day";

export const PRICE_UNITS: PriceUnit[] = ["month", "week", "day"];

export const DEFAULT_PRICE_UNIT: PriceUnit = "month";

/** Reads a stored or AI-extracted value, defaulting to a monthly rent. */
export function priceUnitFrom(value: unknown): PriceUnit {
  return value === "week" || value === "day" ? value : "month";
}

/** The i18n key for the short label shown next to a price ("/ month"). */
export function priceUnitKey(unit: PriceUnit): TKey {
  return unit === "week" ? "unit.week" : unit === "day" ? "unit.day" : "unit.month";
}

/** The i18n key for the longer form used in the post form ("per week"). */
export function priceUnitLongKey(unit: PriceUnit): TKey {
  return unit === "week" ? "post.unitWeek" : unit === "day" ? "post.unitDay" : "post.unitMonth";
}

/**
 * Approximate monthly cost, so a search with a monthly budget can still find a
 * room priced by the week or the night. 52 weeks and 365 days a year.
 */
export function monthlyEquivalent(amount: number, unit: PriceUnit): number {
  if (!Number.isFinite(amount) || amount < 0) return Number.POSITIVE_INFINITY;
  if (unit === "week") return (amount * 52) / 12;
  if (unit === "day") return (amount * 365) / 12;
  return amount;
}
