/**
 * Roster progress, pure: turn raw Learn rows into one row per student per
 * assigned course. No database here — the caller supplies the rows and this
 * decides what the lecturer sees.
 *
 * The pass rule is the same mastery rule Learn itself uses
 * (lib/db/learn-progress.ts): best test score at or above the course pass
 * mark AND every checkpoint in the course passed. A course whose lessons
 * carry no checkpoint blocks is vacuously complete. A student who never
 * opened the course has no progress row: lessons done 0, no score, not
 * passed — never an error.
 */

export type RosterCourse = {
  slug: string;
  title: string;
  lessonsTotal: number;
  passPct: number;
};

export type RosterProgressRow = {
  user_id: string;
  path_id: string;
  completed_lessons: string[];
  best_score_pct: number | null;
};

export type RosterStudentProgress = {
  userId: string;
  courseSlug: string;
  lessonsDone: number;
  lessonsTotal: number;
  bestScorePct: number | null;
  passed: boolean;
  hasCertificate: boolean;
};

/**
 * @param pathIdBySlug course slug → learning_paths id, for the assigned courses.
 * @param checkpointsComplete `${userId}:${pathId}` keys that have every
 *   checkpoint passed (a course with no checkpoint blocks counts as
 *   complete for everyone — the caller includes those keys).
 * @param certificateKeys `${userId}:${pathId}` keys holding a certificate.
 */
export function buildRosterProgress(
  studentIds: string[],
  courses: RosterCourse[],
  pathIdBySlug: Map<string, string>,
  progressRows: RosterProgressRow[],
  checkpointsComplete: Set<string>,
  certificateKeys: Set<string>,
): RosterStudentProgress[] {
  const rowByKey = new Map<string, RosterProgressRow>();
  for (const r of progressRows) rowByKey.set(`${r.user_id}:${r.path_id}`, r);

  const out: RosterStudentProgress[] = [];
  for (const userId of studentIds) {
    for (const course of courses) {
      const pathId = pathIdBySlug.get(course.slug);
      const row = pathId ? rowByKey.get(`${userId}:${pathId}`) : undefined;
      const lessonsDone = row ? new Set(row.completed_lessons ?? []).size : 0;
      const bestScorePct = row?.best_score_pct ?? null;
      const checkpointsDone = pathId
        ? checkpointsComplete.has(`${userId}:${pathId}`)
        : true;
      out.push({
        userId,
        courseSlug: course.slug,
        lessonsDone,
        lessonsTotal: course.lessonsTotal,
        bestScorePct,
        passed:
          bestScorePct != null &&
          bestScorePct >= course.passPct &&
          checkpointsDone,
        hasCertificate: pathId ? certificateKeys.has(`${userId}:${pathId}`) : false,
      });
    }
  }
  return out;
}
