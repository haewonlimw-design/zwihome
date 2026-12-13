import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link, notFound, redirect, useNavigate } from "@tanstack/react-router";
import { BellPlus, Loader2, MapPin, Plus, Search } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { ListingCard } from "@/components/listing-card";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { useLang } from "@/hooks/use-lang";
import { isMissingColumnError, searchSignature } from "@/lib/alerts";
import {
  CITY_PAGES,
  cityAlternates,
  cityPageUrl,
  citySeo,
  cityStats,
  resolveCitySlug,
  roomsInCity,
} from "@/lib/city-page";
import { cityLabel } from "@/lib/cities";
import { featuredFirst } from "@/lib/featured";
import { DEFAULT_LANG, formatEuro, isLang, translate, type Lang } from "@/lib/i18n";
import { listingsQuery, type Listing } from "@/lib/listings";
import { currentPath } from "@/lib/return-path";
import { siteUrl } from "@/lib/site";
import { supabase } from "@/integrations/supabase/client";

/** The `og:locale` a crawler expects for each board language. */
const OG_LOCALE: Record<Lang, string> = {
  ko: "ko_KR",
  en: "en_US",
  vi: "vi_VN",
  zh: "zh_CN",
  uz: "uz_UZ",
  ne: "ne_NP",
  mn: "mn_MN",
  ja: "ja_JP",
  de: "de_DE",
  es: "es_ES",
  fr: "fr_FR",
  it: "it_IT",
  tr: "tr_TR",
  pt: "pt_BR",
  hi: "hi_IN",
};

const EMPTY_STATS = { rooms: 0, anmeldung: 0, averageRent: null } as const;

/**
 * `/city/berlin` — one page per covered German city.
 *
 * The page answers the search a person actually types before they move:
 * "베를린 단기임대", "Berlin sublet", "柏林短租", "Zwischenmiete Berlin". Its
 * title, description and canonical are built per language from the URL, and the
 * rooms below are the city's live listings, so the numbers in the description
 * never promise more than the board holds.
 */
export const Route = createFileRoute("/city/$slug")({
  validateSearch: (search: Record<string, unknown>) => {
    const lang = search["lang"];
    return isLang(lang) ? { lang } : {};
  },
  loader: async ({ params, context }) => {
    const resolved = resolveCitySlug(params.slug);
    if (!resolved) throw notFound();
    // `muenchen` and `koeln` are how the city is typed on a German keyboard:
    // they lead to the canonical page instead of a second copy of it.
    if (!resolved.canonical) {
      throw redirect({
        to: "/city/$slug",
        params: { slug: resolved.page.slug },
        search: true,
        statusCode: 301,
      });
    }
    let stats: { rooms: number; anmeldung: number; averageRent: number | null } = EMPTY_STATS;
    let rooms: Listing[] = [];
    try {
      const listings = await context.queryClient.ensureQueryData(listingsQuery);
      rooms = roomsInCity(listings, resolved.page.city.name);
      stats = cityStats(listings, resolved.page.city.name);
    } catch (error) {
      // A page that cannot read the board still renders, with the empty state
      // and a description that promises no number.
      console.warn("[city] listings unavailable", error);
    }
    // The city's rooms travel with the page, so the first paint already lists
    // them instead of saying "no room yet" under a count of six.
    return { slug: resolved.page.slug, city: resolved.page.city.name, stats, rooms };
  },
  head: ({ params, match, loaderData }) => {
    const page = resolveCitySlug(params.slug)?.page;
    if (!page) return { meta: [{ title: "Zwihome" }] };
    const asked = match.search.lang;
    const lang = isLang(asked) ? asked : DEFAULT_LANG;
    const seo = citySeo(page.city, lang, loaderData?.stats ?? EMPTY_STATS);
    const canonical = cityPageUrl(page.slug, isLang(asked) ? lang : undefined);
    return {
      meta: [
        { title: seo.title },
        { name: "description", content: seo.description },
        { property: "og:title", content: seo.title },
        { property: "og:description", content: seo.description },
        { property: "og:type", content: "website" },
        { property: "og:url", content: canonical },
        { property: "og:image", content: siteUrl("/og-zwi-v2.png") },
        { property: "og:locale", content: OG_LOCALE[lang] },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:image", content: siteUrl("/og-zwi-v2.png") },
      ],
      links: [
        { rel: "canonical", href: canonical },
        ...cityAlternates(page.slug).map((alternate) => ({
          rel: "alternate",
          hrefLang: alternate.hreflang,
          href: alternate.href,
        })),
      ],
    };
  },
  component: CityLanding,
});

