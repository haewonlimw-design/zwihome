import { Link } from "@tanstack/react-router";

import { ZwiMark } from "@/components/zwi-mark";
import { useLang } from "@/hooks/use-lang";
import { CITY_PAGES } from "@/lib/city-page";
import { cityLabel } from "@/lib/cities";

const footerLinks = [
  { to: "/about", key: "footer.about" },
  { to: "/contact", key: "footer.contact" },
  { to: "/impressum", key: "footer.impressum" },
  { to: "/privacy", key: "footer.privacy" },
  { to: "/terms", key: "footer.terms" },
  { to: "/report-illegal", key: "footer.reportIllegal" },
] as const;

/**
 * The city pages are the site's front door for search — someone types
 * "Zwischenmiete Mannheim" before they know Zwihome exists — so the footer links
 * the ones people look for first from every page. The rest are one chip away
 * from any city page.
 */
const FOOTER_CITIES = CITY_PAGES.filter((page) => page.city.popular);

export function SiteFooter() {
  const { lang, t } = useLang();
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-white/10 pt-10 pb-28 md:pb-10">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 sm:px-6 md:grid-cols-[1.8fr_1fr]">
        <div className="space-y-3">
          <div className="flex items-center gap-2.5">
            <ZwiMark className="size-5 shrink-0 text-gold" />
            <span className="font-brand text-[15px] font-bold tracking-[-0.045em] text-white">
              Zwihome
            </span>
          </div>
          <p className="max-w-sm text-[12.5px] leading-relaxed text-white/50">
            {t("footer.tagline")}
          </p>
        </div>

        <nav aria-label={t("footer.siteInfo")} className="flex flex-col gap-2 text-[12.5px]">
          {footerLinks.map(({ to, key }) => (
            <Link
              key={to}
              to={to}
              className="w-fit text-white/60 underline-offset-4 transition-colors hover:text-white hover:underline"
            >
              {t(key)}
            </Link>
          ))}
        </nav>
      </div>

      <nav
        aria-label={t("city.otherCities")}
        className="mx-auto mt-8 max-w-6xl border-t border-white/10 px-4 pt-6 sm:px-6"
      >
        <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-white/35">
          {t("city.otherCities")}
        </p>
        <ul className="mt-2.5 flex flex-wrap gap-x-3 gap-y-1.5">
          {FOOTER_CITIES.map((page) => (
            <li key={page.slug}>
              <Link
                to="/city/$slug"
                params={{ slug: page.slug }}
                search={{ lang }}
                aria-label={cityLabel(page.city.name, lang)}
                className="text-[12px] text-white/55 underline-offset-4 transition-colors hover:text-white hover:underline"
              >
                {cityLabel(page.city.name, lang)}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <div className="mx-auto mt-8 max-w-6xl border-t border-white/10 px-4 py-4 text-[11.5px] text-white/40 sm:px-6">
        {t("footer.rights", { year })}
      </div>
    </footer>
  );
}
