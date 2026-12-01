/**
 * Outbound webhook event catalogue — pure data, no imports. Lives apart
 * from lib/webhooks/sign.ts (which uses node:crypto) so the Settings card
 * can render the event checkboxes without pulling server crypto into the
 * browser bundle.
 */

export const WEBHOOK_EVENTS = [
  "analysis.completed",
  "report.status_changed",
  "project.member_added",
] as const;
export type WebhookEvent = (typeof WEBHOOK_EVENTS)[number];

export const WEBHOOK_EVENT_LABELS: Record<WebhookEvent, string> = {
  "analysis.completed": "Analysis completed",
  "report.status_changed": "Report status changed",
  "project.member_added": "Project member added",
};
