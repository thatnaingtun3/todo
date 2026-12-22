"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";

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

  useEffect(() => {
    let active = true;
    fetch("/api/auth/me", { cache: "no-store" })
      .then((res) => {
        if (active && res.ok) {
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
      const res = await fetch(
        mode === "login" ? "/api/auth/login" : "/api/auth/register",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(
            mode === "login" ? { email, password } : { name, email, password }
          ),
        }
      );
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.error ?? "Something went wrong");
      router.replace("/");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setBusy(false);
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

        <p className="mt-4 text-center font-mono text-[11px] text-muted">
          Your reminders stay private to your account.
        </p>
      </div>
    </main>
  );
}
