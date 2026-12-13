/**
 * A pasted sublet post into the `/post` fields, without trusting the shape of
 * the model's answer.
 *
 * The model is asked for one JSON object of a fixed shape, but a provider with
 * no strict schema (Gemini's `json_object`) or a model that drifts can answer
 * `null` where a string belongs, `"550 €"` where a number belongs, `"2
 * Monatsmieten"` for the deposit, a town instead of a listed city, or nothing
 * at all. None of that may cost the poster the whole paste: `readAnswer` takes
 * whatever the answer does give, and `fallbackParseListing` reads the same
 * fields from the post itself, so `/post` fills the form even when the AI call
 * fails or the answer is unusable.
 *
 * Pure and offline, so it is unit tested and costs nothing to run.
 */
import { CITY_NAMES, OTHER_CITY } from "./cities";
import { DISTRICTS } from "./districts";
import {
  findCityIn,
  findDistrictIn,
  findPlaceIn as findNamedPlaceIn,
  normalizeText,
  parseAnmeldung,
  parseFurnished,
  parseRoomType,
  toEuro,
} from "./fallback-search";
import type { Lang } from "./i18n";
import { roomSizeFromText, sizeFromAnswer } from "./room-size";

export type ListingAnmeldung = "yes" | "no" | "negotiable" | "unknown";
export type ListingRoomType = "wg" | "studio" | "flat" | "unknown";

/** The listing form's fields as `/post` fills them from a pasted post. */
export type ParsedListing = {
  title: string;
  city: string;
  district: string;
  move_in: string;
  move_out: string;
  rent_warm: number | null;
  rent_kalt: number | null;
  deposit: number | null;
  anmeldung: ListingAnmeldung;
  room_type: ListingRoomType;
  size_sqm: number | null;
  furnished: boolean | null;
  summary: string;
  language: Lang;
};

const KEYS = [
  "title",
  "city",
  "district",
  "move_in",
  "move_out",
  "rent_warm",
  "rent_kalt",
  "deposit",
  "anmeldung",
  "room_type",
  "size_sqm",
  "furnished",
  "summary",
  "language",
] as const;

// ------------------------------------------------------- small helpers ----

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/** A valid `YYYY-MM-DD`, or "" when the numbers are not a real date. */
function isoDate(year: number, month: number, day: number): string {
  if (!Number.isInteger(year) || month < 1 || month > 12) return "";
  if (!Number.isInteger(day) || day < 1 || day > daysInMonth(year, month)) return "";
  return `${year}-${pad(month)}-${pad(day)}`;
}

/** The next occurrence of a month, judged in UTC as the server sees it. */
function yearForMonth(month: number, now: Date): number {
  const year = now.getUTCFullYear();
  const thisMonth = now.getUTCMonth() + 1;
  return month >= thisMonth ? year : year + 1;
}

/** A field that may arrive as text, as a number, or not at all. */
function asText(value: unknown, max: number): string {
  if (typeof value === "string") return value.trim().slice(0, max);
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  return "";
}

function plausibleEuro(value: number | null): number | null {
  if (value === null || !Number.isFinite(value) || value <= 0 || value > 100_000) return null;
  return Math.round(value);
}

// ---------------------------------------------------------------- money ----

/** "2 Monatsmieten", "3 months", "两个月", "2개월치" — a multiple of the rent. */
const MONTH_MULTIPLE =
  /(\d{1,2}|[一二两兩三四五六])\s*(?:x|×|\*)?\s*(?:monatsmieten?|monatsmiete|mieten?|months?|개월|개월치|个月|個月|mois|monate)(?![\p{L}\p{N}])/iu;

const CJK_NUMBER: Record<string, number> = {
  一: 1,
  二: 2,
  两: 2,
  兩: 2,
  三: 3,
  四: 4,
  五: 5,
  六: 6,
};

/** The figure in front of "Monatsmieten", as a number; 0 when it is not one. */
function multipleOf(value: string | undefined): number {
  if (value === undefined) return 0;
  const cjk = CJK_NUMBER[value];
  return cjk ?? Number(value);
}

/**
 * Whole euros from however a value was written: `550`, `"550 €"`, `"1.100
 * Euro"`, `"550,-"`, or `"2 Monatsmieten"` — two months of the rent that came
 * with it. Anything unreadable is simply no amount, never an error.
 */
function euros(value: unknown, rent: number | null): number | null {
  if (typeof value === "number") return plausibleEuro(value);
  if (typeof value !== "string") return null;
  const raw = value.trim();
  if (raw === "") return null;
  // An amount carrying a currency is the amount itself; without one, a figure
  // of months is a multiple of the rent.
  const money = /(\d[\d.,]*)\s*(?:€|eur\b|euros?\b|유로|欧|歐)|(?:€|eur\b)\s*(\d[\d.,]*)/iu.exec(
    raw,
  );
  if (money) return plausibleEuro(toEuro(money[1] ?? money[2] ?? ""));
  const multiple = MONTH_MULTIPLE.exec(raw);
  if (multiple) {
    const factor = multipleOf(multiple[1]);
    if (rent === null || !Number.isInteger(factor) || factor < 1 || factor > 6) return null;
    return plausibleEuro(factor * rent);
  }
  const figure = /\d[\d.,]*/.exec(raw);
  return figure ? plausibleEuro(toEuro(figure[0])) : null;
}

// ---------------------------------------------------------------- dates ----

const MONTH_WORDS: Array<[number, string]> = [
  [1, "januar"],
  [1, "jänner"],
  [1, "january"],
  [1, "jan"],
  [2, "februar"],
  [2, "february"],
  [2, "feb"],
  [3, "märz"],
  [3, "march"],
  [3, "mar"],
  [4, "april"],
  [4, "apr"],
  [5, "mai"],
  [5, "may"],
  [6, "juni"],
  [6, "june"],
  [6, "jun"],
  [7, "juli"],
  [7, "july"],
  [7, "jul"],
  [8, "august"],
  [8, "aug"],
  [9, "september"],
  [9, "sept"],
  [9, "sep"],
  [10, "oktober"],
  [10, "october"],
  [10, "okt"],
  [10, "oct"],
  [11, "november"],
  [11, "nov"],
  [12, "dezember"],
  [12, "december"],
  [12, "dez"],
  [12, "dec"],
];

