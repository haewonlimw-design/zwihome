import { supabase } from "@/integrations/supabase/client";

import type { OwnerStatus } from "./listing-close";

/**
 * The one write that marks a room taken (`rented`, which also takes it off the
 * board) or live again (`active`). `/account` and the "거래가 성사되었나요?" banner
 * in the messenger both go through it, so the two never drift apart; the row is
 * the host's own, which the `Owners and admins update listings` policy allows.
 */
export async function setListingStatus(id: string, status: OwnerStatus) {
  const { error } = await supabase.from("listings").update({ status }).eq("id", id);
  return { error };
}
