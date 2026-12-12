import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Eye,
  Languages,
  Loader2,
  LogOut,
  MousePointerClick,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { VerificationCard } from "@/components/verification-card";
import { FavoriteButton } from "@/components/favorite-button";
import { FeaturedBoostPanel } from "@/components/featured-boost";
import { Button } from "@/components/ui/button";
import { useAuth, useIsAdmin } from "@/hooks/use-auth";
import { useLang } from "@/hooks/use-lang";
import { supabase } from "@/integrations/supabase/client";
import { translateListing } from "@/lib/ai.functions";
import { alertCriteriaSummary, alertToFilters, type Alert } from "@/lib/alerts";
import { locationLabel } from "@/lib/cities";
import { fetchAlertDeliveryState } from "@/lib/alerts.functions";
import { favoriteRoomsKey, useFavoriteIds } from "@/lib/favorites";
import { fetchFavoriteListings } from "@/lib/favorites.functions";
import { formatEuro, LANG_LABEL } from "@/lib/i18n";
import { isMoveOutKind } from "@/lib/filters";
import { formatDate, stayLabel } from "@/lib/listings";
import { setListingStatus } from "@/lib/listing-status";
import { priceUnitKey } from "@/lib/price-unit";

export const Route = createFileRoute("/account")({
  head: () => ({
    meta: [
      { title: "내 계정 — 쯔비홈" },
      { name: "description", content: "내 매물, 저장한 검색, 대화 목록." },
      { property: "og:title", content: "내 계정 — 쯔비홈" },
    ],
  }),
  component: AccountPage,
});

function AccountPage() {
  const { t } = useLang();
  const { user, ready } = useAuth();

  if (!ready) {
    return (
      <div className="mx-auto flex max-w-md items-center justify-center px-4 py-20 text-sm text-white/65">
        <Loader2 className="mr-2 size-4 animate-spin" aria-hidden="true" />
        {t("common.loading")}
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center text-white">
        <h1 className="text-xl font-semibold tracking-[-0.02em]">{t("account.loginTitle")}</h1>
        <p className="mt-2 text-sm text-white/65">{t("account.loginBody")}</p>
        <Button asChild className="mt-6 rounded-full">
          <Link to="/auth" search={{ redirect: "/account" }}>
            {t("header.signIn")}
          </Link>
        </Button>
      </div>
    );
  }

  return (
    <AccountBody
      userId={user.id}
      email={user.email ?? ""}
      emailAlerts={user.user_metadata?.["email_alerts"] === true}
    />
  );
}

type MyListing = {
  id: string;
  title: string;
  status: string;
  city: string;
  district: string;
  rent_warm: number;
  move_in: string;
  move_out: string | null;
  move_out_kind: string | null;
  /** Opens of the room; null on a database still without migration 0012. */
  view_count: number | null;
  /** Set only on proxy-posted rooms: the contact that replaced Zwi chat. */
  external_contact: string | null;
  /** How often a visitor took the outside contact; null without migration 0013. */
  contact_click_count: number | null;
  /** When the room's boost ends; null without migration 0018 or no boost. */
  featured_until: string | null;
  /** The language the post was written in, for the "own language only" badge. */
  language: string;
  /** True when the room is kept in its own language; null without migration 0021. */
  only_original_language: boolean | null;
};

type MyConversation = {
  id: string;
  listing_id: string;
  last_message_at: string;
  listings: { title: string } | null;
};

