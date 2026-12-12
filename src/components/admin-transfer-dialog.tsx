import { useQuery } from "@tanstack/react-query";
import { ExternalLink, KeyRound, Loader2, Mail, Search, UserRound } from "lucide-react";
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
import { useLang } from "@/hooks/use-lang";
import { supabase } from "@/integrations/supabase/client";
import {
  canTakeRoom,
  personName,
  readTransferResult,
  transferArgs,
  type AdminPerson,
} from "@/lib/admin-transfer";

/** The room as the listings tab knows it. */
export type TransferTarget = {
  id: string;
  title: string;
  ownerId: string;
  ownerName: string;
  externalContact: string | null;
};

/**
 * "Hand this room over": the operator picks the member who really has the room
 * and, by default, clears the outside contact so that member's Zwihome chat opens.
 * The database refuses the call for anyone who is not an admin (migration
 * 0015), so this dialog is a convenience on top of that rule, not the rule.
 */
export function AdminTransferDialog({
  listing,
  onDone,
}: {
  listing: TransferTarget;
  onDone: () => void | Promise<void>;
}) {
  const { t } = useLang();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [clearContact, setClearContact] = useState(true);
  const [busy, setBusy] = useState(false);

  const search = query.trim();
  const people = useQuery({
    queryKey: ["admin", "people", search],
    enabled: open,
    staleTime: 30_000,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("admin_search_people", {
        p_query: search,
        p_limit: 8,
      });
      if (error) throw error;
      return (data ?? []) as AdminPerson[];
    },
  });

  const selected = (people.data ?? []).find((person) => person.id === selectedId) ?? null;
  const rows = people.data ?? [];

  const close = () => {
    setOpen(false);
    setQuery("");
    setSelectedId(null);
    setClearContact(true);
  };

  const transfer = async () => {
    if (!selected) {
      toast(t("admin.transferNeedPerson"));
      return;
    }
    setBusy(true);
    const { data, error } = await supabase.rpc(
      "admin_transfer_listing_ownership",
      transferArgs({
        listingId: listing.id,
        newOwnerId: selected.id,
        clearExternalContact: clearContact,
      }),
    );
    setBusy(false);
    if (error) {
      // The two refusals the operator can actually hit get their own words.
      const message = error.message ?? "";
      if (message.includes("already belongs")) toast.error(t("admin.transferAlreadyOwner"));
      else toast.error(t("admin.transferError"));
      return;
    }
    const result = readTransferResult(data);
    if (!result.ok) {
      toast.error(t("admin.transferError"));
      return;
    }
    toast.success(t("admin.transferDone", { name: personName(selected) }));
    close();
    await onDone();
  };

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? setOpen(true) : close())}>
      <DialogTrigger asChild>
        <Button size="sm" variant="ghost" aria-label={t("admin.transfer")}>
          <KeyRound aria-hidden="true" />
          {t("admin.transfer")}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("admin.transferTitle")}</DialogTitle>
          <DialogDescription className="break-words">
            {listing.title}
            <br />
            <span className="text-xs">
              {t("admin.transferCurrentOwner", { name: listing.ownerName })}
            </span>
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          {listing.externalContact && (
            <p className="flex items-start gap-2 rounded-lg bg-secondary px-2.5 py-2 text-xs text-muted-foreground">
              <ExternalLink className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
              <span className="min-w-0 break-all">{listing.externalContact}</span>
            </p>
          )}

          <label className="block space-y-1">
            <span className="text-sm font-medium text-muted-foreground">
              {t("admin.transferSearch")}
            </span>
            <span className="relative block">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <input
                className="field pl-9"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={t("admin.transferSearchPlaceholder")}
                autoComplete="off"
                autoCapitalize="off"
                spellCheck={false}
              />
            </span>
          </label>

          <div
            className="max-h-56 space-y-1 overflow-y-auto"
            role="listbox"
            aria-label={t("admin.transferSearch")}
          >
            {people.isPending ? (
              <p className="flex items-center gap-2 px-1 py-2 text-xs text-muted-foreground">
                <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                {t("common.loading")}
              </p>
            ) : people.isError ? (
              <p className="px-1 py-2 text-xs text-destructive">{t("admin.transferError")}</p>
            ) : rows.length === 0 ? (
              <p className="px-1 py-2 text-xs text-muted-foreground">
                {search.length > 0 ? t("admin.transferNoMatch") : t("admin.transferSearchEmpty")}
              </p>
            ) : (
              rows.map((person) => {
                const usable = canTakeRoom(person.id, listing.ownerId);
                const isSelected = person.id === selectedId;
                return (
                  <button
                    key={person.id}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    disabled={!usable}
                    onClick={() => setSelectedId(person.id)}
                    className={[
                      "flex w-full items-start gap-2 rounded-lg border px-2.5 py-2 text-left transition-colors",
                      isSelected
                        ? "border-primary bg-primary-soft"
                        : "border-border hover:bg-secondary",
                      usable ? "cursor-pointer" : "cursor-not-allowed opacity-60",
                    ].join(" ")}
                  >
                    <UserRound
                      className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                      aria-hidden="true"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">
                        {personName(person)}
                        {!usable && (
                          <span className="ml-1 text-[11px] font-normal text-muted-foreground">
                            · {t("admin.transferAlreadyOwner")}
                          </span>
                        )}
                      </span>
                      <span className="flex items-center gap-1 text-[11.5px] text-muted-foreground">
                        <Mail className="size-3 shrink-0" aria-hidden="true" />
                        <span className="truncate">{person.email}</span>
                        {(person.listings_count ?? 0) > 0 && (
                          <span className="shrink-0">
                            · {t("admin.transferRoomCount", { n: person.listings_count ?? 0 })}
                          </span>
                        )}
                      </span>
                    </span>
                  </button>
                );
              })
            )}
          </div>

          <label className="flex cursor-pointer items-start gap-2.5 rounded-lg bg-secondary/60 p-3">
            <input
              type="checkbox"
              className="mt-0.5 size-4 shrink-0 accent-gold"
              checked={clearContact}
              onChange={(event) => setClearContact(event.target.checked)}
            />
            <span className="space-y-1">
              <span className="block text-sm font-medium">{t("admin.transferClearContact")}</span>
              <span className="block text-xs leading-relaxed text-muted-foreground">
                {listing.externalContact
                  ? t("admin.transferClearContactHint")
                  : t("admin.transferClearContactHintEmpty")}
              </span>
            </span>
          </label>
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={close} disabled={busy}>
            {t("common.cancel")}
          </Button>
          <Button onClick={() => void transfer()} disabled={busy || !selected}>
            {busy && <Loader2 className="animate-spin" aria-hidden="true" />}
            {t("admin.transferConfirm")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
