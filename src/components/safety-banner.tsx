import { Link } from "@tanstack/react-router";
import { ShieldAlert } from "lucide-react";

import { useLang } from "@/hooks/use-lang";

/**
 * Always visible, never dismissible: the one warning every visitor must read.
 * It sits above the page content in a soft warm band so it reads as a notice,
 * not as an advertisement.
 */
export function SafetyBanner() {
  const { t } = useLang();

  return (
    <div className="border-b border-warning/35 bg-warning-soft text-warning-foreground">
      <div className="mx-auto flex max-w-6xl items-start gap-2 px-4 py-2 sm:items-center sm:px-6">
        <ShieldAlert
          className="mt-[3px] size-3.5 shrink-0 text-warning sm:mt-0"
          strokeWidth={2}
          aria-hidden="true"
        />
        <p className="min-w-0 flex-1 text-[12.5px] leading-snug">
          <span className="font-medium">{t("safety.title")}</span>
          <span className="hidden text-warning-foreground/70 sm:inline">
            {" — "}
            {t("safety.body")}
          </span>
        </p>
        <Link
          to="/terms"
          className="shrink-0 text-[12.5px] font-medium underline decoration-warning-foreground/30 underline-offset-2 transition-colors hover:decoration-warning-foreground"
        >
          {t("safety.more")}
        </Link>
      </div>
    </div>
  );
}
