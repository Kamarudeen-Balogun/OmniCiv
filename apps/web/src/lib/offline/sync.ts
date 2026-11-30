/**
 * Outbox sync — runs queued field runs through the engine when back online.
 *
 * Client-only. For each queued (or retryable failed) item it calls the same
 * `saveAnalysisAction` the wizard uses: the server re-runs the stored
 * `ComputeBody` through the deterministic engine and persists the result
 * with full provenance. The browser never computes, never asserts a result,
 * and never writes a row directly — a queued run is saved exactly as if the
 * engineer had pressed Run with a connection.
 *
 * A sync that fails because the engine is asleep or the network dropped
 * leaves the item `failed` with the honest reason, for the next automatic
 * attempt (up to MAX_SYNC_ATTEMPTS) or a manual retry from /offline.
 * Single-flight: two triggers (mount + `online` event) never overlap.
 */
import { offlineDb, indexedDbAvailable, type OutboxItem } from "./db";
import { shouldAutoRetry, nextFailedState } from "./outbox";
import { saveAnalysisAction } from "@/app/(app)/analyses/new/actions";

let syncInFlight = false;

export type SyncReport = {
  attempted: number;
  synced: number;
  failed: number;
  /** True when at least one item synced and the lists should refresh. */
  changed: boolean;
};

export async function processOutbox(): Promise<SyncReport> {
  const report: SyncReport = { attempted: 0, synced: 0, failed: 0, changed: false };
  if (typeof window === "undefined" || !indexedDbAvailable() || syncInFlight) return report;
  if (typeof navigator !== "undefined" && navigator.onLine === false) return report;
  syncInFlight = true;
  try {
    const items = await offlineDb.outbox
      .where("status")
      .anyOf(["queued", "failed"])
      .toArray();
    const due = items.filter(
      (item) => item.status === "queued" || shouldAutoRetry(item),
    );
    for (const item of due) {
      report.attempted += 1;
      await offlineDb.outbox.update(item.id, { status: "syncing" });
      try {
        const res = await saveAnalysisAction({
          projectSlug: item.projectSlug,
          body: item.body,
          material: item.material,
          datasetId: item.datasetId,
        });
        if (res.ok) {
          await offlineDb.outbox.update(item.id, {
            status: "synced",
            syncedAt: Date.now(),
            savedSlug: res.slug ?? null,
            lastError: null,
          });
          report.synced += 1;
          report.changed = true;
        } else {
          const failed = nextFailedState(item, res.error ?? "The engine didn't return a result.");
          await offlineDb.outbox.update(item.id, failed);
          report.failed += 1;
        }
      } catch (err) {
        const failed = nextFailedState(
          item,
          err instanceof Error ? err.message : "Couldn't reach OmniCiv to sync this run.",
        );
        await offlineDb.outbox.update(item.id, failed);
        report.failed += 1;
      }
    }
    return report;
  } finally {
    syncInFlight = false;
  }
}

/** Queue counts for the banner, without pulling the whole table. */
export async function queueCounts(): Promise<{ queued: number; failed: number; syncing: number }> {
  if (!indexedDbAvailable()) return { queued: 0, failed: 0, syncing: 0 };
  const [queued, failed, syncing] = await Promise.all([
    offlineDb.outbox.where("status").equals("queued").count(),
    offlineDb.outbox.where("status").equals("failed").count(),
    offlineDb.outbox.where("status").equals("syncing").count(),
  ]);
  return { queued, failed, syncing };
}

/** All outbox items, newest first, for the /offline page. */
export async function listOutbox(): Promise<OutboxItem[]> {
  if (!indexedDbAvailable()) return [];
  const items = await offlineDb.outbox.toArray();
  return items.sort((a, b) => b.createdAt - a.createdAt);
}
