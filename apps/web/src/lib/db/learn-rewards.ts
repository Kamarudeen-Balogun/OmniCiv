import "server-only";
import { getDbContext } from "@/lib/db/context";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/db/database.types";
import { fetchCourseProgressMap } from "@/lib/db/learn-progress";
import {
  currentStreak,
  evaluateBadges,
  expectedPointsMinimum,
  ledgerIsShort,
  streakMultiplier,
  streakState,
  summarizePointsToday,
  type BadgeDef,
  type PointsToday,
  type StreakState,
} from "@/lib/learn/rewards";
import { countCertificates } from "@/lib/db/certificates";
import { countTrackCertificates } from "@/lib/db/track-certificates";

/**
 * Learn step 3 — lifetime points, daily streak and badges, read side.
 *
 * Points: the single lifetime total is the sum of the `learn_points`
 * ledger (10 per checkpoint first passed, 20 per lesson first completed,
 * best test attempt per course). Every award is multiplied by the daily
 * streak (×1 on day 1, +0.1 per day, capped at ×2 from day 11) — the
 * multiplier applies going forward only; rows banked before it existed
 * keep the points they were paid. Badges are derived from saved progress
 * every time — never stored — so one can never be awarded for something
 * the learner didn't do. The streak counts consecutive days with a
 * `learn_activity` row (a day counts when the learner passes a checkpoint,
 * completes a lesson or attempts a test). A streak broken by exactly one
 * missed day can be restored by learning the next day: a `kind = 'restore'`
 * row is written for the missed day, which bridges the gap without
 * counting as a day — a 5-day streak missed by one day returns as 6.
 * Two or more missed days lose it for good.
 *
 * Graceful degradation (the step-2 pattern): both new tables only exist
 * once the owner applies the migration in the Supabase dashboard. Until
 * then the points total falls back to the sum of the test bests already
 * stored in `course_progress` (flagged `pointsIncomplete`), and the streak
 * reads null. The underlying achievements still record in the aggregates,
 * so nothing the learner did is lost — the ledger just catches up later
 * only for achievements after the migration, which is why the flag is
 * shown honestly in the UI.
 */
type DbClient = SupabaseClient<Database>;

export type LearnSummary = {
  points: number;
  /** True when the points ledger is missing: the total counts test bests
   *  only — checkpoint and lesson points are not in it yet. */
  pointsIncomplete: boolean;
  /** True when the ledger exists but its total is below the minimum the
   *  learner's saved achievements should have banked (see
   *  `expectedPointsMinimum`): some awards may never have landed — the
   *  Dec-1 failure mode, where writes were blocked while the aggregates
   *  kept recording. False when the ledger is absent (pointsIncomplete
   *  covers that) or the total meets the floor. */
  pointsMayBeIncomplete: boolean;
  /** Null when the activity table is missing (migration not applied). */
  streak: number | null;
  /** Points multiplier for today's streak (×1 when the table is absent). */
  multiplier: number;
  /** Live / restorable / none — null when the activity table is absent. */
  streakState: StreakState | null;
  lessonsCompleted: number;
  coursesPassed: number;
  testsPassed: number;
  checkpointsPassed: number;
  /** Certificates earned (0 until the step-4 migration is applied). */
  certificates: number;
  badges: { def: BadgeDef; earned: boolean }[];
  earnedBadges: number;
  /** Points earned today, with the latest new award — null when the ledger
   *  is missing or nothing was earned today (shutdown chunk-1
   *  improvement: the lifetime total must be auditable). Display-only:
   *  it reads the ledger, it never awards or stores points. */
  pointsToday: PointsToday | null;
};

/** One day's new awards from the `learn_points` ledger — see
 *  `summarizePointsToday` in lib/learn/rewards.ts for the shape. */

/** Today's new awards, or null when the ledger is absent / nothing today. */
async function readPointsToday(db: DbClient, userId: string): Promise<PointsToday | null> {
  try {
    const { data, error } = await db
      .from("learn_points")
      .select("source,source_id,points,created_at")
      .eq("user_id", userId);
    if (error) throw error;
    const todayIso = new Date().toLocaleDateString("en-CA");
    return summarizePointsToday(data ?? [], todayIso);
  } catch {
    return null;
  }
}

/** Ledger total, or null when the table is absent. */
async function readPointsTotal(db: DbClient, userId: string): Promise<number | null> {
  try {
    const { data, error } = await db
      .from("learn_points")
      .select("points")
      .eq("user_id", userId);
    if (error) throw error;
    return (data ?? []).reduce((s, r) => s + (r.points ?? 0), 0);
  } catch {
    return null;
  }
}

/** Activity dates plus the forgiven-gap days, or null when the table is absent. */
async function readActivitySets(
  db: DbClient,
  userId: string,
): Promise<{ dates: string[]; restoreDates: string[] } | null> {
  try {
    const { data, error } = await db
      .from("learn_activity")
      .select("activity_date,kind")
      .eq("user_id", userId);
    if (error) throw error;
    const rows = data ?? [];
    return {
      dates: rows.filter((r) => r.kind !== "restore").map((r) => r.activity_date),
      restoreDates: rows.filter((r) => r.kind === "restore").map((r) => r.activity_date),
    };
  } catch {
    return null;
  }
}

