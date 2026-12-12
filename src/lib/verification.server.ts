/**
 * Requests and checks the six-digit code that turns a member's university or
 * company address into a badge.
 *
 * The code itself never reaches the database: only a SHA-256 of it is written,
 * through `zwi_verification_request`, and `zwi_verification_confirm` compares
 * the next hash the member's app sends. The SQL functions are SECURITY DEFINER
 * with `auth.uid()` inside, so the member touches only their own rows and the
 * private table stays unreadable to every client. Both are added by
 * `drizzle/migrations/0005_verification_and_chat_email.sql`; before that
 * migration the request reports `error` and the account page shows the card as
 * unavailable rather than breaking.
 */
import { createHmac, randomInt } from "node:crypto";

import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/integrations/supabase/types";

import { emailDeliveryReady } from "./delivery-ready.server";
import { isLang, type Lang } from "./i18n";
import { mailKey, sendMail } from "./mail.server";
import { verificationSecret } from "./server-secret.server";
import {
  CODE_TTL_MINUTES,
  buildVerificationEmail,
  classifyEmailDomain,
  isCompleteCode,
  normalizeCode,
  type VerifyKind,
  type VerifyPreference,
} from "./verification";

type Client = SupabaseClient<Database>;

export type VerificationState = {
  type: VerifyKind | "none";
  org: string | null;
  verifiedAt: string | null;
  chatEmailNotifications: boolean;
  /** False while the code mail cannot be sent at all (no RESEND_API_KEY). */
  codeMailReady: boolean;
  /** False while a chat notification could not be sent even if switched on. */
  chatMailReady: boolean;
};

export type RequestOutcome =
  | { ok: true; kind: VerifyKind; org: string }
  | {
      ok: false;
      reason:
        | "invalid_email"
        | "free_domain"
        | "rate_limited"
        | "not_configured"
        | "send_failed"
        | "error";
      /** Provider or database wording, for the log and a short hint in the UI. */
      detail?: string;
    };

export type ConfirmOutcome =
  | { ok: true; kind: VerifyKind; org: string | null }
  | { ok: false; reason: "invalid" | "expired" | "too_many" | "not_configured" | "error" };

/**
 * The secret that makes a stored code unforgeable (see
 * `server-secret.server.ts`): it keys the HMAC below and is also what the SQL
 * functions demand before they do anything.
 */
export { verificationSecret };

/** HMAC of the code, so even a database dump cannot be brute-forced into badges. */
export function verificationHash(userId: string, code: string, secret?: string): string {
  const key = secret ?? verificationSecret() ?? "";
  return createHmac("sha256", key)
    .update(`${userId}:${normalizeCode(code)}`)
    .digest("hex");
}

export function generateVerificationCode(): string {
  return String(randomInt(0, 1_000_000)).padStart(6, "0");
}

/** True when a code mail can go out at all. */
export function verificationMailReady(): boolean {
  return Boolean(mailKey());
}

/** The member's own badge and chat-mail choice, straight from the profile row. */
export async function readVerificationState(
  supabase: Client,
  userId: string,
): Promise<VerificationState> {
  const fallback: VerificationState = {
    type: "none",
    org: null,
    verifiedAt: null,
    chatEmailNotifications: true,
    codeMailReady: verificationMailReady(),
    chatMailReady: emailDeliveryReady(),
  };
  const { data, error } = await supabase
    .from("profiles")
    .select("verified_type, verified_org, verified_at, chat_email_notifications")
    .eq("id", userId)
    .maybeSingle();
  // Before migration 0005 the columns are unknown: report "no badge" quietly.
  if (error || !data) return fallback;

  const type =
    data.verified_type === "student" || data.verified_type === "work" ? data.verified_type : "none";
  return {
    type,
    org: typeof data.verified_org === "string" ? data.verified_org : null,
    verifiedAt: typeof data.verified_at === "string" ? data.verified_at : null,
    chatEmailNotifications: data.chat_email_notifications !== false,
    codeMailReady: verificationMailReady(),
    chatMailReady: emailDeliveryReady(),
  };
}

