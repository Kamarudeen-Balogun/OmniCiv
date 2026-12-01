import "server-only";
import { NextResponse } from "next/server";
import { parseBearerApiKey, type ApiKeyScope } from "@/lib/api/keys";
import { withCors } from "@/lib/api/cors";
import {
  authenticateApiKey,
  checkApiKeyRateLimit,
  API_KEY_RATE_LIMIT_PER_MINUTE,
} from "@/lib/db/api-keys";

/**
 * Shared auth for the public API (v1). Every v1 route runs this first:
 * Bearer key → hash lookup → revoked check → per-key rate limit
 * (60/minute, DB-backed fixed window). Errors follow the API_SPEC error
 * model: `{ error: { code, message, details } }`.
 *
 * The v1 routes are public in the middleware (no session) — the key IS
 * the credential — so this helper is the entire gate. A missing or bad
 * key is 401, a key without the route's scope is 403, an exhausted
 * minute is 429 with Retry-After.
 */

export type V1Auth = {
  keyId: string;
  userId: string;
  scopes: ApiKeyScope[];
};

export type V1RateLimit = {
  remaining: number;
  resetAt: string;
};

export function v1Error(
  status: number,
  code: string,
  message: string,
  details?: unknown,
): NextResponse {
  // withCors: error bodies must be readable cross-origin too — otherwise a
  // browser tester reports a CORS error instead of the real 401/403/429.
  return withCors(
    NextResponse.json(
      { error: { code, message, ...(details !== undefined ? { details } : {}) } },
      { status },
    ),
  );
}

export function withRateLimitHeaders(
  res: NextResponse,
  limit: V1RateLimit,
): NextResponse {
  res.headers.set("X-RateLimit-Limit", String(API_KEY_RATE_LIMIT_PER_MINUTE));
  res.headers.set("X-RateLimit-Remaining", String(limit.remaining));
  res.headers.set("X-RateLimit-Reset", limit.resetAt);
  return withCors(res);
}

export async function authenticateV1Request(
  req: Request,
): Promise<
  | { auth: V1Auth; rateLimit: V1RateLimit }
  | { response: NextResponse }
> {
  const key = parseBearerApiKey(req.headers.get("authorization"));
  if (!key) {
    return {
      response: v1Error(
        401,
        "unauthorized",
        "Provide an API key as Authorization: Bearer oc_live_… — create one in Settings → API access.",
      ),
    };
  }
  const auth = await authenticateApiKey(key);
  if (!auth.ok) {
    return { response: v1Error(401, "unauthorized", auth.error) };
  }
  const limit = await checkApiKeyRateLimit(auth.keyId);
  if (!limit.allowed) {
    const res = v1Error(
      429,
      "rate_limited",
      `Rate limit exceeded (${API_KEY_RATE_LIMIT_PER_MINUTE} requests/minute for this key). Try again in a minute.`,
    );
    res.headers.set("Retry-After", "60");
    return { response: res };
  }
  return {
    auth: { keyId: auth.keyId, userId: auth.userId, scopes: auth.scopes },
    rateLimit: { remaining: limit.remaining, resetAt: limit.resetAt },
  };
}

export function hasScope(auth: V1Auth, scope: ApiKeyScope): boolean {
  return auth.scopes.includes(scope);
}

export function scopeError(scope: ApiKeyScope): NextResponse {
  return v1Error(
    403,
    "forbidden",
    `This API key does not have the ${scope} scope. Create a key with that scope in Settings → API access.`,
  );
}
