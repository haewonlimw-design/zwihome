import { useNavigate } from "@tanstack/react-router";
import { Loader2, Search, Sparkles } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { useLang } from "@/hooks/use-lang";
import { filterCount } from "@/lib/ai-search";
import { parseSearchSentence } from "@/lib/ai.functions";
import type { Filters } from "@/lib/filters";

/**
 * "✨ 문장으로 찾기" — the visitor writes what they want in their own words and
 * the AI turns it into the same filters the panel uses. Open to guests, so
 * trying it never asks for an account first.
 */
export function AiSearch({ current }: { current: Filters }) {
  const { t } = useLang();
  const navigate = useNavigate();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);

  const run = async () => {
    const sentence = text.trim();
    if (busy || sentence.length < 3) return;
    setBusy(true);
    try {
      const result = await parseSearchSentence({ data: { text: sentence } });
      if (!result.ok) {
        toast.error(
          t(
            result.reason === "quota"
              ? "ai.quota"
              : result.reason === "none"
                ? "ai.none"
                : result.reason === "unavailable"
                  ? "ai.unavailable"
                  : "ai.failed",
          ),
        );
        return;
      }
      if (filterCount(result.filters) === 0) {
        toast(t("ai.none"));
        return;
      }
      toast.success(t("ai.applied"));
      void navigate({
        to: "/",
        search: () => ({
          ...result.filters,
          ...(current.view === "map" ? { view: "map" as const } : {}),
        }),
      });
    } catch {
      toast.error(t("ai.failed"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form
      className="flex h-[52px] min-w-0 flex-1 items-center gap-2 rounded-full border border-white/15 bg-white/10 pl-4 pr-1.5 backdrop-blur-md transition-colors focus-within:border-white/30 focus-within:bg-white/15 sm:pl-5 sm:pr-2"
      onSubmit={(event) => {
        event.preventDefault();
        void run();
      }}
    >
      <label className="flex min-w-0 flex-1 items-center gap-2.5">
        <Sparkles
          className="size-[17px] shrink-0 text-white/80"
          strokeWidth={2}
          aria-hidden="true"
        />
        <span className="sr-only">{t("ai.title")}</span>
        <input
          type="text"
          className="min-w-0 flex-1 bg-transparent text-[15px] text-white outline-none placeholder:text-white/65"
          maxLength={300}
          placeholder={t("ai.placeholder")}
          value={text}
          onChange={(event) => setText(event.target.value)}
          enterKeyHint="search"
          onKeyDown={(event) => {
            // Take Enter here as the search itself, so the key can never be
            // handed on to another control on the page (the language switch
            // beside the header once took it and flipped the site to German).
            // A composing Enter belongs to the Korean/Chinese IME, not to us.
            if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
            event.preventDefault();
            void run();
          }}
          aria-label={t("ai.title")}
        />
      </label>
      <button
        type="submit"
        disabled={busy || text.trim().length < 3}
        className="grid size-9 shrink-0 place-items-center rounded-full bg-white text-shell transition-colors hover:bg-gold-soft disabled:cursor-not-allowed disabled:opacity-40 sm:flex sm:w-auto sm:gap-1.5 sm:px-4"
      >
        {busy ? (
          <Loader2 className="size-4 animate-spin" aria-hidden="true" />
        ) : (
          <Search className="size-[18px] sm:hidden" strokeWidth={2.1} aria-hidden="true" />
        )}
        {/* One label, in the DOM once: read aloud on the phone where the button
            is an icon, shown next to it from the small breakpoint up. It names
            what the button does, so it never repeats the tab bar's "Search". */}
        <span className="sr-only text-[13px] font-semibold sm:not-sr-only">
          {busy ? t("ai.searching") : t("ai.search")}
        </span>
      </button>
    </form>
  );
}
