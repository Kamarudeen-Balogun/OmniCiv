"use server";

import { revalidatePath } from "next/cache";
import { getDbContext } from "@/lib/db/context";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Json } from "@/lib/db/database.types";
import type { Course, CourseProgress } from "@/lib/data/learn";
import { EMPTY_PROGRESS } from "@/lib/data/learn";
import { fetchCourse, visibleCheckpointKey } from "@/lib/db/courses";
import { resolveClassTestContext } from "@/lib/db/classes";
import {
  classTestClosedMessage,
  classTrialsExhaustedMessage,
  classTrialsLeft,
  isClassTestClosedByDueDate,
} from "@/lib/classes/class-test";
import { nextBestAttempt } from "@/lib/classes/leaderboard";
import { courseCheckpointsComplete } from "@/lib/db/learn-progress";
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
 * `course_progress` table (the aggregate the UI reads). A per-lesson
 * `progress` mirror table also exists in the schema, but nothing ever read
 * its `status` — the writes stopped mirroring into it in Dec 2026
 * (audit finding #18) — so it is no longer written here.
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
       * Test attempts always carry it: the points this attempt actually
       * added to the lifetime total (0 on a retake that doesn't beat the
       * best — retakes never double-count). Lesson and checkpoint
       * completions carry it only when they banked points; absent when
       * nothing was banked (already complete, or the ledger migration
       * is not applied yet). The multiplier priced the attempt's points;
       * on a 0-add attempt it priced nothing new.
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
    lastVisitedAt: data.last_visited_at ?? null,
  };
}

/** Write the full aggregate back (idempotent upsert on user_id,path_id).
 *  Any progress write is activity on the course, so it refreshes the
 *  last-visited stamp too. */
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
      last_visited_at: new Date().toISOString(),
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

/** Checkpoint keys defined in one lesson's stored blocks — only the ones
 *  the student can actually see and pass (visibleCheckpointKey: the exact
 *  render path). A stored checkpoint the reader drops is invisible, so no
 *  student can ever pass it; counting it here stranded the lesson
 *  uncompletable with "Complete the checks in this lesson first" although
 *  the lesson showed no checks (2026-12-04). */
async function lessonCheckpointKeys(db: DbClient, lessonUuid: string): Promise<string[]> {
  const { data, error } = await db
    .from("lesson_blocks")
    .select("kind,content")
    .eq("lesson_id", lessonUuid);
  if (error) throw new Error(`checkpoint keys: ${error.message}`);
  const keys: string[] = [];
  for (const row of data ?? []) {
    const key = visibleCheckpointKey(row);
    if (key) keys.push(key);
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
 * Per-course certificates are RETIRED (2026-12-01, track certificates):
 * a course pass now counts toward its discipline track, and the
 * certificate comes from passing the track exam. Already-issued course
 * certificates stay valid (their rows are untouched); no new ones are
 * issued anywhere — the mastery branches below flip the pass flag and
 * stop there, and claimCertificateAction refuses new course claims.
 */

/**
 * Mark one lesson complete. Adds it to the course's completed set (deduped).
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
        // No certificate here any more: the pass counts toward the
        // course's track (see the note above).
      }
    }
  }

  // Learn step 3 — a first completion pays lesson points and counts as an
  // active day. Best-effort: skipped until the migration is applied. The
  // activity is recorded first, so the streak (today included — and a
  // one-day-gap restore, when this completion earns it) prices the award.
  let lessonAward: { award: StreakAward; points: number } | null = null;
  if (newlyCompleted) {
    const award = await recordActivityForAward(db, userId, "lesson");
    const points = multipliedPoints(LESSON_POINTS, award.streak);
    const awardResult = await awardPoints(
      db,
      userId,
      "lesson",
      `${courseSlug}:${lessonId}`,
      points,
      "once",
    );
    if (awardResult.banked) lessonAward = { award, points };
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
 * passed. RETIRED 2026-12-01 (track certificates): per-course certificates
 * are no longer issued, so this now refuses — the pass itself is still
 * verified and the stored pass flag corrected (the pass counts toward the
 * course's track), but the certificate comes from the track exam. A
 * certificate already issued for the course stays valid and is listed on
 * the certificates hub; nothing here revokes it.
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
  return {
    ok: false,
    error:
      "Course certificates are no longer issued — pass every course in the track and the track exam to earn the track certificate. See your certificates for the track.",
  };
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
      const awardResult = await awardPoints(
        db,
        userId,
        "checkpoint",
        `${courseSlug}:${lessonId}:${checkpointKey}`,
        points,
        "once",
      );
      if (awardResult.banked) checkAward = { award, points };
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
        /** Trials this assignment allows — the lecturer's setting, 3 unless set. */
        maxTrials: number;
      };
      /**
       * Personal tests only: this attempt's points after the streak
       * multiplier, the multiplier that priced it, whether it restored a
       * streak, and the streak it was priced on. Class attempts never
       * touch points, so these are absent there.
       */
      pointsAwarded?: number;
      /**
       * Personal tests only: the EARNED best (course_progress.bestPoints),
       * not the ledger's banked best — the result page restates it next
       * to the +0 line on a 0-add retake ("Best attempt: N points —
       * already counted") so the claim matches the course page. The
       * ledger row holds the streak-multiplied value (200 × 1.1 = 220
       * for mide's first Mohr–Coulomb pass), which read wrong there.
       */
      bestAttemptPoints?: number;
      /**
       * Personal tests only: the ledger's standing best for this course
       * after this attempt — what the best attempt actually banked,
       * streak multiplier included (200 earned banks as 220 at a ×1.1
       * streak). The 0-add explainer line states it, and only states
       * the streak multiplier when that is derivable from it (see
       * `zeroAddExplainerLine`). Absent when the ledger couldn't be
       * read (migration not applied) — the page then shows no
       * explainer rather than an invented number.
       */
      bankedBestPoints?: number;
      multiplier?: number;
      restored?: boolean;
      streak?: number;
    }
  | { ok: false; error: string };

