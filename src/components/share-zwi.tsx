import { Check, Share2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { useLang } from "@/hooks/use-lang";
import { SITE_URL } from "@/lib/site";
import { cn } from "@/lib/utils";

/**
 * The last gesture of a reading page: handing Zwihome to a friend.
 *
 * A phone gets its own share sheet first — the friend receives the line in the
 * chat app the two of them already use — and a browser without one gets the
 * same line copied, so a press never ends in nothing. Zwihome writes only the
 * clipboard; no message is sent anywhere from here.
 */
export function ShareZwi({ className }: { className?: string }) {
  const { t } = useLang();
  const [copied, setCopied] = useState(false);

  const share = async () => {
    const text = t("about.shareText", { url: SITE_URL });

    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title: "Zwihome", text, url: SITE_URL });
        return;
      } catch (error) {
        // Closing the share sheet is a choice, not a failure: nothing to do.
        if ((error as DOMException | undefined)?.name === "AbortError") return;
      }
    }

    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      toast.success(t("about.shareCopied"));
      window.setTimeout(() => setCopied(false), 2400);
    } catch {
      // An insecure context or a refused permission: the reader can still copy
      // the address from the browser bar, so a plain hint is enough.
      toast.error(t("about.shareFailed"));
    }
  };

  return (
    <button
      type="button"
      onClick={() => void share()}
      className={cn(
        "inline-flex h-11 w-full items-center justify-center gap-2 rounded-full border border-line bg-paper px-5 text-[13.5px] font-semibold text-ink transition-colors hover:border-gold hover:bg-primary-soft focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none",
        className,
      )}
    >
      {copied ? (
        <Check className="size-4 text-success" aria-hidden="true" />
      ) : (
        <Share2 className="size-4" aria-hidden="true" />
      )}
      <span aria-live="polite">{copied ? t("about.shareCopied") : t("about.shareCta")}</span>
    </button>
  );
}
