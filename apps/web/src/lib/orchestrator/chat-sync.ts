/**
 * Cloud sync for chat threads (owner-approved 2026-12-04): the same chats
 * in Chrome, the in-app browser and any new device, surviving a cleared
 * browser. localStorage stays the offline working copy; the `chat_threads`
 * table (migration 20261204220000) holds one row per thread under the
 * owner's account, guarded by RLS (user_id = auth.uid()).
 *
 * Rules:
 *  - Merge is a union — drop NEITHER side on first sync. Per thread,
 *    the newest updatedAt wins; a thread that only exists on one side
 *    is kept and pushed to the other.
 *  - TEXT ONLY: photo bytes never leave the device. Every user-image
 *    turn is stored in the cloud with image: null.
 *  - Deletes propagate: a delete soft-deletes the cloud row
 *    (deleted_at) instead of removing it, so another device holding the
 *    thread locally drops it on its next merge instead of resurrecting
 *    it. A delete made while offline is kept as a local tombstone and
 *    sent when the device is back online.
 *  - Offline or signed-out is silent: every function here returns null
 *    / false instead of throwing, and the caller carries on local-only.
 *    No error is ever shown to the user for a sync failure.
 *
 * The pure merge (mergeCloudThreads) takes plain data and is covered by
 * the jsdom-free harness in ~/workspace/omniciv-diagnosis/
 * cloud-sync-smoke.mts. The Supabase adapter (createSupabaseChatSyncDb)
 * is a thin wrapper over the query builder so the harness can fake it
 * with an in-memory map.
 */

import type { SupabaseClient } from "@supabase/supabase-js";

/** How many threads the merged list holds (two browsers' histories). */
export const MAX_SYNCED_THREADS = 40;

/** Debounce between a local change and its cloud upsert. */
export const SYNC_DEBOUNCE_MS = 1500;

/** A thread larger than this is never uploaded (stays local-only). */
const MAX_CLOUD_THREAD_BYTES = 1_000_000;

/** One thread, in the shape ChatThread stores it. Turns are unknown[]
 *  on purpose — this module must not import the component's Turn union
 *  (that would be a cycle); only the user-image kind is inspected, at
 *  runtime, to strip the photo. */
export type SyncThread = {
  id: string;
  title: string;
  updatedAt: number;
  turns: unknown[];
  picker: unknown;
  memory: unknown;
};

export type SyncChats = { activeId: string | null; threads: SyncThread[] };

/** One chat_threads row, as the adapter returns it (times in ms). */
export type CloudThreadRow = {
  id: string;
  title: string;
  turns: unknown[];
  picker: unknown;
  memory: unknown;
  updated_at: number;
  deleted_at: number | null;
};

/** A delete made while offline, waiting for a connection to propagate. */
export type DeleteTombstone = { id: string; at: number };

