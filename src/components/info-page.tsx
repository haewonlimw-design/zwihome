import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, ShieldAlert } from "lucide-react";

import { useLang } from "@/hooks/use-lang";
import type { InfoSection as InfoSectionText } from "@/lib/about";

/**
 * The reading pages (`/about`, `/contact`, `/safety`) printed on the same ivory
 * card as the legal pages: the title is the first thing a reader looks for, so
 * it stays in the light header colour on the green field, and the text below is
 * dark on paper. Nothing here is a legal document, so there is no authoritative
 * German copy underneath.
 *
 * These pages are read, not scanned, so the column is held to one comfortable
 * measure (about 75 characters) and the card never grows wider than that: a
 * longer line loses the reader halfway through a paragraph.
 */
export function InfoLayout({ title, children }: { title: string; children: ReactNode }) {
  const { t } = useLang();

  return (
    <article className="mx-auto max-w-2xl px-4 py-8 pb-28 text-white sm:px-6 md:pb-10">
      <h1 className="text-[25px] font-semibold leading-tight tracking-[-0.03em] text-white sm:text-[29px]">
        {title}
      </h1>
      <div className="mt-5 rounded-3xl bg-paper p-5 text-ink shadow-card sm:p-7">{children}</div>
      <p className="mt-6 border-t border-white/10 pt-4 text-xs leading-relaxed text-white/60">
        {t("footer.tagline")}
      </p>
    </article>
  );
}

/** The one-sentence answer, set apart above the text the way the legal pages do. */
export function InfoIntro({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-xl border border-line bg-secondary px-4 py-3.5 text-[14px] leading-relaxed text-ink-soft">
      {children}
    </p>
  );
}

/** The closing line, signed by the operator, set apart from the sections above. */
export function InfoOutro({ children }: { children: ReactNode }) {
  return (
    <p className="mt-8 border-t border-line pt-5 text-[14px] leading-relaxed text-ink/85">
      {children}
    </p>
  );
}

/**
 * The way from `/about` to the safety rules, printed after the last line of the
 * page: the one rule in a quiet line and a link that opens `/safety` in the
 * language the reader is already reading in.
 *
 * It used to be a large amber box with its own button, and it pulled the eye
 * away from the page it was closing. The rule still has to be read before
 * anyone sends money, so it stays — as a footnote under a hairline: one line of
 * text, and the link at its end.
 */
export function InfoSafetyLink() {
  const { lang, t } = useLang();

  return (
    <div className="mt-6 flex items-start gap-2 border-t border-line pt-4">
      <ShieldAlert className="mt-[3px] size-3.5 shrink-0 text-gold-ink/60" aria-hidden="true" />
      <div className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-2 gap-y-0.5 text-[12.5px] leading-relaxed text-ink-soft">
        <p className="min-w-0 flex-1">{t("safety.title")}</p>
        <Link
          to="/safety"
          search={{ lang }}
          className="group ml-auto inline-flex shrink-0 items-center gap-0.5 font-semibold whitespace-nowrap text-gold-ink hover:underline"
        >
          {t("safety.more")}
          <ArrowRight
            className="size-3.5 transition-transform group-hover:translate-x-0.5"
            strokeWidth={2.4}
            aria-hidden="true"
          />
        </Link>
      </div>
    </div>
  );
}

/**
 * The sections of a reading page, one breath at a time: a heading a reader can
 * jump between, and paragraphs short enough to finish. The dot in front of each
 * heading is the only ornament — it is what makes the hierarchy readable when
 * the page is skimmed rather than read.
 */
export function InfoSections({
  sections,
  className = "mt-8 space-y-7 sm:space-y-8",
}: {
  sections: InfoSectionText[];
  className?: string;
}) {
  return (
    <div className={className}>
      {sections.map((section) => (
        <section key={section.heading} className="space-y-3">
          <h2 className="flex items-center gap-2 font-display text-[16px] font-semibold leading-snug tracking-[-0.01em] text-ink">
            <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-gold-ink/80" />
            {section.heading}
          </h2>
          {section.paragraphs.map((paragraph) => (
            <p key={paragraph} className="text-[14.5px] leading-[1.75] text-ink/85">
              {paragraph}
            </p>
          ))}
        </section>
      ))}
    </div>
  );
}