/** Longest word first, so "january" is not read as "jan". */
const MONTH_ALTERNATION = MONTH_WORDS.map(([, word]) => normalizeText(word))
  .sort((a, b) => b.length - a.length)
  .join("|");

const MONTH_NUMBERS = new Map(
  MONTH_WORDS.map(([month, word]) => [normalizeText(word), month] as const),
);

function monthNumber(word: string): number {
  return MONTH_NUMBERS.get(normalizeText(word)) ?? 0;
}

/** A word that turns a month name into a date rather than an ordinary word. */
const DATE_CUE =
  /(?:^|[^\p{L}])(?:ab|ab\s+dem|bis|bis\s+zum|from|until|im|in|seit|start|end|move[-\s]?in|move[-\s]?out|bezug|einzug|verfügbar|frei|부터|까지|自|起)\s*[:：]?\s*$/iu;

/** One date as a post may write it: the first and the last day it means. */
type DateMention = { index: number; end: number; first: string; last: string };

/**
 * Every date the text mentions, earliest first. Only the start of the span is
 * used when the two overlap, so "1. Februar 2026" is one date and not also
 * "Februar 2026".
 */
function dateMentions(text: string, now: Date): DateMention[] {
  const found: DateMention[] = [];
  const add = (
    index: number,
    end: number,
    year: number | null,
    month: number,
    day: number | null,
  ) => {
    if (month < 1 || month > 12) return;
    const resolved = year ?? yearForMonth(month, now);
    const first = isoDate(resolved, month, day ?? 1);
    const last = isoDate(resolved, month, day ?? daysInMonth(resolved, month));
    if (first === "") return;
    found.push({ index, end, first, last: last === "" ? first : last });
  };

  for (const match of text.matchAll(/(?<!\d)(\d{4})-(\d{1,2})-(\d{1,2})(?!\d)/gu)) {
    add(
      match.index ?? 0,
      (match.index ?? 0) + match[0].length,
      Number(match[1]),
      Number(match[2]),
      Number(match[3]),
    );
  }
  // 01.02.2026 and 1.2.26, as Germany writes it — also at the end of a sentence.
  for (const match of text.matchAll(/(?<![\d.])(\d{1,2})\.(\d{1,2})\.(\d{2,4})(?!\d)(?!\.\d)/gu)) {
    const year = (match[3] ?? "").length === 2 ? 2000 + Number(match[3]) : Number(match[3]);
    add(
      match.index ?? 0,
      (match.index ?? 0) + match[0].length,
      year,
      Number(match[2]),
      Number(match[1]),
    );
  }
  // 1. Februar 2026, 1 februar, 1st of February 2026.
  for (const match of text.matchAll(
    new RegExp(
      `(?<![\\d.])(\\d{1,2})\\.?\\s*(?:of\\s+)?(${MONTH_ALTERNATION})\\s*,?\\s*(\\d{4})?(?!\\d)`,
      "gu",
    ),
  )) {
    add(
      match.index ?? 0,
      (match.index ?? 0) + match[0].length,
      match[3] === undefined ? null : Number(match[3]),
      monthNumber(match[2] ?? ""),
      Number(match[1]),
    );
  }
  // February 1, 2026 and February 2026.
  for (const match of text.matchAll(
    new RegExp(
      `(?<![a-z])(${MONTH_ALTERNATION})\\s+(\\d{1,2})(?:st|nd|rd|th)?\\s*,?\\s*(\\d{4})?(?!\\d)`,
      "gu",
    ),
  )) {
    add(
      match.index ?? 0,
      (match.index ?? 0) + match[0].length,
      match[3] === undefined ? null : Number(match[3]),
      monthNumber(match[1] ?? ""),
      Number(match[2]),
    );
  }
  // February 2026, or just February.
  for (const match of text.matchAll(
    new RegExp(`(?<![a-z])(${MONTH_ALTERNATION})\\s*,?\\s*(\\d{4})?(?![a-z\\d])`, "gu"),
  )) {
    const index = match.index ?? 0;
    const year = match[2] === undefined ? null : Number(match[2]);
    // Without a year, a month on its own is only a date behind a cue such as
    // "ab" or "from": "you may write me" is not May.
    if (year === null && !DATE_CUE.test(text.slice(Math.max(0, index - 16), index))) continue;
    add(index, index + match[0].length, year, monthNumber(match[1] ?? ""), null);
  }
  // 2월, 2월 15일, 2月, 2月15日.
  for (const match of text.matchAll(
    /(?<![\d.])(\d{1,2})\s*월(?:\s*(\d{1,2})\s*일)?|(?<![\d.])(\d{1,2})\s*月(?:\s*(\d{1,2})\s*[日号])?/gu,
  )) {
    const month = Number(match[1] ?? match[3]);
    const day = match[2] ?? match[4];
    add(
      match.index ?? 0,
      (match.index ?? 0) + match[0].length,
      null,
      month,
      day === undefined ? null : Number(day),
    );
  }

  const sorted = found.sort((a, b) => a.index - b.index || b.end - a.end);
  const kept: DateMention[] = [];
  let lastEnd = -1;
  for (const mention of sorted) {
    if (mention.index < lastEnd) continue;
    kept.push(mention);
    lastEnd = mention.end;
  }
  return kept;
}

const START_BEFORE =
  /(?:^|[^\p{L}])(?:ab|ab\s+dem|from|einzug|beziehbar|bezug|move[-\s]?in|입주|부터|自|起)\s*[:：]?\s*$/iu;
const END_BEFORE =
  /(?:^|[^\p{L}])(?:bis|bis\s+zum|until|till|ende|endet|to|까지|到)\s*[:：]?\s*$/iu;
