import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { ListingCard } from "@/components/listing-card";
import { LangProvider } from "@/hooks/use-lang";
import { translate } from "@/lib/i18n";
import { applyFavorite, type FavoriteRow } from "@/lib/favorites";
import type { Listing } from "@/lib/listings";

/**
 * The heart on a card: the Seoul board keeps a saved room in this browser, so a
 * tap saves it with no sign-in, a second tap takes it away, and the list survives
 * a reload.
 */

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, ...rest }: { children: React.ReactNode }) => (
    <a href="#room" {...rest}>
      {children}
    </a>
  ),
  useNavigate: () => vi.fn(),
}));

const room: Listing = {
  id: "3f1c2c9e-8f3a-4b1d-9f0e-6f1f2a7b8c9d",
  owner_id: "65061353-dd14-4a2e-a995-f7b397f2718f",
  owner_name: "Member",
  owner_verified: "none",
  owner_org: null,
  featured_until: null,
  title: "홍대입구 원룸",
  description: "Sunny room",
  city: "Mapo · Hongdae/Sinchon",
  district: "서교동",
  move_in: "2027-02-01",
  move_out: "2027-03-31",
  move_out_kind: "fixed",
  rent_warm: 650000,
  price_unit: "month",
  rent_kalt: null,
  deposit: 5000000,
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
  lat: 37.5546,
  lng: 126.9233,
  photos: [],
  created_at: "2026-12-10T00:00:00Z",
  translations: [],
};

function renderCard(listing: Listing = room) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <LangProvider>
        <ListingCard listing={listing} />
      </LangProvider>
    </QueryClientProvider>,
  );
}

describe("the saved-room list", () => {
  const rows: FavoriteRow[] = [{ listing_id: "room-b", created_at: "2026-12-09T10:00:00Z" }];

  it("puts a new save on top and never keeps a room twice", () => {
    const saved = applyFavorite(rows, "room-a", true, "2026-12-10T10:00:00Z");
    expect(saved.map((row) => row.listing_id)).toEqual(["room-a", "room-b"]);

    const again = applyFavorite(saved, "room-a", true, "2026-12-11T10:00:00Z");
    expect(again).toHaveLength(2);
    expect(again[0]).toEqual({ listing_id: "room-a", created_at: "2026-12-11T10:00:00Z" });
  });

  it("drops a room and leaves the rest in their order", () => {
    const two: FavoriteRow[] = [
      { listing_id: "room-a", created_at: "2026-12-10T10:00:00Z" },
      { listing_id: "room-b", created_at: "2026-12-09T10:00:00Z" },
    ];
    expect(applyFavorite(two, "room-a", false).map((row) => row.listing_id)).toEqual(["room-b"]);
    expect(applyFavorite(rows, "room-z", false)).toEqual(rows);
  });

  it("names the list in every language", () => {
    expect(translate("ko", "account.savedRooms")).toBe("찜한 방");
    expect(translate("en", "account.savedRooms")).toBe("Saved rooms");
    expect(translate("zh", "account.savedRooms")).toBe("已收藏房源");
    expect(translate("de", "account.savedRooms")).toBe("Merkliste");
    expect(translate("de", "favorite.save")).toBe("Merken");
  });
});

describe("the heart on a room card", () => {
  it("saves the room in this browser and unsaves it with the same heart", async () => {
    window.localStorage.clear();
    renderCard();

    fireEvent.click(await screen.findByRole("button", { name: /^Save room/ }));

    await waitFor(() =>
      expect(window.localStorage.getItem("zwi-kr.favorites") ?? "").toContain(room.id),
    );
    const saved = await screen.findByRole("button", { name: /^Remove from saved rooms/ });
    expect(saved).toHaveAttribute("aria-pressed", "true");
    // A saved room's heart is red, drawn as a filled heart and not the gold.
    const heart = saved.querySelector("svg");
    expect(heart).not.toBeNull();
    expect(heart).toHaveStyle({ color: "#ef4444" });
    expect(heart?.getAttribute("class") ?? "").toContain("fill-current");

    fireEvent.click(saved);
    await waitFor(() => expect(window.localStorage.getItem("zwi-kr.favorites")).toBe("[]"));
    await waitFor(() =>
      expect(screen.getByRole("button", { name: /^Save room/ })).toHaveAttribute(
        "aria-pressed",
        "false",
      ),
    );
  });
});
