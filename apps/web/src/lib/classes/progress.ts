/**
 * Roster progress, pure: turn raw Learn + class-test rows into one row per
 * student per assigned course. No database here — the caller supplies the
 * rows and this decides what the lecturer sees.
 *
 * The classroom is separate from personal Learn (owner's rule, 2026-12-01):
 * the score and the pass come ONLY from the student's class attempts
 * (class_test_attempts). A student with no class attempt shows "no test
 * yet" and is never Passed in the class — whatever their personal record
 * says, even a personal pass at 100%. Personal achievements (points,
 * badges, certificates, personal best score) are never read here.
 *
 * Two things are still shared, because they are about learning the material
 * rather than the graded test: lessons done (the student works through the
 * lessons once, in Learn) and checkpoints (the same lesson checks the
 * mastery rule already uses). The pass rule is the same mastery rule Learn
 * itself uses (lib/db/learn-progress.ts): class best score at or above the
 * course pass mark AND every checkpoint in the course passed. A course
 * whose lessons carry no checkpoint blocks is vacuously complete. A
 * student who never opened the course has no rows: lessons done 0, no
 * score, not passed — never an error.
 */

import { resolveMaxTrials } from "@/lib/classes/class-test";

export type RosterCourse = {
  slug: string;
  title: string;
  lessonsTotal: number;
  passPct: number;
  /** Lecturer-set trial budget for this assignment (raw, may be absent);
   *  resolved to the default 3 when unset. */
  maxTrials?: number | null;
};

export type RosterProgressRow = {
  user_id: string;
  path_id: string;
  /** Lessons done only — the personal best score is never selected here,
      so no personal score ever reaches the roster or a student profile. */
  completed_lessons: string[];
};

/** One class attempt aggregate, as stored in class_test_attempts. */
export type ClassTestRow = {
  user_id: string;
  course_slug: string;
  attempts: number;
  best_score_pct: number | null;
  /** The trial (1–max) that produced the best score; null when unknown. */
  best_attempt?: number | null;
};

export type RosterStudentProgress = {
  userId: string;
  courseSlug: string;
  lessonsDone: number;
  lessonsTotal: number;
  /** Best score from class attempts only — null until the first class trial. */
  bestScorePct: number | null;
  /** The trial (1–max) that produced the best score; null when unknown. */
  bestAttempt: number | null;
  /** Class trials used (0–max). */
  classAttempts: number;
  /** Trials this assignment allows (lecturer-set, 3 unless set). */
  maxTrials: number;
  passed: boolean;
  /** Class tests never issue certificates — always false in the roster. */
  hasCertificate: boolean;
};

/**
 * @param pathIdBySlug course slug → learning_paths id, for the assigned courses.
 * @param classRows class_test_attempts rows for these students and courses.
 * @param personalRows course_progress rows — lessons done ONLY; the personal
 *   best score is deliberately never read.
 * @param checkpointsComplete `${userId}:${pathId}` keys that have every
 *   checkpoint passed (a course with no checkpoint blocks counts as
 *   complete for everyone — the caller includes those keys).
 */
export function buildClassRosterProgress(
  studentIds: string[],
  courses: RosterCourse[],
  pathIdBySlug: Map<string, string>,
  classRows: ClassTestRow[],
  personalRows: RosterProgressRow[],
  checkpointsComplete: Set<string>,
): RosterStudentProgress[] {
  const classByKey = new Map<string, ClassTestRow>();
  for (const r of classRows) classByKey.set(`${r.user_id}:${r.course_slug}`, r);
  const personalByKey = new Map<string, RosterProgressRow>();
  for (const r of personalRows) personalByKey.set(`${r.user_id}:${r.path_id}`, r);

  const out: RosterStudentProgress[] = [];
  for (const userId of studentIds) {
    for (const course of courses) {
      const pathId = pathIdBySlug.get(course.slug);
      const classRow = classByKey.get(`${userId}:${course.slug}`);
      const personal = pathId ? personalByKey.get(`${userId}:${pathId}`) : undefined;
      const lessonsDone = personal ? new Set(personal.completed_lessons ?? []).size : 0;
      const bestScorePct = classRow?.best_score_pct ?? null;
      const checkpointsDone = pathId
        ? checkpointsComplete.has(`${userId}:${pathId}`)
        : true;
      out.push({
        userId,
        courseSlug: course.slug,
        lessonsDone,
        lessonsTotal: course.lessonsTotal,
        bestScorePct,
        bestAttempt: classRow?.best_attempt ?? null,
        classAttempts: classRow?.attempts ?? 0,
        maxTrials: resolveMaxTrials(course.maxTrials),
        passed:
          bestScorePct != null &&
          bestScorePct >= course.passPct &&
          checkpointsDone,
        hasCertificate: false,
      });
    }
  }
  return out;
}
