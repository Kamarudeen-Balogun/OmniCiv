"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import type { Route } from "next";
import { Icon } from "@/components/ui/Icon";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

type Mode = "signin" | "signup";

export function LoginForm({
  configured,
  next,
  initialError,
}: {
  configured: boolean;
  next: string;
  initialError?: string;
}) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("signin");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | undefined>(initialError);
  const [info, setInfo] = useState<string | undefined>();

  const dest = (next && next.startsWith("/") ? next : "/dashboard") as Route;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(undefined);
    setInfo(undefined);

    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setError("Authentication isn't configured in this environment.");
      return;
    }

    setLoading(true);
    try {
      if (mode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) {
          setError(error.message);
          return;
        }
        router.push(dest);
        router.refresh();
      } else {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { full_name: fullName.trim() || undefined },
            emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(dest)}`,
          },
        });
        if (error) {
          setError(error.message);
          return;
        }
        if (data.session) {
          // Email confirmation is OFF — we're signed in immediately.
          router.push(dest);
          router.refresh();
        } else {
          // Confirmation is ON — tell them to check their inbox.
          setInfo(`We sent a confirmation link to ${email}. Confirm it, then sign in.`);
          setMode("signin");
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fade-in">
      <div className="mb-6">
        <h2 className="text-xl font-semibold tracking-tight">
          {mode === "signin" ? "Sign in to OmniCiv" : "Create your account"}
        </h2>
        <p className="mt-1 text-sm text-muted">
          {mode === "signin"
            ? "Welcome back. Your verified work is waiting."
            : "Start running standards-cited, cross-checkable analyses."}
        </p>
      </div>

      {/* Not-configured notice + demo escape hatch */}
      {!configured ? (
        <div className="mb-4 rounded-md border border-warning/40 bg-warning/10 p-3 text-xs text-text">
          <p className="font-medium">Auth isn&apos;t configured here.</p>
          <p className="mt-1 text-muted">
            Set <span className="mono">NEXT_PUBLIC_SUPABASE_URL</span> and{" "}
            <span className="mono">NEXT_PUBLIC_SUPABASE_ANON_KEY</span> to enable sign-in.
          </p>
          <button
            type="button"
            onClick={() => router.push("/dashboard" as Route)}
            className="btn btn-soft mt-2 h-9 w-full"
          >
            Continue in demo mode <Icon name="arrow-right" size={15} />
          </button>
        </div>
      ) : null}

      {info ? (
        <div className="mb-4 flex items-start gap-2 rounded-md border border-accent/40 bg-accent/10 p-3 text-xs text-text">
          <Icon name="check" size={16} className="mt-0.5 shrink-0 text-accent" />
          <span>{info}</span>
        </div>
      ) : null}

      {error ? (
        <div className="mb-4 rounded-md border border-danger/40 bg-danger/10 p-3 text-xs text-danger">
          {error}
        </div>
      ) : null}

      <form onSubmit={handleSubmit} className="space-y-3">
        {mode === "signup" ? (
          <Field label="Full name">
            <input
              type="text"
              autoComplete="name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Jordan Rivera"
              className="input"
            />
          </Field>
        ) : null}

        <Field label="Email">
          <input
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@firm.com"
            className="input"
            disabled={!configured}
          />
        </Field>

        <Field
          label="Password"
          aside={
            mode === "signin" ? (
              <span className="text-xs text-faint">min. 6 characters</span>
            ) : undefined
          }
        >
          <div className="relative">
            <input
              type={showPw ? "text" : "password"}
              required
              minLength={6}
              autoComplete={mode === "signin" ? "current-password" : "new-password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="input pr-16"
              disabled={!configured}
            />
            <button
              type="button"
              onClick={() => setShowPw((v) => !v)}
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded px-2 py-1 text-xs font-medium text-muted hover:text-text"
              tabIndex={-1}
            >
              {showPw ? "Hide" : "Show"}
            </button>
          </div>
        </Field>

        <button
          type="submit"
          disabled={loading || !configured}
          className="btn btn-primary h-11 w-full"
        >
          {loading ? (
            <>
              <Spinner /> {mode === "signin" ? "Signing in…" : "Creating account…"}
            </>
          ) : (
            <>
              {mode === "signin" ? "Sign in" : "Create account"}
              <Icon name="arrow-right" size={16} />
            </>
          )}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-muted">
        {mode === "signin" ? "New to OmniCiv?" : "Already have an account?"}{" "}
        <button
          type="button"
          onClick={() => {
            setMode((m) => (m === "signin" ? "signup" : "signin"));
            setError(undefined);
            setInfo(undefined);
          }}
          className="font-medium text-primary hover:underline"
        >
          {mode === "signin" ? "Create an account" : "Sign in"}
        </button>
      </p>
    </div>
  );
}

function Field({
  label,
  aside,
  children,
}: {
  label: string;
  aside?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1 flex items-center justify-between">
        <span className="text-xs font-medium text-muted">{label}</span>
        {aside}
      </span>
      {children}
    </label>
  );
}

function Spinner() {
  return (
    <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.25" strokeWidth="3" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}
