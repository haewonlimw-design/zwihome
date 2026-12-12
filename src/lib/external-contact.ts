/**
 * Proxy-posted rooms: the Zwihome team may publish a room that is arranged through
 * an outside contact (Instagram, Facebook, an open KakaoTalk chat, an email
 * address) instead of Zwihome's chat. Only the operator and the dedicated proxy
 * account may set that contact, in the form and in the database (the
 * `listings_guard` trigger checks it again).
 */

export const ADMIN_EMAIL = "haewonlim.w@gmail.com";
export const PROXY_EMAIL = "haewon3579+zwi.proxy@gmail.com";
export const PROXY_NAME = "Zwihome Partner";

/** Where a new listing report is sent. */
export const REPORT_ALERT_EMAIL = "haewonlim.w@gmail.com";

/** Whether this signed-in address belongs to the team that may use proxy posting. */
export function canSetExternalContact(email: string | null | undefined): boolean {
  if (!email) return false;
  const normalized = email.trim().toLowerCase();
  return normalized === ADMIN_EMAIL || normalized === PROXY_EMAIL;
}

export type ExternalContactKind = "url" | "email" | "text";

/** How to present a stored contact: a link, an address, or plain text. */
export function externalContactKind(value: string): ExternalContactKind {
  const trimmed = value.trim();
  if (/^https?:\/\/\S+$/i.test(trimmed)) return "url";
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) return "email";
  return "text";
}

/** The href a contact link opens, or null when the value is just text. */
export function externalContactHref(value: string, message?: string): string | null {
  const trimmed = value.trim();
  const kind = externalContactKind(trimmed);
  if (kind === "url") return trimmed;
  if (kind === "email") {
    const base = `mailto:${trimmed}`;
    // The intro sentence is already the mail's body, so a host who answers by
    // mail reads the same first line without pasting anything.
    return message ? `${base}?body=${encodeURIComponent(message)}` : base;
  }
  return null;
}

/** An address-less Instagram handle or the like is shown as written. */
export function externalContactLabel(value: string): string {
  return value.trim();
}
