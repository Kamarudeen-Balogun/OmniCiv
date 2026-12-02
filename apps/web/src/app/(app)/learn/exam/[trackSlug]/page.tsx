import Link from "next/link";
import type { Route } from "next";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/layout/PageHeader";
import { Icon } from "@/components/ui/Icon";
import { ExamStartClient } from "@/components/learn/ExamStartClient";
import { ExamResultView } from "@/components/learn/ExamResultView";
import {
  EXAM_CALC_PER_COURSE,
  EXAM_MCQ_PER_COURSE,
  EXAM_THEORY_PER_COURSE,
  MINUTES_PER_CALC,
  MINUTES_PER_MCQ,
  MINUTES_PER_THEORY,
  TRACK_EXAM_MAX_ATTEMPTS,
  TRACK_EXAM_MAX_MINUTES,
  TRACK_EXAM_PASS_PCT,
  formatDuration,
  resolveExamPageView,
} from "@/lib/learn/track-exam";
import { getCourse, getTrack } from "@/lib/data/learn";
import { fetchCourseProgressMap } from "@/lib/db/learn-progress";
import { fetchTrackAttempts } from "@/lib/db/track-exam";
import { fetchTrackCertificateForTrack } from "@/lib/db/track-certificates";

export const dynamic = "force-dynamic";

/**
 * Track exam start screen — what the exam is, before the clock starts.
 *
 * Shows the requirements, the question count (5 per course, mixed types),
 * the time limit and the attempts left. The limit is computed from the
 * question mix — 1 minute per multiple-choice, 4 per written, 5 per
 * calculation, at most 2h30m — and is confirmed by the countdown once the
 * exam starts (the drawn mix fixes it exactly; a short bank can only make
 * it shorter, never longer).
 *
 * Starting draws fresh questions server-side and fixes the expiry; the
 * runner then counts down and auto-submits at zero.
 *
 * The page also renders the latest finished attempt's result, read from
 * the stored attempt (resolveExamPageView) — never only from the runner's
 * local state. The submit action's revalidatePath refreshes this route
 * after grading, and on the final attempt that refresh used to land on
 * the "All 3 attempts used" branch and unmount the runner with the
 * result still in it (live 2026-12-02). The result is the record: the
 * locked view must never swallow it.
 */
