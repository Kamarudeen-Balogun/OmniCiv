import Link from "next/link";
import type { Route } from "next";
import { PageHeader } from "@/components/layout/PageHeader";
import { fetchNotifications } from "@/lib/db/notifications";
import { NotificationsInbox } from "@/components/notifications/NotificationsInbox";

/**
 * Notifications inbox — the full list behind the bell. Newest first,
 * unread first in the eye (bold title + dot), each row linking to the
 * report or analysis it is about. Pre-migration the list is empty, not
 * an error — the table simply is not there yet.
 */
export default async function NotificationsPage() {
  const items = await fetchNotifications(100);
  // Unread rows, not entries — agrees with the bell badge.
  const unread = items.reduce((sum, n) => sum + n.unreadCount, 0);
  return (
    <div>
      <PageHeader
        title="Notifications"
        subtitle={
          unread > 0
            ? `${unread} unread — sign-off steps, comments and mentions land here.`
            : "Sign-off steps, comments and mentions land here."
        }
      />
      {items.length === 0 ? (
        <div className="card p-6 text-center">
          <p className="font-medium">Nothing yet</p>
          <p className="mt-1 text-sm text-muted">
            When a report is sent for review, approved, sent back, or someone comments on your
            work, it will show up here — and in the bell at the top of every page.
          </p>
          <p className="mt-4 text-sm">
            <Link href={"/dashboard" as Route} className="text-accent hover:underline">
              Back to the dashboard
            </Link>
          </p>
        </div>
      ) : (
        <NotificationsInbox items={items} />
      )}
    </div>
  );
}
