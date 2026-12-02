"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import type { Route } from "next";
import { Icon } from "@/components/ui/Icon";
import { useToast } from "@/components/ui/Toast";
import { useOnlineStatus } from "@/lib/offline/useOnlineStatus";
import { offlineDb, indexedDbAvailable, type CachedAnalysis, type OutboxItem } from "@/lib/offline/db";
import { listOutbox, processOutbox } from "@/lib/offline/sync";
import { Math as Tex } from "@/components/compute/Math";
import { summarizeOutbox } from "@/lib/offline/outbox";

function fmtWhen(ts: number): string {
  try {
    return new Date(ts).toLocaleString(undefined, {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

/**
 * Offline & field queue — the one place that shows what field mode holds:
 * runs queued to compute when back online, and saved results cached
 * read-only from visits while online. Everything here reads IndexedDB on
 * this device; nothing is fetched from the server (there may be no
 * connection at all). A cached result is labelled as a cached copy — the
 * full worked calculation lives on the live analysis page.
 */
export function OfflineQueuePage() {
  const online = useOnlineStatus();
  const toast = useToast();
  const [items, setItems] = useState<OutboxItem[]>([]);
  const [cached, setCached] = useState<CachedAnalysis[]>([]);
  const [syncing, setSyncing] = useState(false);
  // Per-item busy flags — without them a retry/discard tap gives no sign
  // anything is happening while the engine sync (5 s+) or the IndexedDB
  // write runs, and a second tap re-fires the same action.
  const [retryingId, setRetryingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [clearing, setClearing] = useState(false);
  const [supported] = useState(() => indexedDbAvailable());

  const refresh = useCallback(async () => {
    if (!indexedDbAvailable()) return;
    const [outbox, cachedList] = await Promise.all([
      listOutbox(),
      offlineDb.cachedAnalyses.orderBy("cachedAt").reverse().toArray(),
    ]);
    setItems(outbox);
    setCached(cachedList);
  }, []);

  useEffect(() => {
    void refresh();
    const id = window.setInterval(refresh, 10_000);
    return () => window.clearInterval(id);
  }, [refresh]);

  const syncNow = async () => {
    if (!online || syncing) return;
    setSyncing(true);
    try {
      const report = await processOutbox();
      await refresh();
      if (report.attempted === 0) {
        toast.success("Nothing to sync", "The queue is empty.");
      } else if (report.synced === report.attempted) {
        toast.success(
          `Synced ${report.synced} run${report.synced === 1 ? "" : "s"}`,
          "Computed by the engine and saved.",
        );
      } else {
        toast.error(
          `${report.failed} run${report.failed === 1 ? "" : "s"} couldn't sync`,
          "The reason is shown on each one — retry from here.",
        );
      }
    } finally {
      setSyncing(false);
    }
  };

  const retryItem = async (id: string) => {
    if (retryingId) return;
    setRetryingId(id);
    try {
      await offlineDb.outbox.update(id, { status: "queued", lastError: null });
      await refresh();
      // Awaited (was fire-and-forget): the button stays in its Retrying…
      // state for the whole engine sync, not just the IndexedDB write.
      await syncNow();
    } finally {
      setRetryingId(null);
    }
  };

  const deleteItem = async (id: string) => {
    if (deletingId) return;
    setDeletingId(id);
    try {
      await offlineDb.outbox.delete(id);
      await refresh();
    } finally {
      setDeletingId(null);
    }
  };

  const clearSynced = async () => {
    if (clearing) return;
    setClearing(true);
    try {
      await offlineDb.outbox.where("status").equals("synced").delete();
      await refresh();
    } finally {
      setClearing(false);
    }
  };

  if (!supported) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-semibold tracking-tight">Offline &amp; field queue</h1>
        <p className="text-sm text-muted">
          This browser can&apos;t open offline storage, so field mode isn&apos;t available here. The
          online app is unaffected.
        </p>
      </div>
    );
  }

  const summary = summarizeOutbox(items);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Offline &amp; field queue</h1>
        <p className="mt-1 text-sm text-muted">
          {online
            ? "You're online. Queued runs sync automatically; you can also sync now."
            : "You're offline. Runs you queue here are stored on this device and will compute through the engine when you're back online."}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={syncNow}
          disabled={!online || syncing || summary.queued + summary.failed === 0}
          className="btn btn-primary h-10 disabled:opacity-40"
        >
          <Icon name="refresh" size={16} className={syncing ? "animate-spin" : ""} />
          {syncing ? "Syncing…" : "Sync now"}
        </button>
        {summary.synced > 0 ? (
          <button
            type="button"
            onClick={clearSynced}
            disabled={clearing}
            className="btn btn-ghost h-10 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {clearing ? (
              <>
                <Icon name="activity" size={16} className="animate-spin" /> Clearing…
              </>
            ) : (
              <>Clear synced ({summary.synced})</>
            )}
          </button>
        ) : null}
        <span className="text-sm text-muted">
          {summary.queued} queued · {summary.failed} failed · {summary.synced} synced
        </span>
      </div>

      <section aria-label="Queued runs">
        <h2 className="text-base font-semibold">Queued runs</h2>
        {items.filter((i) => i.status !== "synced").length === 0 ? (
          <p className="mt-2 text-sm text-muted">
            Nothing queued. From the wizard&apos;s Run step, while offline, choose “Queue this run”
            and it appears here.
          </p>
        ) : (
          <ul className="mt-3 space-y-3">
            {items
              .filter((i) => i.status !== "synced")
              .map((item) => (
                <li key={item.id} className="rounded-lg border border-border p-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-medium">
                        {item.methodName} → {item.projectName}
                      </p>
                      <p className="mt-0.5 text-xs text-faint">
                        Queued {fmtWhen(item.createdAt)}
                        {item.attempts > 0 ? ` · ${item.attempts} attempt${item.attempts === 1 ? "" : "s"}` : ""}
                        {item.note ? ` · “${item.note}”` : ""}
                      </p>
                    </div>
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                        item.status === "syncing"
                          ? "bg-info-soft text-info"
                          : item.status === "failed"
                            ? "bg-danger-soft text-danger"
                            : "bg-warning-soft text-warning"
                      }`}
                    >
                      {item.status === "syncing" ? "Syncing…" : item.status === "failed" ? "Couldn't sync" : "Queued"}
                    </span>
                  </div>
                  {item.status === "failed" && item.lastError ? (
                    <p className="mt-2 text-sm text-muted">{item.lastError}</p>
                  ) : null}
                  <div className="mt-3 flex flex-wrap gap-2">
                    {item.status === "failed" ? (
                      <button
                        type="button"
                        onClick={() => retryItem(item.id)}
                        disabled={!online || retryingId !== null}
                        className="btn btn-soft h-9 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {retryingId === item.id ? (
                          <>
                            <Icon name="activity" size={15} className="animate-spin" /> Retrying…
                          </>
                        ) : (
                          <>
                            <Icon name="refresh" size={15} /> Retry
                          </>
                        )}
                      </button>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => deleteItem(item.id)}
                      disabled={item.status === "syncing" || deletingId !== null}
                      className="btn btn-ghost h-9 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {deletingId === item.id ? (
                        <>
                          <Icon name="activity" size={15} className="animate-spin" /> Discarding…
                        </>
                      ) : (
                        "Discard"
                      )}
                    </button>
                  </div>
                </li>
              ))}
          </ul>
        )}
        {summary.synced > 0 ? (
          <ul className="mt-3 space-y-3">
            {items
              .filter((i) => i.status === "synced")
              .slice(0, 5)
              .map((item) => (
                <li
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-surface-2/40 p-4"
                >
                  <p className="text-sm">
                    <Icon name="check" size={15} className="mr-1.5 inline text-accent" />
                    {item.methodName} → {item.projectName}
                    {item.syncedAt ? ` · synced ${fmtWhen(item.syncedAt)}` : ""}
                  </p>
                  {item.savedSlug ? (
                    <Link
                      href={`/projects/${item.projectSlug}/analyses/${item.savedSlug}` as Route}
                      className="btn btn-soft h-8 text-xs"
                    >
                      View analysis
                    </Link>
                  ) : null}
                </li>
              ))}
          </ul>
        ) : null}
      </section>

      <section aria-label="Cached results">
        <h2 className="text-base font-semibold">Cached results — read-only offline</h2>
        <p className="mt-1 text-sm text-muted">
          Saved analyses you&apos;ve opened while online. Headline results only — the full worked
          calculation, figures and sign-off live on the analysis page once you&apos;re back online.
        </p>
        {cached.length === 0 ? (
          <p className="mt-2 text-sm text-muted">
            Nothing cached yet. Open a saved analysis while online and a copy is kept here.
          </p>
        ) : (
          <ul className="mt-3 space-y-3">
            {cached.map((c) => (
              <li key={c.id} className="rounded-lg border border-border p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-medium">{c.title}</p>
                    <p className="mt-0.5 text-xs text-faint">
                      {c.methodName} · {c.projectName} · cached {fmtWhen(c.cachedAt)}
                      {c.engineVersion ? ` · engine ${c.engineVersion}` : ""}
                    </p>
                  </div>
                  <Link
                    href={`/projects/${c.projectSlug}/analyses/${c.analysisSlug}` as Route}
                    className="btn btn-soft h-8 text-xs"
                  >
                    Open live page
                  </Link>
                </div>
                {c.headline.length > 0 ? (
                  <dl className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {c.headline.map((h) => (
                      <div key={h.symbol} className="rounded-md bg-surface-2/60 px-2.5 py-2">
                        <dt className="text-[0.7rem] font-medium text-faint">
                          <Tex>{h.symbol}</Tex> · {h.label}
                        </dt>
                        <dd className="mono text-sm font-semibold">
                          {h.value}
                          {h.unit ? ` ${h.unit}` : ""}
                        </dd>
                      </div>
                    ))}
                  </dl>
                ) : null}
                <p className="mt-2 text-xs text-faint">
                  Cached copy — check the live page before relying on these numbers.
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-label="What works offline" className="rounded-lg border border-border p-4">
        <h2 className="text-base font-semibold">What works offline</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted">
          <li>Pages you&apos;ve already opened while online open again — the app shell is cached on this device.</li>
          <li>Saved results you&apos;ve viewed are listed above, read-only.</li>
          <li>In the wizard, fill in your inputs and queue the run — it computes through the engine and saves when you&apos;re back online.</li>
          <li>Anything that needs the server — signing in, new projects, reports, comments — waits for a connection, and says so.</li>
        </ul>
      </section>
    </div>
  );
}
