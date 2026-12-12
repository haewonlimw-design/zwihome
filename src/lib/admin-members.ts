/**
 * Who signed up on Zwihome, for the numbers tab of /admin.
 *
 * The daily table already counts new members; this list is the names behind
 * those counts, newest first, so the operator can tell the house accounts
 * (Zwihome Partner and the haewon+… test addresses) from real visitors before
 * mailing anyone or handing a room over.
 *
 * The rows come from `admin_members` (migration 0017), a definer function
 * that refuses every caller without the admin role and hands the login
 * address to the operator alone — profiles are readable by everyone and hold
 * no address. Nothing here writes.
 */
import { LANG_LOCALE, type Lang } from "./i18n";

/** One member row, as `admin_members` returns it. */
export type AdminMember = {
  id: string;
  display_name: string;
  email: string;
  signed_up_at: string;
  last_seen_at: string | null;
  listings_count: number;
  alerts_count: number;
  /** The optional "new rooms and Zwihome news by email" consent from sign-up / account. */
  email_alerts: boolean;
  is_banned: boolean;
};

/** How many members the dashboard asks for; the list never pages. */
export const MEMBERS_LIMIT = 200;

/**
 * Whether this is one of the operator's own accounts rather than a visitor:
 * a mail address starting with `haewon` (haewon3579, haewon3579+zwi.qa,
 * haewon3579+zwi.proxy, haewonlim.w) or a name starting with "Zwihome"
 * (Zwihome Partner). The badge is a reading aid only — every row stays visible.
 */
export function isInternalMember(member: Pick<AdminMember, "display_name" | "email">): boolean {
  const local = (member.email ?? "").trim().toLowerCase().split("@")[0] ?? "";
  if (local.startsWith("haewon")) return true;
  const name = (member.display_name ?? "").trim().toLowerCase();
  return name.startsWith("zwi");
}

/** "11 Dec 2026, 09:12" in the operator's language. */
export function memberDateTime(iso: string, lang: Lang): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const locale = LANG_LOCALE[lang];
  return date.toLocaleString(locale, {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
