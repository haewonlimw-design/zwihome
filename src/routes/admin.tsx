import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Ban,
  ExternalLink,
  Eye,
  EyeOff,
  Link2,
  Languages,
  Loader2,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Star,
  TrendingUp,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { AdminMembers } from "@/components/admin-members";
import { AdminTransferDialog } from "@/components/admin-transfer-dialog";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth, useIsAdmin } from "@/hooks/use-auth";
import { useLang } from "@/hooks/use-lang";
import { supabase } from "@/integrations/supabase/client";
import { translateForAdmin } from "@/lib/ai.functions";
import { locationLabel } from "@/lib/cities";
import { FEATURED_DAYS, adminSetFeatured, boostEndLabel, isFeatured } from "@/lib/featured";
import { LANG_LOCALE, formatEuro, type Lang } from "@/lib/i18n";
import { isMoveOutKind } from "@/lib/filters";
import { formatDate, stayLabel } from "@/lib/listings";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [{ title: "운영 관리자 — 쯔비홈" }, { name: "robots", content: "noindex" }],
  }),
  component: AdminPage,
});

function AdminPage() {
  const { t } = useLang();
  const { user, ready } = useAuth();
  const { isAdmin, loading } = useIsAdmin();

  if (!ready || loading) {
    return (
      <div className="mx-auto flex max-w-md items-center justify-center px-4 py-20 text-sm text-white/65">
        <Loader2 className="mr-2 size-4 animate-spin" aria-hidden="true" />
        {t("common.loading")}
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <ShieldAlert className="mx-auto size-8 text-white/55" aria-hidden="true" />
        <h1 className="mt-3 font-display text-xl font-semibold text-white">
          {t("admin.deniedTitle")}
        </h1>
        <p className="mt-2 text-sm text-white/65">{t("admin.deniedBody")}</p>
        <Button asChild className="mt-6">
          <Link to="/auth" search={{ redirect: "/admin" }}>
            {t("admin.signIn")}
          </Link>
        </Button>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <ShieldAlert className="mx-auto size-8 text-white/55" aria-hidden="true" />
        <h1 className="mt-3 font-display text-xl font-semibold text-white">
          {t("admin.deniedTitle")}
        </h1>
        <p className="mt-2 text-sm text-white/65">{t("admin.deniedBody")}</p>
        <Button asChild variant="outline" className="mt-6">
          <Link to="/">{t("admin.backHome")}</Link>
        </Button>
      </div>
    );
  }

  return <Dashboard email={user.email ?? ""} />;
}

/** One labelled figure on the numbers tab. */
function Stat({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="rounded-xl border border-border bg-card px-3 py-2.5">
      <p className="text-[11px] leading-tight text-muted-foreground">{label}</p>
      <p className="font-display text-xl font-semibold leading-tight">{value}</p>
    </div>
  );
}

type Person = { display_name: string } | null;

type AdminReport = {
  id: string;
  reason: string;
  status: string;
  created_at: string;
  reporter_id: string;
  listing_id: string | null;
  message_id: string | null;
  profiles: Person;
  listings: {
    id: string;
    title: string;
    description: string;
    status: string;
    district: string;
    owner_id: string;
  } | null;
  messages: {
    id: string;
    body: string;
    sender_id: string;
    flagged_terms: string[] | null;
    profiles: Person;
  } | null;
};

type AdminFlagged = {
  id: string;
  body: string;
  created_at: string;
  flagged_terms: string[] | null;
  sender_id: string;
  profiles: Person;
  conversations: {
    id: string;
    listing_id: string;
    listings: { id: string; title: string; status: string; owner_id: string } | null;
  } | null;
};

type AdminListing = {
  id: string;
  title: string;
  city: string;
  district: string;
  rent_warm: number;
  move_in: string;
  move_out: string | null;
  move_out_kind: string | null;
  status: string;
  report_count: number;
  created_at: string;
  owner_id: string;
  external_contact: string | null;
  view_count: number | null;
  contact_click_count: number | null;
  /** When the room's boost ends; null without migration 0018 or no boost. */
  featured_until: string | null;
  profiles: Person;
};

type Totals = {
  listings_total: number;
  listings_active: number;
  listings_expired: number;
  conversations_total: number;
  conversations_active: number;
  messages_total: number;
  messages_flagged: number;
  reports_open: number;
  alerts_total: number;
  visitors_28d: number;
  signups_total: number;
};

