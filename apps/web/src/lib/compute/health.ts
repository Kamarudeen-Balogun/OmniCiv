import "server-only";
import { engineBaseUrl, engineHealthUrl } from "./engine-url";

/**
 * Live readiness probe for the deterministic compute engine (services/compute).
 * The dashboard's "System status" uses it to tell the truth instead of a
 * hardcoded "Ready": any failure — not configured, unreachable, timeout, or a
 * non-200 response — resolves to { online: false }. It never throws.
 *
 * Deliberately separate from run.ts so a simple status read doesn't pull the
 * whole compute bridge (every module's example object, RESULT_META, …) into the
 * caller's bundle. The engine URL is resolved via the shared engine-url helper.
 */
export type EngineHealth = { online: boolean; version?: string };

// A touch more patient than before: a just-booted free-tier container answers
// its first request slowly, and 1.5s was tight enough to read a live-but-cold
// engine as "offline". Still short enough that the dashboard's server render
// (which awaits this) isn't held up when the engine is genuinely asleep.
const HEALTH_TIMEOUT_MS = 2500;

export async function checkEngineHealth(): Promise<EngineHealth> {
  const base = engineBaseUrl();
  if (!base) return { online: false };
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), HEALTH_TIMEOUT_MS);
    const res = await fetch(engineHealthUrl(base), {
      cache: "no-store",
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) return { online: false };
    const data = (await res.json().catch(() => null)) as
      | { engine_version?: string; version?: string; status?: string }
      | null;
    return { online: true, version: data?.engine_version ?? data?.version };
  } catch {
    return { online: false };
  }
}
