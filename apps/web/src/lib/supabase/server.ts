import { cache } from "react";
import { createServerClient } from "@supabase/ssr";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { createSessionOverlayAdapter } from "@/lib/supabase/session-overlay";

/**
 * Server Supabase client, backed by @supabase/ssr and the request cookies.
 * Use inside Server Components, Route Handlers, and Server Actions. Reads
 * only NEXT_PUBLIC_ vars (RLS-guarded publishable key). The service_role key
 * must NEVER be used here — it would bypass RLS.
 *
 * Returns null when env is absent so the app degrades gracefully (dev without
 * Supabase configured) instead of crashing.
 *
 * SESSION SURVIVAL (2026-12-03): every PostgREST query calls
 * `_getSessionToken()` → `getSession()`, which refreshes on demand
 * whenever the access token is inside its 90 s margin — and every db
 * function builds a fresh client from the same stale request cookies,
 * because in a Server Component `cookies().set()` throws and
 * @supabase/ssr swallows it. One slow render therefore presented the
 * same refresh token to GoTrue over and over, and any presentation
 * more than 10 s after the first REVOKED the whole token family. The
 * adapter below is therefore backed by a per-request overlay
 * (React `cache()`, so sessions never leak between requests or users):
 * the first query in a request refreshes once, the overlay records
 * the fresh tokens, and every later query reads them from the overlay
 * instead of presenting the stale token again.
 */

/** One overlay per request: what this request's client has saved. */
const getRequestSessionOverlay = cache(() => {
  const cookieStore = cookies();
  return createSessionOverlayAdapter({
    getAll() {
      return cookieStore.getAll();
    },
    setAll(cookiesToSet) {
      cookiesToSet.forEach(({ name, value, options }) =>
        cookieStore.set(name, value, options),
      );
    },
  });
});

export function getSupabaseServerClient(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;

  const overlay = getRequestSessionOverlay();
  return createServerClient(url, key, {
    cookies: {
      getAll() {
        return overlay.getAll();
      },
      setAll(cookiesToSet) {
        overlay.setAll(cookiesToSet);
      },
    },
  });
}

/**
 * The authenticated user for the current request, or null. Uses getUser()
 * (verifies the JWT with the auth server) rather than getSession() so it can
 * be trusted for authorization decisions.
 *
 * Memoized per request (React `cache`): `getUser()` is a network round trip to
 * the Auth server, and the layout + every data-layer function in a single
 * render used to pay for it independently — five or more identical calls per
 * page load. One resolution per request is enough; the identity cannot change
 * mid-request.
 */
export const getSessionUser = cache(async (): Promise<User | null> => {
  const supabase = getSupabaseServerClient();
  if (!supabase) return null;
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user;
});

/** Convenience: the user's profile row (public.profiles) joined with the user. */
export async function getSessionProfile() {
  const supabase = getSupabaseServerClient();
  if (!supabase) return { user: null, profile: null };
  // Reuse the memoized session user — a second getUser() here would be another
  // identical Auth round trip inside the same request.
  const user = await getSessionUser();
  if (!user) return { user: null, profile: null };
  const { data: profile } = await supabase
    .from("profiles")
    .select("id, full_name, role_global, locale")
    .eq("id", user.id)
    .maybeSingle();
  return { user, profile };
}
