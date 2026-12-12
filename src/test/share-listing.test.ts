import { describe, expect, it } from "vitest";

import { listingShareUrl } from "@/lib/share-listing";

/**
 * The link a copied share text carries. It has to be absolute (it is pasted
 * somewhere else entirely) and it has to name the reader's language, so the
 * person who opens it lands on the same board the sharer was reading.
 */
describe("listing share url", () => {
  it("is absolute and carries the board language", () => {
    expect(listingShareUrl("fb5c38e4-a439-490c-aab0-d43e9808d26e", "de", "https://getzwi.de")).toBe(
      "https://getzwi.de/listings/fb5c38e4-a439-490c-aab0-d43e9808d26e?lang=de",
    );
  });

  it("does not double a trailing slash of the origin", () => {
    expect(listingShareUrl("abc", "ko", "https://getzwi.de/")).toBe(
      "https://getzwi.de/listings/abc?lang=ko",
    );
  });

  it("works on a local origin too", () => {
    expect(listingShareUrl("abc", "zh", "http://localhost:3000")).toBe(
      "http://localhost:3000/listings/abc?lang=zh",
    );
  });
});
