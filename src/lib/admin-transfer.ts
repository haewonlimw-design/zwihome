/**
 * Handing a proxy-posted room to the person it belongs to.
 *
 * The operator posts a room for someone who is not on Zwihome yet; those rooms sit
 * under the Zwihome Partner account with an outside contact, so the real host can
 * neither manage the room nor answer in Zwihome chat. Once that host signs in, the
 * operator moves the room to them from /admin:
 *
 *   admin_transfer_listing_ownership(p_listing_id, p_new_owner_id,
 *     p_clear_external_contact default true)
 *
 * The database does the work (migration 0015); this module only shapes the call
 * and reads its answer, so the dialog and its test agree on both.
 */

/** One member the operator can pick as the new owner. */
export type AdminPerson = {
  id: string;
  display_name: string;
  email: string;
  signed_up_at?: string;
  listings_count?: number;
};

export type TransferInput = {
  listingId: string;
  newOwnerId: string;
  /** Clear the outside contact so the room's Zwihome chat opens (default). */
  clearExternalContact: boolean;
};

export type TransferArgs = {
  p_listing_id: string;
  p_new_owner_id: string;
  p_clear_external_contact: boolean;
};

/** The RPC arguments for one transfer. */
export function transferArgs(input: TransferInput): TransferArgs {
  return {
    p_listing_id: input.listingId,
    p_new_owner_id: input.newOwnerId,
    p_clear_external_contact: input.clearExternalContact,
  };
}

export type TransferResult = {
  ok: boolean;
  previousOwnerId: string | null;
  newOwnerId: string | null;
  externalContactCleared: boolean;
  conversationsMoved: number;
};

const EMPTY: TransferResult = {
  ok: false,
  previousOwnerId: null,
  newOwnerId: null,
  externalContactCleared: false,
  conversationsMoved: 0,
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function text(value: unknown): string | null {
  return typeof value === "string" && value.length > 0 ? value : null;
}

/**
 * The answer of the transfer call, read tolerantly: the function returns one
 * jsonb object, but a client may hand it back as a JSON string or inside a
 * one-item list.
 */
export function readTransferResult(data: unknown): TransferResult {
  let value: unknown = data;
  if (typeof value === "string") {
    try {
      value = JSON.parse(value);
    } catch {
      return EMPTY;
    }
  }
  if (Array.isArray(value)) value = value[0];
  if (!isRecord(value)) return EMPTY;
  const moved = value["conversations_moved"];
  return {
    ok: value["ok"] === true,
    previousOwnerId: text(value["previous_owner_id"]),
    newOwnerId: text(value["new_owner_id"]),
    externalContactCleared: value["external_contact_cleared"] === true,
    conversationsMoved: typeof moved === "number" && Number.isFinite(moved) ? moved : 0,
  };
}

/** The name to show for a member: their display name, else the mail's first part. */
export function personName(person: Pick<AdminPerson, "display_name" | "email">): string {
  const name = person.display_name?.trim();
  if (name && name.toLowerCase() !== "member") return name;
  const mail = person.email?.trim();
  return mail ? (mail.split("@")[0] ?? "Member") : "Member";
}

/** Whether this member can take the room: someone else, and a real profile. */
export function canTakeRoom(
  personId: string | null | undefined,
  currentOwnerId: string | null | undefined,
): boolean {
  return typeof personId === "string" && personId.length > 0 && personId !== currentOwnerId;
}
