import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import {
  DEFAULT_LANG,
  isLang,
  langFromTag,
  translate,
  type Lang,
  type TKey,
  type TVars,
} from "@/lib/i18n";

const STORAGE_KEY = "zwi.lang";

/** The language a shared ?lang=ja link asks for, if it is one Zwi speaks. */
function urlLang(): Lang | null {
  if (typeof window === "undefined") return null;
  try {
    const value = new URLSearchParams(window.location.search).get("lang");
    return isLang(value) ? value : null;
  } catch {
    return null;
  }
}

/**
 * A ?lang= link wins over everything, then the saved choice, then the
 * browser's language, then English.
 */
function detectLang(): Lang {
  if (typeof window === "undefined") return DEFAULT_LANG;
  const fromUrl = urlLang();
  if (fromUrl) return fromUrl;
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (isLang(saved)) return saved;
  } catch {
    // Private mode can block storage; fall through to the browser language.
  }
  const tag = typeof navigator === "undefined" ? "" : navigator.language;
  return tag ? langFromTag(tag) : DEFAULT_LANG;
}

type LangContextValue = {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: (key: TKey, vars?: TVars) => string;
};

const LangContext = createContext<LangContextValue>({
  lang: DEFAULT_LANG,
  setLang: () => {},
  t: (key, vars) => translate(DEFAULT_LANG, key, vars),
});

export function LangProvider({ children }: { children: ReactNode }) {
  // Start at the default so the server and the first client render agree, then
  // apply the visitor's saved or browser language after hydration.
  const [lang, setLangState] = useState<Lang>(DEFAULT_LANG);

  useEffect(() => {
    const detected = detectLang();
    setLangState((current) => (current === detected ? current : detected));
    // A ?lang= link is remembered, so the pages opened from it stay in that
    // language too.
    const fromUrl = urlLang();
    if (fromUrl) {
      try {
        window.localStorage.setItem(STORAGE_KEY, fromUrl);
      } catch {
        // Storing the choice is a convenience, not a requirement.
      }
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Storing the choice is a convenience, not a requirement.
    }
    // Keep a ?lang= link in step with the choice, so a reload does not undo it.
    try {
      const url = new URL(window.location.href);
      if (url.searchParams.has("lang")) {
        url.searchParams.set("lang", next);
        window.history.replaceState(window.history.state, "", url.toString());
      }
    } catch {
      // The address bar is cosmetic here; the choice is already applied.
    }
  }, []);

  const value = useMemo<LangContextValue>(
    () => ({ lang, setLang, t: (key, vars) => translate(lang, key, vars) }),
    [lang, setLang],
  );

  return <LangContext.Provider value={value}>{children}</LangContext.Provider>;
}

export function useLang(): LangContextValue {
  return useContext(LangContext);
}
