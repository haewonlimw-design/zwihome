/**
 * Sends saved-search email alerts for newly published rooms.
 *
 * Two outside pieces are needed and both are optional in a fresh environment:
 * `RESEND_API_KEY` (the mail provider) and one way to read other members' saved
 * searches, which row-level security keeps closed to the app's publishable key.
 * That second part is `SUPABASE_SERVICE_ROLE_KEY` when the hosting provides it,
 * and otherwise the server secret (`ZWI_VERIFICATION_SECRET`) in front of the
 * `zwi_alert_*` database functions of migration 0016 — see
 * `secured-db.server.ts`. When neither is available the dispatch is skipped with
 * a log line and listing creation is never affected.
 *
 * One more environment value is used: `APP_BASE_URL` (e.g.
 * "https://zwi.example") for the links in the email. Without it the request's
 * own origin is used, which is right for both the live site and local dev.
 */
import { createClient } from "@supabase/supabase-js";
import { getRequest } from "@tanstack/react-start/server";

import type { Database } from "@/integrations/supabase/types";

import { emailDeliveryReady } from "./delivery-ready.server";
import { isMoveOutKind, type Anmeldung, type RoomType } from "./filters";
import { isLang, type Lang } from "./i18n";
import { mailKey, sendMail } from "./mail.server";
import { callSecuredRpc, rpcSecret, securedDbReady, serviceRoleKey } from "./secured-db.server";
import {
  buildAlertEmail,
  matchesAlert,
  searchSignature,
  type Alert,
  type AlertListing,
  type AlertRentType,
  type AlertScope,
} from "./alerts";

/** Resend's free tier allows two requests a second; stay below it. */
const SEND_GAP_MS = 400;
/** A single listing should never fan out further than this. */
const MAX_ALERTS_PER_LISTING = 200;

const ALERT_COLUMNS =
  "id, user_id, language, move_in, move_out, city, district, min_rent, max_rent, rent_type, deposit, anmeldung, furnished, room_type, scope, last_notified_at";
const ALERT_COLUMNS_LEGACY =
  "id, user_id, language, move_in, move_out, district, max_rent, anmeldung";

const LISTING_COLUMNS =
  "id, owner_id, title, city, district, move_in, move_out, move_out_kind, rent_warm, rent_kalt, deposit, anmeldung, furnished, room_type, language, visibility, only_original_language, status";
// A database still without migration 0004: every room counts as Berlin.
const LISTING_COLUMNS_LEGACY =
  "id, owner_id, title, district, move_in, move_out, rent_warm, rent_kalt, deposit, anmeldung, furnished, room_type, language, visibility, status";

type TrimmedListing = AlertListing & { status: string };

type Client = ReturnType<typeof adminClient>;

function serviceKey(): string | undefined {
  return serviceRoleKey();
}

function resendKey(): string | undefined {
  return mailKey();
}

/** True when both outside pieces are configured, which the account page shows. */
export function alertDeliveryEnabled(): boolean {
  return emailDeliveryReady();
}

let loggedDisabledFor: string | undefined;

function logDisabledOnce(reason: string): void {
  if (loggedDisabledFor === reason) return;
  loggedDisabledFor = reason;
  console.warn(`[alerts] email delivery is off: ${reason}`);
}

