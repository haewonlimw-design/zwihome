import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { BottomNav } from "../components/bottom-nav";
import { SafetyBanner } from "../components/safety-banner";
import { SiteFooter } from "../components/site-footer";
import { SiteHeader } from "../components/site-header";
import { Toaster } from "../components/ui/sonner";
import { AuthProvider } from "../hooks/use-auth";
import { LangProvider, useLang } from "../hooks/use-lang";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { siteUrl } from "../lib/site";

function NotFoundComponent() {
  const { t } = useLang();

  return (
    <div className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center px-4 text-center text-white">
      <p className="font-display text-6xl font-bold">404</p>
      <h1 className="mt-4 text-xl font-semibold">{t("detail.notFound")}</h1>
      <p className="mt-2 text-sm text-white/65">{t("detail.notFoundBody")}</p>
      <Link
        to="/"
        className="mt-6 inline-flex items-center justify-center rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-shell transition-colors hover:bg-gold-hover"
      >
        {t("detail.back")}
      </Link>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  const { t } = useLang();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-shell px-4">
      <div className="w-full max-w-md rounded-3xl bg-card p-8 text-center text-card-foreground shadow-float">
        <h1 className="text-xl font-semibold tracking-tight text-ink">{t("common.error")}</h1>
        <p className="mt-2 text-sm text-ink-soft">{t("results.error")}</p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-hover"
          >
            {t("common.retry")}
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-full border border-line px-5 py-2.5 text-sm font-medium text-ink transition-colors hover:bg-secondary"
          >
            {t("detail.back")}
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
      { title: "쯔비홈 · 서울 단기 전대, 내 언어로 — Zwihome" },
      {
        name: "description",
        content:
          "Seoul sublets in Hongdae, Sinchon, Anam, Gangnam, Seongsu and more — for exchange students and anyone staying a few months, in fifteen languages. Utilities-included totals, zero tenant fee.",
      },
      { name: "author", content: "Zwihome" },
            { property: "og:title", content: "Zwihome — Seoul Sublets. In Your Language." },
      {
        property: "og:description",
        content:
          "Seoul sublets in Hongdae, Sinchon, Anam, Gangnam, Seongsu and more — for exchange students and anyone staying a few months, in fifteen languages. Utilities-included totals, zero tenant fee.",
      },
      { property: "og:type", content: "website" },
      { property: "og:site_name", content: "Zwihome" },
      { property: "og:url", content: `${siteUrl("/")}` },
      // The card every messenger shows when a Zwihome link is pasted. Absolute, as
      // the crawlers require; public/og-zwi-v2.png is served as-is. The new file
      // name busts the cached og-zwi.png that messengers kept showing.
      { property: "og:image", content: siteUrl("/og-zwi-v2.png") },
      { property: "og:image:type", content: "image/png" },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      {
        property: "og:image:alt",
        content: "Zwihome — Seoul Sublets. In Your Language. Free to list · No tenant fee.",
      },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:image", content: siteUrl("/og-zwi-v2.png") },
      {
        name: "twitter:image:alt",
        content: "Zwihome — Seoul Sublets. In Your Language. Free to list · No tenant fee.",
      },
      { name: "theme-color", content: "#14382C" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,400..700&family=IBM+Plex+Sans:wght@400;500;600&family=Noto+Sans+KR:wght@400;500;700&family=Noto+Sans+SC:wght@400;500;700&display=swap",
      },
      { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  return (
    <QueryClientProvider client={queryClient}>
      <LangProvider>
        <AuthProvider>
          <div className="flex min-h-screen flex-col overflow-x-clip bg-shell">
            <SafetyBanner />
            <SiteHeader />
            {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
            <main className="flex-1">
              <Outlet />
            </main>
            <SiteFooter />
            <BottomNav />
          </div>
          <Toaster position="top-center" richColors closeButton />
        </AuthProvider>
      </LangProvider>
    </QueryClientProvider>
  );
}
