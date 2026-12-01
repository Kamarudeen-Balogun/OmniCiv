"use server";

import { revalidatePath } from "next/cache";
import { getDbContext } from "@/lib/db/context";
import { getCurrentUserView } from "@/lib/auth-server";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Json } from "@/lib/db/database.types";
import type { Course, CourseProgress } from "@/lib/data/learn";
import { EMPTY_PROGRESS } from "@/lib/data/learn";
import { fetchCourse } from "@/lib/db/courses";
import { resolveClassTestContext } from "@/lib/db/classes";
import {
  CLASS_TEST_MAX_TRIALS,
  classTrialsExhaustedMessage,
  classTrialsLeft,
} from "@/lib/classes/class-test";
import { nextBestAttempt } from "@/lib/classes/leaderboard";
import { courseCheckpointsComplete } from "@/lib/db/learn-progress";
import { issueCertificate } from "@/lib/db/certificates";
import {
  awardPoints,
  recordActivityForAward,
  type StreakAward,
} from "@/lib/db/learn-rewards";
import { CHECKPOINT_POINTS, LESSON_POINTS, multipliedPoints } from "@/lib/learn/rewards";
import { gradeAttempt, questionKind, type SubmittedAnswer } from "@/lib/learn/quiz";

/**
 * Learn-mode progress writes. These replace the old per-browser localStorage
 * store: lesson completion, test attempts, and retakes now persist to the
 * `course_progress` table (the aggregate the UI reads) and, for completion, to
 * the normalised per-lesson `progress` table as well.
 *
 * Trust model: the user identity always comes from `getDbContext()` — never
 * from the client — and the target course is resolved through the same
 * visibility filter the reads use, so a caller can only ever write their own
 * progress, and only for a course they can see. Test scoring is deterministic
 * arithmetic from the fixed answer key (the "show your work" guarantee) and
 * is re-graded on the server from the submitted answers — the client's
 * reported score is never trusted. Passing is mastery: a test score at or
 * above the pass mark AND every checkpoint in the course passed; either half
 * on its own is not a pass.
 */
type DbClient = SupabaseClient<Database>;
type ActionResult =
  | {
      ok: true;
      progress: CourseProgress;
      /**
       * Present when this call banked points: the multiplied amount, the
       * multiplier that priced it, whether it restored a streak, and the
       * streak it was priced on. Absent when nothing was banked (already
       * complete, or the ledger migration is not applied yet).
       */
      pointsAwarded?: number;
      multiplier?: number;
      restored?: boolean;
      streak?: number;
    }
  | { ok: false; error: string };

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
 * Learn step 4 — issue the certificate for a newly-mastered course. The
 * recipient name is the account's display name at issue time; the score and
 * the checkpoint/lesson counts are snapshotted, so the certificate never
 * changes afterwards. Best-effort: when the certificate table is absent
 * (migration not applied) this returns null and the learner claims the
 * certificate later from the course page — the pass itself is already
 * recorded, so nothing is lost.
 */
