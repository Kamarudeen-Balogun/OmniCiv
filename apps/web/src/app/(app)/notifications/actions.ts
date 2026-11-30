"use server";

import { revalidatePath } from "next/cache";
import {
  fetchNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  updateNotificationPreferences,
  type Notification,
  type NotificationPreferences,
} from "@/lib/db/notifications";

/** Inbox list for the bell dropdown (loads on open, not on every page). */
export async function fetchNotificationsAction(): Promise<Notification[]> {
  return fetchNotifications();
}

export async function markNotificationReadAction(id: string) {
  const res = await markNotificationRead(id);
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
