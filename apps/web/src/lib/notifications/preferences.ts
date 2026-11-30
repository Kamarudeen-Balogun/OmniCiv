/**
 * Notification preferences — the pure half (no server-only import), so a
 * client component (the Settings card) can read the shape and the
 * defaults. The server half lives in lib/db/notifications.ts and
 * re-exports these.
 */
export type NotificationPreferences = {
  emailEnabled: boolean;
  emailOnComments: boolean;
  emailOnSignoff: boolean;
};

export const DEFAULT_PREFERENCES: NotificationPreferences = {
  emailEnabled: true,
  emailOnComments: true,
  emailOnSignoff: true,
};