/**
 * One graded test attempt, re-graded on the server. With `classId` the
 * attempt belongs to that class: it draws on the class's own trial
 * budget (set by the lecturer for the assignment, 3 unless set) and is
 * recorded only in class_test_attempts — personal progress, points,
 * badges and certificates are untouched, so a prior personal pass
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
    /** Trials this assignment allows — the lecturer's setting, 3 unless set. */
    maxTrials: number;
  } | null = null;
  let classAttemptsUsed = 0;
  if (classId) {
    const resolved = await resolveClassTestContext(db, userId, classId, courseSlug);
    if (!resolved.ok) return { ok: false, error: resolved.error };
    // Due-date closure: once the due day has passed the class test is
    // closed — same shape as the trial-budget refusal below, before
    // grading, never recorded. The pass stands; the lecturer reopens
    // it by moving the due date.
    if (isClassTestClosedByDueDate(resolved.dueAt)) {
      return { ok: false, error: classTestClosedMessage(resolved.className, resolved.dueAt) };
    }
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
    if (classAttemptsUsed >= resolved.maxTrials) {
      return { ok: false, error: classTrialsExhaustedMessage(resolved.className, resolved.maxTrials) };
    }
    classCtx = {
      className: resolved.className,
      bestScorePct: row?.best_score_pct != null ? Number(row.best_score_pct) : null,
      bestPoints: row?.best_points ?? 0,
      bestAttempt: row?.best_attempt ?? null,
      bestAttemptSupported,
      maxTrials: resolved.maxTrials,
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
      lastVisitedAt: current.lastVisitedAt,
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
        trialsLeft: classTrialsLeft(nextAttempts, classCtx.maxTrials),
        maxTrials: classCtx.maxTrials,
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

  // No certificate is issued on a mastery pass any more (track
  // certificates, 2026-12-01): the pass counts toward the course's track,
  // and the certificate comes from passing the track exam.

  // Learn step 3 — the attempt pays its earned points (best attempt per
  // course only) and counts as an active day. Best-effort: skipped until
  // the migration is applied. The activity is recorded first, so the
  // streak (today included — and a one-day-gap restore, when this attempt
  // earns it) prices the award. Class attempts return above and never
  // reach this: no points, no activity, no streak effect.
  const award = await recordActivityForAward(db, userId, "test");
  const attemptPoints = multipliedPoints(earned, award.streak);
  // The result page reports what this attempt actually ADDED to the
  // lifetime total — not the attempt's points. A retake that doesn't beat
  // the best adds 0 (retakes never double-count), and the page must say
  // so: D3, 2026-12-06 — the page claimed "+200 points" for retakes
  // that added nothing, while the total correctly stayed put.
  const awardResult = await awardPoints(db, userId, "test", courseSlug, attemptPoints, "max");
  const pointsAwarded = awardResult.added;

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
    // The restated best is the EARNED best (course_progress.bestPoints),
    // not the ledger's banked best (awardResult.best): the ledger row
    // holds the streak-multiplied value (200 × 1.1 = 220 for mide's first
    // Mohr–Coulomb pass), while the course page shows the earned best
    // (200). Restating the banked number read wrong on the spot because
    // nothing the student can see says 220 (2026-12-06). Banking is
    // untouched — only what the result page restates changes.
    bestAttemptPoints: next.bestPoints,
    // The banked best (awardResult.best) — what the best attempt
    // actually banked, streak multiplier included — rides along so
    // the 0-add explainer line can state it (2026-12-06). Absent
    // when the ledger couldn't be read; the page then shows no
    // explainer rather than an invented number.
    bankedBestPoints: awardResult.best,
    multiplier: award.multiplier,
    restored: award.restored,
    streak: award.streak,
  };
}

/**
 * Retake the course: clear lesson completion and the pass flag so the learner
 * works through it again. Best score, points, and attempt history are kept
 * (retaking never erases what you've earned).
 */
export async function retakeCourseAction(courseSlug: string): Promise<ActionResult> {
  if (!courseSlug) return { ok: false, error: "Missing course." };
  const { db, userId, workspaceId } = await getDbContext();
  const pathId = await resolvePathId(db, workspaceId, courseSlug);
  if (!pathId) return { ok: false, error: "Course not found." };

  const current = await readProgress(db, userId, pathId);
  const next: CourseProgress = { ...current, completedLessons: [], passed: false };
  await writeProgress(db, userId, pathId, next);

  // Retaking also clears checkpoint attempts, so the lessons are worked
  // through again from scratch (matching the cleared completion).
  const { data: lessons } = await db.from("lessons").select("id").eq("path_id", pathId);
  const lessonIds = (lessons ?? []).map((l) => l.id);
  if (lessonIds.length > 0) {
    await db
      .from("lesson_checkpoints")
      .delete()
      .eq("user_id", userId)
      .in("lesson_id", lessonIds);
  }

  revalidateLearn(courseSlug);
  return { ok: true, progress: next };
}
