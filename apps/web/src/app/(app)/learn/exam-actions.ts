"use server";

import { revalidatePath } from "next/cache";
import { getDbContext } from "@/lib/db/context";
import { getCurrentUserView } from "@/lib/auth-server";
import { fetchCourse } from "@/lib/db/courses";
import { fetchCourseProgressMap } from "@/lib/db/learn-progress";
import {
  fetchTrackAttemptById,
  fetchTrackAttempts,
  insertTrackAttempt,
  updateTrackAttempt,
} from "@/lib/db/track-exam";
import {
  fetchTrackCertificateForTrack,
  issueTrackCertificate,
} from "@/lib/db/track-certificates";
import { judgeWrittenAnswer, JudgeUnavailable } from "@/lib/orchestrator/judge";
import {
  TRACK_EXAM_MAX_ATTEMPTS,
  drawTrackExam,
  examDurationMinutes,
  findPassedAttempt,
  gradeExamCalc,
  gradeExamMcq,
  scoreExam,
  toClientQuestion,
  type ClientExamQuestion,
  type ExamBank,
  type ExamSubmittedAnswer,
} from "@/lib/learn/track-exam";
import { getTrack } from "@/lib/data/learn";

/**
 * Track exam server actions — start, submit, claim.
 *
 * Trust model (the course-test pattern): the user identity always comes
 * from getDbContext() — never from the client — and the target track is
 * resolved from the code TRACKS constant. The unlock (every course test in
 * the track mastery-passed) and the 3-attempt cap are checked server-side
 * before anything is drawn or recorded. The drawn questions (with answer
 * keys and theory marking guides) live only in the track_exam_attempts row;
 * the client receives the sanitised view. Scoring is re-done on the server
 * from the stored draw — the client's reported score is never trusted.
 *
 * Timing: the attempt's expires_at is fixed at start (duration computed
 * from the drawn mix, capped at 2h30m). The client counts down and
 * auto-submits at expiry; a late submit still grades what was answered
 * and records the attempt as expired. The clock never stops for a marking
 * outage: if the theory judge is unavailable, the submit returns a
 * retryable error and records nothing — the attempt stays open and the
 * student retries within the remaining time.
 *
 * No Learn points are awarded for the exam: the certificate is the reward.
 * (Course tests keep paying points as before.)
 */

export type StartExamResult =
  | {
      ok: true;
      attemptId: string;
      attemptNo: number;
      attemptsLeft: number;
      questions: ClientExamQuestion[];
      durationMinutes: number;
      expiresAt: string;
    }
  | { ok: false; error: string };

export type SubmitExamResult =
  | {
      ok: true;
      attemptId: string;
      scorePct: number;
      passed: boolean;
      expired: boolean;
      perCourse: { courseSlug: string; earned: number; total: number; pct: number }[];
      reviseCourseSlugs: string[];
      certificateCode: string | null;
    }
  | { ok: false; error: string };

async function trackCoursesPassed(
  trackCourseSlugs: string[],
): Promise<{ passedCount: number; allPassed: boolean }> {
  const progress = await fetchCourseProgressMap();
  let passedCount = 0;
  for (const slug of trackCourseSlugs) {
    if (progress[slug]?.passed) passedCount += 1;
  }
  return { passedCount, allPassed: passedCount === trackCourseSlugs.length };
}

