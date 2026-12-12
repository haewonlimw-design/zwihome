import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  CheckCircle2,
  Flag,
  Handshake,
  Languages,
  Loader2,
  Send,
  ShieldAlert,
  ShieldCheck,
  UserX,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { VerificationBadge } from "@/components/verification-badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/hooks/use-auth";
import { useLang } from "@/hooks/use-lang";
import { supabase } from "@/integrations/supabase/client";
import { translateMessage } from "@/lib/ai.functions";
import { notifyChatMessage } from "@/lib/chat-email.functions";
import {
  chatChannelName,
  detectTextLang,
  maskContacts,
  mergeMessages,
  needsTranslation,
  type ChatConversation,
  type ChatMessage,
} from "@/lib/chat";
import { detectFraudTerms, mergeFlaggedTerms } from "@/lib/fraud";
import { LANG_LOCALE, LANG_NATIVE, type Lang } from "@/lib/i18n";
import { closeBanner } from "@/lib/listing-close";
import { setListingStatus } from "@/lib/listing-status";

export const Route = createFileRoute("/messages/$id")({
  head: () => ({
    meta: [{ title: "대화 — 쯔비홈" }, { name: "robots", content: "noindex" }],
  }),
  component: ThreadPage,
});

function ThreadPage() {
  const { id } = Route.useParams();
  const { t } = useLang();
  const { user, ready } = useAuth();

  if (!ready) {
    return (
      <div className="mx-auto flex max-w-md items-center justify-center px-4 py-20 text-sm text-white/65">
        <Loader2 className="mr-2 size-4 animate-spin" aria-hidden="true" />
        {t("common.loading")}
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center text-white">
        <p className="text-sm text-white/65">{t("thread.login")}</p>
        <Button asChild className="mt-4">
          <Link to="/auth" search={{ redirect: `/messages/${id}` }}>
            {t("header.signIn")}
          </Link>
        </Button>
      </div>
    );
  }

  return <Thread conversationId={id} userId={user.id} />;
}

const REPORT_REASONS = [
  "report.reasonScam",
  "report.reasonWrong",
  "report.reasonOffensive",
  "report.reasonOther",
] as const;

