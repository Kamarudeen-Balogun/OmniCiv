"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Route } from "next";
import { Icon } from "@/components/ui/Icon";
import type { Notification } from "@/lib/db/notifications";
import { notificationCategory } from "@/lib/notifications/categories";
import {
  fetchNotificationsAction,
  markAllNotificationsReadAction,
  markNotificationGroupReadAction,
} from "@/app/(app)/notifications/actions";

/**
 * Notification bell in the top app bar (every breakpoint — the header is
 * shared by phone and desktop). The unread badge comes from the server
 * (initialUnread, resolved in the app layout); the list loads on first
 * open so the bell costs no query on pages that never open it. Opening
 * the panel does not mark anything read — only an explicit tap on an
 * item or "Mark all read" does, so nothing is silently cleared.
 */
export function NotificationBell({ initialUnread }: { initialUnread: number }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<Notification[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [unread, setUnread] = useState(initialUnread);
  const [markingAll, setMarkingAll] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const list = await fetchNotificationsAction();
      setItems(list);
      // Unread ROWS, not entries: a grouped "Comments" entry with 3
      // unread comments is 3 unread, so the badge agrees with the
      // layout's server count (fetchUnreadCount).
      setUnread(list.reduce((sum, n) => sum + n.unreadCount, 0));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    if (items === null) void load();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    const onClick = (e: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, [open, items, load]);

  const openItem = async (n: Notification) => {
    setOpen(false);
    if (!n.isUnread) return;
    setUnread((u) => Math.max(0, u - n.unreadCount));
    setItems((prev) => prev?.map((x) => (x.id === n.id ? { ...x, isUnread: false, unreadCount: 0, readAt: new Date().toISOString() } : x)) ?? prev);
    await markNotificationGroupReadAction(n.ids);
  };

  const markAll = async () => {
    setMarkingAll(true);
    try {
      await markAllNotificationsReadAction();
      setUnread(0);
      setItems((prev) => prev?.map((n) => ({ ...n, isUnread: false, unreadCount: 0, readAt: new Date().toISOString() })) ?? prev);
    } finally {
      setMarkingAll(false);
    }
  };

  return (
    <div className="relative" ref={panelRef}>
      <button
        type="button"
        className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-surface text-text hover:bg-surface-muted"
        aria-label={unread > 0 ? `Notifications, ${unread} unread` : "Notifications"}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        <Icon name="bell" size={18} />
        {unread > 0 ? (
          <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-danger px-1 text-[0.65rem] font-semibold text-white">
            {unread > 9 ? "9+" : unread}
          </span>
        ) : null}
      </button>
      {open ? (
        <div
          // Mobile: a fixed sheet under the header, pinned to the viewport
          // with safe side margins. The old absolute dropdown was anchored
          // to the bell, which is NOT at the viewport's right edge (the
          // theme toggle + user menu sit to its right), while its width
          // was sized against the full viewport — so on a phone it ran
          // past the left edge and clipped the "Notifications" heading.
          // Desktop keeps the bell-anchored dropdown (there is slack).
          className="fixed inset-x-4 top-14 z-50 overflow-hidden rounded-xl border border-border bg-surface shadow-lg sm:absolute sm:inset-x-auto sm:right-0 sm:top-11 sm:w-[min(22rem,calc(100vw_-_2rem))]"
          role="menu"
          aria-label="Notifications"
        >
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <span className="font-semibold">Notifications</span>
            <div className="flex items-center gap-2">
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
              {/* "View all" is a button that pushes, not a Link: the
                  dropdown's outside-click handler unmounts the panel on
                  mousedown, which could swallow a Link's click before
                  navigation fired (re-run failure 11c, 2026-12-02 — the
                  dropdown closed without navigating). router.push runs
                  in the handler itself, so it cannot be lost. */}
              <button
                type="button"
                className="text-sm text-accent hover:underline"
                onClick={() => {
                  setOpen(false);
                  router.push("/notifications");
                }}
              >
                View all
              </button>
            </div>
          </div>
          <div className="max-h-[24rem] overflow-y-auto">
            {loading ? (
              <p className="px-4 py-6 text-center text-sm text-muted">Loading…</p>
            ) : items === null ? (
              <p className="px-4 py-6 text-center text-sm text-muted">Loading…</p>
            ) : items.length === 0 ? (
              <p className="px-4 py-6 text-center text-sm text-muted">
                Nothing yet. Sign-off steps, comments and mentions will land here.
              </p>
            ) : (
              <ul>
                {items.slice(0, 10).map((n) => (
                  <li key={n.id} className="border-b border-border last:border-b-0">
                    {n.link ? (
                      <Link
                        href={n.link as Route}
                        className="block px-4 py-3 hover:bg-surface-muted"
                        onClick={() => void openItem(n)}
                      >
                        <NotificationRow n={n} />
                      </Link>
                    ) : (
                      <button type="button" className="block w-full px-4 py-3 text-left hover:bg-surface-muted" onClick={() => void openItem(n)}>
                        <NotificationRow n={n} />
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}

function NotificationRow({ n }: { n: Notification }) {
  const category = notificationCategory(n.kind);
  return (
    <span className="flex items-start gap-2.5">
      <span
        className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${n.isUnread ? "bg-accent" : "bg-border"}`}
        aria-hidden="true"
      />
      <span className="min-w-0">
        <span className="mb-1 flex flex-wrap items-center gap-1.5">
          <span className="rounded-full border border-border bg-surface-muted px-1.5 py-px text-[0.65rem] font-medium text-muted">
            {category.label}
          </span>
          {n.count > 1 ? (
            <span
              className="rounded-full bg-accent px-1.5 py-px text-[0.65rem] font-semibold text-white"
              aria-label={`${n.count} comments in this group`}
            >
              {n.count}
            </span>
          ) : null}
        </span>
        <span className={`block text-sm leading-snug ${n.isUnread ? "font-semibold" : ""}`}>{n.title}</span>
        {n.body ? <span className="mt-0.5 block truncate text-sm text-muted">{n.body}</span> : null}
        <span className="mt-0.5 block text-xs text-muted">{n.when}</span>
      </span>
    </span>
  );
}
