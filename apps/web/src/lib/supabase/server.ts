import { createServerClient } from "@supabase/ssr";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { cookies } from "next/headers";

/**
 * Server Supabase client, backed by @supabase/ssr and the request cookies.
 * Use inside Server Components, Route Handlers, and Server Actions. Reads
 * only NEXT_PUBLIC_ vars (RLS-guarded publishable key). The service_role key
 * must NEVER be used here — it would bypass RLS.
 *
 * Returns null when env is absent so the app degrades gracefully (dev without
 * Supabase configured) instead of crashing.
 */
export function getSupabaseServerClient(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;

  const cookieStore = cookies();
  return createServerClient(url, key, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options),
          );
        } catch {
          // `set` throws when called from a Server Component (read-only
          // cookies). The middleware refreshes the session cookie instead,
          // so this is safe to ignore.
        }
      },
    },
  });
}

/**
 * The authenticated user for the current request, or null. Uses getUser()
 * (verifies the JWT with the auth server) rather than getSession() so it can
 * be trusted for authorization decisions.
 */
export async function getSessionUser(): Promise<User | null> {
  const supabase = getSupabaseServerClient();
  if (!supabase) return null;
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user;
}

/** Convenience: the user's profile row (public.profiles) joined with the user. */
export async function getSessionProfile() {
  const supabase = getSupabaseServerClient();
  if (!supabase) return { user: null, profile: null };
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { user: null, profile: null };
  const { data: profile } = await supabase
    .from("profiles")
    .select("id, full_name, role_global, locale")
    .eq("id", user.id)
    .maybeSingle();
  return { user, profile };
}