export async function startTrackExamAction(trackSlug: string): Promise<StartExamResult> {
  const track = getTrack(trackSlug);
  if (!track) return { ok: false, error: "Track not found." };
  const { db, userId } = await getDbContext();

  // Unlock: every course test in the track mastery-passed.
  const { passedCount, allPassed } = await trackCoursesPassed(track.courseIds);
  if (!allPassed) {
    return {
      ok: false,
      error: `Pass every course test in the ${track.title} track first — ${passedCount} of ${track.courseIds.length} passed.`,
    };
  }

  const attempts = await fetchTrackAttempts(trackSlug);
  // Resume an attempt that is still open and still in time.
  const open = attempts.find(
    (a) => a.status === "in_progress" && new Date(a.expiresAt).getTime() > Date.now(),
  );
  if (open) {
    return {
      ok: true,
      attemptId: open.id,
      attemptNo: open.attemptNo,
      attemptsLeft: TRACK_EXAM_MAX_ATTEMPTS - attempts.length,
      questions: open.questions.map(toClientQuestion),
      durationMinutes: examDurationMinutes(open.questions),
      expiresAt: open.expiresAt,
    };
  }
  const submitted = attempts.filter((a) => a.status !== "in_progress");
  if (submitted.length >= TRACK_EXAM_MAX_ATTEMPTS) {
    return { ok: false, error: "No exam attempts left for this track — the 3-attempt limit is reached." };
  }

  // Draw: 2 MCQ + 1 theory + 2 calculation per course, preferring
  // questions this student has not seen in an earlier attempt.
  const usedIds = new Set<string>();
  for (const a of attempts) for (const q of a.questions) usedIds.add(q.id);
  const banksByCourse: Record<string, ExamBank> = {};
  for (const slug of track.courseIds) {
    const course = await fetchCourse(slug);
    if (!course) return { ok: false, error: `Course not found: ${slug}.` };
    banksByCourse[slug] = {
      mcq: course.quiz,
      theory: course.examTheory ?? [],
      calc: course.examCalc ?? [],
    };
  }
  const drawn = drawTrackExam(track, banksByCourse, usedIds, Math.random);
  if (drawn.length === 0) {
    return { ok: false, error: "No exam questions are available for this track yet." };
  }
  const durationMinutes = examDurationMinutes(drawn);
  const expiresAt = new Date(Date.now() + durationMinutes * 60_000).toISOString();
  const attemptNo = attempts.length + 1;
  const inserted = await insertTrackAttempt(db, userId, trackSlug, attemptNo, drawn, expiresAt);
  if (!inserted) {
    return {
      ok: false,
      error: "The exam store isn't ready yet — ask the owner to apply the database update, then try again.",
    };
  }
  revalidatePath("/certificates");
  revalidatePath(`/certificates/${trackSlug}`);
  return {
    ok: true,
    attemptId: inserted.id,
    attemptNo,
    attemptsLeft: TRACK_EXAM_MAX_ATTEMPTS - attemptNo,
    questions: drawn.map(toClientQuestion),
    durationMinutes,
    expiresAt,
  };
}