const RANGE_BEFORE = /[-–—~]\s*$/u;

/** Move-in and move-out as the post states them; whichever it does not say stays empty. */
function readStay(plain: string, now: Date): { moveIn: string; moveOut: string } {
  let moveIn = "";
  let moveOut = "";
  for (const mention of dateMentions(plain, now)) {
    const before = plain.slice(Math.max(0, mention.index - 24), mention.index);
    // Korean and Chinese put the word after the date: "2월부터", "4월까지".
    const after = plain.slice(mention.end, mention.end + 6);
    if (END_BEFORE.test(before) || RANGE_BEFORE.test(before) || /^\s*(?:까지|到)/u.test(after)) {
      if (moveOut === "") moveOut = mention.last;
      continue;
    }
    if (moveIn === "") moveIn = mention.first;
  }
  if (moveOut !== "" && moveOut < moveIn) moveOut = "";
  return { moveIn, moveOut };
}

/** A date the model wrote in any form, as the form stores it. */
function readDate(value: unknown, edge: "start" | "end", now: Date): string {
  const raw = typeof value === "string" ? value : typeof value === "number" ? String(value) : "";
  if (raw.trim() === "") return "";
  const mention = dateMentions(normalizeText(raw), now)[0];
  if (!mention) return "";
  return edge === "start" ? mention.first : mention.last;
}

// ------------------------------------------------------------ the place ----

/** A region or country around a town: "Großziethen, Brandenburg, Germany". */
const REGION_WORDS = new Set([
  "deutschland",
  "germany",
  "german",
  "osterreich",
  "austria",
  "schweiz",
  "switzerland",
  "europa",
  "europe",
  "brandenburg",
  "bayern",
  "baden-wurttemberg",
  "berlin",
  "bremen",
  "hamburg",
  "hessen",
  "mecklenburg-vorpommern",
  "niedersachsen",
  "nordrhein-westfalen",
  "nrw",
  "rheinland-pfalz",
  "saarland",
  "sachsen",
  "sachsen-anhalt",
  "schleswig-holstein",
  "thuringen",
]);

function cleanTown(raw: string): string {
  const town = raw
    .replace(/^\d{4,5}\s+/, "")
    .replace(/[.,;:!?)\]"'”’]+$/u, "")
    .replace(/\s+/gu, " ")
    .trim();
  return town.length >= 2 && town.length <= 60 ? town : "";
}

/**
 * A town outside the covered cities, as a Facebook post usually ends: "Muster,
 * Brandenburg, Germany", "PLZ 15831 Muster", "Ort: Muster". Nothing is guessed
 * from a bare word, so "Alles in Ordnung" does not become a town.
 */