export default async function TrackExamPage({ params }: { params: { trackSlug: string } }) {
  const track = getTrack(params.trackSlug);
  if (!track) notFound();

  const [progressMap, attempts, cert] = await Promise.all([
    fetchCourseProgressMap(),
    fetchTrackAttempts(track.slug),
    fetchTrackCertificateForTrack(track.slug),
  ]);
  const passedCount = track.courseIds.filter((id) => progressMap[id]?.passed).length;
  const examReady = passedCount === track.courseIds.length;
  const openAttempt = attempts.find((a) => a.status === "in_progress");
  const attemptsLeft = Math.max(0, TRACK_EXAM_MAX_ATTEMPTS - attempts.length);
  const pageView = resolveExamPageView({ hasCertificate: !!cert, examReady, attempts });
  const questionCount = track.courseIds.length * 5;
  // Nominal limit from the mix shape (2 MCQ + 1 written + 2 calculation per
  // course); the runner shows the exact limit from the actual draw.
  const nominalMinutes = Math.min(
    TRACK_EXAM_MAX_MINUTES,
    track.courseIds.length *
      (EXAM_MCQ_PER_COURSE * MINUTES_PER_MCQ +
        EXAM_THEORY_PER_COURSE * MINUTES_PER_THEORY +
        EXAM_CALC_PER_COURSE * MINUTES_PER_CALC),
  );
  const courseTitles: Record<string, string> = {};
  for (const id of track.courseIds) {
    courseTitles[id] = getCourse(id)?.title ?? id;
  }

  return (
    <>
      <PageHeader
        eyebrow="Certificates"
        title={`${track.title} — track exam`}
        subtitle="Pass the exam at 70% or better to earn the track certificate."
      />

      {cert ? (
        <section className="card p-5">
          <p className="text-sm">
            You already earned this certificate — exam {cert.examScorePct}%.
          </p>
          <Link href={`/certificates/${track.slug}` as Route} className="btn btn-primary mt-4 h-11 w-full sm:w-auto">
            View the certificate
          </Link>
        </section>
      ) : pageView.view === "result" ? (
        <>
          <ExamResultView
            trackSlug={track.slug}
            courseTitles={courseTitles}
            attemptNo={pageView.attempt.attemptNo}
            scorePct={pageView.attempt.scorePct ?? 0}
            passed={pageView.attempt.passed}
            expired={pageView.attempt.status === "expired"}
            perCourse={pageView.attempt.perCourse}
            reviseCourseSlugs={pageView.attempt.perCourse
              .filter((p) => p.failedQuestionIds.length > 0)
              .map((p) => p.courseSlug)}
            certificateCode={null}
            attemptsLeft={pageView.attemptsLeft}
          />
          {pageView.attemptsLeft > 0 ? (
            <section className="card p-5">
              <h2 className="text-sm font-semibold">
                {pageView.attempt.passed ? "Try for a better score" : "Try again"}
              </h2>
              <p className="mt-1 text-sm text-muted">
                {pageView.attemptsLeft} {pageView.attemptsLeft === 1 ? "attempt" : "attempts"}{" "}
                left of {TRACK_EXAM_MAX_ATTEMPTS}. Each attempt draws fresh questions.
              </p>
              <div className="mt-4">
                <ExamStartClient trackSlug={track.slug} trackTitle={track.title} courseTitles={courseTitles} />
              </div>
            </section>
          ) : (
            <section className="card p-5">
              <p className="text-sm text-muted">
                All {TRACK_EXAM_MAX_ATTEMPTS} attempts used for this track — the exam stays locked.
              </p>
              <Link href={`/certificates/${track.slug}` as Route} className="btn btn-soft mt-4 h-11 w-full sm:w-auto">
                Back to the track
              </Link>
            </section>
          )}
        </>
      ) : !examReady ? (
        <section className="card p-5">
          <div className="flex items-start gap-3">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-surface-2 text-muted">
              <Icon name="lock" size={21} />
            </span>
            <div>
              <h2 className="font-semibold">Exam locked</h2>
              <p className="mt-0.5 text-sm text-muted">
                Pass every course test in the {track.title} track first — {passedCount} of{" "}
                {track.courseIds.length} passed.
              </p>
            </div>
          </div>
          <Link href={`/certificates/${track.slug}` as Route} className="btn btn-primary mt-4 h-11 w-full sm:w-auto">
            See the track path
          </Link>
        </section>
      ) : (
        <section className="card p-5">
          <h2 className="text-sm font-semibold">Before you start</h2>
          <ul className="mt-3 space-y-2 text-sm text-muted">
            <li className="flex items-start gap-2">
              <Icon name="check" size={15} className="mt-0.5 shrink-0 text-accent" />
              {questionCount} questions — 5 from each of the {track.courseIds.length} courses, in
              a random order: {EXAM_MCQ_PER_COURSE} multiple-choice, {EXAM_THEORY_PER_COURSE}{" "}
              written and {EXAM_CALC_PER_COURSE} calculation per course.
            </li>
            <li className="flex items-start gap-2">
              <Icon name="check" size={15} className="mt-0.5 shrink-0 text-accent" />
              Score out of 100, pass mark {TRACK_EXAM_PASS_PCT}%. Every question counts the same.
            </li>
            <li className="flex items-start gap-2">
              <Icon name="check" size={15} className="mt-0.5 shrink-0 text-accent" />
              Time limit: {formatDuration(nominalMinutes)} (1 minute per multiple-choice, 4 per
              written, 5 per calculation, at most {formatDuration(TRACK_EXAM_MAX_MINUTES)}). The
              timer counts down once you start, and the exam submits automatically at zero.
            </li>
            <li className="flex items-start gap-2">
              <Icon name="check" size={15} className="mt-0.5 shrink-0 text-accent" />
              {attemptsLeft} {attemptsLeft === 1 ? "attempt" : "attempts"} left of{" "}
              {TRACK_EXAM_MAX_ATTEMPTS}. Each attempt draws fresh questions. If you fail, the
              result shows which courses to revise.
            </li>
            <li className="flex items-start gap-2">
              <Icon name="check" size={15} className="mt-0.5 shrink-0 text-accent" />
              Written answers are marked against the question&apos;s marking guide — judged, not
              engine-verified. Calculation answers are checked by the engine.
            </li>
          </ul>
          <div className="mt-5">
            <ExamStartClient trackSlug={track.slug} trackTitle={track.title} courseTitles={courseTitles} />
          </div>
          {openAttempt ? (
            <p className="mt-3 text-xs text-muted">
              You have an exam in progress — starting resumes it with the time left.
            </p>
          ) : null}
        </section>
      )}
    </>
  );
}
