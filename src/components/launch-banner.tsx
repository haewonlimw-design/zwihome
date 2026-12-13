import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ArrowRight, Check, Gift, Ticket } from "lucide-react";

import { useAuth } from "@/hooks/use-auth";
import { useLang } from "@/hooks/use-lang";
import { fetchLaunchBoostStatus, launchOpen } from "@/lib/featured";

/**
 * December's launch offer, on the board's first screen: two free 7-day boosts
 * (₩10,000 worth) for the first 30 hosts who publish a room that month, and a
 * ₩20,000 Starbucks e-card for the raffle.
 *
 * It stays one thin strip so the rooms below it are the first thing the page
 * shows: the badge, the offer in one line, and the button. The roster of
 * `featured_launch_claims` still decides who is inside the first 30, but how
 * many places are left is not printed — a visitor reads the offer, not a
 * countdown that is none of their business.
 *
 * It closes itself after 31 December; when all 30 places are taken it says so
 * and sends the viewer to post a room anyway.
 */
export function LaunchBanner() {
  const { t } = useLang();
  const { user } = useAuth();
  const status = useQuery({
    queryKey: ["launch-status", user?.id ?? "guest"],
    queryFn: fetchLaunchBoostStatus,
    staleTime: 60_000,
  });

  if (!launchOpen()) return null;
  const data = status.data;
  const claimed = data?.mineClaimed === true;
  const gone = data?.seatsLeft === 0;
  const cta = claimed ? t("launch.seePasses") : t("launch.cta");

  return (
    <section
      aria-labelledby="launch-banner-title"
      className="relative mt-4 overflow-hidden rounded-2xl border border-gold/60 bg-gradient-to-br from-gold/30 via-gold/10 to-transparent shadow-[0_18px_40px_-30px_rgba(0,0,0,0.85)]"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-12 -top-16 size-40 rounded-full bg-gold/25 blur-3xl"
      />
      <div className="relative flex flex-col gap-2 px-3.5 py-3 sm:flex-row sm:items-center sm:gap-4 sm:px-4">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="inline-flex items-center gap-1 rounded-full bg-gold px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.05em] text-gold-ink">
              <Gift className="size-3" strokeWidth={2.4} aria-hidden="true" />
              {t("launch.badge")}
            </span>
            <span className="text-[11px] font-medium text-gold/85">{t("launch.until")}</span>
            {claimed && (
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-white">
                <Check className="size-3 text-gold" strokeWidth={3} aria-hidden="true" />
                {t("launch.claimed")}
              </span>
            )}
            {gone && (
              <span className="text-[11px] font-medium text-white/70">{t("launch.spotsGone")}</span>
            )}
          </div>
          <h2
            id="launch-banner-title"
            className="mt-1 text-[14.5px] font-semibold leading-snug tracking-[-0.01em] text-white sm:text-[16.5px]"
          >
            {t("launch.title")}
          </h2>
          <p className="mt-0.5 text-[11.5px] leading-snug text-white/75 sm:text-[12px]">
            {t("launch.gift")}
          </p>
        </div>

        <Link
          to={claimed ? "/account" : "/post"}
          className="inline-flex h-9 w-full shrink-0 items-center justify-center gap-1.5 rounded-full bg-gold px-4 text-[12.5px] font-bold text-gold-ink transition-colors hover:bg-gold-hover sm:w-auto"
        >
          {claimed ? (
            <Ticket className="size-4" strokeWidth={2.2} aria-hidden="true" />
          ) : (
            <ArrowRight className="size-4" strokeWidth={2.4} aria-hidden="true" />
          )}
          {cta}
        </Link>
      </div>
    </section>
  );
}
