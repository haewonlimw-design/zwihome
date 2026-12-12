import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { LangProvider, useLang } from "@/hooks/use-lang";
import { DEFAULT_LANG } from "@/lib/i18n";

/** Shows one word the four boards translate differently. */
function Probe() {
  const { t } = useLang();
  return <span>{t("header.signIn")}</span>;
}

/** Shows the word and a button that picks another language. */
function Switcher() {
  const { t, setLang } = useLang();
  return (
    <div>
      <span>{t("header.signIn")}</span>
      <button type="button" onClick={() => setLang("zh")}>
        zh
      </button>
    </div>
  );
}

function open(search: string) {
  window.history.replaceState({}, "", search ? `/${search}` : "/");
}

function browserSays(tag: string) {
  Object.defineProperty(window.navigator, "language", { configurable: true, value: tag });
}

const SIGN_IN = { en: "Sign in", ko: "로그인", de: "Anmelden", zh: "登录" } as const;

function show() {
  return render(
    <LangProvider>
      <Probe />
    </LangProvider>,
  );
}

describe("the UI language", () => {
  beforeEach(() => {
    window.localStorage.clear();
    open("");
    browserSays("en-US");
  });

  it("starts in English for a visitor with no saved choice", () => {
    expect(DEFAULT_LANG).toBe("en");
    show();
    expect(screen.getByText(SIGN_IN.en)).toBeInTheDocument();
  });

  it("uses the saved choice before the browser language", async () => {
    window.localStorage.setItem("zwi.lang", "de");
    browserSays("ko-KR");
    show();
    expect(await screen.findByText(SIGN_IN.de)).toBeInTheDocument();
  });

  it("lets a ?lang= link win over the saved choice and the browser language", async () => {
    window.localStorage.setItem("zwi.lang", "de");
    browserSays("de-DE");
    open("?lang=ko");
    show();
    expect(await screen.findByText(SIGN_IN.ko)).toBeInTheDocument();
    // The link is remembered, so the pages opened from it stay Korean.
    expect(window.localStorage.getItem("zwi.lang")).toBe("ko");
  });

  it("lets ?lang=en force English for a Korean browser", async () => {
    window.localStorage.setItem("zwi.lang", "ko");
    browserSays("ko-KR");
    open("?lang=en");
    show();
    expect(await screen.findByText(SIGN_IN.en)).toBeInTheDocument();
  });

  it("reads the language among other search params", async () => {
    browserSays("de-DE");
    open("?city=Berlin&lang=zh");
    show();
    expect(await screen.findByText(SIGN_IN.zh)).toBeInTheDocument();
  });

  it("ignores a language it does not speak", async () => {
    window.localStorage.setItem("zwi.lang", "ko");
    open("?lang=nl");
    show();
    expect(await screen.findByText(SIGN_IN.ko)).toBeInTheDocument();
  });

  it("keeps a ?lang= link in step when the visitor switches", async () => {
    open("?lang=ko");
    render(
      <LangProvider>
        <Switcher />
      </LangProvider>,
    );
    expect(await screen.findByText(SIGN_IN.ko)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "zh" }));
    expect(await screen.findByText(SIGN_IN.zh)).toBeInTheDocument();
    expect(window.location.search).toBe("?lang=zh");
    expect(window.localStorage.getItem("zwi.lang")).toBe("zh");
  });
});
