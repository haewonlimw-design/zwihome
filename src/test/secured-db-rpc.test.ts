import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/**
 * The secret-gated database path: with no service-role key at all, saved-search
 * alerts and chat mail still read through the `zwi_alert_*` / `zwi_chat_*`
 * functions, send, and log — and stop quietly when the secret is missing or the
 * database refuses.
 */

type Row = Record<string, unknown>;

const calls: { fn: string; args: Record<string, unknown> }[] = [];
let handler: (fn: string, args: Row) => { data: unknown; error: { message: string } | null };

vi.mock("@supabase/supabase-js", () => ({
  createClient: () => ({
    rpc: async (fn: string, args: Row) => {
      calls.push({ fn, args });
      return handler(fn, args);
    },
    // Every table read must go through the functions when no service key exists.
    from: () => {
      throw new Error("table access is not allowed without a service key");
    },
    auth: {
      admin: { getUserById: async () => ({ data: null, error: { message: "no service key" } }) },
    },
  }),
}));

const { alertDeliveryEnabled, dispatchAlertsForRecentListings, dispatchListingAlerts } =
  await import("@/lib/alerts.server");
const { chatEmailEnabled, sendChatMessageEmail } = await import("@/lib/chat-email.server");

const LISTING_ID = "11111111-1111-1111-1111-111111111111";
const MESSAGE_ID = "44444444-4444-4444-4444-444444444444";
const CONVERSATION_ID = "22222222-2222-2222-2222-222222222222";

const listing: Row = {
  id: LISTING_ID,
  owner_id: "user-2",
  title: "Sunny WG room",
  city: "Berlin",
  district: "Kreuzberg",
  move_in: "2027-04-01",
  move_out: "2027-06-30",
  move_out_kind: "fixed",
  rent_warm: 650,
  rent_kalt: 500,
  deposit: 900,
  anmeldung: "yes",
  furnished: true,
  room_type: "wg",
  language: "ko",
  visibility: "all",
  status: "active",
};

const alert: Row = {
  id: "alert-1",
  user_id: "user-1",
  language: "en",
  move_in: "2027-03-01",
  move_out: "2027-05-31",
  city: "Berlin",
  district: "Kreuzberg",
  min_rent: null,
  max_rent: 700,
  rent_type: "warm",
  deposit: null,
  anmeldung: null,
  furnished: null,
  room_type: null,
  scope: "all",
  last_notified_at: null,
  email: "renter@example.com",
};

const chatPayload = () => ({
  found: true,
  message: {
    id: MESSAGE_ID,
    conversation_id: CONVERSATION_ID,
    sender_id: "owner-1",
    body: "Hi, is the room free?",
  },
  conversation: {
    id: CONVERSATION_ID,
    listing_id: "33333333-3333-3333-3333-333333333333",
    owner_id: "owner-1",
    renter_id: "renter-1",
  },
  recipient: {
    id: "renter-1",
    display_name: "Lea",
    language: "en",
    chat_email_notifications: true,
    email: "renter-1@mail.example",
  },
  sender_name: "Mina",
  listing_title: "Sunny room",
  titles: [{ lang: "en", title: "Sunny room (EN)" }],
  recent_sent: false,
});

const fetchMock = vi.fn();
const mails: { to: string; subject: string; text: string }[] = [];

beforeEach(() => {
  calls.length = 0;
  fetchMock.mockReset();
  mails.length = 0;
  fetchMock.mockImplementation(async (_url: string, init: RequestInit) => {
    const body = JSON.parse(String(init.body)) as { to: string[]; subject: string; text: string };
    mails.push({ to: body.to[0]!, subject: body.subject, text: body.text });
    return new Response("{}", { status: 200 });
  });
  vi.stubGlobal("fetch", fetchMock);

  process.env["SUPABASE_URL"] = "https://project.supabase.co";
  process.env["SUPABASE_PUBLISHABLE_KEY"] = "sb_publishable_test";
  process.env["ZWI_VERIFICATION_SECRET"] = "server-secret";
  process.env["RESEND_API_KEY"] = "re_test";
  delete process.env["SUPABASE_SERVICE_ROLE_KEY"];
  delete process.env["APP_BASE_URL"];
  delete process.env["RESEND_FROM_EMAIL"];
  delete process.env["EMAIL_FROM"];

  handler = (fn) => {
    if (fn === "zwi_alert_context") {
      return {
        data: { listing, alerts: [alert], sent: [], titles: [{ lang: "en", title: "EN title" }] },
        error: null,
      };
    }
    if (fn === "zwi_alert_recent_listings") {
      return { data: [{ id: LISTING_ID }], error: null };
    }
    if (fn === "zwi_chat_context") {
      return { data: chatPayload(), error: null };
    }
    return { data: "ok", error: null };
  };
});