function adminClient() {
  const url = process.env["SUPABASE_URL"];
  const key = serviceKey();
  if (!url || !key)
    throw new Error("Service role client needs SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY");
  return createClient<Database>(url, key, {
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => {
        const headers = new Headers(init?.headers);
        // Opaque sb_secret_ keys are not JWTs: send only apikey.
        if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`) {
          headers.delete("Authorization");
        }
        headers.set("apikey", key);
        return fetch(input, { ...init, headers });
      },
    },
  });
}

export type AlertDispatchStatus = "sent" | "disabled" | "no-match" | "unknown-listing" | "inactive";

export type AlertDispatchReport = {
  status: AlertDispatchStatus;
  matched: number;
  sent: number;
  failed: number;
  skipped: number;
  reason: string | null;
};

function report(
  status: AlertDispatchStatus,
  counts: Partial<Pick<AlertDispatchReport, "matched" | "sent" | "failed" | "skipped">>,
  reason: string | null = null,
): AlertDispatchReport {
  return {
    status,
    matched: counts.matched ?? 0,
    sent: counts.sent ?? 0,
    failed: counts.failed ?? 0,
    skipped: counts.skipped ?? 0,
    reason,
  };
}

function asLang(value: string | null): Lang {
  return isLang(value) ? value : "en";
}

function asAnmeldung(value: string | null): Anmeldung {
  return value === "yes" || value === "no" ? value : "negotiable";
}

function asRoomType(value: string | null): RoomType {
  return value === "studio" || value === "flat" ? value : "wg";
}

function toAlert(row: Record<string, unknown>): Alert {
  const text = (key: string): string | null => {
    const value = row[key];
    return typeof value === "string" ? value : null;
  };
  const number = (key: string): number | null => {
    const value = row[key];
    return typeof value === "number" ? value : null;
  };
  const rentType = text("rent_type");
  const scope = text("scope");
  const roomType = text("room_type");
  const anmeldung = text("anmeldung");
  return {
    id: String(row["id"]),
    user_id: String(row["user_id"]),
    language: asLang(text("language")),
    move_in: text("move_in"),
    move_out: text("move_out"),
    city: text("city"),
    district: text("district"),
    min_rent: number("min_rent"),
    max_rent: number("max_rent"),
    rent_type: (rentType === "kalt"
      ? "kalt"
      : rentType === "warm"
        ? "warm"
        : null) as AlertRentType | null,
    deposit: number("deposit"),
    anmeldung:
      anmeldung === "yes" || anmeldung === "no" || anmeldung === "negotiable" ? anmeldung : null,
    furnished: typeof row["furnished"] === "boolean" ? row["furnished"] : null,
    room_type: roomType === "wg" || roomType === "studio" || roomType === "flat" ? roomType : null,
    scope: (scope === "language"
      ? "language"
      : scope === "all"
        ? "all"
        : null) as AlertScope | null,
    last_notified_at: text("last_notified_at"),
  };
}

function toListing(row: Record<string, unknown>): TrimmedListing {
  return {
    id: String(row["id"]),
    owner_id: String(row["owner_id"]),
    title: String(row["title"] ?? ""),
    city: String(row["city"] ?? "Berlin"),
    district: String(row["district"] ?? ""),
    move_in: String(row["move_in"] ?? ""),
    move_out:
      typeof row["move_out"] === "string" && row["move_out"] !== "" ? row["move_out"] : null,
    move_out_kind: isMoveOutKind(row["move_out_kind"])
      ? row["move_out_kind"]
      : row["move_out"]
        ? "fixed"
        : "open_ended",
    rent_warm: typeof row["rent_warm"] === "number" ? row["rent_warm"] : 0,
    rent_kalt: typeof row["rent_kalt"] === "number" ? row["rent_kalt"] : null,
    deposit: typeof row["deposit"] === "number" ? row["deposit"] : 0,
    anmeldung: asAnmeldung(typeof row["anmeldung"] === "string" ? row["anmeldung"] : null),
    furnished: row["furnished"] === true,
    room_type: asRoomType(typeof row["room_type"] === "string" ? row["room_type"] : null),
    language: asLang(typeof row["language"] === "string" ? row["language"] : null),
    visibility: row["visibility"] === "language" ? "language" : "all",
    // Missing on a database before migration 0021: the room reaches everyone.
    only_original_language: row["only_original_language"] === true,
    status: typeof row["status"] === "string" ? row["status"] : "active",
  };
}

/** Everything one dispatch needs to read, however it reached the database. */
type AlertRead = {
  listing: TrimmedListing | null;
  alerts: Alert[];
  /** Login address per member, when the read could supply it. */
  emails: Map<string, string>;
  alreadySent: Set<string>;
  titles: Map<string, string>;
};

type DeliveryRow = {
  alertId: string;
  listingId: string;
  recipient: string;
  status: "sent" | "failed" | "skipped";
  error?: string;
};

/** The two ways to reach the rows the app's key cannot see. */
type AlertBackend = {
  kind: "service" | "rpc";
  read(listingId: string): Promise<AlertRead>;
  /** The member's login address; `null` when they have none. */
  email(userId: string): Promise<string | null>;
  record(row: DeliveryRow, notify: boolean): Promise<void>;
  recentListingIds(hours: number, limit: number): Promise<string[]>;
};

/** All saved searches, falling back to the pre-0003 columns. */
async function loadAlerts(sb: Client): Promise<Alert[]> {
  const full = await sb.from("saved_alerts").select(ALERT_COLUMNS).limit(2000);
  if (!full.error) {
    return (full.data ?? []).map((row) => toAlert(row as Record<string, unknown>));
  }
  const legacy = await sb.from("saved_alerts").select(ALERT_COLUMNS_LEGACY).limit(2000);
  if (legacy.error) {
    console.error("[alerts] saved searches could not be read", legacy.error.message);
    return [];
  }
  return (legacy.data ?? []).map((row) => toAlert(row as Record<string, unknown>));
}

/** Alerts that already got this listing, so a retry or a relist cannot repeat. */
async function loadAlreadySent(sb: Client, listingId: string): Promise<Set<string>> {
  const { data, error } = await sb
    .from("alert_deliveries")
    .select("alert_id")
    .eq("listing_id", listingId)
    .eq("status", "sent");
  if (error) {
    // The delivery log arrives with migration 0003; without it we still send.
    console.warn("[alerts] delivery log unavailable:", error.message);
    return new Set();
  }
  return new Set((data ?? []).map((row) => String(row.alert_id)));
}

/** Titles of the listing in the other board languages, keyed by language. */
async function loadTitles(sb: Client, listingId: string): Promise<Map<string, string>> {
  const titles = new Map<string, string>();
  const { data, error } = await sb
    .from("listing_translations")
    .select("lang, title")
    .eq("listing_id", listingId);
  if (error) {
    console.warn("[alerts] translations unavailable:", error.message);
    return titles;
  }
  for (const row of data ?? []) {
    if (row.lang && row.title) titles.set(row.lang, row.title);
  }
  return titles;
}

function serviceBackend(): AlertBackend {
  const sb = adminClient();
  return {
    kind: "service",
    async read(listingId) {
      const read = (columns: string) =>
        sb.from("listings").select(columns).eq("id", listingId).maybeSingle();
      let { data: raw, error } = await read(LISTING_COLUMNS);
      if (error && /move_out_kind/i.test(error.message)) {
        // Migration 0010 not applied yet: every room has a fixed end date.
        console.warn("[alerts] move_out_kind missing (migration 0010)");
        ({ data: raw, error } = await read(
          LISTING_COLUMNS.replace("move_out, move_out_kind,", "move_out,"),
        ));
      }
      if (error && /only_original_language/i.test(error.message)) {
        // Migration 0021 not applied yet: every room is announced in every language.
        console.warn("[alerts] only_original_language missing (migration 0021)");
        ({ data: raw, error } = await read(
          LISTING_COLUMNS.replace("visibility, only_original_language,", "visibility,"),
        ));
      }
      if (error && /city/i.test(error.message)) {
        // Migration 0004 not applied yet: announce the room as a Berlin one.
        console.warn("[alerts] city column missing (migration 0004)");
        ({ data: raw, error } = await read(LISTING_COLUMNS_LEGACY));
      }
      if (error) throw new Error(error.message);
      if (!raw)
        return {
          listing: null,
          alerts: [],
          emails: new Map(),
          alreadySent: new Set(),
          titles: new Map(),
        };
      return {
        listing: toListing(raw as unknown as Record<string, unknown>),
        alerts: await loadAlerts(sb),
        emails: new Map(),
        alreadySent: await loadAlreadySent(sb, listingId),
        titles: await loadTitles(sb, listingId),
      };
    },
    async email(userId) {
      const { data, error } = await sb.auth.admin.getUserById(userId);
      if (error) {
        console.warn("[alerts] recipient could not be read:", userId, error.message);
        return null;
      }
      return data?.user?.email ?? null;
    },
    async record(row, notify) {
      // A sent email replaces an earlier failed attempt for the same pair, so
      // the sweep can retry without ever losing track of what really went out.
      // A failure or skip never overwrites a sent row.
      const { error } = await sb.from("alert_deliveries").upsert(
        {
          alert_id: row.alertId,
          listing_id: row.listingId,
          recipient: row.recipient,
          status: row.status,
          error: row.error ?? null,
        },
        { onConflict: "alert_id,listing_id", ignoreDuplicates: row.status !== "sent" },
      );
      if (error) console.warn("[alerts] delivery could not be logged:", error.message);
      if (notify) {
        const { error: notifyError } = await sb
          .from("saved_alerts")
          .update({ last_notified_at: new Date().toISOString() })
          .eq("id", row.alertId);
        if (notifyError) console.warn("[alerts] last_notified_at not stored:", notifyError.message);
      }
    },
    async recentListingIds(hours, limit) {
      const since = new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();
      const { data, error } = await sb
        .from("listings")
        .select("id")
        .eq("status", "active")
        .gte("created_at", since)
        .order("created_at", { ascending: true })
        .limit(limit);
      if (error) throw new Error(error.message);
      return (data ?? []).map((row) => String(row.id));
    },
  };
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function rpcBackend(): AlertBackend {
  return {
    kind: "rpc",
    async read(listingId) {
      const result = await callSecuredRpc("zwi_alert_context", { p_listing_id: listingId });
      if (!result.ok) throw new Error(result.error);
      const payload = asRecord(result.data) ?? {};
      const rawListing = asRecord(payload["listing"]);
      const alerts: Alert[] = [];
      const emails = new Map<string, string>();
      for (const item of Array.isArray(payload["alerts"]) ? payload["alerts"] : []) {
        const row = asRecord(item);
        if (!row) continue;
        const alert = toAlert(row);
        alerts.push(alert);
        if (typeof row["email"] === "string" && row["email"] !== "") {
          emails.set(alert.user_id, row["email"]);
        }
      }
      const titles = new Map<string, string>();
      for (const item of Array.isArray(payload["titles"]) ? payload["titles"] : []) {
        const row = asRecord(item);
        if (row && typeof row["lang"] === "string" && typeof row["title"] === "string") {
          titles.set(row["lang"], row["title"]);
        }
      }
      const sent = Array.isArray(payload["sent"]) ? payload["sent"] : [];
      return {
        listing: rawListing ? toListing(rawListing) : null,
        alerts,
        emails,
        alreadySent: new Set(sent.map((value) => String(value))),
        titles,
      };
    },
    async email() {
      // The context already carried every address; an alert without one is skipped.
      return null;
    },
    async record(row, notify) {
      const result = await callSecuredRpc("zwi_alert_record", {
        p_alert_id: row.alertId,
        p_listing_id: row.listingId,
        p_recipient: row.recipient,
        p_status: row.status,
        p_error: row.error ?? null,
        p_notified: notify,
      });
      if (!result.ok) console.warn("[alerts] delivery could not be logged:", result.error);
    },
    async recentListingIds(hours, limit) {
      const result = await callSecuredRpc("zwi_alert_recent_listings", {
        p_hours: hours,
        p_limit: limit,
      });
      if (!result.ok) throw new Error(result.error);
      const rows = Array.isArray(result.data) ? result.data : [];
      return rows
        .map((item) => asRecord(item))
        .filter((row): row is Record<string, unknown> => row !== null)
        .map((row) => String(row["id"]));
    },
  };
}

/** The service-role client when the hosting has the key, otherwise the secret RPCs. */
function chooseBackend(): AlertBackend | null {
  if (serviceKey()) return serviceBackend();
  if (securedDbReady()) return rpcBackend();
  return null;
}

type SendResult = { ok: true } | { ok: false; error: string };

async function sendEmail(input: {
  to: string;
  subject: string;
  html: string;
  text: string;
  idempotencyKey: string;
  manageUrl: string | null;
}): Promise<SendResult> {
  return sendMail({
    to: input.to,
    subject: input.subject,
    html: input.html,
    text: input.text,
    idempotencyKey: input.idempotencyKey,
    unsubscribeUrl: input.manageUrl,
  });
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export type DispatchOptions = {
  /** Site origin for the links, without a trailing slash. */
  baseUrl?: string;
  /** The request that triggered the dispatch, used for the site origin. */
  request?: Request;
};

/**
 * Where the email links point: `APP_BASE_URL` when set, otherwise the origin of
 * the request that published the room, which is right on the live site and in
 * local dev.
 */
function resolveBaseUrl(options: DispatchOptions): string {
  const explicit = options.baseUrl?.trim();
  if (explicit) return explicit.replace(/\/+$/, "");
  const configured = process.env["APP_BASE_URL"]?.trim();
  if (configured) return configured.replace(/\/+$/, "");
  let request = options.request;
  if (!request) {
    try {
      request = getRequest();
    } catch {
      request = undefined;
    }
  }
  if (request) {
    try {
      return new URL(request.url).origin;
    } catch {
      return "";
    }
  }
  return "";
}

/**
 * Emails every active saved search that this newly published listing matches.
 * Safe to call more than once: an alert that already got the listing is logged
 * as sent and skipped, so retries and the cron sweep cannot double-send.
 */
export async function dispatchListingAlerts(
  listingId: string,
  options: DispatchOptions = {},
): Promise<AlertDispatchReport> {
  const backend = chooseBackend();
  if (!backend) {
    const reason = `SUPABASE_SERVICE_ROLE_KEY is not set and ${rpcSecret() ? "the server database functions are not configured" : "ZWI_VERIFICATION_SECRET is not set"}`;
    logDisabledOnce(reason);
    return report("disabled", {}, reason);
  }

  let listing: TrimmedListing | null;
  let read: AlertRead;
  try {
    read = await backend.read(listingId);
    listing = read.listing;
  } catch (error) {
    const message = error instanceof Error ? error.message : "listing could not be read";
    console.error("[alerts] listing could not be read", message);
    return report("unknown-listing", {}, message);
  }
  if (!listing) return report("unknown-listing", {}, "listing not found");
  if (listing.status !== "active") return report("inactive", {}, null);

  const alerts = read.alerts.filter((alert) => matchesAlert(listing, alert));
  if (alerts.length === 0) return report("no-match", {}, null);

  if (!resendKey()) {
    logDisabledOnce(`RESEND_API_KEY is not set (${alerts.length} matching alert(s) waiting)`);
    return report("disabled", { matched: alerts.length }, "RESEND_API_KEY is not set");
  }

  const baseUrl = resolveBaseUrl(options);
  if (baseUrl === "") {
    logDisabledOnce("no site address for the email links (set APP_BASE_URL)");
    return report("disabled", { matched: alerts.length }, "no site address for the email links");
  }

  const { alreadySent, titles } = read;

  let sent = 0;
  let failed = 0;
  let skipped = 0;
  const queue = alerts.slice(0, MAX_ALERTS_PER_LISTING);
  // Someone who saved the same search twice (a double tap on the button, or the
  // city page plus the search page) matches the same room twice. One person
  // asking for the same rooms is one email, so a signature that already went
  // out to this address is skipped instead of mailed again.
  const delivered = new Set<string>();

  for (const alert of queue) {
    if (alreadySent.has(alert.id)) {
      skipped += 1;
      continue;
    }

    const email = read.emails.get(alert.user_id) ?? (await backend.email(alert.user_id));
    if (!email) {
      console.warn("[alerts] recipient has no email:", alert.user_id);
      await backend.record(
        {
          alertId: alert.id,
          listingId: listing.id,
          recipient: alert.user_id,
          status: "skipped",
          error: "no email address",
        },
        false,
      );
      skipped += 1;
      continue;
    }

    const signature = `${email.toLowerCase()}|${searchSignature(alert)}`;
    if (delivered.has(signature)) {
      await backend.record(
        {
          alertId: alert.id,
          listingId: listing.id,
          recipient: email,
          status: "skipped",
          error: "duplicate saved search",
        },
        false,
      );
      skipped += 1;
      continue;
    }

    const mail = buildAlertEmail({
      alert,
      listing,
      title: titles.get(alert.language) ?? listing.title,
      baseUrl,
    });
    const result = await sendEmail({
      to: email,
      subject: mail.subject,
      html: mail.html,
      text: mail.text,
      idempotencyKey: `${alert.id}-${listing.id}`,
      manageUrl: `${baseUrl}/account`,
    });

    if (result.ok) {
      sent += 1;
      delivered.add(signature);
      await backend.record(
        { alertId: alert.id, listingId: listing.id, recipient: email, status: "sent" },
        true,
      );
    } else {
      failed += 1;
      console.warn("[alerts] send failed:", alert.id, result.error);
      await backend.record(
        {
          alertId: alert.id,
          listingId: listing.id,
          recipient: email,
          status: "failed",
          error: result.error,
        },
        false,
      );
    }

    await sleep(SEND_GAP_MS);
  }

  console.info(
    `[alerts] listing ${listing.id} (${backend.kind}): ${queue.length} matching, ${sent} sent, ${skipped} skipped, ${failed} failed`,
  );
  return report("sent", { matched: queue.length, sent, skipped, failed });
}

/**
 * Safety net for a publish that fired while delivery was off, or whose request
 * died before sending: sweeps listings from the last `hours` and sends what is
 * still missing. Called by the cron endpoint `/api/alert-digest`.
 */
export async function dispatchAlertsForRecentListings(
  hours = 48,
  limit = 50,
): Promise<{ listings: number; sent: number; failed: number; skipped: number; disabled: boolean }> {
  const empty = { listings: 0, sent: 0, failed: 0, skipped: 0, disabled: true };
  const backend = chooseBackend();
  if (!backend || !resendKey()) {
    logDisabledOnce(
      !backend
        ? "SUPABASE_SERVICE_ROLE_KEY is not set and the server secret is missing"
        : "RESEND_API_KEY is not set",
    );
    return empty;
  }

  let ids: string[];
  try {
    ids = await backend.recentListingIds(hours, limit);
  } catch (error) {
    console.error(
      "[alerts] recent listings could not be read",
      error instanceof Error ? error.message : error,
    );
    return { ...empty, disabled: false };
  }

  let sent = 0;
  let failed = 0;
  let skipped = 0;
  for (const id of ids) {
    const result = await dispatchListingAlerts(id);
    sent += result.sent;
    failed += result.failed;
    skipped += result.skipped;
  }
  return { listings: ids.length, sent, failed, skipped, disabled: false };
}
