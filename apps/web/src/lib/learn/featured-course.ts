import type { CourseMeta, CourseProgress } from "@/lib/data/learn";

/** A test counts as taken when the learner has any attempt, or any recorded
 *  score. The two move together on a personal attempt (recordAttemptAction
 *  sets both in one write); the OR is defensive against legacy rows. */
export function courseTestTaken(p: CourseProgress | undefined): boolean {
  if (!p) return false;
  return p.attempts > 0 || p.bestScorePct != null;
}

/**
 * Pick the course for the Learn hub's Continue banner (owner's rule,
 * 2026-12-05): ONLY the last-visited qualifying course — started but
 * incomplete, or lessons done but test not taken. NEVER a course whose
 * test is already taken, and NEVER a course that was never opened.
 * Returns undefined when nothing qualifies, and the banner hides.
 *
 * "Started" is the visit stamp: opening the course (or any lesson in it)
 * stamps lastVisitedAt, so a course the learner only ever opened still
 * counts as started — it is literally where they left off. A passed
 * course never qualifies (mastery means test + checkpoints), and neither
 * does a test-taken one, even when its checkpoints are still pending.
 */
export function pickFeaturedCourse(
  courses: readonly CourseMeta[],
  progressMap: Record<string, CourseProgress>,
): CourseMeta | undefined {
  let best: CourseMeta | undefined;
  let bestAt = "";
  for (const c of courses) {
    const p = progressMap[c.id];
    if (!p || !p.lastVisitedAt) continue;
    if (p.passed) continue;
    if (courseTestTaken(p)) continue;
    if (p.lastVisitedAt > bestAt) {
      bestAt = p.lastVisitedAt;
      best = c;
    }
  }
  return best;
}
