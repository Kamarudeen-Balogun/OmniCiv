"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import type { Route } from "next";
import { Icon } from "@/components/ui/Icon";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

type LinkState = "checking" | "ready" | "expired" | "done";

/**
 * The second half of the forgot-password flow: the user arrived here from a
 * reset link (via /auth/callback, which exchanged the code for a recovery
 * session), and sets a new password. updateUser() works on that recovery
 * session; once it succeeds the session is a normal signed-in one.
 */
export function ResetPasswordForm() {
  const router = useRouter();
  const [link, setLink] = useState<LinkState>("checking");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | undefined>();

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const supabase = getSupabaseBrowserClient();
      if (!supabase) {
        if (!cancelled) setLink("expired");
        return;
      }
      const { data } = await supabase.auth.getSession();
      if (!cancelled) setLink(data.session ? "ready" : "expired");
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(undefined);
    if (password.length < 8) {
      setError("Use at least 8 characters for your password.");
      return;
    }
    if (password !== confirm) {
      setError("The two passwords don't match.");
      return;
    }
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setError("Authentication isn't configured in this environment.");
      return;
    }
    setLoading(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) {
        setError(error.message);
        setLoading(false);
        return;
      }
      setLink("done");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Try again.");
      setLoading(false);
    }
  }

  if (link === "checking") {
    return (
      <div className="fade-in">
        <h2 className="text-xl font-semibold tracking-tight">Checking your reset link…</h2>
        <p className="mt-1 text-sm text-muted">One moment.</p>
      </div>
    );
  }

  if (link === "expired") {
    return (
      <div className="fade-in">
        <h2 className="text-xl font-semibold tracking-tight">That reset link has expired</h2>
        <p className="mt-1 text-sm text-muted">
          Reset links work once and expire after a while. Request a new one from the sign-in page.
        </p>
        <button
          type="button"
          onClick={() => router.push("/login" as Route)}
          className="btn btn-primary mt-6 h-11 w-full"
        >
          Back to sign in <Icon name="arrow-right" size={16} />
        </button>
      </div>
    );
  }

  if (link === "done") {
    return (
      <div className="fade-in">
        <h2 className="text-xl font-semibold tracking-tight">Password updated</h2>
        <p className="mt-1 text-sm text-muted">
          You&apos;re signed in with your new password.
        </p>
        <button
          type="button"
          onClick={() => {
            router.push("/dashboard" as Route);
            router.refresh();
          }}
          className="btn btn-primary mt-6 h-11 w-full"
        >
          Go to your dashboard <Icon name="arrow-right" size={16} />
        </button>
      </div>
    );
  }

  return (
    <div className="fade-in">
      <div className="mb-6">
        <h2 className="text-xl font-semibold tracking-tight">Choose a new password</h2>
        <p className="mt-1 text-sm text-muted">At least 8 characters. You&apos;ll stay signed in.</p>
      </div>

      {error ? (
        <div className="mb-4 rounded-md border border-danger/40 bg-danger/10 p-3 text-xs text-danger">
          {error}
        </div>
      ) : null}

      <form onSubmit={handleSubmit} className="space-y-3">
        <label className="block">
          <span className="mb-1 flex items-center justify-between">
            <span className="text-xs font-medium text-muted">New password</span>
            <span className="text-xs text-faint">min. 8 characters</span>
          </span>
          <div className="relative">
            <input
              type={showPw ? "text" : "password"}
              required
              minLength={8}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="input pr-16"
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
        </label>

        <label className="block">
          <span className="mb-1 flex items-center justify-between">
            <span className="text-xs font-medium text-muted">Confirm new password</span>
          </span>
          <input
            type={showPw ? "text" : "password"}
            required
            minLength={8}
            autoComplete="new-password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            placeholder="••••••••"
            className="input"
          />
        </label>

        <button
          type="submit"
          disabled={loading}
          className="btn btn-primary h-11 w-full disabled:opacity-60"
        >
          {loading ? "Updating password…" : "Update password"}
          {!loading ? <Icon name="arrow-right" size={16} /> : null}
        </button>
      </form>
    </div>
  );
}
