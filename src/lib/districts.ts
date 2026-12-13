// Approximate centre points of Seoul neighbourhoods (동). Listings never store a
// street address: the map point is a neighbourhood centre plus a random offset.
import { findCity, SEOUL_CENTER } from "./cities";

export type District = { name: string; lat: number; lng: number };

/**
 * The neighbourhoods of each covered Seoul area. A poster picks the area first,
 * then the 동 inside it; a listing stores the 동 name in `district`.
 */
const AREA_DISTRICTS: Record<string, District[]> = {
  "Mapo · Hongdae/Sinchon": [
    { name: "서교동", lat: 37.5538, lng: 126.9229 },
    { name: "동교동", lat: 37.5594, lng: 126.9251 },
    { name: "창천동", lat: 37.5565, lng: 126.9368 },
    { name: "노고산동", lat: 37.5537, lng: 126.9375 },
    { name: "합정동", lat: 37.5497, lng: 126.9137 },
    { name: "연남동", lat: 37.5617, lng: 126.9246 },
  ],
  "Seodaemun · Yonsei/Ewha": [
    { name: "신촌동", lat: 37.5594, lng: 126.9425 },
    { name: "대현동", lat: 37.5607, lng: 126.9448 },
    { name: "대신동", lat: 37.5636, lng: 126.9433 },
    { name: "연희동", lat: 37.5709, lng: 126.9327 },
    { name: "홍은동", lat: 37.5872, lng: 126.9409 },
  ],
  "Seongbuk · Anam/KU": [
    { name: "안암동", lat: 37.5863, lng: 127.0289 },
    { name: "제기동", lat: 37.5829, lng: 127.0346 },
    { name: "정릉동", lat: 37.6023, lng: 127.0084 },
    { name: "길음동", lat: 37.6035, lng: 127.0253 },
    { name: "돈암동", lat: 37.5932, lng: 127.0166 },
  ],
  "Jongno · Hyehwa": [
    { name: "혜화동", lat: 37.5822, lng: 127.0019 },
    { name: "명륜동", lat: 37.5847, lng: 126.9967 },
    { name: "이화동", lat: 37.5794, lng: 127.0053 },
    { name: "종로5가", lat: 37.5704, lng: 126.9981 },
    { name: "부암동", lat: 37.5926, lng: 126.9644 },
  ],
  "Gwanak · SNU": [
    { name: "봉천동", lat: 37.4823, lng: 126.9418 },
    { name: "신림동", lat: 37.4841, lng: 126.9296 },
    { name: "청룡동", lat: 37.4761, lng: 126.9508 },
    { name: "낙성대동", lat: 37.4767, lng: 126.9623 },
  ],
  "Dongjak · Chung-Ang/Soongsil": [
    { name: "상도동", lat: 37.5026, lng: 126.9477 },
    { name: "흑석동", lat: 37.5088, lng: 126.9617 },
    { name: "노량진동", lat: 37.5132, lng: 126.942 },
  ],
  "Seongdong · Seongsu": [
    { name: "성수동", lat: 37.5445, lng: 127.0557 },
    { name: "서울숲", lat: 37.5443, lng: 127.0374 },
    { name: "왕십리동", lat: 37.5614, lng: 127.0373 },
    { name: "금호동", lat: 37.5481, lng: 127.0183 },
  ],
  Gangnam: [
    { name: "역삼동", lat: 37.5006, lng: 127.0364 },
    { name: "논현동", lat: 37.5118, lng: 127.0217 },
    { name: "삼성동", lat: 37.5089, lng: 127.0631 },
    { name: "청담동", lat: 37.5196, lng: 127.0526 },
    { name: "대치동", lat: 37.4944, lng: 127.0627 },
  ],
  Seocho: [
    { name: "서초동", lat: 37.4947, lng: 127.0077 },
    { name: "반포동", lat: 37.5046, lng: 126.9952 },
    { name: "잠원동", lat: 37.5149, lng: 127.0114 },
    { name: "양재동", lat: 37.4841, lng: 127.0342 },
  ],
  "Yongsan · Itaewon": [
    { name: "이태원동", lat: 37.5345, lng: 126.9946 },
    { name: "한남동", lat: 37.5342, lng: 127.0026 },
    { name: "이촌동", lat: 37.5226, lng: 126.9733 },
    { name: "원효로동", lat: 37.5364, lng: 126.9661 },
  ],
  "Songpa · Jamsil": [
    { name: "잠실동", lat: 37.5133, lng: 127.1 },
    { name: "석촌동", lat: 37.5045, lng: 127.1069 },
    { name: "문정동", lat: 37.4858, lng: 127.1223 },
    { name: "가락동", lat: 37.4957, lng: 127.1159 },
  ],
  "Yeongdeungpo · Yeouido": [
    { name: "여의도동", lat: 37.5219, lng: 126.9245 },
    { name: "영등포동", lat: 37.5163, lng: 126.9076 },
    { name: "당산동", lat: 37.5342, lng: 126.9026 },
    { name: "신길동", lat: 37.5065, lng: 126.9103 },
  ],
  "Gwangjin · Konkuk": [
    { name: "화양동", lat: 37.5403, lng: 127.0719 },
    { name: "자양동", lat: 37.5344, lng: 127.0821 },
    { name: "구의동", lat: 37.5423, lng: 127.0933 },
    { name: "광장동", lat: 37.5475, lng: 127.1035 },
  ],
  "Jung-gu": [
    { name: "충무로동", lat: 37.5608, lng: 126.9943 },
    { name: "명동", lat: 37.5636, lng: 126.9856 },
    { name: "신당동", lat: 37.5657, lng: 127.0188 },
    { name: "황학동", lat: 37.5694, lng: 127.0213 },
  ],
  Dongdaemun: [
    { name: "전농동", lat: 37.5774, lng: 127.0519 },
    { name: "답십리동", lat: 37.5671, lng: 127.0527 },
    { name: "장안동", lat: 37.5717, lng: 127.0674 },
    { name: "회기동", lat: 37.5899, lng: 127.0574 },
  ],
  Nowon: [
    { name: "상계동", lat: 37.6636, lng: 127.0736 },
    { name: "중계동", lat: 37.6446, lng: 127.0743 },
    { name: "월계동", lat: 37.6323, lng: 127.0583 },
    { name: "공릉동", lat: 37.6259, lng: 127.0733 },
  ],
  "Gangseo · Hwagok": [
    { name: "화곡동", lat: 37.5509, lng: 126.8495 },
    { name: "등촌동", lat: 37.5604, lng: 126.8603 },
    { name: "마곡동", lat: 37.5601, lng: 126.8253 },
    { name: "염창동", lat: 37.5508, lng: 126.8738 },
  ],
  "Guro · Digital": [
    { name: "구로동", lat: 37.4954, lng: 126.8874 },
    { name: "가리봉동", lat: 37.4798, lng: 126.8839 },
    { name: "신도림동", lat: 37.5087, lng: 126.8913 },
    { name: "고척동", lat: 37.5028, lng: 126.8576 },
  ],
  "Eunpyeong · Yeonsinnae": [
    { name: "불광동", lat: 37.6108, lng: 126.9298 },
    { name: "연신내", lat: 37.6191, lng: 126.921 },
    { name: "응암동", lat: 37.5986, lng: 126.9159 },
    { name: "역촌동", lat: 37.6057, lng: 126.9156 },
  ],
};

