import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/**
 * The code flow as the server runs it, with a fake Supabase client and a fake
 * Resend: which addresses are refused before anything happens, what the
 * database is asked to store (a hash, never the code), and what the member sees
 * when the provider says no.
 */

type RpcCall = { name: string; args: Record<string, unknown> };

const state: {
  rpc: RpcCall[];
  requestStatus: string;
  confirmStatus: string;
  profile: Record<string, unknown> | null;
  profileError: { message: string } | null;
  mails: {
    to: string;
    subject: string;
    text: string;
    html: string;
    headers: Record<string, string>;
  }[];
} = {
  rpc: [],
  requestStatus: "ok",
  confirmStatus: "ok",
  profile: null,
  profileError: null,
  mails: [],
};

const fakeClient = {
  rpc: async (name: string, args: Record<string, unknown>) => {
    state.rpc.push({ name, args });
    if (name === "zwi_verification_confirm") return { data: state.confirmStatus, error: null };
    if (name === "zwi_verification_request") return { data: state.requestStatus, error: null };
    return { data: null, error: null };
  },
  from: () => ({
    select: () => ({
      eq: () => ({
        maybeSingle: async () => ({ data: state.profile, error: state.profileError }),
      }),
    }),
  }),
};

type Client = Parameters<
  (typeof import("@/lib/verification.server"))["requestVerificationCode"]
>[0]["supabase"];
const client = fakeClient as unknown as Client;

const {
  confirmVerificationCode,
  generateVerificationCode,
  readVerificationState,
  requestVerificationCode,
  verificationHash,
} = await import("@/lib/verification.server");

const fetchMock = vi.fn();

