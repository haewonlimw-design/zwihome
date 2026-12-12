import { Link } from "@tanstack/react-router";
import { Plus, Search, User } from "lucide-react";

import { useLang } from "@/hooks/use-lang";

/**
 * Mobile-only tab bar: a floating deep-green pill with search and account
 * either side of the post button, which stands white between them.
 */
export function BottomNav() {
  const { t } = useLang();

  return (
    <nav
      aria-label={t("nav.menu")}
      className="fixed inset-x-0 bottom-0 z-40 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:hidden"
    >
      <div className="mx-auto flex max-w-md items-center gap-1 rounded-full border border-white/10 bg-shell-deep/95 px-2 py-1.5 shadow-[0_14px_40px_-12px_rgba(0,0,0,0.7)] backdrop-blur-md">
        <Link
          to="/"
          activeOptions={{ exact: true }}
          className="flex flex-1 items-center justify-center gap-2 rounded-full px-2 py-1.5 text-[11.5px] font-medium text-white/65 transition-colors data-[status=active]:text-white"
        >
          <Search className="size-[19px]" strokeWidth={1.9} aria-hidden="true" />
          {t("nav.search")}
        </Link>

        <Link
          to="/post"
          aria-label={t("nav.post")}
          className="mx-0.5 grid size-11 shrink-0 place-items-center rounded-full bg-gold text-gold-ink shadow-[0_6px_18px_-8px_rgba(0,0,0,0.9)] transition-transform active:scale-95"
        >
          <Plus className="size-5" strokeWidth={2.4} aria-hidden="true" />
        </Link>

        <Link
          to="/account"
          className="flex flex-1 items-center justify-center gap-2 rounded-full px-2 py-1.5 text-[11.5px] font-medium text-white/65 transition-colors data-[status=active]:text-white"
        >
          <User className="size-[19px]" strokeWidth={1.9} aria-hidden="true" />
          {t("nav.account")}
        </Link>
      </div>
    </nav>
  );
}
