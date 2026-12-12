import { GatewayError, streamResponse } from "@lovable.dev/ai-gateway";
import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/integrations/supabase/types";

/**
 * Which AI backend a JSON request goes to: Lovable's gateway (the project's
 * own billing) or Google Gemini, called through its OpenAI-compatible endpoint.
 */
export type AiProvider = "lovable" | "gemini";

export const GEMINI_CHAT_URL =
  "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions";

/**
 * Gemini's own model names, tried in this order. Google retires names without
 * notice (`gemini-2.5-flash` answered 404 for every call once it was closed to
 * new users, which quietly took every AI feature with it), so a name that is
 * gone falls through to the next one instead of costing the room its
 * translation.
 */
/** The Gemini model tried first. */
export const GEMINI_MODEL = "gemini-3.5-flash-lite";

export const GEMINI_MODELS = [GEMINI_MODEL, "gemini-3.5-flash"];

/**
 * A secret from the environment. Netlify injects its variables into
 * `process.env` for functions, but `Netlify.env` is the runtime's own API, so
 * both are read and a value set in either place is found.
 */
export function envValue(name: string): string | undefined {
  const fromProcess = process.env[name];
  if (fromProcess) return fromProcess;
  const netlify = (
    globalThis as { Netlify?: { env?: { get?: (key: string) => string | undefined } } }
  ).Netlify;
  try {
    return netlify?.env?.get?.(name) ?? undefined;
  } catch {
    return undefined;
  }
}

/**
 * The providers that have a key, in the order they are tried: Lovable's gateway
 * first (the project's own billing), Gemini as the second chance. An empty list
 * means no AI at all — the sentence search then answers from its local reader.
 */
export function aiProviders(env: (name: string) => string | undefined = envValue): AiProvider[] {
  const providers: AiProvider[] = [];
  if (env("LOVABLE_API_KEY")) providers.push("lovable");
  if (env("GEMINI_API_KEY")) providers.push("gemini");
  return providers;
}

/**
 * The outcome of one structured-output request. `code` carries the gateway's
 * error code ("configuration_error", "rate_limited", "network_error", …) so a
 * caller can tell a missing key apart from a bad request.
 */
export type JsonOutcome = { ok: true; value: unknown } | { ok: false; code: string };

/** A gateway error code for a plain HTTP status from another provider. */
export function codeForStatus(status: number): string {
  if (status === 400 || status === 404) return "request_rejected";
  if (status === 401 || status === 403) return "authentication_error";
  if (status === 402) return "payment_required";
  if (status === 429) return "rate_limited";
  if (status >= 500) return "operation_failed";
  return "unknown";
}

/** One request to Lovable's gateway, streamed and collected into JSON. */
async function runLovable(
  name: string,
  instructions: string,
  input: string,
  schema: Record<string, unknown>,
  apiKey: string,
): Promise<JsonOutcome> {
  try {
    const stream = await streamResponse(
      {
        model: "openai/gpt-6.1-sol",
        instructions,
        input,
        text: { format: { type: "json_schema", name, schema, strict: true } },
      },
      { apiKey },
    );
    let out = "";
    for await (const event of stream) {
      if (event.type === "response.output_text.delta") out += event.delta;
    }
    return { ok: true, value: JSON.parse(out) };
  } catch (error) {
    if (error instanceof GatewayError) {
      console.error("[ai] gateway error", error.code, error.httpStatus);
      return { ok: false, code: error.code };
    }
    console.error("[ai] failed", error);
    return { ok: false, code: "unknown" };
  }
}

