import { describe, expect, it } from "vitest";

import { closeBanner } from "@/lib/listing-close";
import { STRINGS, LANGS } from "@/lib/i18n";

describe("Messenger close banner", () => {
  it("asks the host of a live room whether the deal went through", () => {
    expect(closeBanner({ isHost: true, status: "active" })).toBe("ask");
  });

  it("says nothing to a renter while the room is still live", () => {
    expect(closeBanner({ isHost: false, status: "active" })).toBeNull();
  });

  it("tells everyone in a room that is no longer live that it is closed", () => {
    for (const isHost of [true, false]) {
      for (const status of ["rented", "expired", "hidden"] as const) {
        expect(closeBanner({ isHost, status })).toBe("closed");
      }
    }
  });

  it("has nothing to say without a room", () => {
    expect(closeBanner({ isHost: true, status: null })).toBeNull();
    expect(closeBanner({ isHost: true, status: undefined })).toBeNull();
  });

  it("speaks the banner in all four UI languages", () => {
    const keys = [
      "thread.closeAsk",
      "thread.closeAction",
      "thread.closeConfirm",
      "thread.closeConfirmNote",
      "thread.closeConfirmAction",
      "thread.closeDone",
      "thread.closeError",
      "thread.closed",
    ] as const;
    for (const lang of LANGS) {
      for (const key of keys) {
        expect(STRINGS[lang][key], `${lang}:${key}`).toBeTruthy();
      }
    }
  });
});