type RequestInput = {
  supabase: Client;
  userId: string;
  email: string;
  preference: VerifyPreference;
  lang: Lang;
  /** Site origin, so the mail can link back to the account page. */
  baseUrl?: string;
};

/** Sends one code to an address the member says is theirs. */
export async function requestVerificationCode({
  supabase,
  userId,
  email,
  preference,
  lang,
}: RequestInput): Promise<RequestOutcome> {
  const verdict = classifyEmailDomain(email, preference);
  if (!verdict.ok)
    return { ok: false, reason: verdict.reason === "free" ? "free_domain" : "invalid_email" };

  const secret = verificationSecret();
  if (!mailKey() || !secret) return { ok: false, reason: "not_configured" };

  const code = generateVerificationCode();
  const expiresAt = new Date(Date.now() + CODE_TTL_MINUTES * 60 * 1000).toISOString();

  const { data: status, error } = await supabase.rpc("zwi_verification_request", {
    p_secret: secret,
    p_domain: verdict.domain,
    p_kind: verdict.kind,
    p_code_hash: verificationHash(userId, code, secret),
    p_expires_at: expiresAt,
  });
  if (error) {
    console.error("[verification] code could not be stored", error.message);
    return { ok: false, reason: "error", detail: error.message };
  }
  if (status === "rate_limited") return { ok: false, reason: "rate_limited" };
  if (status !== "ok") {
    console.warn("[verification] request refused by the database:", status);
    return { ok: false, reason: "error", detail: String(status) };
  }

  // The mail carries whatever the member typed before the "@", never a full
  // address of another member; the code is the only thing that has to arrive.
  const address = email.includes("@") ? email.trim() : `member@${verdict.domain}`;
  const mail = buildVerificationEmail({ code, kind: verdict.kind, org: verdict.org, lang });
  const sent = await sendMail({
    to: address,
    subject: mail.subject,
    html: mail.html,
    text: mail.text,
    idempotencyKey: `verify-${userId}-${code.slice(0, 2)}-${expiresAt}`,
  });

  if (!sent.ok) {
    // Nothing to confirm, so drop the pending code again.
    await supabase.rpc("zwi_verification_cancel", { p_secret: secret });
    console.warn("[verification] code mail failed:", sent.error);
    return { ok: false, reason: "send_failed", detail: sent.error };
  }

  return { ok: true, kind: verdict.kind, org: verdict.org };
}

/** Checks the code and writes the badge when it matches. */
export async function confirmVerificationCode({
  supabase,
  userId,
  code,
}: {
  supabase: Client;
  userId: string;
  code: string;
}): Promise<ConfirmOutcome> {
  if (!isCompleteCode(code)) return { ok: false, reason: "invalid" };

  const secret = verificationSecret();
  if (!secret) return { ok: false, reason: "error" };

  const { data: status, error } = await supabase.rpc("zwi_verification_confirm", {
    p_secret: secret,
    p_code_hash: verificationHash(userId, code, secret),
  });
  if (error) {
    console.error("[verification] code could not be checked", error.message);
    return { ok: false, reason: "error" };
  }
  if (status === "ok") {
    const state = await readVerificationState(supabase, userId);
    return { ok: true, kind: state.type === "none" ? "work" : state.type, org: state.org };
  }
  if (status === "invalid") return { ok: false, reason: "invalid" };
  if (status === "too_many") return { ok: false, reason: "too_many" };
  if (status === "not_authenticated" || status === "forbidden") {
    console.warn("[verification] confirm refused:", status);
    return { ok: false, reason: "error" };
  }
  return { ok: false, reason: "expired" };
}

/** Language of the board the member reads, so the mail matches it. */
export function asLang(value: string | null | undefined): Lang {
  return isLang(value) ? value : "en";
}
