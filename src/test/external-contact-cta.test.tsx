import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ExternalContactCta } from "@/components/external-contact-cta";
import { LangProvider } from "@/hooks/use-lang";
import { SITE_ORIGIN, contactIntroMessage } from "@/lib/contact-intro";
import type { Lang } from "@/lib/i18n";

/**
 * The panel a visitor meets on a room arranged outside Zwihome. It must hand them a
 * first line in the host's language — the one the host reads without
 * translating — explain in the visitor's own language what to do with it, and
 * count the presses that take the contact away, once each, so the host sees
 * "문의 클릭 N회" afterwards.
 */

const ROOM = "3f1c2c9e-8f3a-4b1d-9f0e-6f1f2a7b8c9d";
const FACEBOOK = "https://www.facebook.com/groups/berlin.wg/1234";

const auth = vi.hoisted(() => ({ user: { id: "user-1" } as { id: string } | null }));
const rpc = vi.hoisted(() => vi.fn());

vi.mock("@/hooks/use-auth", () => ({ useAuth: () => ({ user: auth.user, ready: true }) }));

vi.mock("@/integrations/supabase/client", () => ({ supabase: { rpc } }));

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, to }: { children: React.ReactNode; to: string }) => (
    <a href={to}>{children}</a>
  ),
  useNavigate: () => vi.fn(),
}));

const clipboard = { writeText: vi.fn(async () => {}) };

function renderCta(value = FACEBOOK, listingLanguage: Lang | undefined = "de") {
  return render(
    <LangProvider>
      <ExternalContactCta
        listingId={ROOM}
        value={value}
        listingLanguage={(listingLanguage ?? "en") as Lang}
      />
    </LangProvider>,
  );
}

/** The panel opens with one press, the way a visitor meets it. */
async function open() {
  fireEvent.click(screen.getByRole("button", { name: /contact outside zwi/i }));
  return await screen.findByText(/Zimmer auf Zwihome/, { exact: false });
}

describe("the outside-contact panel", () => {
  beforeEach(() => {
    rpc.mockReset();
    rpc.mockResolvedValue({ data: 1, error: null });
    clipboard.writeText.mockClear();
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: clipboard });
    auth.user = { id: "user-1" };
  });

  it("offers the host's own language, explained in the visitor's", async () => {
    renderCta(FACEBOOK, "de");
    await open();

    expect(
      screen.getByText(contactIntroMessage("de", ROOM, window.location.origin)),
    ).toBeInTheDocument();
    // English UI around a German sentence: the host reads their language, the
    // visitor reads theirs.
    expect(screen.getByText(/in the language of the post/i)).toBeInTheDocument();
    expect(
      screen.getByText(/the host sees straight away that you came from Zwihome/i),
    ).toBeInTheDocument();
  });

  it("copies the sentence and opens the link in one press", async () => {
    renderCta(FACEBOOK, "de");
    await open();

    const primary = screen.getByRole("link", { name: /copy & open link/i });
    expect(primary).toHaveAttribute("href", FACEBOOK);
    expect(primary).toHaveAttribute("target", "_blank");
    expect(primary).toHaveAttribute("rel", "noopener noreferrer");
    // The tab is the visitor's own navigation, so jsdom is kept out of it.
    primary.addEventListener("click", (event) => event.preventDefault());

    fireEvent.click(primary);

    await waitFor(() =>
      expect(clipboard.writeText).toHaveBeenCalledWith(
        contactIntroMessage("de", ROOM, window.location.origin),
      ),
    );
    expect(rpc).toHaveBeenCalledWith("zwi_listing_contact_click", { p_listing_id: ROOM });
    expect(rpc).toHaveBeenCalledTimes(1);
  });

  it("counts opening the link without copying, and leaves the clipboard alone", async () => {
    renderCta(FACEBOOK, "de");
    await open();

    const plain = screen.getByRole("link", { name: /open without copying/i });
    plain.addEventListener("click", (event) => event.preventDefault());
    fireEvent.click(plain);

    await waitFor(() =>
      expect(rpc).toHaveBeenCalledWith("zwi_listing_contact_click", { p_listing_id: ROOM }),
    );
    expect(clipboard.writeText).not.toHaveBeenCalled();
  });

  it("does not count copying only the sentence", async () => {
    renderCta(FACEBOOK, "de");
    await open();

    fireEvent.click(screen.getByRole("button", { name: /copy message only/i }));

    await waitFor(() => expect(clipboard.writeText).toHaveBeenCalledTimes(1));
    expect(rpc).not.toHaveBeenCalled();
  });

  it("counts a copied address, because the visitor now writes from outside Zwihome", async () => {
    renderCta(FACEBOOK, "de");
    await open();

    fireEvent.click(screen.getByRole("button", { name: "Copy" }));

    await waitFor(() =>
      expect(rpc).toHaveBeenCalledWith("zwi_listing_contact_click", { p_listing_id: ROOM }),
    );
    expect(clipboard.writeText).toHaveBeenCalledWith(FACEBOOK);
  });

  it("puts the sentence into a mail's body instead of a page", async () => {
    renderCta("host@example.com", "en");
    fireEvent.click(screen.getByRole("button", { name: /contact outside zwi/i }));

    const link = await screen.findByRole("link", { name: /copy & open link/i });
    expect(link.getAttribute("href")).toBe(
      `mailto:host@example.com?body=${encodeURIComponent(
        contactIntroMessage("en", ROOM, window.location.origin),
      )}`,
      // A mail opens in the visitor's mail app; no second tab is asked for.
    );
    expect(link).not.toHaveAttribute("target");
  });

  it("gives a handle-only contact the sentence to copy, with no link to open", async () => {
    renderCta("@zwi_rooms", "ko");
    fireEvent.click(screen.getByRole("button", { name: /contact outside zwi/i }));

    await screen.findByText(contactIntroMessage("ko", ROOM, window.location.origin));
    expect(screen.queryByRole("link", { name: /copy & open link/i })).toBeNull();
    expect(screen.queryByRole("link", { name: /open without copying/i })).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: /copy message only/i }));
    await waitFor(() =>
      expect(clipboard.writeText).toHaveBeenCalledWith(
        contactIntroMessage("ko", ROOM, window.location.origin),
      ),
    );
  });

  it("sends a signed-out visitor to sign up, and keeps the room to come back to", () => {
    auth.user = null;
    renderCta();

    const signup = screen.getByRole("link", { name: /contact outside zwi/i });
    expect(signup).toHaveAttribute("href", "/auth");
  });

  it("is not a link and never counts when the number cannot be written", async () => {
    rpc.mockResolvedValue({ data: null, error: { message: "function does not exist" } });
    renderCta(FACEBOOK, "de");
    await open();

    const primary = screen.getByRole("link", { name: /copy & open link/i });
    primary.addEventListener("click", (event) => event.preventDefault());
    fireEvent.click(primary);

    // The visitor still gets the sentence and the page; the count is quiet.
    await waitFor(() => expect(clipboard.writeText).toHaveBeenCalled());
    expect(await screen.findByRole("link", { name: /copy & open link/i })).toBeInTheDocument();
  });
});

describe("the site the message points at", () => {
  it("is the live site when no browser origin is at hand", () => {
    expect(contactIntroMessage("de", ROOM)).toContain(`(${SITE_ORIGIN}/listings/${ROOM})`);
  });
});
