import { describe, expect, it } from "vitest";

import {
  ADMIN_EMAIL,
  PROXY_EMAIL,
  canSetExternalContact,
  externalContactHref,
  externalContactKind,
} from "@/lib/external-contact";
import { buildReportAlert, reasonText } from "@/lib/report-email";

describe("external contact rights", () => {
  it("lets the operator and the proxy account set a contact", () => {
    expect(canSetExternalContact(ADMIN_EMAIL)).toBe(true);
    expect(canSetExternalContact(ADMIN_EMAIL.toUpperCase())).toBe(true);
    expect(canSetExternalContact(PROXY_EMAIL)).toBe(true);
    expect(canSetExternalContact(` ${PROXY_EMAIL} `)).toBe(true);
  });

  it("refuses everyone else, signed out included", () => {
    expect(canSetExternalContact("member@example.com")).toBe(false);
    expect(canSetExternalContact("haewonlim.w@gmail.com.evil.test")).toBe(false);
    expect(canSetExternalContact(null)).toBe(false);
    expect(canSetExternalContact(undefined)).toBe(false);
  });

  it("tells a link, an address and plain text apart", () => {
    expect(externalContactKind("https://instagram.com/zwi")).toBe("url");
    expect(externalContactKind("zwi@example.com")).toBe("email");
    expect(externalContactKind("@zwi_rooms")).toBe("text");
    expect(externalContactHref("https://instagram.com/zwi")).toBe("https://instagram.com/zwi");
    expect(externalContactHref("zwi@example.com")).toBe("mailto:zwi@example.com");
    expect(externalContactHref("@zwi_rooms")).toBeNull();
  });

  it("never turns a javascript: value into a link", () => {
    expect(externalContactHref("javascript:alert(1)")).toBeNull();
  });
});

describe("report alert mail", () => {
  it("translates the stored reason key and keeps the reporter's note", () => {
    expect(reasonText("report.reasonScam")).toBe("Betrug oder Geld im Voraus");
    expect(reasonText("report.reasonScam: asked for a deposit first")).toBe(
      "Betrug oder Geld im Voraus — asked for a deposit first",
    );
    expect(reasonText("custom text")).toBe("custom text");
  });

  it("puts the room, reason and reporter into the mail", () => {
    const mail = buildReportAlert({
      listingId: "3f1c2c9e-8f3a-4b1d-9f0e-6f1f2a7b8c9d",
      listingTitle: "WG room <Neukölln>",
      listingPlace: "Berlin · Neukölln",
      reportReason: "report.reasonWrong: price is wrong",
      reporterName: "Lea",
      reporterEmail: "lea@example.com",
      baseUrl: "https://getzwi.de/",
      reportedAt: "2026-12-10 02:30",
    });
    expect(mail.subject).toContain("Neue Meldung");
    expect(mail.text).toContain("Berlin · Neukölln");
    expect(mail.text).toContain("price is wrong");
    expect(mail.text).toContain("https://getzwi.de/listings/3f1c2c9e-8f3a-4b1d-9f0e-6f1f2a7b8c9d");
    // The poster's title is escaped in the HTML body.
    expect(mail.html).toContain("WG room &lt;Neukölln&gt;");
    expect(mail.html).not.toContain("<Neukölln>");
  });

  it("leaves the link out when no site origin is known", () => {
    const mail = buildReportAlert({
      listingId: "3f1c2c9e-8f3a-4b1d-9f0e-6f1f2a7b8c9d",
      listingTitle: "Room",
      listingPlace: "Berlin",
      reportReason: "report.reasonOther",
      reporterName: "Member",
      reporterEmail: null,
      baseUrl: "",
      reportedAt: "2026-12-10 02:30",
    });
    expect(mail.text).not.toContain("/listings/");
  });
});
