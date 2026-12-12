/**
 * The sentence search without the AI: a rule-based reader for the same
 * sentences the search bar suggests, in Korean, English, German and Chinese.
 *
 * It is the backup for when the gateway cannot answer — no `LOVABLE_API_KEY`,
 * a rate limit or a network error — so `✨ Find it in a sentence` still turns
 * "2월 벨린 800유로 안멜둥 원룸" into filters instead of an error toast. Pure
 * and offline, so it is unit tested and costs nothing to run.
 */
import { filterCount, searchToFilters, type ParsedSearch } from "./ai-search";
import { CITIES, OTHER_CITY } from "./cities";
import { DISTRICTS } from "./districts";
import type { Filters } from "./filters";
import type { PriceUnit } from "./price-unit";

export type AiSearchOutcome = { ok: true; parsed: ParsedSearch } | { ok: false; code: string };

export type SentenceSearchResult =
  | { ok: true; filters: Filters }
  | { ok: false; reason: "quota" | "failed" | "none" | "unavailable" };

/**
 * Spoken and short forms people actually type, next to the names `cities.ts`
 * already carries (the German name, the Korean name, the English one and the
 * Chinese one). "벨린" (a common misspelling of 베를린) and "프랑" must land on
 * the same city as the full name, and so must "Muenster" for a bare keyboard
 * without umlauts, "Brunswick" for Braunschweig and "manheim" for Mannheim.
 */
const EXTRA_CITY_ALIASES: Record<string, string[]> = {
  Berlin: ["벨린", "베를린시", "berlin mitte"],
  München: ["뮌첸", "muenchen", "munich"],
  Frankfurt: ["프랑", "프랑크", "frankfurt am main"],
  Hamburg: ["함부르", "hamburg"],
  Köln: ["koeln", "cologne", "쾰른시"],
  Stuttgart: ["슈투트", "슈투"],
  Leipzig: ["라이프"],
  Dresden: ["드레스덴"],
  Düsseldorf: ["뒤셀", "duesseldorf", "dusseldorf"],
  Heidelberg: ["하이델"],
  Freiburg: ["프라이", "freiburg im breisgau"],
  Bonn: ["bonn"],
  Hannover: ["하노버", "hanover"],
  Nürnberg: ["뉘른", "nuernberg", "nuremberg"],
  // The cities added with the whole-country catalogue.
  Aachen: ["아헨시", "aix-la-chapelle"],
  Augsburg: ["아우크스부르그"],
  Bamberg: ["밤베르그"],
  Bielefeld: ["빌레펠드"],
  Bochum: ["보춤"],
  Braunschweig: ["브라운슈바이그", "brunswick"],
  Chemnitz: ["켐니쯔"],
  Detmold: ["데트몰드"],
  Dortmund: ["도르트문드"],
  Duisburg: ["뒤스부르그"],
  Erlangen: ["얼랑엔"],
  Gießen: ["giessen"],
  Göttingen: ["goettingen", "괴팅엔"],
  Halle: ["halle saale", "halle an der saale"],
  Karlsruhe: ["칼스루에", "karlsruh"],
  Kassel: ["cassel", "카쎌"],
  Konstanz: ["constance", "콘스탄쯔"],
  Lübeck: ["luebeck", "뤼벡"],
  Magdeburg: ["마그데부르그"],
  Mainz: ["마인쯔"],
  Mannheim: ["manheim"],
  Marburg: ["marburg lahn", "마르부르그"],
  Münster: ["muenster", "munster"],
  Oldenburg: ["올덴부르그"],
  Osnabrück: ["osnabrueck", "오스나브뤽"],
  Regensburg: ["레겐스부르그", "ratisbon"],
  Rostock: ["로스톡"],
  Saarbrücken: ["saarbruecken", "자를브뤼켄"],
  Trossingen: ["트로싱겐"],
  Tübingen: ["tuebingen", "튀빙엔"],
  Würzburg: ["wuerzburg", "뷔르츠부르그"],
};

/** Lower case, no German umlauts and no accents, so "München" reads as "munchen". */
export function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .replace(/ß/g, "ss")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .normalize("NFC");
}

/**
 * A word that matches only as a whole: a Latin alias must not sit inside a
 * longer word ("프랑" in "프랑스" is France, not Frankfurt) and a Hangul alias
 * must not run into a neighbouring syllable. Han text has no spaces, so a
 * Chinese name is matched as it stands.
 */
