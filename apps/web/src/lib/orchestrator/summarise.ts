import "server-only";

import type { ThreadMemory } from "@/lib/orchestrator/thread-memory";

/**
 * Thread summarisation, via the orchestrator's /summarise-thread.
 *
 * The prose half of thread memory: at most 3 sentences carrying
 * decisions and questions only — never a number (the orchestrator
 * rejects any model sentence containing a digit in code and falls
 * back to the deterministic brief, so the summary can never drift a
 * digit; the structured record already carries every number).
 *
 * Called lazily, when a thread crosses the compaction threshold and
 * its stored summary is stale. Best-effort by design: any failure —
 * unconfigured, unreachable, bad response — returns null instead of
 * throwing, and the thread works fine without a summary.
 */

function orchestratorBaseUrl(): string | undefined {
  const raw = (process.env.ORCHESTRATOR_URL ?? "").trim().replace(/\/+$/, "");
  return raw || undefined;
}

export async function summariseThread(
  memory: ThreadMemory | null,
  recentQuestions: string[],
): Promise<string | null> {
  const base = orchestratorBaseUrl();
  if (!base) return null;
  try {
    const res = await fetch(`${base}/summarise-thread`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        memory: memory ?? {},
        recent_questions: recentQuestions.filter(
          (q) => typeof q === "string" && q.trim(),
        ),
      }),
      signal: AbortSignal.timeout(30_000),
    });
    if (!res.ok) return null;
    const body = (await res.json().catch(() => ({}))) as {
      summary?: unknown;
    };
    return typeof body.summary === "string" && body.summary.trim()
      ? body.summary.trim()
      : null;
  } catch {
    return null;
  }
}
