"use client";

import { useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import type { Route } from "next";
import { Icon } from "@/components/ui/Icon";
import { PracticeCategoryPicker } from "@/components/onboarding/PracticeCategoryPicker";
import type { PracticeCategoryId } from "@/lib/data/practice-categories";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { confirmationRedirect, resetRedirect } from "@/lib/auth/email-flows";
import { publicAppUrl } from "@/lib/app-url";
import { signUpAction } from "./actions";
import type { HumanChallenge } from "@/lib/auth/human-check";

type Mode = "signin" | "signup" | "forgot";

export function LoginForm({
  configured,
  next,
  initialError,
  initialChallenge,
}: {
  configured: boolean;
  next: string;
  initialError?: string;
  /** Null when the signing secret isn't configured — signup then shows an
      honest "not set up" note; sign-in is unaffected. */
  initialChallenge: HumanChallenge | null;
}) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("signin");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  // Signup only: which practice the user is most familiar with. Optional —
  // null ("Not sure yet") sends nothing; the dashboard checklist offers the
  // picker again on first sign-in.
  const [practiceCategory, setPracticeCategory] = useState<PracticeCategoryId | null>(null);
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | undefined>(initialError);
  const [info, setInfo] = useState<string | undefined>();
  const [agreed, setAgreed] = useState(false); // signup: Terms + Privacy consent

  // Email-confirmation state: set when signup returns pendingConfirmation
  // (the account exists but the link hasn't been clicked yet).
  const [pendingEmail, setPendingEmail] = useState<string | undefined>();
  // Sign-in with an unconfirmed email offers a resend instead of a dead end.
  const [showResendConfirm, setShowResendConfirm] = useState(false);
  const [resending, setResending] = useState(false);
  // Forgot-password: the "sent" state shows the same message whether or not
  // the account exists, so the form never leaks which emails are registered.
  const [forgotSent, setForgotSent] = useState(false);

  // Human gate (signup only). Signin stays a direct browser call; signup goes
  // through the `signUpAction` server action, which is what sends the
  // confirmation email (via Resend SMTP) after the human check passes.
  const [challenge, setChallenge] = useState<HumanChallenge | null>(initialChallenge);
  const [humanAnswer, setHumanAnswer] = useState("");
  const [contactPreference, setContactPreference] = useState(""); // honeypot — must stay empty
  const [refreshing, setRefreshing] = useState(false);
  const challengeShownAt = useRef<number>(0); // min-time clock; set when the question appears

  const dest = (next && next.startsWith("/") ? next : "/dashboard") as Route;

  /** Pull a fresh, unexpired question and reset the min-time clock + answer. */
  async function refreshChallenge() {
    setRefreshing(true);
    try {
      const res = await fetch("/api/human-challenge", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as Partial<HumanChallenge>;
        if (data?.token && data?.question) setChallenge({ token: data.token, question: data.question });
      }
    } catch {
      // Keep the current (server-rendered) challenge on any network hiccup.
    } finally {
      challengeShownAt.current = Date.now();
      setHumanAnswer("");
      setRefreshing(false);
    }
  }

  function switchMode(target?: Mode) {
    const nextMode: Mode = target ?? (mode === "signin" ? "signup" : "signin");
    setMode(nextMode);
    setError(undefined);
    setInfo(undefined);
    setShowResendConfirm(false);
    setForgotSent(false);
    setPendingEmail(undefined);
    if (nextMode === "signup") {
      // Start the clock now and swap in a guaranteed-fresh question (the SSR one
      // may be stale if the form sat open a while).
      challengeShownAt.current = Date.now();
      void refreshChallenge();
    }
  }

  async function handleSignIn(): Promise<boolean> {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setError("Authentication isn't configured in this environment.");
      return false;
    }
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      setError(error.message);
      // Unconfirmed email is recoverable: offer a fresh confirmation link
      // instead of leaving the user at a dead end.
      setShowResendConfirm(/email not confirmed/i.test(error.message));
      return false;
    }
    router.push(dest);
    router.refresh();
    return true;
  }

  async function handleSignUp(): Promise<boolean | "pending"> {
    if (!challenge) {
      setError("Verification isn't set up yet — please try again later.");
      return false;
    }
    const elapsedMs = challengeShownAt.current ? Date.now() - challengeShownAt.current : undefined;
    const res = await signUpAction({
      email,
      password,
      fullName: fullName.trim() || undefined,
      practiceCategory: practiceCategory ?? undefined,
      next,
      challengeToken: challenge.token,
      challengeAnswer: humanAnswer,
      contactPreference,
      elapsedMs,
    });
    if (res.ok) {
      if ("pendingConfirmation" in res) {
        // Account created; the confirmation email is on its way. Stay here
        // and say so instead of navigating to a dashboard that would bounce
        // the user straight back to sign-in. "pending" tells the submit
        // handler to stop the spinner (the state update below hasn't
        // re-rendered yet, so reading pendingEmail here would be stale).
        setPendingEmail(res.email);
        return "pending";
      }
      router.push(res.next as Route);
      router.refresh();
      return true;
    }
    setError(res.error);
    // Every failure returns a fresh challenge — swap it in so the question the
    // user sees always matches the token we'll verify next.
    if (res.challenge) {
      setChallenge(res.challenge);
      challengeShownAt.current = Date.now();
      setHumanAnswer("");
    }
    return false;
  }

  /** Send (or re-send) the signup confirmation link for the typed email. */
  async function resendConfirmation(): Promise<void> {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setError("Authentication isn't configured in this environment.");
      return;
    }
    setResending(true);
    try {
      const { error } = await supabase.auth.resend({
        type: "signup",
        email,
        options: { emailRedirectTo: confirmationRedirect(publicAppUrl()) },
      });
      if (error) setError(error.message);
      else setInfo("Confirmation link sent — check your inbox (and spam).");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Try again.");
    } finally {
      setResending(false);
    }
  }

  /** Forgot-password: request a reset link. The reply never says whether
      the account exists — the same "check your email" message either way. */
  async function handleForgot(): Promise<boolean> {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setError("Authentication isn't configured in this environment.");
      return false;
    }
    try {
      await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: resetRedirect(publicAppUrl()),
      });
    } catch {
      // Swallowed deliberately: the message below is identical either way.
    }
    setForgotSent(true);
    setInfo(`If an account exists for ${email}, a reset link is on its way.`);
    return true;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(undefined);
    setInfo(undefined);
    if (!configured) {
      setError("Authentication isn't configured in this environment.");
      return;
    }
    setLoading(true);
    try {
      const ok =
        mode === "signin"
          ? await handleSignIn()
          : mode === "signup"
            ? await handleSignUp()
            : await handleForgot();
      // On a navigating success we're leaving — keep the spinner running
      // through the route change (the destination's loading.tsx takes over)
      // so the button never flickers back to idle and looks like nothing
      // happened. Only reset on failure, or on a success that stays on this
      // form (forgot-password's message, or the pending-confirmation panel).
      if (ok === "pending" || !ok || mode === "forgot") setLoading(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Try again.");
      setLoading(false);
    }
  }

  return (
    <div className="fade-in">
      <div className="mb-6">
        <h2 className="text-xl font-semibold tracking-tight">
          {mode === "signin"
            ? "Sign in to OmniCiv"
            : mode === "signup"
              ? "Create your account"
              : "Reset your password"}
        </h2>
        <p className="mt-1 text-sm text-muted">
          {mode === "signin"
            ? "Welcome back. Your verified work is waiting."
            : mode === "signup"
              ? "We'll send a confirmation link to your email — click it to start."
              : "Enter the email you signed up with — if an account exists, we'll send a reset link."}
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

      {showResendConfirm && mode === "signin" ? (
        <button
          type="button"
          onClick={() => void resendConfirmation()}
          disabled={resending}
          className="btn btn-soft mb-4 h-9 w-full disabled:opacity-60"
        >
          {resending ? "Sending…" : "Resend confirmation email"}
        </button>
      ) : null}

      {pendingEmail ? (
        <div className="rounded-md border border-accent/40 bg-accent/10 p-4 text-sm">
          <p className="font-medium">Check your email</p>
          <p className="mt-1 text-muted">
            We sent a confirmation link to <span className="font-medium text-text">{pendingEmail}</span>.
            Click it to start — the link arrives from noreply@send.codeflowx.dev; check spam if it
            doesn&apos;t show up in a few minutes.
          </p>
          <button
            type="button"
            onClick={() => void resendConfirmation()}
            disabled={resending}
            className="btn btn-soft mt-3 h-9 w-full disabled:opacity-60"
          >
            {resending ? "Sending…" : "Resend confirmation email"}
          </button>
          <button
            type="button"
            onClick={() => switchMode("signin")}
            className="mt-2 w-full text-center text-sm font-medium text-primary hover:underline"
          >
            Back to sign in
          </button>
        </div>
      ) : (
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

          {/* Practice category — signup only, optional. Picking one puts the
              methods that cite those standards first in the catalog; "Not sure
              yet" leaves it unset and the dashboard checklist offers it again. */}
          {mode === "signup" ? (
            <fieldset>
              <legend className="mb-1 text-xs font-medium text-muted">
                Which practice are you most familiar with? <span className="font-normal text-faint">(optional)</span>
              </legend>
              <PracticeCategoryPicker
                name="signup-category"
                value={practiceCategory}
                onChange={setPracticeCategory}
                allowClear
                disabled={!configured}
              />
            </fieldset>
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

          {mode !== "forgot" ? (
            <Field
              label="Password"
              aside={
                <span className="text-xs text-faint">
                  min. {mode === "signup" ? 8 : 6} characters
                </span>
              }
            >
              <div className="relative">
                <input
                  type={showPw ? "text" : "password"}
                  required
                  minLength={mode === "signup" ? 8 : 6}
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
          ) : null}

          {mode === "signin" ? (
            <div className="-mt-1 text-right">
              <button
                type="button"
                onClick={() => switchMode("forgot")}
                className="text-xs font-medium text-primary hover:underline"
              >
                Forgot your password?
              </button>
            </div>
          ) : null}

          {/* Human check — signup only. A signed arithmetic question (verified
              server-side); pairs with the honeypot + min-time in the action. */}
          {mode === "signup" ? (
            <Field
              label="Quick human check"
              aside={
                <button
                  type="button"
                  onClick={() => void refreshChallenge()}
                  disabled={refreshing || !configured}
                  className="text-xs font-medium text-primary hover:underline disabled:opacity-50"
                  tabIndex={-1}
                >
                  {refreshing ? "Loading…" : "New question"}
                </button>
              }
            >
              {challenge ? (
                <div className="flex items-center gap-3">
                  <span
                    aria-hidden="true"
                    className="inline-flex h-11 shrink-0 items-center justify-center rounded-md border border-border bg-surface-2 px-3 text-sm font-semibold tabular-nums"
                  >
                    {challenge.question}&nbsp;=&nbsp;?
                  </span>
                  <input
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    autoComplete="off"
                    required
                    value={humanAnswer}
                    onChange={(e) => setHumanAnswer(e.target.value)}
                    placeholder="Answer"
                    aria-label={`What is ${challenge.question}?`}
                    className="input flex-1"
                    disabled={!configured}
                  />
                </div>
              ) : (
                <p className="text-sm text-muted">
                  Verification isn&apos;t set up yet, so sign-up is paused for now. Sign-in still works.
                </p>
              )}
            </Field>
          ) : null}

          {/* Honeypot: positioned off-screen (not display:none, which bots skip).
              A real user never sees or fills this; a form-filler bot will. */}
          {mode === "signup" ? (
            <div aria-hidden="true" className="pointer-events-none absolute -left-[9999px] h-0 w-0 overflow-hidden">
              <label>
                Contact preference (leave this empty)
                <input
                  type="text"
                  name="contactPreference"
                  tabIndex={-1}
                  autoComplete="off"
                  value={contactPreference}
                  onChange={(e) => setContactPreference(e.target.value)}
                />
              </label>
            </div>
          ) : null}

          {/* Terms + Privacy consent — signup only, gates the submit. Links open in
              a new tab so the half-filled form isn't lost. */}
          {mode === "signup" ? (
            <label className="flex items-start gap-2.5 text-xs text-muted">
              <input
                type="checkbox"
                checked={agreed}
                onChange={(e) => setAgreed(e.target.checked)}
                className="mt-0.5 h-4 w-4 shrink-0 accent-primary"
                disabled={!configured}
              />
              <span>
                I agree to the{" "}
                <a href="/terms" target="_blank" rel="noreferrer" className="font-medium text-primary hover:underline">
                  Terms of Service
                </a>{" "}
                and{" "}
                <a href="/privacy" target="_blank" rel="noreferrer" className="font-medium text-primary hover:underline">
                  Privacy Policy
                </a>
                .
              </span>
            </label>
          ) : null}

          <button
            type="submit"
            disabled={loading || !configured || (mode === "signup" && !agreed)}
            className="btn btn-primary h-11 w-full disabled:opacity-60"
          >
            {loading ? (
              <>
                <Spinner />{" "}
                {mode === "signin"
                  ? "Signing in…"
                  : mode === "signup"
                    ? "Creating account…"
                    : "Sending reset link…"}
              </>
            ) : (
              <>
                {mode === "signin" ? "Sign in" : mode === "signup" ? "Create account" : "Send reset link"}
                <Icon name="arrow-right" size={16} />
              </>
            )}
          </button>
        </form>
      )}

      {pendingEmail ? null : (
        <p className="mt-6 text-center text-sm text-muted">
          {mode === "forgot" ? (
            <>
              Remembered it?{" "}
              <button
                type="button"
                onClick={() => switchMode("signin")}
                className="font-medium text-primary hover:underline"
              >
                Back to sign in
              </button>
            </>
          ) : (
            <>
              {mode === "signin" ? "New to OmniCiv?" : "Already have an account?"}{" "}
              <button
                type="button"
                onClick={() => switchMode()}
                className="font-medium text-primary hover:underline"
              >
                {mode === "signin" ? "Create an account" : "Sign in"}
              </button>
            </>
          )}
        </p>
      )}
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
