import "server-only";
import { cookies } from "next/headers";
import { engineBaseUrl, engineHealthUrl } from "./engine-url";
import { ENGINE_LAST_KNOWN_COOKIE } from "@/lib/engine-known";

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

/**
 * The engine version this browser last saw online, from the cookie the
 * client store writes (see lib/engine-known.ts). Server components read it
 * so the SSR first paint can show the last-known version while re-checking
 * instead of a bare "Checking engine…" (re-run failure 10, 2026-12-02).
 * Undefined when no cookie exists (first visit) or it carries no version.
 * Never a live claim — callers must label it as last-known.
 */
export function readLastKnownEngineVersion(): string | undefined {
  try {
    const v = cookies().get(ENGINE_LAST_KNOWN_COOKIE)?.value;
    return v && v.trim() ? v.trim() : undefined;
  } catch {
    return undefined;
  }
}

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
