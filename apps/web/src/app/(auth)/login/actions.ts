"use server";

import { headers } from "next/headers";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getAdminClient } from "@/lib/supabase/admin";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { canonicalEmail, isDisposableEmail } from "@/lib/auth/canonical-email";
import { checkSignupIpThrottle } from "@/lib/auth/signup-throttle";
import {
  generateHumanChallenge,
  verifyHumanChallenge,
  type HumanChallenge,
} from "@/lib/auth/human-check";
import {
  confirmationRedirect,
  isAlreadyRegistered,
} from "@/lib/auth/email-flows";
import { publicAppUrl } from "@/lib/app-url";
import { resolveLoginDestination } from "@/lib/auth/login-destination";
import { seedExampleWorkspace } from "@/lib/db/onboarding";
import { isPracticeCategoryId, type PracticeCategoryId } from "@/lib/data/practice-categories";

/**
 * Server-side signup, with email confirmation.
 *
 * Auth mail goes through Resend: Supabase's custom SMTP settings point at
 * smtp.resend.com (sender noreply@send.codeflowx.dev) because Supabase's own
 * free mail caps confirmations at 2/hour. The dashboard must have "Confirm
 * email" on (Authentication → Providers → Email) for the confirmation link
 * to be sent at all — until then signUp returns a session immediately and
 * this action behaves exactly like the old no-confirmation flow, so the
 * feature degrades gracefully rather than breaking signup.
 *
 * The flow:
 *   1. Verifies the human gate — honeypot + minimum fill time + a signed
 *      arithmetic answer — entirely server-side (nothing the client asserts is
 *      trusted).
 *   1b. Refuses disposable inboxes. An address whose canonical inbox
 *      (lowercase, +tag stripped, Gmail dots dropped) already has an
 *      account gets the SAME reply as a fresh signup ("check your email")
 *      and no account is created — one account per inbox, not per string
 *      (see lib/auth/canonical-email.ts; the +alias hole, proven live
 *      2026-12-05). The reply never says whether the inbox is registered:
 *      telling an attacker which emails have accounts is an enumeration
 *      hole (owner's call, 2026-12-06).
 *   2. Calls `supabase.auth.signUp` with an emailRedirectTo back through
 *      /auth/callback. With confirmation on, Supabase creates the account,
 *      fires the DB signup triggers (profile + personal workspace + owner
 *      membership) and sends the confirmation email — a code (the
 *      dashboard template carries `{{ .Token }}`) plus the link as a
 *      fallback; sign-in stays blocked until the code is entered or the
 *      link is clicked. With confirmation off, a session is returned at
 *      once and the account is usable immediately.
 *   2b. Registers the canonical inbox in public.email_identities (unique);
 *      if the insert fails, the just-created account is removed again
 *      instead of leaving a duplicate behind.
 *   3. Seeds a ready-made example project into that new workspace so the user
 *      lands on a worked, cross-checkable result instead of an empty app,
 *      and records the practice category picked on the form. Both are
 *      best-effort — a hiccup there must never block a successful signup.
 *   4. Returns `{ pendingConfirmation: true }` when the email is on its way,
 *      so the form can say "check your email" instead of navigating away.
 *      An already-registered email returns that same reply (Supabase
 *      returns no error for it — the empty-identities tell in
 *      lib/auth/email-flows.ts is what catches it) — nothing is created
 *      and nothing is sent, so the browser reply is identical either way.
 */

export type SignUpResult =
  | { ok: true; next: string }
  | { ok: true; pendingConfirmation: true; email: string }
  | { ok: false; error: string; challenge?: HumanChallenge };

export type SignUpInput = {
  email: string;
  password: string;
  fullName?: string;
  next?: string;
  /** Practice category picked on the signup form — optional; "Not sure yet"
      sends nothing and the dashboard checklist offers the picker again. */
  practiceCategory?: PracticeCategoryId;
  // Human gate:
  challengeToken: string;
  challengeAnswer: string;
  /** Honeypot — must stay empty. Bots that auto-fill every field trip this. */
  contactPreference?: string;
  /** ms between the signup form appearing and submit — humans take > ~1.5s. */
  elapsedMs?: number;
};

/** Only ever redirect to a real route of this app (shared allowlist —
    an unknown `next` falls back to /dashboard instead of landing on a
    404; see lib/auth/login-destination). */
