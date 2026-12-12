import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { FavoriteButton } from "@/components/favorite-button";
import { ListingCard } from "@/components/listing-card";
import { LangProvider } from "@/hooks/use-lang";
import type { Listing } from "@/lib/listings";

/**
 * How many members saved a room is public: the count lives on the listing, so
 * a visitor who is not signed in sees it on the board and on the room page,
 * while `listing_favorites` keeps who saved what to the member themselves.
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

describe("the favourite count", () => {
  it("shows the room's saves to a visitor who is not signed in", async () => {
    renderCard({ ...room, favorite_count: 3 });
    expect(await screen.findByText("3")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Saves: 3/ })).toBeInTheDocument();
  });

  it("leaves an unsaved room's heart a clean circle", () => {
    renderCard({ ...room, favorite_count: 0 });
    expect(screen.queryByText("0")).not.toBeInTheDocument();
  });

  it("shows a zero on the room page, where the number always reads", () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={client}>
        <LangProvider>
          <FavoriteButton listingId={room.id} count={0} />
        </LangProvider>
      </QueryClientProvider>,
    );
    expect(screen.getByText("0")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Saves: 0/ })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
  });
});
