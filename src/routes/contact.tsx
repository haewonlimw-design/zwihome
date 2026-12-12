import { Link, createFileRoute } from "@tanstack/react-router";
import { Check, Copy, Mail } from "lucide-react";
import { useEffect, useState } from "react";

import { InfoIntro, InfoLayout, InfoSections } from "@/components/info-page";
import { useLang } from "@/hooks/use-lang";
import { CONTACT, CONTACT_EMAIL } from "@/lib/about";

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { title: "Contact — Zwihome" },
      {
        name: "description",
        content:
          "Write to Zwihome by email: questions, partnerships, correcting or removing a listing, and reports of scams or illegal offers.",
      },
      { property: "og:title", content: "Contact — Zwihome" },
    ],
  }),
  component: ContactPage,
});

function ContactPage() {
  const { lang, t } = useLang();
  const doc = CONTACT[lang];
  const [copied, setCopied] = useState(false);

  // The label goes back to "copy" after a moment, so the next reader of the
  // screen is not told something was copied when it was not.
  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 4000);
    return () => window.clearTimeout(timer);
  }, [copied]);

  const copyAddress = async () => {
    try {
      await navigator.clipboard.writeText(CONTACT_EMAIL);
      setCopied(true);
    } catch {
      // No clipboard (an old browser, a page not on https): the address above
      // stays selectable, which is the fallback.
    }
  };

  const mailto = `mailto:${CONTACT_EMAIL}`;

  return (
    <InfoLayout title={doc.title}>
      <InfoIntro>{doc.intro}</InfoIntro>

      <div className="mt-5 rounded-2xl border border-line bg-secondary p-4">
        <a
          href={mailto}
          className="block break-all font-display text-base font-semibold text-ink underline-offset-4 hover:underline sm:text-lg"
        >
          {CONTACT_EMAIL}
        </a>
        <div className="mt-3 flex flex-wrap gap-2">
          <a
            href={mailto}
            className="inline-flex items-center justify-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-hover"
          >
            <Mail className="size-4" aria-hidden="true" />
            {t("contactPage.mail")}
          </a>
          <button
            type="button"
            onClick={() => void copyAddress()}
            className="inline-flex items-center justify-center gap-2 rounded-full border border-line px-5 py-2.5 text-sm font-medium text-ink transition-colors hover:bg-paper"
          >
            {copied ? (
              <Check className="size-4" aria-hidden="true" />
            ) : (
              <Copy className="size-4" aria-hidden="true" />
            )}
            <span aria-live="polite">
              {copied ? t("contactPage.copied") : t("contactPage.copy")}
            </span>
          </button>
        </div>
      </div>

      <InfoSections sections={doc.sections} className="mt-6 space-y-6" />

      <Link
        to="/report-illegal"
        className="mt-6 inline-flex items-center justify-center rounded-full border border-line px-5 py-2.5 text-sm font-medium text-ink transition-colors hover:bg-secondary"
      >
        {t("footer.reportIllegal")}
      </Link>
    </InfoLayout>
  );
}