/** Checkpoints ever passed — the `lesson_checkpoints` table exists since
 *  step 1, so this needs no new migration. */
async function readCorrectCheckpointCount(db: DbClient, userId: string): Promise<number> {
  try {
    const { count, error } = await db
      .from("lesson_checkpoints")
      .select("*", { count: "exact", head: true })
      .eq("user_id", userId)
      .eq("correct", true);
    if (error) throw error;
    return count ?? 0;
  } catch {
    return 0;
  }
}

export async function fetchLearnSummary(): Promise<LearnSummary> {
  const { db, userId, workspaceId } = await getDbContext();
  const [progressMap, ledgerTotal, activitySets, checkpointsPassed, certificates, pointsToday] = await Promise.all([
    fetchCourseProgressMap(),
    readPointsTotal(db, userId),
    readActivitySets(db, userId),
    readCorrectCheckpointCount(db, userId),
    // Certificate count is course (grandfathered) + track certificates.
    Promise.all([countCertificates(), countTrackCertificates()]).then(([a, b]) => a + b),
    readPointsToday(db, userId),
  ]);

  // Pass marks for the test-passed count (the progress map carries the
  // scores but not the marks).
  const { data: paths } = await db
    .from("learning_paths")
    .select("slug,pass_pct")
    .or(`workspace_id.is.null,workspace_id.eq.${workspaceId}`);
  const passPctBySlug = new Map((paths ?? []).map((p) => [p.slug, p.pass_pct ?? 70]));

  let lessonsCompleted = 0;
  let coursesPassed = 0;
  let testsPassed = 0;
  let testBestTotal = 0;
  for (const [slug, p] of Object.entries(progressMap)) {
    lessonsCompleted += p.completedLessons.length;
    if (p.passed) coursesPassed += 1;
    if (p.bestScorePct != null && p.bestScorePct >= (passPctBySlug.get(slug) ?? 70)) {
      testsPassed += 1;
    }
    testBestTotal += p.bestPoints;
  }

  const pointsIncomplete = ledgerTotal == null;
  const points = pointsIncomplete ? testBestTotal : ledgerTotal;
  // Write-health signal (audit #17): the ledger total must at least cover
  // the base value of every saved achievement — checkpoint 10, lesson 20,
  // test best-attempt points — because the streak multiplier only ever
  // adds. Below the floor, awards failed to land (or were never
  // backfilled); the UI must say so instead of asserting a confident 0.
  // Class test attempts never reach course_progress or the ledger, so
  // they cannot inflate the floor.
  const pointsMayBeIncomplete = ledgerIsShort(
    ledgerTotal,
    expectedPointsMinimum({ checkpointsPassed, lessonsCompleted, testBestTotal }),
  );
  const state =
    activitySets == null ? null : streakState(activitySets.dates, activitySets.restoreDates);
  const streak =
    activitySets == null
      ? null
      : currentStreak(activitySets.dates, new Date(), activitySets.restoreDates);
  const multiplier = streakMultiplier(streak ?? 0);
  const badges = evaluateBadges({
    checkpointsPassed,
    lessonsCompleted,
    testsPassed,
    coursesPassed,
    streak,
    points,
  });

  return {
    points,
    pointsIncomplete,
    pointsMayBeIncomplete,
    streak,
    multiplier,
    streakState: state,
    lessonsCompleted,
    coursesPassed,
    testsPassed,
    checkpointsPassed,
    certificates,
    badges,
    earnedBadges: badges.filter((b) => b.earned).length,
    pointsToday,
  };
}

export type PointSource = "checkpoint" | "lesson" | "test";

/** What one `awardPoints` call actually did to the lifetime total. */
export type PointsAward = {
  /** True when the ledger row was written (inserted, or upserted to a
   *  new best). False when nothing landed — already earned, or the
   *  ledger migration is not applied yet. */
  banked: boolean;
  /** Points this call actually added to the lifetime total: the full
   *  amount on a first award, the improvement on a new best, 0 when the
   *  learner already holds at least this much for the achievement.
   *  Callers must report `added`, never the attempt's points — on a
   *  retake that doesn't beat the best the attempt's points are real
   *  (the score stands) but the total doesn't move, and the page must
   *  say so (D3, 2026-12-06: the test result claimed "+200 points"
   *  for retakes that added 0). */
  added: number;
  /** The row's value after the call — the standing best for this
   *  achievement — on the "max" path only, when the ledger could be
   *  read. That is what the best attempt actually banked (streak
   *  multiplier included). It is NOT what the result page restates:
   *  since 2026-12-06 the page restates the EARNED best from
   *  course_progress instead, because the banked number (200 × 1.1 =
   *  220) reads wrong next to the course page's earned best (200).
   *  Absent when the ledger is missing (nothing known) and on the
   *  "once" path (no best — a lesson or checkpoint pays once or not
   *  at all). */
  best?: number;
};

