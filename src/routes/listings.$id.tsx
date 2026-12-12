import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import {
  ArrowLeft,
  BedDouble,
  CalendarDays,
  ExternalLink,
  Eye,
  Languages,
  Lock,
  MapPin,
  MousePointerClick,
  Pencil,
  Ruler,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { useEffect, useState } from "react";

import { ExternalContactCta } from "@/components/external-contact-cta";
import { FavoriteButton } from "@/components/favorite-button";
import { MessageDialog } from "@/components/message-dialog";
import { TermHint } from "@/components/term-hint";
import { PhotoGallery } from "@/components/photo-gallery";
import { ShareListing } from "@/components/share-listing";
import { VerificationBadge } from "@/components/verification-badge";
import { ReportDialog } from "@/components/report-dialog";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { useLang } from "@/hooks/use-lang";
import { cityLabel, locationLabel } from "@/lib/cities";
import { formatEuro } from "@/lib/i18n";
import { LANG_NATIVE, type Lang } from "@/lib/i18n";
import { formatDate, listingQuery, stayLabel } from "@/lib/listings";
import { priceUnitKey } from "@/lib/price-unit";
import { formatSize } from "@/lib/room-size";
import { recordListingView } from "@/lib/views";
import { siteUrl } from "@/lib/site";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** A fact pill on the green field, where the white card has not started yet. */
const glassPill =
  "inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-[11.5px] font-medium leading-none text-white/85 backdrop-blur-md";

export const Route = createFileRoute("/listings/$id")({
  loader: async ({ params, context }) => {
    if (!UUID.test(params.id)) throw notFound();
    const listing = await context.queryClient.ensureQueryData(listingQuery(params.id));
    return { listing };
  },
  head: ({ loaderData }) => {
    const listing = loaderData?.listing;
    if (!listing) return { meta: [{ title: "Zwihome" }] };
    const place =
      listing.city && listing.city !== listing.district
        ? `${listing.city} · ${listing.district}`
        : listing.city || listing.district;
    return {
      meta: [
        { title: `${listing.title} · ${place} — Zwihome` },
        { name: "description", content: listing.description.slice(0, 160) },
        { property: "og:title", content: `${listing.title} · ${place} — Zwihome` },
        { property: "og:description", content: listing.description.slice(0, 160) },
        { property: "og:type", content: "article" },
        { property: "og:url", content: siteUrl(`/listings/${listing.id}`) },
      ],
      links: [{ rel: "canonical", href: siteUrl(`/listings/${listing.id}`) }],
    };
  },
  notFoundComponent: () => <RoomGone />,
  component: ListingDetail,
});

function RoomGone() {
  const { t } = useLang();
  return (
    <div className="mx-auto max-w-md px-4 py-20 text-center text-white">
      <h1 className="font-display text-xl font-semibold">{t("detail.notFound")}</h1>
      <p className="mt-2 text-sm text-white/65">{t("detail.notFoundBody")}</p>
      <Button asChild variant="outline" className="mt-6 rounded-full">
        <Link to="/" search={{}}>
          {t("detail.back")}
        </Link>
      </Button>
    </div>
  );
}

function ListingDetail() {
  const { id } = Route.useParams();
  const { data: listing } = useSuspenseQuery(listingQuery(id));
  const { lang, setLang, t } = useLang();
  const [showOriginal, setShowOriginal] = useState(false);

  // The room counts one open per session; the number it answers is the room's
  // own total, shown beside the day it was posted.
  const [views, setViews] = useState(listing.view_count);
  useEffect(() => {
    let live = true;
    setViews(listing.view_count);
    void recordListingView(listing.id).then((total) => {
      if (live && total !== null) setViews(total);
    });
    return () => {
      live = false;
    };
  }, [listing.id, listing.view_count]);

  // Every opening room carries its translations with it, so the page never
  // waits on a translator: a room the host keeps in their own language is shown
  // as written, and one with a translation in the reader's language switches
  // between the two.
  const ownLanguageOnly = listing.only_original_language === true && listing.language !== lang;
  const stored =
    listing.language === lang ? undefined : listing.translations.find((tr) => tr.lang === lang);

  const translation = stored ?? null;
  const text = translation && !showOriginal && !ownLanguageOnly ? translation : listing;
  // The toggle appears whenever there is something to switch between; a room
  // without a translation keeps its own words and no toggle.
  const canTranslate = translation !== null && !ownLanguageOnly;
  const { user } = useAuth();
  const isOwner = !!user && user.id === listing.owner_id;
  const stay = stayLabel(listing.move_in, listing.move_out, listing.move_out_kind, lang);
  const anmeldungValue =
    listing.anmeldung === "yes"
      ? t("detail.yes")
      : listing.anmeldung === "no"
        ? t("detail.no")
        : t("filters.negotiable");
  // The phone keeps the price and the one action in a bar above the tab bar;
  // rooms without a Zwihome chat (or the owner's own) keep their button in the card.
  // The opening board has no messaging yet, so a sample room shows its notice
  // in the card instead of a phone bar with a dead button.
  const stickyCta = false;

  const specs = [
    {
      label: t("detail.rent"),
      value: (
        <span data-price>
          {formatEuro(listing.rent_warm)}
          <span className="ml-1 text-[11px] font-normal tracking-normal text-ink-soft">
            {t(priceUnitKey(listing.price_unit))}
          </span>
        </span>
      ),
    },
    {
      label: t("detail.deposit"),
      // A room whose poster never named a deposit is stored as 0; "₩0" would
      // read as a fact the poster never said.
      value:
        listing.deposit > 0 ? (
          <span data-price>{formatEuro(listing.deposit)}</span>
        ) : (
          <span>{t("detail.depositAsk")}</span>
        ),
    },
    {
      label: t("detail.period"),
      value: <span className="text-[12.5px] font-medium leading-snug">{stay}</span>,
    },
    {
      label: t("detail.anmeldung"),
      value: (
        <span className="flex items-center gap-1">
          {anmeldungValue}
          <TermHint text={t("term.anmeldungHint")} label={t("detail.anmeldung")} />
        </span>
      ),
    },
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 pb-36 pt-3 text-white sm:px-6 sm:pb-12 sm:pt-5 md:pb-12">
      <Button
        asChild
        variant="ghost"
        size="sm"
        className="-ml-2.5 mb-3 h-9 rounded-full text-[13px] font-medium text-white/70 hover:bg-white/10 hover:text-white"
      >
        <Link to="/" search={{}}>
          <ArrowLeft aria-hidden="true" />
          {t("detail.back")}
        </Link>
      </Button>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:items-start lg:gap-10">
        <div className="min-w-0 space-y-5">
          <PhotoGallery photos={listing.photos} title={text.title} />

          <div className="flex flex-wrap items-center gap-1.5">
            <span className={glassPill}>
              <ShieldCheck className="size-3.5 shrink-0" strokeWidth={1.9} aria-hidden="true" />
              {listing.anmeldung === "yes"
                ? t("card.anmShortYes")
                : listing.anmeldung === "no"
                  ? t("card.anmShortNo")
                  : t("card.anmShortNeg")}
            </span>
            <span className={glassPill}>
              <BedDouble className="size-3.5 shrink-0" strokeWidth={1.9} aria-hidden="true" />
              {listing.room_type === "wg"
                ? t("filters.typeWg")
                : listing.room_type === "studio"
                  ? t("filters.typeStudio")
                  : t("filters.typeFlat")}
            </span>
            {listing.size_sqm !== null && (
              <span className={glassPill}>
                <Ruler className="size-3.5 shrink-0" strokeWidth={1.9} aria-hidden="true" />
                {formatSize(listing.size_sqm)}
              </span>
            )}
            <span className={glassPill}>
              <MapPin className="size-3.5 shrink-0" strokeWidth={1.9} aria-hidden="true" />
              <span className="max-w-[180px] truncate">{locationLabel(listing, lang)}</span>
            </span>
            {listing.status === "rented" && (
              <span className="inline-flex items-center rounded-full bg-white px-2.5 py-1 text-[11.5px] font-semibold leading-none text-shell">
                {t("card.rented")}
              </span>
            )}
          </div>

          <div>
            <div className="flex items-start justify-between gap-3">
              <h1 className="text-[24px] font-semibold leading-[1.25] tracking-[-0.03em] sm:text-[32px]">
                {text.title}
              </h1>
              <div className="flex shrink-0 items-center gap-1 pt-1">
                {isOwner && (
                  <Button
                    asChild
                    variant="ghost"
                    size="sm"
                    className="h-9 rounded-full px-2.5 text-[12.5px] font-medium text-white/70 hover:bg-white/10 hover:text-white sm:px-3"
                  >
                    <Link
                      to="/listings/$id/edit"
                      params={{ id: listing.id }}
                      aria-label={t("listing.edit")}
                      title={t("listing.edit")}
                    >
                      <Pencil aria-hidden="true" />
                      <span className="hidden sm:inline">{t("listing.edit")}</span>
                    </Link>
                  </Button>
                )}
                <ShareListing
                  listingId={listing.id}
                  title={text.title}
                  city={listing.city}
                  rent={listing.rent_warm}
                  unit={listing.price_unit}
                  stay={stay}
                  className="h-9 rounded-full px-3 text-[12.5px] font-medium text-white/70 hover:bg-white/10 hover:text-white"
                />
                <FavoriteButton
                  listingId={listing.id}
                  count={listing.favorite_count}
                  variant="ghost"
                  className="h-9 rounded-full px-2.5 text-[12.5px] font-medium text-white/70 hover:bg-white/10 hover:text-white"
                />
                {canTranslate && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-9 rounded-full px-3 text-[12.5px] font-medium text-white/70 hover:bg-white/10 hover:text-white"
                    onClick={() => setShowOriginal((current) => !current)}
                    aria-label={t(showOriginal ? "detail.viewTranslation" : "detail.viewOriginal")}
                  >
                    <Languages aria-hidden="true" />
                    <span className="hidden sm:inline">
                      {showOriginal ? t("detail.viewTranslation") : t("detail.viewOriginal")}
                    </span>
                  </Button>
                )}
              </div>
            </div>

            {canTranslate && (
              <p className="mt-1.5 text-[12.5px] text-white/55">
                {showOriginal
                  ? t("detail.originalNote")
                  : t("detail.translatedNote", { lang: LANG_NATIVE[listing.language] })}
              </p>
            )}

            {ownLanguageOnly && (
              <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl bg-white/10 px-3 py-2.5">
                <p className="flex items-center gap-1.5 text-[13px] leading-snug text-white/85">
                  <Lock className="size-3.5 shrink-0" strokeWidth={1.9} aria-hidden="true" />
                  {t("detail.onlyOriginalNotice", { lang: LANG_NATIVE[listing.language] })}
                </p>
                <Button
                  size="sm"
                  className="h-8 shrink-0 rounded-full bg-white px-3 text-[12px] font-semibold text-shell hover:bg-white/90"
                  onClick={() => setLang(listing.language)}
                >
                  {t("detail.onlyOriginalSwitch", { lang: LANG_NATIVE[listing.language] })}
                </Button>
              </div>
            )}

            {listing.status === "rented" && (
              <p className="mt-3 rounded-xl bg-white/10 px-3 py-2 text-[13px] text-white/85">
                {t("detail.rentedNote")}
              </p>
            )}
          </div>

          <dl className="grid grid-cols-2 overflow-hidden rounded-2xl bg-card text-card-foreground shadow-card">
            {specs.map((spec, index) => (
              <div
                key={spec.label}
                className={[
                  "p-3.5",
                  index % 2 === 1 ? "border-l border-line" : "",
                  index > 1 ? "border-t border-line" : "",
                ].join(" ")}
              >
                <dt className="text-[10.5px] font-medium uppercase tracking-[0.08em] text-ink-soft">
                  {spec.label}
                </dt>
                <dd className="mt-1 text-[14px] font-semibold leading-snug">{spec.value}</dd>
              </div>
            ))}
          </dl>

          <section className="space-y-2 pt-1">
            <h2 className="text-[15px] font-semibold tracking-[-0.01em]">
              {t("detail.description")}
            </h2>
            <p className="whitespace-pre-line text-[14.5px] leading-[1.75] text-white/85 sm:text-[15px]">
              {text.description}
            </p>
          </section>
        </div>

        <aside className="min-w-0 space-y-4 lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-3xl bg-card p-5 text-card-foreground shadow-card">
            <p data-price className="text-[26px] font-semibold leading-none">
              {formatEuro(listing.rent_warm)}
              <span className="ml-1 text-[12px] font-normal tracking-normal text-ink-soft">
                {t(priceUnitKey(listing.price_unit))}
              </span>
            </p>
            {listing.fees_included ? (
              <p className="mt-1.5 flex flex-wrap items-center gap-1 text-[12.5px] font-medium text-success">
                {t("card.fees")}
              </p>
            ) : null}
            <p className="mt-1 text-[12.5px] text-ink-soft">
              {cityLabel(listing.city, lang)} ·{" "}
              {t("detail.postedOn", { date: formatDate(listing.created_at.slice(0, 10), lang) })}
            </p>
            <p className="mt-1 flex items-center gap-1 text-[12.5px] text-ink-soft">
              <Eye className="size-3.5 shrink-0" strokeWidth={1.8} aria-hidden="true" />
              {t(views === 1 ? "detail.viewsOne" : "detail.views", { n: views })}
            </p>
            {isOwner && listing.external_contact && (
              <p className="mt-1 flex items-center gap-1 text-[12.5px] text-ink-soft">
                <MousePointerClick
                  className="size-3.5 shrink-0"
                  strokeWidth={1.8}
                  aria-hidden="true"
                />
                {t(listing.contact_click_count === 1 ? "contact.clicksOne" : "contact.clicks", {
                  n: listing.contact_click_count,
                })}
              </p>
            )}

            <div className={["mt-4 space-y-2", stickyCta ? "hidden md:block" : ""].join(" ")}>
              {listing.external_contact ? (
                <>
                  <p className="rounded-xl bg-secondary px-3 py-2 text-[12.5px] text-ink-soft">
                    {t("contact.only")}
                  </p>
                  <ExternalContactCta
                    listingId={listing.id}
                    value={listing.external_contact}
                    listingLanguage={listing.language}
                  />
                </>
              ) : isOwner ? (
                <Link
                  to="/listings/$id/edit"
                  params={{ id: listing.id }}
                  className="flex h-11 items-center justify-center gap-1.5 rounded-full border border-line text-[13.5px] font-medium"
                >
                  <Pencil className="size-4" strokeWidth={1.8} aria-hidden="true" />
                  {t("edit.title")}
                </Link>
              ) : listing.sample ? (
                <div className="rounded-xl bg-secondary px-3.5 py-3">
                  <p className="text-[12.5px] font-semibold text-ink">{t("sample.cta")}</p>
                  <p className="mt-1 text-[12px] leading-relaxed text-ink-soft">
                    {t("sample.notice")}
                  </p>
                </div>
              ) : (
                <MessageDialog
                  listingId={listing.id}
                  ownerId={listing.owner_id}
                  title={text.title}
                />
              )}
            </div>

            <div className="mt-5 flex items-center gap-3 border-t border-line pt-4">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-gold text-[14px] font-semibold text-gold-ink">
                {listing.owner_name.trim().charAt(0).toUpperCase() || "?"}
              </span>
              <div className="min-w-0">
                <p className="flex min-w-0 flex-wrap items-center gap-1.5 text-[13.5px] font-semibold">
                  <span className="truncate">{listing.owner_name}</span>
                  <VerificationBadge type={listing.owner_verified} org={listing.owner_org} />
                </p>
                <p className="text-[11.5px] text-ink-soft">{t("detail.host")}</p>
              </div>
              {!isOwner && !listing.sample && (
                <div className="ml-auto shrink-0">
                  <ReportDialog listingId={listing.id} />
                </div>
              )}
            </div>
          </div>

          <div className="rounded-2xl bg-warning-soft p-4">
            <p className="flex items-center gap-1.5 text-[13px] font-semibold text-warning-foreground">
              <ShieldAlert className="size-3.5 text-warning" strokeWidth={2} aria-hidden="true" />
              {t("detail.safetyTitle")}
            </p>
            <ul className="mt-2 list-disc space-y-1.5 pl-4 text-[12.5px] leading-relaxed text-warning-foreground/85">
              <li>{t("detail.safety1")}</li>
              <li>{t("detail.safety2")}</li>
              <li>{t("detail.safety3")}</li>
              <li>{t("detail.safety4")}</li>
            </ul>
            <Link
              to="/terms"
              className="mt-2.5 inline-flex items-center gap-1 text-[12px] font-medium text-warning-foreground underline decoration-warning-foreground/30 underline-offset-2"
            >
              <ExternalLink className="size-3" aria-hidden="true" />
              {t("safety.more")}
            </Link>
          </div>
        </aside>
      </div>

    </div>
  );
}
