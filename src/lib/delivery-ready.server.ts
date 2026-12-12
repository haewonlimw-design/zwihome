/**
 * Whether mail can actually leave the building.
 *
 * A mail needs two outside pieces: `RESEND_API_KEY` (the provider) and the rows
 * the app's own key cannot read — the recipient's login address and settings.
 * Those rows come from `SUPABASE_SERVICE_ROLE_KEY` when the hosting provides it,
 * or from the secret-gated database functions of migration 0016 otherwise (see
 * `secured-db.server.ts`). The account page and the verification card show these
 * answers so a member is never promised a mail that cannot go out.
 */
import { mailKey } from "./mail.server";
import { securedDbReady, serviceRoleKey } from "./secured-db.server";

/** The provider key alone: enough for a code mail, which reads no other row. */
export function mailProviderReady(): boolean {
  return Boolean(mailKey());
}

/** Some way to read another member's address: the service key or the secret RPCs. */
export function serverDatabaseReady(): boolean {
  return Boolean(serviceRoleKey() || securedDbReady());
}

/** Both pieces, which is what saved-search alerts and chat mail need. */
export function emailDeliveryReady(): boolean {
  return mailProviderReady() && serverDatabaseReady();
}
