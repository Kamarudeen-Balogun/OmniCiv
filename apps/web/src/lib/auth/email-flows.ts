import type { AuthResponse } from "@supabase/supabase-js";

/**
 * Auth mail, all via Resend — codes first, links as fallback.
 *
 * Supabase sends the actual emails (confirmation + recovery) through its
 * custom SMTP settings, which the owner points at Resend's SMTP
 * (smtp.resend.com, sender noreply@send.codeflowx.dev) — Supabase's own
 * free mail caps confirmations at 2/hour, so it is not used.
 *
 * The emails carry a code when the dashboard template contains
 * `{{ .Token }}` (see docs/HANDOVER.md for the exact template text); the
 * app verifies it with `supabase.auth.verifyOtp` — type `signup` for
 * confirmation, type `recovery` for password reset. Supabase documents
 * a 6-digit code, but a live confirmation mail on 2026-12-01 carried
 * 8 digits — the code length is Supabase's, not ours to promise, so
 * the app accepts 6 or 8 and the copy never states a length. The template keeps the
 * `{{ .ConfirmationURL }}` link as a fallback, and /auth/callback still
 * exchanges link codes, so a user with the old template (or who clicks the
 * link instead) still gets in. These redirect helpers build the link's
 * target, so they stay even though the code is the primary path now.
 *
 * These are pure functions of the public origin so they can be unit-tested
 * without a Supabase client; callers pass publicAppUrl().
 */

export function confirmationRedirect(origin: string): string {
  return `${origin.replace(/\/+$/, "")}/auth/callback?next=/dashboard`;
}

export function resetRedirect(origin: string): string {
  return `${origin.replace(/\/+$/, "")}/auth/callback?next=/reset-password`;
}

/** Strip everything but digits — what a pasted code looks like. */
export function normaliseOtpCode(raw: string): string {
  return (raw ?? "").replace(/\D/g, "");
}

/**
 * A Supabase email OTP is 6 digits by the docs — but a live confirmation
 * mail on 2026-12-01 carried 8, so accept both. verifyOtp checks the code
 * server-side either way; anything else is rejected here.
 */
export function isValidOtpCode(code: string): boolean {
  return /^(\d{6}|\d{8})$/.test(normaliseOtpCode(code));
}

/**
 * Turn a verifyOtp failure into something the user can act on. Supabase
 * reports expired and wrong codes with the same "expired or invalid" line,
 * so the wording covers both and points at resending a fresh code.
 */
export function otpErrorMessage(message: string): {
  kind: "expired" | "invalid" | "other";
  message: string;
} {
  if (/expired/i.test(message)) {
    return {
      kind: "expired",
      message: "That code has expired — ask for a fresh one below.",
    };
  }
  if (/invalid|incorrect|mismatch|not match/i.test(message)) {
    return {
      kind: "invalid",
      message: "That code doesn't match — check the email and try again.",
    };
  }
  return { kind: "other", message };
}

/**
 * Supabase deliberately returns no error when signUp is called with an email
 * that already has an account (anti-enumeration): the user comes back with
 * an empty identities array. That is the only reliable "already registered"
 * tell — a new user always has exactly one identity.
 */
export function isAlreadyRegistered(data: AuthResponse["data"]): boolean {
  const identities = data?.user?.identities;
  return Array.isArray(identities) && identities.length === 0;
}
