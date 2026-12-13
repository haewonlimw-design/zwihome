import { supabase } from "@/integrations/supabase/client";
import { LANG_LOCALE, type Lang } from "./i18n";

/**
 * December's launch event, in the numbers every screen quotes.
 *
 * A boost is one week at ₩5,000. Paid checkout is not wired yet, so the launch
 * hands the first 30 hosts two free passes each (₩10,000 worth); a pass is one tap
 * and adds seven days, so two taps keep a room on top for a fortnight.
 *
 * "The first 30 hosts" are the hosts the passes were *given* to — one row per
 * host in `featured_launch_claims`, granted when they publish their own room
 * or receive one from the operator — not the hosts who happened to tap a pass.
 */
/** The German board's euro price for the same week; the Seoul screens quote ₩5,000 in `launch.price`. */
export const FEATURED_PRICE_EUR = 5;
export const FEATURED_DAYS = 7;
export const LAUNCH_HOST_LIMIT = 30;
export const LAUNCH_PASSES_PER_HOST = 2;
/** The event closes at the end of 31 December 2026 (Berlin time). */
export const LAUNCH_EVENT_ENDS = Date.parse("2026-12-31T23:59:59+01:00");

export type LaunchBoostStatus = {
  hostLimit: number;
  hostsClaimed: number;
  seatsLeft: number;
  perHost: number;
  /** Whether this viewer holds one of the 30 host places; null while signed out. */
  mineClaimed: boolean | null;
  /** Whether this viewer is an operator or internal account, outside the event. */
  mineExcluded: boolean | null;
  /** Passes this viewer already used; null while signed out. */
  mineUsed: number | null;
  /** Passes this viewer has left; null while signed out. */
  mineLeft: number | null;
};

const EMPTY_STATUS: LaunchBoostStatus = {
  hostLimit: LAUNCH_HOST_LIMIT,
  hostsClaimed: 0,
  seatsLeft: LAUNCH_HOST_LIMIT,
  perHost: LAUNCH_PASSES_PER_HOST,
  mineClaimed: null,
  mineExcluded: null,
  mineUsed: null,
  mineLeft: null,
};