export type MergeResult = {
  /** The union, newest first, capped at MAX_SYNCED_THREADS. */
  merged: SyncChats;
  /** Local threads the cloud lacks or holds an older copy of — the
   *  caller upserts these so nothing local-only is ever lost. */
  toPush: SyncThread[];
  /** Cloud rows a local tombstone covers — the caller marks them
   *  deleted in the cloud, then clears the tombstone. */
  toDelete: string[];
  /** Tombstones the cloud copy outgrew (edited after the delete) — the
   *  caller clears these; the delete loses to the newer edit. */
  staleTombstones: string[];
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

/** Strip every photo byte from a thread's turns before they leave the
 *  device. user-image turns keep their name (the question still reads
 *  as "Photo question") with image: null. */
export function stripPhotosFromTurns(turns: readonly unknown[]): unknown[] {
  return turns.map((turn) => {
    if (isRecord(turn) && turn.kind === "user-image") return { ...turn, image: null };
    return turn;
  });
}

/** The cloud row for a thread, or null when it must not be uploaded
 *  (oversize — it stays local-only). deleted_at is always null here:
 *  an upsert is a live thread; deletes go through markDeleted. */
export function serializeThreadForCloud(thread: SyncThread): CloudThreadRow | null {
  const turns = stripPhotosFromTurns(thread.turns);
  let bytes = 0;
  try {
    bytes = JSON.stringify(turns).length;
  } catch {
    return null;
  }
  if (bytes > MAX_CLOUD_THREAD_BYTES) return null;
  return {
    id: thread.id,
    title: thread.title,
    turns,
    picker: thread.picker ?? null,
    memory: thread.memory ?? null,
    updated_at: thread.updatedAt,
    deleted_at: null,
  };
}

function cloudThreadFromRow(row: CloudThreadRow): SyncThread {
  return {
    id: row.id,
    title: row.title,
    updatedAt: row.updated_at,
    turns: Array.isArray(row.turns) ? row.turns : [],
    picker: row.picker ?? null,
    memory: row.memory ?? null,
  };
}

/**
 * Merge a local list with the cloud rows. Union of both sides — a
 * thread that exists on only one side is kept. On conflict the newest
 * updatedAt wins. A soft-deleted cloud row drops the local copy unless
 * the local copy was edited after the delete (then it resurrects and
 * is pushed back up). A local tombstone drops the cloud copy and is
 * reported in toDelete so the caller can send the delete; a tombstone
 * older than the cloud copy is stale and reported so it can be cleared.
 */
export function mergeCloudThreads(
  local: SyncChats,
  cloud: CloudThreadRow[],
  tombstones: DeleteTombstone[] = [],
): MergeResult {
  const tombById = new Map(tombstones.map((t) => [t.id, t.at] as const));
  const cloudById = new Map(cloud.map((row) => [row.id, row] as const));
  const toDelete: string[] = [];
  const staleTombstones: string[] = [];
  const mergedMap = new Map<string, SyncThread>();

  for (const thread of local.threads) {
    const tombAt = tombById.get(thread.id);
    if (tombAt !== undefined && tombAt >= thread.updatedAt) continue;
    mergedMap.set(thread.id, thread);
  }

  for (const row of cloud) {
    const tombAt = tombById.get(row.id);
    if (tombAt !== undefined) {
      if (tombAt >= row.updated_at) {
        if (row.deleted_at === null) toDelete.push(row.id);
        continue;
      }
      staleTombstones.push(row.id);
    }
    const localThread = mergedMap.get(row.id);
    if (row.deleted_at !== null) {
      // Deleted on another device: drop the local copy — unless it was
      // edited here after the delete, in which case it resurrects.
      if (localThread && localThread.updatedAt > row.updated_at) continue;
      mergedMap.delete(row.id);
      continue;
    }
    if (!localThread) {
      mergedMap.set(row.id, cloudThreadFromRow(row));
    } else if (row.updated_at > localThread.updatedAt) {
      mergedMap.set(row.id, cloudThreadFromRow(row));
    }
  }

  const toPush: SyncThread[] = [];
  for (const thread of mergedMap.values()) {
    const row = cloudById.get(thread.id);
    if (!row || thread.updatedAt > row.updated_at) toPush.push(thread);
  }

  const mergedThreads = [...mergedMap.values()]
    .sort((a, b) => b.updatedAt - a.updatedAt)
    .slice(0, MAX_SYNCED_THREADS);
  const mergedIds = new Set(mergedThreads.map((t) => t.id));
  return {
    merged: {
      activeId:
        local.activeId && mergedIds.has(local.activeId)
          ? local.activeId
          : (mergedThreads[0]?.id ?? null),
      threads: mergedThreads,
    },
    toPush,
    toDelete,
    staleTombstones,
  };
}

/* ---- offline delete tombstones (localStorage) ---- */

const DELETED_KEY = "omniciv:orchestrator-chats:deleted-v1";
const MAX_TOMBSTONES = 100;

function storageAvailable(): boolean {
  return typeof localStorage !== "undefined";
}

export function readLocalDeletes(): DeleteTombstone[] {
  if (!storageAvailable()) return [];
  try {
    const raw = localStorage.getItem(DELETED_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as { ids?: unknown };
    if (!Array.isArray(parsed?.ids)) return [];
    return (parsed.ids as unknown[]).filter(
      (t): t is DeleteTombstone =>
        isRecord(t) && typeof t.id === "string" && typeof t.at === "number",
    );
  } catch {
    return [];
  }
}

/** Remember a delete made while offline, so it propagates on the next
 *  successful sync instead of letting the cloud copy resurrect it. */
export function recordLocalDelete(id: string, at: number = Date.now()): void {
  if (!storageAvailable()) return;
  try {
    const kept = readLocalDeletes().filter((t) => t.id !== id);
    kept.push({ id, at });
    localStorage.setItem(
      DELETED_KEY,
      JSON.stringify({ ids: kept.slice(-MAX_TOMBSTONES) }),
    );
  } catch {
    // Non-fatal: the cloud delete is still attempted directly.
  }
}

export function clearLocalDeletes(ids: string[]): void {
  if (!storageAvailable() || ids.length === 0) return;
  try {
    const drop = new Set(ids);
    const kept = readLocalDeletes().filter((t) => !drop.has(t.id));
    localStorage.setItem(DELETED_KEY, JSON.stringify({ ids: kept }));
  } catch {
    // Non-fatal.
  }
}

/* ---- Supabase adapter ---- */

/** The three operations ChatThread needs. Returning null / false means
 *  "sync is unavailable right now" — offline, signed out, or the table
 *  is not there yet. Never throws. */
export type ChatSyncDb = {
  listThreads(): Promise<CloudThreadRow[] | null>;
  upsertThread(thread: SyncThread): Promise<boolean>;
  markDeleted(id: string, atMs: number): Promise<boolean>;
};

function toMs(value: unknown): number | null {
  if (typeof value === "number") return value;
  if (typeof value === "string") {
    const ms = Date.parse(value);
    return Number.isNaN(ms) ? null : ms;
  }
  return null;
}

function rowFromDb(row: Record<string, unknown>): CloudThreadRow | null {
  if (typeof row.id !== "string" || typeof row.title !== "string") return null;
  const updatedAt = toMs(row.updated_at);
  if (updatedAt === null) return null;
  return {
    id: row.id,
    title: row.title,
    turns: Array.isArray(row.turns) ? row.turns : [],
    picker: row.picker ?? null,
    memory: row.memory ?? null,
    updated_at: updatedAt,
    deleted_at: row.deleted_at == null ? null : toMs(row.deleted_at),
  };
}

export function createSupabaseChatSyncDb(
  client: SupabaseClient,
  userId: string,
): ChatSyncDb {
  const table = () => client.from("chat_threads");
  return {
    async listThreads(): Promise<CloudThreadRow[] | null> {
      try {
        // Live rows and soft-deleted rows are fetched separately so a
        // pile of old deletes can never crowd live threads out of the
        // window — the merge needs the deletes to drop local copies.
        const [live, deleted] = await Promise.all([
          table()
            .select("id,title,turns,picker,memory,updated_at,deleted_at")
            .eq("user_id", userId)
            .is("deleted_at", null)
            .order("updated_at", { ascending: false })
            .limit(MAX_SYNCED_THREADS),
          table()
            .select("id,title,turns,picker,memory,updated_at,deleted_at")
            .eq("user_id", userId)
            .not("deleted_at", "is", null)
            .order("updated_at", { ascending: false })
            .limit(MAX_SYNCED_THREADS),
        ]);
        if (live.error || deleted.error) return null;
        const rows = [...(live.data ?? []), ...(deleted.data ?? [])]
          .map((row) => rowFromDb(row as Record<string, unknown>))
          .filter((row): row is CloudThreadRow => row !== null);
        return rows;
      } catch {
        return null;
      }
    },

    async upsertThread(thread: SyncThread): Promise<boolean> {
      const row = serializeThreadForCloud(thread);
      if (!row) return false;
      try {
        const { error } = await table().upsert(
          {
            id: row.id,
            user_id: userId,
            title: row.title,
            turns: row.turns,
            picker: row.picker,
            memory: row.memory,
            updated_at: new Date(row.updated_at).toISOString(),
            deleted_at: null,
          },
          { onConflict: "id" },
        );
        return !error;
      } catch {
        return false;
      }
    },

    async markDeleted(id: string, atMs: number): Promise<boolean> {
      try {
        // updated_at moves with the delete so the delete wins the merge
        // clock on any device that still holds the thread.
        const { error } = await table()
          .update({
            deleted_at: new Date(atMs).toISOString(),
            updated_at: new Date(atMs).toISOString(),
          })
          .eq("id", id)
          .eq("user_id", userId);
        return !error;
      } catch {
        return false;
      }
    },
  };
}

/** The signed-in user's id, or null when signed out / offline. Uses
 *  getUser (verified against the auth server) rather than getSession. */
export async function getSyncUserId(client: SupabaseClient): Promise<string | null> {
  try {
    const { data } = await client.auth.getUser();
    return data.user?.id ?? null;
  } catch {
    return null;
  }
}