function aliasPattern(alias: string): RegExp {
  const body = alias.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/[\s-]+/g, "[\\s-]*");
  if (/[\u4e00-\u9fff]/.test(alias)) return new RegExp(body, "u");
  const hangul = /[\u3131-\u318e\uac00-\ud7a3]/.test(alias);
  const left = hangul ? "(?<![\u3131-\u318e\uac00-\ud7a3])" : "(?<![a-z0-9])";
  const right = hangul ? "(?![\u3131-\u318e\uac00-\ud7a3])" : "(?![a-z0-9])";
  return new RegExp(left + body + right, "u");
}

function unique(values: string[]): string[] {
  return [...new Set(values)];
}

/**
 * Places outside the covered cities: German states, the towns around Berlin
 * and other towns people move to that `cities.ts` does not carry. A sentence
 * that names one of them searches `Other` with that place as the district,
 * which `filters.ts` then matches against the district, title and description
 * of a room. The German spelling is the stored one; the aliases are how people
 * type it in Korean, English or Chinese. A town that is added to the city
 * catalogue belongs there and must be taken out of this list, or a search for
 * it would keep asking for `Other`.
 */
const OTHER_PLACES: Array<{ name: string; aliases: string[] }> = [
  { name: "Brandenburg", aliases: ["브란덴부르크", "brandenburg an der havel", "勃兰登堡"] },
  { name: "Großziethen", aliases: ["그로스치텐", "grossziethen", "grossziethen bei berlin"] },
  { name: "Kleinmachnow", aliases: ["클라인마흐노", "kleinmachnow"] },
  { name: "Teltow", aliases: ["텔토프"] },
  { name: "Falkensee", aliases: ["팔켄제"] },
  { name: "Oranienburg", aliases: ["오라니엔부르크"] },
  { name: "Bernau", aliases: ["베르나우", "bernau bei berlin"] },
  { name: "Eberswalde", aliases: ["에베르스발데"] },
  { name: "Fürstenwalde", aliases: ["퓌르스텐발데"] },
  { name: "Strausberg", aliases: ["슈트라우스베르크"] },
  { name: "Königs Wusterhausen", aliases: ["쾨니히스부스터하우젠", "koenigs wusterhausen"] },
  { name: "Hennigsdorf", aliases: ["헤닉스도르프"] },
  { name: "Cottbus", aliases: ["콧트부스", "코트부스"] },
  { name: "Bayern", aliases: ["바이에른", "바이에른주", "bavaria", "巴伐利亚"] },
  { name: "Baden-Württemberg", aliases: ["바덴뷔르템베르크", "baden-wuerttemberg"] },
  { name: "Hessen", aliases: ["헤센", "hesse", "黑森"] },
  { name: "Niedersachsen", aliases: ["니더작센", "lower saxony", "下萨克森"] },
  {
    name: "Nordrhein-Westfalen",
    aliases: ["노르트라인베스트팔렌", "nrw", "north rhine-westphalia"],
  },
  { name: "Rheinland-Pfalz", aliases: ["라인란트팔츠", "rhineland-palatinate"] },
  { name: "Saarland", aliases: ["자를란트"] },
  { name: "Sachsen", aliases: ["작센", "saxony", "萨克森"] },
  { name: "Sachsen-Anhalt", aliases: ["작센안할트", "saxony-anhalt"] },
  { name: "Schleswig-Holstein", aliases: ["슐레스비히홀슈타인"] },
  { name: "Thüringen", aliases: ["튀링겐", "thuringia"] },
  { name: "Mecklenburg-Vorpommern", aliases: ["메클렌부르크포어폼메른"] },
  { name: "Zwickau", aliases: ["츠비카우"] },
  { name: "Gera", aliases: ["게라"] },
];

type CityMatcher = { alias: string; city: string; pattern: RegExp };

/**
 * City names that are ordinary German words too: "Essen" is a meal, so
 * "Essen inklusive" or "mit Essen" is not the city. When one of these follows a
 * bare match, that match is skipped; "Essen, 600 €", "Essen 2 Zimmer" and
 * "에센" still find the city.
 */
