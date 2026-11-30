/**
 * Offline store (Dexie / IndexedDB) — the client-side half of field mode.
 *
 * Two tables, both owned by the browser, never by the server:
 *
 * - `outbox` — analysis runs captured in the field (method + inputs, as the
 *   wizard's own `ComputeBody`) waiting for a connection. Sync re-runs them
 *   through the engine server-side via `saveAnalysisAction`, so a queued run
 *   is never computed in the browser and never trusted on arrival.
 * - `cachedAnalyses` — read-only snapshots of saved analyses the user has
 *   opened while online (headline results only), so a result can still be
 *   read in the field with no signal.
 *
 * No server table backs either of these, so there is no migration. If the
 * browser has no IndexedDB (very old browsers, some private modes) every
 * helper here degrades to a no-op and the app behaves as if offline mode
 * were unavailable — the online path is never blocked by it.
 */
import Dexie, { type Table } from "dexie";
import type { ComputeBody } from "@/lib/compute/run";

/** Lifecycle of a queued field run. */
export type OutboxStatus = "queued" | "syncing" | "failed" | "synced";

/**
 * One queued run. `body` is the wizard's own ComputeBody — the same record
 * the wizard sends to `/api/compute` — so sync is a re-run, not a replay of
 * a result. `note` is the field note the engineer typed at capture time.
 */
export interface OutboxItem {
  id: string;
  projectSlug: string;
  projectName: string;
  method: string;
  methodName: string;
  body: ComputeBody;
  material: { slug: string; name: string } | null;
  datasetId: string | null;
  note: string;
  status: OutboxStatus;
  attempts: number;
  /** Honest reason the last sync attempt failed, if any. */
  lastError: string | null;
  createdAt: number;
  syncedAt: number | null;
  /** Slug of the saved analysis once synced, so the queue can link to it. */
  savedSlug: string | null;
}

/** One headline result line of a cached analysis. Copied from the engine. */
export interface CachedHeadline {
  symbol: string;
  label: string;
  value: number;
  unit: string;
}

/**
 * Read-only snapshot of a saved analysis, written when its detail page is
 * opened while online. Headline results only — the full worked calculation
 * stays server-side; the cached copy says so.
 */
export interface CachedAnalysis {
  id: string;
  projectSlug: string;
  projectName: string;
  analysisSlug: string;
  title: string;
  method: string;
  methodName: string;
  headline: CachedHeadline[];
  engineVersion: string | null;
  computedAt: string | null;
  cachedAt: number;
}

class OfflineDb extends Dexie {
  outbox!: Table<OutboxItem, string>;
  cachedAnalyses!: Table<CachedAnalysis, string>;

  constructor() {
    super("omniciv-offline");
    this.version(1).stores({
      outbox: "id, status, createdAt",
      cachedAnalyses: "id, projectSlug, cachedAt",
    });
  }
}

export const offlineDb = new OfflineDb();

/** True when this browser can actually open IndexedDB. */
export function indexedDbAvailable(): boolean {
  try {
    return typeof indexedDB !== "undefined";
  } catch {
    return false;
  }
}
