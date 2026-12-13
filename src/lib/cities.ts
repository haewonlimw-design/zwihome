/**
 * The Seoul areas Zwihome covers. A listing stores the area name itself
 * ("Mapo · Hongdae/Sinchon", "Gangnam", …, "Other") the same way it stores the
 * neighbourhood, so a saved search and a listing compare as plain strings and
 * an area added later needs no migration.
 *
 * The list replaces the German city catalogue: instead of 57 cities across
 * Germany, Zwihome covers Seoul by district and university quarter, because
 * that is how a room in Seoul is actually looked for — "홍대/신촌", "안암",
 * "성수" rather than a postal city.
 *
 * `Other` is the catch-all for a place that is not in the list: it has no point
 * of its own, so the map falls back to the whole-Seoul view and the poster
 * writes the neighbourhood into the district field.
 */
import type { Lang } from "./i18n";

export type CityEntry = {
  name: string;
  lat: number;
  lng: number;
  zoom: number;
  /** Listed in the dropdown's first group: the areas people look for first. */
  popular: boolean;
  /**
   * The area's name in each language. The stored name is the English form and
   * needs no entry, and so does any language that calls the area what English
   * does (most of them, for a Seoul district).
   */
  label: Partial<Record<Exclude<Lang, "de">, string>> & { ko: string; zh: string; de?: string };
};

/** One row of the catalogue: the stored name, its map centre and its names. */
type CitySpec = {
  name: string;
  /** District / university-quarter centre coordinates, rounded to four decimals. */
  lat: number;
  lng: number;
  zoom: number;
  ko: string;
  zh: string;
  /** Only where English names the area differently from the stored name. */
  en?: string;
};

/**
 * The names the other languages give an area, where a language says it
 * differently from English. An area without an entry is called by its English
 * name in that language, which is what a map pin and a street sign say anyway.
 */
type OtherNames = {
  uz?: string;
  ne?: string;
  mn?: string;
  ja?: string;
  es?: string;
  fr?: string;
  it?: string;
  pt?: string;
  tr?: string;
  vi?: string;
  hi?: string;
};

const OTHER_NAMES: Record<string, OtherNames> = {
  "Mapo · Hongdae/Sinchon": {
    ne: "मापो · होङ्दे/सिन्चोन",
    mn: "Мапо · Хондэ/Синчон",
    ja: "麻浦・弘大/新村",
    es: "Mapo · Hongdae/Sinchon",
    fr: "Mapo · Hongdae/Sinchon",
    it: "Mapo · Hongdae/Sinchon",
    pt: "Mapo · Hongdae/Sinchon",
    tr: "Mapo · Hongdae/Sinchon",
    vi: "Mapo · Hongdae/Sinchon",
    hi: "मापो · होंगदे/सिंचोन",
  },
  "Seodaemun · Yonsei/Ewha": {
    ne: "सोदेमुन · योन्से/इह्वा",
    mn: "Содэмун · Ёнсэ/Ихва",
    ja: "西大門・延世/梨花",
    hi: "सोदेमुन · योनसे/ईव्हा",
  },
  "Seongbuk · Anam/KU": {
    ne: "सोङबुक · अनाम/कोरिया विश्वविद्यालय",
    mn: "Сонбүг · Анам/Кү",
    ja: "城北・安岩/高麗大",
    hi: "सोंगबुक · अनाम/कोरिया यूनिवर्सिटी",
  },
  "Jongno · Hyehwa": {
    ne: "जोङ्नो · ह्येह्वा",
    mn: "Жонно · Хевха",
    ja: "鐘路・恵化",
    hi: "जोंगनो · ह्येह्वा",
  },
  Gangnam: {
    ne: "गाङ्नाम",
    mn: "Каннам",
    ja: "江南",
    hi: "गंगनम",
  },
  Seocho: {
    ne: "सोचो",
    mn: "Сочхо",
    ja: "瑞草",
    hi: "सोचो",
  },
  "Seongdong · Seongsu": {
    ne: "सोङ्दोङ · सोङ्सु",
    mn: "Сонгдун · Сонсу",
    ja: "城東・聖水",
    hi: "सोंगदोंग · सोंगसु",
  },
  "Yongsan · Itaewon": {
    ne: "योङ्सान · इतेवोन",
    mn: "Ёнсан · Итэвон",
    ja: "龍山・梨泰院",
    hi: "योंगसान · इतेवोन",
  },
  "Gwanak · SNU": {
    ne: "ग्वानक · सोल राष्ट्रिय विश्वविद्यालय",
    mn: "Кванак · Сөүлийн их сургууль",
    ja: "冠岳・ソウル大",
    hi: "ग्वानक · एसएनयू",
  },
  "Dongjak · Chung-Ang/Soongsil": {
    ne: "दोङ्जाक · चुङ-आङ/सुङ्सिल",
    mn: "Тонжак · Чүн-Ан/Сүншил",
    ja: "銅雀・中央/崇実",
    hi: "दोंगजाक · चुंग-आंग/सूंगसिल",
  },
  "Songpa · Jamsil": {
    ne: "सोङ्पा · जाम्सिल",
    mn: "Сонгпа · Жамшил",
    ja: "松坡・蚕室",
    hi: "सोंगपा · जामसिल",
  },
  "Yeongdeungpo · Yeouido": {
    ne: "योङ्दुङ्पो · योइदो",
    mn: "Ёндынпо · Ёыйдо",
    ja: "永登浦・汝矣島",
    hi: "योंगदुंगपो · योइडो",
  },
  "Gwangjin · Konkuk": {
    ne: "ग्वाङ्जिन · कोन्कुक",
    mn: "Кванжин · Конкук",
    ja: "広津・建大",
    hi: "ग्वांगजिन · कोंकुक",
  },
  "Jung-gu": {
    ne: "जुङ-गु",
    mn: "Чун-гу",
    ja: "中区",
    hi: "जंग-गु",
  },
  Dongdaemun: {
    ne: "दोङ्देमुन",
    mn: "Тонгдэмун",
    ja: "東大門",
    hi: "दोंगदेमुन",
  },
  Nowon: {
    ne: "नोवोन",
    mn: "Новон",
    ja: "芦原",
    hi: "नोवोन",
  },
  "Gangseo · Hwagok": {
    ne: "गाङ्सो · ह्वागोक",
    mn: "Кансо · Хвагок",
    ja: "江西・禾谷",
    hi: "गांगसेओ · ह्वागोक",
  },
  "Guro · Digital": {
    ne: "गुरो · डिजिटल",
    mn: "Куро · Дижитал",
    ja: "九老・デジタル",
    hi: "गुरो · डिजिटल",
  },
  "Eunpyeong · Yeonsinnae": {
    ne: "उन्प्योङ · योन्सिन्ने",
    mn: "Ынпён · Ёнсиннэ",
    ja: "恩平・延新内",
    hi: "उनप्योंग · योनसिनने",
  },
};

