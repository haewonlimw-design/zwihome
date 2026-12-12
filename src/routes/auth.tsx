import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { useLang } from "@/hooks/use-lang";
import { supabase } from "@/integrations/supabase/client";
import { authTarget, safeRedirect } from "@/lib/return-path";

type Mode = "signin" | "signup" | "reset" | "newpass";

export const Route = createFileRoute("/auth")({
  validateSearch: (search: Record<string, unknown>) => {
    // Only a path inside Zwi comes back as the destination; a link that would
    // bounce a member to another site is dropped here.
    const redirect = safeRedirect(
      typeof search["redirect"] === "string" ? search["redirect"] : undefined,
    );
    const wanted = search["mode"];
    const mode: Mode | undefined =
      wanted === "signin" || wanted === "signup" || wanted === "reset" || wanted === "newpass"
        ? wanted
        : undefined;
    return {
      ...(redirect ? { redirect } : {}),
      ...(mode ? { mode } : {}),
    };
  },
  head: () => ({
    meta: [
      { title: "Sign in — 쯔비홈" },
      {
        name: "description",
        content: "Sign in to 쯔비홈 to post a room and message posters.",
      },
      { property: "og:title", content: "Sign in — 쯔비홈" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const { t } = useLang();
  const { user, ready } = useAuth();
  const { redirect, mode: wantedMode } = Route.useSearch();
  const navigate = useNavigate();
  const target = authTarget(redirect);
  const returning = target !== "/";

  // Someone who was sent here to message a poster or post a room is most likely
  // new, so that arrival opens the sign-up tab; an explicit ?mode= wins.
  // A member who opened the reset link arrives with `type=recovery` in the hash
  // and a live session; that arrival asks for the new password instead of
  // bouncing them to the board, so the mode is set from the URL itself.
  const recoveryArrival =
    typeof window !== "undefined" &&
    new URLSearchParams(window.location.hash.replace(/^#/, "")).get("type") === "recovery";

  const [mode, setMode] = useState<Mode>(() =>
    recoveryArrival ? "newpass" : (wantedMode ?? (returning ? "signup" : "signin")),
  );
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  // Free consent, never pre-ticked (GDPR Art. 7): the box starts empty and
  // only the press of the person creating the account turns the emails on.
  const [emailAlerts, setEmailAlerts] = useState(false);

  // A member who opened the reset link comes back signed in with the
  // PASSWORD_RECOVERY event and no password of their own yet; that arrival asks
  // for the new one instead of sending them to the board.
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") {
        setMode("newpass");
        setNotice(null);
        setError(null);
      }
    });
    return () => data.subscription.unsubscribe();
  }, []);

  // Covers both password sign-in and the redirect back from Google. The way
  // back is a whole path with its search (`/listings/abc?lang=ko`), so it goes
  // through `href`: `to` would read the query as part of the path.
  useEffect(() => {
    if (ready && user && mode !== "newpass") void navigate({ href: target, replace: true });
  }, [ready, user, navigate, target, mode]);

  const submit = async () => {
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      if (mode === "newpass") {
        const { error: updateError } = await supabase.auth.updateUser({ password });
        if (updateError) throw updateError;
        setNotice(t("auth.newPassSaved"));
        return;
      }

      if (mode === "reset") {
        const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: `${window.location.origin}/auth`,
        });
        if (resetError) throw resetError;
        setNotice(t("auth.resetSent", { email: email.trim() }));
        return;
      }

      if (mode === "signup") {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              display_name: displayName.trim() || email.split("@")[0],
              language: "en",
              email_alerts: emailAlerts,
              // When the consent was given, kept with it so it can be shown and withdrawn.
              ...(emailAlerts ? { email_alerts_at: new Date().toISOString() } : {}),
            },
            emailRedirectTo: `${window.location.origin}${target}`,
          },
        });
        if (signUpError) throw signUpError;
        if (!data.session) {
          setNotice(t("auth.signUpSent", { email: email.trim() }));
        }
        return;
      }

      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (signInError) throw signInError;
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : String(caught);
      setError(t("auth.error", { message }));
    } finally {
      setBusy(false);
    }
  };

  // Google and Kakao both go straight through Supabase's own OAuth broker. A
  // provider that has no app keys yet (Kakao until the Kakao Developers app is
  // pasted into the Supabase dashboard) answers with an error instead of a
  // redirect, and the button says which sign-in did not start.
  const oauth = async (provider: "google" | "kakao") => {
    setError(null);
    setBusy(true);
    try {
      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider,
        options: { redirectTo: `${window.location.origin}${target}` },
      });
      if (oauthError) {
        setError(t(provider === "google" ? "auth.googleFailed" : "auth.kakaoFailed"));
      }
    } catch {
      setError(t(provider === "google" ? "auth.googleFailed" : "auth.kakaoFailed"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-sm px-4 py-10 text-white sm:py-16">
      <div className="mb-6 space-y-1 text-center">
        <h1 className="font-display text-2xl font-bold tracking-tight">{t("auth.title")}</h1>
        <p className="text-sm text-white/65">{t("auth.subtitle")}</p>
        {returning && <p className="text-[12.5px] text-white/55">{t("auth.returnNote")}</p>}
      </div>

      <div className="rounded-2xl bg-card p-5 text-card-foreground shadow-card">
        {(mode === "signin" || mode === "signup") && (
          <div className="mb-4 flex rounded-lg bg-secondary p-0.5 text-sm">
            {(["signin", "signup"] as const).map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => {
                  setMode(option);
                  setError(null);
                  setNotice(null);
                }}
                aria-pressed={mode === option}
                className={`flex-1 rounded-md px-3 py-2.5 font-medium transition-colors ${
                  mode === option
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {option === "signin" ? t("auth.signIn") : t("auth.signUp")}
              </button>
            ))}
          </div>
        )}

        {mode === "reset" ? (
          <div className="mb-3 space-y-1">
            <h2 className="font-display text-base font-semibold">{t("auth.resetTitle")}</h2>
            <p className="text-sm text-muted-foreground">{t("auth.resetHint")}</p>
          </div>
        ) : null}
        {mode === "newpass" ? (
          <div className="mb-3 space-y-1">
            <h2 className="font-display text-base font-semibold">{t("auth.resetTitle")}</h2>
            <p className="text-sm text-muted-foreground">{t("auth.passwordHint")}</p>
          </div>
        ) : null}

        <form
          className="space-y-3"
          onSubmit={(event) => {
            event.preventDefault();
            void submit();
          }}
        >
          {mode === "signup" && (
            <label className="block space-y-1">
              <span className="text-sm font-medium text-muted-foreground">
                {t("auth.displayName")}
              </span>
              <input
                className="field"
                autoComplete="nickname"
                maxLength={40}
                value={displayName}
                onChange={(event) => setDisplayName(event.target.value)}
              />
            </label>
          )}

          <label className="block space-y-1">
            <span className="text-sm font-medium text-muted-foreground">{t("auth.email")}</span>
            <input
              type="email"
              required
              className="field"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </label>

          {mode !== "reset" && (
            <label className="block space-y-1">
              <span className="text-sm font-medium text-muted-foreground">
                {t("auth.password")}
              </span>
              <input
                type="password"
                required
                minLength={8}
                className="field"
                autoComplete={mode === "signup" ? "new-password" : "current-password"}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
              {mode === "signup" && (
                <span className="text-sm text-muted-foreground">{t("auth.passwordHint")}</span>
              )}
            </label>
          )}

          {mode === "signup" && (
            <label className="flex cursor-pointer items-start gap-2.5 rounded-lg bg-secondary/60 p-3">
              <input
                type="checkbox"
                className="mt-0.5 size-4 shrink-0 accent-gold"
                checked={emailAlerts}
                onChange={(event) => setEmailAlerts(event.target.checked)}
              />
              <span className="space-y-1">
                <span className="block text-sm font-medium">{t("auth.emailAlerts")}</span>
                <span className="block text-xs leading-relaxed text-muted-foreground">
                  {t("auth.emailAlertsHint")}{" "}
                  <a
                    href="/privacy"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline underline-offset-2 hover:text-foreground"
                  >
                    {t("auth.emailAlertsPrivacy")}
                  </a>
                </span>
              </span>
            </label>
          )}

          {error && (
            <p className="rounded-md bg-danger-soft px-3 py-2 text-sm text-destructive">{error}</p>
          )}
          {notice && (
            <p className="rounded-md bg-success-soft px-3 py-2 text-sm text-success">{notice}</p>
          )}

          <Button type="submit" className="h-11 w-full" disabled={busy}>
            {busy && <Loader2 className="animate-spin" aria-hidden="true" />}
              {t(
                mode === "signin"
                  ? "auth.signIn"
                  : mode === "signup"
                    ? "auth.signUp"
                    : mode === "newpass"
                      ? "auth.saveNew"
                      : "auth.resetSubmit",
              )}
          </Button>
        </form>

        {(mode === "signin" || mode === "signup") && (
          <>
            <div className="my-4 flex items-center gap-3 text-xs uppercase tracking-wide text-muted-foreground">
              <span className="h-px flex-1 bg-border" />
              {t("auth.or")}
              <span className="h-px flex-1 bg-border" />
            </div>
            <div className="space-y-2">
              <Button
                variant="outline"
                className="h-11 w-full"
                onClick={() => void oauth("google")}
                disabled={busy}
              >
                <GoogleMark />
                {t("auth.google")}
              </Button>
              <Button
                variant="outline"
                className="h-11 w-full border-[#FEE500] bg-[#FEE500] text-[#191600] hover:bg-[#FEE500]/90 hover:text-[#191600]"
                onClick={() => void oauth("kakao")}
                disabled={busy}
              >
                <KakaoMark />
                {t("auth.kakao")}
              </Button>
            </div>
          </>
        )}

        <div className="mt-4 flex flex-col items-center gap-2 text-sm">
          {mode === "signin" && (
            <>
              <button
                type="button"
                className="text-muted-foreground underline underline-offset-2 hover:text-foreground"
                onClick={() => {
                  setMode("reset");
                  setError(null);
                  setNotice(null);
                }}
              >
                {t("auth.forgot")}
              </button>
              <button
                type="button"
                className="text-muted-foreground hover:text-foreground"
                onClick={() => setMode("signup")}
              >
                {t("auth.switchSignUp")}
              </button>
            </>
          )}
          {mode === "signup" && (
            <button
              type="button"
              className="text-muted-foreground hover:text-foreground"
              onClick={() => setMode("signin")}
            >
              {t("auth.switchSignIn")}
            </button>
          )}
          {mode === "reset" && (
            <button
              type="button"
              className="text-muted-foreground hover:text-foreground"
              onClick={() => setMode("signin")}
            >
              {t("auth.backToSignIn")}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function KakaoMark() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-4">
      <path
        fill="#191600"
        d="M12 3.5c-4.7 0-8.5 2.9-8.5 6.5 0 2.3 1.5 4.3 3.8 5.5l-.9 3.2c-.1.3.2.6.5.4l3.9-2.6c.4 0 .8.1 1.2.1 4.7 0 8.5-2.9 8.5-6.6S16.7 3.5 12 3.5Z"
      />
    </svg>
  );
}

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-4">
      <path
        fill="#4285F4"
        d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.4a5.5 5.5 0 0 1-2.4 3.6v3h3.9c2.3-2.1 3.6-5.2 3.6-8.8Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.2 0 5.9-1.1 7.9-2.9l-3.9-3a7.2 7.2 0 0 1-10.7-3.8H1.3v3.1A12 12 0 0 0 12 24Z"
      />
      <path fill="#FBBC05" d="M5.3 14.3a7.2 7.2 0 0 1 0-4.6V6.6H1.3a12 12 0 0 0 0 10.8l4-3.1Z" />
      <path
        fill="#EA4335"
        d="M12 4.8c1.8 0 3.4.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.3 6.6l4 3.1A7.2 7.2 0 0 1 12 4.8Z"
      />
    </svg>
  );
}
