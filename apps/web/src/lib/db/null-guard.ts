import "server-only";

import { cookies } from "next/headers";
import { AUTH_DISABLED } from "@/lib/flags";

/**
 * Null-vs-load-failure guard for gated pages (2026-12-03, intermittent 404).
 *
 * THE BUG: a gated page 404s whenever its data fetch returns zero rows —
 * `notFound()` is called on a null, and null is what a PostgREST query
 * returns both for "no such record" AND for "the query ran without a
 * session". The second case happens when the session cannot be loaded for
 * one query: `fetchWithAuth` falls back to the anon key when
 * `getAccessToken()` returns null, RLS then hides every row, and
 * `maybeSingle()` reports `{ data: null, error: null }` — indistinguishable
 * from a genuinely missing record. The session load fails exactly when the
 * access token is expired or inside its 90 s refresh margin and the
 * refresh itself fails (refresh token rotated by a concurrent request —
 * e.g. a prefetch or a second tab — or the Auth round trip failing on a
 * cold start), so the failure is intermittent and a later request, after
 * middleware has refreshed and persisted the session cookie, loads fine.
 * That is the owner's symptom: a valid page 404s, a refresh sometimes
 * fixes it, sometimes only navigating away and back does.
 *
 * THE FIX (this module, applied at the shared layer): before a gated
 * lookup concludes "not found", check the request's access-token expiry.
 * If the token was expired or due a refresh when the lookup ran, the
 * lookup may have run unauthenticated — throw a load error instead of
 * 404ing. The (app) error boundary shows "Something went wrong" with a
 * real "Try again" button, and the retry goes through middleware, which
 * refreshes the session properly. If the token was comfortably valid,
 * the null is genuine (missing, or inaccessible — which 404s by design
 * so existence is never leaked) and null is returned.
 *
 * WHY NOT REFRESH HERE: calling `refreshSession()` / `getSession()` from
 * a Server Component would rotate the refresh token WITHOUT persisting
 * the new tokens — `cookies().set()` throws in a Server Component and
 * @supabase/ssr swallows it — so the browser keeps the old (now
 * invalidated) refresh token and the NEXT request's middleware refresh
 * fails, signing the user out. This guard only READS the expiry from the
 * request cookies; it never triggers a refresh or a rotation.
 *
 * Conservative by design: when the expiry cannot be read (no session
 * cookie, unparseable value), the lookup result is trusted and null is
 * returned — the guard only ever converts a 404 into a retry when it
 * KNOWS the token was stale.
 */

/** Mirrors auth-js `EXPIRY_MARGIN_MS`: a token is refreshed when it has
 *  this long left. A lookup that ran with the token inside this window
 *  may have run unauthenticated, so its null is not trustworthy. */
export const SESSION_REFRESH_MARGIN_MS = 90_000;

/**
 * True when a token expiring at `expMs` was expired or due a refresh at
 * `nowMs`. `null` (expiry unreadable) is NOT stale — the guard must not
 * guess. Pure and exported for the repro test.
 */
export function isSessionTokenStale(expMs: number | null, nowMs: number = Date.now()): boolean {
  if (expMs === null) return false;
  return expMs - nowMs <= SESSION_REFRESH_MARGIN_MS;
}

/** Decode a JWT access token's `exp` claim (seconds) to milliseconds, or
 *  null when the token is not a decodable JWT. Decoding only — no
 *  verification; the expiry is used as a staleness signal, never as an
 *  authorization decision. */
export function accessTokenExpiryMs(token: string): number | null {
  try {
    const payload = token.split(".")[1];
    if (!payload) return null;
    const json = Buffer.from(payload, "base64url").toString("utf8");
    const exp = (JSON.parse(json) as { exp?: unknown }).exp;
    return typeof exp === "number" && Number.isFinite(exp) ? exp * 1000 : null;
  } catch {
    return null;
  }
}

function decodeCookieValue(value: string): string | null {
  // Mirrors @supabase/ssr's chunked-cookie decoding: a `base64-` prefix
  // means the payload is base64url-encoded JSON; otherwise the value is
  // the JSON string itself.
  if (!value.startsWith("base64-")) return value;
  try {
    return Buffer.from(value.slice("base64-".length), "base64url").toString("utf8");
  } catch {
    return null;
  }
}

/**
 * The request access token's expiry (ms), read from the Supabase session
 * cookie (`sb-<ref>-auth-token`, possibly chunked as `.0`, `.1`, …).
 * Pure over the cookie list, so the repro test can feed it fabricated
 * cookies. Returns null when there is no session cookie or it cannot be
 * decoded — never throws.
 */
export function accessTokenExpiryFromCookies(
  all: { name: string; value: string }[],
): number | null {
  const groups = new Map<string, { single: string | null; chunks: Map<number, string> }>();
  for (const c of all) {
    const m = c.name.match(/^(.*-auth-token)(?:\.(\d+))?$/);
    if (!m) continue;
    const group = groups.get(m[1]) ?? { single: null, chunks: new Map() };
    if (m[2] === undefined) group.single = c.value;
    else group.chunks.set(Number(m[2]), c.value);
    groups.set(m[1], group);
  }
  for (const group of groups.values()) {
    const raw =
      group.single ??
      (group.chunks.size > 0
        ? [...group.chunks.entries()].sort((a, b) => a[0] - b[0]).map(([, v]) => v).join("")
        : null);
    if (!raw) continue;
    const decoded = decodeCookieValue(raw);
    if (!decoded) continue;
    try {
      const session = JSON.parse(decoded) as { access_token?: unknown };
      if (typeof session.access_token !== "string") continue;
      const exp = accessTokenExpiryMs(session.access_token);
      if (exp !== null) return exp;
    } catch {
      continue;
    }
  }
  return null;
}

/** Thin request-scope wrapper: expiry of the session cookie on this request. */
export function readRequestAccessTokenExpiryMs(): number | null {
  try {
    return accessTokenExpiryFromCookies(cookies().getAll());
  } catch {
    return null;
  }
}

/**
 * A gated lookup returned zero rows. Decide whether "not found" is honest:
 * throw a load error (the (app) error boundary offers "Try again") when
 * the session token was stale at lookup time, otherwise return null.
 * In demo mode (auth off, service-role client) there is no session to go
 * stale, so null is always genuine.
 */
export async function guardNullResult(): Promise<null> {
  if (AUTH_DISABLED) return null;
  if (isSessionTokenStale(readRequestAccessTokenExpiryMs())) {
    throw new Error(
      "This page could not load — the session may have expired while it was loading. Try again.",
    );
  }
  return null;
}

/**
 * Run a gated lookup; when it returns null, apply the same guard before
 * concluding "not found". Non-null results and thrown errors pass through
 * untouched.
 */
export async function guardNullLookup<T>(
  lookup: () => Promise<T | null>,
): Promise<T | null> {
  const result = await lookup();
  if (result !== null) return result;
  return guardNullResult();
}
