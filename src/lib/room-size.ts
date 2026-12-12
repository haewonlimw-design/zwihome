/**
 * A room's floor area, kept as whole square metres (㎡). A sublet post gives it
 * in many spellings — 18㎡, 18 m², 18 qm, 18 sqm, 18 Quadratmeter, 49.04 m² —
 * so the pasted text is read here as well as by the AI, and either answer ends
 * up as the same small integer. Nothing about a missing or silly figure is an
 * error: the room simply has no size.
 */

/** Smallest and largest floor area the database accepts. */
export const MIN_SIZE_SQM = 1;
export const MAX_SIZE_SQM = 1000;

/**
 * The area as the listing stores it: a whole number of ㎡ between 1 and 1000.
 * 49.04 m² rounds to 49, and anything outside the range is treated as unknown.
 */
export function roomSize(value: number | null | undefined): number | null {
  if (value === null || value === undefined || !Number.isFinite(value)) return null;
  const rounded = Math.round(value);
  return rounded >= MIN_SIZE_SQM && rounded <= MAX_SIZE_SQM ? rounded : null;
}

/**
 * The units a post may print after the figure. `m2` is listed before `m²`
 * only for readability — the expression is case-insensitive and order does
 * not change which one matches first.
 */
const UNIT =
  "(?:㎡|m²|m2|qm|sq\\.?\\s?m|sqm|quadratmeter|square\\s?met(?:er|re)s?|平米|平方米|평방미터)";

const SIZE_IN_TEXT = new RegExp(`(\\d{1,4}(?:[.,]\\d{1,2})?)\\s*${UNIT}(?![\\p{L}\\p{N}])`, "giu");

/** A German or English decimal comma ("18,5 qm") read as 18.5. */
function toNumber(raw: string): number {
  return Number(raw.replace(",", "."));
}

/**
 * The first room size a pasted post mentions, or null. Used as the local
 * reader behind the AI, and to fill the field when the AI leaves it empty.
 */
export function roomSizeFromText(text: string): number | null {
  if (typeof text !== "string" || text === "") return null;
  for (const match of text.matchAll(SIZE_IN_TEXT)) {
    const figure = match[1];
    if (figure === undefined) continue;
    const size = roomSize(toNumber(figure));
    if (size !== null) return size;
  }
  return null;
}

/** `18㎡` as the cards and the detail page show it. */
export function formatSize(size: number): string {
  return `${size}㎡`;
}

/**
 * A size exactly as a model answered it: a number, or a written figure such as
 * "18 m²", "49.04" or "". Anything else is no size, so one odd answer never
 * costs the whole form.
 */
export function sizeFromAnswer(value: unknown): number | null {
  if (typeof value === "number") return roomSize(value);
  if (typeof value === "string") {
    return roomSizeFromText(value) ?? roomSize(Number(value.trim()));
  }
  return null;
}