/** The areas with a university or the biggest share of short sublets. */
const POPULAR_CITY_SPECS: CitySpec[] = [
  {
    name: "Mapo · Hongdae/Sinchon",
    lat: 37.556,
    lng: 126.93,
    zoom: 14,
    ko: "마포 · 홍대/신촌",
    zh: "麻浦 · 弘大/新村",
  },
  {
    name: "Seodaemun · Yonsei/Ewha",
    lat: 37.56,
    lng: 126.941,
    zoom: 14,
    ko: "서대문 · 연세/이화",
    zh: "西大门 · 延世/梨花",
  },
  {
    name: "Seongbuk · Anam/KU",
    lat: 37.588,
    lng: 127.031,
    zoom: 14,
    ko: "성북 · 안암/고려대",
    zh: "城北 · 安岩/高丽大",
  },
  {
    name: "Jongno · Hyehwa",
    lat: 37.582,
    lng: 127.002,
    zoom: 14,
    ko: "종로 · 혜화",
    zh: "钟路 · 惠化",
  },
  {
    name: "Gwanak · SNU",
    lat: 37.46,
    lng: 126.952,
    zoom: 14,
    ko: "관악 · 서울대",
    zh: "冠岳 · 首尔大",
  },
  {
    // 상도·흑석·노량진: 중앙대와 숭실대가 있는 대학가. 이 권역이 없으면 그 방들은
    // 기타 지역으로만 올라가고 권역 페이지도 생기지 않는다.
    name: "Dongjak · Chung-Ang/Soongsil",
    lat: 37.509,
    lng: 126.949,
    zoom: 14,
    ko: "동작 · 중앙/숭실",
    zh: "铜雀 · 中央/崇实",
  },
  {
    name: "Seongdong · Seongsu",
    lat: 37.5445,
    lng: 127.0557,
    zoom: 14,
    ko: "성동 · 성수",
    zh: "城东 · 圣水",
  },
];

