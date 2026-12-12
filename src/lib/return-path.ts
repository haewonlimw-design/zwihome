/**
 * Where a visitor comes back to after signing in.
 *
 * A room is worth keeping: someone who taps the heart or "message the host" and
 * lands on /auth should return to that room — with the filters or the language
 * they had — and not to the front page. The path travels as `?redirect=` and is
 * checked twice: once when /auth reads its search, and once when a page builds
 * it. Only a path inside Zwihome is allowed, so a link cannot bounce a member to
 * another site after they sign in.
 */

/** The longest path Zwihome itself ever builds; anything longer is not ours. */
const MAX_LENGTH = 300;

/**
 * A path Zwihome may send someone back to, or `undefined`.
 *
 * `//evil.example` and `/\evil.example` are another site even though they begin
 * with a slash, so both are refused; so is a backslash or a control character
 * anywhere, since no page Zwihome serves has one.
 */
export function safeRedirect(raw: string | null | undefined): string | undefined {
  if (typeof raw !== "string") return undefined;
  const value = raw.trim();
  if (!value.startsWith("/")) return undefined;
  if (value.startsWith("//") || value.startsWith("/\\")) return undefined;
  if (value.length > MAX_LENGTH) return undefined;
  // A control character or a backslash is not part of any path Zwihome serves.
  for (let index = 0; index < value.length; index += 1) {
    const code = value.charCodeAt(index);
    if (code < 0x20 || code === 0x7f || code === 0x5c) return undefined;
  }
  return value;
}

/** This page, search and all: `/listings/abc?lang=ko`. */
export function currentPath(
  location: { pathname?: string; search?: string } | undefined = typeof window === "undefined"
    ? undefined
    : window.location,
): string {
  const pathname = location?.pathname ?? "";
  if (!pathname.startsWith("/")) return "/";
  return `${pathname}${location?.search ?? ""}`;
}

/** The page /auth lands on: the internal path it was given, else the home page. */
export function authTarget(redirect: string | null | undefined): string {
  const path = safeRedirect(redirect);
  // Signing in from the sign-in page itself would only come back here.
  if (!path || path === "/auth" || path.startsWith("/auth?") || path.startsWith("/auth/")) {
    return "/";
  }
  return path;
}
