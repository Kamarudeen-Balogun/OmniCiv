import "server-only";
import { orchestratorBaseUrl, orchestratorHealthUrl } from "./orchestrator-url";

/**
 * Live readiness probe for the orchestrator (services/orchestrator), mirroring
 * the compute engine's checkEngineHealth: any failure — not configured,
 * unreachable, timeout, or a non-200 response — resolves to
 * { online: false }. It never throws.
 *
 * Deliberately separate from narrate.ts/extract.ts so a simple status read
 * doesn't pull the narration/extract clients into the caller's bundle.
 */
export type OrchestratorHealth = { online: boolean };

const HEALTH_TIMEOUT_MS = 2500;

export async function checkOrchestratorHealth(): Promise<OrchestratorHealth> {
  const base = orchestratorBaseUrl();
  if (!base) return { online: false };
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), HEALTH_TIMEOUT_MS);
    const res = await fetch(orchestratorHealthUrl(base), {
      cache: "no-store",
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) return { online: false };
    return { online: true };
  } catch {
    return { online: false };
  }
}
