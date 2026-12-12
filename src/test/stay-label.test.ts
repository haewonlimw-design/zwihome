import { describe, expect, it } from "vitest";

import { stayLabel } from "@/lib/listings";

/**
 * The one line a card, a detail row and a saved-search mail show for a stay:
 * a date range, or the poster's open end. A room posted before migration 0010
 * has no kind and no empty end, so it keeps reading as a fixed date.
 */
describe("stay label", () => {
  it("writes a fixed stay as a date range", () => {
    expect(stayLabel("2027-02-01", "2027-03-31", "fixed", "en")).toBe("1 Feb 2027 – 31 Mar 2027");
  });

  it("says the end is open in the reader's language", () => {
    expect(stayLabel("2027-02-01", null, "open_ended", "en")).toBe("1 Feb 2027 – No end date");
    expect(stayLabel("2027-02-01", null, "tbd", "en")).toBe("1 Feb 2027 – End date TBD");
    expect(stayLabel("2027-02-01", null, "open_ended", "ko")).toContain("기한 없음");
    expect(stayLabel("2027-02-01", null, "tbd", "ko")).toContain("종료일 미정");
    expect(stayLabel("2027-02-01", null, "open_ended", "de")).toContain("Unbefristet");
    expect(stayLabel("2027-02-01", null, "tbd", "zh")).toContain("结束日待定");
  });

  it("reads a room with no end and no kind as open-ended, never as a broken date", () => {
    expect(stayLabel("2027-02-01", null, undefined, "en")).toBe("1 Feb 2027 – No end date");
    expect(stayLabel("2027-02-01", null, "fixed", "en")).toBe("1 Feb 2027 – No end date");
  });
});
