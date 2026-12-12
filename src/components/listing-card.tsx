import { Link } from "@tanstack/react-router";
import { BedDouble, CalendarDays, Languages, MapPin, Star } from "lucide-react";
import { useState } from "react";

import { Badge } from "@/components/ui/badge";
import { FavoriteButton } from "@/components/favorite-button";
import { VerificationBadge } from "@/components/verification-badge";
import { ZwiMark } from "@/components/zwi-mark";
import { useLang } from "@/hooks/use-lang";
import { locationLabel } from "@/lib/cities";
import { isFeatured } from "@/lib/featured";
import { formatEuro } from "@/lib/i18n";
import { priceUnitKey } from "@/lib/price-unit";
import { formatSize } from "@/lib/room-size";
import { cardStayLabel, type Listing } from "@/lib/listings";
import { cn } from "@/lib/utils";

/**
 * The Anmeldung pill a reader meets while scanning rooms. Only the two good
 * answers are drawn: possible as a clean green, negotiable as a soft amber.
 * A room that cannot be registered shows no pill at all — the board should not
 * open with what a room lacks, and the filter says 가능 when that is what the
 * reader needs. The detail page still states 불가 in its spec grid.
 *
 * `short` is for a card, where the whole criterion has to fit in a small pill;
 * the detail page shows the full label.
 */
export function AnmeldungBadge({
  value,
  short = false,
}: {
  value: Listing["anmeldung"];
  short?: boolean;
}) {
  const { t } = useLang();
  if (value !== "yes" && value !== "negotiable") return null;

  const label = short
    ? value === "yes"
      ? t("card.anmShortYes")
      : t("card.anmShortNeg")
    : value === "yes"
      ? t("card.anmeldungYes")
      : t("card.anmeldungNegotiable");

  return (
    <Badge
      variant="outline"
      className={cn(
        "rounded-full px-2.5 py-1 text-[11px] font-medium leading-none",
        value === "yes" && "border-success/25 bg-success-soft text-success",
        value === "negotiable" && "border-warning/40 bg-warning-soft text-warning-foreground",
      )}
    >
      {label}
    </Badge>
  );
}

export function RoomTypeBadge({ value }: { value: Listing["room_type"] }) {
  const { t } = useLang();
  const label =
    value === "wg"
      ? t("filters.typeWg")
      : value === "studio"
        ? t("filters.typeStudio")
        : t("filters.typeFlat");
  return (
    <Badge
      variant="outline"
      className={cn(
        "gap-1 rounded-full border-line px-2.5 py-1 text-[11px] font-medium leading-none",
        "text-ink-soft",
      )}
    >
      <BedDouble className="size-3" strokeWidth={1.8} aria-hidden="true" />
      {label}
    </Badge>
  );
}

/**
 * A room in the result list: a white card on the green field. On a phone the
 * photo fills the left of the card and the words sit beside it — price first,
 * then the title, the place and the dates. From `sm` up the photo takes the top
 * of the card and the same words sit underneath, in a grid.
 *
 * The whole card is one link laid over the block, so every line is clickable
 * while the heart and the 번역/원문 chip stay beside it, never inside it.
 */
