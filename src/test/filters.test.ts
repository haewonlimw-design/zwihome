import { describe, expect, it } from "vitest";

import {
  datesOverlap,
  matchesFilters,
  onBoard,
  parseFilters,
  type Filterable,
} from "@/lib/filters";

const base: Filterable = {
  move_in: "2027-03-01",
  move_out: "2027-05-31",
  city: "Gangnam",
  district: "Kreuzberg",
  rent_warm: 700,
  rent_kalt: 550,
  deposit: 1000,
  anmeldung: "yes",
  furnished: true,
  room_type: "wg",
  language: "ko",
  visibility: "all",
  status: "active",
};

describe("date range filter", () => {
  it("shows listings whose availability overlaps the wanted stay", () => {
    expect(datesOverlap(base, "2027-05-15", "2027-07-01")).toBe(true);
    expect(datesOverlap(base, "2027-01-01", "2027-03-01")).toBe(true);
  });
  it("hides listings that end before or start after the wanted stay", () => {
    expect(datesOverlap(base, "2027-06-01", "2027-07-01")).toBe(false);
    expect(datesOverlap(base, "2027-01-01", "2027-02-28")).toBe(false);
  });
  it("keeps a room with no end date for every wanted end", () => {
    const open = { move_in: "2027-03-01", move_out: null };
    expect(datesOverlap(open, "2027-06-01", "2027-12-31")).toBe(true);
    expect(datesOverlap(open, undefined, "2027-01-01")).toBe(false);
    expect(matchesFilters({ ...base, move_out: null }, { from: "2027-06-01" }, "ko")).toBe(true);
  });
});

describe("a town outside the covered cities", () => {
  it("finds a room posted as Other by its district, title or description", () => {
    const teltow = { ...base, city: "Other", district: "Teltow" };
    expect(matchesFilters(teltow, { city: "Other", district: "Teltow" }, "ko")).toBe(true);
    expect(matchesFilters(teltow, { city: "Other", district: "teltow" }, "ko")).toBe(true);
    expect(
      matchesFilters(
        { ...teltow, district: "Brandenburg an der Havel" },
        { city: "Other", district: "Brandenburg" },
        "ko",
      ),
    ).toBe(true);
    expect(
      matchesFilters(
        { ...teltow, district: "Zentrum", title: "Room in Kleinmachnow" },
        { city: "Other", district: "Kleinmachnow" },
        "ko",
      ),
    ).toBe(true);
    expect(matchesFilters(teltow, { city: "Other", district: "Großziethen" }, "ko")).toBe(false);
  });
  it("keeps Other and the covered cities apart", () => {
    expect(
      matchesFilters({ ...base, city: "Other", district: "어딘가" }, { city: "Gangnam" }, "ko"),
    ).toBe(false);
    expect(matchesFilters(base, { city: "Other" }, "ko")).toBe(false);
    expect(
      matchesFilters({ ...base, city: "Other", district: "Teltow" }, { city: "Other" }, "ko"),
    ).toBe(true);
  });
});

describe("a room kept in its own language", () => {
  it("shows only to a reader of the language it was written in", () => {
    const locked = { ...base, language: "ko" as const, only_original_language: true };
    expect(matchesFilters(locked, {}, "ko")).toBe(true);
    expect(matchesFilters(locked, {}, "en")).toBe(false);
    expect(matchesFilters(locked, {}, "de")).toBe(false);
    // A filter that would otherwise match does not open it to another language.
    expect(matchesFilters(locked, { city: "Gangnam", max: 900 }, "en")).toBe(false);
  });

  it("leaves every other room on every board", () => {
    expect(matchesFilters({ ...base, only_original_language: false }, {}, "en")).toBe(true);
    // Records read before migration 0021 have no flag and behave as before.
    expect(matchesFilters(base, {}, "en")).toBe(true);
  });
});

describe("one shared pool", () => {
  it("shows every room whatever board or visibility it was posted with", () => {
    expect(onBoard(base, "en", "all")).toBe(true);
    expect(onBoard({ ...base, visibility: "language" }, "en", "all")).toBe(true);
    expect(onBoard({ ...base, visibility: "language" }, "ko", "mine")).toBe(true);
    expect(matchesFilters(base, {}, "en")).toBe(true);
    expect(matchesFilters(base, { scope: "mine" }, "en")).toBe(true);
  });
  it("identical rooms on different boards both stay visible", () => {
    const german = { ...base, language: "de" as const, city: "Gangnam" as const };
    expect(matchesFilters(german, {}, "ko")).toBe(true);
    expect(matchesFilters(base, {}, "de")).toBe(true);
  });
});

describe("city filter", () => {
  it("keeps only rooms in the chosen city", () => {
    expect(matchesFilters(base, { city: "Gangnam" }, "ko")).toBe(true);
    expect(matchesFilters(base, { city: "Mapo · Hongdae/Sinchon" }, "ko")).toBe(false);
    expect(matchesFilters({ ...base, city: "Nowon" }, { city: "Nowon" }, "ko")).toBe(true);
  });
  it("shows every city when none is chosen, which is all of Seoul", () => {
    expect(matchesFilters({ ...base, city: "Nowon" }, {}, "ko")).toBe(true);
  });
  it("reads the city from the search params and drops one it does not cover", () => {
    expect(parseFilters({ city: "Gangnam" }).city).toBe("Gangnam");
    expect(parseFilters({ city: "Berlin" }).city).toBeUndefined();
    expect(parseFilters({ city: "" }).city).toBeUndefined();
  });
});

describe("residence-registration filter", () => {
  it("treats a negotiable residence registration as possible when the visitor wants possible", () => {
    expect(matchesFilters(base, { anm: "yes" }, "ko")).toBe(true);
    expect(matchesFilters({ ...base, anmeldung: "negotiable" }, { anm: "yes" }, "ko")).toBe(true);
    expect(matchesFilters({ ...base, anmeldung: "no" }, { anm: "yes" }, "ko")).toBe(false);
  });
  it("keeps negotiable and not possible exact when chosen on their own", () => {
    expect(matchesFilters({ ...base, anmeldung: "negotiable" }, { anm: "negotiable" }, "ko")).toBe(
      true,
    );
    expect(matchesFilters(base, { anm: "negotiable" }, "ko")).toBe(false);
    expect(matchesFilters({ ...base, anmeldung: "negotiable" }, { anm: "no" }, "ko")).toBe(false);
    expect(matchesFilters({ ...base, anmeldung: "no" }, { anm: "no" }, "ko")).toBe(true);
  });
});

describe("listing filters", () => {
  it("applies the rent range to warm or kalt rent as chosen", () => {
    expect(matchesFilters(base, { max: 600 }, "ko")).toBe(false);
    expect(matchesFilters(base, { max: 600, rentType: "kalt" }, "ko")).toBe(true);
  });
  it("hides rented and hidden listings from search", () => {
    expect(matchesFilters({ ...base, status: "rented" }, {}, "ko")).toBe(false);
    expect(matchesFilters({ ...base, status: "hidden" }, {}, "ko")).toBe(false);
  });
  it("filters by deposit, residence registration, furnished and room type", () => {
    expect(matchesFilters(base, { deposit: 500 }, "ko")).toBe(false);
    expect(matchesFilters(base, { anm: "no" }, "ko")).toBe(false);
    expect(matchesFilters({ ...base, furnished: false }, { furn: true }, "ko")).toBe(false);
    expect(matchesFilters(base, { type: "studio" }, "ko")).toBe(false);
    expect(matchesFilters(base, { deposit: 1000, anm: "yes", furn: true, type: "wg" }, "ko")).toBe(
      true,
    );
  });
});
