/**
 * The mail the operator gets when someone reports a listing. It is a private
 * notification, so it is written in German (the operator's working language)
 * with the reporter's own words left as they were typed.
 */
import { escapeHtml } from "./alerts";

export type ReportAlertInput = {
  listingId: string;
  listingTitle: string;
  listingPlace: string;
  reportReason: string;
  reporterName: string;
  reporterEmail: string | null;
  baseUrl: string;
  reportedAt: string;
};

export type ReportAlertEmail = { subject: string; html: string; text: string };

const LABEL: Record<string, string> = {
  "report.reasonScam": "Betrug oder Geld im Voraus",
  "report.reasonWrong": "Falsche oder irreführende Angaben",
  "report.reasonUnavailable": "Zimmer nicht mehr verfügbar",
  "report.reasonOffensive": "Beleidigende oder diskriminierende Inhalte",
  "report.reasonOther": "Etwas anderes",
};

/** A stored reason reads "report.reasonScam: my note" — the key is translated here. */
export function reasonText(reason: string): string {
  const [head = "", ...rest] = reason.split(":");
  const key = head.trim();
  const note = rest.join(":").trim();
  const label = LABEL[key] ?? key;
  return note === "" ? label : `${label} — ${note}`;
}

export function buildReportAlert(input: ReportAlertInput): ReportAlertEmail {
  const base = input.baseUrl.replace(/\/+$/, "");
  const link = base === "" ? null : `${base}/listings/${input.listingId}`;
  const reason = reasonText(input.reportReason);

  const subject = `Neue Meldung: ${input.listingTitle} (${input.listingPlace})`;

  const text = [
    "Neue Meldung zu einer Anzeige auf Zwihome.",
    "",
    `Anzeige: ${input.listingTitle}`,
    `Ort: ${input.listingPlace}`,
    `Grund: ${reason}`,
    `Gemeldet von: ${input.reporterName}${input.reporterEmail ? ` <${input.reporterEmail}>` : ""}`,
    `Zeit: ${input.reportedAt}`,
    ...(link ? ["", `Anzeige öffnen: ${link}`] : []),
    "",
    "Die Anzeige bleibt online, bis du sie im Dashboard verbirgst.",
  ].join("\n");

  const html = `<!doctype html>
<html lang="de">
  <body style="margin:0;padding:24px;background:#f6f5f2;font-family:system-ui,-apple-system,'Segoe UI',sans-serif;color:#1d1b16">
    <div style="max-width:560px;margin:0 auto;background:#fff;border-radius:16px;padding:24px">
      <p style="margin:0 0 12px;font-size:15px">Neue Meldung zu einer Anzeige auf Zwihome.</p>
      <p style="margin:0 0 4px;font-size:15px"><strong>${escapeHtml(input.listingTitle)}</strong></p>
      <p style="margin:0 0 16px;font-size:13px;color:#6b6557">${escapeHtml(input.listingPlace)}</p>
      <p style="margin:0 0 4px;font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:#6b6557">Grund</p>
      <p style="margin:0 0 16px;font-size:14px">${escapeHtml(reason)}</p>
      <p style="margin:0 0 4px;font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:#6b6557">Gemeldet von</p>
      <p style="margin:0 0 16px;font-size:14px">${escapeHtml(input.reporterName)}${
        input.reporterEmail ? ` &lt;${escapeHtml(input.reporterEmail)}&gt;` : ""
      }</p>
      <p style="margin:0 0 16px;font-size:13px;color:#6b6557">${escapeHtml(input.reportedAt)}</p>
      ${
        link
          ? `<p style="margin:0 0 16px"><a href="${escapeHtml(link)}" style="color:#1d1b16">Anzeige öffnen</a></p>`
          : ""
      }
      <p style="margin:0;font-size:13px;color:#6b6557">Die Anzeige bleibt online, bis du sie im Dashboard verbirgst.</p>
    </div>
  </body>
</html>`;

  return { subject, html, text };
}
