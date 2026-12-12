/**
 * The one place that hands a message to Resend.
 *
 * Reading the key and the sender here keeps every mail path (saved searches,
 * verification codes, chat notifications) working the same way: without
 * `RESEND_API_KEY` nothing is sent and nothing breaks.
 *
 * Sender: `RESEND_FROM_EMAIL` or `EMAIL_FROM` when set, otherwise Resend's
 * sandbox sender `onboarding@resend.dev`, which only delivers to the Resend
 * account owner's own address until a domain is verified there.
 */

const RESEND_ENDPOINT = "https://api.resend.com/emails";

export const DEFAULT_FROM = "Zwihome <onboarding@resend.dev>";

export function mailKey(): string | undefined {
  const key = process.env["RESEND_API_KEY"];
  return key && key.trim() !== "" ? key : undefined;
}

export function mailFrom(): string {
  const configured =
    process.env["RESEND_FROM_EMAIL"]?.trim() || process.env["EMAIL_FROM"]?.trim() || "";
  return configured !== "" ? configured : DEFAULT_FROM;
}

export type MailResult = { ok: true } | { ok: false; error: string };

export type MailInput = {
  to: string;
  subject: string;
  html: string;
  text: string;
  /** Same key twice is one email, so a retry cannot double-send. */
  idempotencyKey?: string;
  /** Adds the List-Unsubscribe header for a mail that can be turned off. */
  unsubscribeUrl?: string | null;
  replyTo?: string;
};

/** Sends one email; a provider error comes back as a value, never a throw. */
export async function sendMail(input: MailInput): Promise<MailResult> {
  const key = mailKey();
  if (!key) return { ok: false, error: "RESEND_API_KEY is not set" };

  const headers: Record<string, string> = {
    Authorization: `Bearer ${key}`,
    "Content-Type": "application/json",
  };
  if (input.idempotencyKey) headers["Idempotency-Key"] = input.idempotencyKey;
  if (input.unsubscribeUrl) headers["List-Unsubscribe"] = `<${input.unsubscribeUrl}>`;

  try {
    const response = await fetch(RESEND_ENDPOINT, {
      method: "POST",
      headers,
      body: JSON.stringify({
        from: mailFrom(),
        to: [input.to],
        subject: input.subject,
        html: input.html,
        text: input.text,
        ...(input.replyTo ? { reply_to: input.replyTo } : {}),
      }),
    });
    if (!response.ok) {
      const body = await response.text().catch(() => "");
      return { ok: false, error: `${response.status} ${body.slice(0, 300)}`.trim() };
    }
    return { ok: true };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "network error" };
  }
}
