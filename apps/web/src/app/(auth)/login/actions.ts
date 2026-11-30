"use server";

import { getAdminClient } from "@/lib/supabase/admin";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import {
  generateHumanChallenge,
  verifyHumanChallenge,
  type HumanChallenge,
} from "@/lib/auth/human-check";
import { seedExampleWorkspace } from "@/lib/db/onboarding";
import { isPracticeCategoryId, type PracticeCategoryId } from "@/lib/data/practice-categories";

/**
 * Server-side signup. This exists to make account creation work on the free
 * Supabase tier, where the transactional-email quota (a few confirmation mails
 * per hour) makes the default "confirm your email" signup unusable.
 *
 * Instead of the browser calling `supabase.auth.signUp` (which sends a
 * confirmation email and blocks sign-in until it's clicked), this action:
 *   1. Verifies the human gate — honeypot + minimum fill time + a signed
 *      arithmetic answer — entirely server-side (nothing the client asserts is
 *      trusted).
 *   2. Creates the user with the SERVICE-ROLE admin API and `email_confirm:true`,
 *      which provisions a fully-confirmed account and sends NO email. The DB
 *      signup triggers still fire (profile + personal workspace + owner
 *      membership), so the account is immediately usable.
 *   3. Seeds a ready-made example project into that new workspace so the user
 *      lands on a worked, cross-checkable result instead of an empty app.
 *   4. Signs the user in through the cookie client to set the session, so the
 *      browser is authenticated the moment this returns.
 *
 * Because step 2 bypasses email confirmation regardless of the project's
 * "Confirm email" provider toggle, signup works whether or not that toggle is
 * on — but turning it off in the Supabase dashboard is still recommended so no
 * stray path ever tries to send a mail that the free tier can't deliver.
 */

export type SignUpResult =
  | { ok: true; next: string }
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

/** Only ever redirect to an internal path. */
function safeNext(next: string | undefined): string {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard";
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function signUpAction(input: SignUpInput): Promise<SignUpResult> {
  const next = safeNext(input.next);
  const email = (input.email ?? "").trim().toLowerCase();
  const password = input.password ?? "";
  const fullName = (input.fullName ?? "").trim();

  // 1) Honeypot: a real user never fills the hidden field. Fail generically so a
  //    bot can't distinguish this from other rejections.
  if ((input.contactPreference ?? "").trim().length > 0) {
    return { ok: false, error: "Something went wrong. Please try again.", challenge: generateHumanChallenge() };
  }

  // 2) Minimum fill time — instant submits are automated. Lenient (1.2s) since
  //    the human also has to solve the arithmetic.
  if (typeof input.elapsedMs === "number" && input.elapsedMs >= 0 && input.elapsedMs < 1200) {
    return {
      ok: false,
      error: "That was a little too quick — please try once more.",
      challenge: generateHumanChallenge(),
    };
  }

  // 3) Signed arithmetic answer.
  const human = verifyHumanChallenge(input.challengeToken, input.challengeAnswer);
  if (!human.ok) {
    return { ok: false, error: human.reason, challenge: generateHumanChallenge() };
  }

  // 4) Basic field validation (a fresh challenge on every failure so the user
  //    never has to re-read a stale question).
  if (!EMAIL_RE.test(email)) {
    return { ok: false, error: "Enter a valid email address.", challenge: generateHumanChallenge() };
  }
  if (password.length < 8) {
    return {
      ok: false,
      error: "Use at least 8 characters for your password.",
      challenge: generateHumanChallenge(),
    };
  }

  const admin = getAdminClient();

  // 5) Create a pre-confirmed account (no email sent). Triggers provision the
  //    profile + personal workspace + owner membership.
  const { data: created, error: createErr } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: fullName ? { full_name: fullName } : {},
  });
  if (createErr || !created?.user) {
    const msg = createErr?.message ?? "Could not create the account.";
    // Surface the common case clearly; keep others generic.
    const friendly = /already registered|already exists|duplicate|been registered/i.test(msg)
      ? "An account with this email already exists — sign in instead."
      : msg;
    return { ok: false, error: friendly, challenge: generateHumanChallenge() };
  }
  const userId = created.user.id;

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

  // 7) Sign in through the cookie client to set the session for this browser.
  const server = getSupabaseServerClient();
  if (!server) {
    // Account exists; the app just can't set the cookie here. Send them to sign in.
    return { ok: false, error: "Account created — please sign in to continue." };
  }
  const { error: signInErr } = await server.auth.signInWithPassword({ email, password });
  if (signInErr) {
    return { ok: false, error: "Account created — please sign in to continue." };
  }

  return { ok: true, next };
}