afterEach(() => {
  vi.unstubAllGlobals();
  delete process.env["ZWI_VERIFICATION_SECRET"];
  delete process.env["SUPABASE_PUBLISHABLE_KEY"];
});

describe("mail delivery through the secret-gated database functions", () => {
  it("counts as on with a provider key and the server secret, and no service key", () => {
    expect(alertDeliveryEnabled()).toBe(true);
    expect(chatEmailEnabled()).toBe(true);
    delete process.env["ZWI_VERIFICATION_SECRET"];
    expect(alertDeliveryEnabled()).toBe(false);
    expect(chatEmailEnabled()).toBe(false);
  });

  it("sends a saved-search alert and records it through the RPC", async () => {
    const report = await dispatchListingAlerts(LISTING_ID, { baseUrl: "https://getzwi.de" });

    expect(report.status).toBe("sent");
    expect(report.sent).toBe(1);
    expect(mails).toHaveLength(1);
    expect(mails[0]?.to).toBe("renter@example.com");

    const context = calls.find((call) => call.fn === "zwi_alert_context");
    expect(context?.args).toMatchObject({ p_secret: "server-secret", p_listing_id: LISTING_ID });

    const record = calls.find((call) => call.fn === "zwi_alert_record");
    expect(record?.args).toMatchObject({
      p_secret: "server-secret",
      p_alert_id: "alert-1",
      p_listing_id: LISTING_ID,
      p_recipient: "renter@example.com",
      p_status: "sent",
      p_notified: true,
    });
    expect(calls.some((call) => call.fn === "from")).toBe(false);
  });

  it("skips a search whose member has no login address", async () => {
    handler = (fn) => {
      if (fn === "zwi_alert_context") {
        return {
          data: { listing, alerts: [{ ...alert, email: null }], sent: [], titles: [] },
          error: null,
        };
      }
      return { data: "ok", error: null };
    };
    const report = await dispatchListingAlerts(LISTING_ID, { baseUrl: "https://getzwi.de" });
    expect(report.sent).toBe(0);
    expect(report.skipped).toBe(1);
    expect(mails).toHaveLength(0);
    const record = calls.find((call) => call.fn === "zwi_alert_record");
    expect(record?.args).toMatchObject({ p_status: "skipped" });
  });

  it("reports the database's refusal instead of sending", async () => {
    handler = () => ({ data: null, error: { message: "unauthorized" } });
    const report = await dispatchListingAlerts(LISTING_ID, { baseUrl: "https://getzwi.de" });
    expect(report.status).toBe("unknown-listing");
    expect(report.reason).toContain("unauthorized");
    expect(mails).toHaveLength(0);
  });

  it("sweeps recent rooms through the RPC", async () => {
    process.env["APP_BASE_URL"] = "https://getzwi.de";
    const result = await dispatchAlertsForRecentListings(24, 10);
    expect(result.disabled).toBe(false);
    expect(result.listings).toBe(1);
    expect(result.sent).toBe(1);
    const sweep = calls.find((call) => call.fn === "zwi_alert_recent_listings");
    expect(sweep?.args).toMatchObject({ p_secret: "server-secret", p_hours: 24, p_limit: 10 });
  });

  it("sends a chat email to the other participant and logs it through the RPC", async () => {
    const report = await sendChatMessageEmail({ messageId: MESSAGE_ID, senderId: "owner-1" });
    expect(report.status).toBe("sent");
    expect(mails).toHaveLength(1);
    expect(mails[0]?.to).toBe("renter-1@mail.example");
    expect(mails[0]?.subject).toContain("Mina");
    const log = calls.find((call) => call.fn === "zwi_chat_log");
    expect(log?.args).toMatchObject({
      p_message_id: MESSAGE_ID,
      p_conversation_id: CONVERSATION_ID,
      p_recipient_id: "renter-1",
      p_status: "sent",
    });
  });

  it("keeps quiet for a muted or throttled or foreign chat message", async () => {
    handler = (fn) => {
      if (fn !== "zwi_chat_context") return { data: "ok", error: null };
      const payload = chatPayload();
      payload.recipient = { ...payload.recipient, chat_email_notifications: false };
      return { data: payload, error: null };
    };
    expect(
      (await sendChatMessageEmail({ messageId: MESSAGE_ID, senderId: "owner-1" })).status,
    ).toBe("muted");

    handler = (fn) => {
      if (fn !== "zwi_chat_context") return { data: "ok", error: null };
      return { data: { ...chatPayload(), recent_sent: true }, error: null };
    };
    expect(
      (await sendChatMessageEmail({ messageId: MESSAGE_ID, senderId: "owner-1" })).status,
    ).toBe("throttled");

    handler = () => ({ data: chatPayload(), error: null });
    expect(
      (await sendChatMessageEmail({ messageId: MESSAGE_ID, senderId: "someone-else" })).status,
    ).toBe("unknown-message");

    expect(mails).toHaveLength(0);
  });
});
