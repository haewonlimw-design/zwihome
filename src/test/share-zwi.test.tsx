import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ShareZwi } from "@/components/share-zwi";
import { LangProvider } from "@/hooks/use-lang";
import { SITE_URL } from "@/lib/site";

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

/**
 * The share gesture that closes `/about`. It has two roads — a phone's own share
 * sheet, and the clipboard for everything else — and neither may end in a press
 * that does nothing.
 */

function renderIn(lang: string) {
  window.history.replaceState({}, "", `/?lang=${lang}`);
  window.localStorage.setItem("zwi.lang", lang);
  return render(
    <LangProvider>
      <ShareZwi />
    </LangProvider>,
  );
}

const originalShare = navigator.share;
const originalClipboard = navigator.clipboard;

afterEach(() => {
  Object.defineProperty(navigator, "share", { configurable: true, value: originalShare });
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: originalClipboard,
  });
  window.localStorage.clear();
});

describe("sharing Zwihome from the about page", () => {
  it("opens the phone's share sheet with the line and the one address", async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "share", { configurable: true, value: share });
    renderIn("ko");

    fireEvent.click(screen.getByRole("button", { name: /친구에게 Zwihome 공유하기/ }));

    await waitFor(() => expect(share).toHaveBeenCalledTimes(1));
    const payload = share.mock.calls[0]?.[0] as { url: string; text: string };
    expect(payload.url).toBe(SITE_URL);
    expect(payload.text).toContain(SITE_URL);
    expect(payload.text).toContain("Zwihome");
  });

  it("copies the same line where the browser has no share sheet", async () => {
    Object.defineProperty(navigator, "share", { configurable: true, value: undefined });
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
    renderIn("ko");

    fireEvent.click(screen.getByRole("button", { name: /친구에게 Zwihome 공유하기/ }));

    await waitFor(() => expect(writeText).toHaveBeenCalledTimes(1));
    expect(writeText.mock.calls[0]?.[0]).toContain(SITE_URL);
    // The press has to say what it did, in the reader's words.
    expect(await screen.findByRole("button", { name: "복사했어요!" })).toBeTruthy();
  });

  it("still copies when the share sheet is there but refuses", async () => {
    Object.defineProperty(navigator, "share", {
      configurable: true,
      value: vi.fn().mockRejectedValue(new Error("NotAllowedError")),
    });
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
    renderIn("en");

    fireEvent.click(screen.getByRole("button", { name: /share zwihome with a friend/i }));

    await waitFor(() => expect(writeText).toHaveBeenCalledTimes(1));
    expect(await screen.findByRole("button", { name: "Link copied!" })).toBeTruthy();
  });
});
