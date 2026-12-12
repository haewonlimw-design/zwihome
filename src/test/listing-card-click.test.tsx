import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { ListingCard } from "@/components/listing-card";
import { LangProvider } from "@/hooks/use-lang";
import type { Listing } from "@/lib/listings";

/**
 * The card's photo sits on top of the card's own link. A tap on the picture has
 * to open the room like a tap on the price does, so the photo layer must let
 * the press through (`pointer-events-none`) while the heart above it stays
 * tappable. jsdom has no hit-testing, so this test reads the rule the browser
 * applies; the real tap is checked against the live site.
 */

vi.mock("@/hooks/use-auth", () => ({
  useAuth: () => ({ user: null, ready: true }),
  useIsAdmin: () => ({ isAdmin: false, loading: false }),
}));

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, ...rest }: { children: React.ReactNode }) => (
    <a href="#room" {...rest}>
      {children}
    </a>
  ),
  useNavigate: () => vi.fn(),
}));

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: () => ({
      select: () => ({
        eq: () => ({ order: () => ({ limit: async () => ({ data: [], error: null }) }) }),
      }),
    }),
  },
}));

const room: Listing = {
  id: "3f1c2c9e-8f3a-4b1d-9f0e-6f1f2a7b8c9d",
  owner_id: "65061353-dd14-4a2e-a995-f7b397f2718f",
  owner_name: "Member",
  owner_verified: "none",
  owner_org: null,
  featured_until: null,
  title: "Room in Neukölln",
  description: "Sunny room",
  city: "Berlin",
  district: "Neukölln",
  move_in: "2027-02-01",
  move_out: "2027-03-31",
  move_out_kind: "fixed",
  rent_warm: 650,
  price_unit: "month",
  rent_kalt: null,
  deposit: 900,
  size_sqm: 18,
  external_contact: null,
  anmeldung: "yes",
  furnished: true,
  room_type: "wg",
  language: "en",
  visibility: "all",
  only_original_language: false,
  status: "active",
  view_count: 0,
  contact_click_count: 0,
  favorite_count: 0,
  lat: 52.48,
  lng: 13.44,
  photos: ["https://example.test/room.jpg"],
  created_at: "2026-12-10T00:00:00Z",
  translations: [],
};

/** The pointer-events a browser would apply to an element: the nearest rule wins. */
function effectivePointerEvents(element: Element): "none" | "auto" {
  for (let node: Element | null = element; node; node = node.parentElement) {
    const className = node.getAttribute("class") ?? "";
    if (/(^|\s)pointer-events-none(\s|$)/.test(className)) return "none";
    if (/(^|\s)pointer-events-auto(\s|$)/.test(className)) return "auto";
  }
  return "auto";
}

function renderCard() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const view = render(
    <QueryClientProvider client={client}>
      <LangProvider>
        <ListingCard listing={room} />
      </LangProvider>
    </QueryClientProvider>,
  );
  return view.container;
}

describe("tapping a room card", () => {
  it("lets a press on the photo reach the card's own link", () => {
    const container = renderCard();
    const photo = container.querySelector("img");
    expect(photo).not.toBeNull();

    // The photo layer is drawn above the card's link; without this rule it ate
    // every tap on the picture — 44% of a phone card.
    expect(effectivePointerEvents(photo!)).toBe("none");
  });

  it("keeps one link across the whole card, so every line opens the room", () => {
    const container = renderCard();
    const links = container.querySelectorAll("a[href='#room']");
    expect(links).toHaveLength(1);
    const cardLink = links[0]!;
    expect(cardLink.getAttribute("class")).toContain("absolute inset-0");
    expect(cardLink.getAttribute("aria-label")).toContain("Room in Neukölln");
  });

  it("keeps the heart tappable on top of that link", () => {
    const container = renderCard();
    const heart = screen.getByRole("button", { name: /save/i });
    expect(effectivePointerEvents(heart)).toBe("auto");

    // The heart lives above the card, not inside the photo layer that now
    // ignores presses.
    const photo = container.querySelector("img")!;
    expect(photo.closest("div")?.contains(heart)).toBe(false);
    expect(heart.closest(".z-10")).not.toBeNull();
  });
});
