import { ChevronDown, Globe } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { useLang } from "@/hooks/use-lang";
import { LANGS, LANG_LABEL, LANG_NATIVE, type Lang } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/**
 * Language switch: it changes the UI language and the board you browse.
 *
 * Fifteen languages do not fit in one row of buttons on a phone, so the switch
 * has two shapes: a native select on small screens (the phone's own picker,
 * which never overflows) and a button that opens a two-column list on larger
 * ones. Both write the same choice.
 */
export function LanguageSwitcher({ className }: { className?: string }) {
  const { lang, setLang, t } = useLang();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (event: PointerEvent) => {
      if (!box.current?.contains(event.target as Node)) setOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  return (
    <div ref={box} className={cn("relative shrink-0", className)}>
      {/* The phone's own picker: no row of fifteen buttons to overflow. */}
      <select
        aria-label={t("footer.language")}
        value={lang}
        onChange={(event) => setLang(event.target.value as Lang)}
        className="h-9 max-w-[6.75rem] rounded-full border border-white/15 bg-white/10 px-2.5 text-[12px] font-medium text-white backdrop-blur-md sm:hidden"
      >
        {LANGS.map((code) => (
          <option key={code} value={code} className="bg-shell text-white">
            {LANG_NATIVE[code]}
          </option>
        ))}
      </select>

      <button
        type="button"
        aria-label={t("footer.language")}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
        className="hidden h-9 items-center gap-1 rounded-full border border-white/15 bg-white/10 px-2.5 text-[12px] font-medium text-white/80 backdrop-blur-md transition-colors hover:text-white sm:inline-flex"
      >
        <Globe aria-hidden="true" className="size-3.5" />
        {LANG_LABEL[lang]}
        <ChevronDown aria-hidden="true" className="size-3" />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label={t("footer.language")}
          className="absolute right-0 top-full z-50 mt-2 grid w-60 grid-cols-2 gap-1 rounded-2xl border border-white/15 bg-shell/95 p-2 shadow-xl backdrop-blur-xl"
        >
          {LANGS.map((code) => (
            <button
              key={code}
              type="button"
              role="option"
              aria-selected={lang === code}
              onClick={() => {
                setLang(code);
                setOpen(false);
              }}
              className={cn(
                "flex items-center gap-1.5 rounded-xl px-2 py-1.5 text-left text-[12px] transition-colors",
                lang === code
                  ? "bg-white text-shell"
                  : "text-white/75 hover:bg-white/10 hover:text-white",
              )}
            >
              <span className="w-6 shrink-0 text-[10.5px] font-semibold tracking-wide opacity-70">
                {LANG_LABEL[code]}
              </span>
              <span className="truncate">{LANG_NATIVE[code]}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
