import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

import {
  asLang,
  confirmVerificationCode as confirmCode,
  readVerificationState,
  requestVerificationCode as requestCode,
} from "./verification.server";

/** The member's badge and chat-mail choice for the account page. */
export const fetchVerificationState = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => readVerificationState(context.supabase, context.userId));

/** Sends a six-digit code to the address the member entered. */
export const requestVerificationCode = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) =>
    z
      .object({
        email: z.string().min(3).max(160),
        preference: z.enum(["auto", "student", "work"]).default("auto"),
      })
      .parse(data),
  )
  .handler(async ({ data, context }) => {
    const { data: profile } = await context.supabase
      .from("profiles")
      .select("language")
      .eq("id", context.userId)
      .maybeSingle();
    return requestCode({
      supabase: context.supabase,
      userId: context.userId,
      email: data.email,
      preference: data.preference,
      lang: asLang(profile?.language),
    });
  });

/** Checks the code the member entered and writes the badge when it matches. */
export const confirmVerificationCode = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ code: z.string().min(6).max(12) }).parse(data))
  .handler(async ({ data, context }) =>
    confirmCode({ supabase: context.supabase, userId: context.userId, code: data.code }),
  );
