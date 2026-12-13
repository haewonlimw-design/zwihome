import { useNavigate } from "@tanstack/react-router";
import { MapPin, ShieldCheck, SlidersHorizontal } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import { TermHint } from "@/components/term-hint";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { cityLabel, MORE_CITIES, OTHER_CITY, POPULAR_CITIES } from "@/lib/cities";
import { districtOptions } from "@/lib/districts";
import { useLang } from "@/hooks/use-lang";
import { useIsMobile } from "@/hooks/use-mobile";
import type { Anmeldung, Filters, RoomType } from "@/lib/filters";
import { cn } from "@/lib/utils";

/** How many filters the visitor actually changed (view is a display switch, not a filter). */
export function countActiveFilters(filters: Filters): number {
  let count = 0;
  if (filters.from) count += 1;
  if (filters.to) count += 1;
  if (filters.city) count += 1;
  if (filters.district) count += 1;
  if (filters.min !== undefined) count += 1;
  if (filters.max !== undefined) count += 1;
  if (filters.deposit !== undefined) count += 1;
  if (filters.rentType) count += 1;
  if (filters.anm) count += 1;
  if (filters.furn) count += 1;
  if (filters.type) count += 1;
  return count;
}

function toNumber(value: string): number | undefined {
  if (value.trim() === "") return undefined;
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? Math.round(n) : undefined;
}

type Draft = {
  from: string;
  to: string;
  city: string;
  district: string;
  min: string;
  max: string;
  rentType: "warm" | "kalt";
  deposit: string;
  anm: "" | Anmeldung;
  furn: boolean;
  type: "" | RoomType;
};

function toDraft(filters: Filters): Draft {
  return {
    from: filters.from ?? "",
    to: filters.to ?? "",
    city: filters.city ?? "",
    district: filters.district ?? "",
    min: filters.min === undefined ? "" : String(filters.min),
    max: filters.max === undefined ? "" : String(filters.max),
    rentType: filters.rentType === "kalt" ? "kalt" : "warm",
    deposit: filters.deposit === undefined ? "" : String(filters.deposit),
    anm: filters.anm ?? "",
    furn: filters.furn === true,
    type: filters.type ?? "",
  };
}

function toFilters(draft: Draft, view: Filters["view"]): Filters {
  const next: Filters = {};
  if (draft.from) next.from = draft.from;
  if (draft.to) next.to = draft.to;
  if (draft.city) next.city = draft.city;
  if (draft.district) next.district = draft.district;
  const min = toNumber(draft.min);
  const max = toNumber(draft.max);
  const deposit = toNumber(draft.deposit);
  if (min !== undefined) next.min = min;
  if (max !== undefined) next.max = max;
  if (deposit !== undefined) next.deposit = deposit;
  if (min !== undefined || max !== undefined) {
    if (draft.rentType === "kalt") next.rentType = "kalt";
  }
  if (draft.anm) next.anm = draft.anm;
  if (draft.furn) next.furn = true;
  if (draft.type) next.type = draft.type;
  if (view) next.view = view;
  return next;
}

const fieldClass = "field";
const labelClass =
  "block text-[11px] font-medium uppercase tracking-[0.07em] text-muted-foreground";

