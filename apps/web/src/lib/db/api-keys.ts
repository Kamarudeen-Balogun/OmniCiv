import "server-only";
import { getAdminClient } from "@/lib/supabase/admin";
import { getDbContext } from "@/lib/db/context";
import {
  generateApiKey,
  hashApiKey,
  API_KEY_SCOPES,
  type ApiKeyScope,
} from "@/lib/api/keys";

/**
 * API keys — the DB half. Creation/ listing / revocation run through the
 * request context (RLS: owner-only). Authentication runs through the
 * service-role admin client: the v1 routes have no session, the key hash
 * IS the credential, and the lookup must not depend on RLS.
 *
 * Rate limit (v1): 60 requests per key per minute, enforced by the atomic
 * `bump_api_key_usage` counter — one row per key per minute, so the count
 * survives restarts and deploys.
 */

export const API_KEY_RATE_LIMIT_PER_MINUTE = 60;

export type ApiKeyRow = {
  id: string;
  name: string;
  key_prefix: string;
  scopes: string[];
  last_used_at: string | null;
  created_at: string;
  revoked_at: string | null;
};

export type ApiKeyAuth =
  | { ok: true; keyId: string; userId: string; scopes: ApiKeyScope[] }
  | { ok: false; error: string };

export async function createApiKey(input: {
  name: string;
  scopes: ApiKeyScope[];
}): Promise<{ ok: true; key: string; row: ApiKeyRow } | { ok: false; error: string }> {
  const name = input.name.trim();
  if (name.length < 1 || name.length > 80) {
    return { ok: false, error: "Give the key a name (1–80 characters)." };
  }
  const scopes = input.scopes.filter((s): s is ApiKeyScope =>
    (API_KEY_SCOPES as readonly string[]).includes(s),
  );
  if (scopes.length === 0) {
    return { ok: false, error: "Pick at least one scope for the key." };
  }
  const { db, userId } = await getDbContext();
  const generated = generateApiKey();
  const { data, error } = await db
    .from("api_keys")
    .insert({
      user_id: userId,
      name,
      key_prefix: generated.prefix,
      key_hash: generated.hash,
      scopes,
    })
    .select("id, name, key_prefix, scopes, last_used_at, created_at, revoked_at")
    .single();
  if (error || !data) {
    return { ok: false, error: error?.message ?? "Could not create the key." };
  }
  return { ok: true, key: generated.key, row: data as ApiKeyRow };
}

export async function listApiKeys(): Promise<ApiKeyRow[]> {
  const { db } = await getDbContext();
  const { data, error } = await db
    .from("api_keys")
    .select("id, name, key_prefix, scopes, last_used_at, created_at, revoked_at")
    .order("created_at", { ascending: false });
  // Pre-migration the table isn't there yet (42P01) — the Settings page
  // must still render; the card shows an empty list and creation fails
  // honestly with the DB error instead of a 500.
  if (error?.code === "42P01") return [];
  return (data ?? []) as ApiKeyRow[];
}

export async function revokeApiKey(
  id: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const { db } = await getDbContext();
  const { error } = await db
    .from("api_keys")
    .update({ revoked_at: new Date().toISOString() })
    .eq("id", id)
    .is("revoked_at", null);
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

/** Delete a key row outright. The server stores only the hash, so deleting
 *  the row fully retires the key — there is nothing left to authenticate
 *  against. Only offered for revoked keys; active keys revoke first. */
export async function deleteApiKey(
  id: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const { db } = await getDbContext();
  const { error } = await db.from("api_keys").delete().eq("id", id);
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

/** Authenticate a Bearer key: hash lookup, revoked check, then stamp
 *  last_used_at. Never throws — an unauthenticated caller gets a plain
 *  "invalid key" instead of a stack trace. */
export async function authenticateApiKey(key: string): Promise<ApiKeyAuth> {
  const admin = getAdminClient();
  const { data } = await admin
    .from("api_keys")
    .select("id, user_id, scopes, revoked_at")
    .eq("key_hash", hashApiKey(key))
    .maybeSingle();
  if (!data) return { ok: false, error: "Invalid API key." };
  if (data.revoked_at) return { ok: false, error: "This API key was revoked." };
  await admin
    .from("api_keys")
    .update({ last_used_at: new Date().toISOString() })
    .eq("id", data.id);
  const scopes = (data.scopes ?? []).filter((s): s is ApiKeyScope =>
    (API_KEY_SCOPES as readonly string[]).includes(s),
  );
  return { ok: true, keyId: data.id, userId: data.user_id, scopes };
}

/** Fixed-window check for this minute. Returns the remaining allowance and
 *  when the window resets, so the route can answer 429 honestly. */
export async function checkApiKeyRateLimit(keyId: string): Promise<{
  allowed: boolean;
  remaining: number;
  resetAt: string;
}> {
  const admin = getAdminClient();
  const now = new Date();
  const windowStart = new Date(now);
  windowStart.setUTCSeconds(0, 0);
  const resetAt = new Date(windowStart.getTime() + 60_000).toISOString();
  const { data, error } = await admin.rpc("bump_api_key_usage", {
    p_key_id: keyId,
    p_window: windowStart.toISOString(),
  });
  if (error || typeof data !== "number") {
    // The counter failed — fail open on the limit (the key is still
    // authenticated) rather than blocking a paying-for-nothing caller.
    // The failure is visible in the service logs, not to the caller.
    console.error("[api] rate-limit counter failed", error?.message);
    return { allowed: true, remaining: API_KEY_RATE_LIMIT_PER_MINUTE, resetAt };
  }
  return {
    allowed: data <= API_KEY_RATE_LIMIT_PER_MINUTE,
    remaining: Math.max(0, API_KEY_RATE_LIMIT_PER_MINUTE - data),
    resetAt,
  };
}
