import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/db/database.types";

/**
 * Server-only Supabase admin client (service_role).
 *
 * WHY THIS EXISTS
 * OmniCiv currently runs in demo mode (NEXT_PUBLIC_AUTH_DISABLED=true), so there
 * is no authenticated session. Row Level Security is ON for every table, which
 * means the anon/cookie client sees 0 rows and cannot write. To render and grow
 * LIVE data we go through this client, which uses the service_role key and
 * therefore BYPASSES RLS.
 *
 * SECURITY (non-negotiable):
 *   - Reads SUPABASE_SERVICE_ROLE_KEY / SUPABASE_URL — NEVER a NEXT_PUBLIC_* var,
 *     so the key is never inlined into a client bundle.
 *   - `import "server-only"` makes the build FAIL if a Client Component ever
 *     imports this module (belt-and-suspenders on top of the env-var rule).
 *   - Callers MUST scope every query to the current identity (see lib/db/context.ts)
 *     so the data stays coherent for the day auth returns and RLS is the guard.
 */

let cached: SupabaseClient<Database> | null = null;

export function getAdminClient(): SupabaseClient<Database> {
  if (cached) return cached;
  const url = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error(
      "Admin client not configured: set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (server-only env).",
    );
  }
  cached = createClient<Database>(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
    // Live-data reads must always reflect the current DB. Next.js otherwise
    // caches server-side `fetch` (including supabase-js's) in its persistent
    // Data Cache, which can serve stale rows across requests/restarts. Force
    // every service-role request to bypass that cache.
    global: {
      fetch: (input, init) => fetch(input, { ...init, cache: "no-store" }),
    },
  });
  return cached;
}
