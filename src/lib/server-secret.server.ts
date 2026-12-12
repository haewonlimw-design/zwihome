/**
 * The one server-only secret the database functions compare against.
 *
 * It lives only in the hosting environment, keys the verification code HMAC and
 * is what `zwi_verification_*` (migration 0006) and the mail-reading
 * `zwi_alert_*` / `zwi_chat_*` functions (migration 0016) demand before they do
 * anything. A clear member cannot invent it, so calling those functions straight
 * from a browser gets 'forbidden' or 'unauthorized'.
 *
 * `ZWI_VERIFICATION_SECRET` is the intended name; the other server-only keys are
 * fallbacks so an environment holding one of them still works.
 *
 * Kept in its own module so the database helpers can reach it without importing
 * the verification flow (which would be a cycle).
 */
/**
 * The secret the database gate compares against: only the names meant for it.
 * `verificationSecret()` below falls back to the mail and service keys for the
 * older code-HMAC paths, but `server_credentials` holds the hash of the
 * verification secret itself, so a fallback value would be refused.
 */
export function serverGateSecret(): string | undefined {
  for (const name of ["ZWI_VERIFICATION_SECRET", "VERIFICATION_HMAC_SECRET"]) {
    const value = process.env[name];
    if (value && value.trim() !== "") return value.trim();
  }
  return undefined;
}

export function verificationSecret(): string | undefined {
  for (const name of [
    "ZWI_VERIFICATION_SECRET",
    "VERIFICATION_HMAC_SECRET",
    "SUPABASE_SERVICE_ROLE_KEY",
    "RESEND_API_KEY",
  ]) {
    const value = process.env[name];
    if (value && value.trim() !== "") return value.trim();
  }
  return undefined;
}
