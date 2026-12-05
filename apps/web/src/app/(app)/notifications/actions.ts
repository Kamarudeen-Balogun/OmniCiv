"use server";

import { revalidatePath } from "next/cache";
import {
  fetchNotifications,
  markAllNotificationsRead,
  markNotificationsRead,
  updateNotificationPreferences,
  type Notification,
  type NotificationPreferences,
} from "@/lib/db/notifications";

/** Inbox list for the bell dropdown (loads on open, not on every page). */
export async function fetchNotificationsAction(): Promise<Notification[]> {
  return fetchNotifications();
}

/**
 * Mark one inbox entry read. An entry's ids cover every row it folds in,
 * so opening a grouped "Comments" entry marks the whole group read.
 */
export async function markNotificationGroupReadAction(ids: string[]) {
  const res = await markNotificationsRead(ids);
  if (res.ok) revalidatePath("/", "layout");
  return res;
}

export async function markAllNotificationsReadAction() {
  const res = await markAllNotificationsRead();
  if (res.ok) revalidatePath("/", "layout");
  return res;
}

export async function updateNotificationPreferencesAction(prefs: NotificationPreferences) {
  const res = await updateNotificationPreferences(prefs);
  if (res.ok) revalidatePath("/settings");
  return res;
}
