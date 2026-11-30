import "server-only";
import { getDbContext } from "@/lib/db/context";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/db/database.types";
import { fetchCourseProgressMap } from "@/lib/db/learn-progress";
import {
  currentStreak,
  evaluateBadges,
  type BadgeDef,
} from "@/lib/learn/rewards";
import { countCertificates } from "@/lib/db/certificates";

/**
 * Learn step 3 — lifetime points, daily streak and badges, read side.
 *
 * Points: the single lifetime total is the sum of the `learn_points`
 * ledger (10 per checkpoint first passed, 20 per lesson first completed,
 * best test attempt per course). Badges are derived from saved progress
 * every time — never stored — so one can never be awarded for something
 * the learner didn't do. The streak counts consecutive days with a
 * `learn_activity` row (a day counts when the learner passes a checkpoint,
 * completes a lesson or attempts a test).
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
  /** Null when the activity table is missing (migration not applied). */
  streak: number | null;
  lessonsCompleted: number;
  coursesPassed: number;
  testsPassed: number;
  checkpointsPassed: number;
  /** Certificates earned (0 until the step-4 migration is applied). */
  certificates: number;
  badges: { def: BadgeDef; earned: boolean }[];
  earnedBadges: number;
};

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

/** Activity dates, or null when the table is absent. */
async function readActivityDates(db: DbClient, userId: string): Promise<string[] | null> {
  try {
    const { data, error } = await db
      .from("learn_activity")
      .select("activity_date")
      .eq("user_id", userId);
    if (error) throw error;
    return (data ?? []).map((r) => r.activity_date);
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
  const [progressMap, ledgerTotal, activityDates, checkpointsPassed, certificates] = await Promise.all([
    fetchCourseProgressMap(),
    readPointsTotal(db, userId),
    readActivityDates(db, userId),
    readCorrectCheckpointCount(db, userId),
    countCertificates(),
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
  const streak = activityDates == null ? null : currentStreak(activityDates);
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
    streak,
    lessonsCompleted,
    coursesPassed,
    testsPassed,
    checkpointsPassed,
    certificates,
    badges,
    earnedBadges: badges.filter((b) => b.earned).length,
  };
}

export type PointSource = "checkpoint" | "lesson" | "test";

/**
 * Award points for an achievement. `once` pays only if no row exists yet
 * (checkpoint, lesson); `max` keeps the best value (test — the row holds
 * the best attempt's earned points). Best-effort: when the migration
 * hasn't been applied the table is absent and the award is silently
 * skipped — the aggregate progress still records the underlying
 * achievement, so nothing the learner did is lost. Returns true when a
 * row was written or updated.
 */
export async function awardPoints(
  db: DbClient,
  userId: string,
  source: PointSource,
  sourceId: string,
  points: number,
  mode: "once" | "max",
): Promise<boolean> {
  try {
    if (mode === "once") {
      const { error } = await db
        .from("learn_points")
        .insert({ user_id: userId, source, source_id: sourceId, points });
      if (error) {
        if (error.code === "23505") return false; // already earned
        throw error;
      }
      return true;
    }
    const { data } = await db
      .from("learn_points")
      .select("points")
      .eq("user_id", userId)
      .eq("source", source)
      .eq("source_id", sourceId)
      .maybeSingle();
    const next = Math.max(data?.points ?? 0, points);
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
    return true;
  } catch {
    return false;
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
