import Link from "next/link";
import type { Route } from "next";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/layout/PageHeader";
import { Icon } from "@/components/ui/Icon";
import { CertificateView } from "@/components/learn/CertificateView";
import { getTrack, getCourse } from "@/lib/data/learn";
import { fetchCourseProgressMap } from "@/lib/db/learn-progress";
import { fetchTrackAttempts } from "@/lib/db/track-exam";
import { fetchTrackCertificateForTrack } from "@/lib/db/track-certificates";
import { formatDuration } from "@/lib/learn/track-exam";
import { formatIssuedDate } from "@/lib/learn/certificates";

export const dynamic = "force-dynamic";

/**
 * Track detail — one track's path, requirements and the learner's progress.
 *
 * - The path: the track's courses in prerequisite order, each marked passed
 *   or not, linking to the course.
 * - The requirements: pass every course test, then the track exam at 70% or
 *   better (max 3 attempts; the exam time limit is computed from the drawn
 *   questions and shown on the exam start screen).
 * - Exam status: attempts used, best score, attempts left, and a link to
 *   start or resume the exam when it is unlocked; the earned certificate
 *   (with its verification link) once the exam is passed.
 */
export default async function TrackDetailPage({
  params,
}: {
  params: { trackSlug: string };
}) {
  const track = getTrack(params.trackSlug);
  if (!track) notFound();

  const [progressMap, attempts, cert] = await Promise.all([
    fetchCourseProgressMap(),
    fetchTrackAttempts(track.slug),
    fetchTrackCertificateForTrack(track.slug),
  ]);
  const passedCount = track.courseIds.filter((id) => progressMap[id]?.passed).length;
  const examReady = passedCount === track.courseIds.length;
  const scored = attempts.filter((a) => a.status !== "in_progress" && a.scorePct != null);
  const best = scored.length ? Math.max(...scored.map((a) => a.scorePct ?? 0)) : null;
  const openAttempt = attempts.find((a) => a.status === "in_progress");
  const attemptsLeft = Math.max(0, 3 - attempts.length);
  const examDone = attempts.length >= 3 && !openAttempt;

  return (
    <>
      <PageHeader
        eyebrow="Certificates"
        title={track.title}
        subtitle={track.blurb}
      />

      {/* Requirements */}
      <section className="card mb-4 p-4 sm:p-5">
        <h2 className="text-sm font-semibold">What it takes</h2>
        <ul className="mt-2 space-y-2 text-sm text-muted">
          <li className="flex items-start gap-2">
            <Icon name="check" size={15} className="mt-0.5 shrink-0 text-accent" />
            Pass the end-of-course test of every course in the track ({track.courseIds.length}{" "}
            courses) — test at or above the pass mark, with every checkpoint done.
          </li>
          <li className="flex items-start gap-2">
            <Icon name="check" size={15} className="mt-0.5 shrink-0 text-accent" />
            Pass the track exam at 70% or better — {5 * track.courseIds.length} questions drawn
            from every course in the track (multiple-choice, written and calculation), in a random
            order. Max 3 attempts; each attempt draws fresh questions.
          </li>
          <li className="flex items-start gap-2">
            <Icon name="check" size={15} className="mt-0.5 shrink-0 text-accent" />
            The exam is timed — the limit is computed from the questions drawn (1 minute per
            multiple-choice, 4 per written, 5 per calculation, at most 2 hours 30 minutes) and
            shown before you start.
          </li>
        </ul>
        <p className="mt-3 text-xs text-faint">
          Certificates record an accomplishment on OmniCiv. OmniCiv is not an accredited
          institution, and a certificate is not a professional qualification, licence or
          accreditation.
        </p>
      </section>

      {/* The path */}
      <section className="card mb-4 p-4 sm:p-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-sm font-semibold">The path</h2>
          <span className="text-xs text-muted">
            {passedCount} of {track.courseIds.length} passed
          </span>
        </div>
        <ol className="mt-3 space-y-2">
          {track.courseIds.map((courseId, i) => {
            const course = getCourse(courseId);
            const passed = progressMap[courseId]?.passed ?? false;
            return (
              <li key={courseId}>
                <Link
                  href={`/learn/${courseId}` as Route}
                  className="card card-hover flex items-center gap-3 p-3"
                >
                  <span className="mono grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-surface-2 text-sm font-semibold">
                    {i + 1}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">
                      {course?.title ?? courseId}
                    </span>
                    <span className="block text-xs text-muted">
                      {course ? `Level ${course.level} · ${course.domain}` : ""}
                    </span>
                  </span>
                  {passed ? (
                    <span className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-accent">
                      <Icon name="check" size={14} /> Passed
                    </span>
                  ) : (
                    <span className="shrink-0 text-xs text-faint">Not passed</span>
                  )}
                </Link>
              </li>
            );
          })}
        </ol>
      </section>

      {/* Exam status */}
      <section className="card mb-4 p-4 sm:p-5">
        <h2 className="text-sm font-semibold">The exam</h2>
        {cert ? (
          <p className="mt-2 text-sm text-muted">
            Passed — {cert.examScorePct}% on the exam, certificate issued{" "}
            {formatIssuedDate(cert.issuedAt)}.
          </p>
        ) : !examReady ? (
          <p className="mt-2 text-sm text-muted">
            Locked — pass all {track.courseIds.length} course tests first (
            {passedCount} of {track.courseIds.length} done). The exam draws 5 questions per
            course, {5 * track.courseIds.length} in total.
          </p>
        ) : examDone ? (
          <p className="mt-2 text-sm text-muted">
            All 3 attempts used — best score {best ?? "—"}%. The exam stays locked at 3 attempts.
          </p>
        ) : (
          <div className="mt-2 space-y-2 text-sm text-muted">
            <p>
              Unlocked — {attempts.length} of 3 attempts used
              {best != null ? `, best score ${best}%` : ""}.{" "}
              {attemptsLeft} {attemptsLeft === 1 ? "attempt" : "attempts"} left.
            </p>
            <p>
              The time limit is computed from the questions drawn and shown on the start screen
              (at most {formatDuration(150)}).
            </p>
          </div>
        )}
        {examReady && !cert && !examDone ? (
          <Link href={`/learn/exam/${track.slug}` as Route} className="btn btn-primary mt-4 h-11 w-full sm:w-auto">
            <Icon name="play" size={17} />
            {openAttempt ? "Resume the exam" : scored.length ? "Try again" : "Start the exam"}
          </Link>
        ) : null}
        {attempts.length > 0 && !cert ? (
          <ul className="mt-4 space-y-2">
            {attempts.map((a) => (
              <li key={a.id} className="flex items-center justify-between gap-3 rounded-lg border border-border p-3 text-sm">
                <span>
                  Attempt {a.attemptNo} ·{" "}
                  {a.status === "in_progress"
                    ? "in progress"
                    : a.status === "expired"
                      ? `time expired — ${a.scorePct ?? "—"}%`
                      : `${a.scorePct ?? "—"}% ${a.passed ? "— passed" : "— not passed"}`}
                </span>
                {a.status === "in_progress" ? (
                  <Link href={`/learn/exam/${track.slug}` as Route} className="shrink-0 text-xs font-medium text-primary hover:underline">
                    Resume →
                  </Link>
                ) : !a.passed ? (
                  <span className="shrink-0 text-xs text-muted">
                    Revise: {a.perCourse.filter((p) => p.failedQuestionIds.length > 0).map((p) => getCourse(p.courseSlug)?.title ?? p.courseSlug).join(", ") || "—"}
                  </span>
                ) : null}
              </li>
            ))}
          </ul>
        ) : null}
      </section>

      {/* Earned certificate */}
      {cert ? (
        <section className="space-y-3">
          <CertificateView cert={cert} />
          <Link
            href={`/c/${cert.code}` as Route}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline"
          >
            Open the public verification page <Icon name="external" size={13} />
          </Link>
        </section>
      ) : null}
    </>
  );
}