/** Every neighbourhood of every covered area, as one flat list. */
export const DISTRICTS: District[] = Object.values(AREA_DISTRICTS).flat();

export const DISTRICT_NAMES: string[] = DISTRICTS.map((d) => d.name);

/** The neighbourhoods of one area; the poster types one when the area has none. */
export function districtOptions(city: string | null | undefined): string[] {
  if (!city) return [];
  return (AREA_DISTRICTS[city] ?? []).map((d) => d.name);
}

/**
 * A point up to roughly 300 m from a neighbourhood centre, or up to about
 * 1.2 km around an area's centre when the poster typed a neighbourhood the
 * catalogue does not list. A place outside the catalogue ("Other") has no point
 * of its own and sits at the Seoul centre, where the map leaves it unpinned.
 * The exact address is never stored.
 */
export function approximatePoint(city: string, district: string): { lat: number; lng: number } {
  const neighbourhood = (AREA_DISTRICTS[city] ?? []).find((x) => x.name === district);
  if (neighbourhood) {
    return offset(neighbourhood.lat, neighbourhood.lng, 0.001 + Math.random() * 0.0025);
  }
  const covered = findCity(city);
  if (!covered) return { lat: SEOUL_CENTER.lat, lng: SEOUL_CENTER.lng };
  return offset(covered.lat, covered.lng, 0.006 + Math.random() * 0.006);
}

function offset(lat: number, lng: number, distance: number): { lat: number; lng: number } {
  const angle = Math.random() * Math.PI * 2;
  return { lat: lat + Math.sin(angle) * distance, lng: lng + Math.cos(angle) * distance * 1.6 };
}
