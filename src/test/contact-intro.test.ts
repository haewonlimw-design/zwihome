import { describe, expect, it } from "vitest";

import { SITE_ORIGIN, contactIntroMessage, hostLanguage, listingLink } from "@/lib/contact-intro";

/**
 * The first line a visitor sends to an outside host. It names the room and
 * Zwihome, in the language the host wrote the post in — a German post gets a German
 * sentence even when the visitor reads the site in Korean — and always carries
 * the room's own address.
 */

const ROOM = "3f1c2c9e-8f3a-4b1d-9f0e-6f1f2a7b8c9d";

describe("the intro a visitor copies for an outside host", () => {
  it("writes the sentence in the language of the post", () => {
    const url = `${SITE_ORIGIN}/listings/${ROOM}`;

    expect(contactIntroMessage("en", ROOM)).toBe(
      `Hi! I saw your room on Zwihome (${url}) — is it still available?`,
    );
    expect(contactIntroMessage("de", ROOM)).toBe(
      `Hallo! Ich habe dein Zimmer auf Zwihome (${url}) gefunden — ist es noch frei?`,
    );
    expect(contactIntroMessage("ko", ROOM)).toBe(
      `안녕하세요! Zwihome(${url})에서 방 보고 연락드려요 — 아직 입주 가능할까요?`,
    );
    expect(contactIntroMessage("zh", ROOM)).toBe(
      `你好！我在 Zwihome (${url}) 上看到你的房间，请问现在还可以租吗？`,
    );
  });

  it("names the room the visitor actually saw", () => {
    const other = "fb5c38e4-a439-490c-aab0-d43e9808d26e";
    expect(contactIntroMessage("de", other)).toContain(`/listings/${other}`);
    expect(contactIntroMessage("de", other)).not.toContain(ROOM);
  });

  it("uses the site the visitor is on, and never doubles its slash", () => {
    expect(listingLink(ROOM, "https://example.test")).toBe(`https://example.test/listings/${ROOM}`);
    expect(listingLink(ROOM, "https://example.test/")).toBe(
      `https://example.test/listings/${ROOM}`,
    );
    expect(contactIntroMessage("en", ROOM, "https://example.test/")).toContain(
      `(https://example.test/listings/${ROOM})`,
    );
  });

  it("answers in English when the post's language is missing or unknown", () => {
    expect(hostLanguage(undefined)).toBe("en");
    expect(hostLanguage(null)).toBe("en");
    expect(hostLanguage("nl")).toBe("en");
    expect(hostLanguage("")).toBe("en");
    expect(hostLanguage("de")).toBe("de");
    expect(contactIntroMessage(undefined, ROOM)).toBe(contactIntroMessage("en", ROOM));
  });
});