async function issueCertificateForPass(
  db: DbClient,
  userId: string,
  pathId: string,
  course: Course,
  scorePct: number,
): Promise<string | null> {
  const view = await getCurrentUserView();
  const checkpointsTotal = course.lessons
    .flatMap((l) => l.blocks)
    .filter((b) => b.kind === "checkpoint").length;
  return issueCertificate(db, userId, pathId, {
    recipientName: view?.name?.trim() || "OmniCiv Learner",
    courseTitle: course.title,
    courseSlug: course.id,
    scorePct,
    checkpointsTotal,
    lessonsTotal: course.lessons.length,
  });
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
  const newlyCompleted = !current.completedLessons.includes(lessonId);
  const completedLessons = newlyCompleted
    ? [...current.completedLessons, lessonId]
    : current.completedLessons;
  const next: CourseProgress = { ...current, completedLessons };
  await writeProgress(db, userId, pathId, next);

  // Mastery may complete here: if the test was already passed and this was
  // the last missing checkpoint, the course flips to passed without the
  // learner having to retake a test they already passed.
  if (!next.passed && next.bestScorePct != null) {
    const course = await fetchCourse(courseSlug);
    if (course && next.bestScorePct >= course.passPct) {
      const checkpointsDone = await courseCheckpointsComplete(db, userId, pathId);
      if (checkpointsDone) {
        next.passed = true;
        await writeProgress(db, userId, pathId, next);
        // Learn step 4 — the pass earns the certificate now.
        await issueCertificateForPass(db, userId, pathId, course, next.bestScorePct);
      }
    }
  }

  // Best-effort normalised mirror — never let it fail the primary write.
  if (lessonUuid) {
    const { error } = await db.from("progress").upsert(
      { user_id: userId, lesson_id: lessonUuid, status: "complete", updated_at: new Date().toISOString() },
      { onConflict: "user_id,lesson_id" },
    );
    if (error) throw new Error(`mirror progress: ${error.message}`);
  }

  // Learn step 3 — a first completion pays lesson points and counts as an
  // active day. Best-effort: skipped until the migration is applied. The
  // activity is recorded first, so the streak (today included — and a
  // one-day-gap restore, when this completion earns it) prices the award.
  let lessonAward: { award: StreakAward; points: number } | null = null;
  if (newlyCompleted) {
    const award = await recordActivityForAward(db, userId, "lesson");
    const points = multipliedPoints(LESSON_POINTS, award.streak);
    const banked = await awardPoints(
      db,
      userId,
      "lesson",
      `${courseSlug}:${lessonId}`,
      points,
      "once",
    );
    if (banked) lessonAward = { award, points };
  }

  revalidateLearn(courseSlug);
  return {
    ok: true,
    progress: next,
    ...(lessonAward
      ? {
          pointsAwarded: lessonAward.points,
          multiplier: lessonAward.award.multiplier,
          restored: lessonAward.award.restored,
          streak: lessonAward.award.streak,
        }
      : {}),
  };
}

/**
 * Learn step 4 — claim the certificate for a course the learner already
 * passed. This is the path for passes earned before the certificate table
 * existed (the migration is applied after the pass): mastery is re-checked
 * server-side — test at or above the pass mark AND every checkpoint done —
 * and a course that isn't passed cannot be claimed. Idempotent: a
 * certificate already issued for the course is handed back, and a stale
 * stored pass flag is corrected to match the mastery the claim verified.
 */
export async function claimCertificateAction(
  courseSlug: string,
): Promise<{ ok: true; code: string } | { ok: false; error: string }> {
  if (!courseSlug) return { ok: false, error: "Missing course." };
  const { db, userId, workspaceId } = await getDbContext();
  const pathId = await resolvePathId(db, workspaceId, courseSlug);
  if (!pathId) return { ok: false, error: "Course not found." };
  const course = await fetchCourse(courseSlug);
  if (!course) return { ok: false, error: "Course not found." };

  const current = await readProgress(db, userId, pathId);
  const testPassed = current.bestScorePct != null && current.bestScorePct >= course.passPct;
  if (!testPassed) {
    return {
      ok: false,
      error: "Pass the end-of-course test first — the certificate is earned by passing.",
    };
  }
  const checkpointsDone = await courseCheckpointsComplete(db, userId, pathId);
  if (!checkpointsDone) {
    return {
      ok: false,
      error: "Finish every checkpoint in the course first — the certificate needs the full pass.",
    };
  }

  if (!current.passed) {
    await writeProgress(db, userId, pathId, { ...current, passed: true });
  }
  const code = await issueCertificateForPass(db, userId, pathId, course, current.bestScorePct!);
  if (!code) {
    return {
      ok: false,
      error: "The certificate store isn't ready yet — apply the database update, then claim again.",
    };
  }
  revalidateLearn(courseSlug);
  return { ok: true, code };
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
  | {
      ok: true;
      correct: boolean;
      attempts: number;
      /** Present when this pass banked points (first pass only). */
      pointsAwarded?: number;
      multiplier?: number;
      restored?: boolean;
      streak?: number;
    }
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

  // Learn step 3 — a pass counts as an active day, and the first pass of
  // a checkpoint pays points. Best-effort: skipped until the migration is
  // applied. The hub and dashboard totals revalidate so the new points
  // and streak show on the next visit. The activity is recorded first, so
  // the streak (today included — and a one-day-gap restore, when this
  // pass earns it) prices the award.
  let checkAward: { award: StreakAward; points: number } | null = null;
  if (correct) {
    const award = await recordActivityForAward(db, userId, "checkpoint");
    if (!existing?.correct) {
      const points = multipliedPoints(CHECKPOINT_POINTS, award.streak);
      const banked = await awardPoints(
        db,
        userId,
        "checkpoint",
        `${courseSlug}:${lessonId}:${checkpointKey}`,
        points,
        "once",
      );
      if (banked) checkAward = { award, points };
    }
  }

  revalidatePath(`/learn/${courseSlug}/lessons/${lessonId}`);
  revalidatePath("/learn");
  revalidatePath("/dashboard");
  return {
    ok: true,
    correct: nextCorrect,
    attempts,
    ...(checkAward
      ? {
          pointsAwarded: checkAward.points,
          multiplier: checkAward.award.multiplier,
          restored: checkAward.award.restored,
          streak: checkAward.award.streak,
        }
      : {}),
  };
}

