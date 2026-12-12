import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { ListingCard } from "@/components/listing-card";
import { LangProvider } from "@/hooks/use-lang";
import type { Listing } from "@/lib/listings";

// The card is a link around its content; the router is not what this test checks.
vi.mock("@tanstack/react-router", () => ({
  Link: ({ children }: { children: React.ReactNode }) => <a href="#room">{children}</a>,
  useNavigate: () => vi.fn(),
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
  photos: [],
  created_at: "2026-12-10T00:00:00Z",
  translations: [],
};

function renderCard(listing: Listing) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <LangProvider>
        <ListingCard listing={listing} />
      </LangProvider>
    </QueryClientProvider>,
  );
}

describe("the room size on a card", () => {
  it("shows the floor area next to the room type", () => {
    renderCard(room);
    expect(screen.getByText("18㎡")).toBeInTheDocument();
  });

  it("leaves the figure out for a room posted without one", () => {
    renderCard({ ...room, size_sqm: null });
    expect(screen.queryByText(/㎡/)).toBeNull();
  });
});

describe("the original text on a card", () => {
  // jsdom reports an English browser, so the card reads in English and the
  // German original sits behind the toggle.
  const translated: Listing = {
    ...room,
    title: "Zimmer in Neukölln",
    language: "de",
    translations: [{ lang: "en", title: "Room in Neukölln", description: "Sunny room" }],
  };

  it("shows the translation and flips to the poster's own words", async () => {
    renderCard(translated);
    expect(screen.getByText("Room in Neukölln")).toBeInTheDocument();
    expect(screen.queryByText("Zimmer in Neukölln")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "View original" }));

    expect(await screen.findByText("Zimmer in Neukölln")).toBeInTheDocument();
    expect(screen.queryByText("Room in Neukölln")).toBeNull();
    expect(screen.getByRole("button", { name: "Show translation" })).toBeInTheDocument();
  });

  it("offers no toggle for a room that is already in the reader's language", () => {
    renderCard({ ...room, language: "en", translations: [] });
    expect(screen.queryByRole("button", { name: /View original|Show translation/ })).toBeNull();
  });
});