const WORD_USE_AFTER: Record<string, RegExp> = {
  essen: /^\s*(?:inkl|inbegr|vor\s*ort|zum\s+essen|mit\s+essen|pro\s+(?:tag|person|mahlzeit))/u,
};

/**
 * The matcher's first mention that is the place rather than the ordinary word,
 * with the position the sentence order is judged by. A matcher without a `
 * WORD_USE_AFTER` entry has its plain first match.
 */
function placeMatch(matcher: CityMatcher, text: string): { index: number; length: number } | null {
  const guard = WORD_USE_AFTER[matcher.alias];
  if (!guard) {
    const match = matcher.pattern.exec(text);
    return match ? { index: match.index, length: match[0].length } : null;
  }
  const global = new RegExp(matcher.pattern.source, "gu");
  for (const match of text.matchAll(global)) {
    const index = match.index ?? 0;
    const after = text.slice(index + match[0].length, index + match[0].length + 24);
    if (guard.test(after)) continue;
    return { index, length: match[0].length };
  }
  return null;
}

const CITY_MATCHERS: CityMatcher[] = CITIES.flatMap((city) =>
  unique(
    [
      city.name,
      city.label.ko,
      city.label.en ?? city.name,
      city.label.zh,
      // The search sentence is typed in whichever language, so every name a
      // language gives a city is a way to find it.
      ...Object.values(city.label).filter((name): name is string => typeof name === "string"),
      ...(EXTRA_CITY_ALIASES[city.name] ?? []),
    ].map(normalizeText),
  )
    .filter((alias) => alias !== "")
    .map((alias) => ({ alias, city: city.name, pattern: aliasPattern(alias) })),
);

type OtherPlaceMatcher = { alias: string; place: string; pattern: RegExp };

const OTHER_PLACE_MATCHERS: OtherPlaceMatcher[] = OTHER_PLACES.flatMap((place) =>
  unique([place.name, ...place.aliases].map(normalizeText))
    .filter((alias) => alias !== "")
    .map((alias) => ({ alias, place: place.name, pattern: aliasPattern(alias) })),
);

/**
 * Berlin's neighbourhoods as people write them: the German name itself, the
 * Korean spellings that actually show up (both 노이쾰른 and 노이콜른, the
 * 크로이쯔벨크 and 크로이쯔 typos), the Chinese names and the short Berlin forms.
 * `DISTRICTS` stays the single list; these only say how each entry is spelled.
 */
const EXTRA_DISTRICT_ALIASES: Record<string, string[]> = {
  Mitte: ["미테", "미테구", "미떼", "berlin mitte"],
  Kreuzberg: [
    "크로이츠베르크",
    "크로이츠베르그",
    "크로이츠벨크",
    "크로이쯔베르크",
    "크로이쯔베르그",
    "크로이쯔벨크",
    "크로이츠",
    "크로이쯔",
    "kreutzberg",
    "xberg",
    "x-berg",
    "克罗伊茨贝格",
  ],
  Neukölln: [
    "노이쾰른",
    "노이쾰른구",
    "노이콜른",
    "노이콜른구",
    "노이괼른",
    "neukoelln",
    "neukoln",
    "新克尔恩",
  ],
  Charlottenburg: [
    "샤를로텐부르크",
    "샤를로텐부르그",
    "샤를로텐버그",
    "샤를로텐",
    "샤를",
    "夏洛滕堡",
    "夏洛滕堡区",
  ],
  "Prenzlauer Berg": [
    "프렌츨라우어 베르크",
    "프렌츨라우어베르크",
    "프렌츨라우어 베르그",
    "프렌츠라우어 베르크",
    "프렌츠라우어베르크",
    "프렌츨라우어",
    "프렌츠라우어",
    "普伦茨劳尔贝格",
    "普伦茨劳贝格",
  ],
  Friedrichshain: ["프리드리히스하인", "프리드리히샤인", "腓特烈斯海恩", "弗里德里希斯海因"],
  Wedding: ["베딩", "베딩구", "웨딩", "威丁", "韦丁"],
  Moabit: ["모아비트", "모아빗", "莫阿比特"],
  Schöneberg: [
    "쇠네베르크",
    "쇠네베르그",
    "쇼네베르크",
    "쇠네버그",
    "schoeneberg",
    "舍讷贝格",
    "舍内贝格",
  ],
  Wilmersdorf: ["빌머스도르프", "빌머스돌프", "빌메르스도르프", "维尔默斯多夫", "威默尔斯多夫"],
  Tempelhof: ["템펠호프", "템펠호프구", "템플호프", "滕珀尔霍夫", "藤珀尔霍夫"],
  Steglitz: ["슈테글리츠", "스테글리츠", "슈테글리쯔", "施泰格利茨", "施特格利茨"],
  Zehlendorf: ["첼렌도르프", "쩰렌도르프", "체렌도르프", "采伦多夫", "策伦多夫"],
  Lichtenberg: ["리히텐베르크", "리히텐베르그", "리히텐버그", "利希滕贝格"],
  Pankow: ["팡코", "판코", "팡코우", "潘科"],
  Treptow: ["트렙토", "트렙토브", "트레프토", "特雷普托"],
  Köpenick: ["쾨페닉", "쾨페니크", "코페닉", "코페니크", "koepenick", "克珀尼克", "克佩尼克"],
  Spandau: ["슈판다우", "스판다우", "슈판다우구", "施潘道"],
  Reinickendorf: ["라이니켄도르프", "라이니켄도르프구", "라이니켄돌프", "赖尼肯多夫"],
  Marzahn: ["마르찬", "마르찬구", "마르짠", "马尔灿", "马灿"],
};

