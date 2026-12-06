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

/**
 * Write-health floor for the points ledger (audit finding 17, Dec 2026):
 * the minimum lifetime total a learner's saved achievements should have
 * banked. Every award pays its base or more — a checkpoint 10, a lesson
 * 20, a test its best-attempt points — because the streak multiplier is
 * always ≥ ×1 and only ever increases what is banked. So a ledger total
 * below this floor means some award never landed (the Dec-1 failure mode:
 * RLS blocked the writes while the aggregates kept recording the
 * achievements), not that the learner earned less. Achievements from
 * before the ledger existed that were never backfilled also sit below
 * the floor — which is why the signal says "may be incomplete", never
 * "is broken".
 */
export function expectedPointsMinimum(args: {
  checkpointsPassed: number;
  lessonsCompleted: number;
  /** Sum of best-attempt points across courses (course_progress). */
  testBestTotal: number;
}): number {
  return (
    args.checkpointsPassed * CHECKPOINT_POINTS +
    args.lessonsCompleted * LESSON_POINTS +
    args.testBestTotal
  );
}

/** True when a ledger total that exists is below the floor its saved
 *  achievements imply. Null (ledger absent) is not short — it is
 *  unknown, and the caller already flags that separately. */
export function ledgerIsShort(ledgerTotal: number | null, expectedMinimum: number): boolean {
  return ledgerTotal != null && ledgerTotal < expectedMinimum;
}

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

/** Per-day step of the streak multiplier. */
export const STREAK_MULTIPLIER_STEP = 0.1;
/** Hard cap of the streak multiplier (reached on day 11). */
export const STREAK_MULTIPLIER_CAP = 2;

/**
 * Points multiplier for a streak of N consecutive days: ×1 on day 1,
 * +0.1 per day, capped at ×2 from day 11. A missing or ended streak pays ×1.
 * Tenths are kept as integers so the step and the cap are exact.
 */
export function streakMultiplier(streak: number): number {
  if (!Number.isFinite(streak) || streak <= 1) return 1;
  return Math.min(20, 10 + (Math.floor(streak) - 1)) / 10;
}

/**
 * Points actually paid for a base award at this streak. Base awards are
 * multiples of 10 and the multiplier has one decimal, so the product is an
 * integer; round defensively so a float artefact never banks a fraction.
 */
export function multipliedPoints(base: number, streak: number): number {
  return Math.max(0, Math.round(base * streakMultiplier(streak)));
}

/** Display form: "×1.6", "×2" — no trailing ".0". */
export function formatMultiplier(multiplier: number): string {
  return `×${Number.isInteger(multiplier) ? String(multiplier) : multiplier.toFixed(1)}`;
}

/**
 * Result-page points wording (QuizRunner, D3 follow-up).
 *
 * `earned` is the attempt's test score; `pointsAwarded` is what the
 * attempt actually added to the lifetime total (undefined for class
 * tests, which bank no Learn points). The page may say the learner
 * "earned N points" only when the attempt banked something: on a
 * 0-add retake the score stays visible as the test score, never as
 * points earned — a success message must mean success.
 */
export function resultPointsCopy(pointsAwarded: number | undefined): {
  /** Whether the pass sub-line may carry its "and earned N points" clause. */
  showEarnedClause: boolean;
  /** Label for the earned/total stat. */
  statLabel: "Points earned" | "Test score";
} {
  const bankedNothing = pointsAwarded === 0;
  return {
    showEarnedClause: !bankedNothing,
    statLabel: bankedNothing ? "Test score" : "Points earned",
  };
}

/**
 * The number the pass sub-line's "and earned N points" clause prints.
 *
 * The clause must state what the attempt actually banked — the delta
 * (`pointsAwarded`), not the attempt's test score. First pass: delta
 * equals the score, so the line is unchanged. Improved retake (best
 * 150/200, retake 200/200, banks +50): the clause reads "earned 50
 * points", not 200. Class tests carry no `pointsAwarded` and fall
 * back to the attempt score, as today.
 */
export function earnedClausePoints(pointsAwarded: number | undefined, earned: number): number {
  return pointsAwarded ?? earned;
}

/**
 * The "Best attempt" restatement on a 0-add retake (owner-approved
 * 2026-12-06). The +0 line says the retake added nothing; this line
 * makes that verifiable on the spot by restating the EARNED best —
 * course_progress.bestPoints, the same number the course page shows
 * (since 2026-12-06; the ledger's banked best read wrong there
 * because the streak multiplier inflates it: 200 earned banked as
 * 220). It appears ONLY on a 0-add retake of a personal test: first
 * passes and improved retakes already state what was actually added,
 * and class tests carry no `pointsAwarded` (undefined here) so they
 * never show it. When the best is unknown (`bestAttemptPoints`
 * absent) or nothing was ever earned (best 0, e.g. a first attempt
 * that scored 0), there is nothing to restate — return null and the
 * page shows no line rather than an invented or empty claim.
 */
