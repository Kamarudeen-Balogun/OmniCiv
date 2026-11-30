import type { IconName } from "@/components/ui/Icon";

/**
 * Learn step 3 — points, streaks and badges (pure definitions; no I/O).
 *
 * The points economy is pegged to the test, which already pays 20 points
 * per question: a checkpoint is one check — half a question — and finishing
 * a lesson is worth one question. A test attempt pays what it earns, best
 * attempt per course only, so retakes never farm points. Every award is
 * first-time-only per (source, id): re-doing something already earned pays
 * nothing, and a retake never erases what was earned.
 */
export const CHECKPOINT_POINTS = 10;
export const LESSON_POINTS = 20;

/** Days in a row needed for the streak badge. */
export const STREAK_BADGE_DAYS = 7;
/** Lifetime points needed for the points badge. */
export const POINTS_BADGE_TOTAL = 1000;

export type BadgeId =
  | "first-check"
  | "first-lesson"
  | "first-test"
  | "first-course"
  | "streak-7"
  | "points-1000";

export type BadgeDef = {
  id: BadgeId;
  title: string;
  /** Names what the student actually did — no mastery claims beyond it. */
  description: string;
  icon: IconName;
};

/** A small set of milestone badges. Each names a real thing the learner did:
 *  a check passed, a lesson finished, a test passed at the mark, a course
 *  passed (test + every check), a week of daily learning, a points total. */
export const BADGES: BadgeDef[] = [
  {
    id: "first-check",
    title: "First check passed",
    description: "Passed your first checkpoint on a worked calculation.",
    icon: "check",
  },
  {
    id: "first-lesson",
    title: "First lesson complete",
    description: "Finished your first lesson.",
    icon: "learn",
  },
  {
    id: "first-test",
    title: "First test passed",
    description: "Scored at or above the pass mark on a course test.",
    icon: "target",
  },
  {
    id: "first-course",
    title: "First course passed",
    description: "Passed a course — test at or above the pass mark with every checkpoint done.",
    icon: "award",
  },
  {
    id: "streak-7",
    title: "7-day streak",
    description: "Learned on 7 days in a row.",
    icon: "activity",
  },
  {
    id: "points-1000",
    title: "1,000 points",
    description: "Earned 1,000 lifetime points across tests, checks and lessons.",
    icon: "sparkle",
  },
];

/** What the badge checks read — all of it derived from saved progress, so a
 *  badge can never be awarded for something the learner didn't do, and
 *  re-earning is impossible by construction. */
export type BadgeBasis = {
  checkpointsPassed: number;
  lessonsCompleted: number;
  testsPassed: number;
  coursesPassed: number;
  /** Null when the activity table is absent (migration not applied): the
   *  streak badge simply stays locked until it exists. */
  streak: number | null;
  points: number;
};

export function evaluateBadges(basis: BadgeBasis): { def: BadgeDef; earned: boolean }[] {
  const earned: Record<BadgeId, boolean> = {
    "first-check": basis.checkpointsPassed > 0,
    "first-lesson": basis.lessonsCompleted > 0,
    "first-test": basis.testsPassed > 0,
    "first-course": basis.coursesPassed > 0,
    "streak-7": (basis.streak ?? 0) >= STREAK_BADGE_DAYS,
    "points-1000": basis.points >= POINTS_BADGE_TOTAL,
  };
  return BADGES.map((def) => ({ def, earned: earned[def.id] }));
}

/**
 * Current daily streak from a set of activity dates ("YYYY-MM-DD", UTC).
 * Counts consecutive days back from today — or from yesterday when today
 * has no activity yet, so a learner who did yesterday's work still sees
 * their streak before today's first check. A missed day breaks the run:
 * the count stops at the first gap.
 *
 * Dates are stored in UTC; the Lagos day boundary is one hour later, so a
 * session just after midnight WAT lands on the previous UTC day. The run
 * still counts consecutive UTC days — it just starts an hour early — so
 * the streak is never inflated, only ever counted on the UTC calendar.
 */
export function currentStreak(dates: string[], today = new Date()): number {
  const set = new Set(dates);
  const iso = (d: Date) => d.toISOString().slice(0, 10);
  const cursor = new Date(today);
  if (!set.has(iso(cursor))) cursor.setUTCDate(cursor.getUTCDate() - 1);
  let n = 0;
  while (set.has(iso(cursor))) {
    n += 1;
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  return n;
}