function CityLanding() {
  const { slug } = Route.useParams();
  const search = Route.useSearch();
  const loaderData = Route.useLoaderData();
  const { lang: uiLang, t } = useLang();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [saving, setSaving] = useState(false);

  // The address decides the language, so the page a search engine reads and
  // the page a `?lang=ko` link opens say the same thing in the same words.
  const lang = isLang(search.lang) ? search.lang : uiLang;
  const tx = (key: Parameters<typeof translate>[1], vars?: Record<string, string | number>) =>
    translate(lang, key, vars);

  const page = resolveCitySlug(slug)?.page;
  const { data: loaded } = useQuery(listingsQuery);

  if (!page) return null;

  const name = cityLabel(page.city.name, lang);
  // The loader's rooms until the live query answers, so the page never
  // contradicts its own numbers on the first paint.
  const rooms = featuredFirst(loaded ? roomsInCity(loaded, page.city.name) : loaderData.rooms);
  const stats = loaded ? cityStats(loaded, page.city.name) : loaderData.stats;
  const otherCities = CITY_PAGES.filter((entry) => entry.slug !== page.slug);

  const saveAlert = async () => {
    if (!user) {
      toast(tx("city.alertNeedLogin", { city: name }), {
        action: {
          label: t("header.signIn"),
          onClick: () => void navigate({ to: "/auth", search: { redirect: currentPath() } }),
        },
      });
      return;
    }
    setSaving(true);
    // The same row the search screen saves, narrowed to this city: the digest
    // mails a room the moment it is posted there.
    const row = {
      user_id: user.id,
      move_in: null,
      move_out: null,
      city: page.city.name,
      district: null,
      max_rent: null,
      anmeldung: null,
      language: lang,
      min_rent: null,
      rent_type: "warm",
      deposit: null,
      furnished: false,
      room_type: null,
      scope: "all",
    };
    // The same city search saved twice would mail every room twice; the row
    // they already have stays as it is.
    const { data: saved } = await supabase
      .from("saved_alerts")
      .select(
        "language, move_in, move_out, city, district, min_rent, max_rent, rent_type, deposit, anmeldung, furnished, room_type, scope",
      )
      .eq("user_id", user.id);
    const signature = searchSignature(row);
    if ((saved ?? []).some((existing) => searchSignature(existing) === signature)) {
      setSaving(false);
      toast(tx("results.searchExists"));
      return;
    }
    let { error } = await supabase.from("saved_alerts").insert(row);
    if (error && isMissingColumnError(error)) {
      ({ error } = await supabase.from("saved_alerts").insert({
        user_id: row.user_id,
        move_in: null,
        move_out: null,
        city: row.city,
        district: null,
        max_rent: null,
        anmeldung: null,
        language: row.language,
      }));
    }
    setSaving(false);
    if (error) toast.error(t("results.saveSearchError"));
    else toast.success(tx("city.alertSaved", { city: name }));
  };

  return (
    <div className="mx-auto max-w-6xl px-4 pb-28 pt-7 text-white sm:px-6 sm:pt-10 md:pb-10">
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[12px] text-white/55">
        <Link to="/" search={{}} className="underline-offset-4 hover:text-white hover:underline">
          Zwihome
        </Link>
        <span aria-hidden="true">/</span>
        <span className="text-white/80">{name}</span>
      </nav>

      <div className="mt-3 max-w-2xl">
        <h1 className="text-[27px] font-semibold leading-[1.15] tracking-[-0.035em] sm:text-[36px]">
          {tx("city.h1", { city: name })}
        </h1>
        <p className="mt-2 text-[13.5px] leading-relaxed text-white/65 sm:text-[15px]">
          {rooms.length === 0
            ? tx("city.introEmpty", { city: name })
            : tx("city.intro", { city: name })}
        </p>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-[12.5px] font-medium backdrop-blur-md">
          <MapPin className="size-3.5" strokeWidth={1.9} aria-hidden="true" />
          {stats.rooms === 1 ? tx("city.statRoomsOne") : tx("city.statRooms", { n: stats.rooms })}
        </span>
        {stats.anmeldung > 0 && (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-success/30 bg-success-soft/15 px-3 py-1.5 text-[12.5px] font-medium text-white/85 backdrop-blur-md">
            {stats.anmeldung === 1
              ? tx("city.statAnmeldungOne")
              : tx("city.statAnmeldung", { n: stats.anmeldung })}
          </span>
        )}
        {stats.averageRent !== null && (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-[12.5px] font-medium backdrop-blur-md">
            {tx("city.statRent", { rent: formatEuro(stats.averageRent) })}
          </span>
        )}
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-2 sm:mt-8">
        <Button
          className="h-10 rounded-full bg-white px-4 text-[13px] font-semibold text-shell hover:bg-gold-hover"
          onClick={() => void saveAlert()}
          disabled={saving}
        >
          {saving ? (
            <Loader2 className="animate-spin" aria-hidden="true" />
          ) : (
            <BellPlus strokeWidth={2} aria-hidden="true" />
          )}
          {tx("city.alert")}
        </Button>
        <Button
          asChild
          variant="outline"
          className="h-10 rounded-full border-white/20 bg-white/5 px-4 text-[13px] font-medium text-white hover:bg-white/10 hover:text-white"
        >
          <Link to="/post">
            <Plus strokeWidth={2} aria-hidden="true" />
            {tx("city.post")}
          </Link>
        </Button>
        <Button
          asChild
          variant="ghost"
          className="h-10 rounded-full px-3 text-[13px] font-medium text-white/75 hover:bg-white/10 hover:text-white"
        >
          <Link to="/" search={{}}>
            <Search strokeWidth={2} aria-hidden="true" />
            {tx("city.browseAll")}
          </Link>
        </Button>
      </div>

      <section className="mt-8 sm:mt-10" aria-labelledby="city-rooms">
        <h2 id="city-rooms" className="text-[16px] font-semibold sm:text-[18px]">
          {tx("city.roomsHeading", { city: name })}
        </h2>

        {rooms.length === 0 ? (
          <div className="mt-3 rounded-3xl bg-card px-6 py-12 text-center text-card-foreground shadow-card">
            <p className="text-[15px] font-semibold">{tx("city.emptyTitle", { city: name })}</p>
            <p className="mx-auto mt-1.5 max-w-md text-[13px] leading-relaxed text-ink-soft">
              {tx("city.emptyBody", { city: name })}
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
              <Button
                className="rounded-full bg-primary px-4 text-[13px] font-semibold text-primary-foreground hover:bg-primary-hover"
                onClick={() => void saveAlert()}
                disabled={saving}
              >
                {saving ? (
                  <Loader2 className="animate-spin" aria-hidden="true" />
                ) : (
                  <BellPlus strokeWidth={2} aria-hidden="true" />
                )}
                {tx("city.alert")}
              </Button>
              <Button
                asChild
                variant="outline"
                className="rounded-full border-line text-[13px] font-medium text-ink hover:bg-secondary"
              >
                <Link to="/" search={{}}>
                  {tx("city.browseAll")}
                </Link>
              </Button>
              <Button
                asChild
                variant="ghost"
                className="rounded-full text-[13px] font-medium text-ink-soft hover:bg-secondary hover:text-ink"
              >
                <Link to="/post">{tx("city.post")}</Link>
              </Button>
            </div>
          </div>
        ) : (
          <ul className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
            {rooms.map((listing) => (
              <li key={listing.id} className="min-w-0">
                <ListingCard listing={listing} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-10 max-w-2xl" aria-labelledby="city-guide">
        <h2 id="city-guide" className="text-[16px] font-semibold sm:text-[18px]">
          {tx("city.guideTitle", { city: name })}
        </h2>
        <p className="mt-2 text-[13px] leading-relaxed text-white/60">
          {tx("city.guide1", { city: name })}
        </p>
        <p className="mt-2 text-[13px] leading-relaxed text-white/60">
          {tx("city.guide2", { city: name })}
        </p>
      </section>

      <section className="mt-10" aria-labelledby="city-others">
        <h2 id="city-others" className="text-[16px] font-semibold sm:text-[18px]">
          {tx("city.otherCities")}
        </h2>
        <p className="mt-1.5 text-[12.5px] text-white/55">
          {tx("city.otherCitiesHint", { n: CITY_PAGES.length })}
        </p>
        <ul className="mt-3 flex flex-wrap gap-1.5">
          {otherCities.map((entry) => (
            <li key={entry.slug}>
              <Link
                to="/city/$slug"
                params={{ slug: entry.slug }}
                search={{ lang }}
                aria-label={cityLabel(entry.city.name, lang)}
                className="inline-flex items-center rounded-full border border-white/15 bg-white/5 px-2.5 py-1 text-[12px] text-white/70 underline-offset-4 transition-colors hover:border-white/30 hover:text-white hover:underline"
              >
                {cityLabel(entry.city.name, lang)}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