export function bestAttemptLine(
  pointsAwarded: number | undefined,
  bestAttemptPoints: number | undefined,
): string | null {
  if (pointsAwarded !== 0) return null;
  if (bestAttemptPoints == null || bestAttemptPoints <= 0) return null;
  return `Best attempt: ${bestAttemptPoints} points — already counted`;
}

/**
 * The one-line explanation of a 0-add retake (owner-approved
 * 2026-12-06): the +0 line says the retake added nothing, the best
 * line restates the earned best — this line says WHY nothing was
 * added, by stating what the best attempt actually banked. It appears
 * ONLY on a 0-add retake of a personal test, next to the best line.
 *
 * Honesty rules — the page may state a number only when the data
 * behind it is known:
 * - The banked best (`bankedBest`) comes from the ledger row
 *   (`awardPoints` "max" path); when the ledger couldn't be read it
 *   is absent and there is no line rather than an invented number.
 * - The ledger row holds max(multiplied points) and the multiplier is
 *   always ≥ ×1, so a banked best below the earned best contradicts
 *   the ledger — no line, not a number the data disowns.
 * - The streak multiplier is NOT stored per award, so it is stated
 *   only when it is derivable: exactly one (score, multiplier) pair
 *   produces the banked best, and that pair's score IS the earned
 *   best. Every test question pays 20 points, so scores are multiples
 *   of 20, and awards are round(score × multiplier) with the
 *   multiplier one of ×1.0…×2.0 in 0.1 steps (streak day 1…11+).
 *   Ambiguity is real — 200 × 1.2 and 120 × 2.0 both bank 240 — so a
 *   ratio that merely looks like a valid multiplier is not enough.
 *   When the multiplier can't be derived, the line states the banked
 *   best without one.
 * - "First pass" is claimed only when the best provably came from the
 *   first attempt: this is the first retake (`attemptsAfter === 2`,
 *   so exactly one prior attempt set the best). Any later retake says
 *   "best attempt" — the best may have been set by a later retake,
 *   and the page cannot tell which attempt set it.
 */
export function zeroAddExplainerLine(
  pointsAwarded: number | undefined,
  earnedBest: number | undefined,
  bankedBest: number | undefined,
  attemptsAfter?: number,
): string | null {
  if (pointsAwarded !== 0) return null;
  if (earnedBest == null || earnedBest <= 0) return null;
  if (bankedBest == null || bankedBest <= 0) return null;
  if (bankedBest < earnedBest) return null;
  const subject = attemptsAfter === 2 ? "first pass" : "best attempt";
  if (bankedBest === earnedBest) {
    return `Your ${subject} already banked ${bankedBest} points — retakes can't add to a best already counted.`;
  }
  const multiplier = deriveBankedMultiplier(earnedBest, bankedBest);
  if (multiplier == null) {
    return `Your ${subject} already banked ${bankedBest} points — retakes can't add to a best already counted.`;
  }
  return `Your ${subject} banked ${bankedBest} points at a ${formatMultiplier(multiplier)} streak; retakes can't add to a best already banked.`;
}

/**
 * The streak multiplier that priced the banked best, or null when it
 * cannot be derived. Derivable only when exactly one (score,
 * multiplier) pair produces the banked best AND that pair's score is
 * the earned best — i.e. the banked best provably came from the
 * earned-best attempt. Any pair with a lesser score means a lower
 * scoring attempt at a higher multiplier could have banked it instead
 * (200 × 1.2 = 120 × 2.0 = 240), so the multiplier is not the best
 * attempt's and is not stated.
 */
function deriveBankedMultiplier(earnedBest: number, bankedBest: number): number | null {
  let found: number | null = null;
  for (let streak = 1; streak <= 11; streak += 1) {
    const multiplier = streakMultiplier(streak);
    for (let score = 20; score <= earnedBest; score += 20) {
      if (multipliedPoints(score, streak) === bankedBest) {
        if (score !== earnedBest) return null;
        if (found != null) return null;
        found = multiplier;
      }
    }
  }
  return found;
}
export type PointsToday = {
  /** Sum of points on rows first created today. */
  total: number;
  /** The latest new award today, or null when there is none. */
  last: {
    points: number;
    source: "checkpoint" | "lesson" | "test";
    /** Course slug — the first segment of the row's source_id. */
    courseSlug: string;
    /** ISO timestamp the award was created. */
    at: string;
  } | null;
};

