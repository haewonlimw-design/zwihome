import { useLang } from "@/hooks/use-lang";
import { AUTHORITATIVE, LEGAL, type LegalDoc, type LegalPage } from "@/lib/legal";

const SOURCE_LABEL = "한국어 — 기준 본문";

function DocBody({ doc, compact = false }: { doc: LegalDoc; compact?: boolean }) {
  return (
    <>
      {!compact && (
        <p className="rounded-xl border border-line bg-secondary px-4 py-3 text-sm leading-relaxed text-ink-soft">
          {doc.intro}
        </p>
      )}
      <div className={compact ? "mt-4 space-y-4" : "mt-6 space-y-6"}>
        {doc.sections.map((section) => (
          <section key={section.heading} className="space-y-2">
            <h2
              className={
                compact
                  ? "font-display text-sm font-semibold text-ink"
                  : "font-display text-base font-semibold text-ink"
              }
            >
              {section.heading}
            </h2>
            {section.paragraphs.map((paragraph) => (
              <p
                key={paragraph}
                className="whitespace-pre-line text-sm leading-relaxed text-ink/85"
              >
                {paragraph}
              </p>
            ))}
          </section>
        ))}
      </div>
    </>
  );
}

/**
 * One legal document in the visitor's language, printed on an ivory card on the
 * green field: the page title stays in the light header colour, the reading text
 * is dark on paper so it is legible on every band of the page. The Korean text
 * is the authoritative one for Zwihome, so it is always reachable below the
 * translation.
 */
export function LegalDocPage({ page }: { page: LegalPage }) {
  const { lang, t } = useLang();
  const doc = LEGAL[page][lang];

  return (
    <article className="mx-auto max-w-3xl px-4 pb-28 py-8 text-white sm:px-6 md:pb-10">
      {/* On the deep green field nothing here may inherit the body's ink colour:
          the page title is the first thing a reader looks for, so it is set to
          ivory white, and the honest label above it to white at 75%. */}
      <p className="text-[11px] uppercase tracking-wide text-white/75">{t("legal.updated")}</p>
      <h1 className="mt-1 text-2xl font-semibold tracking-[-0.03em] text-white sm:text-3xl">
        {doc.title}
      </h1>

      <div className="mt-5 rounded-3xl bg-paper p-5 text-ink shadow-card sm:p-7">
        <DocBody doc={doc} />

        <details className="mt-8 rounded-xl border border-line bg-secondary px-4 py-3 text-ink">
          <summary className="cursor-pointer text-sm font-medium text-ink">{SOURCE_LABEL}</summary>
          <div className="pt-2">
            <DocBody doc={LEGAL[page][AUTHORITATIVE]} compact />
          </div>
        </details>
      </div>

      <p className="mt-6 border-t border-white/10 pt-4 text-xs leading-relaxed text-white/60">
        {t("footer.tagline")}
      </p>
    </article>
  );
}
