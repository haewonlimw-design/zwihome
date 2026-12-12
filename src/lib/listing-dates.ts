import { z } from "zod";

/**
 * A stay date exactly as the form holds it and Postgres keeps it: `YYYY-MM-DD`
 * with a four-digit year. A date input still lets a keyboard user over-type the
 * year — Chrome accepts `202702-01-01` — and Postgres stores that string as
 * written, so every card and mail line then reads "Invalid Date". The rules
 * live here once, and both the form check and the row builder that writes to
 * the database run them, so a date nobody can read never reaches a listing.
 */
export const MIN_STAY_YEAR = 2025;
export const MAX_STAY_YEAR = 2035;

/** Why a typed date cannot be used: not a date at all, or a year off the range. */
export type StayDateProblem = "format" | "range";

const DAY = /^(\d{4})-(\d{2})-(\d{2})$/;

/**
 * What is wrong with a typed date, or null when it can be stored. A year typed
 * with more or fewer than four digits (`202702-01-01`, `27-02-01`) is reported
 * as the range being wrong, because that is what the host has to fix; a broken
 * month or day (`2027-13-01`, `2027-02-30`, `01.02.2027`) is a format problem.
 */
export function stayDateProblem(value: string): StayDateProblem | null {
  const raw = value.trim();
  const head = raw.split("-")[0] ?? "";
  if (/^\d+$/.test(head)) {
    if (head.length !== 4) return "range";
    const year = Number(head);
    if (year < MIN_STAY_YEAR || year > MAX_STAY_YEAR) return "range";
  }
  const match = DAY.exec(raw);
  if (!match) return "format";
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return "format";
  // 31 February and 29 February in a common year are not dates either.
  const probe = new Date(Date.UTC(year, month - 1, day));
  if (
    probe.getUTCFullYear() !== year ||
    probe.getUTCMonth() !== month - 1 ||
    probe.getUTCDate() !== day
  ) {
    return "format";
  }
  return null;
}

/** Whether a date can be stored and read back as the day it names. */
export function isStayDate(value: string): boolean {
  return stayDateProblem(value) === null;
}

/** One stored date, for code that has to check dates before writing them. */
export const stayDateSchema = z.string().refine((value) => stayDateProblem(value) === null, {
  message: `A stay date is YYYY-MM-DD with a year from ${MIN_STAY_YEAR} to ${MAX_STAY_YEAR}.`,
});

/** The two dates a listing carries; the end may be absent when the stay is open. */
export const stayDatesSchema = z.object({
  move_in: stayDateSchema,
  move_out: stayDateSchema.nullable(),
});

/**
 * The last check before a row is handed to the database. The forms check the
 * same rules first and show the host which field to fix, so reaching this with
 * a bad date means the caller skipped that check.
 */
export function assertStayDates(dates: { move_in: string; move_out: string | null }): void {
  const parsed = stayDatesSchema.safeParse(dates);
  if (!parsed.success) {
    throw new RangeError(parsed.error.issues[0]?.message ?? "Unusable stay date");
  }
}
