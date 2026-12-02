import type { CourseStatus } from "@/lib/data/learn";

/**
 * Course publish state, shared by the catalog, the class assign gate and
 * the Learn hub.
 *
 * A course whose DB row has no status (publish never ran for it) is
 * "unpublished" — never "coming soon". "Soon" is reserved for a course
 * the author has deliberately marked as coming soon; "unpublished" means
 * the row exists but was never published, and the fix is to run Publish
 * reference content in Settings.
 */
export function courseStatusOf(value: unknown): CourseStatus {
  if (value === "available" || value === "soon" || value === "unpublished") return value;
  return "unpublished";
}

/** Plain-language state, for errors and labels. */
export function courseStatusLabel(status: CourseStatus): string {
  if (status === "available") return "available";
  if (status === "soon") return "coming soon";
  return "not published yet";
}

/** Server-side assign gate (audit finding #1): null when the course may
    be assigned, otherwise the plain error naming the course and its
    state. Only "available" courses can be assigned — a "soon" or
    "unpublished" course 404s for students, so refusing here is what
    keeps the lecturer's "Course assigned" toast honest. */
export function assignCourseRefusal(
  meta: { title: string; status: CourseStatus } | null | undefined,
): string | null {
  if (!meta) return "That course is not in the catalog.";
  if (meta.status === "available") return null;
  if (meta.status === "soon") {
    return `"${meta.title}" is coming soon, so it cannot be assigned yet.`;
  }
  return `"${meta.title}" is not published yet — run Publish reference content in Settings to make it available, then assign it.`;
}
