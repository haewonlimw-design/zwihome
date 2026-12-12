import { Link, createFileRoute } from "@tanstack/react-router";

import {
  InfoIntro,
  InfoLayout,
  InfoOutro,
  InfoSafetyLink,
  InfoSections,
} from "@/components/info-page";
import { ShareZwi } from "@/components/share-zwi";
import { SupportZwi } from "@/components/support-zwi";
import { useLang } from "@/hooks/use-lang";
import { ABOUT } from "@/lib/about";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About — Zwihome" },
      {
        name: "description",
        content:
          "Zwihome is a free notice board for temporary sublets in Germany, built and run by a music student in Berlin: no broker, no commission, no deposits.",
      },
      { property: "og:title", content: "About — Zwihome" },
      {
        property: "og:description",
        content:
          "A free notice board for Zwischenmiete in Germany, run by one student in Berlin — no broker, no fees, no payments.",
      },
    ],
  }),
  component: AboutPage,
});

function AboutPage() {
  const { lang, t } = useLang();
  const doc = ABOUT[lang];

  return (
    <InfoLayout title={doc.title}>
      <InfoIntro>{doc.intro}</InfoIntro>
      <InfoSections sections={doc.sections} />
      {doc.outro ? <InfoOutro>{doc.outro}</InfoOutro> : null}

      {/* After the last line, where a reader who has finished the page looks:
          one way back to the board and one gesture that passes Zwihome on. Three
          pills sat here before and competed with each other; two are left, and
          the gold one is the only strong colour on the card. The safety rule
          closes the page underneath them as a footnote, not as a warning box. */}
      <div className="mt-7 flex flex-col gap-2.5 sm:flex-row">
        <Link
          to="/"
          className="inline-flex h-11 w-full items-center justify-center rounded-full bg-primary px-5 text-[13.5px] font-semibold text-primary-foreground transition-colors hover:bg-primary-hover sm:flex-1"
        >
          {t("about.browseCta")}
        </Link>
        <ShareZwi className="sm:flex-1" />
      </div>

      {/* Under the two ways on, and above the safety footnote: a reader who has
          finished the page and found it useful can leave €2 for the server. */}
      <SupportZwi />

      <InfoSafetyLink />
    </InfoLayout>
  );
}
