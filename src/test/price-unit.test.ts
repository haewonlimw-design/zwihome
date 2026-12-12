import { describe, expect, it } from "vitest";

import {
  DEFAULT_PRICE_UNIT,
  PRICE_UNITS,
  monthlyEquivalent,
  priceUnitFrom,
  priceUnitKey,
  priceUnitLongKey,
} from "@/lib/price-unit";

describe("price unit", () => {
  it("defaults to a monthly rent", () => {
    expect(DEFAULT_PRICE_UNIT).toBe("month");
    expect(priceUnitFrom(undefined)).toBe("month");
    expect(priceUnitFrom("year")).toBe("month");
    expect(priceUnitFrom("week")).toBe("week");
    expect(priceUnitFrom("day")).toBe("day");
    expect(PRICE_UNITS).toEqual(["month", "week", "day"]);
  });

  it("labels every unit in both short and long form", () => {
    for (const unit of PRICE_UNITS) {
      expect(priceUnitKey(unit)).toMatch(/^unit\./);
      expect(priceUnitLongKey(unit)).toMatch(/^post\.unit/);
    }
  });

  it("converts a weekly and nightly rent to a month", () => {
    expect(monthlyEquivalent(700, "month")).toBe(700);
    expect(Math.round(monthlyEquivalent(300, "week"))).toBe(1300);
    expect(Math.round(monthlyEquivalent(40, "day"))).toBe(1217);
  });

  it("treats a nonsense amount as unaffordable instead of free", () => {
    expect(monthlyEquivalent(Number.NaN, "month")).toBe(Number.POSITIVE_INFINITY);
    expect(monthlyEquivalent(-5, "week")).toBe(Number.POSITIVE_INFINITY);
  });
});
