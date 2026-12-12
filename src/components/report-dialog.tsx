import { Flag } from "lucide-react";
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
import { notifyNewReport } from "@/lib/report-email.functions";

const REASONS = [
  "report.reasonScam",
  "report.reasonWrong",
  "report.reasonUnavailable",
  "report.reasonOffensive",
  "report.reasonOther",
] as const;

export function ReportDialog({ listingId }: { listingId: string }) {
  const { t } = useLang();
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<(typeof REASONS)[number]>("report.reasonScam");
  const [note, setNote] = useState("");
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(false);

  const submit = async () => {
    if (!user) {
      toast(t("report.login"));
      return;
    }
    setSending(true);
    const text = note.trim() ? `${t(reason)}: ${note.trim()}` : t(reason);
    const { data: created, error } = await supabase
      .from("reports")
      .insert({
        reporter_id: user.id,
        listing_id: listingId,
        reason: text.slice(0, 1000),
      })
      .select("id")
      .single();
    setSending(false);

    if (error) {
      toast.error(error.code === "23505" ? t("report.already") : t("report.error"));
      return;
    }
    setDone(true);
    // The operator's alert is a nicety: the report is already stored.
    if (created) void notifyNewReport({ data: { reportId: created.id } }).catch(() => {});
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) {
          setDone(false);
          setNote("");
        }
      }}
    >
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm" className="text-muted-foreground">
          <Flag aria-hidden="true" />
          {t("detail.report")}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("report.title")}</DialogTitle>
          <DialogDescription>{t("report.hint")}</DialogDescription>
        </DialogHeader>

        {done ? (
          <p className="py-4 text-sm">{t("report.sent")}</p>
        ) : (
          <div className="space-y-4">
            <div className="space-y-2">
              <p className="text-xs font-medium text-muted-foreground">{t("report.reason")}</p>
              <div className="grid gap-1.5">
                {REASONS.map((key) => (
                  <label key={key} className="flex items-center gap-2 rounded-md px-1 py-1 text-sm">
                    <input
                      type="radio"
                      name="report-reason"
                      className="size-4"
                      checked={reason === key}
                      onChange={() => setReason(key)}
                    />
                    {t(key)}
                  </label>
                ))}
              </div>
            </div>
            <label className="block space-y-1">
              <span className="text-xs font-medium text-muted-foreground">{t("report.note")}</span>
              <textarea
                className="min-h-20 w-full rounded-md border border-input bg-card p-2 text-sm focus-visible:outline-2 focus-visible:outline-ring"
                maxLength={800}
                value={note}
                onChange={(event) => setNote(event.target.value)}
              />
            </label>
          </div>
        )}

        <DialogFooter>
          {done ? (
            <Button onClick={() => setOpen(false)}>{t("common.close")}</Button>
          ) : (
            <>
              <Button variant="ghost" onClick={() => setOpen(false)}>
                {t("common.cancel")}
              </Button>
              <Button onClick={() => void submit()} disabled={sending}>
                {t("report.submit")}
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
