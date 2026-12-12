/**
 * Sends one email when a chat message arrives, if the recipient asked for it.
 *
 * Two outside pieces are needed, exactly as for the saved-search alerts:
 * `RESEND_API_KEY`, and a way to read another member's profile, the listing
 * title and their login address, all closed to the app's publishable key. That
 * second part is `SUPABASE_SERVICE_ROLE_KEY` when the hosting provides it, and
 * otherwise the server secret in front of the `zwi_chat_*` database functions
 * of migration 0016 (see `secured-db.server.ts`). Without either nothing is sent
 * and the chat itself is untouched.
 *
 * The mail never carries personal data back to the sender: the report says only
 * whether it went out, never to which address.
 */
import { createClient } from "@supabase/supabase-js";
import { getRequest } from "@tanstack/react-start/server";

import type { Database } from "@/integrations/supabase/types";

import { buildChatEmail } from "./chat-email";
import { emailDeliveryReady } from "./delivery-ready.server";
import { isLang, type Lang } from "./i18n";
import { mailKey, sendMail } from "./mail.server";
import { callSecuredRpc, securedDbReady, serviceRoleKey } from "./secured-db.server";

/** At most one chat email per conversation and recipient in this window. */
export const CHAT_EMAIL_THROTTLE_MS = 10 * 60 * 1000;

export type ChatEmailStatus =
  "sent" | "disabled" | "muted" | "throttled" | "no-recipient" | "unknown-message" | "failed";

export type ChatEmailReport = { status: ChatEmailStatus; reason: string | null };

function serviceKey(): string | undefined {
  return serviceRoleKey();
}

/** True when a chat email can go out at all; the account page shows this. */
export function chatEmailEnabled(): boolean {
  return emailDeliveryReady();
}

