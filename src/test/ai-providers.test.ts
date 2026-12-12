import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  aiProviders,
  codeForStatus,
  envValue,
  GEMINI_CHAT_URL,
  GEMINI_MODEL,
  GEMINI_MODELS,
  runJsonResult,
} from "@/lib/ai.server";

/**
 * Which AI backend answers, and when. The site has to work with either key —
 * Lovable's gateway or Google Gemini — and with neither, where the sentence
 * search falls back to its local reader.
 */

const KEYS = ["LOVABLE_API_KEY", "GEMINI_API_KEY"];

function clearKeys() {
  for (const key of KEYS) delete process.env[key];
  delete (globalThis as { Netlify?: unknown }).Netlify;
}

beforeEach(clearKeys);
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  clearKeys();
});

describe("AI provider selection", () => {
  it("uses Gemini when GEMINI_API_KEY is set and LOVABLE_API_KEY is not", () => {
    process.env["GEMINI_API_KEY"] = "g-key";
    expect(aiProviders()).toEqual(["gemini"]);
  });

  it("keeps the Lovable gateway first when both keys are set", () => {
    process.env["LOVABLE_API_KEY"] = "l-key";
    process.env["GEMINI_API_KEY"] = "g-key";
    expect(aiProviders()).toEqual(["lovable", "gemini"]);
  });

  it("has no provider when neither key is set", () => {
    expect(aiProviders()).toEqual([]);
    expect(aiProviders((name) => (name === "SOMETHING_ELSE" ? "x" : undefined))).toEqual([]);
  });

  it("reads a key from the Netlify runtime environment as well", () => {
    (globalThis as { Netlify?: unknown }).Netlify = {
      env: { get: (name: string) => (name === "GEMINI_API_KEY" ? "netlify-key" : undefined) },
    };
    expect(envValue("GEMINI_API_KEY")).toBe("netlify-key");
    expect(aiProviders()).toEqual(["gemini"]);
  });
});

describe("Gemini requests", () => {
  it("posts to the OpenAI-compatible endpoint with the sentence and returns the JSON", async () => {
    process.env["GEMINI_API_KEY"] = "g-key";
    const calls: Array<{ url: string; init: RequestInit }> = [];
    vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
      calls.push({ url, init });
      return {
        ok: true,
        status: 200,
        json: async () => ({
          choices: [{ message: { content: '{"city":"Berlin","maxRent":800}' } }],
        }),
      };
    });

    const outcome = await runJsonResult(
      "search",
      "Turn the sentence into filters.",
      "2월 벨린 800유로",
      { type: "object", properties: { city: { type: "string" } } },
    );

    expect(outcome).toEqual({ ok: true, value: { city: "Berlin", maxRent: 800 } });
    expect(calls).toHaveLength(1);
    expect(calls[0]!.url).toBe(GEMINI_CHAT_URL);
    const headers = calls[0]!.init.headers as Record<string, string>;
    expect(headers["authorization"]).toBe("Bearer g-key");
    const body = JSON.parse(String(calls[0]!.init.body)) as {
      model: string;
      response_format: { type: string };
      messages: Array<{ role: string; content: string }>;
    };
    expect(body.model).toBe(GEMINI_MODEL);
    expect(body.response_format).toEqual({ type: "json_object" });
    expect(body.messages[0]!.role).toBe("system");
    expect(body.messages[0]!.content).toContain("JSON Schema");
    expect(body.messages[1]).toEqual({ role: "user", content: "2월 벨린 800유로" });
  });

  it("reports a rate limit or a bad answer instead of throwing", async () => {
    process.env["GEMINI_API_KEY"] = "g-key";
    vi.stubGlobal("fetch", async () => ({ ok: false, status: 429, json: async () => ({}) }));
    await expect(runJsonResult("search", "i", "x", { type: "object" })).resolves.toEqual({
      ok: false,
      code: "rate_limited",
    });

    vi.stubGlobal("fetch", async () => ({
      ok: true,
      status: 200,
      json: async () => ({ choices: [{ message: { content: "not json" } }] }),
    }));
    await expect(runJsonResult("search", "i", "x", { type: "object" })).resolves.toEqual({
      ok: false,
      code: "invalid_response",
    });
  });

  it("moves to the next model name when Google has retired the one we ask for", async () => {
    process.env["GEMINI_API_KEY"] = "g-key";
    const models: string[] = [];
    vi.stubGlobal("fetch", async (_url: string, init: RequestInit) => {
      const body = JSON.parse(String(init.body)) as { model: string };
      models.push(body.model);
      if (models.length === 1) {
        // A retired name answers 404, as `gemini-2.5-flash` did for every call.
        return { ok: false, status: 404, json: async () => ({}) };
      }
      return {
        ok: true,
        status: 200,
        json: async () => ({ choices: [{ message: { content: '{"city":"Berlin"}' } }] }),
      };
    });
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(console, "warn").mockImplementation(() => {});

    await expect(runJsonResult("search", "i", "x", { type: "object" })).resolves.toEqual({
      ok: true,
      value: { city: "Berlin" },
    });
    expect(models).toEqual([GEMINI_MODEL, GEMINI_MODELS[1]]);
  });

  it("says configuration_error when no key is set at all", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    await expect(runJsonResult("search", "i", "x", { type: "object" })).resolves.toEqual({
      ok: false,
      code: "configuration_error",
    });
  });

  it("maps HTTP statuses to the gateway's error codes", () => {
    expect(codeForStatus(400)).toBe("request_rejected");
    expect(codeForStatus(401)).toBe("authentication_error");
    expect(codeForStatus(403)).toBe("authentication_error");
    expect(codeForStatus(429)).toBe("rate_limited");
    expect(codeForStatus(503)).toBe("operation_failed");
    expect(codeForStatus(418)).toBe("unknown");
  });
});
