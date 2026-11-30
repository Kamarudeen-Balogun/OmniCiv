/**
 * Outbox helpers — pure functions over queued field runs. No IndexedDB, no
 * network, no React: these are the units the smoke test covers.
 *
 * A queued run is only ever a *request* to compute. Nothing here touches a
 * result — sync re-runs the stored `ComputeBody` through the engine
 * server-side (`saveAnalysisAction`), so the guardrails' "no uncomputed
 * numbers" rule holds for queued runs exactly as for live ones.
 */
import type { ComputeBody } from "@/lib/compute/run";
import type { OutboxItem, OutboxStatus } from "./db";

export const MAX_SYNC_ATTEMPTS = 3;

/** A sync failure that is worth retrying (the engine was asleep or the network dropped). */
export function isRetryableError(message: string | null): boolean {
  if (!message) return true;
  const m = message.toLowerCase();
  return (
    m.includes("couldn't be reached") ||
    m.includes("could not be reached") ||
    m.includes("unreachable") ||
    m.includes("engine") ||
    m.includes("network") ||
    m.includes("fetch") ||
    m.includes("timed out") ||
    m.includes("try again")
  );
}

export function buildOutboxItem(input: {
  projectSlug: string;
  projectName: string;
  method: string;
  methodName: string;
  body: ComputeBody;
  material?: { slug: string; name: string } | null;
  datasetId?: string | null;
  note?: string;
}): { ok: true; item: OutboxItem } | { ok: false; error: string } {
  const projectSlug = input.projectSlug.trim();
  if (!projectSlug) return { ok: false, error: "Pick a project to queue into." };
  if (!input.body || typeof input.body !== "object") {
    return { ok: false, error: "Nothing to queue — the inputs are empty." };
  }
  const method = String(
    (input.body as { method?: unknown }).method ?? input.method ?? "",
  ).trim();
  if (!method) return { ok: false, error: "Pick a method to queue." };
  const id =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `q-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e6).toString(36)}`;
  return {
    ok: true,
    item: {
      id,
      projectSlug,
      projectName: input.projectName.trim() || projectSlug,
      method,
      methodName: input.methodName.trim() || method,
      body: input.body,
      material: input.material ?? null,
      datasetId: input.datasetId ?? null,
      note: (input.note ?? "").trim(),
      status: "queued",
      attempts: 0,
      lastError: null,
      createdAt: Date.now(),
      syncedAt: null,
      savedSlug: null,
    },
  };
}

/** Counts the queue by status, for the banner and the /offline page. */
export function summarizeOutbox(items: OutboxItem[]): {
  queued: number;
  syncing: number;
  failed: number;
  synced: number;
  total: number;
} {
  const out = { queued: 0, syncing: 0, failed: 0, synced: 0, total: items.length };
  for (const item of items) {
    if (item.status === "queued") out.queued += 1;
    else if (item.status === "syncing") out.syncing += 1;
    else if (item.status === "failed") out.failed += 1;
    else if (item.status === "synced") out.synced += 1;
  }
  return out;
}

/** Next state for an item whose sync attempt just failed. */
export function nextFailedState(
  item: OutboxItem,
  error: string,
): { status: OutboxStatus; attempts: number; lastError: string } {
  return {
    status: "failed",
    attempts: item.attempts + 1,
    lastError: error,
  };
}

/** Whether a failed item still deserves another automatic attempt. */
export function shouldAutoRetry(item: OutboxItem): boolean {
  return item.status === "failed" && item.attempts < MAX_SYNC_ATTEMPTS && isRetryableError(item.lastError);
}
