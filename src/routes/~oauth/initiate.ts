import { createFileRoute } from "@tanstack/react-router";

/**
 * `/~oauth/initiate` exists on Lovable's own hosting only. Off Lovable
 * (Netlify, custom hosts) the app still calls it with a root-relative URL, so
 * this route forwards the request to Lovable's OAuth broker.
 *
 * It must be a 302 to `oauth.lovable.app`, never a rewrite/proxy: the broker
 * sets its CSRF cookies as `__Host-` cookies on `oauth.lovable.app`, and the
 * callback only validates when the browser itself is the one talking to that
 * host.
 *
 * Every incoming query parameter (`provider`, `redirect_uri`, `state`,
 * `response_mode`, ...) is passed through untouched; the project identifiers
 * are added when the caller did not send them.
 */
const OAUTH_BROKER_URL = "https://oauth.lovable.app/initiate";
const PROJECT_ID = "lovp_279c2zd4yk8cbbsarkpnem5sdj";
const PROJECT_ENV = "dev";

export function brokerRedirectUrl(requestUrl: string): string {
  const incoming = new URL(requestUrl);
  const target = new URL(OAUTH_BROKER_URL);
  for (const [key, value] of incoming.searchParams) {
    target.searchParams.append(key, value);
  }
  if (!target.searchParams.has("project_id")) {
    target.searchParams.set("project_id", PROJECT_ID);
  }
  if (!target.searchParams.has("project_env")) {
    target.searchParams.set("project_env", PROJECT_ENV);
  }
  return target.toString();
}

export const Route = createFileRoute("/~oauth/initiate")({
  server: {
    handlers: {
      GET: ({ request }) =>
        new Response(null, {
          status: 302,
          headers: {
            location: brokerRedirectUrl(request.url),
            "cache-control": "no-store",
          },
        }),
    },
  },
});
