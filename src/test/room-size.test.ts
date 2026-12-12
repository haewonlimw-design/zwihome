import { describe, expect, it } from "vitest";

import {
  MAX_SIZE_SQM,
  MIN_SIZE_SQM,
  formatSize,
  roomSize,
  roomSizeFromText,
  sizeFromAnswer,
} from "@/lib/room-size";

describe("room size", () => {
  it("keeps a whole floor area between 1 and 1000 ㎡", () => {
    expect(roomSize(18)).toBe(18);
    expect(roomSize(MIN_SIZE_SQM)).toBe(1);
    expect(roomSize(MAX_SIZE_SQM)).toBe(1000);
    expect(roomSize(49.04)).toBe(49);
    expect(roomSize(18.5)).toBe(19);
  });

  it("treats a missing or impossible figure as unknown, not as free", () => {
    expect(roomSize(null)).toBeNull();
    expect(roomSize(undefined)).toBeNull();
    expect(roomSize(Number.NaN)).toBeNull();
    expect(roomSize(Number.POSITIVE_INFINITY)).toBeNull();
    expect(roomSize(0)).toBeNull();
    expect(roomSize(-12)).toBeNull();
    expect(roomSize(1200)).toBeNull();
  });

  it("reads the units a pasted post prints", () => {
    expect(roomSizeFromText("Zimmer: 18㎡")).toBe(18);
    expect(roomSizeFromText("18 m² room in Neukölln")).toBe(18);
    expect(roomSizeFromText("18m2, möbliert")).toBe(18);
    expect(roomSizeFromText("Größe: 18 qm")).toBe(18);
    expect(roomSizeFromText("about 18 sqm")).toBe(18);
    expect(roomSizeFromText("18 sq. m")).toBe(18);
    expect(roomSizeFromText("18 Quadratmeter")).toBe(18);
    expect(roomSizeFromText("18 square meters")).toBe(18);
    expect(roomSizeFromText("房间面积 18 平米")).toBe(18);
    expect(roomSizeFromText("18 平方米")).toBe(18);
  });

  it("rounds a decimal area to the whole ㎡ the listing stores", () => {
    expect(roomSizeFromText("Wohnfläche 49.04 m²")).toBe(49);
    expect(roomSizeFromText("18,5 qm")).toBe(19);
    expect(roomSizeFromText("1000 m²")).toBe(1000);
  });

  it("does not mistake a rent, a room count or a floor for an area", () => {
    expect(roomSizeFromText("650 € warm, 2 Zimmer")).toBeNull();
    expect(roomSizeFromText("3. OG, Aufzug")).toBeNull();
    expect(roomSizeFromText("Anmeldung ab 2027-02-01")).toBeNull();
    expect(roomSizeFromText("1200 m²")).toBeNull();
    expect(roomSizeFromText("")).toBeNull();
  });

  it("takes the first real area when a post repeats one", () => {
    expect(roomSizeFromText("18 qm Zimmer, ganze Wohnung 55 qm")).toBe(18);
    expect(roomSizeFromText("1200 sqm Haus, Zimmer 18 qm")).toBe(18);
  });

  it("takes the AI's size as a number, a written figure or nothing", () => {
    expect(sizeFromAnswer(18)).toBe(18);
    expect(sizeFromAnswer(49.04)).toBe(49);
    expect(sizeFromAnswer("18")).toBe(18);
    expect(sizeFromAnswer("18 m²")).toBe(18);
    expect(sizeFromAnswer("ca. 18 qm")).toBe(18);
    expect(sizeFromAnswer("")).toBeNull();
    expect(sizeFromAnswer("unknown")).toBeNull();
    expect(sizeFromAnswer(null)).toBeNull();
    expect(sizeFromAnswer(undefined)).toBeNull();
    expect(sizeFromAnswer({ size: 18 })).toBeNull();
    expect(sizeFromAnswer(1200)).toBeNull();
  });

  it("shows the figure as the cards do", () => {
    expect(formatSize(18)).toBe("18㎡");
    expect(formatSize(1000)).toBe("1000㎡");
  });
});
