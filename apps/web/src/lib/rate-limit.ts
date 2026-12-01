/**
 * Tiny in-memory rate limiter for the web app's API routes and auth
 * actions — the part API v1's per-key limiter (lib/api-keys.ts) does not
 * cover. The public compute/verify/human-challenge routes and the
 * LLM-backed chat/narrate routes had no limit at all, so any client
 * could hammer them (and the Render free tier behind them) without an
 * account.
 *
 * Fixed-window counter per key. The store lives in module scope, so it
 * is per-process: the web service runs as ONE instance on Render's
 * free tier, which is where this matters; on a multi-instance deploy
 * each instance enforces its own window (documented limitation, not a
 * silent one). Buckets reset on deploy/restart — the window is short
 * enough that this is acceptable, and it never locks anyone out
 * permanently.
 *
 * Route usage (first line of the handler, before auth work — the auth
 * round-trip itself is what a flood would burn):
 *
 *   const limited = rateLimitGuard(req, "compute", 30, 60_000);
 *   if (limited) return limited;
 *
 * Server-action usage (signup / sign-in): build the key from the
 * forwarded-for header and call `checkRateLimit` directly; the action
 * returns its own `{ ok: false, error }` shape on `limited`.
 *
 * No `next/server` import on purpose: the guard returns a plain
 * `Response` (route handlers accept it), so this file stays a pure
 * module the smoke test can run under plain Node.
 */
type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();
let lastSweep = 0;

export function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number,
  now = Date.now(),
): { limited: boolean; retryAfterSec: number } {
  if (now - lastSweep > 60_000) {
    for (const [k, b] of buckets) {
      if (b.resetAt <= now) buckets.delete(k);
    }
    lastSweep = now;
  }
  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { limited: false, retryAfterSec: 0 };
  }
  if (bucket.count >= limit) {
    return {
      limited: true,
      retryAfterSec: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)),
    };
  }
  bucket.count += 1;
  return { limited: false, retryAfterSec: 0 };
}

/** First forwarded-for hop (Render sets it); "unknown" when absent. */
export function clientIp(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for");
  const first = forwarded?.split(",")[0]?.trim();
  return first || "unknown";
}

export function rateLimitKey(
  scope: string,
  req: Request,
  userId?: string | null,
): string {
  return userId ? `${scope}:user:${userId}` : `${scope}:ip:${clientIp(req)}`;
}

/**
 * Route-handler guard: returns a 429 response (with Retry-After) when
 * the key is over its limit, or null when the request may proceed.
 * The 429 body is deliberately generic — it says "too many requests"
 * and when to retry, never which identity was keyed on.
 */
export function rateLimitGuard(
  req: Request,
  scope: string,
  limit: number,
  windowMs: number,
  userId?: string | null,
): Response | null {
  const { limited, retryAfterSec } = checkRateLimit(
    rateLimitKey(scope, req, userId),
    limit,
    windowMs,
  );
  if (!limited) return null;
  return Response.json(
    {
      error: `Too many requests. Try again in ${retryAfterSec}s.`,
    },
    {
      status: 429,
      headers: { "Retry-After": String(retryAfterSec) },
    },
  );
}