export async function submitTrackExamAction(
  attemptId: string,
  answers: ExamSubmittedAnswer[],
): Promise<SubmitExamResult> {
  const attempt = await fetchTrackAttemptById(attemptId);
  if (!attempt) return { ok: false, error: "Exam attempt not found." };
  if (attempt.status !== "in_progress") {
    return {
      ok: true,
      attemptId: attempt.id,
      scorePct: attempt.scorePct ?? 0,
      passed: attempt.passed,
      expired: attempt.status === "expired",
      perCourse: attempt.perCourse.map((p) => ({
        courseSlug: p.courseSlug,
        earned: p.earned,
        total: p.total,
        pct: p.pct,
      })),
      reviseCourseSlugs: attempt.perCourse
        .filter((p) => p.failedQuestionIds.length > 0)
        .map((p) => p.courseSlug),
      certificateCode: null,
    };
  }
  const track = getTrack(attempt.trackSlug);
  if (!track) return { ok: false, error: "Track not found." };
  const { db, userId } = await getDbContext();
  const expired = Date.now() > new Date(attempt.expiresAt).getTime();

  const byId = new Map(answers.map((a) => [a.questionId, a]));
  const fractions = new Map<string, number>();
  for (const q of attempt.questions) {
    const submitted = byId.get(q.id);
    if (q.kind === "mcq") {
      fractions.set(q.id, submitted?.kind === "mcq" && gradeExamMcq(q, submitted.choiceText) ? 1 : 0);
    } else if (q.kind === "calculation") {
      fractions.set(
        q.id,
        submitted?.kind === "calculation" && gradeExamCalc(q, submitted.value) ? 1 : 0,
      );
    } else {
      // Written: judged against the marking guide. A judge outage is a
      // retryable error — nothing is recorded, the attempt stays open.
      const text = submitted?.kind === "theory" ? submitted.text : "";
      try {
        const judged = await judgeWrittenAnswer(q.prompt, q.guide, text);
        fractions.set(q.id, judged.fraction);
      } catch (err) {
        if (err instanceof JudgeUnavailable) {
          return { ok: false, error: err.message };
        }
        throw err;
      }
    }
  }

  const scored = scoreExam(track, attempt.questions, fractions);
  await updateTrackAttempt(db, attempt.id, {
    status: expired ? "expired" : "submitted",
    answers,
    scorePct: scored.scorePct,
    passed: scored.passed,
    perCourse: scored.perCourse,
  });

  let certificateCode: string | null = null;
  if (scored.passed) {
    const existing = await fetchTrackCertificateForTrack(track.slug);
    if (existing) {
      certificateCode = existing.code;
    } else {
      const view = await getCurrentUserView();
      const courses = await Promise.all(
        track.courseIds.map(async (slug) => {
          const course = await fetchCourse(slug);
          return { slug, title: course?.title ?? slug };
        }),
      );
      const issued = await issueTrackCertificate(db, userId, {
        recipientName: view?.name?.trim() || "OmniCiv Learner",
        trackTitle: track.title,
        trackSlug: track.slug,
        examScorePct: scored.scorePct,
        courses,
      });
      if (issued.reason === "issued") {
        certificateCode = issued.code;
      } else if (issued.reason === "failed") {
        // The pass is already recorded above; never fail the submit
        // itself over the certificate — the runner offers the claim
        // button as the recovery path.
        console.error("[track-exam] certificate issue failed at submit", {
          trackSlug: track.slug,
          message: issued.message,
        });
      }
    }
  }

  revalidatePath("/learn");
  revalidatePath("/certificates");
  revalidatePath(`/certificates/${track.slug}`);
  return {
    ok: true,
    attemptId: attempt.id,
    scorePct: scored.scorePct,
    passed: scored.passed,
    expired,
    perCourse: scored.perCourse.map((p) => ({
      courseSlug: p.courseSlug,
      earned: p.earned,
      total: p.total,
      pct: p.pct,
    })),
    reviseCourseSlugs: scored.reviseCourseSlugs,
    certificateCode,
  };
}

/**
 * Claim the track certificate for an exam already passed. This is the path
 * when the certificate store wasn't ready at exam time (the migration is
 * applied after the pass): the passed attempt is re-checked server-side,
 * and a track whose exam was never passed cannot be claimed. Idempotent:
 * a certificate already issued is handed back.
 *
 * The "isn't ready yet" error is only for the store genuinely not being
 * there (migration unapplied). A real save failure — RLS denial, outage —
 * says so plainly instead: the pass is recorded either way, and the
 * student retries the claim rather than being sent to chase a migration.
 */
export async function claimTrackCertificateAction(
  trackSlug: string,
): Promise<{ ok: true; code: string } | { ok: false; error: string }> {
  const track = getTrack(trackSlug);
  if (!track) return { ok: false, error: "Track not found." };
  const { db, userId } = await getDbContext();
  const attempts = await fetchTrackAttempts(trackSlug);
  const passed = findPassedAttempt(attempts);
  if (!passed) {
    return { ok: false, error: "Pass the track exam first — the certificate is earned by passing it." };
  }
  const existing = await fetchTrackCertificateForTrack(trackSlug);
  if (existing) return { ok: true, code: existing.code };
  const view = await getCurrentUserView();
  const courses = await Promise.all(
    track.courseIds.map(async (slug) => {
      const course = await fetchCourse(slug);
      return { slug, title: course?.title ?? slug };
    }),
  );
  const issued = await issueTrackCertificate(db, userId, {
    recipientName: view?.name?.trim() || "OmniCiv Learner",
    trackTitle: track.title,
    trackSlug: track.slug,
    examScorePct: passed.scorePct!,
    courses,
  });
  if (issued.reason !== "issued") {
    return {
      ok: false,
      error:
        issued.reason === "store-not-ready"
          ? "The certificate store isn't ready yet — apply the database update, then claim again."
          : "The certificate could not be saved — your exam pass is recorded. Try again, and tell the owner if it keeps failing.",
    };
  }
  revalidatePath("/certificates");
  revalidatePath(`/certificates/${trackSlug}`);
  return { ok: true, code: issued.code };
}
