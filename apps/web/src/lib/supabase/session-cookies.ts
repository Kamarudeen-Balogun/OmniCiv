/**
 * Pure session-cookie helpers (no `next/*` imports — usable from middleware,
 * Server Components, and plain-node tests alike).
 *
 * Why this file exists: the session dies "very often" (owner, 2026-12-03)
 * because the REFRESH fails, not because the token lifetime is short
 * (Auth config, measured live: jwt_exp = 3600, rotation on, reuse
 * interval 10 s — all defaults). Every PostgREST query calls
 * `_getSessionToken()` → `getSession()`, and auth-js refreshes on demand
 * whenever the access token is inside its 90 s `EXPIRY_MARGIN_MS`.
 * Every db function builds a FRESH server client from the same stale
 * request cookies (in a Server Component `cookies().set()` throws and
 * @supabase/ssr swallows it, so a rotation is never persisted
 * in-request), so one slow render presents the SAME refresh token to
 * GoTrue over and over, spaced by query latency. GoTrue tolerates reuse
 * only inside the 10 s window; any presentation after that REVOKES the
 * whole refresh-token family — the browser's tokens are dead, the next
 * request's refresh fails, and the user is signed out. The middleware
 * has the same flaw across concurrent requests: auth-js's single-flight
 * (`refreshingDeferred`), failure cooldown and commit guard are all
 * PER-CLIENT-INSTANCE, and every middleware invocation builds a fresh
 * client, so parallel prefetch/RSC requests each present the stale
 * token. The fix (refresh-coordinator + the render overlay) makes sure
 * each refresh token is presented at most once per rotation.
 *
 * Cookie format mirrors @supabase/ssr (`sb-<ref>-auth-token`, value
 * `base64-` + base64url(JSON), chunked as `.0`, `.1`, … when long) and
 * the null-guard's reader — kept here so middleware can read the
 * session without importing the server-only null-guard module.
 */

export interface ParsedSession {
  access_token: string;
  refresh_token: string;
  /** `expires_at` from the stored session, seconds since epoch. */
  expires_at: number;
  user?: unknown;
}

/** Mirrors auth-js `EXPIRY_MARGIN_MS` (3 ticks × 30 s) and the null-guard. */
export const SESSION_REFRESH_MARGIN_MS = 90_000;

/** True when a token expiring at `expMs` was expired or due a refresh. */
export function isTokenStale(expMs: number | null, nowMs: number = Date.now()): boolean {
  if (expMs === null) return false;
  return expMs - nowMs <= SESSION_REFRESH_MARGIN_MS;
}

/**
 * The cookie name auth-js stores the session under for a Supabase URL:
 * `sb-<first host label>-auth-token` (verified against supabase-js
 * 2.112.3: `sb-fdphksquwusmblpiumwp-auth-token` for the real project,
 * `sb-127-auth-token` for a 127.0.0.1 test URL). Used to seed a fresh
 * session into a client's storage read before the client exists.
 */
export function storageKeyForSupabaseUrl(supabaseUrl: string): string {
  try {
    return `sb-${new URL(supabaseUrl).hostname.split(".")[0]}-auth-token`;
  } catch {
    return "sb-supabase-auth-token";
  }
}

function base64UrlDecodeToString(input: string): string | null {
  try {
    const base64 = input.replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  } catch {
    return null;
  }
}

function decodeCookieValue(value: string): string | null {
  if (!value.startsWith("base64-")) return value;
  return base64UrlDecodeToString(value.slice("base64-".length));
}

/** Decode a JWT access token's `exp` claim (seconds) to milliseconds. */
export function accessTokenExpiryMs(token: string): number | null {
  try {
    const payload = token.split(".")[1];
    if (!payload) return null;
    const json = base64UrlDecodeToString(payload);
    if (!json) return null;
    const exp = (JSON.parse(json) as { exp?: unknown }).exp;
    return typeof exp === "number" && Number.isFinite(exp) ? exp * 1000 : null;
  } catch {
    return null;
  }
}

/**
 * The session stored in the request cookies, or null when there is no
 * session cookie or it cannot be decoded. Never throws. Prefers the
 * first decodable group when several `*-auth-token` cookies are present.
 */
export function readSessionFromCookies(
  all: { name: string; value: string }[],
): ParsedSession | null {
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
      const session = JSON.parse(decoded) as {
        access_token?: unknown;
        refresh_token?: unknown;
        expires_at?: unknown;
        user?: unknown;
      };
      if (typeof session.access_token !== "string") continue;
      if (typeof session.refresh_token !== "string") continue;
      if (typeof session.expires_at !== "number" || !Number.isFinite(session.expires_at)) continue;
      return {
        access_token: session.access_token,
        refresh_token: session.refresh_token,
        expires_at: session.expires_at,
        user: session.user,
      };
    } catch {
      continue;
    }
  }
  return null;
}
