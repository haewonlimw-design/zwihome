import { describe, expect, it } from "vitest";

import { MAX_STAY_YEAR, MIN_STAY_YEAR, isStayDate, stayDateProblem } from "@/lib/listing-dates";
import { emptyListingFields, listingFieldsRow, listingFormError } from "@/lib/listing-form";

/**
 * A date input still lets a keyboard over-type the year (Chrome takes
 * "202702-01-01"), and Postgres keeps whatever string arrives. These rules are
 * what stands between such a value and a listing that reads "Invalid Date".
 */

const valid = {
  ...emptyListingFields("en"),
  title: "Sunny room in Neukölln",
  description: "Bright room in a three-person flat.",
  city: "Berlin",
  district: "Neukölln",
  move_in: "2027-02-01",
  move_out: "2027-03-31",
  rent_warm: "650",
  deposit: "900",
  language: "de" as const,
};

describe("reading a stay date", () => {
  it("accepts the days a stay can start and end", () => {
    expect(stayDateProblem("2027-02-01")).toBeNull();
    expect(isStayDate("2028-02-29")).toBe(true); // a leap year
    expect(isStayDate(`${MIN_STAY_YEAR}-01-01`)).toBe(true);
    expect(isStayDate(`${MAX_STAY_YEAR}-12-31`)).toBe(true);
  });

  it("calls a year typed longer than four digits a range problem", () => {
    expect(stayDateProblem("202702-01-01")).toBe("range");
    expect(stayDateProblem("20270-01-01")).toBe("range");
    expect(stayDateProblem("27-02-01")).toBe("range");
  });

  it("refuses a year outside the years a room is posted for", () => {
    expect(stayDateProblem(`${MIN_STAY_YEAR - 1}-12-31`)).toBe("range");
    expect(stayDateProblem(`${MAX_STAY_YEAR + 1}-01-01`)).toBe("range");
  });

  it("refuses a day that does not exist", () => {
    expect(stayDateProblem("2027-02-30")).toBe("format");
    expect(stayDateProblem("2027-13-01")).toBe("format");
    expect(stayDateProblem("2027-00-10")).toBe("format");
    expect(stayDateProblem("2026-02-29")).toBe("format"); // 2026 is no leap year
    expect(stayDateProblem("01.02.2027")).toBe("format");
    expect(stayDateProblem("2027-2-1")).toBe("format");
    expect(stayDateProblem("")).toBe("format");
  });
});

describe("stopping a bad date in the form", () => {
  it("names a year that was typed too long", () => {
    expect(listingFormError({ ...valid, move_in: "202702-01-01" })).toBe("post.errorDateRange");
    expect(listingFormError({ ...valid, move_in: "2036-01-01" })).toBe("post.errorDateRange");
  });

  it("names a day that does not exist, on either end of the stay", () => {
    expect(listingFormError({ ...valid, move_in: "2027-02-30" })).toBe("post.errorDateInvalid");
    expect(listingFormError({ ...valid, move_out: "2027-04-31" })).toBe("post.errorDateInvalid");
  });

  it("leaves a good form alone", () => {
    expect(listingFormError(valid)).toBeNull();
  });
});

describe("writing a stay date", () => {
  it("writes a good date exactly as typed", () => {
    const row = listingFieldsRow(valid, { photos: [], proxyPoster: false });
    expect(row["move_in"]).toBe("2027-02-01");
    expect(row["move_out"]).toBe("2027-03-31");
  });

  it("refuses to build a row the database could not read back", () => {
    expect(() =>
      listingFieldsRow(
        { ...valid, move_in: "202702-01-01" },
        {
          photos: [],
          proxyPoster: false,
        },
      ),
    ).toThrow(RangeError);
    expect(() =>
      listingFieldsRow(
        { ...valid, move_out: "2027-02-30" },
        {
          photos: [],
          proxyPoster: false,
        },
      ),
    ).toThrow(RangeError);
  });

  it("does not look at an end date the host left open", () => {
    const row = listingFieldsRow(
      { ...valid, move_out: "", move_out_kind: "open_ended" },
      { photos: [], proxyPoster: false },
    );
    expect(row["move_out"]).toBeNull();
  });
});