const MORE_CITY_SPECS: CitySpec[] = [
  { name: "Gangnam", lat: 37.4979, lng: 127.0276, zoom: 14, ko: "강남", zh: "江南" },
  { name: "Seocho", lat: 37.4837, lng: 127.0324, zoom: 14, ko: "서초", zh: "瑞草" },
  {
    name: "Yongsan · Itaewon",
    lat: 37.5345,
    lng: 126.9946,
    zoom: 14,
    ko: "용산 · 이태원",
    zh: "龙山 · 梨泰院",
  },
  {
    name: "Songpa · Jamsil",
    lat: 37.5133,
    lng: 127.1,
    zoom: 14,
    ko: "송파 · 잠실",
    zh: "松坡 · 蚕室",
  },
  {
    name: "Yeongdeungpo · Yeouido",
    lat: 37.5219,
    lng: 126.9245,
    zoom: 14,
    ko: "영등포 · 여의도",
    zh: "永登浦 · 汝矣岛",
  },
  {
    name: "Gwangjin · Konkuk",
    lat: 37.5403,
    lng: 127.0793,
    zoom: 14,
    ko: "광진 · 건대",
    zh: "广津 · 建大",
  },
  { name: "Jung-gu", lat: 37.5636, lng: 126.9976, zoom: 14, ko: "중구", zh: "中区" },
  { name: "Dongdaemun", lat: 37.5714, lng: 127.0098, zoom: 14, ko: "동대문", zh: "东大门" },
  { name: "Nowon", lat: 37.6542, lng: 127.0568, zoom: 14, ko: "노원", zh: "芦原" },
  {
    name: "Gangseo · Hwagok",
    lat: 37.5509,
    lng: 126.8495,
    zoom: 14,
    ko: "강서 · 화곡",
    zh: "江西 · 禾谷",
  },
  {
    name: "Guro · Digital",
    lat: 37.4954,
    lng: 126.8874,
    zoom: 14,
    ko: "구로 · 디지털",
    zh: "九老 · 数码",
  },
  {
    name: "Eunpyeong · Yeonsinnae",
    lat: 37.6191,
    lng: 126.927,
    zoom: 14,
    ko: "은평 · 연신내",
    zh: "恩平 · 延新内",
  },
];

function toEntry(spec: CitySpec, popular: boolean): CityEntry {
  const label: CityEntry["label"] = {
    ko: spec.ko,
    en: spec.en ?? spec.name,
    zh: spec.zh,
    ...OTHER_NAMES[spec.name],
  };
  return {
    name: spec.name,
    lat: spec.lat,
    lng: spec.lng,
    zoom: spec.zoom,
    popular,
    label,
  };
}

/** Every covered area: the popular ones first, then the rest. */
export const CITIES: CityEntry[] = [
  ...POPULAR_CITY_SPECS.map((spec) => toEntry(spec, true)),
  ...MORE_CITY_SPECS.map((spec) => toEntry(spec, false)),
];

/** The dropdown's first group. */
export const POPULAR_CITIES: CityEntry[] = CITIES.filter((city) => city.popular);

/** The dropdown's second group. */
export const MORE_CITIES: CityEntry[] = CITIES.filter((city) => !city.popular);

/** Catch-all area for a place that is not in the list. */
export const OTHER_CITY = "Other";

/** Every value `listings.city` may hold in the app: the covered areas plus `Other`. */
export const CITY_NAMES: string[] = [...CITIES.map((city) => city.name), OTHER_CITY];

/** Centre and zoom for the whole of Seoul, used when no single area is chosen. */
export const SEOUL_CENTER = { lat: 37.5665, lng: 126.978, zoom: 11 } as const;

/** The old name of `SEOUL_CENTER`, kept so no module that reads it breaks. */
export const GERMANY_CENTER = SEOUL_CENTER;

export function isCity(value: unknown): value is string {
  return typeof value === "string" && CITY_NAMES.includes(value);
}

export function findCity(name: string | null | undefined): CityEntry | undefined {
  if (!name) return undefined;
  return CITIES.find((city) => city.name === name);
}

/** The catch-all area's name, which is not a place name and so is translated. */
const OTHER_LABEL: Record<Lang, string> = {
  ko: "기타 지역",
  en: "Other",
  vi: "Khác",
  zh: "其他地区",
  uz: "Boshqa hududlar",
  ne: "अन्य क्षेत्रहरू",
  mn: "Бусад бүс",
  ja: "その他",
  de: "Andere",
  es: "Otros",
  fr: "Autre",
  it: "Altro",
  pt: "Outros",
  tr: "Diğer",
  hi: "अन्य",
};

/** The area's name in the reader's language; an unknown stored value is shown as it is. */
export function cityLabel(name: string | null | undefined, lang: Lang): string {
  const city = findCity(name);
  if (city) {
    if (lang === "de") return city.label.de ?? city.name;
    return city.label[lang] ?? city.name;
  }
  if (name === OTHER_CITY) return OTHER_LABEL[lang];
  return name ?? "";
}

/** Where the map looks for a chosen area, or all of Seoul without one. */
export function cityView(name: string | null | undefined): {
  lat: number;
  lng: number;
  zoom: number;
} {
  const city = findCity(name);
  if (city) return { lat: city.lat, lng: city.lng, zoom: city.zoom };
  return SEOUL_CENTER;
}

/**
 * "마포 · 홍대/신촌 · 서교동" for a card or a mail line. A place that has no
 * neighbourhood of its own (the district equals the area) is shown once.
 */
export function locationLabel(
  listing: { city?: string | null; district: string },
  lang: Lang,
): string {
  const cityName = listing.city ? listing.city : "Mapo · Hongdae/Sinchon";
  const city = cityLabel(cityName, lang);
  const district = listing.district.trim();
  if (district === "" || district === cityName) return city;
  return `${city} · ${district}`;
}
