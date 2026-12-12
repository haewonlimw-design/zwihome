import { Check, Share2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { useLang } from "@/hooks/use-lang";
import { cityLabel } from "@/lib/cities";
import { formatEuro } from "@/lib/i18n";
import { priceUnitKey } from "@/lib/price-unit";
import { listingShareUrl } from "@/lib/share-listing";

/**
 * One press copies a two-line summary of the room — title, place, rent and
 * dates, then the link in the reader's language — so it can go straight into a
 * WhatsApp group, a KakaoTalk chat or a forum. The clipboard is the only thing
 * written; nothing is sent anywhere by Zwihome.
 */
export function ShareListing({
  listingId,
  title,
  city,
  rent,
  unit,
  stay,
  className,
}: {
  listingId: string;
  title: string;
  city: string;
  rent: number;
  unit: Parameters<typeof priceUnitKey>[0];
  stay: string;
  className?: string;
}) {
  const { lang, t } = useLang();
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    const url = listingShareUrl(listingId, lang, window.location.origin);
    const text = t("detail.shareText", {
      title,
      city: cityLabel(city, lang),
      rent: formatEuro(rent),
      unit: t(priceUnitKey(unit)),
      stay,
      url,
    });
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      toast.success(t("detail.shareCopied"));
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // An insecure context or a refused permission: the reader can still copy
      // the address from the browser bar, so a plain hint is enough.
      toast.error(t("detail.shareFailed"));
    }
  };

  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      className={className}
      onClick={() => void copy()}
      aria-label={t("detail.shareCopy")}
      title={t("detail.shareCopy")}
    >
      {copied ? <Check aria-hidden="true" /> : <Share2 aria-hidden="true" />}
      <span className="hidden sm:inline">{t("detail.shareCopy")}</span>
    </Button>
  );
}
