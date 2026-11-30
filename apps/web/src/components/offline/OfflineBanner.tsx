"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { Route } from "next";
import { Icon } from "@/components/ui/Icon";
import { useOnlineStatus } from "@/lib/offline/useOnlineStatus";
import { queueCounts } from "@/lib/offline/sync";

/**
 * The plain-language offline strip, mounted in the app shell under the top
 * bar. It says exactly what is true and what is queued:
 *
 * - offline: "You're offline — …" + how many runs are queued + a link to the
 *   queue. Pages opened while online still open; new runs must be queued.
 * - online with failed syncs: the failures are named, not hidden.
 * - online with nothing pending: renders nothing.
 *
 * The queue count refreshes on mount, on connectivity changes, and every
 * 15 s while mounted (the queue can change from another tab).
 */
export function OfflineBanner() {
  const online = useOnlineStatus();
  const [counts, setCounts] = useState({ queued: 0, failed: 0, syncing: 0 });

  useEffect(() => {
    let alive = true;
    const refresh = () => {
      void queueCounts().then((c) => {
        if (alive) setCounts(c);
      });
    };
    refresh();
    const id = window.setInterval(refresh, 15_000);
    return () => {
      alive = false;
      window.clearInterval(id);
    };
  }, [online]);

  const pending = counts.queued + counts.syncing;
  if (online && counts.failed === 0 && pending === 0) return null;

  const queueLink = (
    <Link href={"/offline" as Route} className="font-medium underline underline-offset-2">
      View queue
    </Link>
  );

  if (!online) {
    return (
      <div className="border-b border-warning bg-warning-soft/60 px-4 py-2 sm:px-6">
        <p className="mx-auto flex max-w-[1600px] flex-wrap items-center gap-x-2 gap-y-0.5 text-sm">
          <Icon name="alert-triangle" size={15} className="shrink-0 text-warning" />
          <span>
            <strong>You&apos;re offline.</strong> Pages you opened while online still open, and saved
            results you&apos;ve viewed are cached read-only.
            {pending > 0
              ? ` ${pending} run${pending === 1 ? "" : "s"} queued — ${"they'll"} run through the engine when you're back online.`
              : " New runs can be queued from the wizard and will run when you're back online."}
          </span>
          {queueLink}
        </p>
      </div>
    );
  }

  if (counts.failed > 0) {
    return (
      <div className="border-b border-danger bg-danger-soft/50 px-4 py-2 sm:px-6">
        <p className="mx-auto flex max-w-[1600px] flex-wrap items-center gap-x-2 gap-y-0.5 text-sm">
          <Icon name="alert-triangle" size={15} className="shrink-0 text-danger" />
          <span>
            {counts.failed} queued run{counts.failed === 1 ? "" : "s"} couldn&apos;t sync — the reason is
            shown on each one.
          </span>
          {queueLink}
        </p>
      </div>
    );
  }

  return (
    <div className="border-b border-border bg-surface-2/60 px-4 py-2 sm:px-6">
      <p className="mx-auto flex max-w-[1600px] flex-wrap items-center gap-x-2 gap-y-0.5 text-sm text-muted">
        <Icon name="refresh" size={15} className="shrink-0 animate-spin text-primary" />
        <span>
          Syncing {pending} queued run{pending === 1 ? "" : "s"} through the engine…
        </span>
        {queueLink}
      </p>
    </div>
  );
}
