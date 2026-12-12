import { Link } from "@tanstack/react-router";
import { Lock } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useLang } from "@/hooks/use-lang";

/**
 * What a screen that needs a member account or a live Seoul database says
 * while the board is still opening: the page stays reachable, so an old link
 * or a bookmark lands on an explanation instead of an error.
 */
export function BetaPage({ title }: { title?: string }) {
  const { t } = useLang();
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center px-5 py-16 text-center text-white">
      <span className="grid size-12 place-items-center rounded-full border border-white/20 bg-white/10">
        <Lock className="size-5 text-gold" strokeWidth={1.9} aria-hidden="true" />
      </span>
      <h1 className="mt-4 text-[22px] font-semibold tracking-[-0.03em]">{title ?? t("beta.title")}</h1>
      <p className="mt-2 text-[13.5px] leading-relaxed text-white/65">{t("beta.body")}</p>
      <Button asChild className="mt-6 rounded-full bg-gold px-5 text-gold-ink hover:bg-gold-hover">
        <Link to="/" search={{}}>
          {t("beta.back")}
        </Link>
      </Button>
    </div>
  );
}
