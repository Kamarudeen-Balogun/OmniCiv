import "server-only";

/**
 * Single source of truth for the compute engine's URL, resolved from the
 * environment and made tolerant of the misconfigurations that otherwise
 * silently break cold-start waking:
 *   • trailing slashes are stripped;
 *   • a trailing "/health" is stripped — COMPUTE_URL must be the BASE origin
 *     (the code appends /health itself). Pasting the health URL in is an easy
 *     mistake that would otherwise 404 every probe and every wake, leaving the
 *     status stuck on "asleep" no matter what the engine is actually doing.
 *
 * Server-to-server reads prefer COMPUTE_URL (can be any scheme / internal host);
 * NEXT_PUBLIC_COMPUTE_URL is the fallback and the local-dev value.
 */
function normalize(raw: string | undefined | null): string | undefined {
  if (!raw) return undefined;
  const url = raw
    .trim()
    .replace(/\/+$/, "") // drop trailing slashes
    .replace(/\/health\/?$/i, "") // tolerate a pasted ".../health"
    .replace(/\/+$/, ""); // and any slash that left behind
  return url || undefined;
}

/** Base origin the server should call (health, wake, compute). Undefined when unset. */
export function engineBaseUrl(): string | undefined {
  return normalize(process.env.COMPUTE_URL ?? process.env.NEXT_PUBLIC_COMPUTE_URL);
}

/** Public https base, safe to hand the browser as an "open engine directly" link. */
export function publicEngineUrl(): string | undefined {
  const url = normalize(process.env.NEXT_PUBLIC_COMPUTE_URL ?? process.env.COMPUTE_URL);
  return url && /^https:\/\//i.test(url) ? url : undefined;
}

/** The readiness endpoint for a resolved base. */
export function engineHealthUrl(base: string): string {
  return `${base}/health`;
}
