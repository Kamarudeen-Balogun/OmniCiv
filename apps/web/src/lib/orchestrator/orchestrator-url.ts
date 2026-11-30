import "server-only";

/**
 * Single source of truth for the orchestrator's URL, mirroring the compute
 * engine's engine-url helper (same misconfigurations tolerated):
 *   • trailing slashes are stripped;
 *   • a trailing "/health" is stripped — ORCHESTRATOR_URL must be the BASE
 *     origin (the code appends /health itself). Pasting the health URL in
 *     is an easy mistake that would otherwise 404 every probe and wake.
 *
 * Server-to-server reads prefer ORCHESTRATOR_URL (can be any scheme /
 * internal host); NEXT_PUBLIC_ORCHESTRATOR_URL is the fallback and the
 * local-dev value.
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

/** Base origin the server should call (health, wake, orchestrate, extract). */
export function orchestratorBaseUrl(): string | undefined {
  return normalize(process.env.ORCHESTRATOR_URL ?? process.env.NEXT_PUBLIC_ORCHESTRATOR_URL);
}

/** Public https base, safe to hand the browser as an "open directly" link. */
export function publicOrchestratorUrl(): string | undefined {
  const url = normalize(process.env.NEXT_PUBLIC_ORCHESTRATOR_URL ?? process.env.ORCHESTRATOR_URL);
  return url && /^https:\/\//i.test(url) ? url : undefined;
}

/** The readiness endpoint for a resolved base. */
export function orchestratorHealthUrl(base: string): string {
  return `${base}/health`;
}
