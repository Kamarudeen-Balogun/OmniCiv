/**
 * Lecturer overall-best board — pure aggregation + ranking, no database
 * here.
 *
 * Owner's idea (2026-12-01): the lecturer sees the overall best across
 * ALL the lessons and ALL the classes they created, not one class at a
 * time. One board per lecturer, ranked by an overall score that combines
 * each student's best class-test scores AND lessons done across every
 * assigned course in every class they teach.
 *
 * The formula (documented on the board itself and in the handover):
 * overall score = the MEAN of the student's best class-test scores across
 * the courses they have attempted in the lecturer's classes, rounded to
 * one decimal. A course never attempted does not count — it would drag
 * the average down for a student who simply hasn't reached that course
 * yet. Ranking uses the displayed (rounded) score, so what you see is
 * what ranks you. Ties break by more lessons completed, then fewer total
 * trials used, then name. Students tied on every ranking key share a
 * rank (competition ranking: 1, 2, 2, 4) — the same rank rule as the
 * per-class board (assignCompetitionRanks in leaderboard.ts).
 *
 * "First-try passes" counts the attempted courses where the best score
 * came on trial 1 AND the course is passed — a first-try pass below the
 * pass mark is not a pass.
 *
 * Class-side data only: best scores, best trials, attempts and lessons
 * done come from the classroom (class_test_attempts + the roster's
 * lessons-done count). Personal points, badges, certificates and personal
 * best scores are never read here — the class/personal separation rule.
 */

import { assignCompetitionRanks } from "./leaderboard";

/** One (student, course) result inside one of the lecturer's classes. */
export type OverallCourseResult = {
  classId: string;
  className: string;
  courseSlug: string;
  title: string;
  /** Best class-test score; null until the first class trial. */
  bestScorePct: number | null;
  /** The trial (1–max) that produced the best score; null when unknown. */
  bestAttempt: number | null;
  /** Class trials used (0–max). */
  attempts: number;
  passed: boolean;
  lessonsDone: number;
  lessonsTotal: number;
};

export type OverallStudentInput = {
  userId: string;
  name: string;
  matricNumber: string | null;
  courses: OverallCourseResult[];
};

export type OverallStudentRow = OverallStudentInput & {
  rank: number;
  /** Mean best score over attempted courses, 1 decimal; -1 when none. */
  overallScore: number;
  attemptedCourses: number;
  lessonsDone: number;
  lessonsTotal: number;
  /** Attempted courses where the best came on trial 1 and the course is passed. */
  firstTryPasses: number;
  /** Total class trials used across attempted courses. */
  totalTrials: number;
  /** Classes this student belongs to (in the aggregated set), by name. */
  classNames: string[];
};

export type OverallBoardBuild = {
  /** Students with at least one class attempt, ranked. */
  ranked: OverallStudentRow[];
  /** Students with no class attempt anywhere — never ranked. */
  notAttempted: { userId: string; name: string }[];
};

type Aggregated = Omit<OverallStudentRow, "rank">;

/** Mean best score over attempted courses, 1 decimal; null when none. */
export function overallScoreOf(courses: OverallCourseResult[]): number | null {
  const scores = courses
    .filter((c) => c.bestScorePct != null)
    .map((c) => c.bestScorePct as number);
  if (scores.length === 0) return null;
  const mean = scores.reduce((a, b) => a + b, 0) / scores.length;
  return Math.round(mean * 10) / 10;
}

function aggregate(input: OverallStudentInput): Aggregated | null {
  const attempted = input.courses.filter((c) => c.bestScorePct != null);
  const overallScore = overallScoreOf(input.courses);
  if (overallScore == null) return null;
  return {
    userId: input.userId,
    name: input.name,
    matricNumber: input.matricNumber,
    courses: input.courses,
    overallScore,
    attemptedCourses: attempted.length,
    lessonsDone: input.courses.reduce((a, c) => a + c.lessonsDone, 0),
    lessonsTotal: input.courses.reduce((a, c) => a + c.lessonsTotal, 0),
    firstTryPasses: attempted.filter((c) => c.bestAttempt === 1 && c.passed).length,
    totalTrials: attempted.reduce((a, c) => a + c.attempts, 0),
    classNames: [...new Set(input.courses.map((c) => c.className))],
  };
}

/** Strictly better on the overall ranking keys — name only orders the display. */
function overallStrictlyBetter(a: Aggregated, b: Aggregated): boolean {
  if (a.overallScore !== b.overallScore) return a.overallScore > b.overallScore;
  if (a.lessonsDone !== b.lessonsDone) return a.lessonsDone > b.lessonsDone;
  if (a.totalTrials !== b.totalTrials) return a.totalTrials < b.totalTrials;
  return false;
}

function compareOverall(a: Aggregated, b: Aggregated): number {
  if (overallStrictlyBetter(a, b)) return -1;
  if (overallStrictlyBetter(b, a)) return 1;
  return a.name.localeCompare(b.name);
}

/**
 * Rank every student with at least one class attempt anywhere in the
 * aggregated set. Students with no attempt go to `notAttempted` unranked.
 */
export function buildOverallBoard(students: OverallStudentInput[]): OverallBoardBuild {
  const aggregated: Aggregated[] = [];
  const notAttempted: { userId: string; name: string }[] = [];
  for (const s of students) {
    const row = aggregate(s);
    if (row) aggregated.push(row);
    else notAttempted.push({ userId: s.userId, name: s.name });
  }
  aggregated.sort(compareOverall);
  return {
    ranked: assignCompetitionRanks(aggregated, overallStrictlyBetter),
    notAttempted,
  };
}
