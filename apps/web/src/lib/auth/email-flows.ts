import type { AuthResponse } from "@supabase/supabase-js";

/**
 * Auth mail links, all via Resend.
 *
 * Supabase sends the actual emails (confirmation + recovery) through its
 * custom SMTP settings, which the owner points at Resend's SMTP
 * (smtp.resend.com, sender noreply@send.codeflowx.dev) — Supabase's own
 * free mail caps confirmations at 2/hour, so it is not used. Both links go
 * through /auth/callback, which exchanges the `code` for a session and then
 * sends the user on to `next`.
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
