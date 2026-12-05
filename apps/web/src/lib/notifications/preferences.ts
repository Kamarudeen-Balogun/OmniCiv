/**
 * Notification preferences — the pure half (no server-only import), so a
 * client component (the Settings card) can read the shape and the
 * defaults. The server half lives in lib/db/notifications.ts and
 * re-exports these.
 *
 * Email has two switches: email at all, and email for report sign-off
 * steps. Comments, replies and mentions are inbox-only and are never
 * emailed (R3), so there is no per-kind email toggle for them — a toggle
 * that promised an email that never comes would be a dead control.
 * (The notification_preferences.email_on_comments column still exists in
 * the database from before R3; it is no longer read or written.)
 */
export type NotificationPreferences = {
  emailEnabled: boolean;
  emailOnSignoff: boolean;
};

export const DEFAULT_PREFERENCES: NotificationPreferences = {
  emailEnabled: true,
  emailOnSignoff: true,
};
