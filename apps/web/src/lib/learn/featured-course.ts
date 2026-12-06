import type { CourseMeta, CourseProgress } from "@/lib/data/learn";

/** A test counts as taken when the learner has any attempt, or any recorded
 *  score. The two move together on a personal attempt (recordAttemptAction
 *  sets both in one write); the OR is defensive against legacy rows. */
export function courseTestTaken(p: CourseProgress | undefined): boolean {
  if (!p) return false;
  return p.attempts > 0 || p.bestScorePct != null;
}

/**
 * Pick the courses for the Learn hub's Continue slider (owner's rule,
 * 2026-12-05, extended 2026-12-06 to the last three): the last-visited
 * qualifying courses, most recent first — started but incomplete, or
 * lessons done but test not taken. NEVER a course whose test is already
 * taken, and NEVER a course that was never opened. Returns [] when
 * nothing qualifies, and the banner hides.
 *
 * "Started" is the visit stamp: opening the course (or any lesson in it)
 * stamps lastVisitedAt, so a course the learner only ever opened still
 * counts as started — it is literally where they left off. A passed
 * course never qualifies (mastery means test + checkpoints), and neither
 * does a test-taken one, even when its checkpoints are still pending.
 */
export function pickFeaturedCourses(
  courses: readonly CourseMeta[],
  progressMap: Record<string, CourseProgress>,
  limit = 3,
): CourseMeta[] {
  const qualifying: { course: CourseMeta; at: string }[] = [];
  for (const c of courses) {
    const p = progressMap[c.id];
    if (!p || !p.lastVisitedAt) continue;
    if (p.passed) continue;
    if (courseTestTaken(p)) continue;
    qualifying.push({ course: c, at: p.lastVisitedAt });
  }
  qualifying.sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : 0));
  return qualifying.slice(0, limit).map((q) => q.course);
}

/** The single most-recent qualifying course (the pre-slider rule). */
export function pickFeaturedCourse(
  courses: readonly CourseMeta[],
  progressMap: Record<string, CourseProgress>,
): CourseMeta | undefined {
  return pickFeaturedCourses(courses, progressMap, 1)[0];
}
