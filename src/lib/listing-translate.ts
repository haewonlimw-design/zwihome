/**
 * The model's translation answer, read without trusting its shape.
 *
 * A translation is asked for in several languages at once, but the provider
 * may answer with one entry where three were wanted, with a map keyed by
 * language code, with a bare `{ title, description }` for a single language,
 * as a JSON string, or with a `null` title. None of that may cost the listing
 * its translation: whatever the answer does hold is kept, and the caller asks
 * again only for the languages that are still missing.
 *
 * Pure and offline, so it is unit tested and costs nothing to run.
 */
import { isLang, LANGS, type Lang } from "./i18n";
import { readLanguage } from "./listing-parse";

/** One translated listing text; `title` is never empty. */
export type TranslationRow = { lang: Lang; title: string; description: string };

/** What a saved `listing_translations` row holds, however old it is. */
export type StoredTranslation = { lang: string; title: string; description: string };

/** The listing's own words, the language they are written in. */
export type TranslationSourceText = { title: string; description: string; language: Lang };

function sameText(a: string, b: string): boolean {
  return a.trim().toLocaleLowerCase() === b.trim().toLocaleLowerCase();
}

/**
 * A saved row that repeats the original words word for word is not a
 * translation: it is what an earlier, failed request left behind (the `de` row
 * of a room whose German translation came back as the English post). Treating
 * it as still untranslated is what lets the poster repair it by translating
 * the room again.
 */
export function isSourceCopy(
  row: { title: string; description: string },
  source: { title: string; description: string },
): boolean {
  return sameText(row.title, source.title) && sameText(row.description, source.description);
}

/**
 * The languages this listing should be (re)translated into right now: every
 * board language except the one it is written in, minus the rows that already
 * hold a real translation. `force` ignores the saved rows altogether, which is
 * the explicit overwrite the poster can ask for.
 */
export function translationTargets(
  source: TranslationSourceText,
  stored: StoredTranslation[],
  force = false,
): Lang[] {
  return LANGS.filter((lang) => {
    if (lang === source.language) return false;
    if (force) return true;
    const row = stored.find((entry) => entry.lang === lang);
    return row === undefined || isSourceCopy(row, source);
  });
}

/** The longest title stored for a translation (the listing's own title is 140). */
export const TRANSLATION_TITLE_MAX = 200;

const WRAPPER_KEYS = ["translations", "items", "languages", "data", "result", "answer", "output"];

/** Every object the answer holds, wrapper objects unwrapped, depth-limited. */
function answerItems(raw: unknown, depth = 0): unknown[] {
  if (raw === null || raw === undefined || depth > 2) return [];
  if (typeof raw === "string") {
    const trimmed = raw.trim();
    if (!trimmed.startsWith("{") && !trimmed.startsWith("[")) return [];
    try {
      return answerItems(JSON.parse(trimmed) as unknown, depth + 1);
    } catch {
      return [];
    }
  }
  if (Array.isArray(raw)) {
    return raw.flatMap((item) => (item !== null && typeof item === "object" ? [item] : []));
  }
  if (typeof raw !== "object") return [];
  const value = raw as Record<string, unknown>;
  for (const key of WRAPPER_KEYS) {
    const inner = value[key];
    if (inner === undefined) continue;
    const items = answerItems(inner, depth + 1);
    if (items.length > 0) return items;
  }
  return [value];
}

/** The languages a map-shaped answer keys its translations by. */
function mapLanguages(value: Record<string, unknown>): Lang[] {
  if ("title" in value || "description" in value) return [];
  return Object.keys(value).filter((key) => isLang(key));
}

/**
 * The translations the answer really carries, one per language, in the order
 * asked for. A language that is not wanted, a repeated language, or an empty
 * title is dropped rather than stored as a broken translation.
 */
export function readTranslationAnswer(raw: unknown, targets: Lang[]): TranslationRow[] {
  const wanted = new Set<Lang>(targets);
  const found = new Map<Lang, TranslationRow>();

  const take = (lang: Lang | null, title: unknown, description: unknown) => {
    if (lang === null || !wanted.has(lang) || found.has(lang)) return;
    const text = typeof title === "string" ? title.trim().slice(0, TRANSLATION_TITLE_MAX) : "";
    if (text === "") return;
    const body = typeof description === "string" ? description.trim() : "";
    found.set(lang, { lang, title: text, description: body });
  };

  for (const item of answerItems(raw)) {
    if (item === null || typeof item !== "object") continue;
    const value = item as Record<string, unknown>;

    // `{ ko: { title, description }, en: { … } }` — one entry per language.
    const mapped = mapLanguages(value);
    if (mapped.length > 0) {
      for (const lang of mapped) {
        const entry = value[lang];
        if (entry === null || typeof entry !== "object") continue;
        const row = entry as Record<string, unknown>;
        take(lang, row["title"], row["description"]);
      }
      continue;
    }

    const lang = readLanguage(value["lang"] ?? value["language"] ?? value["code"]);
    // A bare `{ title, description }` is the one language that was asked for.
    take(lang ?? (targets.length === 1 ? targets[0]! : null), value["title"], value["description"]);
  }

  return targets.flatMap((lang) => {
    const row = found.get(lang);
    return row ? [row] : [];
  });
}
