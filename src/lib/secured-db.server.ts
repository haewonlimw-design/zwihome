/**
 * The server's way into the rows row-level security keeps closed.
 *
 * Saved-search alerts and chat notifications read other members' saved
 * searches, profiles and login addresses, so they cannot use the app's
 * publishable key alone. Until now that meant `SUPABASE_SERVICE_ROLE_KEY`, a
 * key Lovable Cloud never hands out. `drizzle/migrations/0016_...sql` adds four
 * SECURITY DEFINER functions instead, and this module is the only place that
 * calls them: the server's own secret (`ZWI_VERIFICATION_SECRET`, the same one
 * the verification functions demand) goes along with every call, and without it
 * the database raises `unauthorized`.
 *
 * The secret never reaches the browser: the functions are called from
 * `.server.ts` modules only, and the client used here is created per call with
 * the publishable key that is already public.
 */
import { createClient } from "@supabase/supabase-js";

import type { Database } from "@/integrations/supabase/types";

import { serverGateSecret } from "./server-secret.server";

export function serviceRoleKey(): string | undefined {
  const key = process.env["SUPABASE_SERVICE_ROLE_KEY"];
  return key && key.trim() !== "" ? key : undefined;
}

/** The server-only secret the database functions compare against. */
export function rpcSecret(): string | undefined {
  return serverGateSecret();
}

function publishableKey(): string | undefined {
  for (const name of ["SUPABASE_PUBLISHABLE_KEY", "VITE_SUPABASE_PUBLISHABLE_KEY"]) {
    const key = process.env[name];
    if (key && key.trim() !== "") return key.trim();
  }
  return undefined;
}

function supabaseUrl(): string | undefined {
  for (const name of ["SUPABASE_URL", "VITE_SUPABASE_URL"]) {
    const url = process.env[name];
    if (url && url.trim() !== "") return url.trim().replace(/\/+$/, "");
  }
  return undefined;
}

/**
 * True when the secret-gated functions can be called at all: a URL, the
 * publishable key and the server secret. The service-role key is not needed.
 */
export function securedDbReady(): boolean {
  return Boolean(supabaseUrl() && publishableKey() && rpcSecret());
}

let cached: { key: string; url: string; client: ReturnType<typeof buildClient> } | undefined;

function buildClient(url: string, key: string) {
  return createClient<Database>(url, key, {
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => {
        const headers = new Headers(init?.headers);
        // Opaque sb_publishable_ keys are not JWTs: send only apikey.
        if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`) {
          headers.delete("Authorization");
        }
        headers.set("apikey", key);
        return fetch(input, { ...init, headers });
      },
    },
  });
}

/** A publishable-key client for the SECURITY DEFINER functions. */
export function securedDbClient(): ReturnType<typeof buildClient> {
  const url = supabaseUrl();
  const key = publishableKey();
  if (!url || !key)
    throw new Error("The server database functions need SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY");
  if (!cached || cached.url !== url || cached.key !== key) {
    cached = { key, url, client: buildClient(url, key) };
  }
  return cached.client;
}

export type SecuredRpcResult = { ok: true; data: unknown } | { ok: false; error: string };

/**
 * Calls one of the four `zwi_alert_*` / `zwi_chat_*` functions with the secret.
 * A refusal by the database comes back as `{ ok: false }`; nothing throws into
 * publishing or chatting.
 */
export async function callSecuredRpc(
  fn:
    | "zwi_alert_context"
    | "zwi_alert_record"
    | "zwi_alert_recent_listings"
    | "zwi_chat_context"
    | "zwi_chat_log",
  args: Record<string, unknown>,
): Promise<SecuredRpcResult> {
  const secret = rpcSecret();
  if (!secret) return { ok: false, error: "the server secret is not set" };
  try {
    const { data, error } = await securedDbClient().rpc(
      fn as never,
      {
        p_secret: secret,
        ...args,
      } as never,
    );
    if (error) return { ok: false, error: error.message };
    return { ok: true, data };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "database call failed" };
  }
}
