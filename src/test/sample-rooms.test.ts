import { describe, expect, it } from "vitest";

import { isSampleRoom } from "@/lib/listings";

/**
 * The board opened with six demo rooms whose titles carry a sample mark. They
 * must not read as offers: the board and the sitemap drop them, and the room
 * page shows the sample notice rather than a contact form.
 */
describe("the opening board's sample rooms", () => {
  it("recognises the sample mark in either language", () => {
    expect(isSampleRoom("[샘플] 홍대입구역 3분 · 채광 좋은 원룸")).toBe(true);
    expect(isSampleRoom("[Sample] Room near Hongdae station")).toBe(true);
    expect(isSampleRoom("  [ 샘플 ] 성수 카페거리 스튜디오")).toBe(true);
  });

  it("leaves a real room alone", () => {
    expect(isSampleRoom("홍대입구역 3분 · 채광 좋은 원룸")).toBe(false);
    expect(isSampleRoom("[급구] 상도동 원룸 단기")).toBe(false);
    expect(isSampleRoom("샘플 아파트 근처 방")).toBe(false);
    expect(isSampleRoom("")).toBe(false);
  });
});
