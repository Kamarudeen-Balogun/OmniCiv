import { generateHumanChallenge } from "@/lib/auth/human-check";
import { LoginForm } from "./LoginForm";

/**
 * Login / sign-up. Server component so we can read `searchParams` and detect
 * whether Supabase is configured without pulling `useSearchParams` (and its
 * Suspense requirement) into the client. The interactive form is a client
 * island below.
 *
 * We also mint the initial "prove you're human" challenge here, server-side, so
 * the signup form renders with a ready question and the HMAC signing secret
 * never reaches the browser. `force-dynamic` keeps every visit's token fresh —
 * a statically-cached page would ship a token that's already expired by the
 * time anyone loads it.
 */
export const dynamic = "force-dynamic";

export default function LoginPage({
  searchParams,
}: {
  searchParams: { next?: string; error?: string };
}) {
  const configured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );
  const next = typeof searchParams.next === "string" ? searchParams.next : "/dashboard";
  const initialError =
    searchParams.error === "callback"
      ? "We couldn't complete that sign-in link. Please try again."
      : undefined;
  // The challenge needs the signing secret; when it isn't configured the
  // page must still render (sign-in works fine) — signup shows an honest
  // "not set up" note instead of a question, and the form fetches a fresh
  // challenge on switch-to-signup anyway.
  let initialChallenge = null as null | ReturnType<typeof generateHumanChallenge>;
  try {
    initialChallenge = generateHumanChallenge();
  } catch {
    initialChallenge = null;
  }

  return (
    <LoginForm
      configured={configured}
      next={next}
      initialError={initialError}
      initialChallenge={initialChallenge}
    />
  );
}
