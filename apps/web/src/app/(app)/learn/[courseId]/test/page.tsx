import { notFound } from "next/navigation";
import Link from "next/link";
import type { Route } from "next";
import { Icon } from "@/components/ui/Icon";
import { QuizRunner } from "@/components/learn/QuizRunner";
import { fetchCourse } from "@/lib/db/courses";
import { fetchCourseProgress } from "@/lib/db/learn-progress";
import { fetchClassTestState, type ClassTestState } from "@/lib/db/classes";
import {
  classTestClosedMessage,
  isClassTestClosedByDueDate,
} from "@/lib/classes/class-test";

export const dynamic = "force-dynamic";

export default async function CourseTestPage({
  params,
  searchParams,
}: {
  params: { courseId: string };
  searchParams?: { class?: string | string[] };
}) {
  const classId = typeof searchParams?.class === "string" ? searchParams.class : null;
  const [course, progress] = await Promise.all([
    fetchCourse(params.courseId),
    fetchCourseProgress(params.courseId),
  ]);
  if (!course || course.status !== "available" || course.quiz.length === 0 || course.lessons.length === 0)
    notFound();

  // Class mode: the test belongs to the class — its own 3-trial budget and
  // its own score, separate from personal Learn. An invalid class context
  // is an honest error card, never a silent personal test.
  let classState: ClassTestState | null = null;
  let classError: string | null = null;
  if (classId) {
    const res = await fetchClassTestState(classId, course.id);
    if (res.ok) classState = res.state;
    else classError = res.error;
  }
  const backHref = (classState
    ? `/learn/${course.id}?class=${classState.classId}`
    : `/learn/${course.id}`) as Route;
  // Checkpoint questions defined in this course's lessons (0 for beam and
  // truss). The header copy must not promise checks that don't exist —
  // with none defined the test alone decides the pass.
  const checkpointTotal = course.lessons.reduce(
    (n, l) => n + l.blocks.filter((b) => b.kind === "checkpoint").length,
    0,
  );

  // The test covers the whole course, so it only opens once the learner has
  // started it — a student with no lesson done cannot open it at all. The
  // check is server-side: the link is never the enforcement. The gate is
  // the same in class mode: the class test covers the whole course, so the
  // lessons come first.
  if (progress.completedLessons.length === 0) {
    return (
      <div className="mx-auto max-w-3xl">
        <Link
          href={backHref}
          className="mb-3 inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-text"
        >
          <Icon name="arrow-right" size={14} className="rotate-180" /> {course.title}
        </Link>

        <header className="mb-6 fade-in">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-faint">
            <Icon name="target" size={15} /> End-of-course test
          </div>
          <h1 className="mt-1.5 text-2xl font-semibold tracking-tight">{course.title}</h1>
        </header>

        <div className="card p-5">
          <p className="flex items-center gap-2 text-sm font-semibold">
            <Icon name="book" size={16} className="text-warning" /> Finish the lessons first
          </p>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            This test covers the whole course, so it opens once you have started it. Work through
            the lessons below
            {checkpointTotal > 0 ? (
              <> — each one ends with checks on its worked calculation, and marking a lesson complete needs those checks passed.</>
            ) : (
              <> — this course has no checkpoint questions, so the test alone decides the pass.</>
            )}
          </p>
          <ol className="mt-4 space-y-2">
            {course.lessons.map((l, i) => (
              <li key={l.id}>
                <Link
                  href={`/learn/${course.id}/lessons/${l.id}` as Route}
                  className="card card-hover flex items-center gap-3 p-4"
                >
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-surface-2 text-sm font-semibold text-muted">
                    {i + 1}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">{l.title}</span>
                    <span className="block truncate text-xs text-muted">{l.summary}</span>
                  </span>
                  <Icon name="chevron-right" size={17} className="shrink-0 text-faint" />
                </Link>
              </li>
            ))}
          </ol>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl">
      <Link
        href={backHref}
        className="mb-3 inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-text"
      >
        <Icon name="arrow-right" size={14} className="rotate-180" /> {course.title}
      </Link>

      <header className="mb-6 fade-in">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-faint">
          <Icon name="target" size={15} /> End-of-course test
        </div>
        <h1 className="mt-1.5 text-2xl font-semibold tracking-tight">{course.title}</h1>
        <p className="mt-1.5 text-sm text-muted">
          Answer every question, then submit for a graded, hand-checkable result. Score{" "}
          {course.passPct}% or more
          {checkpointTotal > 0 ? (
            <>
              {" "}<em>and</em> pass every lesson&apos;s checks
            </>
          ) : null}
          {classState ? (
            <>
              {" "}to pass this class test — the score counts for “{classState.className}” only, not
              for your own Learn points or certificates.
            </>
          ) : (
            <>
              {" "}to complete the course and bank your points — a passed test on its own is not
              a pass.
            </>
          )}
          {checkpointTotal === 0 ? (
            <> This course has no checkpoint questions, so the test alone decides the pass.</>
          ) : null}
        </p>
      </header>

      {classError ? (
        <div className="card border-danger/50 p-5">
          <p className="flex items-center gap-2 text-sm font-semibold text-danger">
            <Icon name="shield" size={16} /> This class test isn&apos;t available
          </p>
          <p className="mt-2 text-sm leading-relaxed text-muted">{classError}</p>
          <Link href={`/learn/${course.id}` as Route} className="btn btn-ghost mt-4 h-10">
            Take the test on your own instead
          </Link>
        </div>
      ) : classState && isClassTestClosedByDueDate(classState.dueAt) ? (
        <div className="card p-5">
          <p className="flex items-center gap-2 text-sm font-semibold">
            <Icon name="clock" size={16} className="text-warning" /> This class test has closed
          </p>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            {classTestClosedMessage(classState.className, classState.dueAt)}
            {classState.bestScorePct != null
              ? ` Your best score stands at ${classState.bestScorePct}%.`
              : ""}
            {classState.passed ? " You passed the class test." : ""}
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href={`/classes/${classState.classId}` as Route} className="btn btn-primary h-10">
              Back to the class
            </Link>
            <Link href={`/learn/${course.id}` as Route} className="btn btn-ghost h-10">
              Take the test on your own
            </Link>
          </div>
        </div>
      ) : classState && classState.trialsLeft === 0 ? (
        <div className="card p-5">
          <p className="flex items-center gap-2 text-sm font-semibold">
            <Icon name="target" size={16} className="text-warning" /> No trials left in this class
          </p>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            You have used all {classState.maxTrials}{" "}
            {classState.maxTrials === 1 ? "trial" : "trials"} for this class test in “{classState.className}”.
            {classState.bestScorePct != null
              ? ` Your best score stands at ${classState.bestScorePct}%.`
              : ""}
            {classState.passed ? " You passed the class test." : " Ask your lecturer if you need another trial."}
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href={`/classes/${classState.classId}` as Route} className="btn btn-primary h-10">
              Back to the class
            </Link>
            <Link href={`/learn/${course.id}` as Route} className="btn btn-ghost h-10">
              Take the test on your own
            </Link>
          </div>
        </div>
      ) : (
        <QuizRunner
          courseId={course.id}
          courseTitle={course.title}
          firstLessonId={course.lessons[0].id}
          passPct={course.passPct}
          questions={course.quiz}
          progress={progress}
          classTest={
            classState
              ? {
                  classId: classState.classId,
                  className: classState.className,
                  attempts: classState.attempts,
                  bestScorePct: classState.bestScorePct,
                  trialsLeft: classState.trialsLeft,
                  maxTrials: classState.maxTrials,
                }
              : undefined
          }
        />
      )}
    </div>
  );
}
