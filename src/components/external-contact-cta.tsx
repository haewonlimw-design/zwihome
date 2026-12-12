import { Link } from "@tanstack/react-router";
import { Check, Copy, ExternalLink, MessageCircle } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { useLang } from "@/hooks/use-lang";
import { recordContactClick } from "@/lib/contact-clicks";
import { SITE_ORIGIN, contactIntroMessage, hostLanguage } from "@/lib/contact-intro";
import { externalContactHref, externalContactKind } from "@/lib/external-contact";
import type { Lang } from "@/lib/i18n";
import { LANG_NATIVE } from "@/lib/i18n";
import { currentPath } from "@/lib/return-path";

/** The browser's own address, so the room link in the message is the one seen. */
function origin(): string {
  return typeof window === "undefined" || !window.location.origin
    ? SITE_ORIGIN
    : window.location.origin;
}

async function writeClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

/**
 * A proxy-posted room: there is no Zwihome chat. A guest is sent to sign up first
 * and comes back to this page; a signed-in visitor presses once to see the
 * contact.
 *
 * The panel answers the host's side of that jump. A room arranged on Facebook,
 * Instagram, KakaoTalk or by mail arrives as a message from a stranger, so the
 * visitor gets a ready first line — written in the language the host used for
 * the post, because that is the one the host reads without translating — and a
 * one-press "copy & open" that makes it the first thing the host sees. The
 * explanation around it stays in the visitor's own UI language.
 *
 * Every press that takes the contact out of Zwihome (opening the link, or copying
 * the address itself) is counted once for the host, who sees "문의 클릭 N회" on
 * /account.
 */
export function ExternalContactCta({
  listingId,
  value,
  listingLanguage,
}: {
  listingId: string;
  value: string;
  listingLanguage: Lang;
}) {
  const { t } = useLang();
  const { user } = useAuth();
  const [shown, setShown] = useState(false);
  const [copiedContact, setCopiedContact] = useState(false);
  const [copiedIntro, setCopiedIntro] = useState(false);

  const kind = externalContactKind(value);
  const host = hostLanguage(listingLanguage);
  const intro = contactIntroMessage(listingLanguage, listingId, origin());
  // A mail address carries the sentence as the mail's body; a page opens as is.
  const href = externalContactHref(value, kind === "email" ? intro : undefined);

  const flash = (set: (next: boolean) => void) => {
    set(true);
    window.setTimeout(() => set(false), 2000);
  };

  const copyContact = async () => {
    if (await writeClipboard(value)) {
      flash(setCopiedContact);
      toast.success(t("contact.contactCopied"));
      // The address is now out of Zwihome, which is what the host is counting.
      void recordContactClick(listingId);
    } else {
      toast.error(t("common.error"));
    }
  };

  const copyIntro = async () => {
    if (await writeClipboard(intro)) {
      flash(setCopiedIntro);
      toast.success(t("contact.introCopied"));
    } else {
      toast.error(t("common.error"));
    }
  };

  const countClick = () => void recordContactClick(listingId);

  if (!user) {
    return (
      <Button asChild size="lg" className="h-11 w-full">
        <Link to="/auth" search={{ mode: "signup", redirect: currentPath() }}>
          <MessageCircle aria-hidden="true" />
          {t("contact.cta")}
        </Link>
      </Button>
    );
  }

  return (
    <div className="space-y-2">
      <Button
        type="button"
        size="lg"
        className="h-11 w-full"
        onClick={() => setShown((current) => !current)}
        aria-expanded={shown}
      >
        <MessageCircle aria-hidden="true" />
        {shown ? t("contact.hide") : t("contact.cta")}
      </Button>

      {shown && (
        <div className="space-y-3 rounded-lg border border-border bg-secondary/60 p-3">
          <div>
            <p className="text-xs uppercase tracking-wide text-muted-foreground">
              {t("contact.label")}
            </p>
            <div className="mt-1 flex items-center gap-2">
              <span className="min-w-0 flex-1 break-all text-sm font-medium">{value}</span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void copyContact()}
                aria-label={t("contact.copy")}
                title={t("contact.copy")}
              >
                {copiedContact ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
              </Button>
            </div>
          </div>

          <div className="rounded-md border border-line bg-card p-2.5">
            <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-muted-foreground">
              {t("contact.introTitle")} · {LANG_NATIVE[host]}
            </p>
            <p
              data-intro
              className="mt-1 break-words text-[12.5px] leading-relaxed text-card-foreground"
            >
              {intro}
            </p>
          </div>

          <p className="text-[11.5px] leading-relaxed text-muted-foreground">
            {t("contact.introHint")}
          </p>

          <div className="space-y-1.5">
            {href ? (
              <Button asChild size="lg" className="h-11 w-full">
                <a
                  href={href}
                  {...(kind === "url" ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                  onClick={() => {
                    void copyIntro();
                    countClick();
                  }}
                >
                  <ExternalLink aria-hidden="true" />
                  {t("contact.copyOpen")}
                </a>
              </Button>
            ) : (
              <Button
                type="button"
                size="lg"
                className="h-11 w-full"
                onClick={() => void copyIntro()}
              >
                {copiedIntro ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
                {t("contact.copyOnly")}
              </Button>
            )}

            {href && (
              <div className="flex flex-wrap gap-1.5">
                <Button type="button" variant="outline" size="sm" onClick={() => void copyIntro()}>
                  {copiedIntro ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
                  {t("contact.copyOnly")}
                </Button>
                <Button asChild variant="outline" size="sm">
                  <a
                    href={href}
                    {...(kind === "url" ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                    onClick={countClick}
                  >
                    <ExternalLink aria-hidden="true" />
                    {t("contact.openWithout")}
                  </a>
                </Button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
