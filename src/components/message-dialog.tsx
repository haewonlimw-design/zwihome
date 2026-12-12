import { Link, useNavigate } from "@tanstack/react-router";
import { MessageSquare } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useAuth } from "@/hooks/use-auth";
import { useLang } from "@/hooks/use-lang";
import { supabase } from "@/integrations/supabase/client";
import { notifyChatMessage } from "@/lib/chat-email.functions";
import { currentPath } from "@/lib/return-path";
import { cn } from "@/lib/utils";

type Props = { listingId: string; ownerId: string; title: string };

/**
 * Starts a conversation about a listing and sends the first message. The database
 * trigger sets the owner and refuses messaging your own listing.
 */
export function MessageDialog({
  listingId,
  ownerId,
  title,
  triggerClassName,
  label,
}: Props & { triggerClassName?: string; label?: string }) {
  const { t } = useLang();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [body, setBody] = useState("");
  const [sending, setSending] = useState(false);
  const [conversationId, setConversationId] = useState<string | null>(null);

  const send = async () => {
    if (!user) {
      toast(t("message.login"));
      return;
    }
    const text = body.trim();
    if (text.length === 0) return;
    setSending(true);

    let id = conversationId;
    if (!id) {
      const { data: existing } = await supabase
        .from("conversations")
        .select("id")
        .eq("listing_id", listingId)
        .eq("renter_id", user.id)
        .maybeSingle();
      if (existing) {
        id = existing.id;
      } else {
        const { data: created, error } = await supabase
          .from("conversations")
          .insert({ listing_id: listingId, renter_id: user.id, owner_id: ownerId })
          .select("id")
          .single();
        if (error || !created) {
          // A simultaneous insert can win the race; re-read before giving up.
          const { data: retry } = await supabase
            .from("conversations")
            .select("id")
            .eq("listing_id", listingId)
            .eq("renter_id", user.id)
            .maybeSingle();
          if (!retry) {
            setSending(false);
            toast.error(t("message.error"));
            return;
          }
          id = retry.id;
        } else {
          id = created.id;
        }
      }
    }

    const { data: inserted, error: messageError } = await supabase
      .from("messages")
      .insert({ conversation_id: id, sender_id: user.id, body: text.slice(0, 2000) })
      .select("id")
      .maybeSingle();
    setSending(false);

    if (messageError) {
      toast.error(t("message.error"));
      return;
    }
    // The other side hears about it by email if they left that on; the chat
    // screen never waits for the mail.
    if (inserted?.id) {
      void notifyChatMessage({ data: { messageId: inserted.id } }).catch(() => undefined);
    }
    setConversationId(id);
    setBody("");
  };

  // Signed out: the dialog would only be a wall of text. Go straight to the
  // sign-up screen and come back to this room afterwards — with the board
  // language and filters the visitor arrived with.
  if (!user) {
    return (
      <Button
        size="lg"
        className={cn("w-full", triggerClassName)}
        onClick={() => void navigate({ to: "/auth", search: { redirect: currentPath() } })}
      >
        <MessageSquare aria-hidden="true" />
        {label ?? t("detail.message")}
      </Button>
    );
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setBody("");
      }}
    >
      <DialogTrigger asChild>
        <Button size="lg" className={cn("w-full", triggerClassName)}>
          <MessageSquare aria-hidden="true" />
          {label ?? t("detail.message")}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("message.title")}</DialogTitle>
          <DialogDescription>
            {title} · {t("message.hint")}
          </DialogDescription>
        </DialogHeader>

        {conversationId ? (
          <div className="space-y-3 py-2">
            <p className="font-display text-base font-semibold">{t("message.sent")}</p>
            <p className="text-sm text-muted-foreground">{t("message.sentBody")}</p>
            <Button asChild variant="outline" className="w-full">
              <Link
                to="/messages/$id"
                params={{ id: conversationId }}
                onClick={() => setOpen(false)}
              >
                {t("message.open")}
              </Link>
            </Button>
          </div>
        ) : (
          <>
            <textarea
              className="min-h-28 w-full rounded-md border border-input bg-card p-3 text-base focus-visible:outline-2 focus-visible:outline-ring sm:text-sm"
              placeholder={t("message.placeholder")}
              maxLength={2000}
              value={body}
              onChange={(event) => setBody(event.target.value)}
            />
            <p className="text-sm text-muted-foreground">{t("safety.body")}</p>
          </>
        )}

        <DialogFooter>
          {conversationId ? (
            <Button onClick={() => setOpen(false)}>{t("common.close")}</Button>
          ) : (
            <>
              <Button variant="ghost" onClick={() => setOpen(false)}>
                {t("common.cancel")}
              </Button>
              <Button onClick={() => void send()} disabled={sending || body.trim().length === 0}>
                {sending ? t("message.sending") : t("message.send")}
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