function safeNext(next: string | undefined): string {
  return resolveLoginDestination(next);
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Fresh challenge for the next attempt — undefined when verification isn't
    configured (the action then reports that honestly instead of crashing). */
function freshChallenge(): HumanChallenge | undefined {
  try {
    return generateHumanChallenge();
  } catch {
    return undefined;
  }
}


/** Remove every row a signup just created (auth user + trigger-made
 *  profile/workspace/membership). The public tables carry NO foreign
 *  key to auth.users, so deleting the auth user does NOT cascade to
 *  them — they must be deleted explicitly, memberships first. The
 *  workspace is still empty at this point (seeding runs after the
 *  registry insert), so deleting it orphans nothing. Best-effort: a
 *  failure here leaves an orphan the next backfill sweep finds. */
async function cleanupPartialSignup(
  admin: SupabaseClient,
  userId: string,
): Promise<void> {
  try {
    const { data: memberships } = await admin
      .from("memberships")
      .select("workspace_id")
      .eq("user_id", userId);
    for (const m of memberships ?? []) {
      try {
        await admin
          .from("memberships")
          .delete()
          .eq("user_id", userId)
          .eq("workspace_id", m.workspace_id);
      } catch {
        // best-effort
      }
      try {
        await admin.from("workspaces").delete().eq("id", m.workspace_id);
      } catch {
        // best-effort
      }
    }
    try {
      await admin.from("profiles").delete().eq("id", userId);
    } catch {
      // best-effort
    }
    try {
      await admin.auth.admin.deleteUser(userId);
    } catch {
      // best-effort
    }
  } catch {
    // best-effort only — never throw out of signup cleanup.
  }
}

export async function signUpAction(input: SignUpInput): Promise<SignUpResult> {
  const next = safeNext(input.next);
  const email = (input.email ?? "").trim().toLowerCase();
  const password = input.password ?? "";
  const fullName = (input.fullName ?? "").trim();

  // 0) Per-IP throttle, before anything else: every attempt can fire a
  //    confirmation email, so an unthrottled signup is also an
  //    email-bombing vector (arbitrary addresses get mail). 5/hour/IP is
  //    generous for a human retrying a failed form. DB-backed
  //    (public.signup_attempts): the old in-memory limiter is per-process,
  //    which was sound on one Render instance but is per-instance on
  //    Vercel serverless. Fails open — the throttle is defence-in-depth;
  //    the canonical-email check below is the binding constraint.
  const forwarded = headers().get("x-forwarded-for");
  const ip = forwarded?.split(",")[0]?.trim() || "unknown";
  let signupLimit = { limited: false, retryAfterSec: 0 };
  try {
    signupLimit = await checkSignupIpThrottle(getAdminClient(), ip);
  } catch {
    // Throttle unavailable — proceed; the identity check still guards.
  }
  if (signupLimit.limited) {
    return {
      ok: false,
      error: `Too many sign-up attempts. Try again in ${Math.ceil(signupLimit.retryAfterSec / 60)} minutes.`,
      challenge: freshChallenge(),
    };
  }

  // 1) Honeypot: a real user never fills the hidden field. Fail generically so a
  //    bot can't distinguish this from other rejections.
  if ((input.contactPreference ?? "").trim().length > 0) {
    return { ok: false, error: "Something went wrong. Please try again.", challenge: freshChallenge() };
  }

  // 2) Minimum fill time — instant submits are automated. Lenient (1.2s) since
  //    the human also has to solve the arithmetic.
  if (typeof input.elapsedMs === "number" && input.elapsedMs >= 0 && input.elapsedMs < 1200) {
    return {
      ok: false,
      error: "That was a little too quick — please try once more.",
      challenge: freshChallenge(),
    };
  }

  // 3) Signed arithmetic answer.
  const human = verifyHumanChallenge(input.challengeToken, input.challengeAnswer);
  if (!human.ok) {
    return { ok: false, error: human.reason, challenge: freshChallenge() };
  }

  // 4) Basic field validation (a fresh challenge on every failure so the user
  //    never has to re-read a stale question).
  if (!EMAIL_RE.test(email)) {
    return { ok: false, error: "Enter a valid email address.", challenge: freshChallenge() };
  }
  if (password.length < 8) {
    return {
      ok: false,
      error: "Use at least 8 characters for your password.",
      challenge: freshChallenge(),
    };
  }

  const server = getSupabaseServerClient();
  if (!server) {
    return {
      ok: false,
      error: "Authentication isn't configured in this environment.",
      challenge: freshChallenge(),
    };
  }

  // 4b) Disposable inboxes are refused: the verification mail arrives,
  //    the account confirms, the inbox is forgotten — an account that
  //    can never be reached again.
  if (isDisposableEmail(email)) {
    return {
      ok: false,
      error:
        "Please sign up with a permanent email address — temporary or disposable inboxes can't receive account mail later.",
      challenge: freshChallenge(),
    };
  }

  // 4c) One account per inbox: canonicalise (strip +tag, Gmail dots)
  //    and answer generically when the canonical inbox already has an
  //    account — the same "check your email" reply as a fresh signup, so
  //    the browser can't tell the inbox is registered. Fail closed
  //    when the registry can't be read — a silent skip would reopen
  //    the hole.
  const canonical = canonicalEmail(email);
  let admin: SupabaseClient;
  try {
    admin = getAdminClient();
  } catch {
    return {
      ok: false,
      error: "Something went wrong. Please try again.",
      challenge: freshChallenge(),
    };
  }
  const { data: existingIdentity, error: identityErr } = await admin
    .from("email_identities")
    .select("user_id")
    .eq("canonical_email", canonical)
    .maybeSingle();
  if (identityErr) {
    return {
      ok: false,
      error: "Something went wrong. Please try again.",
      challenge: freshChallenge(),
    };
  }
  if (existingIdentity) {
    // Generic reply, identical to a fresh signup: the browser must not
    // learn whether this inbox is registered (enumeration). No account
    // is created and no email is sent — the form shows "check your
    // email" either way, with a "Back to sign in" link for the user who
    // already has an account.
    return { ok: true, pendingConfirmation: true, email };
  }

  // 5) Create the account through the normal signup path, so a confirmation
  //    email is sent (via Resend SMTP, once the dashboard is configured).
  //    The DB signup triggers still fire, provisioning profile + workspace.
  const { data, error: signUpErr } = await server.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: confirmationRedirect(publicAppUrl()),
      data: fullName ? { full_name: fullName } : {},
    },
  });
  if (signUpErr || !data?.user) {
    const msg = signUpErr?.message ?? "Could not create the account.";
    // An "already registered" error means this inbox has an account:
    // answer with the same success as a fresh signup (see 4c) — never
    // with the existence of the account. Other errors stay as they are.
    // (Supabase usually returns no error for an existing email — see the
    // identities check below — but older versions do, so keep both tells.)
    if (/already registered|already exists|duplicate|been registered/i.test(msg)) {
      return { ok: true, pendingConfirmation: true, email };
    }
    return { ok: false, error: msg, challenge: freshChallenge() };
  }
  if (isAlreadyRegistered(data)) {
    // Supabase created nothing (empty identities) — this inbox already
    // has an account. Same generic success as 4c.
    return { ok: true, pendingConfirmation: true, email };
  }
  const userId = data.user.id;

  // 5b) Register the canonical inbox. The unique index is the backstop
  //    for a race (two alias signups at once): if the insert fails, the
  //    account just created is removed again instead of leaving a
  //    duplicate behind — a half-registered account is worse than a
  //    failed signup the user can retry.
  const { error: identityInsertErr } = await admin
    .from("email_identities")
    .insert({ user_id: userId, canonical_email: canonical, email });
  if (identityInsertErr) {
    await cleanupPartialSignup(admin, userId);
    const already = identityInsertErr.code === "23505";
    // 23505 means another signup for this inbox won the race: same
    // generic success as 4c. Any other insert failure is a plain error.
    if (already) {
      return { ok: true, pendingConfirmation: true, email };
    }
    return {
      ok: false,
      error: "Something went wrong. Please try again.",
      challenge: freshChallenge(),
    };
  }

  // 6) Resolve the workspace the trigger just made and seed the example project.
  //    Best-effort: a seeding hiccup must never block a successful signup.
  try {
    const { data: membership } = await admin
      .from("memberships")
      .select("workspace_id")
      .eq("user_id", userId)
      .eq("role", "owner")
      .maybeSingle();
    if (membership?.workspace_id) {
      await seedExampleWorkspace({ userId, workspaceId: membership.workspace_id });
    }
  } catch {
    // swallow — the account is created and usable regardless.
  }

  // 6b) Practice category picked on the form, if any. Best-effort upsert on
  // the profile row (the trigger above creates it; upsert covers the race).
  // A missing column (migration not applied yet) must never block signup —
  // the dashboard checklist offers the picker again instead.
  if (isPracticeCategoryId(input.practiceCategory)) {
    try {
      await admin
        .from("profiles")
        .upsert({ id: userId, practice_category: input.practiceCategory }, { onConflict: "id" });
    } catch {
      // swallow — the category can be picked later from the checklist.
    }
  }

  // 7) If Supabase returned a session, "Confirm email" is off in the
  //    dashboard: the account is usable right now, same as the old flow.
  //    Otherwise the confirmation email is on its way and sign-in stays
  //    blocked until the code is entered or the link is clicked.
  if (data.session) {
    return { ok: true, next };
  }
  return { ok: true, pendingConfirmation: true, email };
}