/**
 * One graded test attempt, re-graded on the server (Learn step 2). The client
 * sends only the answers; the score, the per-question history and the pass
 * are all derived here from the bank's fixed key.
 *
 * Passing is mastery: test score at or above the pass mark AND every
 * checkpoint in the course passed. The result says which half is missing so
 * the UI can name it. Per-question rows go to `quiz_attempt_answers`; that
 * insert is best-effort — the table only exists once the step-2 migration is
 * applied (the user applies it in the dashboard), and a missing table must
 * not lose the attempt itself, so the aggregate below still records it.
 */
export type RecordAttemptResult =
  | {
      ok: true;
      progress: CourseProgress;
      graded: { questionId: string; correct: boolean; points: number }[];
      pct: number;
      earned: number;
      total: number;
      testPassed: boolean;
      checkpointsComplete: boolean;
      pendingLessons: { id: string; title: string }[];
      historySaved: boolean;
      /**
       * Present only for a class attempt: the class the trial belongs to
       * and the trial budget after this submission. Class attempts never
       * write per-question history (historySaved is false there) and never
       * touch personal points, certificates or course_progress.
       */
      classTest?: {
        classId: string;
        className: string;
        attempts: number;
        trialsLeft: number;
      };
      /**
       * Personal tests only: this attempt's points after the streak
       * multiplier, the multiplier that priced it, whether it restored a
       * streak, and the streak it was priced on. Class attempts never
       * touch points, so these are absent there.
       */
      pointsAwarded?: number;
      multiplier?: number;
      restored?: boolean;
      streak?: number;
    }
  | { ok: false; error: string };

/**
 * One graded test attempt, re-graded on the server. With `classId` the
 * attempt belongs to that class: it draws on the class's own 3-trial
 * budget and is recorded only in class_test_attempts — personal progress,
 * points, badges and certificates are untouched, so a prior personal pass
 * neither exempts the student nor leaks into the roster.
 */
