/**
 * Durable resume state for the Settings "Publish reference content" /
 * "Refresh my calculations" runs (ReseedCatalog.tsx).
 *
 * The owner's observation (2026-12-02): "it always start from beginning"
 * — the retry's resume lived only in component state, so leaving Settings
 * or reloading wiped it and the next Publish re-synced all 25 batches.
 * These helpers persist the run's entries in localStorage so a retry
 * resumes even after a reload.
 *
 * Stored shape is minimal on purpose — titles + error state only:
 *   { scope: "catalog" | "examples", entries: [{ title, error? }] }
 * No row counts (the per-batch `detail` strings carry them), no links,
 * no secrets — the seed route's error strings are plain status text
 * ("Unknown track."). The error MESSAGE is kept, not just a flag, so a
 * reloaded results list still shows WHY a batch failed.
 *
 * Rules:
 * - Same-scope only: a stored catalog run resumes only a catalog retry;
 *   an examples run only an examples retry.
 * - A run resumes only when the stored run has at least one failure;
 *   a fully successful run clears the stored record, so a deliberate
 *   re-publish still re-syncs everything.
 * - `resumeStateFor` is the single resume decision: it returns the
 *   stored successes to skip (`kept`) and whether the run resumes.
 */

export type ReseedScope = "catalog" | "examples";

export type StoredReseedEntry = { title: string; error?: string };

export type StoredReseedRun = { scope: ReseedScope; entries: StoredReseedEntry[] };

export const RESEED_RUN_KEY = "omniciv:reseed-run";

export type ReseedStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

function defaultStorage(): ReseedStorage | null {
  if (typeof globalThis === "undefined") return null;
  const ls = (globalThis as { localStorage?: ReseedStorage }).localStorage;
  return ls ?? null;
}

function isStoredReseedRun(value: unknown): value is StoredReseedRun {
  if (typeof value !== "object" || value === null) return false;
  const v = value as { scope?: unknown; entries?: unknown };
  if (v.scope !== "catalog" && v.scope !== "examples") return false;
  if (!Array.isArray(v.entries)) return false;
  return v.entries.every(
    (e) =>
      typeof e === "object" &&
      e !== null &&
      typeof (e as { title?: unknown }).title === "string" &&
      ((e as { error?: unknown }).error === undefined ||
        typeof (e as { error?: unknown }).error === "string"),
  );
}

export function loadStoredReseedRun(
  storage: ReseedStorage | null = defaultStorage(),
): StoredReseedRun | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(RESEED_RUN_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return isStoredReseedRun(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function saveStoredReseedRun(
  run: StoredReseedRun,
  storage: ReseedStorage | null = defaultStorage(),
): void {
  if (!storage) return;
  try {
    storage.setItem(RESEED_RUN_KEY, JSON.stringify(run));
  } catch {
    // Storage full or unavailable — resume is a convenience, never fatal.
  }
}

export function clearStoredReseedRun(
  storage: ReseedStorage | null = defaultStorage(),
): void {
  if (!storage) return;
  try {
    storage.removeItem(RESEED_RUN_KEY);
  } catch {
    // Ignore — see saveStoredReseedRun.
  }
}

/** Strip a run's display entries down to the stored shape (titles +
 *  error state). Row counts (`detail`) and links (`href`) are dropped. */
export function toStoredEntries(
  entries: { title: string; error?: string }[],
): StoredReseedEntry[] {
  return entries.map((e) =>
    e.error ? { title: e.title, error: e.error } : { title: e.title },
  );
}

/** Rebuild a display entry from a stored one. Successes get an honest
 *  generic detail (the per-batch counts were deliberately not stored);
 *  failures keep their stored error message and the "Failed" detail the
 *  run loop assigns. */
export function toDisplayEntry(
  scope: ReseedScope,
  stored: StoredReseedEntry,
): { title: string; detail: string; error?: string } {
  if (stored.error)
    return { title: stored.title, detail: "Failed", error: stored.error };
  return {
    title: stored.title,
    detail:
      scope === "examples"
        ? "Checked in an earlier run"
        : "Synchronized in an earlier run",
  };
}

/** The single resume decision. Returns the stored successes to skip
 *  (`kept`) and whether this run resumes at all. A stored run resumes
 *  only for its own scope and only when it has at least one failure to
 *  re-run; a fully successful stored run (or a wrong scope, or none)
 *  means a fresh run. */
export function resumeStateFor(
  stored: StoredReseedRun | null,
  scope: ReseedScope,
): { resumable: boolean; kept: StoredReseedEntry[] } {
  if (!stored || stored.scope !== scope) return { resumable: false, kept: [] };
  if (!stored.entries.some((e) => e.error))
    return { resumable: false, kept: [] };
  return { resumable: true, kept: stored.entries.filter((e) => !e.error) };
}
