import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { SiteHeader } from "@/components/site-header";
import { InfoSafetyLink } from "@/components/info-page";
import { SiteFooter } from "@/components/site-footer";
import { LangProvider } from "@/hooks/use-lang";

/**
 * The two ways into the reading pages: `Zwihome 소개` / `About` in the header of
 * every page, and the safety rules at the bottom of `/about`. Both carry the
 * language the reader is in (`?lang=`), so a shared link opens in the same
 * words.
 */

vi.mock("@/hooks/use-auth", () => ({ useAuth: () => ({ user: null, ready: true }) }));

vi.mock("@tanstack/react-router", () => ({
  Link: ({
    children,
    to,
    search,
    ...rest
  }: { children: React.ReactNode; to: string; search?: { lang?: string } } & Record<
    string,
    unknown
  >) => (
    <a href={search?.lang ? `${to}?lang=${search.lang}` : to} {...rest}>
      {children}
    </a>
  ),
}));

function renderIn(lang: string, node: React.ReactNode) {
  // The visiting language comes from `?lang=`, which the provider reads on mount.
  window.history.replaceState({}, "", `/?lang=${lang}`);
  window.localStorage.setItem("zwi.lang", lang);
  return render(<LangProvider>{node}</LangProvider>);
}

describe("the way into the reading pages", () => {
  it("puts 'Zwihome 소개' in the header, pointing at /about in the same language", async () => {
    renderIn("ko", <SiteHeader />);

    const link = await screen.findByRole("link", { name: /쯔비홈 소개/i });
    expect(link.getAttribute("href")).toBe("/about?lang=ko");
  });

  it("speaks the header label in each language", async () => {
    for (const [lang, label] of [
      ["en", /about/i],
      ["de", /über zwi/i],
      ["ja", /Zwihome について/i],
      ["hi", /परिचय/],
    ] as const) {
      const view = renderIn(lang, <SiteHeader />);
      expect(await screen.findByRole("link", { name: label }), lang).toBeTruthy();
      view.unmount();
    }
  });

  it("offers the safety rules at the end of the page, in the reader's language", async () => {
    renderIn("ko", <InfoSafetyLink />);

    const link = await screen.findByRole("link", { name: /안전 수칙/i });
    expect(link.getAttribute("href")).toBe("/safety?lang=ko");
    expect(screen.getByText(/직접 집을 보기 전에 절대 돈을 보내지 마세요/)).toBeTruthy();
  });

  it("still links /about from the footer", async () => {
    renderIn("en", <SiteFooter />);

    const link = await screen.findByRole("link", { name: /about zwi/i });
    expect(link.getAttribute("href")).toBe("/about");
  });
});