function FilterForm({
  filters,
  onApply,
  onReset,
}: {
  filters: Filters;
  onApply: (next: Filters) => void;
  onReset: () => void;
}) {
  const { lang, t } = useLang();
  const [draft, setDraft] = useState<Draft>(() => toDraft(filters));

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) =>
    setDraft((current) => ({ ...current, [key]: value }));

  return (
    <form
      className="space-y-5"
      onSubmit={(event) => {
        event.preventDefault();
        onApply(toFilters(draft, filters.view));
      }}
    >
      <div className="grid grid-cols-2 gap-3">
        <label className="space-y-1.5">
          <span className={labelClass}>{t("filters.from")}</span>
          <input
            type="date"
            className={fieldClass}
            value={draft.from}
            onChange={(event) => set("from", event.target.value)}
          />
        </label>
        <label className="space-y-1.5">
          <span className={labelClass}>{t("filters.to")}</span>
          <input
            type="date"
            className={fieldClass}
            value={draft.to}
            min={draft.from || undefined}
            onChange={(event) => set("to", event.target.value)}
          />
        </label>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <label className="space-y-1.5">
          <span className={labelClass}>{t("filters.city")}</span>
          <select
            className={fieldClass}
            value={draft.city}
            onChange={(event) => {
              const city = event.target.value;
              // A Berlin district cannot name a neighbourhood elsewhere.
              setDraft((current) => ({
                ...current,
                city,
                district: city === current.city ? current.district : "",
              }));
            }}
          >
            <option value="">{t("filters.allCities")}</option>
            <optgroup label={t("filters.topCities")}>
              {POPULAR_CITIES.map((city) => (
                <option key={city.name} value={city.name}>
                  {cityLabel(city.name, lang)}
                </option>
              ))}
            </optgroup>
            <optgroup label={t("filters.moreCities")}>
              {MORE_CITIES.map((city) => (
                <option key={city.name} value={city.name}>
                  {cityLabel(city.name, lang)}
                </option>
              ))}
            </optgroup>
            <option value={OTHER_CITY}>{cityLabel(OTHER_CITY, lang)}</option>
          </select>
        </label>
        {draft.city !== "" && (
          <label className="space-y-1.5">
            <span className={labelClass}>{t("filters.district")}</span>
            {districtOptions(draft.city).length > 0 ? (
              <select
                className={fieldClass}
                value={draft.district}
                onChange={(event) => set("district", event.target.value)}
              >
                <option value="">{t("filters.allDistricts")}</option>
                {districtOptions(draft.city).map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            ) : (
              <input
                className={fieldClass}
                value={draft.district}
                placeholder={t("filters.neighbourhoodPlaceholder")}
                onChange={(event) => set("district", event.target.value)}
              />
            )}
          </label>
        )}
      </div>

      <div className="space-y-2">
        <span className="flex items-center gap-1 text-[11px] font-medium uppercase tracking-[0.07em] text-muted-foreground">
          {t("filters.rent")}
          <TermHint text={t("term.warmHint")} label={t("filters.warm")} />
          <TermHint text={t("term.kaltHint")} label={t("filters.kalt")} />
        </span>
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="number"
            inputMode="numeric"
            min={0}
            placeholder={t("filters.min")}
            aria-label={`${t("filters.rent")} ${t("filters.min")}`}
            className={cn(fieldClass, "w-[calc(50%-1.75rem)] md:w-24")}
            value={draft.min}
            onChange={(event) => set("min", event.target.value)}
          />
          <span className="text-muted-foreground">–</span>
          <input
            type="number"
            inputMode="numeric"
            min={0}
            placeholder={t("filters.max")}
            aria-label={`${t("filters.rent")} ${t("filters.max")}`}
            className={cn(fieldClass, "w-[calc(50%-1.75rem)] md:w-24")}
            value={draft.max}
            onChange={(event) => set("max", event.target.value)}
          />
          <div className="flex w-full rounded-full border border-border bg-secondary/60 p-0.5 text-[12.5px] md:w-auto">
            {(["warm", "kalt"] as const).map((kind) => (
              <button
                key={kind}
                type="button"
                onClick={() => set("rentType", kind)}
                aria-pressed={draft.rentType === kind}
                className={cn(
                  "flex-1 whitespace-nowrap rounded-full px-3 py-1.5 text-center font-medium transition-colors md:flex-none",
                  draft.rentType === kind
                    ? "bg-card text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {kind === "warm" ? t("filters.warm") : t("filters.kalt")}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <label className="space-y-1.5">
          <span className={labelClass}>{t("filters.deposit")}</span>
          <input
            type="number"
            inputMode="numeric"
            min={0}
            placeholder={t("filters.any")}
            className={fieldClass}
            value={draft.deposit}
            onChange={(event) => set("deposit", event.target.value)}
          />
        </label>
        <label className="space-y-1.5">
          <span className="flex items-center gap-1 text-[11px] font-medium uppercase tracking-[0.07em] text-muted-foreground">
            {t("filters.anmeldung")}
            <TermHint text={t("term.anmeldungHint")} label={t("filters.anmeldung")} />
          </span>
          <select
            className={fieldClass}
            value={draft.anm}
            onChange={(event) => set("anm", event.target.value as Draft["anm"])}
          >
            <option value="">{t("filters.any")}</option>
            <option value="yes">{t("filters.yes")}</option>
            <option value="negotiable">{t("filters.negotiable")}</option>
            <option value="no">{t("filters.no")}</option>
          </select>
        </label>
        <label className="col-span-2 space-y-1.5 sm:col-span-1">
          <span className={labelClass}>{t("filters.roomType")}</span>
          <select
            className={fieldClass}
            value={draft.type}
            onChange={(event) => set("type", event.target.value as Draft["type"])}
          >
            <option value="">{t("filters.any")}</option>
            <option value="wg">{t("filters.typeWg")}</option>
            <option value="studio">{t("filters.typeStudio")}</option>
            <option value="flat">{t("filters.typeFlat")}</option>
          </select>
        </label>
      </div>

      {/* The "furnished only" toggle stays out of the panel for a cleaner form.
          `furn` still works in the URL and in the AI sentence search, and a
          draft keeps whatever the link carried, so old links and saved
          searches land on the same rooms. */}
      <div className="flex items-center gap-2 border-t border-border pt-4">
        <Button type="submit" className="h-11 flex-1 md:h-10 md:flex-none md:px-6">
          {t("filters.apply")}
        </Button>
        <Button
          type="button"
          variant="ghost"
          className="h-11 rounded-full px-4 text-muted-foreground md:h-10"
          onClick={() => {
            setDraft(toDraft({}));
            onReset();
          }}
        >
          {t("filters.reset")}
        </Button>
      </div>
    </form>
  );
}

/**
 * One-tap filters under the search pill. Each chip is a single criterion the
 * visitor can add or drop without opening the whole panel.
 */
export function QuickChips({ filters }: { filters: Filters }) {
  const { t } = useLang();
  const navigate = useNavigate();

  const chips: {
    key: "chip.berlin" | "chip.anmeldung" | "chip.under700" | "chip.single";
    icon: typeof MapPin | null;
    active: boolean;
    next: (on: boolean) => Filters;
  }[] = [
    {
      key: "chip.berlin",
      icon: MapPin,
      // The key keeps its old name so every board language keeps its string;
      // the chip is the Hongdae/Sinchon quarter, the area people look for first.
      active: filters.city === "Mapo · Hongdae/Sinchon",
      next: (on) => {
        const next: Filters = { ...filters };
        if (on) next.city = "Mapo · Hongdae/Sinchon";
        else {
          // A neighbourhood means nothing once the area is gone.
          delete next.city;
          delete next.district;
        }
        return next;
      },
    },
    {
      key: "chip.anmeldung",
      icon: ShieldCheck,
      active: filters.anm === "yes",
      next: (on) => {
        const next: Filters = { ...filters };
        if (on) next.anm = "yes";
        else delete next.anm;
        return next;
      },
    },
    {
      key: "chip.under700",
      icon: null,
      active: filters.max === 600000,
      next: (on) => {
        const next: Filters = { ...filters };
        if (on) next.max = 600000;
        else delete next.max;
        return next;
      },
    },
    {
      key: "chip.single",
      icon: null,
      active: filters.type === "studio",
      next: (on) => {
        const next: Filters = { ...filters };
        if (on) next.type = "studio";
        else delete next.type;
        return next;
      },
    },
  ];

  return (
    <div
      className="chip-row -mx-4 mt-3 px-4 sm:mx-0 sm:mt-4 sm:px-0"
      role="group"
      aria-label={t("filters.quick")}
    >
      {chips.map(({ key, icon: Icon, active, next }) => (
        <button
          key={key}
          type="button"
          aria-pressed={active}
          onClick={() => void navigate({ to: "/", search: () => next(!active) })}
          className={cn(
            "flex h-10 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 text-[12.5px] font-medium backdrop-blur-md transition-colors sm:px-3.5 sm:text-[13px]",
            active
              ? "border-gold bg-gold text-gold-ink shadow-sm"
              : "border-white/15 bg-white/10 text-white hover:bg-white/15",
          )}
        >
          {Icon && <Icon className="size-3.5" strokeWidth={1.9} aria-hidden="true" />}
          {t(key)}
        </button>
      ))}
    </div>
  );
}

export function FilterBar({ filters }: { filters: Filters }) {
  const { t } = useLang();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const isMobile = useIsMobile();
  const wrapper = useRef<HTMLDivElement>(null);
  const active = useMemo(() => countActiveFilters(filters), [filters]);

  const apply = (next: Filters) => {
    setOpen(false);
    void navigate({ to: "/", search: () => next });
  };
  const clear = () => apply(filters.view ? { view: filters.view } : {});

  // The desktop panel floats over the results: a click elsewhere or Escape
  // closes it, the way any other menu on the page behaves. The phone's panel is
  // a portalled sheet with its own overlay, so this listener must not run
  // there — the sheet lives outside this wrapper, and a tap on any control in
  // it (the city select, the apply button) would otherwise close it before the
  // control ever saw the press, leaving the plain board behind.
  useEffect(() => {
    if (!open || isMobile) return;
    const onPointer = (event: MouseEvent) => {
      if (wrapper.current && !wrapper.current.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, isMobile]);

  const form = (
    <FilterForm key={JSON.stringify(filters)} filters={filters} onApply={apply} onReset={clear} />
  );

  return (
    <div ref={wrapper} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-expanded={open}
        aria-haspopup={isMobile ? "dialog" : undefined}
        className={cn(
          "flex h-[52px] items-center gap-2 rounded-2xl border px-3.5 text-[13px] font-medium backdrop-blur-md transition-colors sm:px-4",
          active > 0
            ? "border-white/40 bg-white/15 text-white"
            : "border-white/15 bg-white/10 text-white hover:bg-white/15",
          open && "border-white/40 bg-white/15",
        )}
      >
        <SlidersHorizontal className="size-4" strokeWidth={1.9} aria-hidden="true" />
        {t("filters.title")}
        {active > 0 && (
          <span className="grid size-5 min-w-5 place-items-center rounded-full bg-gold px-1 text-[11px] font-semibold leading-none text-gold-ink">
            {active}
          </span>
        )}
      </button>

      {isMobile ? (
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetContent
            side="bottom"
            className="max-h-[88vh] overflow-y-auto rounded-t-3xl border-t border-border px-5 pb-8 pt-5"
          >
            <SheetHeader className="mb-4 p-0">
              <SheetTitle className="text-[17px] font-semibold tracking-[-0.02em]">
                {t("filters.title")}
              </SheetTitle>
            </SheetHeader>
            {form}
          </SheetContent>
        </Sheet>
      ) : (
        // Kept in the page while closed so the form is always there to open
        // instantly, and so the page works without a modal on a large screen.
        // It opens to the right of the button: anchored the other way round, a
        // 640px panel above a button near the page's left edge ran off the
        // screen and the area list could not be reached.
        <div
          className={cn(
            "absolute left-0 top-[calc(100%+10px)] z-50 max-h-[min(80vh,calc(100vh-7rem))] w-[640px] max-w-[calc(100vw-3rem)] overflow-y-auto rounded-3xl border border-line bg-popover p-5 text-foreground shadow-float",
            !open && "hidden",
          )}
        >
          {form}
        </div>
      )}
    </div>
  );
}
