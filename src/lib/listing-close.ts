import type { ListingStatus } from "./listings";

/**
 * What the banner above a conversation says about the room being discussed.
 *
 * `ask`    — this reader is the host, the room is still live, so ask whether it
 *            was taken (the one tap that closes it).
 * `closed` — the room is no longer live (marked rented, expired or hidden), so
 *            everyone in the conversation is told it is closed.
 * `null`   — nothing to say: a renter reading a live room.
 */
export type CloseBanner = "ask" | "closed" | null;

export function closeBanner({
  isHost,
  status,
}: {
  isHost: boolean;
  status: ListingStatus | null | undefined;
}): CloseBanner {
  if (!status) return null;
  if (status === "active") return isHost ? "ask" : null;
  return "closed";
}

/** Only these two are a host's own choice; expired and hidden come from elsewhere. */
export type OwnerStatus = "active" | "rented";