/** The model's answer as JSON, tolerating a ```json fence around it. */
export function parseJsonText(out: string): unknown {
  const trimmed = out
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/```\s*$/, "");
  return JSON.parse(trimmed);
}

/**
 * One request to Gemini's OpenAI-compatible chat endpoint. The JSON shape is
 * spelled out in the system message because only `json_object` is available
 * there (no strict schema); the caller still validates the answer with zod.
 */
export async function runGemini(
  name: string,
  instructions: string,
  input: string,
  schema: Record<string, unknown>,
  apiKey: string,
): Promise<JsonOutcome> {
  const shape = JSON.stringify(schema);
  let last: JsonOutcome = { ok: false, code: "unknown" };
  for (const model of GEMINI_MODELS) {
    last = await geminiOnce(name, model, instructions, input, shape, apiKey);
    // A name Google has retired answers 404; the next name is tried instead.
    if (last.ok || last.code !== "request_rejected") return last;
    console.warn("[ai] gemini model unavailable, trying the next one:", model);
  }
  return last;
}

/** One model's answer: the shared call, so the retry loop stays readable. */
async function geminiOnce(
  name: string,
  model: string,
  instructions: string,
  input: string,
  shape: string,
  apiKey: string,
): Promise<JsonOutcome> {
  try {
    const response = await fetch(GEMINI_CHAT_URL, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        model,
        temperature: 0,
        response_format: { type: "json_object" },
        messages: [
          {
            role: "system",
            content: `${instructions}\n\nAnswer with one JSON object and nothing else, following this JSON Schema exactly:\n${shape}`,
          },
          { role: "user", content: input },
        ],
      }),
      signal: AbortSignal.timeout(20_000),
    });
    if (!response.ok) {
      console.error("[ai] gemini error", response.status, name, model);
      return { ok: false, code: codeForStatus(response.status) };
    }
    const body = (await response.json()) as { choices?: Array<{ message?: { content?: string } }> };
    const out = body.choices?.[0]?.message?.content ?? "";
    if (out.trim() === "") return { ok: false, code: "invalid_response" };
    return { ok: true, value: parseJsonText(out) };
  } catch (error) {
    console.error("[ai] gemini failed", error);
    return { ok: false, code: error instanceof SyntaxError ? "invalid_response" : "network_error" };
  }
}

/** Runs one structured-output request on each configured provider until one answers. */
export async function runJsonResult(
  name: string,
  instructions: string,
  input: string,
  schema: Record<string, unknown>,
): Promise<JsonOutcome> {
  const providers = aiProviders();
  if (providers.length === 0) {
    console.error("[ai] no provider is configured: set LOVABLE_API_KEY or GEMINI_API_KEY");
    return { ok: false, code: "configuration_error" };
  }
  let last: JsonOutcome = { ok: false, code: "configuration_error" };
  for (const provider of providers) {
    const key = envValue(provider === "gemini" ? "GEMINI_API_KEY" : "LOVABLE_API_KEY");
    if (!key) continue;
    last =
      provider === "gemini"
        ? await runGemini(name, instructions, input, schema, key)
        : await runLovable(name, instructions, input, schema, key);
    if (last.ok) return last;
    console.warn("[ai] provider failed, trying the next one:", provider, last.code);
  }
  return last;
}

/** Runs one structured-output request and returns the parsed JSON, or null when the AI call fails. */
export async function runJson(
  name: string,
  instructions: string,
  input: string,
  schema: Record<string, unknown>,
): Promise<unknown> {
  const result = await runJsonResult(name, instructions, input, schema);
  return result.ok ? result.value : null;
}

/** Ten AI calls an hour per member; see migration 0006 for the counter. */
export const AI_HOURLY_LIMIT = 10;

/**
 * Takes one unit of the caller's hourly AI allowance. Returns true when the
 * call may go ahead — also when the quota function is not in the database yet,
 * so a missing migration never takes the AI features away.
 */
export async function takeAiQuota(
  supabase: SupabaseClient<Database>,
  limit = AI_HOURLY_LIMIT,
): Promise<boolean> {
  const { data, error } = await supabase.rpc("zwi_ai_take", {
    p_limit: limit,
    p_window: "1 hour",
  });
  if (error) {
    console.warn("[ai] quota unavailable:", error.message);
    return true;
  }
  return data !== false;
}