type DistrictMatcher = { alias: string; district: string; pattern: RegExp };

const DISTRICT_MATCHERS: DistrictMatcher[] = DISTRICTS.flatMap((district) =>
  unique([district.name, ...(EXTRA_DISTRICT_ALIASES[district.name] ?? [])].map(normalizeText))
    .filter((alias) => alias !== "")
    .map((alias) => ({ alias, district: district.name, pattern: aliasPattern(alias) })),
);

/**
 * "Mitte" is also German for the middle of something — "ab Mitte Februar" is
 * a date, not the neighbourhood — so a `Mitte` match followed by a month (or
 * "des Monats") is left alone.
 */
const MID_MONTH_AFTER =
  /^\s*(?:des\b|monats\b|(?:januar|februar|marz|maerz|april|mai|juni|juli|august|september|oktober|november|dezember|jan|feb|mar|apr|jun|jul|aug|sept|sep|okt|nov|dez)\b)/iu;

/** The Berlin neighbourhood named earliest in the sentence, or "" when none. */
export function findDistrictIn(text: string): string {
  let best: { district: string; index: number; length: number } | null = null;
  for (const matcher of DISTRICT_MATCHERS) {
    const match = matcher.pattern.exec(text);
    if (!match) continue;
    const index = match.index;
    if (matcher.district === "Mitte") {
      const after = text.slice(index + match[0].length, index + match[0].length + 12);
      if (MID_MONTH_AFTER.test(after)) continue;
    }
    if (
      !best ||
      index < best.index ||
      (index === best.index && matcher.alias.length > best.length)
    ) {
      best = { district: matcher.district, index, length: matcher.alias.length };
    }
  }
  return best?.district ?? "";
}

/**
 * The place named earliest in the sentence: a covered city (`district` empty) or
 * `Other` with the town, state or suburb that was named.
 */
export function findPlaceIn(text: string): { city: string; district: string } {
  const candidates: Array<{ city: string; district: string; alias: string; index: number }> = [];
  for (const matcher of CITY_MATCHERS) {
    const match = placeMatch(matcher, text);
    if (match) {
      candidates.push({
        city: matcher.city,
        district: "",
        alias: matcher.alias,
        index: match.index,
      });
    }
  }
  for (const matcher of OTHER_PLACE_MATCHERS) {
    const match = matcher.pattern.exec(text);
    if (match) {
      candidates.push({
        city: OTHER_CITY,
        district: matcher.place,
        alias: matcher.alias,
        index: match.index,
      });
    }
  }
  candidates.sort((a, b) => a.index - b.index || b.alias.length - a.alias.length);
  const first = candidates[0];
  return first ? { city: first.city, district: first.district } : { city: "", district: "" };
}

/** The city named earliest in the sentence, or "" when none is named. */
export function findCityIn(text: string): string {
  return findPlaceIn(text).city;
}

// ---------------------------------------------------------------- dates ----

