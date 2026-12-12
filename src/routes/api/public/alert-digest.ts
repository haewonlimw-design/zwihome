import { createFileRoute } from "@tanstack/react-router";

import { authenticateCronRequest } from "@/integrations/supabase/cron-auth";
import { dispatchAlertsForRecentListings } from "@/lib/alerts.server";

/**
 * The scheduled entry to the saved-search sweep: the hosted scheduler can only
 * POST to `/api/public/*`, so this mirrors `/api/alert-digest` (GET) with the
 * same cron-secret check. Without the secret it answers 401 and does nothing.
 */
export const Route = createFileRoute("/api/public/alert-digest")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const denied = await authenticateCronRequest(request);
        if (denied) return denied;
        const report = await dispatchAlertsForRecentListings(48);
        return Response.json(report);
      },
    },
  },
});