function findTownIn(raw: string): string {
  const text = raw.replace(/\s+/gu, " ");
  // The first part of a place list whose second part is a region.
  for (const match of text.matchAll(
    /([\p{Lu}][\p{L}.'-]*(?:\s+[\p{Lu}][\p{L}.'-]*){0,2})\s*,\s*([\p{Lu}][\p{L}.'-]+)/gu,
  )) {
    const region = cleanTown(match[2] ?? "").toLowerCase();
    if (!REGION_WORDS.has(region)) continue;
    const town = cleanTown(match[1] ?? "");
    if (town === "" || REGION_WORDS.has(town.toLowerCase())) continue;
    return town;
  }
  // A postal code in front of the town.
  const postal = /\b\d{5}\s+([\p{Lu}][\p{L}.'-]{2,})/gu.exec(text);
  if (postal) return cleanTown(postal[1] ?? "");
  // "Ort: Muster", "Location: Muster".
  const labelled =
    /(?:ort|stadt|location|adresse|place|所在|位置)\s*[:：]\s*([\p{Lu}][\p{L}.' -]{1,40})/u.exec(
      text,
    );
  if (labelled) {
    const town = cleanTown(labelled[1] ?? "");
    if (town !== "" && !REGION_WORDS.has(town.toLowerCase())) return town;
  }
  return "";
}

/** The city and neighbourhood the post names; a town outside the list is `Other`. */
function findPlaceIn(raw: string): { city: string; district: string } {
  const plain = normalizeText(raw);
  const named = findNamedPlaceIn(plain);
  if (named.city === "Berlin") return { city: "Berlin", district: findDistrictIn(plain) };
  // A state, a smaller town or a suburb: `Other` with that name as the district.
  if (named.city !== "") return named;
  const town = findTownIn(raw);
  return town === "" ? { city: "", district: "" } : { city: OTHER_CITY, district: town };
}

/** A city the model named, as the app stores it. */
export function coerceCity(value: unknown): string {
  const raw = asText(value, 60);
  if (raw === "") return "";
  const exact = CITY_NAMES.find((name) => normalizeText(name) === normalizeText(raw));
  if (exact) return exact;
  // "Munich, Germany" is München, and a Berlin neighbourhood is Berlin; a town
  // that is not covered is the catch-all `Other`, never an unknown value.
  const plain = normalizeText(raw);
  const known = findCityIn(plain);
  if (known !== "") return known;
  if (findDistrictIn(plain) !== "") return "Berlin";
  return OTHER_CITY;
}

/** A Berlin neighbourhood with its usual spelling, any other place as written. */
function coerceDistrict(value: unknown, city: string): string {
  const raw = asText(value, 120);
  if (raw === "") return "";
  if (city !== "" && city !== "Berlin") return raw;
  const exact = DISTRICTS.find((entry) => normalizeText(entry.name) === normalizeText(raw));
  if (exact) return exact.name;
  return findDistrictIn(normalizeText(raw)) || raw;
}

// -------------------------------------------------------------- scripts ----

const GERMAN_WORDS =
  /\b(?:der|die|das|und|mit|für|ab|bis|zimmer|wohnung|miete|kaution|nicht|ist|sind|ein|eine|einen|kosten|monat|monatlich|sehr|auch|wir|ich|sie|anmeldung|nebenkosten|kaltmiete|warmmiete|möbliert|frei|verfügbar|kontakt|bitte|nachricht|interesse)\b/giu;

const SPANISH_WORDS =
  /\b(?:el|la|los|las|un|una|y|con|para|desde|hasta|habitación|habitaciones|cuarto|piso|apartamento|alquiler|alquilar|precio|mes|meses|amueblado|disponible|baño|cocina|cerca|centro|gastos|incluidos|fianza|contrato|interesado)\b/giu;

const FRENCH_WORDS =
  /\b(?:le|la|les|un|une|des|et|avec|pour|dans|depuis|jusqu|chambre|appartement|location|louer|loyer|mois|meublé|disponible|cuisine|salle|proche|centre|charges|comprises|caution|contrat|intéressé)\b/giu;

const ITALIAN_WORDS =
  /\b(?:il|lo|la|gli|le|un|una|e|con|per|da|stanza|camera|appartamento|affitto|affittare|prezzo|mese|mesi|arredato|disponibile|bagno|cucina|vicino|centro|spese|incluse|caparra|contratto|interessato)\b/giu;

const PORTUGUESE_WORDS =
  /\b(?:o|a|os|as|um|uma|e|com|para|de|desde|até|quarto|quartos|apartamento|aluguel|alugar|preço|mês|meses|mobiliado|disponível|banheiro|cozinha|perto|centro|contas|incluídas|caução|contrato|interessado)\b/giu;

const TURKISH_WORDS =
  /\b(?:ve|ile|için|den|dan|bir|oda|daire|kiralık|kira|ay|aylık|eşyalı|müsait|banyo|mutfak|yakın|merkez|faturalar|dahil|depozito|sözleşme|ilgileniyorum)\b/giu;

const VIETNAMESE_WORDS =
  /\b(?:và|với|cho|từ|đến|một|phòng|căn hộ|thuê|giá|tháng|nội thất|trống|phòng tắm|nhà bếp|gần|trung tâm|phí|bao gồm|tiền cọc|hợp đồng|quan tâm)\b/giu;

const ENGLISH_WORDS =
  /\b(?:the|and|with|from|until|room|rooms|flat|apartment|rent|deposit|furnished|month|months|available|included|bills|please|message|contact|looking|is|are|for|to|of|my|your|we|you|an|has|have)\b/giu;

const UZBEK_WORDS =
  /\b(?:va|bilan|uchun|dan|bir|xona|xonalar|kvartira|ijara|ijaraga|narx|narxi|oy|oylik|mebelli|mavjud|hammom|oshxona|yaqin|markaz|kommunal|depozit|shartnoma|qiziqaman|salom|rahmat|manzil|qulay|talaba|bo'sh|boʻsh)\b/giu;

/**
 * Words that decide Nepali over Hindi when both use Devanagari. Word
 * boundaries do not work in Devanagari, so these are matched as substrings and
 * counted.
 */
const NEPALI_WORDS =
  /छन्|छु|छैन|हुन्छ|होला|गर्नु|गर्न|लागि|पनि|कोठा|भाडा|महिना|देखि|सम्म|बसाइँ|साथी|रहेको|भएको/gu;
const HINDI_WORDS = /हैं|है|नहीं|किराया|महीना|कमरा|लिए|में|और|की|का|के|होता|करने/gu;

/**
 * The language the post itself is written in, for the title and the summary —
 * and for the listing's `language`, so a German room is translated from German
 * and `원문 보기` names the right original.
 */
export function postLanguage(text: string): Lang {
  const letters = text.match(/\p{L}/gu)?.length ?? 0;
  if (letters === 0) return "en";
  // One Korean postposition stuck to a German post ("Germany에서") must not
  // turn the whole text Korean, so the script has to carry the post.
  const hangul = text.match(/[\u3131-\u318e\uac00-\ud7a3]/gu)?.length ?? 0;
  if (hangul / letters >= 0.15) return "ko";
  // Japanese is the only one of the scripts that writes kana: a post with
  // kana is Japanese even when its kanji would otherwise read as Chinese.
  const kana = text.match(/\p{Script=Hiragana}|\p{Script=Katakana}/gu)?.length ?? 0;
  if (kana >= 3 && kana / letters >= 0.08) return "ja";
  const devanagari = text.match(/[\u0900-\u097f]/gu)?.length ?? 0;
  if (devanagari / letters >= 0.15) {
    // Nepali and Hindi share Devanagari; the words, not the script, decide.
    const nepali = text.match(NEPALI_WORDS)?.length ?? 0;
    const hindi = text.match(HINDI_WORDS)?.length ?? 0;
    return nepali > hindi ? "ne" : "hi";
  }
  // Mongolian is written in Cyrillic. A post that is mostly Cyrillic is
  // Mongolian; Russian is not one of the board languages.
  const cyrillic = text.match(/[\u0400-\u04ff]/gu)?.length ?? 0;
  if (cyrillic / letters >= 0.15) return "mn";
  const han = text.match(/[\u4e00-\u9fff]/gu)?.length ?? 0;
  if (han / letters >= 0.15) return "zh";
  // Vietnamese writes Latin letters with its own stacked marks; two of them
  // anywhere in the post are already a strong signal.
  const vietnameseMarks =
    text.match(/[ăâđêôơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/giu)?.length ?? 0;
  if (vietnameseMarks >= 2) return "vi";
  // An umlaut alone is no proof ("Neukölln" sits in an English post), so the
  // words decide, and the language with the most of its own words wins.
  const scores: [Lang, number][] = [
    ["de", text.match(GERMAN_WORDS)?.length ?? 0],
    ["en", text.match(ENGLISH_WORDS)?.length ?? 0],
    ["es", text.match(SPANISH_WORDS)?.length ?? 0],
    ["fr", text.match(FRENCH_WORDS)?.length ?? 0],
    ["it", text.match(ITALIAN_WORDS)?.length ?? 0],
    ["pt", text.match(PORTUGUESE_WORDS)?.length ?? 0],
    ["tr", text.match(TURKISH_WORDS)?.length ?? 0],
    ["vi", text.match(VIETNAMESE_WORDS)?.length ?? 0],
    ["uz", text.match(UZBEK_WORDS)?.length ?? 0],
  ];
  const best = scores.reduce((a, b) => (b[1] > a[1] ? b : a));
  if (best[1] >= 2) return best[0];
  return "en";
}

/**
 * The listing's `language`: the script or the words the post is written in.
 * Every board language — German included — is its own answer, so a room is
 * never stored under a language it is not written in.
 */
function listingLanguage(text: string): Lang {
  return postLanguage(text);
}

const ROOM_LABEL: Record<Lang, Record<ListingRoomType, string>> = {
  de: { wg: "WG-Zimmer", studio: "1-Zimmer-Wohnung", flat: "Wohnung", unknown: "Zimmer" },
  en: { wg: "WG room", studio: "Studio", flat: "Flat", unknown: "Room" },
  ko: { wg: "WG 방", studio: "원룸", flat: "집", unknown: "방" },
  zh: { wg: "合租房", studio: "单间", flat: "公寓", unknown: "房间" },
  ja: { wg: "WGの部屋", studio: "ワンルーム", flat: "住まい", unknown: "部屋" },
  es: { wg: "Habitación en WG", studio: "Estudio", flat: "Piso", unknown: "Habitación" },
  fr: { wg: "Chambre en colocation", studio: "Studio", flat: "Appartement", unknown: "Chambre" },
  it: { wg: "Stanza in WG", studio: "Monolocale", flat: "Appartamento", unknown: "Stanza" },
  pt: { wg: "Quarto em WG", studio: "Studio", flat: "Apartamento", unknown: "Quarto" },
  tr: { wg: "WG odası", studio: "Stüdyo", flat: "Daire", unknown: "Oda" },
  vi: { wg: "Phòng trong WG", studio: "Studio", flat: "Căn hộ", unknown: "Phòng" },
  hi: { wg: "WG कमरा", studio: "स्टूडियो", flat: "फ़्लैट", unknown: "कमरा" },
  uz: { wg: "WG xonasi", studio: "Studiya", flat: "Kvartira", unknown: "Xona" },
  ne: { wg: "शेयर-हाउस कोठा", studio: "स्टुडियो", flat: "फ्ल्याट", unknown: "कोठा" },
  mn: { wg: "Дундын байрны өрөө", studio: "Студио байр", flat: "Байр", unknown: "Өрөө" },
};

const MONTH_SHORT: Record<Lang, string[]> = {
  de: [
    "Jan.",
    "Feb.",
    "März",
    "Apr.",
    "Mai",
    "Juni",
    "Juli",
    "Aug.",
    "Sept.",
    "Okt.",
    "Nov.",
    "Dez.",
  ],
  en: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
  ko: ["1월", "2월", "3월", "4월", "5월", "6월", "7월", "8월", "9월", "10월", "11월", "12월"],
  zh: ["1月", "2月", "3月", "4月", "5月", "6月", "7月", "8月", "9月", "10月", "11月", "12月"],
  ja: ["1月", "2月", "3月", "4月", "5月", "6月", "7月", "8月", "9月", "10月", "11月", "12月"],
  es: ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sept", "oct", "nov", "dic"],
  fr: [
    "janv.",
    "févr.",
    "mars",
    "avr.",
    "mai",
    "juin",
    "juil.",
    "août",
    "sept.",
    "oct.",
    "nov.",
    "déc.",
  ],
  it: ["gen", "feb", "mar", "apr", "mag", "giu", "lug", "ago", "set", "ott", "nov", "dic"],
  pt: ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"],
  tr: ["Oca", "Şub", "Mar", "Nis", "May", "Haz", "Tem", "Ağu", "Eyl", "Eki", "Kas", "Ara"],
  vi: [
    "thg 1",
    "thg 2",
    "thg 3",
    "thg 4",
    "thg 5",
    "thg 6",
    "thg 7",
    "thg 8",
    "thg 9",
    "thg 10",
    "thg 11",
    "thg 12",
  ],
  hi: ["जन", "फ़र", "मार्च", "अप्रै", "मई", "जून", "जुल", "अग", "सित", "अक्टू", "नव", "दिस"],
  uz: ["Yan", "Fev", "Mar", "Apr", "May", "Iyun", "Iyul", "Avg", "Sen", "Okt", "Noy", "Dek"],
  ne: ["जन", "फेब", "मार्च", "अप्रि", "मई", "जुन", "जुल", "अग", "सेप", "अक्टो", "नोभ", "डिस"],
  mn: [
    "1-р сар",
    "2-р сар",
    "3-р сар",
    "4-р сар",
    "5-р сар",
    "6-р сар",
    "7-р сар",
    "8-р сар",
    "9-р сар",
    "10-р сар",
    "11-р сар",
    "12-р сар",
  ],
};

const COMMA: Record<Lang, string> = {
  de: ", ",
  en: ", ",
  ko: ", ",
  zh: "，",
  ja: "、",
  es: ", ",
  fr: ", ",
  it: ", ",
  pt: ", ",
  tr: ", ",
  vi: ", ",
  hi: ", ",
  uz: ", ",
  ne: ", ",
  mn: ", ",
};

/** How a headline puts a label in a place: "WG-Zimmer in Berlin", "ベルリンの部屋". */
const IN_PLACE: Record<Lang, (where: string, label: string) => string> = {
  de: (where, label) => `${label} in ${where}`,
  en: (where, label) => `${label} in ${where}`,
  ko: (where, label) => `${where} ${label}`,
  zh: (where, label) => `${where} ${label}`,
  ja: (where, label) => `${where}の${label}`,
  es: (where, label) => `${label} en ${where}`,
  fr: (where, label) => `${label} à ${where}`,
  it: (where, label) => `${label} a ${where}`,
  pt: (where, label) => `${label} em ${where}`,
  tr: (where, label) => `${label} · ${where}`,
  vi: (where, label) => `${label} ở ${where}`,
  hi: (where, label) => `${where} में ${label}`,
  uz: (where, label) => `${where} hududida ${label}`,
  ne: (where, label) => `${where} मा ${label}`,
  mn: (where, label) => `${where} дахь ${label}`,
};

const FROM_WORDS: Record<Lang, (month: string) => string> = {
  de: (month) => `ab ${month}`,
  en: (month) => `from ${month}`,
  ko: (month) => `${month}부터`,
  zh: (month) => `${month}起`,
  ja: (month) => `${month}から`,
  es: (month) => `desde ${month}`,
  fr: (month) => `dès ${month}`,
  it: (month) => `da ${month}`,
  pt: (month) => `a partir de ${month}`,
  tr: (month) => `${month} itibaren`,
  vi: (month) => `từ ${month}`,
  hi: (month) => `${month} से`,
  uz: (month) => `${month} oyidan`,
  ne: (month) => `${month} देखि`,
  mn: (month) => `${month}-аас эхлэн`,
};

// ------------------------------------------------------- clean text out ----

const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/gu;
const LINK = /(?:https?:\/\/|www\.)\S+/giu;
const PHONE_INTL = /\+\d[\d\s/().-]{6,}\d/gu;
const PHONE_DE = /(?<![\d.])0\d{2,5}[\s/-]\d{3,}/gu;
const PHONE_KO = /(?<![\d.])01\d[\s-]?\d{3,4}[\s-]?\d{4}/gu;
const HANDLE = /(?<![\p{L}\p{N}])@[\w.]{2,}/gu;
const MESSENGER_ID =
  /(?:kakao(?:talk)?|카톡|카카오톡|wechat|微信|whatsapp|telegram|instagram|line|fb|facebook)\s*(?:id|아이디)?\s*[:：]\s*[\w.-]{2,}/giu;

/** The post without the ways to reach its author: no phone, mail, link or handle. */
function withoutContacts(text: string): string {
  return text
    .replace(EMAIL, " ")
    .replace(LINK, " ")
    .replace(PHONE_INTL, " ")
    .replace(PHONE_DE, " ")
    .replace(PHONE_KO, " ")
    .replace(MESSENGER_ID, " ")
    .replace(HANDLE, " ");
}

/** A scraped post often ends with the town after a dash: "— Muster, Brandenburg, Germany에서." */
const TRAILING_PLACE = /\s*[—–]\s*[^—–\n]{0,60}?(?:에서|,\s*germany|,\s*deutschland)\.?\s*$/iu;

function cleanSummary(raw: string): string {
  const text = withoutContacts(raw).replace(TRAILING_PLACE, "").replace(/\s+/gu, " ").trim();
  return text.slice(0, 6000);
}

/** The post's first sentence, when it is short enough to stand as a headline. */
function firstSentence(raw: string): string {
  const text = withoutContacts(raw).replace(/\s+/gu, " ").trim();
  // Chinese and Japanese end a sentence without a space after it.
  const end = text.search(/(?<!\d)[.!?](?:\s|$)|[。！？]/u);
  return (end === -1 ? text : text.slice(0, end + 1)).trim();
}

/**
 * A headline for the post: its own first sentence when that reads as one, and
 * otherwise what the post is — "WG-Zimmer in Großziethen, ab Feb." — so the
 * title never carries a question the poster asked their readers.
 */
function makeTitle(
  raw: string,
  lang: Lang,
  roomType: ListingRoomType,
  place: { city: string; district: string },
  moveIn: string,
): string {
  const sentence = firstSentence(raw).replace(/[.。]+$/u, "");
  if (sentence.length >= 12 && sentence.length <= 80 && !sentence.endsWith("?")) return sentence;
  const label = ROOM_LABEL[lang][roomType];
  const where = place.district || (place.city === OTHER_CITY ? "" : place.city);
  const month = moveIn === "" ? "" : (MONTH_SHORT[lang][Number(moveIn.slice(5, 7)) - 1] ?? "");
  const head = where === "" ? label : IN_PLACE[lang](where, label);
  const title = month === "" ? head : `${head}${COMMA[lang]}${FROM_WORDS[lang](month)}`;
  return title.slice(0, 80);
}

// ------------------------------------------------------ reading the post ----

type Money = { index: number; end: number; amount: number };

const MONEY_IN_TEXT =
  /(\d[\d.,]*)\s*(?:€|eur\b|euros?\b|유로|欧元?|元)|(?:€|eur\b|유로)\s*(\d[\d.,]*)/giu;

function moneyMentions(plain: string): Money[] {
  const found: Money[] = [];
  for (const match of plain.matchAll(MONEY_IN_TEXT)) {
    const amount = plausibleEuro(toEuro(match[1] ?? match[2] ?? ""));
    if (amount === null) continue;
    found.push({ index: match.index ?? 0, end: (match.index ?? 0) + match[0].length, amount });
  }
  return found;
}

const DEPOSIT_WORD = /(?:kaution|deposit|anzahlung|보증금|押金|保证金)/u;
/** A rent label directly in front of the amount, so "Kaltmiete 480 €, Warmmiete 550 €" stays apart. */
const RENT_LABEL =
  /(?:^|[^\p{L}])(warmmiete|kaltmiete|nettomiete|monatliche\s+miete|monatsmiete|miete|rent|warm|kalt|월세|월\s*세|房租|租金|月租)\s*[:：]?\s*$/iu;
/** "950 € warm", "550 € kalt" — the kind named after the amount. */
const RENT_AFTER = /^\s*(?:€|eur\b|euros?\b|유로|元)?\s*(warm|kalt)\b/iu;
/** "1.100 € Kaution" — the deposit named after the amount. */
const DEPOSIT_AFTER =
  /^\s*(?:€|eur\b|euros?\b|유로|元)?\s*[:：]?\s*(?:kaution|deposit|anzahlung|보증금|押金|保证金)/u;

/** True when this amount belongs to the deposit rather than the rent. */
function isDepositMoney(plain: string, mention: Money): boolean {
  const before = plain.slice(Math.max(0, mention.index - 30), mention.index);
  const after = plain.slice(mention.end, mention.end + 16);
  return DEPOSIT_WORD.test(before) || DEPOSIT_AFTER.test(after);
}

/**
 * The rent the post states: a labelled amount wins over an unlabelled one, so
 * "Nebenkosten 100 €, Miete 550 €" still reads 550 as the rent.
 */
function readRent(plain: string, money: Money[]): { warm: number | null; kalt: number | null } {
  let warm: number | null = null;
  let kalt: number | null = null;
  const unlabelled: Money[] = [];
  for (const mention of money) {
    if (isDepositMoney(plain, mention)) continue;
    const before = plain.slice(Math.max(0, mention.index - 40), mention.index);
    const label = RENT_LABEL.exec(before)?.[1] ?? "";
    const after = RENT_AFTER.exec(plain.slice(mention.end, mention.end + 16))?.[1] ?? "";
    const isKalt = /^kalt/iu.test(label) || /^kalt/iu.test(after);
    if (isKalt) {
      if (kalt === null) kalt = mention.amount;
      continue;
    }
    if (label === "" && after === "") {
      unlabelled.push(mention);
      continue;
    }
    if (warm === null) warm = mention.amount;
  }
  if (warm === null && unlabelled.length > 0) warm = unlabelled[0]?.amount ?? null;
  return { warm, kalt };
}

/** "Kaution: 2 Monatsmieten" is two rents; "Kaution: 1.100 €" is that amount. */
function readDeposit(plain: string, rent: number | null, money: Money[]): number | null {
  for (const match of plain.matchAll(
    /(?:kaution|deposit|anzahlung|보증금|押金|保证金)\s*[:：]?\s*([^.;\n，、。；！？]{0,40})/gu,
  )) {
    const tail = match[1] ?? "";
    const multiple = MONTH_MULTIPLE.exec(tail);
    if (multiple) {
      const factor = multipleOf(multiple[1]);
      if (rent !== null && Number.isInteger(factor) && factor >= 1 && factor <= 6)
        return factor * rent;
      continue;
    }
    const figure = /(\d[\d.,]*)/u.exec(tail);
    const amount = figure ? plausibleEuro(toEuro(figure[1] ?? "")) : null;
    if (amount !== null) return amount;
  }
  for (const mention of money) {
    if (isDepositMoney(plain, mention)) return mention.amount;
  }
  return null;
}

/**
 * The post read without any AI at all: the same fields `readAnswer` takes from
 * the model, taken from the words the poster wrote.
 */
export function fallbackParseListing(text: string, now: Date = new Date()): ParsedListing {
  const raw = typeof text === "string" ? text.replace(/\r\n?/gu, "\n") : "";
  const plain = normalizeText(raw);
  const money = moneyMentions(plain);
  const rent = readRent(plain, money);
  const stay = readStay(plain, now);
  const place = findPlaceIn(raw);
  const roomType = parseRoomType(plain);
  return {
    title: makeTitle(raw, postLanguage(raw), roomType, place, stay.moveIn),
    city: place.city,
    district: place.district,
    move_in: stay.moveIn,
    move_out: stay.moveOut,
    rent_warm: rent.warm,
    rent_kalt: rent.kalt,
    deposit: readDeposit(plain, rent.warm ?? rent.kalt, money),
    anmeldung: parseAnmeldung(plain),
    room_type: roomType,
    size_sqm: roomSizeFromText(raw),
    furnished: parseFurnished(plain),
    summary: cleanSummary(raw),
    language: listingLanguage(raw),
  };
}

// ---------------------------------------------------- reading the answer ----

const ANMELDUNG: Array<[ListingAnmeldung, RegExp]> = [
  ["negotiable", /^(negotiable|optional|maybe|vielleicht|egal|상관|협의|可协商|面议)/iu],
  ["no", /^(no|false|nein|nicht|kein|not\b|불가|불가능|不能|不可以)/iu],
  ["yes", /^(yes|true|ja|möglich|moeglich|possible|available|가능|可以|能|登记|anmeldung)/iu],
];

function readAnmeldung(value: unknown): ListingAnmeldung {
  if (typeof value === "boolean") return value ? "yes" : "no";
  const raw = asText(value, 40);
  if (raw === "") return "unknown";
  const plain = raw.toLowerCase();
  if (plain === "yes" || plain === "no" || plain === "negotiable" || plain === "unknown") {
    return plain;
  }
  for (const [answer, pattern] of ANMELDUNG) {
    if (pattern.test(raw)) return answer;
  }
  return "unknown";
}

const ROOM_TYPES: Array<[ListingRoomType, RegExp]> = [
  ["studio", /^(studio|1[-\s]?zimmer|ein[-\s]?zimmer|원룸|스튜디오|单间|單間|开间)/iu],
  ["wg", /^(wg|wohngemeinschaft|shared?|share|룸메|룸메이트|쉐어|合租|室友)/iu],
  ["flat", /^(flat|apartment|wohnung|whole|entire|집\s*전체|整套|公寓)/iu],
];

function readRoomType(value: unknown): ListingRoomType {
  const raw = asText(value, 60);
  if (raw === "") return "unknown";
  const plain = raw.toLowerCase();
  if (plain === "wg" || plain === "studio" || plain === "flat" || plain === "unknown") {
    return plain;
  }
  for (const [answer, pattern] of ROOM_TYPES) {
    if (pattern.test(raw)) return answer;
  }
  return "unknown";
}

function readFurnished(value: unknown): boolean | null {
  if (typeof value === "boolean") return value;
  const raw = asText(value, 40);
  if (raw === "") return null;
  const plain = raw.toLowerCase();
  if (plain === "false" || plain === "no" || plain === "nein" || plain === "null") return false;
  if (plain === "true" || plain === "yes" || plain === "ja") return true;
  return parseFurnished(raw);
}

/** A board language, from a code, a tag ("de-DE") or the language's own name. */
export function readLanguage(value: unknown): Lang | null {
  const raw = asText(value, 30).toLowerCase();
  if (raw === "") return null;
  if (raw === "한국어" || raw === "korean") return "ko";
  if (raw === "中文" || raw === "chinese" || raw === "mandarin") return "zh";
  if (raw === "german" || raw === "deutsch") return "de";
  if (raw === "english") return "en";
  if (raw === "japanese" || raw === "日本語" || raw === "nihongo") return "ja";
  if (raw === "spanish" || raw === "español" || raw === "espanol") return "es";
  if (raw === "french" || raw === "français" || raw === "francais") return "fr";
  if (raw === "italian" || raw === "italiano") return "it";
  if (raw === "portuguese" || raw === "português" || raw === "portugues") return "pt";
  if (raw === "turkish" || raw === "türkçe" || raw === "turkce") return "tr";
  if (raw === "vietnamese" || raw === "tiếng việt" || raw === "tieng viet") return "vi";
  if (raw === "hindi" || raw === "हिन्दी" || raw === "हिंदी") return "hi";
  if (raw === "uzbek" || raw === "oʻzbekcha" || raw === "o'zbekcha" || raw === "ozbekcha")
    return "uz";
  if (raw === "nepali" || raw === "नेपाली") return "ne";
  if (raw === "mongolian" || raw === "монгол" || raw === "mongol") return "mn";
  const base = raw.slice(0, 2);
  if (base === "ko" || base === "kr") return "ko";
  if (base === "zh" || base === "cn") return "zh";
  if (base === "de" || base === "ge") return "de";
  if (base === "ja" || base === "jp") return "ja";
  if (base === "hi") return "hi";
  if (["en", "es", "fr", "it", "pt", "tr", "vi", "uz", "ne", "mn"].includes(base))
    return base as Lang;
  return null;
}

/** The model's answer as an object: a JSON string, a one-item list, or a wrapper around the fields. */
function asRecord(raw: unknown, depth = 0): Record<string, unknown> | null {
  if (depth > 2 || raw === null || raw === undefined) return null;
  if (typeof raw === "string") {
    const trimmed = raw.trim();
    if (!trimmed.startsWith("{") && !trimmed.startsWith("[")) return null;
    try {
      return asRecord(JSON.parse(trimmed) as unknown, depth + 1);
    } catch {
      return null;
    }
  }
  if (Array.isArray(raw)) {
    for (const item of raw) {
      const inner = asRecord(item, depth + 1);
      if (inner) return inner;
    }
    return null;
  }
  if (typeof raw !== "object") return null;
  const value = raw as Record<string, unknown>;
  if (KEYS.some((key) => key in value)) return value;
  for (const key of ["listing", "fields", "data", "result", "answer", "output"]) {
    const inner = asRecord(value[key], depth + 1);
    if (inner) return inner;
  }
  return null;
}

type CoercedAnswer = Omit<ParsedListing, "language"> & { language: Lang | null };

/**
 * Whatever the answer does hold, as form fields. A field it left out, or wrote
 * in a way the form cannot use, is simply empty here — never a failure.
 */
function readAnswer(raw: unknown, now: Date): CoercedAnswer | null {
  const value = asRecord(raw);
  if (!value) return null;
  const rentWarm = euros(value["rent_warm"], null);
  const rentKalt = euros(value["rent_kalt"], null);
  const city = coerceCity(value["city"]);
  return {
    title: asText(value["title"], 80),
    city,
    district: coerceDistrict(value["district"], city),
    move_in: readDate(value["move_in"], "start", now),
    move_out: readDate(value["move_out"], "end", now),
    rent_warm: rentWarm,
    rent_kalt: rentKalt,
    // "2 Monatsmieten" is the deposit itself: two months of the rent it states.
    deposit: euros(value["deposit"], rentWarm ?? rentKalt),
    anmeldung: readAnmeldung(value["anmeldung"]),
    room_type: readRoomType(value["room_type"]),
    size_sqm: sizeFromAnswer(value["size_sqm"]),
    furnished: readFurnished(value["furnished"]),
    summary: asText(value["summary"], 6000),
    language: readLanguage(value["language"]),
  };
}

/**
 * The model's answer as form fields, with `"en"` for a language it did not
 * name. Null only when there was no answer to read at all.
 */
export function coerceListingAnswer(raw: unknown, now: Date = new Date()): ParsedListing | null {
  const answer = readAnswer(raw, now);
  if (!answer) return null;
  return { ...answer, language: answer.language ?? "en" };
}

/**
 * What `/post` fills in: the answer where it says something, and the post
 * itself wherever it does not — so a failed call, a `null` title or an
 * unreadable deposit still leaves a form the poster can publish.
 */
export function parseListingAnswer(
  raw: unknown,
  text: string,
  now: Date = new Date(),
): ParsedListing {
  const fromPost = fallbackParseListing(text, now);
  const answer = readAnswer(raw, now);
  if (!answer) return fromPost;
  return {
    title: answer.title || fromPost.title,
    city: answer.city || fromPost.city,
    district: answer.district || fromPost.district,
    move_in: answer.move_in || fromPost.move_in,
    move_out: answer.move_out || fromPost.move_out,
    rent_warm: answer.rent_warm ?? fromPost.rent_warm,
    rent_kalt: answer.rent_kalt ?? fromPost.rent_kalt,
    deposit: answer.deposit ?? fromPost.deposit,
    anmeldung: answer.anmeldung === "unknown" ? fromPost.anmeldung : answer.anmeldung,
    room_type: answer.room_type === "unknown" ? fromPost.room_type : answer.room_type,
    size_sqm: answer.size_sqm ?? fromPost.size_sqm,
    furnished: answer.furnished ?? fromPost.furnished,
    summary: answer.summary || fromPost.summary,
    language: answer.language ?? fromPost.language,
  };
}