export function ListingCard({ listing }: { listing: Listing }) {
  const { lang, t } = useLang();
  // A translated card can be flipped back to the poster's own words without
  // leaving the board, so a title that reads oddly is one click from the source.
  const [showOriginal, setShowOriginal] = useState(false);
  const translation =
    listing.language === lang ? undefined : listing.translations.find((tr) => tr.lang === lang);
  const title = translation && !showOriginal ? translation.title : listing.title;
  const photo = listing.photos[0];
  const place = locationLabel(listing, lang);
  const stay = cardStayLabel(listing.move_in, listing.move_out, listing.move_out_kind, lang);
  // A boosted room keeps its gold ring and badge while it is on top of the board.
  const featured = isFeatured(listing);

  return (
    <article
      className={cn(
        "group relative overflow-hidden rounded-2xl bg-card text-card-foreground shadow-card transition-shadow sm:hover:shadow-float",
        featured && "ring-2 ring-gold/55",
      )}
    >
      <Link
        to="/listings/$id"
        params={{ id: listing.id }}
        aria-label={`${title} · ${place} · ${formatEuro(listing.rent_warm)}`}
        className="absolute inset-0 z-0 rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
      />

      <div className="flex sm:block">
        {/*
         * The photo sits on top of the card's own link, so it must let the tap
         * through: without `pointer-events-none` the wrapper swallowed every
         * press on the picture and nothing opened (44% of a phone card). The
         * heart is not inside this wrapper and stays tappable.
         */}
        <div className="pointer-events-none relative w-[44%] shrink-0 self-stretch bg-secondary sm:aspect-[4/3] sm:w-full">
          {photo ? (
            <img
              src={photo}
              alt=""
              loading="lazy"
              className="absolute inset-0 size-full object-cover transition-transform duration-500 ease-out sm:group-hover:scale-[1.04]"
            />
          ) : (
            <div className="grid size-full place-items-center bg-gold-soft/70">
              <ZwiMark className="size-10 text-ink/10" />
            </div>
          )}
          {featured && (
            <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-white/92 px-2 py-1 text-[10.5px] font-semibold leading-none text-ink shadow-sm backdrop-blur-sm">
              <Star
                className="size-3 fill-current text-gold"
                strokeWidth={1.5}
                aria-hidden="true"
              />
              {t("card.featured")}
            </span>
          )}
          {listing.status === "rented" && (
            <span
              className={cn(
                "absolute left-2 rounded-full bg-ink/80 px-2 py-1 text-[10.5px] font-medium leading-none text-white backdrop-blur-sm",
                featured ? "top-9" : "top-2",
              )}
            >
              {t("card.rented")}
            </span>
          )}
          {listing.external_contact && (
            <span className="absolute bottom-2 left-2 hidden rounded-full bg-white/90 px-2 py-1 text-[10.5px] font-medium leading-none text-ink backdrop-blur-sm sm:block">
              {t("contact.label")}
            </span>
          )}
        </div>

        <div className="flex min-w-0 flex-1 flex-col p-3.5 pr-9 sm:p-4 sm:pr-4">
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
            <p data-price className="text-[20px] font-semibold leading-none sm:text-[18px]">
              {formatEuro(listing.rent_warm)}
              <span className="ml-1.5 text-[11.5px] font-normal tracking-normal text-ink-soft">
                {t(priceUnitKey(listing.price_unit))}
              </span>
            </p>
          </div>

          <h3 className="mt-1.5 line-clamp-2 text-[14.5px] font-semibold leading-[1.4] tracking-[-0.015em] sm:mt-2 sm:text-[15px]">
            {title}
          </h3>

          <p className="mt-1.5 flex min-w-0 items-center gap-1.5 text-[11.5px] leading-4 text-ink-soft">
            <MapPin className="size-3.5 shrink-0" strokeWidth={1.8} aria-hidden="true" />
            <span className="truncate">{place}</span>
            {listing.size_sqm !== null && (
              <>
                <span aria-hidden="true" className="text-ink-soft/40">
                  ·
                </span>
                <span className="shrink-0">{formatSize(listing.size_sqm)}</span>
              </>
            )}
          </p>

          <p className="mt-1 flex min-w-0 items-center gap-1.5 text-[11.5px] leading-4 text-ink-soft">
            <CalendarDays className="size-3.5 shrink-0" strokeWidth={1.8} aria-hidden="true" />
            <span className="truncate">{stay}</span>
          </p>

          <div className="mt-auto flex flex-wrap items-center gap-1.5 pt-2.5">
            <AnmeldungBadge value={listing.anmeldung} short />
            {listing.fees_included ? (
              <Badge
                variant="outline"
                className="rounded-full border-line px-2.5 py-1 text-[11px] font-medium leading-none text-ink-soft"
              >
                {t("card.fees")}
              </Badge>
            ) : null}
            <span className="hidden sm:inline-flex">
              <RoomTypeBadge value={listing.room_type} />
            </span>
            <span className="hidden sm:inline-flex">
              <VerificationBadge type={listing.owner_verified} org={listing.owner_org} />
            </span>
            {translation && (
              <button
                type="button"
                onClick={() => setShowOriginal((current) => !current)}
                aria-label={t(showOriginal ? "detail.viewTranslation" : "detail.viewOriginal")}
                title={t(showOriginal ? "detail.viewTranslation" : "detail.viewOriginal")}
                className="relative z-10 inline-flex cursor-pointer items-center gap-1 rounded-full border border-line px-2 py-1 text-[11px] font-medium leading-none text-ink-soft transition-colors hover:border-ink/20 hover:text-ink"
              >
                <Languages className="size-3" strokeWidth={1.8} aria-hidden="true" />
                {t(showOriginal ? "card.original" : "card.translated")}
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="absolute right-2 top-2 z-10 sm:right-2.5 sm:top-2.5">
        <FavoriteButton
          listingId={listing.id}
          count={listing.favorite_count > 0 ? listing.favorite_count : undefined}
          variant="ghost"
          className={cn(
            "h-8 rounded-full text-ink/75 hover:bg-ink/5 hover:text-ink sm:bg-white/85 sm:shadow-sm sm:backdrop-blur-sm",
            // Only a room somebody saved shows a number; an empty heart stays a
            // clean circle so the board is not a wall of zeros.
            listing.favorite_count > 0 ? "w-auto px-2" : "w-8",
          )}
        />
      </div>
    </article>
  );
}
