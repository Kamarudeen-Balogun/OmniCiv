import { LoginForm } from "./LoginForm";

/**
 * Login / sign-up. Server component so we can read `searchParams` and detect
 * whether Supabase is configured without pulling `useSearchParams` (and its
 * Suspense requirement) into the client. The interactive form is a client
 * island below.
 */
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

  return <LoginForm configured={configured} next={next} initialError={initialError} />;
}
