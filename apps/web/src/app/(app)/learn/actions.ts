"use server";

import { revalidatePath } from "next/cache";
import { getDbContext } from "@/lib/db/context";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/db/database.types";
import type { CourseProgress } from "@/lib/data/learn";
import { EMPTY_PROGRESS } from "@/lib/data/learn";

/**
 * Learn-mode progress writes. These replace the old per-browser localStorage
 * store: lesson completion, test attempts, and retakes now persist to the
 * `course_progress` table (the aggregate the UI reads) and, for completion, to
 * the normalised per-lesson `progress` table as well.
 *
 * Trust model: the user identity always comes from `getDbContext()` — never
 * from the client — and the target course is resolved through the same
 * visibility filter the reads use, so a caller can only ever write their own
 * progress, and only for a course they can see. Test scoring stays deterministic
 * client-side arithmetic from the fixed answer key (the "show your work"
 * guarantee); the server validates and clamps the reported score before storing
 * it. Re-grading server-side from the stored key is a later hardening for when
 * auth is on and results become externally meaningful.
 */
type DbClient = SupabaseClient<Database>;
type ActionResult = { ok: true; progress: CourseProgress } | { ok: false; error: string };

/** Resolve a course slug to its learning-path uuid, honouring visibility. */
async function resolvePathId(
  db: DbClient,
  workspaceId: string,
  courseSlug: string,
): Promise<string | null> {
  const { data, error } = await db
    .from("learning_paths")
    .select("id")
    .eq("slug", courseSlug)
    .or(`workspace_id.is.null,workspace_id.eq.${workspaceId}`)
    .maybeSingle();
  if (error) throw new Error(`resolve path(${courseSlug}): ${error.message}`);
  return data?.id ?? null;
}

/** Current aggregate for (user, path), or the empty baseline. */
async function readProgress(db: DbClient, userId: string, pathId: string): Promise<CourseProgress> {
  const { data, error } = await db
    .from("course_progress")
    .select("*")
    .eq("user_id", userId)
    .eq("path_id", pathId)
    .maybeSingle();
  if (error) throw new Error(`read course_progress: ${error.message}`);
  if (!data) return EMPTY_PROGRESS;
  return {
    completedLessons: data.completed_lessons ?? [],
    bestScorePct: data.best_score_pct != null ? Number(data.best_score_pct) : null,
    bestPoints: data.best_points ?? 0,
    passed: data.passed ?? false,
    attempts: data.attempts ?? 0,
  };
}

