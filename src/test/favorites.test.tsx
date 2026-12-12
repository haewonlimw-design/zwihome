import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { ListingCard } from "@/components/listing-card";
import { LangProvider } from "@/hooks/use-lang";
import { translate } from "@/lib/i18n";
import { applyFavorite, type FavoriteRow } from "@/lib/favorites";
import type { Listing } from "@/lib/listings";

/**
 * The heart on a card: a visitor is sent to the sign-up screen and comes back to
 * the same page, a member's tap writes one row of `listing_favorites`, and the
 * same tap again takes it away.
 */

const store = vi.hoisted(() => ({
  rows: [] as { user_id: string; listing_id: string; created_at: string }[],
  inserts: [] as { user_id: string; listing_id: string }[],
  deletes: [] as string[],
}));

const auth = vi.hoisted(() => ({ user: null as { id: string } | null }));
const navigate = vi.hoisted(() => vi.fn());

vi.mock("@/hooks/use-auth", () => ({
  useAuth: () => ({ user: auth.user, ready: true }),
  useIsAdmin: () => ({ isAdmin: false, loading: false }),
}));

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children }: { children: React.ReactNode }) => <a href="#room">{children}</a>,
  useNavigate: () => navigate,
}));

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: () => ({
      select: () => ({
        eq: (_column: string, userId: string) => ({
          order: () => ({
            limit: async () => ({
              data: store.rows
                .filter((row) => row.user_id === userId)
                .map((row) => ({ listing_id: row.listing_id, created_at: row.created_at })),
              error: null,
            }),
          }),
        }),
      }),
      insert: async (row: { user_id: string; listing_id: string }) => {
        store.inserts.push(row);
        const known = store.rows.some(
          (saved) => saved.user_id === row.user_id && saved.listing_id === row.listing_id,
        );
        if (!known) {
          store.rows.push({ ...row, created_at: new Date().toISOString() });
        }
        return { error: null };
      },
      delete: () => ({
        eq: () => ({
          eq: async (_column: string, listingId: string) => {
            store.deletes.push(listingId);
            store.rows = store.rows.filter((row) => row.listing_id !== listingId);
            return { error: null };
          },
        }),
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
  it("sends a visitor to sign up and back to the page they were on", async () => {
    auth.user = null;
    window.history.pushState({}, "", "/?city=Berlin");
    navigate.mockClear();
    renderCard();

    fireEvent.click(await screen.findByRole("button", { name: /^Save room/ }));

    expect(navigate).toHaveBeenCalledWith({
      to: "/auth",
      search: { mode: "signup", redirect: "/?city=Berlin" },
    });
    expect(store.inserts).toHaveLength(0);
  });

  it("saves the room for a member and unsaves it with the same heart", async () => {
    auth.user = { id: "user-1" };
    store.rows = [];
    store.inserts = [];
    store.deletes = [];
    renderCard();

    fireEvent.click(await screen.findByRole("button", { name: /^Save room/ }));

    await waitFor(() => expect(store.inserts).toHaveLength(1));
    expect(store.inserts[0]).toEqual({ user_id: "user-1", listing_id: room.id });
    const saved = await screen.findByRole("button", { name: /^Remove from saved rooms/ });
    expect(saved).toHaveAttribute("aria-pressed", "true");
    // A saved room's heart is red, drawn as a filled heart and not the gold.
    const heart = saved.querySelector("svg");
    expect(heart).not.toBeNull();
    expect(heart).toHaveStyle({ color: "#ef4444" });
    expect(heart?.getAttribute("class") ?? "").toContain("fill-current");

    fireEvent.click(saved);
    await waitFor(() => expect(store.deletes).toEqual([room.id]));
    await waitFor(() =>
      expect(screen.getByRole("button", { name: /^Save room/ })).toHaveAttribute(
        "aria-pressed",
        "false",
      ),
    );
  });
});
