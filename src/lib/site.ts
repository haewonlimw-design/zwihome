/**
 * The one address Zwihome answers on.
 *
 * Every absolute URL the site hands to the outside world — a canonical tag, an
 * `og:image`, a robots.txt sitemap line — is built from here, so moving to
 * another domain is one edit and no page keeps pointing at an old host.
 */
export const SITE_URL = "https://zwihome.zwihome-kr.workers.dev";

/**
 * Zwihome opens without a contribution button: the Seoul board is a beta and
 * has no running costs of its own yet. The constant stays so the about page and
 * tests that read it keep compiling; it is not linked anywhere.
 */
export const SUPPORT_URL = "";

/** A path on this site as an absolute URL, with one slash between them. */
export function siteUrl(path: string): string {
  const tail = path.startsWith("/") ? path : `/${path}`;
  return `${SITE_URL}${tail}`;
}