function AccountBody({
  userId,
  email,
  emailAlerts,
}: {
  userId: string;
  email: string;
  emailAlerts: boolean;
}) {
  const { lang, t } = useLang();
  const queryClient = useQueryClient();
  const [name, setName] = useState<string | null>(null);
  const [savingName, setSavingName] = useState(false);
  const [workingId, setWorkingId] = useState<string | null>(null);
  const [alertsOn, setAlertsOn] = useState(emailAlerts);
  const [savingAlerts, setSavingAlerts] = useState(false);

  const profile = useQuery({
    queryKey: ["profile", userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("display_name")
        .eq("id", userId)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const listings = useQuery({
    queryKey: ["my-listings", userId],
    queryFn: async () => {
      const columns = (extra: string) =>
        `id, title, status, city, district, rent_warm, move_in, move_out, move_out_kind, language${extra}`;
      const read = (extra: string) =>
        supabase
          .from("listings")
          .select(columns(extra))
          .eq("owner_id", userId)
          .order("created_at", { ascending: false });
      // Each counter is dropped on its own when its migration is not there yet,
      // so the list still loads: the counts are extra, the rooms are the page.
      let extra =
        ", view_count, contact_click_count, external_contact, featured_until, only_original_language";
      let { data, error } = await read(extra);
      if (error && /external_contact|contact_click_count/i.test(error.message)) {
        extra = extra.replace(", external_contact", "").replace(", contact_click_count", "");
        ({ data, error } = await read(extra));
      }
      // No migration 0012 yet: the list still loads, without a count.
      if (error && /view_count/i.test(error.message)) {
        extra = extra.replace(", view_count", "");
        ({ data, error } = await read(extra));
      }
      // No migration 0018 yet: no room is boosted.
      if (error && /featured_until/i.test(error.message)) {
        extra = extra.replace(", featured_until", "");
        ({ data, error } = await read(extra));
      }
      // No migration 0021 yet: no room carries the own-language badge.
      if (error && /only_original_language/i.test(error.message)) {
        extra = extra.replace(", only_original_language", "");
        ({ data, error } = await read(extra));
      }
      if (error) throw error;
      return data as unknown as MyListing[];
    },
  });

  const alerts = useQuery({
    queryKey: ["my-alerts", userId],
    queryFn: async () => {
      // `*` so a database without migration 0003 still returns the old columns.
      const { data, error } = await supabase
        .from("saved_alerts")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as unknown as Alert[];
    },
  });

  const delivery = useQuery({
    queryKey: ["alert-delivery"],
    queryFn: () => fetchAlertDeliveryState(),
    staleTime: 5 * 60_000,
  });

  // The saved rooms the member keeps: the rows are read here (so unsaving a
  // heart drops the row at once) and the rooms themselves come from the server.
  const savedIds = useFavoriteIds();
  const favoriteRooms = useQuery({
    queryKey: favoriteRoomsKey(userId),
    queryFn: () => fetchFavoriteListings(),
    staleTime: 30_000,
  });
  const savedRooms = (favoriteRooms.data ?? []).filter((room) => savedIds.has(room.id));

  const conversations = useQuery({
    queryKey: ["my-conversations", userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("conversations")
        .select("id, listing_id, last_message_at, listings(title)")
        .or(`owner_id.eq.${userId},renter_id.eq.${userId}`)
        .order("last_message_at", { ascending: false });
      if (error) throw error;
      return data as unknown as MyConversation[];
    },
  });

  const displayName = name ?? profile.data?.display_name ?? "";

  const saveName = async () => {
    const value = displayName.trim();
    if (value.length === 0) return;
    setSavingName(true);
    const { error } = await supabase
      .from("profiles")
      .update({ display_name: value.slice(0, 40), language: lang })
      .eq("id", userId);
    setSavingName(false);
    if (error) {
      toast.error(t("account.profileError"));
      return;
    }
    await queryClient.invalidateQueries({ queryKey: ["profile", userId] });
    toast.success(t("account.saved"));
  };

  const setStatus = async (id: string, status: "active" | "rented") => {
    setWorkingId(id);
    const { error } = await setListingStatus(id, status);
    setWorkingId(null);
    if (error) {
      toast.error(t("account.updateError"));
      return;
    }
    await queryClient.invalidateQueries({ queryKey: ["my-listings", userId] });
    await queryClient.invalidateQueries({ queryKey: ["listings"] });
    toast.success(t("account.updated"));
  };

  const removeListing = async (id: string) => {
    if (!window.confirm(t("account.deleteConfirm"))) return;
    setWorkingId(id);
    const { error } = await supabase.from("listings").delete().eq("id", id);
    setWorkingId(null);
    if (error) {
      toast.error(t("account.updateError"));
      return;
    }
    await queryClient.invalidateQueries({ queryKey: ["my-listings", userId] });
    await queryClient.invalidateQueries({ queryKey: ["listings"] });
    toast.success(t("account.deleted"));
  };

  const saveEmailAlerts = async (next: boolean) => {
    setAlertsOn(next);
    setSavingAlerts(true);
    const { error } = await supabase.auth.updateUser({
      data: {
        email_alerts: next,
        // The moment the consent was given or withdrawn, kept with the choice.
        email_alerts_at: new Date().toISOString(),
      },
    });
    setSavingAlerts(false);
    if (error) {
      setAlertsOn(!next);
      toast.error(t("account.updateError"));
      return;
    }
    toast.success(t("account.saved"));
  };

  const retranslate = async (id: string, force = false) => {
    setWorkingId(id);
    try {
      const result = await translateListing({ data: { id, force } });
      if (!result.ok) {
        toast.error(t("post.translateFailed"));
        return;
      }
      if (result.updated > 0) {
        toast.success(t("post.translated"));
      } else if (!force) {
        // Every language already has a translation. Whoever presses again is
        // the one who sees a wrong one, so the overwrite is offered, not done
        // behind their back.
        if (!window.confirm(t("account.retranslateOverwrite"))) {
          toast(t("account.retranslateDone"));
          return;
        }
        const overwritten = await translateListing({ data: { id, force: true } });
        const done = overwritten.ok && overwritten.updated > 0;
        toast[done ? "success" : "error"](done ? t("post.translated") : t("post.translateFailed"));
      }
      await queryClient.invalidateQueries({ queryKey: ["listings"] });
    } catch {
      toast.error(t("post.translateFailed"));
    } finally {
      setWorkingId(null);
    }
  };

  const removeAlert = async (id: string) => {
    const { error } = await supabase.from("saved_alerts").delete().eq("id", id);
    if (error) {
      toast.error(t("common.error"));
      return;
    }
    await queryClient.invalidateQueries({ queryKey: ["my-alerts", userId] });
    toast.success(t("account.alertRemoved"));
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    toast.success(t("auth.signedOut"));
  };

  const admin = useIsAdmin();

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 pb-28 py-6 text-white sm:px-6 md:pb-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">{t("account.title")}</h1>
          <p className="break-all text-sm text-white/65">{t("account.signedInAs", { email })}</p>
        </div>
        <div className="flex items-center gap-1">
          {admin.isAdmin && (
            <Button asChild variant="outline" size="sm">
              <Link to="/admin">{t("admin.title")}</Link>
            </Button>
          )}
          <Button variant="ghost" size="sm" className="h-10 sm:h-8" onClick={() => void signOut()}>
            <LogOut aria-hidden="true" />
            {t("auth.signOut")}
          </Button>
        </div>
      </div>

      <section className="space-y-3 rounded-2xl bg-card p-4 text-card-foreground shadow-card">
        <h2 className="font-display text-base font-semibold">{t("account.profile")}</h2>
        <label className="block space-y-1">
          <span className="text-sm font-medium text-muted-foreground">
            {t("account.displayName")}
          </span>
          <input
            className="field"
            maxLength={40}
            value={displayName}
            onChange={(event) => setName(event.target.value)}
          />
        </label>
        <Button
          size="sm"
          className="h-10 sm:h-8"
          onClick={() => void saveName()}
          disabled={savingName || displayName.trim() === ""}
        >
          {savingName && <Loader2 className="animate-spin" aria-hidden="true" />}
          {t("account.save")}
        </Button>
      </section>

      <VerificationCard userId={userId} />

      <FeaturedBoostPanel
        userId={userId}
        rooms={(listings.data ?? []).map((room) => ({
          id: room.id,
          title: room.title,
          featured_until: room.featured_until ?? null,
        }))}
      />

      <section className="space-y-2 rounded-2xl bg-card p-4 text-card-foreground shadow-card">
        <h2 className="font-display text-base font-semibold">{t("account.emailAlerts")}</h2>
        <label className="flex cursor-pointer items-start gap-2.5">
          <input
            type="checkbox"
            className="mt-0.5 size-4 shrink-0 accent-gold"
            checked={alertsOn}
            disabled={savingAlerts}
            onChange={(event) => void saveEmailAlerts(event.target.checked)}
          />
          <span className="space-y-1">
            <span className="block text-sm font-medium">{t("auth.emailAlerts")}</span>
            <span className="block text-xs leading-relaxed text-muted-foreground">
              {t("account.emailAlertsHint")}{" "}
              <Link to="/privacy" className="underline underline-offset-2 hover:text-foreground">
                {t("auth.emailAlertsPrivacy")}
              </Link>
            </span>
          </span>
        </label>
      </section>

      <section className="space-y-3 rounded-2xl bg-card p-4 text-card-foreground shadow-card">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-base font-semibold">{t("account.myListings")}</h2>
          <Button asChild size="sm" variant="outline" className="h-10 sm:h-8">
            <Link to="/post">
              <Plus aria-hidden="true" />
              {t("account.createListing")}
            </Link>
          </Button>
        </div>

        {listings.isPending ? (
          <p className="text-sm text-muted-foreground">{t("common.loading")}</p>
        ) : (listings.data ?? []).length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("account.noListings")}</p>
        ) : (
          <ul className="divide-y divide-border">
            {(listings.data ?? []).map((listing) => (
              <li
                key={listing.id}
                className="flex flex-col gap-2 py-3 sm:flex-row sm:flex-wrap sm:items-center"
              >
                <div className="w-full min-w-0 sm:flex-1">
                  <Link
                    to="/listings/$id"
                    params={{ id: listing.id }}
                    className="block truncate text-sm font-medium hover:underline"
                  >
                    {listing.title}
                  </Link>
                  <p className="text-sm text-muted-foreground">
                    {locationLabel(listing, lang)} · {formatEuro(listing.rent_warm)} ·{" "}
                    {stayLabel(
                      listing.move_in,
                      listing.move_out,
                      isMoveOutKind(listing.move_out_kind) ? listing.move_out_kind : undefined,
                      lang,
                    )}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-2 py-0.5 text-xs font-medium text-ink-soft">
                    <Eye className="size-3.5" strokeWidth={1.8} aria-hidden="true" />
                    {t(listing.view_count === 1 ? "detail.viewsOne" : "detail.views", {
                      n: listing.view_count ?? 0,
                    })}
                  </span>
                  {listing.external_contact && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-2 py-0.5 text-xs font-medium text-ink-soft">
                      <MousePointerClick
                        className="size-3.5"
                        strokeWidth={1.8}
                        aria-hidden="true"
                      />
                      {t(
                        listing.contact_click_count === 1 ? "contact.clicksOne" : "contact.clicks",
                        { n: listing.contact_click_count ?? 0 },
                      )}
                    </span>
                  )}
                  <span className="rounded-full bg-secondary px-2 py-0.5 text-xs font-medium">
                    {listing.status === "active"
                      ? t("account.statusActive")
                      : listing.status === "rented"
                        ? t("account.statusRented")
                        : listing.status === "expired"
                          ? t("account.statusExpired")
                          : t("account.statusHidden")}
                  </span>
                  {listing.only_original_language === true && (
                    <span
                      className="rounded-full bg-secondary px-2 py-0.5 text-xs font-medium text-ink-soft"
                      title={t("post.fieldOnlyOriginal")}
                    >
                      {t("account.onlyOriginalBadge", {
                        lang:
                          LANG_LABEL[listing.language as keyof typeof LANG_LABEL] ??
                          listing.language.toUpperCase(),
                      })}
                    </span>
                  )}
                  <div className="flex items-center gap-1">
                    <Button
                      asChild
                      size="icon"
                      variant="ghost"
                      aria-label={t("listing.edit")}
                      title={t("listing.edit")}
                    >
                      <Link to="/listings/$id/edit" params={{ id: listing.id }}>
                        <Pencil className="size-4" aria-hidden="true" />
                      </Link>
                    </Button>
                    {listing.status === "active" ? (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-10 sm:h-8"
                        disabled={workingId === listing.id}
                        onClick={() => void setStatus(listing.id, "rented")}
                      >
                        {t("account.markRented")}
                      </Button>
                    ) : listing.status === "rented" ? (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-10 sm:h-8"
                        disabled={workingId === listing.id}
                        onClick={() => void setStatus(listing.id, "active")}
                      >
                        {t("account.markActive")}
                      </Button>
                    ) : null}
                    {listing.only_original_language !== true && (
                      <Button
                        size="icon"
                        variant="ghost"
                        aria-label={t("account.retranslate")}
                        title={t("account.retranslate")}
                        disabled={workingId === listing.id}
                        onClick={() => void retranslate(listing.id)}
                      >
                        <Languages className="size-4" aria-hidden="true" />
                      </Button>
                    )}
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label={t("account.delete")}
                      disabled={workingId === listing.id}
                      onClick={() => void removeListing(listing.id)}
                    >
                      <Trash2 className="size-4" aria-hidden="true" />
                    </Button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="space-y-3 rounded-2xl bg-card p-4 text-card-foreground shadow-card">
        <h2 className="font-display text-base font-semibold">{t("account.savedRooms")}</h2>
        {favoriteRooms.isPending ? (
          <p className="text-sm text-muted-foreground">{t("common.loading")}</p>
        ) : savedRooms.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("account.noSavedRooms")}</p>
        ) : (
          <ul className="divide-y divide-border">
            {savedRooms.map((room) => (
              <li
                key={room.id}
                className="flex flex-col gap-2 py-2.5 sm:flex-row sm:flex-wrap sm:items-center"
              >
                <div className="w-full min-w-0 sm:flex-1">
                  <Link
                    to="/listings/$id"
                    params={{ id: room.id }}
                    className="block truncate text-sm font-medium hover:underline"
                  >
                    {room.title}
                  </Link>
                  <p className="text-sm text-muted-foreground">
                    {locationLabel(room, lang)} · {formatEuro(room.rent_warm)}
                    {t(priceUnitKey(room.price_unit))} ·{" "}
                    {stayLabel(room.move_in, room.move_out, room.move_out_kind, lang)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {room.status !== "active" && (
                    <span className="rounded-full bg-secondary px-2 py-0.5 text-xs font-medium">
                      {room.status === "rented"
                        ? t("account.statusRented")
                        : room.status === "expired"
                          ? t("account.statusExpired")
                          : t("account.statusHidden")}
                    </span>
                  )}
                  <FavoriteButton listingId={room.id} variant="ghost" />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="space-y-3 rounded-2xl bg-card p-4 text-card-foreground shadow-card">
        <h2 className="font-display text-base font-semibold">{t("account.messages")}</h2>
        {conversations.isPending ? (
          <p className="text-sm text-muted-foreground">{t("common.loading")}</p>
        ) : (conversations.data ?? []).length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("account.noMessages")}</p>
        ) : (
          <ul className="divide-y divide-border">
            {(conversations.data ?? []).map((conversation) => (
              <li
                key={conversation.id}
                className="flex flex-col gap-2 py-2.5 sm:flex-row sm:items-center"
              >
                <div className="w-full min-w-0 sm:flex-1">
                  <Link
                    to="/messages/$id"
                    params={{ id: conversation.id }}
                    className="block truncate text-sm font-medium hover:underline"
                  >
                    {conversation.listings?.title ?? t("thread.title")}
                  </Link>
                  <p className="text-sm text-muted-foreground">
                    {formatDate(conversation.last_message_at.slice(0, 10), lang)}
                  </p>
                </div>
                <Button
                  asChild
                  size="sm"
                  variant="ghost"
                  className="h-10 self-start sm:h-8 sm:self-auto"
                >
                  <Link to="/messages/$id" params={{ id: conversation.id }}>
                    {t("account.view")}
                  </Link>
                </Button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="space-y-3 rounded-2xl bg-card p-4 text-card-foreground shadow-card">
        <h2 className="font-display text-base font-semibold">{t("account.alerts")}</h2>
        <p className="-mt-1 text-sm text-muted-foreground">
          {delivery.data
            ? delivery.data.enabled
              ? t("account.alertsActive")
              : t("account.alertsPreparing")
            : null}
        </p>
        {alerts.isPending ? (
          <p className="text-sm text-muted-foreground">{t("common.loading")}</p>
        ) : (alerts.data ?? []).length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("account.noAlerts")}</p>
        ) : (
          <ul className="divide-y divide-border">
            {(alerts.data ?? []).map((alert) => (
              <li
                key={alert.id}
                className="flex flex-col gap-2 py-2.5 sm:flex-row sm:flex-wrap sm:items-center"
              >
                <div className="w-full min-w-0 sm:flex-1">
                  <p className="text-sm">{alertCriteriaSummary(alert, lang)}</p>
                  <Link
                    to="/"
                    search={alertToFilters(alert)}
                    className="text-sm underline underline-offset-2 hover:text-foreground"
                  >
                    {t("account.alertSearch")}
                  </Link>
                </div>
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-10 self-start sm:h-8 sm:self-auto"
                  aria-label={t("account.deleteAlert")}
                  onClick={() => void removeAlert(alert.id)}
                >
                  <Trash2 className="size-4" aria-hidden="true" />
                  {t("account.deleteAlert")}
                </Button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
