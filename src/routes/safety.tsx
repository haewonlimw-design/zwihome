import { Link, createFileRoute } from "@tanstack/react-router";
import { ShieldAlert } from "lucide-react";

import { InfoIntro, InfoLayout, InfoOutro } from "@/components/info-page";
import { useLang } from "@/hooks/use-lang";
import type { TKey } from "@/lib/i18n";

export const Route = createFileRoute("/safety")({
  head: () => ({
    meta: [
      { title: "Safety rules — Zwihome" },
      {
        name: "description",
        content:
          "How to rent a room in Germany without losing money: see the room first, sign the sublease before the deposit, never pay by gift card or crypto, and get the landlord's permission for Anmeldung.",
      },
      { property: "og:title", content: "Safety rules — Zwihome" },
      {
        property: "og:description",
        content:
          "The four rules that decide whether a sublet in Germany is real — on one page, in fifteen languages.",
      },
    ],
  }),
  component: SafetyPage,
});

/** The four rules already printed on a room page, gathered on one page. */
const RULES: TKey[] = ["detail.safety1", "detail.safety2", "detail.safety3", "detail.safety4"];

/**
 * The safety page, reached from `/about` after the reader has finished it. The
 * words are the ones the board and every room page already print, so the page
 * speaks in all fifteen languages without a second translation to keep in step.
 */
function SafetyPage() {
  const { lang, t } = useLang();

  return (
    <InfoLayout title={t("safety.more")}>
      <InfoIntro>
        <span className="font-semibold text-ink">{t("safety.title")}.</span> {t("safety.body")}
      </InfoIntro>

      <section className="mt-8 space-y-3">
        <h2 className="flex items-center gap-2 font-display text-[16px] font-semibold leading-snug tracking-[-0.01em] text-ink">
          <ShieldAlert className="size-4 shrink-0 text-warning" aria-hidden="true" />
          {t("detail.safetyTitle")}
        </h2>
        <ul className="list-disc space-y-2 pl-5 text-[14.5px] leading-[1.75] text-ink/85 marker:text-gold-ink/70">
          {RULES.map((rule) => (
            <li key={rule}>{t(rule)}</li>
          ))}
        </ul>
      </section>

      <InfoOutro>
        <Link
          to="/terms"
          search={{ lang }}
          className="font-medium text-ink underline underline-offset-4"
        >
          {t("footer.terms")}
        </Link>
      </InfoOutro>
    </InfoLayout>
  );
}