type DailyRow = {
  day: string;
  visitors: number;
  signups: number;
  alerts: number;
  listings: number;
};

/** Admin tabs: two wide buttons per row on a phone, one row from sm up. */
const TAB_TRIGGER_CLASS =
  "min-h-10 w-full min-w-0 px-2 py-2 text-xs leading-tight sm:w-auto sm:px-3 sm:text-sm";

const VALIDATION_VISITORS = 500;
const VALIDATION_ALERTS = 50;

function Dashboard({ email }: { email: string }) {
  const { t, lang } = useLang();
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState<
    "all" | "active" | "rented" | "hidden" | "expired"
  >("all");
  const [selected, setSelected] = useState<string[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);

  const reports = useQuery({
    queryKey: ["admin", "reports"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("reports")
        .select(
          "id, reason, status, created_at, reporter_id, listing_id, message_id, profiles!reports_reporter_id_fkey(display_name), listings(id, title, description, status, district, owner_id), messages(id, body, sender_id, flagged_terms, profiles!messages_sender_id_fkey(display_name))",
        )
        .eq("status", "open")
        .order("created_at", { ascending: false })
        .limit(100);
      if (error) throw error;
      return (data ?? []) as unknown as AdminReport[];
    },
  });

  const flagged = useQuery({
    queryKey: ["admin", "flagged"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("messages")
        .select(
          "id, body, created_at, flagged_terms, sender_id, profiles!messages_sender_id_fkey(display_name), conversations(id, listing_id, listings(id, title, status, owner_id))",
        )
        .eq("flagged", true)
        .order("created_at", { ascending: false })
        .limit(60);
      if (error) throw error;
      return (data ?? []) as unknown as AdminFlagged[];
    },
  });

  const listings = useQuery({
    queryKey: ["admin", "listings"],
    queryFn: async () => {
      const base =
        "id, title, city, district, rent_warm, move_in, move_out, status, report_count, created_at, owner_id, external_contact, profiles!listings_owner_id_fkey(display_name)";
      const run = (columns: string) =>
        supabase
          .from("listings")
          .select(columns)
          .order("created_at", { ascending: false })
          .limit(300);
      let result = await run(`${base}, view_count, contact_click_count, featured_until`);
      // Before migrations 0012/0013/0018 the counters and the boost do not
      // exist; the list still works, each room just reads as never seen, never
      // contacted and never boosted.
      if (result.error) {
        result = await run(base);
      }
      if (result.error) throw result.error;
      return (result.data ?? []) as unknown as AdminListing[];
    },
  });

  const totals = useQuery({
    queryKey: ["admin", "totals"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("admin_totals");
      if (error) throw error;
      return ((data ?? []) as Totals[])[0] ?? null;
    },
  });

  const daily = useQuery({
    queryKey: ["admin", "daily"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("admin_daily_metrics");
      if (error) throw error;
      return (data ?? []) as DailyRow[];
    },
  });

  const today = new Date().toISOString().slice(0, 10);
  const isExpired = (listing: AdminListing) =>
    listing.status === "expired" ||
    (listing.status === "active" && listing.move_out !== null && listing.move_out < today);

  const visibleListings = (listings.data ?? []).filter((row) => {
    if (statusFilter === "all") return true;
    if (statusFilter === "expired") return isExpired(row);
    return row.status === statusFilter;
  });

  const todayRow = daily.data?.[0];

  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: ["admin"] });
  };

  const act = async (
    work: PromiseLike<{ error: { message: string } | null }>,
    success: string,
  ): Promise<boolean> => {
    const { error } = await work;
    if (error) {
      toast.error(t("admin.actionError"));
      return false;
    }
    toast.success(success);
    await refresh();
    return true;
  };

  const dismissReport = async (id: string) => {
    setBusyId(id);
    await act(
      supabase.from("reports").update({ status: "approved" }).eq("id", id),
      t("admin.dismissed"),
    );
    setBusyId(null);
  };

  const hideListing = async (listingId: string, reportId?: string) => {
    setBusyId(reportId ?? listingId);
    const ok = await act(
      supabase.from("listings").update({ status: "hidden" }).eq("id", listingId),
      t("admin.hidden"),
    );
    if (ok && reportId) {
      await supabase.from("reports").update({ status: "hidden" }).eq("id", reportId);
      await refresh();
    }
    setBusyId(null);
  };

  const banUser = async (
    userId: string,
    name: string,
    reportId?: string,
    listingId?: string | null,
  ) => {
    setBusyId(reportId ?? userId);
    // Insert, and treat "already banned" as done: the operator asked for the end state.
    let ok = false;
    const { error } = await supabase
      .from("banned_users")
      .insert({ user_id: userId, reason: reportId ? `report:${reportId}` : "fraud" });
    if (error && error.code !== "23505") {
      toast.error(t("admin.actionError"));
    } else {
      toast.success(t("admin.banned", { name }));
      ok = true;
    }
    if (ok && reportId) {
      await supabase.from("reports").update({ status: "banned" }).eq("id", reportId);
    }
    if (ok && listingId) {
      await supabase.from("listings").update({ status: "hidden" }).eq("id", listingId);
    }
    if (ok) await refresh();
    setBusyId(null);
  };

  const setListingStatus = async (id: string, status: "active" | "hidden" | "expired") => {
    setBusyId(id);
    const message =
      status === "hidden"
        ? t("admin.hidden")
        : status === "expired"
          ? t("admin.expired")
          : t("admin.relisted");
    await act(supabase.from("listings").update({ status }).eq("id", id), message);
    setBusyId(null);
  };

  const bulkStatus = async (status: "hidden" | "expired") => {
    if (selected.length === 0) return;
    const message = status === "hidden" ? t("admin.hidden") : t("admin.expired");
    const ok = await act(supabase.from("listings").update({ status }).in("id", selected), message);
    if (ok) setSelected([]);
  };

  const toggleSelected = (id: string) =>
    setSelected((current) =>
      current.includes(id) ? current.filter((x) => x !== id) : [...current, id],
    );

  /** The operator's boost switch: 7 days on, or off. */
  const toggleFeatured = async (listing: AdminListing) => {
    const boosted = isFeatured(listing);
    setBusyId(listing.id);
    const ok = await adminSetFeatured(listing.id, boosted ? 0 : FEATURED_DAYS);
    setBusyId(null);
    if (!ok) {
      toast.error(t("common.error"));
      return;
    }
    await refresh();
    toast.success(boosted ? t("admin.featuredOff") : t("admin.featuredOn"));
  };

  const when = (iso: string) =>
    new Date(iso).toLocaleString(lang === "ko" ? "ko-KR" : lang === "zh" ? "zh-CN" : "en-GB", {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });

  const failed =
    reports.isError || flagged.isError || listings.isError || totals.isError || daily.isError;

  return (
    <div className="mx-auto max-w-5xl space-y-4 px-4 py-6 sm:px-6">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-white">
            {t("admin.title")}
          </h1>
          <p className="text-xs text-white/60">{t("admin.subtitle")}</p>
          <p className="text-[11px] text-white/45">{email}</p>
        </div>
        <Button
          variant="ghost"
          size="sm"
          className="text-white/75 hover:bg-white/10 hover:text-white"
          onClick={() => void refresh()}
        >
          <RefreshCw aria-hidden="true" />
          {t("common.retry")}
        </Button>
      </div>

      {failed && (
        <p className="rounded-xl border border-destructive/40 bg-danger-soft px-3 py-2 text-sm">
          {t("admin.loadError")}
        </p>
      )}

      <Tabs defaultValue="reports">
        <TabsList className="grid h-auto w-full grid-cols-2 gap-1.5 p-1.5 sm:flex sm:flex-wrap sm:justify-start sm:gap-1">
          <TabsTrigger value="reports" className={TAB_TRIGGER_CLASS}>
            🚨 {t("admin.tabReports")}
            {(reports.data ?? []).length > 0 && (
              <span className="ml-1 rounded-full bg-primary px-1.5 text-[10px] text-primary-foreground">
                {(reports.data ?? []).length}
              </span>
            )}
          </TabsTrigger>
          <TabsTrigger value="fraud" className={TAB_TRIGGER_CLASS}>
            ⚠️ {t("admin.tabFraud")}
          </TabsTrigger>
          <TabsTrigger value="listings" className={TAB_TRIGGER_CLASS}>
            🏠 {t("admin.tabListings")}
          </TabsTrigger>
          <TabsTrigger value="metrics" className={TAB_TRIGGER_CLASS}>
            📊 {t("admin.tabMetrics")}
          </TabsTrigger>
        </TabsList>

        {/* 1) Reports queue */}
        <TabsContent value="reports" className="space-y-3">
          {reports.isPending ? (
            <p className="text-sm text-white/60">{t("common.loading")}</p>
          ) : (reports.data ?? []).length === 0 ? (
            <p className="text-sm text-white/60">{t("admin.emptyReports")}</p>
          ) : (
            (reports.data ?? []).map((report) => {
              const isMessage = Boolean(report.message_id);
              const listing = report.listings;
              const original = isMessage
                ? (report.messages?.body ?? "")
                : listing?.description || listing?.title || "";
              const heading = isMessage ? t("admin.reportMessage") : t("admin.reportListing");
              const title = listing?.title ?? report.messages?.body.slice(0, 60) ?? "";
              const targetUserId = isMessage ? report.messages?.sender_id : listing?.owner_id;
              const targetName = isMessage ? report.messages?.profiles?.display_name : undefined;
              return (
                <article
                  key={report.id}
                  className="space-y-2 rounded-2xl border border-border bg-card p-3"
                >
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="rounded-full bg-secondary px-2 py-0.5 font-medium">
                      {heading}
                    </span>
                    <span className="text-muted-foreground">
                      {t("admin.reporter", {
                        name: report.profiles?.display_name ?? t("chat.member"),
                      })}
                    </span>
                    <span className="text-muted-foreground">{when(report.created_at)}</span>
                    {listing && (
                      <Link
                        to="/listings/$id"
                        params={{ id: listing.id }}
                        className="truncate underline-offset-2 hover:underline"
                      >
                        {title}
                      </Link>
                    )}
                  </div>

                  <p className="text-sm">
                    <span className="text-muted-foreground">{t("admin.reason")}: </span>
                    {report.reason}
                  </p>

                  {original.length > 0 && <SideBySide original={original} target={lang} />}

                  <div className="flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={busyId === report.id}
                      onClick={() => void dismissReport(report.id)}
                    >
                      <ShieldCheck aria-hidden="true" />
                      {t("admin.dismiss")}
                    </Button>
                    {listing && (
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={busyId === report.id}
                        onClick={() => void hideListing(listing.id, report.id)}
                      >
                        <EyeOff aria-hidden="true" />
                        {t("admin.hide")}
                      </Button>
                    )}
                    {targetUserId && (
                      <Button
                        size="sm"
                        variant="destructive"
                        disabled={busyId === report.id}
                        onClick={() =>
                          void banUser(
                            targetUserId,
                            targetName ?? t("chat.member"),
                            report.id,
                            listing?.id ?? null,
                          )
                        }
                      >
                        <Ban aria-hidden="true" />
                        {t("admin.ban")}
                      </Button>
                    )}
                  </div>
                </article>
              );
            })
          )}
        </TabsContent>

        {/* 2) Flagged fraud messages */}
        <TabsContent value="fraud" className="space-y-3">
          {flagged.isPending ? (
            <p className="text-sm text-white/60">{t("common.loading")}</p>
          ) : (flagged.data ?? []).length === 0 ? (
            <p className="text-sm text-white/60">{t("admin.emptyFlagged")}</p>
          ) : (
            (flagged.data ?? []).map((row) => {
              const listing = row.conversations?.listings ?? null;
              const sender = row.profiles?.display_name ?? t("chat.member");
              return (
                <article
                  key={row.id}
                  className="space-y-2 rounded-2xl border border-destructive/40 bg-card p-3"
                >
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="rounded-full bg-danger-soft px-2 py-0.5 font-medium">
                      {t("admin.flaggedWords")}
                    </span>
                    <span className="text-muted-foreground">
                      {t("admin.sender", { name: sender })}
                    </span>
                    <span className="text-muted-foreground">{when(row.created_at)}</span>
                    {listing && (
                      <Link
                        to="/listings/$id"
                        params={{ id: listing.id }}
                        className="truncate underline-offset-2 hover:underline"
                      >
                        {listing.title}
                      </Link>
                    )}
                  </div>
                  <p className="whitespace-pre-line break-words rounded-lg bg-secondary px-2.5 py-2 text-sm">
                    {row.body}
                  </p>
                  {(row.flagged_terms ?? []).length > 0 && (
                    <p className="text-[11px] text-muted-foreground">
                      {t("chat.flaggedTerms", { terms: (row.flagged_terms ?? []).join(", ") })}
                    </p>
                  )}
                  <div className="flex flex-wrap gap-2">
                    {listing && (
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={busyId === row.id}
                        onClick={() => void hideListing(listing.id)}
                      >
                        <EyeOff aria-hidden="true" />
                        {t("admin.hide")}
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="destructive"
                      disabled={busyId === row.id}
                      onClick={() =>
                        void banUser(row.sender_id, sender, undefined, listing?.id ?? null)
                      }
                    >
                      <Ban aria-hidden="true" />
                      {t("admin.ban")}
                    </Button>
                  </div>
                </article>
              );
            })
          )}
        </TabsContent>

        {/* 3) Listings manager */}
        <TabsContent value="listings" className="space-y-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {(["all", "active", "rented", "hidden", "expired"] as const).map((key) => (
              <Button
                key={key}
                size="sm"
                variant={statusFilter === key ? "default" : "outline"}
                onClick={() => setStatusFilter(key)}
              >
                {key === "all"
                  ? t("admin.statusAll")
                  : key === "active"
                    ? t("admin.statusActive")
                    : key === "rented"
                      ? t("admin.statusRented")
                      : key === "hidden"
                        ? t("admin.statusHidden")
                        : t("admin.statusExpired")}
              </Button>
            ))}
            <span className="ml-auto text-xs text-white/60">
              {t("admin.selected", { n: selected.length })}
            </span>
          </div>

          {selected.length > 0 && (
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="outline" onClick={() => void bulkStatus("hidden")}>
                <EyeOff aria-hidden="true" />
                {t("admin.bulkHide")}
              </Button>
              <Button size="sm" variant="outline" onClick={() => void bulkStatus("expired")}>
                {t("admin.bulkExpire")}
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setSelected([])}>
                {t("admin.clearSelection")}
              </Button>
            </div>
          )}

          {listings.isPending ? (
            <p className="text-sm text-white/60">{t("common.loading")}</p>
          ) : visibleListings.length === 0 ? (
            <p className="text-sm text-white/60">{t("admin.emptyListings")}</p>
          ) : (
            <ul className="divide-y divide-border rounded-2xl border border-border bg-card">
              {visibleListings.map((listing) => {
                const expired = isExpired(listing);
                return (
                  <li key={listing.id} className="flex flex-wrap items-center gap-2 px-3 py-2.5">
                    <input
                      type="checkbox"
                      className="size-4"
                      checked={selected.includes(listing.id)}
                      onChange={() => toggleSelected(listing.id)}
                      aria-label={listing.title}
                    />
                    <div className="min-w-0 flex-1">
                      <Link
                        to="/listings/$id"
                        params={{ id: listing.id }}
                        className="truncate text-sm font-medium hover:underline"
                      >
                        {listing.title}
                      </Link>
                      <p className="text-xs text-muted-foreground">
                        {listing.profiles?.display_name ?? t("chat.member")} ·{" "}
                        {locationLabel(listing, lang)} · {formatEuro(listing.rent_warm)} ·{" "}
                        {stayLabel(
                          listing.move_in,
                          listing.move_out,
                          isMoveOutKind(listing.move_out_kind) ? listing.move_out_kind : undefined,
                          lang,
                        )}
                        {listing.report_count > 0 && ` · ⚑ ${listing.report_count}`}
                      </p>
                      <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-muted-foreground">
                        <span className="inline-flex items-center gap-1">
                          <Eye className="size-3 shrink-0" aria-hidden="true" />
                          {t(listing.view_count === 1 ? "detail.viewsOne" : "detail.views", {
                            n: listing.view_count ?? 0,
                          })}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1">
                          <Link2 className="size-3 shrink-0" aria-hidden="true" />
                          {t(
                            listing.contact_click_count === 1
                              ? "contact.clicksOne"
                              : "contact.clicks",
                            { n: listing.contact_click_count ?? 0 },
                          )}
                        </span>
                      </p>
                      {listing.external_contact && (
                        <p className="mt-0.5 flex items-center gap-1 text-[11px] text-muted-foreground">
                          <ExternalLink className="size-3 shrink-0" aria-hidden="true" />
                          <span className="truncate">{listing.external_contact}</span>
                        </p>
                      )}
                    </div>
                    <span
                      className={
                        expired
                          ? "rounded-full bg-danger-soft px-2 py-0.5 text-[11px] font-medium"
                          : "rounded-full bg-secondary px-2 py-0.5 text-[11px] font-medium"
                      }
                    >
                      {expired
                        ? t("admin.statusExpired")
                        : listing.status === "active"
                          ? t("admin.statusActive")
                          : listing.status === "rented"
                            ? t("admin.statusRented")
                            : t("admin.statusHidden")}
                    </span>
                    {isFeatured(listing) && listing.featured_until && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-gold-soft px-2 py-0.5 text-[11px] font-semibold text-ink">
                        <Star
                          className="size-3 fill-current text-gold"
                          strokeWidth={1.5}
                          aria-hidden="true"
                        />
                        {t("launch.featuredUntil", {
                          date: boostEndLabel(listing.featured_until, lang),
                        })}
                      </span>
                    )}
                    <div className="flex flex-wrap items-center gap-1">
                      <AdminTransferDialog
                        listing={{
                          id: listing.id,
                          title: listing.title,
                          ownerId: listing.owner_id,
                          ownerName: listing.profiles?.display_name ?? t("chat.member"),
                          externalContact: listing.external_contact,
                        }}
                        onDone={refresh}
                      />
                      {listing.status !== "hidden" && (
                        <Button
                          size="sm"
                          variant="ghost"
                          disabled={busyId === listing.id}
                          onClick={() => void setListingStatus(listing.id, "hidden")}
                        >
                          <EyeOff aria-hidden="true" />
                          {t("admin.hide")}
                        </Button>
                      )}
                      {!expired && (
                        <Button
                          size="sm"
                          variant="ghost"
                          disabled={busyId === listing.id}
                          onClick={() => void setListingStatus(listing.id, "expired")}
                        >
                          {t("admin.expire")}
                        </Button>
                      )}
                      {listing.status !== "active" && (
                        <Button
                          size="sm"
                          variant="ghost"
                          disabled={busyId === listing.id}
                          onClick={() => void setListingStatus(listing.id, "active")}
                        >
                          {t("admin.relist")}
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={busyId === listing.id}
                        onClick={() => void toggleFeatured(listing)}
                      >
                        <Star
                          className={isFeatured(listing) ? "fill-current text-gold" : undefined}
                          strokeWidth={1.8}
                          aria-hidden="true"
                        />
                        {t(isFeatured(listing) ? "admin.featuredOff" : "admin.featuredOn")}
                      </Button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </TabsContent>

        {/* 4) Metrics */}
        <TabsContent value="metrics" className="space-y-4">
          {totals.isPending || daily.isPending ? (
            <p className="text-sm text-white/60">{t("common.loading")}</p>
          ) : (
            <>
              <section className="space-y-2">
                <h2 className="flex items-center gap-1.5 font-display text-base font-semibold">
                  <TrendingUp className="size-4" aria-hidden="true" />
                  {t("admin.metricsToday")}
                </h2>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  <Stat label={t("admin.metricsVisitors")} value={todayRow?.visitors ?? 0} />
                  <Stat label={t("admin.metricsSignups")} value={todayRow?.signups ?? 0} />
                  <Stat label={t("admin.metricsAlerts")} value={todayRow?.alerts ?? 0} />
                  <Stat label={t("admin.metricsListings")} value={todayRow?.listings ?? 0} />
                </div>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-base font-semibold">
                  {t("admin.metricsOverview")}
                </h2>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  <Stat
                    label={t("admin.metricsTotalListings")}
                    value={totals.data?.listings_total ?? 0}
                  />
                  <Stat
                    label={t("admin.metricsActiveListings")}
                    value={totals.data?.listings_active ?? 0}
                  />
                  <Stat
                    label={t("admin.metricsChats")}
                    value={totals.data?.conversations_total ?? 0}
                  />
                  <Stat
                    label={t("admin.metricsActiveChats")}
                    value={totals.data?.conversations_active ?? 0}
                  />
                  <Stat
                    label={t("admin.metricsFlagged")}
                    value={totals.data?.messages_flagged ?? 0}
                  />
                  <Stat
                    label={t("admin.metricsOpenReports")}
                    value={totals.data?.reports_open ?? 0}
                  />
                  <Stat
                    label={t("admin.metricsAlertsTotal")}
                    value={totals.data?.alerts_total ?? 0}
                  />
                  <Stat
                    label={t("admin.metricsSignupsTotal")}
                    value={totals.data?.signups_total ?? 0}
                  />
                </div>
              </section>

              <section className="space-y-3 rounded-2xl border border-border bg-card p-3">
                <h2 className="font-display text-base font-semibold">{t("admin.targetTitle")}</h2>
                <div className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span>{t("admin.metricsVisitors28")}</span>
                    <span>{t("admin.targetVisitors", { n: totals.data?.visitors_28d ?? 0 })}</span>
                  </div>
                  <Progress
                    value={Math.min(
                      100,
                      Math.round(((totals.data?.visitors_28d ?? 0) / VALIDATION_VISITORS) * 100),
                    )}
                  />
                </div>
                <div className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span>{t("admin.metricsAlertsTotal")}</span>
                    <span>{t("admin.targetAlerts", { n: totals.data?.alerts_total ?? 0 })}</span>
                  </div>
                  <Progress
                    value={Math.min(
                      100,
                      Math.round(((totals.data?.alerts_total ?? 0) / VALIDATION_ALERTS) * 100),
                    )}
                  />
                </div>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-base font-semibold">{t("admin.dailyTitle")}</h2>
                <div className="overflow-x-auto rounded-2xl border border-border bg-card">
                  <table className="w-full text-xs">
                    <thead className="bg-secondary text-left">
                      <tr>
                        <th className="px-2 py-1.5 font-medium">{t("admin.colDay")}</th>
                        <th className="px-2 py-1.5 font-medium">{t("admin.colVisitors")}</th>
                        <th className="px-2 py-1.5 font-medium">{t("admin.colSignups")}</th>
                        <th className="px-2 py-1.5 font-medium">{t("admin.colAlerts")}</th>
                        <th className="px-2 py-1.5 font-medium">{t("admin.colListings")}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(daily.data ?? []).map((row) => (
                        <tr key={row.day} className="border-t border-border">
                          <td className="px-2 py-1.5">{row.day}</td>
                          <td className="px-2 py-1.5">{row.visitors}</td>
                          <td className="px-2 py-1.5">{row.signups}</td>
                          <td className="px-2 py-1.5">{row.alerts}</td>
                          <td className="px-2 py-1.5">{row.listings}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </>
          )}

          <AdminMembers total={totals.data?.signups_total} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

/** Original and translation next to each other; the translation is fetched on demand. */
function SideBySide({ original, target }: { original: string; target: Lang }) {
  const { t } = useLang();
  const [text, setText] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const run = async () => {
    if (loading) return;
    setLoading(true);
    try {
      const result = await translateForAdmin({ data: { text: original.slice(0, 3800), target } });
      if (result.ok) setText(result.text);
      else toast.error(t("common.error"));
    } catch {
      toast.error(t("common.error"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid gap-2 sm:grid-cols-2">
      <div className="rounded-lg bg-secondary px-2.5 py-2">
        <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
          {t("admin.original")}
        </p>
        <p className="mt-0.5 whitespace-pre-line break-words text-sm">{original}</p>
      </div>
      <div className="rounded-lg border border-border px-2.5 py-2">
        <p className="flex items-center justify-between text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
          {t("admin.translation")}
          {!text && (
            <Button
              size="sm"
              variant="ghost"
              className="h-5 px-1 text-[10px]"
              disabled={loading}
              onClick={() => void run()}
            >
              {loading ? (
                <Loader2 className="animate-spin" aria-hidden="true" />
              ) : (
                <Languages aria-hidden="true" />
              )}
              {loading ? t("admin.translating") : t("admin.translate")}
            </Button>
          )}
        </p>
        <p className="mt-0.5 whitespace-pre-line break-words text-sm">
          {text ?? <span className="text-muted-foreground">{t("admin.noTranslation")}</span>}
        </p>
      </div>
    </div>
  );
}
