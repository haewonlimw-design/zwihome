import { ArrowUpRight, HeartHandshake } from "lucide-react";

import { useLang } from "@/hooks/use-lang";
import { SUPPORT_URL } from "@/lib/site";

/**
 * The one way to give Zwihome money, at the end of `/about` where a reader who has
 * just finished the page decides what to do with it.
 *
 * It is not a third pill beside "browse" and "share": a contribution is a
 * different kind of act from reading on or passing the link to a friend, so it
 * sits in its own quiet block under a hairline, and the label says what the
 * money is for. The €2 is a voluntary contribution to hosting and running
 * costs — not a fee, not a share, and not connected to any room or contract —
 * and the sentence above the button says so before anyone presses it. A host's
 * own words live on the listing; this page never implies that paying changes
 * what a reader sees or gets.
 *
 * Stripe hosts the page (buy.stripe.com), so the button opens a new tab and
 * leaves the reading page where it is; Zwihome itself never sees a card.
 */
export function SupportZwi() {
  const { t } = useLang();

  return (
    <div className="mt-7 rounded-2xl border border-line bg-secondary p-4">
      <div className="flex items-start gap-2.5">
        <HeartHandshake className="mt-0.5 size-4 shrink-0 text-gold-ink/70" aria-hidden="true" />
        <p className="min-w-0 flex-1 text-[12.5px] leading-relaxed text-ink-soft">
          {t("about.supportBody")}
        </p>
      </div>
      <a
        href={SUPPORT_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-3 inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-full border border-gold-ink/25 bg-paper px-4 text-[13px] font-semibold text-gold-ink transition-colors hover:border-gold hover:bg-primary-soft focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none sm:w-auto"
      >
        {t("about.supportCta")}
        <ArrowUpRight className="size-3.5" strokeWidth={2.4} aria-hidden="true" />
      </a>
    </div>
  );
}