function number(value: unknown, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

/**
 * The RPC answer as the screens read it. Older payloads, a null and a missing
 * field all fall back to the launch numbers instead of hiding the offer.
 */
export function readLaunchStatus(raw: unknown): LaunchBoostStatus {
  let value = raw;
  if (typeof value === "string") {
    try {
      value = JSON.parse(value);
    } catch {
      value = null;
    }
  }
  if (!value || typeof value !== "object") return { ...EMPTY_STATUS };
  const row = value as Record<string, unknown>;
  const hostLimit = number(row["host_limit"], LAUNCH_HOST_LIMIT);
  const hostsClaimed = Math.max(0, number(row["hosts_claimed"], 0));
  const perHost = number(row["per_host"], LAUNCH_PASSES_PER_HOST);
  const mineUsed =
    typeof row["mine_used"] === "number" && Number.isFinite(row["mine_used"])
      ? Math.max(0, row["mine_used"] as number)
      : null;
  const mineClaimed = typeof row["mine_claimed"] === "boolean" ? row["mine_claimed"] : null;
  const mineExcluded = typeof row["mine_excluded"] === "boolean" ? row["mine_excluded"] : null;
  return {
    hostLimit,
    hostsClaimed,
    seatsLeft: Math.max(0, hostLimit - hostsClaimed),
    perHost,
    mineClaimed,
    mineExcluded,
    mineUsed,
    mineLeft: mineUsed === null ? null : Math.max(0, perHost - mineUsed),
  };
}

/**
 * Whether the viewer may spend a pass right now. A host whose seat is already
 * taken keeps their passes after the 30th place goes, so the seat — not the
 * number of places left — decides this.
 */
export function canUsePass(status: LaunchBoostStatus | undefined): boolean {
  if (!status) return false;
  if (status.mineExcluded === true) return false;
  if (status.mineClaimed === null) return false;
  if (status.mineLeft === null || status.mineLeft <= 0) return false;
  return status.mineClaimed || status.seatsLeft > 0;
}

/** A full roster with no seat for the viewer: the offer is over for them. */
export function launchClosedFor(status: LaunchBoostStatus | undefined): boolean {
  return !!status && status.seatsLeft === 0 && status.mineClaimed !== true;
}

/** A room on top of the board while its boost has not run out. */
export function isFeatured(
  room: { featured_until: string | null },
  now: number = Date.now(),
): boolean {
  if (!room.featured_until) return false;
  const until = Date.parse(room.featured_until);
  return Number.isFinite(until) && until > now;
}

/**
 * The board's order: boosted rooms first, each group newest first. The read
 * already sorts by `created_at`, so the sort is stable and only lifts the
 * boosted rooms.
 */
export function featuredFirst<T extends { featured_until: string | null; created_at: string }>(
  rooms: T[],
  now: number = Date.now(),
): T[] {
  return [...rooms].sort((a, b) => {
    const aUp = isFeatured(a, now) ? 1 : 0;
    const bUp = isFeatured(b, now) ? 1 : 0;
    if (aUp !== bUp) return bUp - aUp;
    return Date.parse(b.created_at) - Date.parse(a.created_at);
  });
}

/** Until what day a boost runs, in the reader's own date style. */
export function boostEndLabel(iso: string, lang: Lang): string {
  const when = new Date(iso);
  if (Number.isNaN(when.getTime())) return "";
  return when.toLocaleDateString(LANG_LOCALE[lang], {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

/** Whether the launch offer is still open (until the end of 31 December). */
export function launchOpen(now: number = Date.now()): boolean {
  return now <= LAUNCH_EVENT_ENDS;
}

export async function fetchLaunchBoostStatus(): Promise<LaunchBoostStatus> {
  const { data, error } = await supabase.rpc("zwi_launch_boost_status");
  if (error) {
    console.warn("[featured] status unavailable", error.message);
    return { ...EMPTY_STATUS };
  }
  return readLaunchStatus(data);
}

export type TakePassResult = {
  ok: boolean;
  reason:
    "signin" | "not_found" | "not_owner" | "used_all" | "sold_out" | "internal" | "error" | "ok";
  featuredUntil: string | null;
  mineLeft: number | null;
  seatsLeft: number | null;
};

export function readTakePassResult(raw: unknown): TakePassResult {
  let value = raw;
  if (typeof value === "string") {
    try {
      value = JSON.parse(value);
    } catch {
      value = null;
    }
  }
  const row = (value && typeof value === "object" ? value : {}) as Record<string, unknown>;
  const ok = row["ok"] === true;
  const reason = typeof row["reason"] === "string" ? row["reason"] : ok ? "ok" : "error";
  const used = typeof row["mine_used"] === "number" ? (row["mine_used"] as number) : null;
  const perHost = number(row["per_host"], LAUNCH_PASSES_PER_HOST);
  const hosts = number(row["hosts_claimed"], 0);
  return {
    ok,
    reason: reason as TakePassResult["reason"],
    featuredUntil: typeof row["featured_until"] === "string" ? row["featured_until"] : null,
    mineLeft: used === null ? null : Math.max(0, perHost - used),
    seatsLeft: reason === "sold_out" ? 0 : Math.max(0, LAUNCH_HOST_LIMIT - hosts),
  };
}

/** Why a pass could not be spent, as the key of the sentence that says it. */
export function passProblemKey(
  result: TakePassResult,
): "launch.passSoldOut" | "launch.passNone" | "launch.signIn" | "launch.passError" {
  if (result.reason === "sold_out") return "launch.passSoldOut";
  if (result.reason === "used_all") return "launch.passNone";
  if (result.reason === "signin" || result.reason === "not_owner" || result.reason === "not_found")
    return "launch.signIn";
  // An operator or test account stays outside the event (the database refuses
  // it), but the screen only says the pass did not go through.
  return "launch.passError";
}

/** Spend one pass on the caller's own room. */
export async function takeLaunchPass(listingId: string): Promise<TakePassResult> {
  const { data, error } = await supabase.rpc("use_launch_boost_pass", {
    p_listing_id: listingId,
  });
  if (error) {
    console.warn("[featured] pass failed", error.message);
    return { ok: false, reason: "error", featuredUntil: null, mineLeft: null, seatsLeft: null };
  }
  return readTakePassResult(data);
}

/** The operator's switch: days > 0 boosts, 0 clears. */
export async function adminSetFeatured(listingId: string, days: number): Promise<boolean> {
  const { data, error } = await supabase.rpc("admin_set_featured", {
    p_listing_id: listingId,
    p_days: days,
  });
  if (error) {
    console.warn("[featured] admin switch failed", error.message);
    return false;
  }
  const row = (data && typeof data === "object" ? data : {}) as Record<string, unknown>;
  return row["ok"] === true;
}