function Thread({ conversationId, userId }: { conversationId: string; userId: string }) {
  const { t, lang } = useLang();
  const queryClient = useQueryClient();

  const [body, setBody] = useState("");
  const [sending, setSending] = useState(false);
  const [confirmSend, setConfirmSend] = useState(false);
  const [translations, setTranslations] = useState<Record<string, string>>({});
  const [translating, setTranslating] = useState<Record<string, boolean>>({});
  const [translationFailed, setTranslationFailed] = useState<Record<string, boolean>>({});
  const [showOriginal, setShowOriginal] = useState<Record<string, boolean>>({});
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});
  const [live, setLive] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportMessageId, setReportMessageId] = useState<string | null>(null);
  const [reportReason, setReportReason] =
    useState<(typeof REPORT_REASONS)[number]>("report.reasonScam");
  const [reportNote, setReportNote] = useState("");
  const [reportSending, setReportSending] = useState(false);
  const [reportDone, setReportDone] = useState(false);
  const [blocking, setBlocking] = useState(false);
  const [confirmClose, setConfirmClose] = useState(false);
  const [closing, setClosing] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const conversation = useQuery({
    queryKey: ["conversation", conversationId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("conversations")
        .select(
          "id, listing_id, owner_id, renter_id, listings(id, title, status), owner:profiles!conversations_owner_id_fkey(display_name, verified_type, verified_org), renter:profiles!conversations_renter_id_fkey(display_name, verified_type, verified_org)",
        )
        .eq("id", conversationId)
        .maybeSingle();
      if (error) throw error;
      return data as unknown as ChatConversation | null;
    },
  });

  const otherId = conversation.data
    ? conversation.data.renter_id === userId
      ? conversation.data.owner_id
      : conversation.data.renter_id
    : null;
  const otherName = conversation.data
    ? conversation.data.renter_id === userId
      ? conversation.data.owner?.display_name
      : conversation.data.renter?.display_name
    : null;
  const otherBadge = conversation.data
    ? conversation.data.renter_id === userId
      ? conversation.data.owner
      : conversation.data.renter
    : null;

  const messages = useQuery({
    queryKey: ["messages", conversationId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("messages")
        .select("id, sender_id, body, created_at, flagged, flagged_terms")
        .eq("conversation_id", conversationId)
        .order("created_at", { ascending: true });
      if (error) throw error;
      return (data ?? []) as ChatMessage[];
    },
  });

  const block = useQuery({
    queryKey: ["blocked", userId, otherId],
    enabled: Boolean(otherId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("blocked_users")
        .select("blocked_user_id")
        .eq("user_id", userId)
        .eq("blocked_user_id", otherId!)
        .maybeSingle();
      if (error) throw error;
      return Boolean(data);
    },
  });
  const blockedByMe = block.data === true;

  // Live updates: Supabase Realtime delivers every message inserted into this
  // conversation, for both sides. RLS decides who may receive it, so a stranger
  // who guesses the id sees nothing. The channel is removed on unmount so a
  // navigation away never leaves a socket behind.
  useEffect(() => {
    const channel = supabase
      .channel(chatChannelName(conversationId))
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `conversation_id=eq.${conversationId}`,
        },
        (payload) => {
          const incoming = payload.new as ChatMessage;
          queryClient.setQueryData<ChatMessage[]>(["messages", conversationId], (current) =>
            mergeMessages(current ?? [], [incoming]),
          );
        },
      )
      .subscribe((status) => setLive(status === "SUBSCRIBED"));

    return () => {
      setLive(false);
      void supabase.removeChannel(channel);
    };
  }, [conversationId, queryClient]);

  const messageList = messages.data ?? [];
  const lastMessageId = messageList.at(-1)?.id;

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: "end" });
  }, [lastMessageId]);

  const translateOne = useCallback(
    async (message: ChatMessage) => {
      if (translating[message.id]) return;
      const cacheKey = `zwi.chat.${lang}.${message.id}`;
      let cached: string | null = null;
      try {
        cached = window.sessionStorage.getItem(cacheKey);
      } catch {
        // Private mode can block storage; translating again is only a cost, not a loss.
      }
      if (cached) {
        setTranslations((prev) => ({ ...prev, [message.id]: cached }));
        setShowOriginal((prev) => ({ ...prev, [message.id]: false }));
        return;
      }
      setTranslating((prev) => ({ ...prev, [message.id]: true }));
      setTranslationFailed((prev) => ({ ...prev, [message.id]: false }));
      try {
        const result = await translateMessage({ data: { id: message.id, target: lang } });
        if (result.ok && result.text.trim().length > 0) {
          setTranslations((prev) => ({ ...prev, [message.id]: result.text }));
          setShowOriginal((prev) => ({ ...prev, [message.id]: false }));
          try {
            window.sessionStorage.setItem(cacheKey, result.text);
          } catch {
            // See above.
          }
        } else {
          setTranslationFailed((prev) => ({ ...prev, [message.id]: true }));
        }
      } catch {
        setTranslationFailed((prev) => ({ ...prev, [message.id]: true }));
      } finally {
        setTranslating((prev) => ({ ...prev, [message.id]: false }));
      }
    },
    [lang, translating],
  );

  const draftTerms = useMemo(() => detectFraudTerms(body), [body]);
  const draftTermText = draftTerms.join(", ");

  const send = async () => {
    const text = body.trim();
    if (text.length === 0 || sending) return;
    // Suspicious wording asks once more before it leaves the screen.
    if (draftTerms.length > 0 && !confirmSend) {
      setConfirmSend(true);
      return;
    }
    setSending(true);
    const { data: inserted, error } = await supabase
      .from("messages")
      .insert({ conversation_id: conversationId, sender_id: userId, body: text.slice(0, 2000) })
      .select("id")
      .maybeSingle();
    setSending(false);
    if (error) {
      toast.error(error.message.includes("blocked") ? t("chat.blockedSend") : t("thread.error"));
      return;
    }
    // One email to the other side, unless they turned chat emails off. Not
    // awaited: a mail problem must never hold the message back on screen.
    if (inserted?.id) {
      void notifyChatMessage({ data: { messageId: inserted.id } }).catch(() => undefined);
    }
    setBody("");
    setConfirmSend(false);
    await queryClient.invalidateQueries({ queryKey: ["messages", conversationId] });
  };

  const toggleBlock = async () => {
    if (!otherId || blocking) return;
    setBlocking(true);
    const { error } = blockedByMe
      ? await supabase
          .from("blocked_users")
          .delete()
          .eq("user_id", userId)
          .eq("blocked_user_id", otherId)
      : await supabase.from("blocked_users").insert({ user_id: userId, blocked_user_id: otherId });
    setBlocking(false);
    if (error) {
      toast.error(t("chat.blockError"));
      return;
    }
    await queryClient.invalidateQueries({ queryKey: ["blocked", userId, otherId] });
    toast.success(blockedByMe ? t("chat.unblock") : t("chat.block"));
  };

  const openReport = (messageId: string | null) => {
    setReportMessageId(messageId);
    setReportDone(false);
    setReportNote("");
    setReportReason("report.reasonScam");
    setReportOpen(true);
  };

  // The host of a live room is asked whether it went; the same write /account
  // uses marks it taken, which also takes it off the board.
  const isHost = conversation.data?.owner_id === userId;
  const roomStatus = conversation.data?.listings?.status ?? null;
  const closeState = closeBanner({ isHost, status: roomStatus });

  const closeRoom = async () => {
    const room = conversation.data?.listings;
    if (!room || closing) return;
    setClosing(true);
    const { error } = await setListingStatus(room.id, "rented");
    setClosing(false);
    if (error) {
      toast.error(t("thread.closeError"));
      return;
    }
    setConfirmClose(false);
    toast.success(t("thread.closeDone"));
    await queryClient.invalidateQueries({ queryKey: ["conversation", conversationId] });
    await queryClient.invalidateQueries({ queryKey: ["listings"] });
    await queryClient.invalidateQueries({ queryKey: ["my-listings", userId] });
  };

  const submitReport = async () => {
    if (reportSending) return;
    const listingId = conversation.data?.listing_id ?? null;
    if (!reportMessageId && !listingId) return;
    setReportSending(true);
    const reason = reportNote.trim() ? `${t(reportReason)}: ${reportNote.trim()}` : t(reportReason);
    const { error } = await supabase.from("reports").insert({
      reporter_id: userId,
      listing_id: reportMessageId ? null : listingId,
      message_id: reportMessageId,
      reason: reason.slice(0, 1000),
    });
    setReportSending(false);
    if (error) {
      toast.error(error.code === "23505" ? t("chat.reportAlready") : t("chat.reportError"));
      return;
    }
    setReportDone(true);
    toast.success(t("chat.reportSent"));
  };

  const time = (iso: string) =>
    new Date(iso).toLocaleString(lang === "ko" ? "ko-KR" : lang === "zh" ? "zh-CN" : "en-GB", {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });

  if (conversation.isPending) {
    return (
      <p className="mx-auto max-w-2xl px-4 py-16 text-sm text-white/65">{t("common.loading")}</p>
    );
  }

  if (!conversation.data) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center text-white">
        <p className="text-sm text-white/65">{t("thread.missing")}</p>
        <Button asChild variant="outline" className="mt-4">
          <Link to="/account">{t("thread.back")}</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-2xl flex-col px-4 pb-28 py-5 text-white sm:px-6 md:pb-8">
      <Button
        asChild
        variant="ghost"
        size="sm"
        className="-ml-2 mb-2 self-start text-white/65 hover:bg-white/10 hover:text-white"
      >
        <Link to="/account">
          <ArrowLeft aria-hidden="true" />
          {t("thread.back")}
        </Link>
      </Button>

      <div className="mb-3 flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <p className="text-[11px] uppercase tracking-wide text-white/55">{t("thread.title")}</p>
          <h1 className="truncate font-display text-lg font-semibold">
            {conversation.data.listings ? (
              <Link
                to="/listings/$id"
                params={{ id: conversation.data.listing_id }}
                className="underline-offset-2 hover:underline"
              >
                {conversation.data.listings.title}
              </Link>
            ) : (
              t("thread.title")
            )}
          </h1>
          <p className="flex flex-wrap items-center gap-x-2 text-xs text-white/60">
            <span>{t("chat.with", { name: otherName ?? t("chat.member") })}</span>
            <VerificationBadge
              type={
                otherBadge?.verified_type === "student" || otherBadge?.verified_type === "work"
                  ? otherBadge.verified_type
                  : "none"
              }
              org={otherBadge?.verified_org ?? null}
            />
            {live && (
              <span className="inline-flex items-center gap-1 rounded-full bg-success-soft px-2 py-0.5 text-[10px] font-medium text-foreground">
                <span className="size-1.5 rounded-full bg-success" aria-hidden="true" />
                {t("chat.live")}
              </span>
            )}
          </p>
        </div>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" aria-label={t("chat.report")}>
              <ShieldAlert aria-hidden="true" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={() => openReport(null)}>
              <Flag aria-hidden="true" />
              {t("chat.report")}
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => void toggleBlock()} disabled={blocking || !otherId}>
              <UserX aria-hidden="true" />
              {blockedByMe ? t("chat.unblock") : t("chat.block")}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Persistent, not dismissible: the one rule that matters inside a chat.
          A solid pale-amber band, not amber at 30% over the green field — the
          translucent one turned mud-green and swallowed its dark text. */}
      <div className="mb-3 flex items-start gap-2 rounded-xl border border-warning/50 bg-warning-soft px-3 py-2.5 text-warning-foreground shadow-card">
        <ShieldCheck className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        <div className="min-w-0">
          <p className="text-[13px] font-semibold leading-snug">{t("chat.safetyTitle")}</p>
          <p className="text-[11px] leading-snug text-warning-foreground/85">
            {t("chat.safetyBody")}
          </p>
        </div>
      </div>

      {/* Host of a live room: one quiet question, one tap to take it off the board. */}
      {closeState === "ask" && (
        <div className="mb-3 rounded-xl border border-gold/40 bg-gold-soft px-3 py-2.5 text-gold-ink">
          {confirmClose ? (
            <div className="space-y-2">
              <p className="text-[13px] font-semibold leading-snug">{t("thread.closeConfirm")}</p>
              <p className="text-[11.5px] leading-snug text-gold-ink/75">
                {t("thread.closeConfirmNote")}
              </p>
              <div className="flex justify-end gap-2">
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-8 px-2.5 text-gold-ink hover:bg-black/5"
                  disabled={closing}
                  onClick={() => setConfirmClose(false)}
                >
                  {t("common.cancel")}
                </Button>
                <Button
                  size="sm"
                  className="h-8 px-3 text-[12.5px]"
                  disabled={closing}
                  onClick={() => void closeRoom()}
                >
                  {closing ? (
                    <Loader2 className="animate-spin" aria-hidden="true" />
                  ) : (
                    <CheckCircle2 aria-hidden="true" />
                  )}
                  {t("thread.closeConfirmAction")}
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <Handshake className="size-4 shrink-0" aria-hidden="true" />
              <span className="min-w-0 flex-1 text-[13px] leading-snug">
                {t("thread.closeAsk")}
              </span>
              <Button
                size="sm"
                variant="outline"
                className="h-8 border-gold-ink/25 bg-paper px-3 text-[12.5px] text-gold-ink hover:bg-paper/80"
                onClick={() => setConfirmClose(true)}
              >
                {t("thread.closeAction")}
              </Button>
            </div>
          )}
        </div>
      )}

      {closeState === "closed" && (
        <div className="mb-3 flex items-start gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-[12.5px] leading-snug text-white/70">
          <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span className="min-w-0 flex-1">{t("thread.closed")}</span>
        </div>
      )}

      <div className="flex-1 space-y-2 rounded-2xl border border-border bg-card p-3">
        {messages.isPending ? (
          <p className="py-6 text-center text-sm text-muted-foreground">{t("common.loading")}</p>
        ) : messageList.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">{t("thread.empty")}</p>
        ) : (
          messageList.map((message) => (
            <ChatBubble
              key={message.id}
              message={message}
              mine={message.sender_id === userId}
              viewerLang={lang}
              time={time(message.created_at)}
              translated={translations[message.id]}
              isTranslating={translating[message.id] === true}
              failed={translationFailed[message.id] === true}
              original={showOriginal[message.id] === true}
              revealed={revealed[message.id] === true}
              onTranslate={() => void translateOne(message)}
              onToggleOriginal={() =>
                setShowOriginal((prev) => ({ ...prev, [message.id]: !prev[message.id] }))
              }
              onToggleReveal={() =>
                setRevealed((prev) => ({ ...prev, [message.id]: !prev[message.id] }))
              }
              onReport={() => openReport(message.id)}
            />
          ))
        )}
        <div ref={bottomRef} />
      </div>

      {blockedByMe ? (
        <div className="mt-3 rounded-xl border border-border bg-secondary px-3 py-3 text-sm">
          <p>{t("chat.blocked", { name: otherName ?? t("chat.member") })}</p>
          <Button
            variant="outline"
            size="sm"
            className="mt-2"
            disabled={blocking}
            onClick={() => void toggleBlock()}
          >
            {t("chat.unblock")}
          </Button>
        </div>
      ) : (
        <form
          className="mt-3 flex flex-col gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            void send();
          }}
        >
          {confirmSend && draftTerms.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 rounded-xl border border-destructive/50 bg-danger-soft px-3 py-2 text-[13px]">
              <ShieldAlert className="size-4 shrink-0" aria-hidden="true" />
              <span className="min-w-0 flex-1">
                {t("chat.draftWarning", { terms: draftTermText })}
              </span>
              <Button type="button" size="sm" variant="ghost" onClick={() => setConfirmSend(false)}>
                {t("chat.edit")}
              </Button>
              <Button type="submit" size="sm" variant="destructive" disabled={sending}>
                {sending && <Loader2 className="animate-spin" aria-hidden="true" />}
                {t("chat.sendAnyway")}
              </Button>
            </div>
          )}
          <div className="flex items-end gap-2">
            <textarea
              className="min-h-11 flex-1 resize-none rounded-lg border border-input bg-card px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-ring"
              rows={1}
              maxLength={2000}
              placeholder={t("thread.placeholder")}
              value={body}
              onChange={(event) => {
                setBody(event.target.value);
                if (confirmSend) setConfirmSend(false);
              }}
            />
            <Button
              type="submit"
              size="icon"
              disabled={sending || body.trim().length === 0}
              aria-label={t("thread.send")}
            >
              <Send aria-hidden="true" />
            </Button>
          </div>
        </form>
      )}
      <p className="mt-2 text-[11px] leading-relaxed text-white/45">{t("thread.flagNote")}</p>

      <Dialog
        open={reportOpen}
        onOpenChange={(open) => {
          setReportOpen(open);
          if (!open) setReportDone(false);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {reportMessageId ? t("chat.reportMessage") : t("chat.reportTitle")}
            </DialogTitle>
            <DialogDescription>{t("chat.reportHint")}</DialogDescription>
          </DialogHeader>

          {reportDone ? (
            <p className="py-4 text-sm">{t("chat.reportSent")}</p>
          ) : (
            <div className="space-y-4">
              <div className="space-y-2">
                <p className="text-xs font-medium text-muted-foreground">{t("report.reason")}</p>
                <div className="grid gap-1.5">
                  {REPORT_REASONS.map((key) => (
                    <label
                      key={key}
                      className="flex items-center gap-2 rounded-md px-1 py-1 text-sm"
                    >
                      <input
                        type="radio"
                        name="chat-report-reason"
                        className="size-4"
                        checked={reportReason === key}
                        onChange={() => setReportReason(key)}
                      />
                      {t(key)}
                    </label>
                  ))}
                </div>
              </div>
              <label className="block space-y-1">
                <span className="text-xs font-medium text-muted-foreground">
                  {t("report.note")}
                </span>
                <textarea
                  className="min-h-20 w-full rounded-md border border-input bg-card p-2 text-sm focus-visible:outline-2 focus-visible:outline-ring"
                  maxLength={800}
                  value={reportNote}
                  onChange={(event) => setReportNote(event.target.value)}
                />
              </label>
            </div>
          )}

          <DialogFooter>
            {reportDone ? (
              <Button onClick={() => setReportOpen(false)}>{t("common.close")}</Button>
            ) : (
              <>
                <Button variant="ghost" onClick={() => setReportOpen(false)}>
                  {t("common.cancel")}
                </Button>
                <Button onClick={() => void submitReport()} disabled={reportSending}>
                  {reportSending && <Loader2 className="animate-spin" aria-hidden="true" />}
                  {t("report.submit")}
                </Button>
              </>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

type BubbleProps = {
  message: ChatMessage;
  mine: boolean;
  viewerLang: Lang;
  time: string;
  translated: string | undefined;
  isTranslating: boolean;
  failed: boolean;
  original: boolean;
  revealed: boolean;
  onTranslate: () => void;
  onToggleOriginal: () => void;
  onToggleReveal: () => void;
  onReport: () => void;
};

function ChatBubble({
  message,
  mine,
  viewerLang,
  time,
  translated,
  isTranslating,
  failed,
  original,
  revealed,
  onTranslate,
  onToggleOriginal,
  onToggleReveal,
  onReport,
}: BubbleProps) {
  const { t } = useLang();
  const canTranslate = !mine && needsTranslation(message.body, viewerLang);
  const terms = mergeFlaggedTerms(message.flagged_terms, message.body);
  const flagged = message.flagged === true || terms.length > 0;
  const showingTranslation = Boolean(translated) && !original;
  const raw = showingTranslation ? (translated ?? message.body) : message.body;
  const { text: maskedText, hidden } = maskContacts(raw);
  const visible = revealed ? raw : maskedText;

  return (
    <div className={mine ? "flex justify-end" : "flex justify-start"}>
      <div className="max-w-[85%]">
        <div
          className={
            mine
              ? "rounded-2xl rounded-br-sm bg-primary px-3 py-2 text-sm text-primary-foreground"
              : "rounded-2xl rounded-bl-sm bg-secondary px-3 py-2 text-sm"
          }
        >
          <p className="whitespace-pre-line break-words">{visible}</p>
          <p
            className={
              mine
                ? "mt-1 text-[10px] text-primary-foreground/70"
                : "mt-1 text-[10px] text-muted-foreground"
            }
          >
            {mine ? t("thread.you") : ""} {time}
          </p>
        </div>

        {(canTranslate || hidden > 0 || flagged) && (
          <div
            className={
              mine
                ? "flex flex-wrap items-center justify-end gap-2"
                : "flex flex-wrap items-center gap-2"
            }
          >
            {canTranslate && (
              <div className="flex flex-wrap items-center gap-1">
                {translated ? (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-6 px-1.5 text-[11px] text-muted-foreground"
                    onClick={onToggleOriginal}
                  >
                    <Languages aria-hidden="true" />
                    {original ? t("chat.viewTranslation") : t("chat.viewOriginal")}
                  </Button>
                ) : (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-6 px-1.5 text-[11px] text-muted-foreground"
                    disabled={isTranslating}
                    onClick={onTranslate}
                  >
                    {isTranslating ? (
                      <Loader2 className="animate-spin" aria-hidden="true" />
                    ) : (
                      <Languages aria-hidden="true" />
                    )}
                    {isTranslating ? t("chat.translating") : t("chat.translate")}
                  </Button>
                )}
              </div>
            )}

            {hidden > 0 && (
              <Button
                variant="ghost"
                size="sm"
                className="h-6 px-1.5 text-[11px] text-muted-foreground"
                onClick={onToggleReveal}
              >
                {revealed ? t("chat.hideContacts") : t("chat.showContacts", { n: hidden })}
              </Button>
            )}
          </div>
        )}

        {hidden > 0 && !revealed && (
          <p className="mt-0.5 text-[10px] leading-snug text-muted-foreground">
            {t("chat.contactHidden", { n: hidden })}
          </p>
        )}

        {showingTranslation && (
          <p className="mt-0.5 text-[10px] leading-snug text-muted-foreground">
            {t("chat.translatedNote", { lang: LANG_NATIVE[detectTextLang(message.body)] })}
          </p>
        )}

        {failed && (
          <p className="mt-0.5 text-[10px] leading-snug text-destructive">
            {t("chat.translationFailed")}
          </p>
        )}

        {flagged && (
          <div className="mt-1 rounded-xl border border-destructive/50 bg-danger-soft px-2.5 py-2 text-[12px]">
            <p className="flex items-center gap-1.5 font-semibold">
              <ShieldAlert className="size-3.5 shrink-0" aria-hidden="true" />
              {t("chat.flaggedTitle")}
            </p>
            {terms.length > 0 && (
              <p className="mt-0.5 text-muted-foreground">
                {t("chat.flaggedTerms", { terms: terms.join(", ") })}
              </p>
            )}
            <p className="mt-0.5 text-muted-foreground">{t("chat.flaggedNote")}</p>
            {!mine && (
              <Button
                variant="ghost"
                size="sm"
                className="mt-1 h-6 px-1.5 text-[11px]"
                onClick={onReport}
              >
                <Flag aria-hidden="true" />
                {t("chat.reportMessage")}
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
