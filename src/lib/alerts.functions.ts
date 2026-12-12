import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

import { alertDeliveryEnabled, dispatchListingAlerts } from "./alerts.server";

/**
 * Called right after a member publishes a room, without blocking the publish.
 * Only the poster can trigger it for their own listing; the sending itself is
 * skipped (with a log line) until the mail and service keys are configured.
 */
export const notifyNewListing = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: listing } = await context.supabase
      .from("listings")
      .select("id, owner_id")
      .eq("id", data.id)
      .maybeSingle();
    if (!listing || listing.owner_id !== context.userId) {
      return { ok: false as const, matched: 0, sent: 0 };
    }
    const result = await dispatchListingAlerts(data.id);
    return { ok: true as const, ...result };
  });

/** Whether the account page should say alerts are going out by email yet. */
export const fetchAlertDeliveryState = createServerFn({ method: "GET" }).handler(async () => ({
  enabled: alertDeliveryEnabled(),
}));
