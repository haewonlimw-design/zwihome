/**
 * Scam wording detection for chat messages.
 *
 * The database flags a stored message through `public.fraud_terms()` (see
 * `drizzle/migrations/0000_create_sublet_schema.sql`). This module mirrors that
 * list and adds a few phrases from the operator's brief, so the chat can warn
 * about a message that was stored before the trigger existed, and can warn on a
 * draft before it is sent. Keep the two lists in step: a term added here is shown
 * to the reader, a term added only to SQL is flagged without an explanation.
 */

/** Terms as they are shown to the reader and stored in `messages.flagged_terms`. */
export const FRAUD_TERMS = [
  // Korean
  "선입금",
  "입금 먼저",
  "먼저 입금",
  "계약금 먼저",
  "보증금 먼저",
  "송금",
  "열쇠 택배",
  "택배로 열쇠",
  "키 택배",
  "해외 출장",
  "해외출장",
  "웨스턴 유니온",
  "대리 송금",
  "돈 먼저",
  // English / German
  "western union",
  "moneygram",
  "overseas",
  "abroad",
  "wire transfer",
  "bank transfer",
  "send the key",
  "keys by mail",
  "key by mail",
  "mail the key",
  "courier key",
  "key by courier",
  "gift card",
  "bitcoin",
  "crypto",
  "vorkasse",
  "pay in advance",
  "payment in advance",
  "deposit first",
  "deposit before viewing",
  "pay before viewing",
  "send money first",
  "transfer the deposit",
  // Chinese
  "先付",
  "先转账",
  "转账",
  "定金先",
  "押金先",
  "西联",
  "邮寄钥匙",
  "寄钥匙",
  "快递钥匙",
  "海外",
  "国外",
  "先付款",
  "提前付款",
] as const;

/** Lowercase and collapse runs of whitespace so "Western   Union" still matches. */
function normalize(text: string): string {
  return text.toLowerCase().replace(/\s+/g, " ").trim();
}

/** Drop separators, so "선 입금" and "선-입금" match the term "선입금". */
function squash(text: string): string {
  return normalize(text).replace(/[\s\-_.·'’"()]/g, "");
}

/**
 * Returns the known scam terms found in the text, in the order of FRAUD_TERMS.
 * An empty array means nothing suspicious was recognised.
 */
export function detectFraudTerms(body: string): string[] {
  if (!body || body.trim().length === 0) return [];
  const plain = normalize(body);
  const tight = squash(body);
  const hits: string[] = [];
  for (const term of FRAUD_TERMS) {
    const needle = normalize(term);
    if (plain.includes(needle) || tight.includes(squash(needle))) hits.push(term);
  }
  return hits;
}

/** True when the text contains anything detectFraudTerms recognises. */
export function isSuspicious(body: string): boolean {
  return detectFraudTerms(body).length > 0;
}

/** Terms stored by the database and terms found now, without duplicates. */
export function mergeFlaggedTerms(
  stored: readonly string[] | null | undefined,
  body: string,
): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const term of [...(stored ?? []), ...detectFraudTerms(body)]) {
    const key = normalize(term);
    if (key.length === 0 || seen.has(key)) continue;
    seen.add(key);
    out.push(term);
  }
  return out;
}
