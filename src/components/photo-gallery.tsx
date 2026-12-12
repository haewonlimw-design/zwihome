import { ZwiMark } from "@/components/zwi-mark";
import { useState } from "react";

import { useLang } from "@/hooks/use-lang";
import { cn } from "@/lib/utils";

/** Main photo plus a thumbnail strip; falls back to a quiet placeholder. */
export function PhotoGallery({ photos, title }: { photos: string[]; title: string }) {
  const { t } = useLang();
  const [active, setActive] = useState(0);
  const current = photos[active];

  return (
    <div className="min-w-0 space-y-2.5">
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl bg-secondary sm:aspect-[16/10]">
        {current ? (
          <img src={current} alt={title} className="size-full object-cover" />
        ) : (
          <div className="grid size-full place-items-center gap-2 bg-gold-soft text-ink-soft/60">
            <ZwiMark className="size-10 text-ink/15" />
            <span className="text-[11.5px] font-medium">{t("detail.noPhotos")}</span>
          </div>
        )}
        {photos.length > 1 && (
          <span className="absolute bottom-3 right-3 rounded-full bg-foreground/65 px-2.5 py-1 text-[11px] font-medium leading-none text-background backdrop-blur-sm">
            {active + 1} / {photos.length}
          </span>
        )}
      </div>

      {photos.length > 1 && (
        <div className="no-scrollbar flex gap-2 overflow-x-auto pb-0.5">
          {photos.map((photo, index) => (
            <button
              key={photo}
              type="button"
              onClick={() => setActive(index)}
              aria-label={t("detail.photos", { n: index + 1 })}
              aria-pressed={index === active}
              className={cn(
                "size-16 shrink-0 overflow-hidden rounded-xl border-2 transition-all",
                index === active
                  ? "border-primary"
                  : "border-transparent opacity-60 hover:opacity-100",
              )}
            >
              <img src={photo} alt="" className="size-full object-cover" loading="lazy" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
