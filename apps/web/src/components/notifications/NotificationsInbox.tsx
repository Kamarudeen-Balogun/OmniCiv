"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import type { Route } from "next";
import type { Notification } from "@/lib/db/notifications";
import {
  markAllNotificationsReadAction,
  markNotificationReadAction,
} from "@/app/(app)/notifications/actions";

/**
 * The inbox list: All / Unread filter, tap a row to open its target (and
 * mark it read), "Mark all read" at the top. Rows are links, so a
 * middle-click / long-press still works; the mark-read fires on the tap
 * and never blocks the navigation.
 */
export function NotificationsInbox({ items: initial }: { items: Notification[] }) {
  const router = useRouter();
  const [items, setItems] = useState(initial);
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const [markingAll, setMarkingAll] = useState(false);
  const [, start] = useTransition();

  const unread = items.filter((n) => n.isUnread).length;
  const shown = filter === "unread" ? items.filter((n) => n.isUnread) : items;

  const openItem = (n: Notification) => {
    if (!n.isUnread) return;
    setItems((prev) =>
      prev.map((x) => (x.id === n.id ? { ...x, isUnread: false, readAt: new Date().toISOString() } : x)),
    );
    start(async () => {
      await markNotificationReadAction(n.id);
      router.refresh();
    });
  };

  const markAll = () => {
    setMarkingAll(true);
    start(async () => {
      await markAllNotificationsReadAction();
      setItems((prev) => prev.map((n) => ({ ...n, isUnread: false, readAt: new Date().toISOString() })));
      setMarkingAll(false);
      router.refresh();
    });
  };

  return (
    <div className="card overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3">
        <div className="flex gap-1" role="tablist" aria-label="Filter notifications">
          {(["all", "unread"] as const).map((f) => (
            <button
              key={f}
              type="button"
              role="tab"
              aria-selected={filter === f}
              className={`rounded-full px-3 py-1 text-sm ${filter === f ? "bg-accent text-white" : "text-muted hover:bg-surface-muted"}`}
              onClick={() => setFilter(f)}
            >
              {f === "all" ? `All (${items.length})` : `Unread (${unread})`}
            </button>
          ))}
        </div>
        {unread > 0 ? (
          <button
            type="button"
            className="text-sm text-accent hover:underline disabled:opacity-50"
            onClick={markAll}
            disabled={markingAll}
          >
            {markingAll ? "Marking…" : "Mark all read"}
          </button>
        ) : null}
      </div>
      {shown.length === 0 ? (
        <div className="px-4 py-8 text-center">
          <p className="text-sm text-muted">
            {filter === "unread" ? "No unread notifications." : "No notifications."}
          </p>
          <p className="mt-1 text-xs text-muted">
            Notifications appear here when a teammate mentions you, comments on your work, shares a
            project with you, or when a report moves through sign-off or an invite is accepted
          </p>
        </div>
      ) : (
        <ul>
          {shown.map((n) => (
            <li key={n.id} className="border-b border-border last:border-b-0">
              {n.link ? (
                <Link
                  href={n.link as Route}
                  className="flex items-start gap-3 px-4 py-3 hover:bg-surface-muted"
                  onClick={() => openItem(n)}
                >
                  <NotificationRow n={n} />
                </Link>
              ) : (
                <button
                  type="button"
                  className="flex w-full items-start gap-3 px-4 py-3 text-left hover:bg-surface-muted"
                  onClick={() => openItem(n)}
                >
                  <NotificationRow n={n} />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function NotificationRow({ n }: { n: Notification }) {
  return (
    <>
      <span
        className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${n.isUnread ? "bg-accent" : "bg-border"}`}
        aria-hidden="true"
      />
      <span className="min-w-0">
        <span className={`block text-sm leading-snug ${n.isUnread ? "font-semibold" : ""}`}>{n.title}</span>
        {n.body ? <span className="mt-0.5 block text-sm text-muted">{n.body}</span> : null}
        <span className="mt-0.5 block text-xs text-muted">{n.when}</span>
      </span>
    </>
  );
}