/**
 * Award points for an achievement. `once` pays only if no row exists yet
 * (checkpoint, lesson); `max` keeps the best value (test — the row holds
 * the best attempt's earned points). Best-effort: when the migration
 * hasn't been applied the table is absent and the award is silently
 * skipped — the aggregate progress still records the underlying
 * achievement, so nothing the learner did is lost. Returns whether a row
 * was written and the points this call actually added.
 */
export async function awardPoints(
  db: DbClient,
  userId: string,
  source: PointSource,
  sourceId: string,
  points: number,
  mode: "once" | "max",
): Promise<PointsAward> {
  try {
    if (mode === "once") {
      const { error } = await db
        .from("learn_points")
        .insert({ user_id: userId, source, source_id: sourceId, points });
      if (error) {
        if (error.code === "23505") return { banked: false, added: 0 }; // already earned
        throw error;
      }
      return { banked: true, added: points };
    }
    const { data } = await db
      .from("learn_points")
      .select("points")
      .eq("user_id", userId)
      .eq("source", source)
      .eq("source_id", sourceId)
      .maybeSingle();
    const prior = data?.points ?? 0;
    const next = Math.max(prior, points);
    const { error } = await db.from("learn_points").upsert(
      {
        user_id: userId,
        source,
        source_id: sourceId,
        points: next,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id,source,source_id" },
    );
    if (error) throw error;
    return { banked: true, added: next - prior, best: next };
  } catch {
    return { banked: false, added: 0 };
  }
}

export type ActivityKind = "checkpoint" | "lesson" | "test";

/**
 * Mark today as an active learning day for this kind. One row per
 * (user, day, kind) — repeats are no-ops. Best-effort like awardPoints:
 * when the migration hasn't been applied the streak simply starts once
 * it is.
 */
export async function recordActivity(
  db: DbClient,
  userId: string,
  kind: ActivityKind,
): Promise<void> {
  try {
    const { error } = await db.from("learn_activity").insert({
      user_id: userId,
      activity_date: new Date().toISOString().slice(0, 10),
      kind,
    });
    if (error && error.code !== "23505") throw error;
  } catch {
    // Table absent (migration not applied yet) — nothing to do.
  }
}

export type StreakAward = {
  /** Streak that prices this action's points, today included. */
  streak: number;
  /** streakMultiplier(streak). */
  multiplier: number;
  /** True when this action restored a streak broken by one missed day. */
  restored: boolean;
};

/**
 * Forgive one missed day: write a `kind = 'restore'` row for it. The row
 * bridges the gap in the streak walk without counting as a day (see
 * currentStreak). Returns true when the row was written. Best-effort: the
 * kind check only admits 'restore' once the restore migration is applied —
 * until then the insert fails and the caller simply restarts at a 1-day
 * streak instead of failing the action that triggered it.
 */
export async function recordStreakRestore(
  db: DbClient,
  userId: string,
  missedDate: string,
): Promise<boolean> {
  try {
    const { error } = await db.from("learn_activity").insert({
      user_id: userId,
      activity_date: missedDate,
      kind: "restore",
    });
    if (error) return false;
    return true;
  } catch {
    return false;
  }
}

/**
 * Record today's activity for an award and return the streak that prices
 * it. Ordering: the state is read from the dates as they stand, a
 * restorable streak is bridged first (one missed day forgiven by a restore
 * row), today's activity is recorded, and the streak is then counted with
 * today included — so a day-1 action pays ×1, a 7-day streak pays ×1.6,
 * and a restored lesson pays on the restored streak.
 *
 * Not gameable: the restore row is written only while the state is
 * restorable, and once it exists the gap is closed — a second action the
 * same day sees a live streak, not a restorable one. When the activity
 * table is absent the streak is 1 and the multiplier ×1, matching the
 * pre-migration behaviour.
 */
export async function recordActivityForAward(
  db: DbClient,
  userId: string,
  kind: ActivityKind,
): Promise<StreakAward> {
  const now = new Date();
  const todayIso = now.toISOString().slice(0, 10);
  const sets = await readActivitySets(db, userId);
  let restoreDates = sets?.restoreDates ?? [];
  let restored = false;
  if (sets != null) {
    const state = streakState(sets.dates, restoreDates, now);
    if (state.kind === "restorable") {
      const missed = new Date(now);
      missed.setUTCDate(missed.getUTCDate() - 1);
      const missedIso = missed.toISOString().slice(0, 10);
      restored = await recordStreakRestore(db, userId, missedIso);
      if (restored) restoreDates = [...restoreDates, missedIso];
    }
  }
  await recordActivity(db, userId, kind);
  const streak =
    sets == null
      ? 1
      : currentStreak([...sets.dates, todayIso], now, restoreDates);
  return { streak, multiplier: streakMultiplier(streak), restored };
}
