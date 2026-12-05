/**
 * Notification kinds and categories — the pure half (no server-only
 * import), so client components (bell, inbox, settings) and unit checks
 * can read it. The server half lives in lib/db/notifications.ts and
 * re-exports the kind type.
 *
 * Categories (R3): every kind belongs to one visible category so the
 * inbox reads at a glance — Comments, Sign-off, Invites, Sharing.
 * Comment kinds (comment, comment_reply, mention) are inbox-only and
 * NEVER emailed — see kindEmailGroup.
 */

export type NotificationKind =
  | "report_submitted"
  | "report_reviewed"
  | "report_approved"
  | "report_sent_back"
  | "comment"
  | "comment_reply"
  | "mention"
  | "invite_accepted"
  | "shared";

export type NotificationCategoryKey = "comments" | "signoff" | "invites" | "sharing";

export const NOTIFICATION_CATEGORIES: Record<
  NotificationKind,
  { key: NotificationCategoryKey; label: string }
> = {
  report_submitted: { key: "signoff", label: "Sign-off" },
  report_reviewed: { key: "signoff", label: "Sign-off" },
  report_approved: { key: "signoff", label: "Sign-off" },
  report_sent_back: { key: "signoff", label: "Sign-off" },
  comment: { key: "comments", label: "Comments" },
  comment_reply: { key: "comments", label: "Comments" },
  mention: { key: "comments", label: "Comments" },
  invite_accepted: { key: "invites", label: "Invites" },
  shared: { key: "sharing", label: "Sharing" },
};

/** The visible category for a kind. */
export function notificationCategory(kind: NotificationKind): {
  key: NotificationCategoryKey;
  label: string;
} {
  return NOTIFICATION_CATEGORIES[kind];
}

/** True for the comment family — the kinds that group per project. */
export function isCommentNotification(kind: NotificationKind): boolean {
  return NOTIFICATION_CATEGORIES[kind].key === "comments";
}

/**
 * Which preference group gates email for a kind; null means never emailed.
 * Comments, replies and mentions are inbox-only (R3): they never trigger
 * mail, whatever the saved preference says. Sign-off steps are emailed
 * when the recipient has sign-off email on; invites and shares were
 * never emailed.
 */
export function kindEmailGroup(kind: NotificationKind): "signoff" | null {
  switch (kind) {
    case "report_submitted":
    case "report_reviewed":
    case "report_approved":
    case "report_sent_back":
      return "signoff";
    case "comment":
    case "comment_reply":
    case "mention":
    case "invite_accepted":
    case "shared":
      return null;
  }
}
