"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { authClient } from "@/lib/auth-client";

const fieldClass =
  "min-h-[44px] w-full rounded-md border border-line bg-bg/70 px-3 text-[15px] text-text outline-none transition-colors placeholder:text-muted/70 focus:border-cyan focus:ring-1 focus:ring-cyan";

export default function AuthPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [oauthBusy, setOauthBusy] = useState(false);

  useEffect(() => {
    let active = true;
    authClient
      .getSession()
      .then(({ data }) => {
        if (active && data?.user) {
          router.replace("/");
          router.refresh();
        }
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [router]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setBusy(true);
    try {
      if (mode === "register") {
        await authClient.signUp.email({
          name: name.trim() || email.split("@")[0],
          email,
          password,
        });
      } else {
        try {
          await authClient.signIn.email({ email, password });
        } catch (neonError) {
          // Accounts created before Neon Auth sign in with the local password.
          const res = await fetch("/api/auth/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email, password }),
          });
          if (!res.ok) throw neonError;
        }
      }
      router.replace("/");
      router.refresh();
    } catch (err) {
      const message =
        err instanceof Error && err.message ? err.message : "Something went wrong";
      setError(message);
    } finally {
      setBusy(false);
    }
  }

  async function handleGoogle() {
    setError(null);
    setOauthBusy(true);
    try {
      await authClient.signIn.social({
        provider: "google",
        callbackURL: `${window.location.origin}/`,
      });
    } catch (err) {
      const message =
        err instanceof Error && err.message ? err.message : "Google sign-in failed";
      setError(message);
      setOauthBusy(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[420px] flex-col justify-center px-4 pt-[calc(1.5rem+env(safe-area-inset-top))] pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
      <div className="mb-6 text-center">
        <p className="hud-label">TODOS // SYSTEM</p>
        <h1 className="font-display mt-1 text-[26px] font-bold uppercase tracking-wide text-text">
          {mode === "login" ? "Sign In" : "Create Account"}
        </h1>
      </div>

      <div className="hud-cut hud-brackets hud-panel relative p-4 sm:p-5">
        <div className="mb-5 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => {
              setMode("login");
              setError(null);
            }}
            aria-pressed={mode === "login"}
            className={`min-h-[44px] rounded-md border font-mono text-[12px] uppercase tracking-wider transition-colors ${
              mode === "login"
                ? "hud-glow-magenta border-magenta bg-magenta/15 text-magenta"
                : "border-line bg-panel-2 text-muted"
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("register");
              setError(null);
            }}
            aria-pressed={mode === "register"}
            className={`min-h-[44px] rounded-md border font-mono text-[12px] uppercase tracking-wider transition-colors ${
              mode === "register"
                ? "hud-glow-magenta border-magenta bg-magenta/15 text-magenta"
                : "border-line bg-panel-2 text-muted"
            }`}
          >
            Sign Up
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <p className="rounded-md border border-danger/40 bg-danger/10 px-3 py-2 font-mono text-[12px] text-danger">
              ! {error}
            </p>
          )}

          {mode === "register" && (
            <div>
              <label htmlFor="auth-name" className="hud-label mb-2 block">
                Name
              </label>
              <input
                id="auth-name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                autoComplete="name"
                maxLength={80}
                placeholder="Your name"
                className={fieldClass}
              />
            </div>
          )}

          <div>
            <label htmlFor="auth-email" className="hud-label mb-2 block">
              Email
            </label>
            <input
              id="auth-email"
              type="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="email"
              placeholder="you@example.com"
              className={fieldClass}
            />
          </div>

          <div>
            <label htmlFor="auth-password" className="hud-label mb-2 block">
              Password
            </label>
            <input
              id="auth-password"
              type="password"
              required
              minLength={mode === "register" ? 8 : undefined}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete={
                mode === "login" ? "current-password" : "new-password"
              }
              placeholder={
                mode === "register" ? "At least 8 characters" : "Your password"
              }
              className={fieldClass}
            />
          </div>

          <button
            type="submit"
            disabled={busy}
            className="hud-glow-magenta flex min-h-[44px] w-full items-center justify-center rounded-md border border-magenta bg-gradient-to-r from-crimson-deep to-magenta px-3 font-mono text-[12px] font-semibold uppercase tracking-wider text-white transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            {busy
              ? "Working…"
              : mode === "login"
                ? "Sign In"
                : "Create Account"}
          </button>
        </form>

        <div className="my-4 flex items-center gap-3">
          <span className="h-px flex-1 bg-line" />
          <span className="font-mono text-[10px] uppercase tracking-widest text-muted">
            or
          </span>
          <span className="h-px flex-1 bg-line" />
        </div>

        <button
          type="button"
          onClick={handleGoogle}
          disabled={oauthBusy || busy}
          className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-md border border-cyan/60 bg-transparent px-3 font-mono text-[12px] uppercase tracking-wider text-cyan transition-colors hover:bg-cyan/10 disabled:opacity-50"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="h-4 w-4"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.4"
          >
            <path d="M21 12.2c0-.7-.1-1.4-.2-2H12v3.8h5c-.2 1.1-.9 2.1-1.9 2.7v2.3h3.1c1.8-1.7 2.8-4.1 2.8-6.8z" />
            <path d="M12 21c2.6 0 4.8-.9 6.4-2.3l-3.1-2.4c-.9.6-2 .9-3.3.9-2.5 0-4.7-1.7-5.4-4H3.4v2.5C5 18.9 8.2 21 12 21z" />
            <path d="M6.6 13.2a5.4 5.4 0 0 1 0-3.4V7.3H3.4a9 9 0 0 0 0 8.4l3.2-2.5z" />
            <path d="M12 5.4c1.4 0 2.7.5 3.7 1.5l2.8-2.8C16.8 2.5 14.6 1.6 12 1.6 8.2 1.6 5 3.7 3.4 6.7l3.2 2.5c.7-2.3 2.9-3.8 5.4-3.8z" />
          </svg>
          {oauthBusy ? "Opening Google…" : "Continue with Google"}
        </button>

        <p className="mt-4 text-center font-mono text-[11px] text-muted">
          Your reminders stay private to your account.
        </p>
      </div>
    </main>
  );
}
