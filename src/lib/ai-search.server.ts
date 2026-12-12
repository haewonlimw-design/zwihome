/**
 * Server side of the sentence search: who may call it, how often, and whose
 * quota it draws from.
 *
 * Guests get three searches an hour keyed by a hash of their IP, members ten an
 * hour keyed by their account. The counting lives in the database
 * (`zwi_ai_search_take` in migration 0008) so it holds across the Netlify
 * instances; when the migration is not applied yet a small in-process counter
 * keeps the limit for this instance instead of dropping it.
 */
import { createClient } from "@supabase/supabase-js";

import type { Database } from "@/integrations/supabase/types";

import { guestKey } from "./ai-search";

export const GUEST_SEARCH_LIMIT = 3;
export const MEMBER_SEARCH_LIMIT = 10;

function isNewSupabaseApiKey(value: string): boolean {
  return value.startsWith("sb_publishable_") || value.startsWith("sb_secret_");
}

function publicClient() {
  const url = process.env["SUPABASE_URL"];
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) return null;
  return createClient<Database>(url, key, {
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => {
        const headers = new Headers(init?.headers);
        if (isNewSupabaseApiKey(key) && headers.get("Authorization") === `Bearer ${key}`) {
          headers.delete("Authorization");
        }
        headers.set("apikey", key);
        return fetch(input, { ...init, headers });
      },
    },
  });
}

type QuotaClient = {
  rpc: (
    name: string,
    args: Record<string, unknown>,
  ) => Promise<{ data: unknown; error: { message: string } | null }>;
};

const memory = new Map<string, number[]>();

/** Counts calls in this process for one hour; used only when the DB has no counter. */
function memoryTake(key: string, limit: number): boolean {
  const now = Date.now();
  const windowStart = now - 60 * 60 * 1000;
  const recent = (memory.get(key) ?? []).filter((stamp) => stamp > windowStart);
  if (recent.length >= limit) {
    memory.set(key, recent);
    return false;
  }
  recent.push(now);
  memory.set(key, recent);
  return true;
}

/** The signed-in caller's id, or null for a guest (an invalid token counts as a guest). */
export async function callerId(token: string | null): Promise<string | null> {
  if (!token) return null;
  const supabase = publicClient();
  if (!supabase) return null;
  const { data, error } = await supabase.auth.getClaims(token);
  if (error || !data?.claims?.sub) return null;
  return String(data.claims.sub);
}

/**
 * Takes one unit of an allowance under `key`. The counting lives in the
 * database so it holds across the Netlify instances; the same
 * `zwi_ai_search_take` counter is reused under a different key prefix by other
 * open AI features (see `listing-translate.server.ts`). A signed-in caller is
 * counted on their own account whatever key is sent.
 */
export async function takeQuota(key: string, limit: number): Promise<boolean> {
  const supabase = publicClient();
  if (supabase) {
    // Called as a method on the client: taking `rpc` off it loses its `this`
    // and the request never leaves the server.
    const { data, error } = await (supabase as unknown as QuotaClient).rpc("zwi_ai_search_take", {
      p_key: key,
      p_limit: limit,
      p_window: "1 hour",
    });
    if (!error) return data !== false;
    console.warn("[ai-search] quota table unavailable:", error.message);
  }
  return memoryTake(key, limit);
}

/** Takes one sentence search from the caller's allowance. */
export async function takeSearchQuota(identity: {
  userId: string | null;
  ip: string;
}): Promise<boolean> {
  const limit = identity.userId ? MEMBER_SEARCH_LIMIT : GUEST_SEARCH_LIMIT;
  const key = identity.userId ? `u:${identity.userId}` : `g:${guestKey(identity.ip)}`;
  return takeQuota(key, limit);
}
