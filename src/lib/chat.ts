import type { Lang } from "./i18n";
import type { ListingStatus } from "./listings";

/** One chat message as the conversation screen reads it. */
export type ChatMessage = {
  id: string;
  sender_id: string;
  body: string;
  created_at: string;
  flagged?: boolean;
  flagged_terms?: string[] | null;
};

/** A conversation with both participants, as `/messages/$id` loads it. */
export type ChatParticipant = {
  display_name: string;
  verified_type?: string | null;
  verified_org?: string | null;
};

export type ChatConversation = {
  id: string;
  listing_id: string;
  owner_id: string;
  renter_id: string;
  listings: { id: string; title: string; status: ListingStatus } | null;
  owner: ChatParticipant | null;
  renter: ChatParticipant | null;
};

const EMAIL_RE = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
const PHONE_RE = /\+?\d[\d\s().-]{6,}\d/g;
const DATE_TIME_RE = /\d{4}[-./]\d{1,2}[-./]\d{1,2}(?:[ T]\d{1,2}:\d{2}(?::\d{2})?)?/g;
const DATE_LIKE_RE = /^\d{4}[-./]\d{1,2}[-./]\d{1,2}(?:[ T]\d{1,2}:\d{2})?$/;

/** The board language a message is written in, guessed from its script. */
export function detectTextLang(text: string): Lang {
  const hangul = (text.match(/[\uAC00-\uD7A3\u1100-\u11FF\u3130-\u318F]/g) ?? []).length;
  const han = (text.match(/[\u4E00-\u9FFF]/g) ?? []).length;
  // Kana is what tells Japanese apart from a Chinese message written in kanji.
  const kana = (text.match(/\p{Script=Hiragana}|\p{Script=Katakana}/gu) ?? []).length;
  const devanagari = (text.match(/[\u0900-\u097F]/g) ?? []).length;
  const cyrillic = (text.match(/[\u0400-\u04FF]/g) ?? []).length;
  if (kana >= 3 && kana >= han / 2) return "ja";
  if (devanagari > 0 && devanagari >= hangul + han) {
    // Nepali and Hindi share Devanagari; the words decide between them.
    const nepali = (text.match(/छन्|छु|छैन|हुन्छ|गर्नु|गर्न|लागि|पनि|कोठा|भाडा|महिना|देखि|सम्म/gu) ?? [])
      .length;
    const hindi = (text.match(/हैं|है|नहीं|किराया|महीना|कमरा|लिए|में|और|की|का|के/gu) ?? [])
      .length;
    return nepali > hindi ? "ne" : "hi";
  }
  if (cyrillic > 0 && cyrillic >= hangul + han + devanagari) return "mn";
  if (hangul === 0 && han === 0) return "en";
  if (hangul >= han) return "ko";
  return "zh";
}

/** True when the message is written in another language than the reader's. */
export function needsTranslation(body: string, viewerLang: Lang): boolean {
  const hasWords =
    /[\p{Script=Hangul}\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Devanagari}]/u.test(
      body,
    ) || /[A-Za-z\u00C0-\u00FF\u0100-\u017F]{3,}/.test(body);
  if (!hasWords) return false;
  return detectTextLang(body) !== viewerLang;
}

/** Email addresses and phone numbers found in a message. */
export function findContacts(text: string): string[] {
  const found: string[] = [];
  for (const match of text.match(EMAIL_RE) ?? []) found.push(match);
  for (const match of text.match(PHONE_RE) ?? []) {
    if (DATE_LIKE_RE.test(match.trim())) continue;
    const digits = (match.match(/\d/g) ?? []).length;
    if (digits >= 8) found.push(match);
  }
  return found;
}

/**
 * Replaces email addresses and phone numbers with dots, so a reader has to ask
 * for them deliberately. Dates and times are put aside first, so "2026-12-09
 * 18:00" is not mistaken for a phone number. Returns how many values were hidden.
 */
export function maskContacts(text: string): { text: string; hidden: number } {
  let hidden = 0;
  const dates: string[] = [];
  const held = text.replace(DATE_TIME_RE, (match) => {
    dates.push(match);
    return `«zwi${dates.length - 1}»`;
  });
  let masked = held.replace(EMAIL_RE, () => {
    hidden += 1;
    return "•••@•••";
  });
  masked = masked.replace(PHONE_RE, (match) => {
    if (DATE_LIKE_RE.test(match.trim())) return match;
    const digits = (match.match(/\d/g) ?? []).length;
    if (digits < 8) return match;
    hidden += 1;
    return "•••";
  });
  const restored = masked.replace(/«zwi(\d+)»/g, (_, index: string) => dates[Number(index)] ?? "");
  return { text: restored, hidden };
}

/** New messages merged into the loaded list by id, oldest first. */
export function mergeMessages(current: ChatMessage[], incoming: ChatMessage[]): ChatMessage[] {
  const byId = new Map<string, ChatMessage>();
  for (const message of current) byId.set(message.id, message);
  for (const message of incoming) byId.set(message.id, message);
  return [...byId.values()].sort((a, b) =>
    a.created_at === b.created_at
      ? a.id.localeCompare(b.id)
      : a.created_at.localeCompare(b.created_at),
  );
}

/** Realtime channel name per conversation, so one screen never shares another's. */
export function chatChannelName(conversationId: string): string {
  return `chat:${conversationId}`;
}
