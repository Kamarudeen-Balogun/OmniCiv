import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * DB-backed per-IP signup throttle (`public.signup_attempts`).
 *
 * WHY NOT the in-memory limiter (lib/rate-limit.ts): that store lives in
 * module scope, so it is per-process — sound when the web ran as ONE
 * instance on Render's free tier, as its docstring says, but the web
 * moved to Vercel, where serverless functions run on many instances
 * and each enforces its own window. On Vercel the 5/hour/IP signup
 * limit was effectively 5/hour/IP *per instance* — a slow human (or a
 * patient script) could keep creating accounts past it. The DB row is
 * the shared window.
 *
 * Design: one row per (ip, hour-window), count incremented per attempt.
 * Limit 5/hour/IP — the same budget the in-memory check used, so a
 * human retrying a failed form is unaffected. The throttle is
 * defence-in-depth (the canonical-email check is the binding
 * constraint on the alias trick), so it FAILS OPEN: any DB error
 * returns "not limited" and signup proceeds. A concurrent-attempt race
 * can overshoot the count by one — acceptable for a throttle, not for
 * an identity check.
 *
 * Housekeeping: rows older than a day are deleted best-effort on each
 * call, so the table stays one row per IP per recent hour.
 */

const WINDOW_MS = 60 * 60 * 1000;
const SIGNUP_IP_LIMIT = 5;

export async function checkSignupIpThrottle(
  admin: SupabaseClient,
  ip: string,
): Promise<{ limited: boolean; retryAfterSec: number }> {
  const open = { limited: false, retryAfterSec: 0 };
  try {
    const now = Date.now();
    const windowStart = new Date(now - (now % WINDOW_MS)).toISOString();
    const { data, error } = await admin
      .from("signup_attempts")
      .select("count")
      .eq("ip", ip)
      .eq("window_start", windowStart)
      .maybeSingle();
    if (error) return open;
    const count = data?.count ?? 0;
    if (count >= SIGNUP_IP_LIMIT) {
      const retryAfterSec = Math.max(
        1,
        Math.ceil((new Date(windowStart).getTime() + WINDOW_MS - now) / 1000),
      );
      return { limited: true, retryAfterSec };
    }
    await admin.from("signup_attempts").upsert(
      { ip, window_start: windowStart, count: count + 1 },
      { onConflict: "ip,window_start" },
    );
    // Best-effort sweep of yesterday's rows; a failure here is harmless.
    await admin
      .from("signup_attempts")
      .delete()
      .lt("window_start", new Date(now - 24 * 60 * 60 * 1000).toISOString());
    return open;
  } catch {
    return open;
  }
}
