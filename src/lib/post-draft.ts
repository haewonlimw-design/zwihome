/**
 * The post form's draft, kept in the browser so a guest who is sent to sign up
 * does not lose what they wrote. Only the text of the form is stored, never the
 * chosen photos (a File cannot be serialised), and the draft is removed as soon
 * as the listing is published.
 */
import { isCity } from "./cities";
import { isMoveOutKind, type MoveOutKind } from "./filters";
import { isLang, type Lang } from "./i18n";
import { priceUnitFrom, type PriceUnit } from "./price-unit";
import { MAX_SIZE_SQM, MIN_SIZE_SQM } from "./room-size";

export const DRAFT_KEY = "zwi.post.draft";
export const DRAFT_VERSION = 1;

export type DraftForm = {
  title: string;
  description: string;
  city: string;
  district: string;
  move_in: string;
  move_out: string;
  /** `fixed`, `open_ended` or `tbd`; drafts from before this field are fixed. */
  move_out_kind: MoveOutKind;
  rent_warm: string;
  rent_kalt: string;
  price_unit: PriceUnit;
  deposit: string;
  anmeldung: "yes" | "no" | "negotiable";
  room_type: "wg" | "studio" | "flat";
  /** Whole ㎡, kept as typed; empty when the poster did not say. */
  size_sqm: string;
  furnished: boolean;
  language: Lang;
  /** The host keeps the room in its own words: no translation, own language only. */
  only_original_language: boolean;
  /** Empty for everyone but the Zwihome team; the server ignores it for them too. */
  external_contact: string;
};

export type SavedDraft = { savedAt: string; form: Partial<DraftForm> };

const DATE = /^\d{4}-\d{2}-\d{2}$/;

function text(value: unknown, max: number): string | undefined {
  return typeof value === "string" ? value.slice(0, max) : undefined;
}

/** Reads whatever was in localStorage into the fields it can trust. */
export function normalizeDraft(input: unknown): Partial<DraftForm> | null {
  if (typeof input !== "object" || input === null) return null;
  const raw = input as Record<string, unknown>;
  const form: Partial<DraftForm> = {};

  const title = text(raw["title"], 140);
  if (title !== undefined) form.title = title;
  const description = text(raw["description"], 6000);
  if (description !== undefined) form.description = description;
  if (isCity(raw["city"])) form.city = raw["city"];
  const district = text(raw["district"], 120);
  if (district !== undefined) form.district = district;
  const moveIn = text(raw["move_in"], 10);
  if (moveIn !== undefined && (moveIn === "" || DATE.test(moveIn))) form.move_in = moveIn;
  const moveOut = text(raw["move_out"], 10);
  if (moveOut !== undefined && (moveOut === "" || DATE.test(moveOut))) form.move_out = moveOut;
  if (isMoveOutKind(raw["move_out_kind"])) form.move_out_kind = raw["move_out_kind"];
  const rentWarm = text(raw["rent_warm"], 8);
  if (rentWarm !== undefined) form.rent_warm = rentWarm;
  const rentKalt = text(raw["rent_kalt"], 8);
  if (rentKalt !== undefined) form.rent_kalt = rentKalt;
  const deposit = text(raw["deposit"], 8);
  if (deposit !== undefined) form.deposit = deposit;
  if (raw["price_unit"] !== undefined) form.price_unit = priceUnitFrom(raw["price_unit"]);
  if (
    raw["anmeldung"] === "yes" ||
    raw["anmeldung"] === "no" ||
    raw["anmeldung"] === "negotiable"
  ) {
    form.anmeldung = raw["anmeldung"];
  }
  if (raw["room_type"] === "wg" || raw["room_type"] === "studio" || raw["room_type"] === "flat") {
    form.room_type = raw["room_type"];
  }
  const sizeSqm = text(raw["size_sqm"], 4);
  if (sizeSqm !== undefined && (sizeSqm === "" || isSizeInput(sizeSqm))) form.size_sqm = sizeSqm;
  if (typeof raw["furnished"] === "boolean") form.furnished = raw["furnished"];
  if (isLang(raw["language"])) form.language = raw["language"];
  if (typeof raw["only_original_language"] === "boolean") {
    form.only_original_language = raw["only_original_language"];
  }
  const external = text(raw["external_contact"], 300);
  if (external !== undefined) form.external_contact = external;

  return Object.keys(form).length === 0 ? null : form;
}

/** True for a draft value the size field would accept: 1 to 1000 ㎡. */
function isSizeInput(value: string): boolean {
  if (!/^\d{1,4}$/.test(value)) return false;
  const size = Number(value);
  return size >= MIN_SIZE_SQM && size <= MAX_SIZE_SQM;
}

/** JSON for localStorage; a version lets a later change ignore older drafts. */
export function serializeDraft(form: DraftForm, savedAt = new Date().toISOString()): string {
  return JSON.stringify({ version: DRAFT_VERSION, savedAt, form });
}

/** The draft in a stored string, or null when there is nothing usable. */
export function parseDraft(raw: string | null | undefined): SavedDraft | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as { version?: unknown; savedAt?: unknown; form?: unknown };
    if (parsed.version !== DRAFT_VERSION) return null;
    const form = normalizeDraft(parsed.form);
    if (!form) return null;
    return {
      savedAt: typeof parsed.savedAt === "string" ? parsed.savedAt : new Date().toISOString(),
      form,
    };
  } catch {
    return null;
  }
}

function storage(): Storage | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/** Stores the draft; a blocked storage (private mode) is not an error. */
export function saveDraft(form: DraftForm): void {
  const store = storage();
  if (!store) return;
  try {
    store.setItem(DRAFT_KEY, serializeDraft(form));
  } catch {
    // The draft is a convenience, not a requirement.
  }
}

export function loadDraft(): SavedDraft | null {
  const store = storage();
  if (!store) return null;
  try {
    return parseDraft(store.getItem(DRAFT_KEY));
  } catch {
    return null;
  }
}

export function clearDraft(): void {
  const store = storage();
  if (!store) return;
  try {
    store.removeItem(DRAFT_KEY);
  } catch {
    // Same as above.
  }
}

/** True when two forms would save the same draft, so typing does not rewrite it. */
export function sameDraft(a: DraftForm, b: DraftForm): boolean {
  return serializeDraft(a, "x") === serializeDraft(b, "x");
}