const MONTH_NAMES: Array<[number, string]> = [
  [1, "january"],
  [1, "januar"],
  [1, "jan"],
  [2, "february"],
  [2, "februar"],
  [2, "feb"],
  [3, "march"],
  [3, "marz"],
  [3, "maerz"],
  [3, "mar"],
  [4, "april"],
  [4, "apr"],
  [5, "may"],
  [5, "mai"],
  [6, "june"],
  [6, "juni"],
  [6, "jun"],
  [7, "july"],
  [7, "juli"],
  [7, "jul"],
  [8, "august"],
  [8, "aug"],
  [9, "september"],
  [9, "sept"],
  [9, "sep"],
  [10, "october"],
  [10, "oktober"],
  [10, "oct"],
  [10, "okt"],
  [11, "november"],
  [11, "nov"],
  [12, "december"],
  [12, "dezember"],
  [12, "dec"],
  [12, "dez"],
];

const MONTH_MATCHERS = MONTH_NAMES.map(([month, word]) => ({
  month,
  pattern: new RegExp(aliasPattern(word).source, "gu"),
}));

function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

/** A valid `YYYY-MM-DD`, or "" when the numbers are not a real date. */
function isoDate(year: number, month: number, day: number): string {
  if (!Number.isInteger(year) || month < 1 || month > 12) return "";
  if (!Number.isInteger(day) || day < 1 || day > daysInMonth(year, month)) return "";
  return `${year}-${pad(month)}-${pad(day)}`;
}

/**
 * The next occurrence of a month: in December 2026 "2월" is February 2027 and
 * "12월" is the month already running. Judged in UTC, as the server sees it.
 */
function yearForMonth(month: number, now: Date): number {
  const year = now.getUTCFullYear();
  const thisMonth = now.getUTCMonth() + 1;
  return month >= thisMonth ? year : year + 1;
}

type MonthMention = { index: number; month: number; day: number | null };

/** "2월", "2월 15일", "2月", "Feb", "Februar" — in the order they appear. */
function monthMentions(text: string): MonthMention[] {
  const found: MonthMention[] = [];
  const numeric =
    /(?:(\d{1,2})\s*월(?:\s*(\d{1,2})\s*일)?|(\d{1,2})\s*月(?:\s*(\d{1,2})\s*[日号])?)/gu;
  for (const match of text.matchAll(numeric)) {
    const month = Number(match[1] ?? match[3]);
    const day = match[2] ?? match[4];
    if (!Number.isInteger(month) || month < 1 || month > 12) continue;
    found.push({ index: match.index ?? 0, month, day: day ? Number(day) : null });
  }
  for (const matcher of MONTH_MATCHERS) {
    for (const match of text.matchAll(matcher.pattern)) {
      found.push({ index: match.index ?? 0, month: matcher.month, day: null });
    }
  }
  found.sort((a, b) => a.index - b.index);
  return found;
}

type DateMention = { index: number; end: number; date: string };

function isoMentions(text: string): DateMention[] {
  const found: DateMention[] = [];
  for (const match of text.matchAll(/(?<!\d)(\d{4})-(\d{1,2})-(\d{1,2})(?!\d)/gu)) {
    const date = isoDate(Number(match[1]), Number(match[2]), Number(match[3]));
    if (date)
      found.push({ index: match.index ?? 0, end: (match.index ?? 0) + match[0].length, date });
  }
  return found;
}

