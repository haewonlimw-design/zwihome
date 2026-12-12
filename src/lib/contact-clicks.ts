import { supabase } from "@/integrations/supabase/client";

/**
 * A room's outside contact was taken: the visitor opened the Facebook page, the
 * Instagram profile or the mail window, or copied the address itself. Each
 * press counts — unlike an open it needs a deliberate tap of the panel's
 * button, so a reload or a second mount cannot inflate it.
 *
 * The answer is the room's new total, or null when the number could not be
 * written (no migration 0013, offline, a room without an outside contact). A
 * failed count is never an error for the visitor.
 */
export async function recordContactClick(listingId: string): Promise<number | null> {
  if (!listingId) return null;
  try {
    const { data, error } = await supabase.rpc("zwi_listing_contact_click", {
      p_listing_id: listingId,
    });
    if (error) return null;
    return typeof data === "number" && data >= 0 ? data : null;
  } catch {
    return null;
  }
}