/**
 * Pure summary of one day's new awards from ledger rows. Only rows first
 * created today count: a test row whose best improves later keeps its
 * original created_at, and the improvement delta is not stored anywhere,
 * so counting it would invent a number. The day is the learner's local
 * day (toLocaleDateString), so "today" and the displayed time agree.
 */
export function summarizePointsToday(
  rows: { source: string; source_id: string; points: number; created_at: string }[],
  todayIso: string,
): PointsToday | null {
  // Compare local days on both sides: created_at is a UTC timestamp, so
  // slice(0, 10) would be the UTC day, not the learner's day.
  const today = rows.filter(
    (r) => new Date(r.created_at).toLocaleDateString("en-CA") === todayIso,
  );
  if (today.length === 0) return null;
  const total = today.reduce((s, r) => s + (r.points ?? 0), 0);
  const latest = today.reduce((a, b) => (b.created_at > a.created_at ? b : a));
  const source =
    latest.source === "lesson" || latest.source === "test" ? latest.source : "checkpoint";
  return {
    total,
    last: {
      points: latest.points ?? 0,
      source,
      courseSlug: (latest.source_id ?? "").split(":")[0] ?? "",
      at: latest.created_at,
    },
  };
}

const isoDay = (d: Date) => d.toISOString().slice(0, 10);

/**
 * Active days in the run ending at `end` (inclusive). A day present only in
 * `restores` is a forgiven gap: it bridges the run without counting as a
 * day, so a restored streak counts the days actually learned — a 5-day
 * streak missed by one day and restored returns as 6, not 1 and not 7.
 */
function runEndingAt(active: Set<string>, restores: Set<string>, end: Date): number {
  const cursor = new Date(end);
  let n = 0;
  for (;;) {
    const day = isoDay(cursor);
    if (active.has(day)) {
      n += 1;
    } else if (!restores.has(day)) {
      break;
    }
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  return n;
}

/**
 * Current daily streak from a set of activity dates ("YYYY-MM-DD", UTC),
 * plus the forgiven-gap days (`restoreDates`, one per restored streak).
 * Counts consecutive days back from today — or from yesterday when today
 * has no activity yet, so a learner who did yesterday's work still sees
 * their streak before today's first check. A missed day breaks the run,
 * unless a restore row bridges it (see runEndingAt): the count stops at
 * the first gap that was never forgiven.
 *
 * Dates are stored in UTC; the Lagos day boundary is one hour later, so a
 * session just after midnight WAT lands on the previous UTC day. The run
 * still counts consecutive UTC days — it just starts an hour early — so
 * the streak is never inflated, only ever counted on the UTC calendar.
 */
export function currentStreak(
  dates: string[],
  today = new Date(),
  restoreDates: string[] = [],
): number {
  const active = new Set(dates);
  const restores = new Set(restoreDates);
  const cursor = new Date(today);
  if (!active.has(isoDay(cursor))) cursor.setUTCDate(cursor.getUTCDate() - 1);
  return runEndingAt(active, restores, cursor);
}

/**
 * The streak's state, for the multiplier and the restore offer. `live`
 * means the run is unbroken (today or yesterday active). `restorable`
 * means the run broke exactly one day ago — the last activity was 2 days
 * ago, so exactly one day was missed — and the run before the gap is
 * `preBreak`: learning today brings the streak back as preBreak + 1.
 * `none` means no run to restore (last activity 3+ days ago, or never).
 */
export type StreakState =
  | { kind: "live"; streak: number }
  | { kind: "restorable"; preBreak: number }
  | { kind: "none" };

export function streakState(
  dates: string[],
  restoreDates: string[] = [],
  today = new Date(),
): StreakState {
  const live = currentStreak(dates, today, restoreDates);
  if (live > 0) return { kind: "live", streak: live };
  const active = new Set(dates);
  const twoDaysAgo = new Date(today);
  twoDaysAgo.setUTCDate(twoDaysAgo.getUTCDate() - 2);
  if (!active.has(isoDay(twoDaysAgo))) return { kind: "none" };
  // Exactly one missed day (yesterday): the run before the gap is what a
  // restore brings back. Earlier forgiven gaps inside that run still bridge.
  const preBreak = runEndingAt(active, new Set(restoreDates), twoDaysAgo);
  return { kind: "restorable", preBreak };
}
