import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Gift, Loader2, Star, Ticket } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { useLang } from "@/hooks/use-lang";
import {
  boostEndLabel,
  canUsePass,
  fetchLaunchBoostStatus,
  isFeatured,
  passProblemKey,
  takeLaunchPass,
  type LaunchBoostStatus,
} from "@/lib/featured";

/**
 * The event's own line, gold on the ivory cards of `/post` and `/account`: what
 * the December launch gives, until when, and whether this viewer already holds
 * a place. It prints no count of the places left — the offer is the message.
 */
export function LaunchStrip({ status }: { status: LaunchBoostStatus | undefined }) {
  const { t } = useLang();
  const claimed = status?.mineClaimed === true;
  const gone = status?.seatsLeft === 0;

  return (
    <div className="rounded-xl border border-gold/50 bg-gold-soft px-3 py-2">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-gold px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.05em] text-gold-ink">
          <Gift className="size-3" strokeWidth={2.4} aria-hidden="true" />
          {t("launch.badge")}
        </span>
        <span className="text-[11px] font-semibold text-ink-soft">{t("launch.until")}</span>
        {gone && <span className="text-[11px] text-ink-soft">{t("launch.spotsGone")}</span>}
      </div>
      {claimed && (
        <p className="mt-1 inline-flex items-center gap-1 text-[11.5px] font-semibold text-gold-ink">
          <Check className="size-3.5" strokeWidth={3} aria-hidden="true" />
          {t("launch.claimed")}
        </p>
      )}
    </div>
  );
}

function passLine(status: LaunchBoostStatus | undefined, t: ReturnType<typeof useLang>["t"]) {
  if (!status) return null;
  // An operator or test account holds no pass and is told nothing beyond that.
  if (status.mineExcluded === true) return null;
  if (status.mineClaimed === null) return t("launch.signIn");
  if (status.mineClaimed === false)
    return status.seatsLeft === 0 ? t("launch.spotsGone") : t("launch.claimHint");
  if (status.mineLeft === null || status.mineLeft === 0) return t("launch.passNone");
  return t("launch.passHeld", { n: status.mineLeft });
}

type BoostRoom = { id: string; title: string; featured_until: string | null };

/**
 * `/account` — the boost card above the host's own rooms: the price, the launch
 * passes they hold and, for each room, one tap that spends a pass and adds
 * seven days. A second tap on the same room stacks to fourteen.
 */
export function FeaturedBoostPanel({ rooms, userId }: { rooms: BoostRoom[]; userId: string }) {
  const { lang, t } = useLang();
  const queryClient = useQueryClient();
  const [busyId, setBusyId] = useState<string | null>(null);

  const status = useQuery({
    queryKey: ["launch-status", userId],
    queryFn: fetchLaunchBoostStatus,
    staleTime: 30_000,
  });

  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: ["launch-status"] });
    await queryClient.invalidateQueries({ queryKey: ["my-listings", userId] });
    await queryClient.invalidateQueries({ queryKey: ["listings"] });
  };

  const spend = async (id: string) => {
    setBusyId(id);
    const result = await takeLaunchPass(id);
    setBusyId(null);
    if (!result.ok) {
      toast.error(t(passProblemKey(result)));
    } else {
      toast.success(
        t("launch.passApplied", {
          date: result.featuredUntil ? boostEndLabel(result.featuredUntil, lang) : "",
        }),
      );
    }
    await refresh();
  };

  const left = status.data?.mineLeft ?? null;
  const canSpend = canUsePass(status.data);
  const line = passLine(status.data, t);

  return (
    <section className="space-y-3 rounded-2xl bg-card p-4 text-card-foreground shadow-card">
      <LaunchStrip status={status.data} />

      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h2 className="font-display text-base font-semibold">{t("featured.heading")}</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">{t("launch.price")}</p>
        </div>
        {status.data?.mineClaimed === true && (
          <span className="inline-flex items-center gap-1 rounded-full bg-gold-soft px-2.5 py-1 text-[11px] font-semibold text-ink">
            <Ticket className="size-3" strokeWidth={2} aria-hidden="true" />
            {t("launch.passHeld", { n: left ?? 0 })}
          </span>
        )}
      </div>

      {line ? <p className="text-sm leading-relaxed text-ink-soft">{line}</p> : null}
      {rooms.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t("account.noListings")}</p>
      ) : (
        <ul className="divide-y divide-border">
          {rooms.map((room) => {
            const boosted = isFeatured(room);
            return (
              <li key={room.id} className="flex flex-wrap items-center gap-2 py-2.5">
                <div className="w-full min-w-0 sm:flex-1">
                  <p className="truncate text-sm font-medium">{room.title}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {boosted && room.featured_until ? (
                      <span className="inline-flex items-center gap-1 font-medium text-gold">
                        <Star
                          className="size-3 fill-current"
                          strokeWidth={1.5}
                          aria-hidden="true"
                        />
                        {t("launch.featuredUntil", {
                          date: boostEndLabel(room.featured_until, lang),
                        })}
                      </span>
                    ) : (
                      t("launch.readyForBoost")
                    )}
                  </p>
                </div>
                <Button
                  size="sm"
                  variant={boosted ? "outline" : "default"}
                  className="h-10 sm:h-8"
                  disabled={!canSpend || busyId === room.id}
                  onClick={() => void spend(room.id)}
                >
                  {busyId === room.id ? (
                    <Loader2 className="animate-spin" aria-hidden="true" />
                  ) : (
                    <Ticket aria-hidden="true" />
                  )}
                  {t("launch.usePass")}
                </Button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

/**
 * `/post` — the same offer while a room is being written. Publishing the room
 * is what puts the host on the event's roster, so one tap may arm a pass: the
 * moment the room is live, one pass is spent on it.
 */
export function PostBoostOffer({
  userId,
  armed,
  onArmedChange,
}: {
  userId: string | null;
  armed: boolean;
  onArmedChange: (next: boolean) => void;
}) {
  const { t } = useLang();
  const status = useQuery({
    queryKey: ["launch-status", userId ?? "guest"],
    queryFn: fetchLaunchBoostStatus,
    staleTime: 30_000,
  });

  const canArm = userId !== null && canUsePass(status.data);
  const line = passLine(status.data, t);

  return (
    <section className="space-y-2.5 rounded-2xl bg-card p-4 text-card-foreground shadow-card">
      <LaunchStrip status={status.data} />
      <div>
        <h2 className="font-display text-base font-semibold">{t("featured.heading")}</h2>
        <p className="mt-0.5 text-xs text-muted-foreground">{t("launch.price")}</p>
      </div>
      {line ? <p className="text-sm leading-relaxed text-ink-soft">{line}</p> : null}
      {canArm && (
        <Button
          type="button"
          variant={armed ? "default" : "outline"}
          aria-pressed={armed}
          className="h-11 w-full sm:h-9 sm:w-auto"
          onClick={() => onArmedChange(!armed)}
        >
          <Ticket aria-hidden="true" />
          {t(armed ? "launch.usePassArmed" : "launch.usePassAfter")}
        </Button>
      )}
    </section>
  );
}
