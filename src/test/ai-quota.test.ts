import { afterEach, describe, expect, it, vi } from "vitest";

import { AI_HOURLY_LIMIT, takeAiQuota } from "@/lib/ai.server";

/**
 * The hourly AI allowance: the database counts, the server only asks. A missing
 * quota function (migration 0006 not applied) must never take the AI away.
 */

type Call = { name: string; args: Record<string, unknown> };

type Client = Parameters<typeof takeAiQuota>[0];

function fakeClient(reply: { data?: unknown; error?: { message: string } | null }) {
  const calls: Call[] = [];
  return {
    calls,
    client: {
      rpc: async (name: string, args: Record<string, unknown>) => {
        calls.push({ name, args });
        return { data: reply.data ?? null, error: reply.error ?? null };
      },
    } as unknown as Client,
  };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("AI quota", () => {
  it("lets the call through while the counter says yes", async () => {
    const client = fakeClient({ data: true });
    await expect(takeAiQuota(client.client)).resolves.toBe(true);
    expect(client.calls[0]).toEqual({
      name: "zwi_ai_take",
      args: { p_limit: AI_HOURLY_LIMIT, p_window: "1 hour" },
    });
  });

  it("refuses once the hour's allowance is used", async () => {
    const client = fakeClient({ data: false });
    await expect(takeAiQuota(client.client)).resolves.toBe(false);
  });

  it("stays open when the quota function is not in the database yet", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const client = fakeClient({
      error: { message: "Could not find the function public.zwi_ai_take" },
    });
    await expect(takeAiQuota(client.client)).resolves.toBe(true);
  });

  it("counts ten calls an hour by default", () => {
    expect(AI_HOURLY_LIMIT).toBe(10);
  });
});
