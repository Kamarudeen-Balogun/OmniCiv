import "server-only";
import { createHash, randomBytes } from "node:crypto";
import {
  API_KEY_SCOPES,
  API_KEY_SCOPE_LABELS,
  type ApiKeyScope,
} from "@/lib/api/scopes";

export { API_KEY_SCOPES, API_KEY_SCOPE_LABELS, type ApiKeyScope };

/**
 * API key material — server-only (node:crypto). The scopes live in
 * ./scopes so client components can render them without pulling crypto
 * into the browser bundle.
 *
 * A key is `oc_live_` + 32 random bytes (base64url). The full key is shown
 * once at creation and never stored: only its sha256 hash lives in
 * `api_keys.key_hash`, so a database read can never leak a usable key.
 * `key_prefix` (the first 12 characters) is what the Settings list shows,
 * so the owner can tell keys apart without ever seeing a full secret again.
 */

export const API_KEY_PREFIX = "oc_live_";

export function generateApiKey(): { key: string; prefix: string; hash: string } {
  const key = `${API_KEY_PREFIX}${randomBytes(32).toString("base64url")}`;
  return { key, prefix: key.slice(0, 12), hash: hashApiKey(key) };
}

export function hashApiKey(key: string): string {
  return createHash("sha256").update(key).digest("hex");
}

/** The Authorization header form: `Bearer oc_live_…`. Returns null unless
 *  the header is a Bearer token with the OmniCiv prefix. */
export function parseBearerApiKey(authorization: string | null): string | null {
  if (!authorization) return null;
  const match = /^Bearer\s+(oc_live_\S+)\s*$/.exec(authorization);
  return match ? match[1] : null;
}