/** Write the full aggregate back (idempotent upsert on user_id,path_id). */
async function writeProgress(
  db: DbClient,
  userId: string,
  pathId: string,
  next: CourseProgress,
): Promise<void> {
  const { error } = await db.from("course_progress").upsert(
    {
      user_id: userId,
      path_id: pathId,
      completed_lessons: next.completedLessons,
      best_score_pct: next.bestScorePct,
      best_points: next.bestPoints,
      passed: next.passed,
      attempts: next.attempts,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id,path_id" },
  );
  if (error) throw new Error(`write course_progress: ${error.message}`);
}

/** Look up a lesson's uuid from its public (per-course) id. Lessons are stored
 *  namespaced ("course:lesson"); fall back to the bare slug for safety. */
async function resolveLessonId(
  db: DbClient,
  pathId: string,
  courseSlug: string,
  lessonId: string,
): Promise<string | null> {
  const { data, error } = await db
    .from("lessons")
    .select("id,slug")
    .eq("path_id", pathId)
    .in("slug", [`${courseSlug}:${lessonId}`, lessonId]);
  if (error) throw new Error(`resolve lesson(${lessonId}): ${error.message}`);
  return data?.[0]?.id ?? null;
}

/** Checkpoint keys defined in one lesson's stored blocks (any type). */
async function lessonCheckpointKeys(db: DbClient, lessonUuid: string): Promise<string[]> {
  const { data, error } = await db
    .from("lesson_blocks")
    .select("kind,content")
    .eq("lesson_id", lessonUuid);
  if (error) throw new Error(`checkpoint keys: ${error.message}`);
  const keys: string[] = [];
  for (const row of data ?? []) {
    const c = (row.content ?? {}) as Record<string, unknown>;
    if (row.kind === "checkpoint" && typeof c.key === "string") keys.push(c.key);
  }
  return keys;
}

/** Revalidate every Learn surface that reflects progress. */
function revalidateLearn(courseSlug: string): void {
  revalidatePath("/learn");
  revalidatePath("/dashboard");
  revalidatePath(`/learn/${courseSlug}`);
  revalidatePath(`/learn/${courseSlug}/test`);
  // Every lesson reader under any course — clears the client router cache so a
  // freshly-completed lesson doesn't show its old state on back/forward.
  revalidatePath("/learn/[courseId]/lessons/[lessonId]", "page");
}

/**
 * Mark one lesson complete. Adds it to the course's completed set (deduped) and
 * mirrors a `status = complete` row into the normalised per-lesson table.
 * Lessons with checkpoints can only be completed once every checkpoint in
 * them is passed — the server re-checks, so the footer disable is only UX.
 */
export async function completeLessonAction(courseSlug: string, lessonId: string): Promise<ActionResult> {
  if (!courseSlug || !lessonId) return { ok: false, error: "Missing course or lesson." };
  const { db, userId, workspaceId } = await getDbContext();
  const pathId = await resolvePathId(db, workspaceId, courseSlug);
  if (!pathId) return { ok: false, error: "Course not found." };

  const lessonUuid = await resolveLessonId(db, pathId, courseSlug, lessonId);
  if (lessonUuid) {
    const keys = await lessonCheckpointKeys(db, lessonUuid);
    if (keys.length > 0) {
      const { data: passed, error: pErr } = await db
        .from("lesson_checkpoints")
        .select("checkpoint_key")
        .eq("user_id", userId)
        .eq("lesson_id", lessonUuid)
        .eq("correct", true)
        .in("checkpoint_key", keys);
      if (pErr) throw new Error(`checkpoint gate: ${pErr.message}`);
      const passedKeys = new Set((passed ?? []).map((r) => r.checkpoint_key));
      if (keys.some((k) => !passedKeys.has(k))) {
        return {
          ok: false,
          error: "Complete the checks in this lesson first — they test the worked calculation above.",
        };
      }
    }
  }

  const current = await readProgress(db, userId, pathId);
  const completedLessons = current.completedLessons.includes(lessonId)
    ? current.completedLessons
    : [...current.completedLessons, lessonId];
  const next: CourseProgress = { ...current, completedLessons };
  await writeProgress(db, userId, pathId, next);

  // Best-effort normalised mirror — never let it fail the primary write.
  if (lessonUuid) {
    const { error } = await db.from("progress").upsert(
      { user_id: userId, lesson_id: lessonUuid, status: "complete", updated_at: new Date().toISOString() },
      { onConflict: "user_id,lesson_id" },
    );
    if (error) throw new Error(`mirror progress: ${error.message}`);
  }

  revalidateLearn(courseSlug);
  return { ok: true, progress: next };
}

/**
 * Record one checkpoint attempt. Validates server-side that the checkpoint
 * key exists in this lesson's stored blocks, then upserts the
 * (user, lesson, key) row: attempts always increment, `correct` is sticky
 * once true. Grading itself is client-side arithmetic against the engine
 * step's value — the same trust model as test attempts (the answer is already
 * visible in the worked calculation above the checkpoint).
 */
export async function recordCheckpointAction(
  courseSlug: string,
  lessonId: string,
  checkpointKey: string,
  type: "fill-value" | "pick-formula",
  correct: boolean,
): Promise<
  | { ok: true; correct: boolean; attempts: number }
  | { ok: false; error: string }
> {
  if (!courseSlug || !lessonId || !checkpointKey) {
    return { ok: false, error: "Missing course, lesson or checkpoint." };
  }
  const { db, userId, workspaceId } = await getDbContext();
  const pathId = await resolvePathId(db, workspaceId, courseSlug);
  if (!pathId) return { ok: false, error: "Course not found." };
  const lessonUuid = await resolveLessonId(db, pathId, courseSlug, lessonId);
  if (!lessonUuid) return { ok: false, error: "Lesson not found." };

  const { data: blockRows, error: bErr } = await db
    .from("lesson_blocks")
    .select("kind,content")
    .eq("lesson_id", lessonUuid);
  if (bErr) throw new Error(`checkpoint blocks: ${bErr.message}`);
  const known = new Set<string>();
  for (const row of blockRows ?? []) {
    const c = (row.content ?? {}) as Record<string, unknown>;
    if (row.kind === "checkpoint" && typeof c.key === "string" && c.type === type) {
      known.add(c.key);
    }
  }
  if (!known.has(checkpointKey)) {
    return { ok: false, error: "Checkpoint not found in this lesson." };
  }

  const { data: existing } = await db
    .from("lesson_checkpoints")
    .select("correct,attempts")
    .eq("user_id", userId)
    .eq("lesson_id", lessonUuid)
    .eq("checkpoint_key", checkpointKey)
    .maybeSingle();
  const attempts = (existing?.attempts ?? 0) + 1;
  const nextCorrect = Boolean(existing?.correct) || correct;
  const { error } = await db.from("lesson_checkpoints").upsert(
    {
      user_id: userId,
      lesson_id: lessonUuid,
      checkpoint_key: checkpointKey,
      type,
      correct: nextCorrect,
      attempts,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id,lesson_id,checkpoint_key" },
  );
  if (error) throw new Error(`record checkpoint: ${error.message}`);

  revalidatePath(`/learn/${courseSlug}/lessons/${lessonId}`);
  return { ok: true, correct: nextCorrect, attempts };
}

/**
 * Record a graded test attempt. Bumps the attempt count and keeps the best
 * score / points / pass flag ever achieved (a worse retake never regresses a
 * pass). Reported values are range-validated before storing.
 */
export async function recordAttemptAction(
  courseSlug: string,
  pct: number,
  points: number,
  passed: boolean,
): Promise<ActionResult> {
  if (!courseSlug) return { ok: false, error: "Missing course." };
  const safePct = Math.max(0, Math.min(100, Math.round(Number(pct) || 0)));
  const safePoints = Math.max(0, Math.round(Number(points) || 0));

  const { db, userId, workspaceId } = await getDbContext();
  const pathId = await resolvePathId(db, workspaceId, courseSlug);
  if (!pathId) return { ok: false, error: "Course not found." };

  const current = await readProgress(db, userId, pathId);
  const next: CourseProgress = {
    ...current,
    attempts: current.attempts + 1,
    bestScorePct: current.bestScorePct == null ? safePct : Math.max(current.bestScorePct, safePct),
    bestPoints: Math.max(current.bestPoints, safePoints),
    passed: current.passed || Boolean(passed),
  };
  await writeProgress(db, userId, pathId, next);

  revalidateLearn(courseSlug);
  return { ok: true, progress: next };
}

/**
 * Retake the course: clear lesson completion and the pass flag so the learner
 * works through it again. Best score, points, and attempt history are kept
 * (retaking never erases what you've earned). The normalised per-lesson rows
 * for this course are reset from complete → in_progress to match.
 */
export async function retakeCourseAction(courseSlug: string): Promise<ActionResult> {
  if (!courseSlug) return { ok: false, error: "Missing course." };
  const { db, userId, workspaceId } = await getDbContext();
  const pathId = await resolvePathId(db, workspaceId, courseSlug);
  if (!pathId) return { ok: false, error: "Course not found." };

  const current = await readProgress(db, userId, pathId);
  const next: CourseProgress = { ...current, completedLessons: [], passed: false };
  await writeProgress(db, userId, pathId, next);

  // Reset this course's per-lesson rows to in_progress (best-effort mirror).
  const { data: lessons } = await db.from("lessons").select("id").eq("path_id", pathId);
  const lessonIds = (lessons ?? []).map((l) => l.id);
  if (lessonIds.length > 0) {
    await db
      .from("progress")
      .update({ status: "in_progress", updated_at: new Date().toISOString() })
      .eq("user_id", userId)
      .in("lesson_id", lessonIds);
    // Retaking also clears checkpoint attempts, so the lessons are worked
    // through again from scratch (matching the cleared completion).
    await db
      .from("lesson_checkpoints")
      .delete()
      .eq("user_id", userId)
      .in("lesson_id", lessonIds);
  }

  revalidateLearn(courseSlug);
  return { ok: true, progress: next };
}
