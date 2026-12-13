import { Link, createFileRoute } from "@tanstack/react-router";

import {
  InfoIntro,
  InfoLayout,
  InfoOutro,
  InfoSafetyLink,
  InfoSections,
} from "@/components/info-page";
import { ShareZwi } from "@/components/share-zwi";
import { useLang } from "@/hooks/use-lang";
import { ABOUT } from "@/lib/about";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "Zwihome 소개 — 서울 단기 전대" },
      {
        name: "description",
        content:
          "Zwihome is a free notice board for short-term sublets in Seoul, built and run by one student: no broker, no commission, no deposits.",
      },
      { property: "og:title", content: "About Zwihome" },
      {
        property: "og:description",
        content:
          "A free notice board for Seoul sublets, in fifteen languages — no broker, no tenant fee, no payments.",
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

      <InfoSafetyLink />
    </InfoLayout>
  );
}
