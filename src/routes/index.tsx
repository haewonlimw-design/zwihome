import { useQuery } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { LayoutGrid, Map as MapIcon } from "lucide-react";

import { FilterBar, QuickChips } from "@/components/filter-bar";
import { ListingCard } from "@/components/listing-card";
import { ListingMap } from "@/components/listing-map";
import { Button } from "@/components/ui/button";
import { useLang } from "@/hooks/use-lang";
import { matchesFilters, parseFilters } from "@/lib/filters";
import { featuredFirst } from "@/lib/featured";
import { listingsQuery } from "@/lib/listings";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/")({
  validateSearch: (search: Record<string, unknown>) => parseFilters(search),
  loader: async ({ context }) => {
    // Warm the cache so the first paint already has rooms.
    await context.queryClient.ensureQueryData(listingsQuery);
  },
  head: () => ({
    meta: [
      { title: "쯔비홈 · 서울 단기 전대, 내 언어로 — Zwihome" },
      {
        name: "description",
        content:
          "서울 단기 전대 매물을 홍대·신촌·안암·강남·성수 등 지역과 날짜, 관리비 포함 총액, 전입신고 가능 여부로 한눈에. 15개 언어, 세입자 수수료 0원.",
      },
      { property: "og:title", content: "Zwihome — Seoul Sublets. In Your Language." },
      {
        property: "og:description",
        content:
          "Seoul sublets by area, dates, all-in monthly total and residence registration — in fifteen languages, with no tenant fee.",
      },
    ],
  }),
  component: SearchPage,
});

function SearchPage() {
  const filters = Route.useSearch();
  const { lang, t } = useLang();
  const navigate = useNavigate();

  const query = useQuery(listingsQuery);
  const all = query.data ?? [];
  // Boosted rooms first, newest first inside each group.
  const rooms = featuredFirst(all.filter((listing) => matchesFilters(listing, filters, lang)));
  const view = filters.view === "map" ? "map" : "list";

  const setView = (next: "list" | "map") => {
    const base: typeof filters = { ...filters };
    delete base.view;
    void navigate({
      to: "/",
      search: () => (next === "map" ? { ...base, view: "map" as const } : base),
    });
  };

  return (
    <div className="mx-auto max-w-6xl px-4 pb-28 pt-7 text-white sm:px-6 sm:pt-10 md:pb-10">
      <div className="max-w-2xl">
        <h1 className="text-[27px] font-semibold leading-[1.15] tracking-[-0.035em] sm:text-[36px]">
          {t("search.title")}
        </h1>
        <p className="mt-2 text-[13.5px] leading-relaxed text-white/65 sm:text-[15px]">
          {t("search.subtitle")}
        </p>
      </div>

      <div className="mt-5 flex items-center gap-2 sm:mt-7">
        <FilterBar filters={filters} />
      </div>

      <QuickChips filters={filters} />

      <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-2 pb-1 sm:mt-7">
        <p className="text-[13px] font-medium text-white/85">
          {query.isPending
            ? t("results.loading")
            : t(rooms.length === 1 ? "results.countOne" : "results.count", { n: rooms.length })}
        </p>

        <div className="ml-auto flex items-center gap-2">
          <div className="flex items-center gap-0.5 rounded-full border border-white/15 bg-white/10 p-0.5 backdrop-blur-md">
            <button
              type="button"
              onClick={() => setView("list")}
              aria-pressed={view === "list"}
              className={cn(
                "flex h-8 items-center gap-1.5 rounded-full px-3 text-[12.5px] font-medium transition-colors",
                view === "list"
                  ? "bg-white text-shell shadow-sm"
                  : "text-white/70 hover:text-white",
              )}
            >
              <LayoutGrid className="size-3.5" strokeWidth={1.9} aria-hidden="true" />
              {t("results.list")}
            </button>
            <button
              type="button"
              onClick={() => setView("map")}
              aria-pressed={view === "map"}
              className={cn(
                "flex h-8 items-center gap-1.5 rounded-full px-3 text-[12.5px] font-medium transition-colors",
                view === "map" ? "bg-white text-shell shadow-sm" : "text-white/70 hover:text-white",
              )}
            >
              <MapIcon className="size-3.5" strokeWidth={1.9} aria-hidden="true" />
              {t("results.map")}
            </button>
          </div>
        </div>
      </div>

      {query.isError && (
        <div className="mt-6 rounded-3xl bg-card p-8 text-center text-card-foreground">
          <p className="text-sm font-medium">{t("results.error")}</p>
          <Button
            variant="outline"
            size="sm"
            className="mt-3 rounded-full"
            onClick={() => void query.refetch()}
          >
            {t("results.retry")}
          </Button>
        </div>
      )}

      {!query.isError && view === "map" && (
        <div className="mt-4">
          <ListingMap listings={rooms} city={filters.city} />
        </div>
      )}

      {!query.isError && view === "list" && (
        <>
          {query.isPending ? (
            <div className="mt-1 grid grid-cols-1 gap-3 sm:mt-2 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, index) => (
                <div
                  key={index}
                  className="flex h-[150px] gap-0 overflow-hidden rounded-2xl bg-card/10 sm:block sm:h-auto"
                >
                  <div className="w-[44%] shrink-0 animate-pulse bg-white/10 sm:aspect-[4/3] sm:w-full" />
                  <div className="flex-1 space-y-2 p-3.5 sm:p-4">
                    <div className="h-4 w-20 animate-pulse rounded-full bg-white/15" />
                    <div className="h-3 w-4/5 animate-pulse rounded-full bg-white/15" />
                    <div className="h-3 w-2/3 animate-pulse rounded-full bg-white/10" />
                  </div>
                </div>
              ))}
            </div>
          ) : rooms.length === 0 ? (
            <div className="mt-2 rounded-3xl bg-card px-6 py-12 text-center text-card-foreground shadow-card">
              <p className="text-[15px] font-semibold">{t("results.empty")}</p>
              <p className="mx-auto mt-1.5 max-w-sm text-[13px] leading-relaxed text-ink-soft">
                {t("results.emptyBody")}
              </p>
              <Button
                variant="outline"
                size="sm"
                className="mt-5 rounded-full"
                onClick={() => void navigate({ to: "/", search: () => ({}) })}
              >
                {t("results.clear")}
              </Button>
            </div>
          ) : (
            <ul className="mt-1 grid grid-cols-1 gap-3 sm:mt-2 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
              {rooms.map((listing) => (
                <li key={listing.id} className="min-w-0">
                  <ListingCard listing={listing} />
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