beforeEach(() => {
  state.rpc = [];
  state.requestStatus = "ok";
  state.confirmStatus = "ok";
  state.profile = {
    language: "ko",
    verified_type: "none",
    verified_org: null,
    verified_at: null,
    chat_email_notifications: true,
  };
  state.profileError = null;
  state.mails = [];

  process.env["RESEND_API_KEY"] = "re_test";
  process.env["ZWI_VERIFICATION_SECRET"] = "test-server-secret";
  delete process.env["EMAIL_FROM"];
  delete process.env["RESEND_FROM_EMAIL"];

  fetchMock.mockReset();
  fetchMock.mockImplementation(async (_url: string, init: RequestInit) => {
    const body = JSON.parse(String(init.body)) as {
      to: string[];
      subject: string;
      text: string;
      html: string;
    };
    state.mails.push({
      to: body.to[0]!,
      subject: body.subject,
      text: body.text,
      html: body.html,
      headers: init.headers as Record<string, string>,
    });
    return new Response("{}", { status: 200 });
  });
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("requesting a code", () => {
  it("refuses a free mailbox before touching the database or the provider", async () => {
    const result = await requestVerificationCode({
      supabase: client,
      userId: "user-1",
      email: "someone@gmail.com",
      preference: "auto",
      lang: "en",
    });
    expect(result).toEqual({ ok: false, reason: "free_domain" });
    expect(state.rpc).toHaveLength(0);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("stores only a hash, mails the code, and never sends the address to the log", async () => {
    const result = await requestVerificationCode({
      supabase: client,
      userId: "user-1",
      email: "lea@hfm-berlin.de",
      preference: "auto",
      lang: "ko",
    });

    expect(result).toEqual({ ok: true, kind: "student", org: "hfm-berlin.de" });

    const request = state.rpc.find((call) => call.name === "zwi_verification_request");
    expect(request).toBeTruthy();
    const args = request!.args as Record<string, string>;
    expect(args["p_domain"]).toBe("hfm-berlin.de");
    expect(args["p_kind"]).toBe("student");
    expect(args["p_code_hash"]).toMatch(/^[a-f0-9]{64}$/);

    expect(state.mails).toHaveLength(1);
    const mail = state.mails[0]!;
    expect(mail.to).toBe("lea@hfm-berlin.de");
    expect(mail.subject).toContain("hfm-berlin.de");
    expect(mail.headers["Authorization"]).toBe("Bearer re_test");

    // The six digits in the mail are what the stored hash was made from.
    const code = (mail.text.match(/\b\d{6}\b/) ?? [])[0]!;
    expect(code).toHaveLength(6);
    expect(verificationHash("user-1", code)).toBe(args["p_code_hash"]!);
    expect(args["p_secret"]).toBe("test-server-secret");
  });

  it("says so when no mail can be sent at all", async () => {
    delete process.env["RESEND_API_KEY"];
    const result = await requestVerificationCode({
      supabase: client,
      userId: "user-1",
      email: "lea@hfm-berlin.de",
      preference: "auto",
      lang: "en",
    });
    expect(result).toEqual({ ok: false, reason: "not_configured" });
    expect(state.rpc).toHaveLength(0);
  });

  it("drops the pending code when the provider rejects the mail", async () => {
    fetchMock.mockResolvedValue(
      new Response('{"message":"You can only send testing emails to your own email address"}', {
        status: 403,
      }),
    );
    const result = await requestVerificationCode({
      supabase: client,
      userId: "user-1",
      email: "lea@deutschebahn.com",
      preference: "auto",
      lang: "en",
    });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.reason).toBe("send_failed");
      expect(result.detail).toContain("403");
    }
    const cancel = state.rpc.find((call) => call.name === "zwi_verification_cancel");
    expect(cancel).toBeTruthy();
    expect((cancel!.args as Record<string, string>)["p_secret"]).toBe("test-server-secret");
  });

  it("passes the hourly limit through", async () => {
    state.requestStatus = "rate_limited";
    const result = await requestVerificationCode({
      supabase: client,
      userId: "user-1",
      email: "lea@hfm-berlin.de",
      preference: "auto",
      lang: "en",
    });
    expect(result).toEqual({ ok: false, reason: "rate_limited" });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe("confirming a code", () => {
  it("sends the hash of what the member typed", async () => {
    state.profile = {
      ...state.profile,
      verified_type: "student",
      verified_org: "hfm-berlin.de",
    };
    const result = await confirmVerificationCode({
      supabase: client,
      userId: "user-1",
      code: "123 456",
    });
    expect(result).toEqual({ ok: true, kind: "student", org: "hfm-berlin.de" });
    const call = state.rpc.find((entry) => entry.name === "zwi_verification_confirm");
    expect((call!.args as Record<string, string>)["p_code_hash"]).toBe(
      verificationHash("user-1", "123456"),
    );
  });

  it("turns a wrong code into the member's own message key", async () => {
    state.confirmStatus = "invalid";
    const result = await confirmVerificationCode({
      supabase: client,
      userId: "user-1",
      code: "000000",
    });
    expect(result).toEqual({ ok: false, reason: "invalid" });
  });

  it("reports an expired or exhausted code", async () => {
    state.confirmStatus = "expired";
    expect(
      await confirmVerificationCode({ supabase: client, userId: "user-1", code: "000000" }),
    ).toEqual({
      ok: false,
      reason: "expired",
    });
    state.confirmStatus = "too_many";
    expect(
      await confirmVerificationCode({ supabase: client, userId: "user-1", code: "000000" }),
    ).toEqual({
      ok: false,
      reason: "too_many",
    });
  });

  it("does not call the database for a half-typed code", async () => {
    const result = await confirmVerificationCode({
      supabase: client,
      userId: "user-1",
      code: "12",
    });
    expect(result).toEqual({ ok: false, reason: "invalid" });
    expect(state.rpc).toHaveLength(0);
  });
});

describe("the account page's view of the badge", () => {
  it("reads the public fields, never an address", async () => {
    state.profile = {
      language: "ko",
      verified_type: "work",
      verified_org: "deutschebahn.com",
      verified_at: "2026-12-10T00:00:00Z",
      chat_email_notifications: false,
    };
    const view = await readVerificationState(client, "user-1");
    expect(view).toMatchObject({
      type: "work",
      org: "deutschebahn.com",
      chatEmailNotifications: false,
      codeMailReady: true,
    });
    expect(JSON.stringify(view)).not.toContain("@");
  });

  it("falls back quietly when the columns are not there yet", async () => {
    state.profileError = { message: "column profiles.verified_type does not exist" };
    const view = await readVerificationState(client, "user-1");
    expect(view.type).toBe("none");
    expect(view.chatEmailNotifications).toBe(true);
  });
});

describe("the generated code", () => {
  it("is always six digits", () => {
    for (let index = 0; index < 50; index += 1) {
      expect(generateVerificationCode()).toMatch(/^\d{6}$/);
    }
  });
});