function adminClient() {
  const url = process.env["SUPABASE_URL"];
  const key = serviceKey();
  if (!url || !key) throw new Error("Service role client needs SUPABASE_URL and the service key");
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

type Client = ReturnType<typeof adminClient>;

function asLang(value: string | null | undefined): Lang {
  return isLang(value) ? value : "en";
}

function resolveBaseUrl(request?: Request): string {
  const configured = process.env["APP_BASE_URL"]?.trim();
  if (configured) return configured.replace(/\/+$/, "");
  let current = request;
  if (!current) {
    try {
      current = getRequest();
    } catch {
      current = undefined;
    }
  }
  if (current) {
    try {
      return new URL(current.url).origin;
    } catch {
      return "";
    }
  }
  return "";
}

function report(status: ChatEmailStatus, reason: string | null = null): ChatEmailReport {
  return { status, reason };
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

type DeliveryLog = (row: {
  conversationId: string;
  recipientId: string;
  messageId: string;
  status: "sent" | "failed" | "skipped";
  error?: string;
}) => Promise<void>;

/** One mail's content, whatever way the rows were read. */
type ChatMailInput = {
  conversationId: string;
  recipientId: string;
  messageId: string;
  recipientLanguage: Lang | null;
  muted: boolean;
  throttled: boolean;
  address: string | null;
  senderName: string;
  listingTitle: string;
  body: string;
};

function serviceLog(sb: Client, withSweep: boolean): DeliveryLog {
  return async (row) => {
    const { error } = await sb.from("chat_email_log").upsert(
      {
        conversation_id: row.conversationId,
        recipient_id: row.recipientId,
        message_id: row.messageId,
        status: row.status,
        error: row.error ?? null,
      },
      { onConflict: "message_id", ignoreDuplicates: true },
    );
    if (error) console.warn("[chat-mail] delivery could not be logged:", error.message);
    if (!withSweep) return;
    // Keep the log for 90 days, as the privacy policy says.
    const cutoff = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString();
    const { error: sweepError } = await sb.from("chat_email_log").delete().lt("created_at", cutoff);
    if (sweepError) console.warn("[chat-mail] old log rows not removed:", sweepError.message);
  };
}

function rpcLog(): DeliveryLog {
  return async (row) => {
    const result = await callSecuredRpc("zwi_chat_log", {
      p_conversation_id: row.conversationId,
      p_recipient_id: row.recipientId,
      p_message_id: row.messageId,
      p_status: row.status,
      p_error: row.error ?? null,
    });
    if (!result.ok) console.warn("[chat-mail] delivery could not be logged:", result.error);
  };
}

async function recentEmailSent(
  sb: Client,
  conversationId: string,
  recipientId: string,
): Promise<boolean> {
  const since = new Date(Date.now() - CHAT_EMAIL_THROTTLE_MS).toISOString();
  const { data, error } = await sb
    .from("chat_email_log")
    .select("id")
    .eq("conversation_id", conversationId)
    .eq("recipient_id", recipientId)
    .eq("status", "sent")
    .gte("created_at", since)
    .limit(1);
  if (error) {
    // The log arrives with migration 0005; without it we still send once.
    console.warn("[chat-mail] log unavailable:", error.message);
    return false;
  }
  return (data ?? []).length > 0;
}

/** The listing title in the reader's language when a translation exists. */
async function listingTitle(sb: Client, listingId: string | null, lang: Lang): Promise<string> {
  if (!listingId) return "";
  const { data: listing } = await sb
    .from("listings")
    .select("title")
    .eq("id", listingId)
    .maybeSingle();
  const fallback = listing?.title ?? "";
  if (lang === "en" && !listing) return "";
  const { data: translations } = await sb
    .from("listing_translations")
    .select("lang, title")
    .eq("listing_id", listingId);
  const match = (translations ?? []).find((row) => row.lang === lang);
  return match?.title ?? fallback;
}

/** Reads the rows with the service-role key, the way the hosting used to. */
async function viaServiceRole({
  messageId,
  senderId,
  request,
}: {
  messageId: string;
  senderId: string;
  request?: Request | undefined;
}): Promise<ChatEmailReport> {
  const sb = adminClient();

  const { data: message, error: messageError } = await sb
    .from("messages")
    .select("id, conversation_id, sender_id, body")
    .eq("id", messageId)
    .maybeSingle();
  if (messageError) {
    console.error("[chat-mail] message could not be read", messageError.message);
    return report("failed", messageError.message);
  }
  if (!message || message.sender_id !== senderId) return report("unknown-message");

  const { data: conversation, error: conversationError } = await sb
    .from("conversations")
    .select("id, listing_id, owner_id, renter_id")
    .eq("id", message.conversation_id)
    .maybeSingle();
  if (conversationError || !conversation) {
    return report("failed", conversationError?.message ?? "conversation not found");
  }

  const recipientId =
    conversation.owner_id === senderId ? conversation.renter_id : conversation.owner_id;
  if (!recipientId || recipientId === senderId) return report("no-recipient");

  const { data: recipient } = await sb
    .from("profiles")
    .select("display_name, language, chat_email_notifications")
    .eq("id", recipientId)
    .maybeSingle();

  const { data: sender } = await sb
    .from("profiles")
    .select("display_name")
    .eq("id", senderId)
    .maybeSingle();

  const { data: userData, error: userError } = await sb.auth.admin.getUserById(recipientId);
  const address = userData?.user?.email ?? null;
  if (userError) console.warn("[chat-mail] recipient could not be read", userError.message);

  const lang = recipient?.language ? asLang(recipient.language) : null;
  return deliver(
    {
      conversationId: conversation.id,
      recipientId,
      messageId,
      recipientLanguage: lang,
      muted: recipient?.chat_email_notifications === false,
      throttled: await recentEmailSent(sb, conversation.id, recipientId),
      address,
      senderName: sender?.display_name ?? "Zwihome",
      listingTitle: await listingTitle(sb, conversation.listing_id, lang ?? "en"),
      body: message.body,
    },
    serviceLog(sb, true),
    request,
  );
}

/** Reads the same rows through the secret-gated database functions. */
async function viaSecuredRpc({
  messageId,
  senderId,
  request,
}: {
  messageId: string;
  senderId: string;
  request?: Request | undefined;
}): Promise<ChatEmailReport> {
  const result = await callSecuredRpc("zwi_chat_context", {
    p_message_id: messageId,
    p_throttle_minutes: Math.ceil(CHAT_EMAIL_THROTTLE_MS / 60_000),
  });
  if (!result.ok) {
    console.error("[chat-mail] message could not be read", result.error);
    return report("failed", result.error);
  }
  const payload = asRecord(result.data) ?? {};
  const message = asRecord(payload["message"]);
  if (!message || message["sender_id"] !== senderId) return report("unknown-message");

  const conversation = asRecord(payload["conversation"]);
  if (!conversation) return report("failed", "conversation not found");

  const conversationId = String(conversation["id"] ?? "");
  const sender = String(senderId);
  const ownerId = conversation["owner_id"] ? String(conversation["owner_id"]) : "";
  const renterId = conversation["renter_id"] ? String(conversation["renter_id"]) : "";
  const recipientId = ownerId === sender ? renterId : ownerId;
  if (!recipientId || recipientId === sender) return report("no-recipient");

  const recipient = asRecord(payload["recipient"]);
  const language =
    typeof recipient?.["language"] === "string" ? asLang(recipient["language"]) : null;
  const listingTitle = String(payload["listing_title"] ?? "");
  const titles = Array.isArray(payload["titles"]) ? payload["titles"] : [];
  const translated = titles
    .map((item) => asRecord(item))
    .find((row) => row && row["lang"] === language)?.["title"];

  return deliver(
    {
      conversationId,
      recipientId,
      messageId,
      recipientLanguage: language,
      muted: recipient?.["chat_email_notifications"] === false,
      throttled: payload["recent_sent"] === true,
      address: typeof recipient?.["email"] === "string" ? recipient["email"] : null,
      senderName: String(payload["sender_name"] ?? "Zwihome"),
      listingTitle: typeof translated === "string" ? translated : listingTitle,
      body: String(message["body"] ?? ""),
    },
    rpcLog(),
    request,
  );
}

/** The one place that decides and sends, after either read. */
async function deliver(
  input: ChatMailInput,
  log: DeliveryLog,
  request?: Request,
): Promise<ChatEmailReport> {
  if (input.muted) return report("muted");
  if (input.throttled) return report("throttled");
  if (!input.address) {
    await log({
      conversationId: input.conversationId,
      recipientId: input.recipientId,
      messageId: input.messageId,
      status: "skipped",
      error: "no email address",
    });
    return report("no-recipient");
  }

  const lang = input.recipientLanguage ?? "en";
  const baseUrl = resolveBaseUrl(request);
  const mail = buildChatEmail({
    senderName: input.senderName,
    listingTitle: input.listingTitle,
    body: input.body,
    messageUrl: baseUrl ? `${baseUrl}/messages/${input.conversationId}` : null,
    accountUrl: baseUrl ? `${baseUrl}/account` : null,
    lang,
  });

  const sent = await sendMail({
    to: input.address,
    subject: mail.subject,
    html: mail.html,
    text: mail.text,
    idempotencyKey: `chat-${input.messageId}`,
    unsubscribeUrl: baseUrl ? `${baseUrl}/account` : null,
  });

  if (!sent.ok) {
    console.warn("[chat-mail] send failed:", sent.error);
    await log({
      conversationId: input.conversationId,
      recipientId: input.recipientId,
      messageId: input.messageId,
      status: "failed",
      error: sent.error,
    });
    return report("failed", sent.error);
  }

  await log({
    conversationId: input.conversationId,
    recipientId: input.recipientId,
    messageId: input.messageId,
    status: "sent",
  });
  return report("sent");
}

/**
 * Emails the other participant of the conversation this message belongs to.
 * Called right after the insert and never awaited by the chat screen; every
 * early exit is reported by its status instead of throwing.
 */
export async function sendChatMessageEmail({
  messageId,
  senderId,
  request,
}: {
  messageId: string;
  senderId: string;
  request?: Request | undefined;
}): Promise<ChatEmailReport> {
  if (!mailKey()) return report("disabled", "RESEND_API_KEY is not set");
  if (serviceKey()) return viaServiceRole({ messageId, senderId, request });
  if (securedDbReady()) return viaSecuredRpc({ messageId, senderId, request });
  return report(
    "disabled",
    "SUPABASE_SERVICE_ROLE_KEY is not set and ZWI_VERIFICATION_SECRET is missing",
  );
}
