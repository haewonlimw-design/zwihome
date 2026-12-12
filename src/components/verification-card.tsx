import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BadgeCheck, Loader2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { VerificationBadge } from "@/components/verification-badge";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { useLang } from "@/hooks/use-lang";
import { supabase } from "@/integrations/supabase/client";
import {
  confirmVerificationCode,
  fetchVerificationState,
  requestVerificationCode,
} from "@/lib/verification.functions";
import { formatDate } from "@/lib/listings";

type Preference = "auto" | "student" | "work";

/**
 * The account page's badge card: ask for a code on a university or work
 * address, enter it, and from then on the badge rides on every room and chat.
 * The chat-email switch below it is a plain profile column, saved directly.
 */
export function VerificationCard({ userId }: { userId: string }) {
  const { lang, t } = useLang();
  const queryClient = useQueryClient();

  const state = useQuery({
    queryKey: ["verification", userId],
    queryFn: () => fetchVerificationState(),
    staleTime: 60_000,
  });

  const [email, setEmail] = useState("");
  const [preference, setPreference] = useState<Preference>("auto");
  const [step, setStep] = useState<"address" | "code">("address");
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const send = useMutation({
    mutationFn: () => requestVerificationCode({ data: { email: email.trim(), preference } }),
    onMutate: () => {
      setError(null);
      setNotice(null);
    },
    onSuccess: (result) => {
      if (result.ok) {
        setStep("code");
        setCode("");
        setNotice(t("verify.sent", { email: email.trim() }));
        return;
      }
      const key =
        result.reason === "free_domain"
          ? "verify.errFree"
          : result.reason === "invalid_email"
            ? "verify.errInvalidEmail"
            : result.reason === "rate_limited"
              ? "verify.errRate"
              : result.reason === "not_configured"
                ? "verify.notReady"
                : result.reason === "send_failed"
                  ? "verify.errSendFailed"
                  : "verify.errGeneric";
      setError(t(key));
    },
    onError: () => setError(t("verify.errGeneric")),
  });

  const confirm = useMutation({
    mutationFn: () => confirmVerificationCode({ data: { code } }),
    onMutate: () => {
      setError(null);
      setNotice(null);
    },
    onSuccess: async (result) => {
      if (result.ok) {
        setStep("address");
        setCode("");
        setEmail("");
        setNotice(t("verify.verified"));
        toast.success(t("verify.gotBadge"));
        await queryClient.invalidateQueries({ queryKey: ["verification", userId] });
        await queryClient.invalidateQueries({ queryKey: ["listings"] });
        return;
      }
      setError(
        t(
          result.reason === "expired"
            ? "verify.errExpired"
            : result.reason === "too_many"
              ? "verify.errTooMany"
              : result.reason === "invalid"
                ? "verify.errInvalidCode"
                : "verify.errGeneric",
        ),
      );
    },
    onError: () => setError(t("verify.errGeneric")),
  });

  const chatMail = useMutation({
    mutationFn: async (enabled: boolean) => {
      const { error: saveError } = await supabase
        .from("profiles")
        .update({ chat_email_notifications: enabled })
        .eq("id", userId);
      if (saveError) throw saveError;
      return enabled;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["verification", userId] });
    },
    onError: () => toast.error(t("verify.chatError")),
  });

  const data = state.data;
  const verified = data?.type === "student" || data?.type === "work";

  return (
    <section className="space-y-3 rounded-2xl border border-border bg-card p-4 shadow-card">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-1.5 font-display text-base font-semibold">
          <BadgeCheck className="size-4" aria-hidden="true" />
          {t("verify.title")}
        </h2>
        {verified ? <VerificationBadge type={data?.type} org={data?.org} showOrg /> : null}
      </div>

      {verified ? (
        <div className="space-y-1 text-sm">
          <p className="text-muted-foreground">
            {t("verify.verifiedAs", { org: data?.org ?? "" })}
            {data?.verifiedAt ? ` · ${formatDate(data.verifiedAt.slice(0, 10), lang)}` : ""}
          </p>
          <p className="text-sm text-muted-foreground">{t("verify.verified")}</p>
        </div>
      ) : (
        <>
          <p className="text-sm text-muted-foreground">{t("verify.intro")}</p>

          {state.isPending ? (
            <p className="text-sm text-muted-foreground">{t("common.loading")}</p>
          ) : (
            <div className="space-y-2">
              <label className="block space-y-1">
                <span className="text-sm font-medium text-muted-foreground">
                  {t("verify.emailLabel")}
                </span>
                <input
                  type="email"
                  className="field"
                  inputMode="email"
                  autoComplete="email"
                  placeholder={t("verify.emailPlaceholder")}
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                />
              </label>

              <label className="block space-y-1">
                <span className="text-sm font-medium text-muted-foreground">
                  {t("verify.typeLabel")}
                </span>
                <select
                  className="field"
                  value={preference}
                  onChange={(event) => setPreference(event.target.value as Preference)}
                >
                  <option value="auto">{t("verify.typeAuto")}</option>
                  <option value="student">{t("verify.typeStudent")}</option>
                  <option value="work">{t("verify.typeWork")}</option>
                </select>
              </label>

              {step === "code" && (
                <label className="block space-y-1">
                  <span className="text-sm font-medium text-muted-foreground">
                    {t("verify.codeLabel")}
                  </span>
                  <input
                    className="field tracking-[0.35em]"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    placeholder={t("verify.codePlaceholder")}
                    value={code}
                    onChange={(event) => setCode(event.target.value.replace(/[^0-9]/g, ""))}
                  />
                </label>
              )}

              {error && (
                <p className="rounded-md bg-danger-soft px-3 py-2 text-sm text-destructive">
                  {error}
                </p>
              )}
              {notice && (
                <p className="rounded-md bg-success-soft px-3 py-2 text-sm text-success">
                  {notice}
                </p>
              )}

              <div className="flex flex-wrap gap-2">
                {step === "address" ? (
                  <Button
                    size="sm"
                    disabled={
                      send.isPending || email.trim().length < 5 || data?.codeMailReady === false
                    }
                    onClick={() => send.mutate()}
                  >
                    {send.isPending && <Loader2 className="animate-spin" aria-hidden="true" />}
                    {send.isPending ? t("verify.sending") : t("verify.send")}
                  </Button>
                ) : (
                  <>
                    <Button
                      size="sm"
                      disabled={confirm.isPending || code.length !== 6}
                      onClick={() => confirm.mutate()}
                    >
                      {confirm.isPending && <Loader2 className="animate-spin" aria-hidden="true" />}
                      {confirm.isPending ? t("verify.checking") : t("verify.confirm")}
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      disabled={send.isPending}
                      onClick={() => send.mutate()}
                    >
                      {t("verify.send")}
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        setStep("address");
                        setCode("");
                        setNotice(null);
                        setError(null);
                      }}
                    >
                      {t("verify.change")}
                    </Button>
                  </>
                )}
              </div>

              {data?.codeMailReady === false && (
                <p className="text-sm text-muted-foreground">{t("verify.notReady")}</p>
              )}
            </div>
          )}
        </>
      )}

      <div className="flex items-start justify-between gap-3 border-t border-border pt-3">
        <div className="min-w-0">
          <p className="text-sm font-medium">{t("verify.chatTitle")}</p>
          <p className="text-sm text-muted-foreground">{t("verify.chatBody")}</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {data?.chatEmailNotifications === false ? t("verify.chatOff") : t("verify.chatOn")}
          </p>
          {data?.chatMailReady === false && (
            <p className="mt-1 text-sm text-muted-foreground">{t("verify.chatNotReady")}</p>
          )}
        </div>
        <Switch
          aria-label={t("verify.chatTitle")}
          checked={data?.chatEmailNotifications !== false}
          disabled={chatMail.isPending || !data}
          onCheckedChange={(checked) => chatMail.mutate(checked)}
        />
      </div>
    </section>
  );
}