/** "2/1" or "2/1/2027": month first, as people write on the site's own hints. */
function slashMentions(text: string, now: Date): DateMention[] {
  const found: DateMention[] = [];
  for (const match of text.matchAll(/(?<![\d/])(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?(?![\d/])/gu)) {
    const month = Number(match[1]);
    const day = Number(match[2]);
    const rawYear = match[3];
    const year =
      rawYear === undefined
        ? yearForMonth(month, now)
        : Number(rawYear.length === 2 ? `20${rawYear}` : rawYear);
    const date = isoDate(year, month, day);
    if (date)
      found.push({ index: match.index ?? 0, end: (match.index ?? 0) + match[0].length, date });
  }
  return found;
}

/** "1.2." or "01.02.2027": day first, as Germany writes it. */
function dottedMentions(text: string, now: Date): DateMention[] {
  const found: DateMention[] = [];
  for (const match of text.matchAll(/(?<![\d.])(\d{1,2})\.(\d{1,2})\.(\d{2,4})?(?![\d.])/gu)) {
    const day = Number(match[1]);
    const month = Number(match[2]);
    const rawYear = match[3];
    const year =
      rawYear === undefined
        ? yearForMonth(month, now)
        : Number(rawYear.length === 2 ? `20${rawYear}` : rawYear);
    const date = isoDate(year, month, day);
    if (date)
      found.push({ index: match.index ?? 0, end: (match.index ?? 0) + match[0].length, date });
  }
  return found;
}

function spanDates(text: string, now: Date): { startDate: string; endDate: string } {
  for (const found of [isoMentions(text), slashMentions(text, now), dottedMentions(text, now)]) {
    if (found.length === 0) continue;
    const first = found[0]!;
    const last = found[found.length - 1]!;
    if (found.length === 1) {
      // One date with "까지 / bis / until / 到" after it is the end of the stay.
      const after = text.slice(first.end, first.end + 8);
      if (/^\s*(까지|bis|until|to|到)/u.test(after)) return { startDate: "", endDate: first.date };
      return { startDate: first.date, endDate: "" };
    }
    return { startDate: first.date, endDate: last.date };
  }

  const mentions = monthMentions(text);
  if (mentions.length === 0) return { startDate: "", endDate: "" };
  const first = mentions[0]!;
  const last = mentions[mentions.length - 1]!;
  const startYear = yearForMonth(first.month, now);
  const startDate = isoDate(startYear, first.month, first.day ?? 1);
  if (mentions.length === 1) {
    return {
      startDate,
      endDate: isoDate(startYear, first.month, daysInMonth(startYear, first.month)),
    };
  }
  // "12월부터 2월까지" crosses into the next year.
  const endYear = last.month < first.month ? startYear + 1 : startYear;
  const endDate = isoDate(endYear, last.month, last.day ?? daysInMonth(endYear, last.month));
  return { startDate, endDate };
}

// ----------------------------------------------------------------- rent ----

const WEEK_UNIT =
  /(\/\s*주|주세|주당|\/\s*(?:week|woche|wk)|per\s*week|pro\s*woche|weekly|\bweek\b|\bwoche\b)/iu;
const DAY_UNIT =
  /(\/\s*일|일세|일당|\/\s*박|per\s*(?:day|night)|pro\s*(?:tag|nacht)|nightly|daily|\/\s*(?:day|night|nacht|tag)|\bnacht\b|\bnight\b)/iu;
const KALT =
  /(kalt|칼트|깔트|냉월세|cold\s*rent|ohne\s*nebenkosten|without\s*utilit|不含水电|不含水电费|冷租)/iu;

const MAX_WORDS =
  /(이하|미만|이내|아래|안쪽|최대|\bunder\b|\bbelow\b|less\s*than|\bbis\b|\bunter\b|\bmax\b|\bmaximal\b|hochstens|以下|以内|最多)/iu;
const MIN_WORDS =
  /(이상|부터|최소|\bover\b|\babove\b|\bfrom\b|\bab\b|mindestens|mehr\s*als|\bmin\b|以上|起)/iu;

const MONEY =
  /(?:€|eur\b|euros?\b|유로|欧|歐)\s*(\d[\d.,]{0,6})|(\d[\d.,]{0,6})\s*(?:€|eur\b|euros?\b|유로|欧|歐)/giu;
const RENT_RANGE = /(\d{2,5})\s*(?:~|-|–|bis|to|부터)\s*(\d{2,5})\s*(?:€|eur|euros?|유로|欧|歐)/giu;
const BARE_MAX =
  /(\d[\d.,]{1,6})\s*(?:이하|미만|이내|\bunder\b|\bbelow\b|less\s*than|\bbis\b|\bunter\b|\bmax\b|hochstens|以下|以内|最多)/giu;
const BARE_MIN =
  /(\d[\d.,]{1,6})\s*(?:이상|부터|\bover\b|\babove\b|\bfrom\b|\bab\b|mindestens|mehr\s*als|以上|起)/giu;
const LABELED_RENT = /(?:월세|예산|budget|miete|rent)\s*:?\s*(?:€\s*)?(\d[\d.,]{0,6})/giu;
const DEPOSIT_WORDS = /(증금|보증|kaution|deposit|押金|保证金)/iu;

/** "1.200" and "1,200" are 1200; "800" is 800. */
export function toEuro(raw: string): number | null {
  const cleaned = raw
    .replace(/(?<=\d)[.,](?=\d{3}(?!\d))/g, "")
    .replace(/,/g, ".")
    .trim();
  const value = Number(cleaned);
  if (!Number.isFinite(value) || value <= 0) return null;
  return Math.round(value);
}

function plausibleRent(amount: number | null): number | null {
  if (amount === null || amount < 20 || amount > 20000) return null;
  return amount;
}

function detectUnit(text: string): PriceUnit {
  if (WEEK_UNIT.test(text)) return "week";
  if (DAY_UNIT.test(text)) return "day";
  return "month";
}

type Rent = {
  minRent: number | null;
  maxRent: number | null;
  priceUnit: PriceUnit;
  rentType: "warm" | "kalt" | "unknown";
};

function parseRent(text: string): Rent {
  const priceUnit = detectUnit(text);
  let min: number | null = null;
  let max: number | null = null;

  for (const match of text.matchAll(RENT_RANGE)) {
    const low = plausibleRent(toEuro(match[1] ?? ""));
    const high = plausibleRent(toEuro(match[2] ?? ""));
    if (low !== null && high !== null && low < high) {
      min = low;
      max = high;
    }
  }

  if (min === null && max === null) {
    for (const match of text.matchAll(MONEY)) {
      const start = match.index ?? 0;
      const end = start + match[0].length;
      if (DEPOSIT_WORDS.test(text.slice(Math.max(0, start - 20), start))) continue;
      const amount = plausibleRent(toEuro(match[1] ?? match[2] ?? ""));
      if (amount === null) continue;
      const before = text.slice(Math.max(0, start - 14), start);
      const after = text.slice(end, end + 10);
      if (MAX_WORDS.test(before) || MAX_WORDS.test(after)) {
        if (max === null) max = amount;
        continue;
      }
      if (MIN_WORDS.test(before) || MIN_WORDS.test(after)) {
        if (min === null) min = amount;
        continue;
      }
      if (max === null) max = amount;
    }
  }

  if (min === null && max === null) {
    for (const match of text.matchAll(BARE_MAX)) {
      const amount = plausibleRent(toEuro(match[1] ?? ""));
      if (amount !== null && max === null) max = amount;
    }
    for (const match of text.matchAll(BARE_MIN)) {
      const amount = plausibleRent(toEuro(match[1] ?? ""));
      if (amount !== null && min === null) min = amount;
    }
    for (const match of text.matchAll(LABELED_RENT)) {
      const amount = plausibleRent(toEuro(match[1] ?? ""));
      if (amount !== null && max === null) max = amount;
    }
  }

  if (min !== null && max !== null && min >= max) min = null;
  const rentType = min === null && max === null ? "unknown" : KALT.test(text) ? "kalt" : "warm";
  return { minRent: min, maxRent: max, priceUnit, rentType };
}

// ------------------------------------------------------------- the rest ----

const NO_ANMELDUNG =
  /(안멜둥\s*(?:안|불가|불가능|없|안됨|안\s*돼|못|no)|안멜\s*(?:안|불가)|노\s*안멜둥|no\s*anmeldung|anmeldung\s*(?:nicht|nein|no)|ohne\s*anmeldung|keine\s*anmeldung|不能登记|不可登记|无法登记|不能落户|无登记)/iu;
const ANY_ANMELDUNG = /(안멜둥|안멜|anmeldung|anmeld|거주지\s*등록|주소\s*등록|登记|落户)/iu;
const NEGOTIABLE_ANMELDUNG =
  /(안멜둥\s*(?:상관|무관|아무|오케이|ok)|anmeldung\s*(?:egal|optional)|상관\s*없|무관)/iu;

const STUDIO =
  /(원룸|스튜디오|studio|single\s*apartment|einzelapartment|1\s*[-–]?\s*zimmer|ein\s*[-–]?\s*zimmer|单间|單間|一居|开间)/iu;
const WG = /(\bwg\b|쉐어|셰어|쉐어하우스|룸메|룸메이트|shared|wohngemeinschaft|合租|室友)/iu;
const FLAT =
  /(아파트|집\s*전체|전체\s*집|apartment|wohnung|whole\s*flat|entire\s*flat|ganze\s*wohnung|\bflat\b|整套|公寓)/iu;
const FURNISHED =
  /(가구|풀\s*옵션|풀옵션|옵션\s*포함|furnished|mobliert|moebliert|with\s*furniture|家具|带家具|包家具)/iu;

/**
 * Anmeldung, room type and furniture are read from the same words whether the
 * text is a search sentence or a pasted post, so the rules live here once and
 * `listing-parse.ts` reuses them. Both take the text as written; they normalise
 * it themselves.
 */
export function parseAnmeldung(text: string): ParsedSearch["anmeldung"] {
  if (NEGOTIABLE_ANMELDUNG.test(text)) return "negotiable";
  if (NO_ANMELDUNG.test(text)) return "no";
  if (ANY_ANMELDUNG.test(text)) return "yes";
  return "unknown";
}

export function parseRoomType(text: string): ParsedSearch["roomType"] {
  if (STUDIO.test(text)) return "studio";
  const rooms = /(\d)\s*[-\s]?\s*(?:zimmer|rooms?|인실)/iu.exec(text);
  if (rooms && Number(rooms[1]) >= 2) return "flat";
  if (WG.test(text)) return "wg";
  if (FLAT.test(text)) return "flat";
  return "unknown";
}

/** "unmöbliert" says the opposite, so it is checked before the furniture words. */
export function parseFurnished(text: string): boolean | null {
  const plain = normalizeText(text);
  if (
    /(unmobliert|unfurnished|without\s*furniture|ohne\s*mobiliar|가구\s*없|无家具|沒有家具)/u.test(
      plain,
    )
  ) {
    return false;
  }
  return FURNISHED.test(plain) ? true : null;
}

/**
 * Reads one sentence into the same parsed shape the model returns, so both go
 * through `searchToFilters` and land on the same filters.
 */
export function parseSearchSentenceLocally(text: string, now: Date = new Date()): ParsedSearch {
  const plain = normalizeText(text);
  const rent = parseRent(plain);
  const dates = spanDates(plain, now);
  // A neighbourhood name is a Berlin condition on its own: "크로이쯔벨크" never
  // says Berlin, and the filters only keep a district next to city Berlin. A
  // sentence that names another city keeps that city and drops the district,
  // while a town outside the list keeps its own name as the district.
  const place = findPlaceIn(plain);
  const district = findDistrictIn(plain);
  const berlinDistrict =
    district !== "" && (place.city === "" || place.city === "Berlin") ? district : "";
  return {
    city: place.city || (berlinDistrict ? "Berlin" : ""),
    district: berlinDistrict || place.district,
    startDate: dates.startDate,
    endDate: dates.endDate,
    minRent: rent.minRent,
    maxRent: rent.maxRent,
    rentType: rent.rentType,
    anmeldung: parseAnmeldung(plain),
    roomType: parseRoomType(plain),
    furnished: FURNISHED.test(plain) ? true : null,
    priceUnit: rent.priceUnit,
  };
}

/** The local sentence search as filters, ready for the search URL. */
export function localSearchFilters(text: string, now: Date = new Date()): Filters {
  return searchToFilters(parseSearchSentenceLocally(text, now));
}

/**
 * What the sentence search finally answers: the model's filters when it read
 * the sentence, otherwise the local reader, and only when neither found a
 * condition does the visitor see a message. A missing AI key never blames the
 * visitor's phrasing — it says the AI search is unavailable and points at the
 * filter panel.
 */
export function resolveSentenceSearch(
  text: string,
  ai: AiSearchOutcome,
  now: Date = new Date(),
): SentenceSearchResult {
  if (ai.ok) {
    const filters = searchToFilters(ai.parsed);
    if (filterCount(filters) > 0) return { ok: true, filters };
  }
  const local = localSearchFilters(text, now);
  if (filterCount(local) > 0) return { ok: true, filters: local };
  if (ai.ok) return { ok: false, reason: "none" };
  if (ai.code === "quota") return { ok: false, reason: "quota" };
  if (
    ai.code === "configuration_error" ||
    ai.code === "authentication_error" ||
    ai.code === "permission_denied"
  ) {
    return { ok: false, reason: "unavailable" };
  }
  return { ok: false, reason: "failed" };
}
