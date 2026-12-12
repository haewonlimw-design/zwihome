import { useNavigate } from "@tanstack/react-router";
import { Heart } from "lucide-react";
import { useEffect, useState, type MouseEvent } from "react";

import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { useLang } from "@/hooks/use-lang";
import { useFavoriteIds, useToggleFavorite } from "@/lib/favorites";
import { currentPath } from "@/lib/return-path";
import { cn } from "@/lib/utils";

type Props = {
  listingId: string;
  /** Text next to the heart; the card's heart stays icon-only. */
  showLabel?: boolean;
  /**
   * How many members saved the room, when the caller knows it. The count is
   * public — a visitor who is not signed in sees it too — and it moves the
   * moment the heart is tapped, so the number never trails the colour.
   */
  count?: number | undefined;
  size?: "icon" | "sm" | "lg";
  variant?: "secondary" | "outline" | "ghost";
  className?: string;
};

/**
 * The heart that saves a room. A visitor is sent to the sign-up screen and
 * comes back here; a member's tap flips the heart at once and writes the row.
 */
export function FavoriteButton({
  listingId,
  showLabel = false,
  count,
  size = "icon",
  variant = "secondary",
  className,
}: Props) {
  const { t } = useLang();
  const { user } = useAuth();
  const navigate = useNavigate();
  const savedIds = useFavoriteIds();
  const { toggle, pendingId } = useToggleFavorite();
  const saved = savedIds.has(listingId);
  const label = saved ? t("favorite.remove") : t("favorite.save");

  // The room's own total, shown beside the heart. It follows the listing, and a
  // tap on the heart moves it by one without waiting for the board to reload.
  const [shown, setShown] = useState(count);
  useEffect(() => setShown(count), [count]);
  const hasCount = shown !== undefined;

  const onClick = (event: MouseEvent<HTMLButtonElement>) => {
    // The heart sits on a card that is one big link: it must not open the room.
    event.preventDefault();
    event.stopPropagation();
    if (!user) {
      void navigate({ to: "/auth", search: { mode: "signup", redirect: currentPath() } });
      return;
    }
    if (hasCount) setShown(Math.max((shown ?? 0) + (saved ? -1 : 1), 0));
    toggle(listingId, !saved);
  };

  return (
    <Button
      type="button"
      size={showLabel ? (size === "icon" ? "sm" : size) : "icon"}
      variant={variant}
      aria-pressed={saved}
      aria-label={hasCount ? `${label} · ${t("favorite.countTitle", { n: shown ?? 0 })}` : label}
      title={hasCount ? t("favorite.countTitle", { n: shown ?? 0 }) : label}
      disabled={pendingId === listingId}
      onClick={onClick}
      className={cn(
        !showLabel && size === "icon" && "rounded-full",
        // A count needs room beside the icon; a lone heart stays a circle, so
        // the caller keeps its width when it shows no number.
        hasCount && !showLabel && "w-auto gap-1 px-2 tabular-nums",
        className,
      )}
    >
      <Heart
        className={cn("size-4", saved && "fill-current")}
        // A saved room's heart is red — the same red on an ivory card and on
        // the deep-green header — and stays red under the button's hover color.
        style={saved ? { color: "#ef4444" } : undefined}
        aria-hidden="true"
      />
      {showLabel && <span>{saved ? t("favorite.saved") : t("favorite.save")}</span>}
      {!showLabel && hasCount && <span className="text-[11.5px] font-medium">{shown}</span>}
    </Button>
  );
}
