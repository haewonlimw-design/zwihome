import { createFileRoute } from "@tanstack/react-router";

import { authenticateCronRequest } from "@/integrations/supabase/cron-auth";
import { dispatchAlertsForRecentListings } from "@/lib/alerts.server";

/**
 * Safety net for saved-search emails: sweeps the rooms published in the last
 * two days and sends any alert that is still missing — for example when the
 * mail key was added after a room went live, or when the publish request ended
 * before sending. Every alert remembers the rooms it already got, so this can
 * run as often as the operator likes without double-sending.
 *
 * Needs the cron secret (`LOVABLE_CRON_SECRET`, set by the hosting) and, to do
 * anything, `RESEND_API_KEY` with `SUPABASE_SERVICE_ROLE_KEY`.
 */
export const Route = createFileRoute("/api/alert-digest")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const denied = await authenticateCronRequest(request);
        if (denied) return denied;
        const report = await dispatchAlertsForRecentListings(48);
        return Response.json(report);
      },
    },
  },
});
