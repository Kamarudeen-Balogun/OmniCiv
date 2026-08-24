/**
 * Runtime feature flags. Read once here so call sites stay declarative and the
 * intent is greppable.
 *
 * AUTH_DISABLED — temporarily opens the whole app without a Supabase session,
 * so the product can be demoed/reviewed before auth is wired end-to-end. When
 * true: the middleware stops gating protected routes, and the app shell renders
 * a demo identity instead of a real user. Flip it off (unset the env var, or
 * set it to anything but "true") to restore the real login/signup gate — no
 * other code changes needed. Uses NEXT_PUBLIC_ so middleware, server
 * components, and client components all read the same value.
 */
export const AUTH_DISABLED = process.env.NEXT_PUBLIC_AUTH_DISABLED === "true";
