import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Browser Supabase client (singleton). Uses only NEXT_PUBLIC_ vars — the
 * anon/publishable key is safe to ship to the browser because every table is
 * guarded by Row-Level Security. The service_role key must NEVER appear here.
 *
 * Returns null when env is absent (e.g. during a bare scaffold build) so
 * callers can degrade gracefully instead of crashing at import time.
 */
let cached: SupabaseClient | null = null;

export function getSupabaseBrowserClient(): SupabaseClient | null {
  if (cached) return cached;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  cached = createClient(url, key, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
  });
  return cached;
}
