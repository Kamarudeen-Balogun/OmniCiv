import "server-only";

/**
 * Live readiness probe for the deterministic compute engine (services/compute).
 * The dashboard's "System status" uses it to tell the truth instead of a
 * hardcoded "Ready": any failure — not configured, unreachable, timeout, or a
 * non-200 response — resolves to { online: false }. It never throws.
 *
 * Deliberately separate from run.ts so a simple status read doesn't pull the
 * whole compute bridge (every module's example object, RESULT_META, …) into the
 * caller's bundle. The engine URL is resolved the same way run.ts resolves it.
 */
export type EngineHealth = { online: boolean; version?: string };

export async function checkEngineHealth(): Promise<EngineHealth> {
  const computeUrl = process.env.COMPUTE_URL ?? process.env.NEXT_PUBLIC_COMPUTE_URL;
  if (!computeUrl) return { online: false };
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 1500);
    const res = await fetch(`${computeUrl}/health`, {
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
