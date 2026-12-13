import { describe, expect, it } from "vitest";

import {
  CITY_NAMES,
  CITIES,
  MORE_CITIES,
  OTHER_CITY,
  POPULAR_CITIES,
  SEOUL_CENTER,
  cityLabel,
  cityView,
  findCity,
  isCity,
  locationLabel,
} from "@/lib/cities";
import { approximatePoint, districtOptions } from "@/lib/districts";

describe("Seoul area catalogue", () => {
  it("covers the districts and university quarters the search offers, plus the catch-all", () => {
    for (const name of [
      "Mapo · Hongdae/Sinchon",
      "Seodaemun · Yonsei/Ewha",
      "Seongbuk · Anam/KU",
      "Jongno · Hyehwa",
      "Gangnam",
      "Seocho",
      "Seongdong · Seongsu",
      "Yongsan · Itaewon",
      "Gwanak · SNU",
      "Dongjak · Chung-Ang/Soongsil",
      "Songpa · Jamsil",
      "Yeongdeungpo · Yeouido",
      "Gwangjin · Konkuk",
      "Jung-gu",
      "Dongdaemun",
      "Nowon",
      "Other",
    ]) {
      expect(CITY_NAMES).toContain(name);
    }
    expect(isCity("Gangnam")).toBe(true);
    expect(isCity("Berlin")).toBe(false);
    expect(isCity("")).toBe(false);
    expect(isCity(undefined)).toBe(false);
  });

  it("puts the university quarters first and keeps Seoul coordinates", () => {
    expect(POPULAR_CITIES.map((city) => city.name)).toContain("Seongbuk · Anam/KU");
    expect(MORE_CITIES.map((city) => city.name)).toContain("Gangnam");
    expect(POPULAR_CITIES.length).toBeGreaterThan(0);
    expect(CITIES).toHaveLength(POPULAR_CITIES.length + MORE_CITIES.length);
    expect(SEOUL_CENTER.lat).toBeCloseTo(37.5665, 3);
    expect(SEOUL_CENTER.lng).toBeCloseTo(126.978, 3);
    for (const city of CITIES) {
      // Every area lies inside the Seoul basin, not somewhere in Germany.
      expect(city.lat).toBeGreaterThan(37.4);
      expect(city.lat).toBeLessThan(37.72);
      expect(city.lng).toBeGreaterThan(126.78);
      expect(city.lng).toBeLessThan(127.2);
    }
  });

  it("names an area in the reader's language and the catch-all in words", () => {
    expect(cityLabel("Gangnam", "ko")).toBe("강남");
    expect(cityLabel("Gangnam", "en")).toBe("Gangnam");
    expect(cityLabel("Seongbuk · Anam/KU", "ja")).toBe("城北・安岩/高麗大");
    expect(cityLabel("Mapo · Hongdae/Sinchon", "zh")).toBe("麻浦 · 弘大/新村");
    expect(cityLabel(OTHER_CITY, "ko")).toBe("기타 지역");
    expect(cityLabel(OTHER_CITY, "en")).toBe("Other");
    expect(cityLabel("Somewhere", "en")).toBe("Somewhere");
    expect(cityLabel(null, "en")).toBe("");
  });

  it("points the map at an area or the whole city", () => {
    const gangnam = findCity("Gangnam");
    expect(gangnam).toBeDefined();
    expect(cityView("Gangnam")).toEqual({
      lat: gangnam!.lat,
      lng: gangnam!.lng,
      zoom: gangnam!.zoom,
    });
    expect(cityView(null)).toEqual(SEOUL_CENTER);
    expect(cityView("Nowhere")).toEqual(SEOUL_CENTER);
  });

  it("shows the area once when a room has no neighbourhood of its own", () => {
    expect(locationLabel({ city: "Gangnam", district: "" }, "ko")).toBe("강남");
    expect(locationLabel({ city: "Gangnam", district: "역삼동" }, "ko")).toBe("강남 · 역삼동");
    expect(locationLabel({ city: null, district: "" }, "en")).toBe("Mapo · Hongdae/Sinchon");
  });

  it("offers the neighbourhoods of a chosen area", () => {
    expect(districtOptions("Mapo · Hongdae/Sinchon")).toContain("서교동");
    expect(districtOptions("Seongbuk · Anam/KU")).toContain("안암동");
    expect(districtOptions("Dongjak · Chung-Ang/Soongsil")).toEqual([
      "상도동",
      "흑석동",
      "노량진동",
    ]);
    expect(districtOptions(null)).toEqual([]);
  });

  it("places a room near its neighbourhood, its area, or central Seoul", () => {
    const seogyo = approximatePoint("Mapo · Hongdae/Sinchon", "서교동");
    expect(Math.abs(seogyo.lat - 37.5538)).toBeLessThan(0.01);
    expect(Math.abs(seogyo.lng - 126.9229)).toBeLessThan(0.02);

    const unknown = approximatePoint("Gangnam", "어딘가");
    expect(Math.abs(unknown.lat - 37.4979)).toBeLessThan(0.03);

    expect(approximatePoint(OTHER_CITY, "어딘가")).toEqual({
      lat: SEOUL_CENTER.lat,
      lng: SEOUL_CENTER.lng,
    });
  });
});
