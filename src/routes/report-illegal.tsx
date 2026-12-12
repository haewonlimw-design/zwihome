import { createFileRoute } from "@tanstack/react-router";
import { CheckCircle2, Loader2 } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { useLang } from "@/hooks/use-lang";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/report-illegal")({
  head: () => ({
    meta: [
      { title: "Report illegal content — Zwihome" },
      {
        name: "description",
        content:
          "Notice of illegal content under Art. 16 of the EU Digital Services Act (DSA) — no account needed.",
      },
      { property: "og:title", content: "Report illegal content — Zwihome" },
    ],
  }),
  component: ReportIllegalPage,
});

function ReportIllegalPage() {
  const { t } = useLang();
  const [url, setUrl] = useState("");
  const [description, setDescription] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    setError(null);
    if (description.trim().length < 10) {
      setError(t("illegal.error"));
      return;
    }
    setSending(true);
    const { error: insertError } = await supabase.from("content_notices").insert({
      url: url.trim().slice(0, 500),
      description: description.trim().slice(0, 4000),
      contact_name: name.trim().slice(0, 120),
      contact_email: email.trim().slice(0, 200),
    });
    setSending(false);
    if (insertError) {
      setError(t("illegal.error"));
      return;
    }
    setSent(true);
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-8 sm:px-6">
      {/* Light header on the green field; the form below is the ivory card. */}
      <h1 className="font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
        {t("illegal.title")}
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-white/70">{t("illegal.intro")}</p>

      {sent ? (
        <div className="mt-6 flex items-start gap-2 rounded-2xl border border-border bg-success-soft p-4 text-sm text-success">
          <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          {t("illegal.sent")}
        </div>
      ) : (
        <form
          className="mt-6 space-y-4 rounded-2xl border border-border bg-card p-4 shadow-card"
          onSubmit={(event) => {
            event.preventDefault();
            void submit();
          }}
        >
          <label className="block space-y-1">
            <span className="text-xs font-medium text-muted-foreground">{t("illegal.url")}</span>
            <input
              type="url"
              className="field"
              placeholder="https://…"
              maxLength={500}
              value={url}
              onChange={(event) => setUrl(event.target.value)}
            />
          </label>

          <label className="block space-y-1">
            <span className="text-xs font-medium text-muted-foreground">
              {t("illegal.description")}
            </span>
            <textarea
              required
              minLength={10}
              maxLength={4000}
              className="min-h-32 w-full rounded-lg border border-input bg-background p-3 text-sm focus-visible:outline-2 focus-visible:outline-ring"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
            />
            <span className="text-[11px] text-muted-foreground">
              {t("illegal.descriptionHint")}
            </span>
          </label>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block space-y-1">
              <span className="text-xs font-medium text-muted-foreground">{t("illegal.name")}</span>
              <input
                className="field"
                maxLength={120}
                autoComplete="name"
                value={name}
                onChange={(event) => setName(event.target.value)}
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-medium text-muted-foreground">
                {t("illegal.email")}
              </span>
              <input
                type="email"
                className="field"
                maxLength={200}
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
            </label>
          </div>

          {error && (
            <p className="rounded-md bg-danger-soft px-3 py-2 text-xs text-destructive">{error}</p>
          )}

          <Button type="submit" disabled={sending}>
            {sending && <Loader2 className="animate-spin" aria-hidden="true" />}
            {t("illegal.submit")}
          </Button>
          <p className="text-[11px] text-muted-foreground">{t("illegal.privacyNote")}</p>
        </form>
      )}
    </div>
  );
}
