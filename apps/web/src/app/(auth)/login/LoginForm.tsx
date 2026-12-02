"use client";

import { useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import type { Route } from "next";
import { Icon } from "@/components/ui/Icon";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import {
  confirmationRedirect,
  isValidOtpCode,
  normaliseOtpCode,
  otpErrorMessage,
  resetRedirect,
} from "@/lib/auth/email-flows";
import { publicAppUrl } from "@/lib/app-url";
import { resolveLoginDestination } from "@/lib/auth/login-destination";
import { signUpAction } from "./actions";
import type { HumanChallenge } from "@/lib/auth/human-check";

type Mode = "signin" | "signup" | "forgot";

/** How long the sign-in request may run before the form stops waiting
 * silently and offers a retry + the dashboard escape (sign-in hang,
 * 2026-12-02). 30 s is generous for a cold Auth round trip and far short
 * of the 2+ minutes the owner waited on a frozen spinner. */
const SIGN_IN_TIMEOUT_MS = 30_000;
const SIGN_IN_TIMEOUT = "SIGN_IN_TIMEOUT";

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
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  /** The sign-in request itself stalled (2 Dec 2026: the owner waited 2+
      minutes on a spinning button although the server had already accepted
      the sign-in). When set, the form shows the "Continue to dashboard"
      escape — the session may already exist, and the dashboard bounce
      proves it either way. */
  const [authStalled, setAuthStalled] = useState(false);
  /** What the button is doing right now (re-run improvement, Emeka on 2G:
   *  a bare spinner for ~2 minutes reads as frozen — the button names the
   *  step instead). Set per phase in the handlers below; cleared with
   *  loading on failure, or left running while the page navigates. */
  const [progress, setProgress] = useState<string | null>(null);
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
  // Code entry (signup confirmation + password reset): the code from
  // the email, verified with verifyOtp — type "signup" / "recovery".
  const [confirmCode, setConfirmCode] = useState("");
  const [verifyingCode, setVerifyingCode] = useState(false);
  const [forgotCode, setForgotCode] = useState("");
  const [forgotPassword, setForgotPassword] = useState("");
  const [forgotConfirm, setForgotConfirm] = useState("");
  const [forgotVerifying, setForgotVerifying] = useState(false);

  // Human gate (signup only). Signin stays a direct browser call; signup goes
  // through the `signUpAction` server action, which is what sends the
  // confirmation email (via Resend SMTP) after the human check passes.
  const [challenge, setChallenge] = useState<HumanChallenge | null>(initialChallenge);
  const [humanAnswer, setHumanAnswer] = useState("");
  const [contactPreference, setContactPreference] = useState(""); // honeypot — must stay empty
  const [refreshing, setRefreshing] = useState(false);
  const challengeShownAt = useRef<number>(0); // min-time clock; set when the question appears

  // Post-login destination, resolved through the shared allowlist
  // (lib/auth/login-destination): an unknown or dead `next` target
  // (2026-12-02: ?next=/app landed on a 404) falls back to /dashboard
  // instead of honouring any path starting with "/".
  const dest = resolveLoginDestination(next) as Route;

  /**
   * Post-auth navigation. A full document navigation (window.location),
   * NOT router.replace — the 2026-12-02 sign-in hang: `router.replace`
   * waits for the destination's whole RSC payload before leaving /login,
   * and the dashboard payload is heavy (10 parallel DB reads plus the
   * layout's user + unread-count reads) with no client-side timeout, so a
   * stalled fetch stranded the owner on the login form for 2+ minutes with
   * a spinning button although the session already existed. A document
   * navigation hands the loading state to the browser the moment sign-in
   * succeeds: the login form is gone at once, and a slow dashboard render
   * shows as a normal page load the user can refresh. `replace` (not
   * `assign`) so the back button never returns to /login.
   */
  function goToDestination(target: Route) {
    window.location.replace(target);
  }

  /** Escape hatch for a stalled sign-in: if the session was in fact
   * created, this lands on the dashboard; if not, the middleware bounces
   * straight back to /login. Either way it proves the state instead of
   * leaving the user guessing. No auth check is skipped — the destination
   * itself enforces the session. */
  function continueToDashboard() {
    window.location.assign(dest);
  }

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
    setAuthStalled(false);
    setShowResendConfirm(false);
    setForgotSent(false);
    setPendingEmail(undefined);
    setConfirmCode("");
    setForgotCode("");
    setForgotPassword("");
    setForgotConfirm("");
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
    setProgress("Checking credentials…");
    // The auth request itself must never spin silently forever: race it
    // against a timeout so a stalled response surfaces as an error with a
    // retry instead of a frozen form. The in-flight request is NOT
    // cancelled — if it later succeeds, the session is set and the
    // "Continue to dashboard" escape below lands the user on it.
    let timeoutId: ReturnType<typeof setTimeout> | undefined;
    let result: Awaited<ReturnType<typeof supabase.auth.signInWithPassword>>;
    try {
      result = await Promise.race([
        supabase.auth.signInWithPassword({ email, password }),
        new Promise<never>((_, reject) => {
          timeoutId = setTimeout(() => reject(new Error(SIGN_IN_TIMEOUT)), SIGN_IN_TIMEOUT_MS);
        }),
      ]);
    } catch (err) {
      if (err instanceof Error && err.message === SIGN_IN_TIMEOUT) {
        setError(
          "Signing in is taking longer than usual — your sign-in may already have gone through. " +
            "Try again, or continue to the dashboard.",
        );
        setAuthStalled(true);
        return false;
      }
      throw err;
    } finally {
      if (timeoutId !== undefined) clearTimeout(timeoutId);
    }
    const { error } = result;
    if (error) {
      setError(error.message);
      // Unconfirmed email is recoverable: offer a fresh confirmation link
      // instead of leaving the user at a dead end.
      setShowResendConfirm(/email not confirmed/i.test(error.message));
      return false;
    }
    // Credentials accepted — the session is being established and the
    // dashboard fetched (cold start: this leg can take a minute).
    setProgress("Credentials accepted — opening your dashboard…");
    goToDestination(dest);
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
      next: dest,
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
      goToDestination(res.next as Route);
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

  /** Send (or re-send) the signup confirmation code for the typed email. */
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
      else {
        // Land on the code screen so the fresh code can be entered here.
        setPendingEmail(email);
        setInfo("New confirmation code sent — check your inbox (and spam).");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Try again.");
    } finally {
      setResending(false);
    }
  }

  /** Verify the signup code from the confirmation email. */
  async function verifySignupCode(): Promise<void> {
    if (!pendingEmail) return;
    const code = normaliseOtpCode(confirmCode);
    if (!isValidOtpCode(code)) {
      setError("Enter the code from the email.");
      return;
    }
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setError("Authentication isn't configured in this environment.");
      return;
    }
    setVerifyingCode(true);
    setError(undefined);
    try {
      const { data, error } = await supabase.auth.verifyOtp({
        email: pendingEmail,
        token: code,
        type: "signup",
      });
      if (error) {
        setError(otpErrorMessage(error.message).message);
        return;
      }
      if (!data.session) {
        setError("That code didn't sign you in — try the link in the email instead.");
        return;
      }
      goToDestination(dest);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Try again.");
    } finally {
      setVerifyingCode(false);
    }
  }

  /** Verify the reset code, then set the new password on the
      recovery session it opens. */
  async function verifyRecoveryCode(): Promise<void> {
    const code = normaliseOtpCode(forgotCode);
    if (!isValidOtpCode(code)) {
      setError("Enter the code from the email.");
      return;
    }
    if (forgotPassword.length < 8) {
      setError("Use at least 8 characters for your password.");
      return;
    }
    if (forgotPassword !== forgotConfirm) {
      setError("The two passwords don't match.");
      return;
    }
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setError("Authentication isn't configured in this environment.");
      return;
    }
    setForgotVerifying(true);
    setError(undefined);
    try {
      const { error: otpErr } = await supabase.auth.verifyOtp({
        email,
        token: code,
        type: "recovery",
      });
      if (otpErr) {
        setError(otpErrorMessage(otpErr.message).message);
        return;
      }
      const { error: pwErr } = await supabase.auth.updateUser({ password: forgotPassword });
      if (pwErr) {
        setError(pwErr.message);
        return;
      }
      // Same document navigation as sign-in (see goToDestination): the
      // client-side replace waited on the dashboard RSC payload with no
      // timeout and could strand the user on this form after success.
      goToDestination(dest);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Try again.");
    } finally {
      setForgotVerifying(false);
    }
  }

  /** Re-send the reset code. Same message whether or not the account exists. */
  async function resendResetCode(): Promise<void> {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setError("Authentication isn't configured in this environment.");
      return;
    }
    setResending(true);
    try {
      await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: resetRedirect(publicAppUrl()),
      });
    } catch {
      // Swallowed deliberately: the message below is identical either way.
    } finally {
      setInfo("New reset code sent — check your inbox (and spam).");
      setResending(false);
    }
  }

  /** Forgot-password: request a reset code. The reply never says whether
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
    setInfo(`If an account exists for ${email}, a reset code is on its way.`);
    return true;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(undefined);
    setInfo(undefined);
    setAuthStalled(false);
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
      if (ok === "pending" || !ok || mode === "forgot") {
        setLoading(false);
        setProgress(null);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Try again.");
      setLoading(false);
      setProgress(null);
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
              ? "We'll send a confirmation code to your email — enter it here to start. The email also has a link, if you prefer."
              : "Enter the email you signed up with — if an account exists, we'll send a reset code."}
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

      {/* Stalled sign-in escape (2026-12-02 hang): the request may already
          have created a session even though its response never arrived. One
          tap proves it — the dashboard enforces the session itself, so this
          never bypasses auth; without a session the middleware bounces back
          here. The submit button is live again alongside it for a retry. */}
      {authStalled && mode === "signin" ? (
        <button
          type="button"
          onClick={continueToDashboard}
          className="btn btn-soft mb-4 h-11 w-full"
        >
          Continue to dashboard <Icon name="arrow-right" size={15} />
        </button>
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
            We sent a confirmation code to{" "}
            <span className="font-medium text-text">{pendingEmail}</span>. Enter it below to
            start — it arrives from noreply@send.codeflowx.dev; check spam if it doesn&apos;t
            show up in a few minutes. The email also has a link you can use instead.
          </p>
          <div className="mt-3 flex gap-2">
            <input
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              autoComplete="one-time-code"
              maxLength={8}
              value={confirmCode}
              onChange={(e) => setConfirmCode(normaliseOtpCode(e.target.value))}
              placeholder="123456"
              aria-label="Confirmation code"
              className="input h-11 min-w-0 flex-1 text-center font-mono text-lg tracking-[0.5em]"
            />
            <button
              type="button"
              onClick={() => void verifySignupCode()}
              disabled={verifyingCode || confirmCode.length < 6}
              className="btn btn-primary h-11 shrink-0 disabled:opacity-60"
            >
              {verifyingCode ? "Checking…" : "Verify"}
            </button>
          </div>
          <button
            type="button"
            onClick={() => void resendConfirmation()}
            disabled={resending}
            className="btn btn-soft mt-3 h-9 w-full disabled:opacity-60"
          >
            {resending ? "Sending…" : "Resend code"}
          </button>
          <button
            type="button"
            onClick={() => switchMode("signin")}
            className="mt-2 w-full text-center text-sm font-medium text-primary hover:underline"
          >
            Back to sign in
          </button>
        </div>
      ) : forgotSent && mode === "forgot" ? (
        <div className="rounded-md border border-accent/40 bg-accent/10 p-4 text-sm">
          <p className="font-medium">Check your email</p>
          <p className="mt-1 text-muted">
            We sent a reset code to{" "}
            <span className="font-medium text-text">{email}</span>. Enter it below, then choose
            your new password. The email also has a link you can use instead.
          </p>
          <label className="mt-3 block">
            <span className="mb-1 block text-xs font-medium text-muted">Code</span>
            <input
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              autoComplete="one-time-code"
              maxLength={8}
              value={forgotCode}
              onChange={(e) => setForgotCode(normaliseOtpCode(e.target.value))}
              placeholder="123456"
              aria-label="Reset code"
              className="input h-11 w-full text-center font-mono text-lg tracking-[0.5em]"
            />
          </label>
          <label className="mt-3 block">
            <span className="mb-1 block text-xs font-medium text-muted">New password</span>
            <input
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={forgotPassword}
              onChange={(e) => setForgotPassword(e.target.value)}
              placeholder="••••••••"
              className="input h-11 w-full"
            />
          </label>
          <label className="mt-3 block">
            <span className="mb-1 block text-xs font-medium text-muted">Confirm new password</span>
            <input
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={forgotConfirm}
              onChange={(e) => setForgotConfirm(e.target.value)}
              placeholder="••••••••"
              className="input h-11 w-full"
            />
          </label>
          <button
            type="button"
            onClick={() => void verifyRecoveryCode()}
            disabled={
              forgotVerifying || forgotCode.length < 6 || !forgotPassword || !forgotConfirm
            }
            className="btn btn-primary mt-3 h-11 w-full disabled:opacity-60"
          >
            {forgotVerifying ? "Updating password…" : "Update password"}
          </button>
          <button
            type="button"
            onClick={() => void resendResetCode()}
            disabled={resending}
            className="btn btn-soft mt-3 h-9 w-full disabled:opacity-60"
          >
            {resending ? "Sending…" : "Resend code"}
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

          {/* The practice question is asked after signup, not here: a fresh
              account gets it from the dashboard checklist ("Your first
              steps"), and it can be changed any time in Settings. */}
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
                {progress ??
                  (mode === "signin"
                    ? "Signing in…"
                    : mode === "signup"
                      ? "Creating account…"
                      : "Sending reset link…")}
              </>
            ) : (
              <>
                {mode === "signin" ? "Sign in" : mode === "signup" ? "Create account" : "Send reset link"}
                <Icon name="arrow-right" size={16} />
              </>
            )}
          </button>
          {loading && mode === "signin" ? (
            <p className="mt-2 text-center text-xs text-muted" role="status">
              On a slow connection this can take a minute — the app is waking up after idle.
              Don&apos;t tap twice; your sign-in is still going.
            </p>
          ) : null}
        </form>
      )}

      {pendingEmail || (forgotSent && mode === "forgot") ? null : (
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
