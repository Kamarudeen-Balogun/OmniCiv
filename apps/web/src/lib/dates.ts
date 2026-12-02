/**
 * Small date helpers shared by pages — kept pure so the smoke test can
 * exercise them without rendering anything.
 */

/**
 * Is a due date overdue yet? A due date is due, not overdue, on the day
 * itself: the due day runs to end of day, local time (re-run failure 8,
 * 2026-12-02: a course due 2 Dec was flagged Overdue on 2 Dec itself).
 * `now` defaults to the current time; pass it explicitly in tests.
 */
export function isOverdueAtEndOfDay(dueAt: string | null | undefined, now = new Date()): boolean {
  if (!dueAt) return false;
  const endOfDueDay = new Date(dueAt);
  if (Number.isNaN(endOfDueDay.getTime())) return false;
  endOfDueDay.setHours(23, 59, 59, 999);
  return endOfDueDay.getTime() < now.getTime();
}
