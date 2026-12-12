import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

import { sendChatMessageEmail } from "./chat-email.server";

/**
 * Called right after a message is inserted, without blocking the chat screen.
 * Only the sender can trigger it for their own message, and the report carries
 * no address — just whether a mail went out.
 */
export const notifyChatMessage = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ messageId: z.string().uuid() }).parse(data))
  .handler(async ({ data, context }) =>
    sendChatMessageEmail({ messageId: data.messageId, senderId: context.userId }),
  );
