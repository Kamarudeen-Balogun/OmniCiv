/**
 * Inbox grouping — pure, so it is unit-checkable without a database.
 *
 * Comment notifications (comment, comment_reply, mention) collapse per
 * project into ONE entry: the newest comment in the group supplies the
 * title/body/link/time, and `count` is the number of comment rows in the
 * group — it grows as more comments arrive on that project. Every other
 * kind stays one row per entry. A comment row with no project is left
 * ungrouped (it predates the project link).
 */

import { isCommentNotification, type NotificationKind } from "./categories";

export type InboxRow = {
  id: string;
  kind: NotificationKind;
  title: string;
  body: string;
  link: string | null;
  actorName: string | null;
  readAt: string | null;
  createdAt: string;
  /** "3h ago" — rendered server-side so the list needs no client clock. */
  when: string;
  isUnread: boolean;
  projectId: string | null;
};

export type InboxEntry = InboxRow & {
  /** Row ids folded into this entry — one id for a single notification,
   *  every comment row id for a group. Marking the entry read marks them
   *  all read. */
  ids: string[];
  /** Total rows in this entry (1 for a single notification). */
  count: number;
  /** Unread rows in this entry (0 or 1 for a single notification). */
  unreadCount: number;
};

/**
 * Fold rows (newest first, as fetched) into inbox entries. The group's
 * representative fields come from its newest row; the title is rewritten
 * to the grouped form once the final count is known.
 */
export function groupInboxRows(
  rows: InboxRow[],
  projectNames: Map<string, string>,
): InboxEntry[] {
  const entries: InboxEntry[] = [];
  const groups = new Map<string, InboxEntry>();
  for (const row of rows) {
    if (isCommentNotification(row.kind) && row.projectId) {
      const key = `comments:${row.projectId}`;
      const existing = groups.get(key);
      if (existing) {
        existing.ids.push(row.id);
        existing.count += 1;
        if (row.isUnread) existing.unreadCount += 1;
        continue;
      }
      const entry: InboxEntry = {
        ...row,
        ids: [row.id],
        count: 1,
        unreadCount: row.isUnread ? 1 : 0,
      };
      groups.set(key, entry);
      entries.push(entry);
      continue;
    }
    entries.push({
      ...row,
      ids: [row.id],
      count: 1,
      unreadCount: row.isUnread ? 1 : 0,
    });
  }
  for (const entry of entries) {
    // A group is unread while ANY of its rows is unread — not just the
    // newest one — so opening it always clears the whole group.
    entry.isUnread = entry.unreadCount > 0;
    if (entry.isUnread) entry.readAt = null;
    if (entry.count > 1) {
      const name = entry.projectId ? projectNames.get(entry.projectId) : undefined;
      entry.title = name
        ? `${entry.count} comments on "${name}"`
        : `${entry.count} comments on this project`;
    }
  }
  return entries;
}
