import { Info } from "lucide-react";

import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

/**
 * The small ⓘ next to a German housing term (Zwischenmiete, Anmeldung,
 * Warmmiete, Kaltmiete). It explains the term in the reader's language without
 * cluttering the label.
 */
export function TermHint({ text, label }: { text: string; label?: string }) {
  return (
    <TooltipProvider delayDuration={150}>
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            type="button"
            aria-label={label ?? text}
            onClick={(event) => {
              event.preventDefault();
              event.stopPropagation();
            }}
            className="inline-grid size-4 shrink-0 place-items-center rounded-full text-muted-foreground/80 transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
          >
            <Info className="size-3" aria-hidden="true" />
          </button>
        </TooltipTrigger>
        <TooltipContent className="max-w-64 text-xs leading-relaxed">{text}</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
