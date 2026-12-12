import { Link } from "@tanstack/react-router";
import { Plus } from "lucide-react";

import { LanguageSwitcher } from "@/components/language-switcher";
import { ZwiMark } from "@/components/zwi-mark";
import { Button } from "@/components/ui/button";
import { useLang } from "@/hooks/use-lang";

export function SiteHeader() {
  const { lang, t } = useLang();

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-shell/85 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-2 px-3 sm:gap-3 sm:px-6">
        <Link
          to="/"
          className="flex shrink-0 items-center gap-2 text-white"
          aria-label={lang === "ko" ? "Zwihome (쯔비홈)" : "Zwihome"}
        >
          <ZwiMark className="size-[30px] shrink-0 text-gold" />
          <span className="font-brand text-[22px] font-bold leading-none tracking-[-0.045em]">
            Zwihome
          </span>
          {lang === "ko" && (
            <span className="font-brand text-[13px] font-semibold leading-none tracking-[-0.02em] text-gold">
              쯔비홈
            </span>
          )}
        </Link>

        <span aria-hidden="true" className="hidden h-4 w-px bg-white/15 lg:block" />
        <p className="hidden min-w-0 truncate text-[12.5px] text-white/60 lg:block">
          {t("brand.tagline")}
        </p>

        <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-2">
          <Button
            asChild
            variant="ghost"
            size="sm"
            className="h-9 shrink-0 rounded-full px-1.5 text-[11.5px] font-medium text-white/80 hover:bg-white/10 hover:text-white sm:px-3 sm:text-[13px]"
          >
            {/* The page a reader shares or opens keeps the language in the link. */}
            <Link to="/about" search={{ lang }} className="whitespace-nowrap">
              {t("header.about")}
            </Link>
          </Button>
          <LanguageSwitcher />
          <Button
            asChild
            size="sm"
            className="h-9 gap-1.5 rounded-full bg-gold px-3 text-[13px] font-semibold text-gold-ink shadow-none hover:bg-gold-hover sm:px-3.5"
          >
            <Link to="/post">
              <Plus aria-hidden="true" />
              <span className="sm:hidden">{t("header.postShort")}</span>
              <span className="hidden sm:inline">{t("header.post")}</span>
            </Link>
          </Button>
        </div>
      </div>
    </header>
  );
}