export async function recordAttemptAction(
  courseSlug: string,
  answers: SubmittedAnswer[],
  classId?: string | null,
): Promise<RecordAttemptResult> {
  if (!courseSlug || !Array.isArray(answers)) {
    return { ok: false, error: "Missing course or answers." };
  }
  const { db, userId, workspaceId } = await getDbContext();
  const pathId = await resolvePathId(db, workspaceId, courseSlug);
  if (!pathId) return { ok: false, error: "Course not found." };
  const course = await fetchCourse(courseSlug);
  if (!course) return { ok: false, error: "Course not found." };

  const current = await readProgress(db, userId, pathId);
  // The test only opens once at least one lesson is done (the test page
  // gates it); refuse attempts recorded without that — a direct action call
  // must not bypass the gate. The gate is the same in class mode: the
  // class test covers the whole course, so the lessons come first.
  if (current.completedLessons.length === 0) {
    return { ok: false, error: "Finish the first lesson before taking the test." };
  }

  // Class mode: validate the class context and the trial budget BEFORE
  // grading — a refused 4th trial is never graded and never recorded.
  let classCtx: {
    className: string;
    bestScorePct: number | null;
    bestPoints: number;
    bestAttempt: number | null;
    bestAttemptSupported: boolean;
  } | null = null;
  let classAttemptsUsed = 0;
  if (classId) {
    const resolved = await resolveClassTestContext(db, userId, classId, courseSlug);
    if (!resolved.ok) return { ok: false, error: resolved.error };
    // best_attempt is new (20261201195600): until the migration is applied
    // the column does not exist — retry the read without it (42703) and
    // keep recording the attempt, just without the trial number.
    let row: { attempts: number | null; best_score_pct: number | null; best_points: number | null; best_attempt?: number | null } | null = null;
    let bestAttemptSupported = true;
    const rowRes = await db
      .from("class_test_attempts")
      .select("attempts, best_score_pct, best_points, best_attempt")
      .eq("class_id", classId)
      .eq("user_id", userId)
      .eq("course_slug", courseSlug)
      .maybeSingle();
    if (rowRes.error && rowRes.error.code === "42703") {
      bestAttemptSupported = false;
      const retry = await db
        .from("class_test_attempts")
        .select("attempts, best_score_pct, best_points")
        .eq("class_id", classId)
        .eq("user_id", userId)
        .eq("course_slug", courseSlug)
        .maybeSingle();
      if (retry.error) {
        if (retry.error.code === "42P01") {
          return {
            ok: false,
            error:
              "The class test store isn't ready yet — ask the owner to apply the database update, then try again.",
          };
        }
        throw new Error(`read class_test_attempts: ${retry.error.message}`);
      }
      row = retry.data;
    } else if (rowRes.error) {
      if (rowRes.error.code === "42P01") {
        return {
          ok: false,
          error:
            "The class test store isn't ready yet — ask the owner to apply the database update, then try again.",
        };
      }
      throw new Error(`read class_test_attempts: ${rowRes.error.message}`);
    } else {
      row = rowRes.data;
    }
    classAttemptsUsed = row?.attempts ?? 0;
    if (classAttemptsUsed >= CLASS_TEST_MAX_TRIALS) {
      return { ok: false, error: classTrialsExhaustedMessage(resolved.className) };
    }
    classCtx = {
      className: resolved.className,
      bestScorePct: row?.best_score_pct != null ? Number(row.best_score_pct) : null,
      bestPoints: row?.best_points ?? 0,
      bestAttempt: row?.best_attempt ?? null,
      bestAttemptSupported,
    };
  }

  // Server re-grade: the bank's fixed answer key is the only authority — the
  // client's reported score is never trusted.
  const byId = new Map(course.quiz.map((q) => [q.id, q]));
  const graded = gradeAttempt(course.quiz, answers);
  const total = graded.reduce((s, g) => s + (byId.get(g.questionId)?.points ?? 0), 0);
  const earned = graded.reduce((s, g) => s + g.points, 0);
  const pct = total > 0 ? Math.round((earned / total) * 100) : 0;
  const testPassed = pct >= course.passPct;
  const checkpointsComplete = await courseCheckpointsComplete(db, userId, pathId);
  const mastered = testPassed && checkpointsComplete;

  const pendingLessons = course.lessons
    .filter((l) => !current.completedLessons.includes(l.id))
    .map((l) => ({ id: l.id, title: l.title }));

  // ── Class attempt: its own record only. No course_progress write, no
  // points, no certificate, no per-question history — the class test is
  // graded, not a personal achievement.
  if (classCtx && classId) {
    const nextAttempts = classAttemptsUsed + 1;
    const bestScorePct =
      classCtx.bestScorePct == null ? pct : Math.max(classCtx.bestScorePct, pct);
    const bestPoints = Math.max(classCtx.bestPoints, earned);
    const classPassed = bestScorePct >= course.passPct && checkpointsComplete;
    // Which trial set the best: first attempt sets it, a strictly higher
    // score moves it, an equal or lower score keeps the earliest trial.
    const bestAttempt = classCtx.bestAttemptSupported
      ? nextBestAttempt(classCtx.bestScorePct, classCtx.bestAttempt, pct, nextAttempts)
      : null;
    const writeRow = async (withBestAttempt: boolean) => {
      const payload: {
        class_id: string;
        user_id: string;
        course_slug: string;
        attempts: number;
        best_score_pct: number;
        best_points: number;
        best_attempt?: number | null;
        passed: boolean;
        updated_at: string;
      } = {
        class_id: classId,
        user_id: userId,
        course_slug: courseSlug,
        attempts: nextAttempts,
        best_score_pct: bestScorePct,
        best_points: bestPoints,
        passed: classPassed,
        updated_at: new Date().toISOString(),
      };
      if (withBestAttempt) payload.best_attempt = bestAttempt;
      return db.from("class_test_attempts").upsert(payload, {
        onConflict: "class_id,user_id,course_slug",
      });
    };
    let upRes = await writeRow(classCtx.bestAttemptSupported);
    if (upRes.error && upRes.error.code === "42703") {
      // Column not created yet (migration not applied) — record the
      // attempt without the trial number rather than failing the submit.
      upRes = await writeRow(false);
    }
    const upErr = upRes.error;
    if (upErr) {
      if (upErr.code === "42P01") {
        return {
          ok: false,
          error:
            "The class test store isn't ready yet — ask the owner to apply the database update, then try again.",
        };
      }
      throw new Error(`write class_test_attempts: ${upErr.message}`);
    }
    const progress: CourseProgress = {
      completedLessons: current.completedLessons,
      bestScorePct,
      bestPoints,
      passed: classPassed,
      attempts: nextAttempts,
    };
    revalidateLearn(courseSlug);
    revalidatePath(`/classes/${classId}`);
    return {
      ok: true,
      progress,
      graded,
      pct,
      earned,
      total,
      testPassed,
      checkpointsComplete,
      pendingLessons,
      historySaved: false,
      classTest: {
        classId,
        className: classCtx.className,
        attempts: nextAttempts,
        trialsLeft: classTrialsLeft(nextAttempts),
      },
    };
  }

  const attemptNo = current.attempts + 1;
  let historySaved = true;
  try {
    const rows = graded.map((g) => {
      const q = byId.get(g.questionId);
      const submitted = answers.find((a) => a.questionId === g.questionId);
      return {
        user_id: userId,
        path_id: pathId,
        attempt_no: attemptNo,
        question_id: g.questionId,
        question_type: q ? questionKind(q) : "mcq",
        correct: g.correct,
        points_earned: g.points,
        // The whole submitted answer, not just the index: an MCQ display
        // index is meaningless without the shuffled attempt, but the picked
        // text lets any later audit re-grade the attempt from the bank.
        answer: (submitted ?? null) as unknown as Json,
      };
    });
    const { error } = await db.from("quiz_attempt_answers").insert(rows);
    if (error) throw error;
  } catch {
    historySaved = false;
  }

  const next: CourseProgress = {
    ...current,
    attempts: current.attempts + 1,
    bestScorePct: current.bestScorePct == null ? pct : Math.max(current.bestScorePct, pct),
    bestPoints: Math.max(current.bestPoints, earned),
    passed: current.passed || mastered,
  };
  await writeProgress(db, userId, pathId, next);

  // Learn step 4 — a new mastery pass earns the certificate now. A retake
  // that re-passes an already-passed course changes nothing: one certificate
  // per course, issued once, and the row is never rewritten.
  if (mastered && !current.passed) {
    await issueCertificateForPass(db, userId, pathId, course, pct);
  }

  // Learn step 3 — the attempt pays its earned points (best attempt per
  // course only) and counts as an active day. Best-effort: skipped until
  // the migration is applied. The activity is recorded first, so the
  // streak (today included — and a one-day-gap restore, when this attempt
  // earns it) prices the award. Class attempts return above and never
  // reach this: no points, no activity, no streak effect.
  const award = await recordActivityForAward(db, userId, "test");
  const pointsAwarded = multipliedPoints(earned, award.streak);
  await awardPoints(db, userId, "test", courseSlug, pointsAwarded, "max");

  revalidateLearn(courseSlug);
  return {
    ok: true,
    progress: next,
    graded,
    pct,
    earned,
    total,
    testPassed,
    checkpointsComplete,
    pendingLessons,
    historySaved,
    pointsAwarded,
    multiplier: award.multiplier,
    restored: award.restored,
    streak: award.streak,
  };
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
