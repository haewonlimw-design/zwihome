import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

import { REPORT_ALERT_EMAIL } from "./external-contact";
import { mailKey, sendMail } from "./mail.server";
import { buildReportAlert } from "./report-email";

/**
 * Tell the operator about a fresh listing report.
 *
 * Called by the reporter's browser right after the report is stored, so it runs
 * with the reporter's own token and can only read their own report. It never
 * blocks or fails the report: a missing RESEND_API_KEY, a mail provider error or
 * a database still without the report columns all just end in `ok: false`.
 */
export const notifyNewReport = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ reportId: z.string().uuid() }).parse(data))
  .handler(async ({ data, context }): Promise<{ ok: boolean }> => {
    if (!mailKey()) return { ok: false };

    const { data: report } = await context.supabase
      .from("reports")
      .select("id, listing_id, reason, created_at")
      .eq("id", data.reportId)
      .maybeSingle();
    if (!report || !report.listing_id) return { ok: false };

    const { data: listing } = await context.supabase
      .from("listings")
      .select("id, title, city, district")
      .eq("id", report.listing_id)
      .maybeSingle();
    if (!listing) return { ok: false };

    const { data: profile } = await context.supabase
      .from("profiles")
      .select("display_name")
      .eq("id", context.userId)
      .maybeSingle();

    const request = getRequest();
    let origin = "";
    try {
      origin = request ? new URL(request.url).origin : "";
    } catch {
      origin = "";
    }
    if (!origin) {
      const host = request?.headers.get("host");
      const proto = request?.headers.get("x-forwarded-proto") ?? "https";
      origin = host ? `${proto}://${host}` : "";
    }

    const claims = context.claims as { email?: string } | undefined;
    const place =
      listing.city && listing.city !== listing.district
        ? `${listing.city} · ${listing.district}`
        : listing.city || listing.district || "";

    const mail = buildReportAlert({
      listingId: listing.id,
      listingTitle: listing.title,
      listingPlace: place,
      reportReason: report.reason ?? "",
      reporterName: profile?.display_name?.trim() || "Mitglied",
      reporterEmail: claims?.email ?? null,
      baseUrl: origin,
      reportedAt: new Date(report.created_at).toISOString().slice(0, 16).replace("T", " "),
    });

    const sent = await sendMail({
      to: REPORT_ALERT_EMAIL,
      subject: mail.subject,
      html: mail.html,
      text: mail.text,
      idempotencyKey: `report-alert-${report.id}`,
      ...(claims?.email ? { replyTo: claims.email } : {}),
    });
    if (!sent.ok) console.warn("[report] alert not sent:", sent.error);
    return { ok: sent.ok };
  });
