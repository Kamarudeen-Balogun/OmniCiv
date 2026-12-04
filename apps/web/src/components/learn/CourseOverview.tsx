"use client";

import Link from "next/link";
import type { Route } from "next";
import type { CourseMeta, CourseProgress } from "@/lib/data/learn";
import { LEVEL_VARIANT } from "@/lib/data/learn";
import type { CertificateRecord } from "@/lib/learn/certificates";
import { Icon } from "@/components/ui/Icon";
import { Chip } from "@/components/ui/Chip";
import { ProgressRing } from "./ProgressRing";
import { CertificateCard } from "./CertificateCard";
import { isClassTestClosedByDueDate } from "@/lib/classes/class-test";

function formatDue(dueAt: string | null): string | null {
  if (!dueAt) return null;
  const d = new Date(dueAt);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

/**
 * CourseOverview — a course's landing page: outcomes, the lesson sequence with
 * completion state, and the gateway to the end-of-course test. Progress is read
 * from the database on the server and passed in. The test is where points are
 * earned and pass/fail is decided; failing sends the learner back to retake the
 * course. A passed course earns a certificate (Learn step 4) — shown here with
 * its download and verification link, or offered for claiming when the pass
 * predates the certificate table.
 */
export function CourseOverview({
  course,
  progress,
  checkpointsComplete,
  certificate,
  classTest,
}: {
  course: CourseMeta;
  progress: CourseProgress;
  /** Whether every checkpoint in the course is passed — the second half of the mastery pass. */
  checkpointsComplete: boolean;
  /** The issued certificate for this course, if one exists. */
  certificate: CertificateRecord | null;
  /**
   * Class mode: the test gateway shows this class's own trial budget and
   * score, separate from personal Learn. The certificate card is hidden —
   * class tests never issue certificates.
   */
  classTest?: {
    classId: string;
    className: string;
    attempts: number;
    bestScorePct: number | null;
    trialsLeft: number;
    maxTrials: number;
    /** The assignment's due date; null when the lecturer set none. */
    dueAt: string | null;
  };
}) {
  // A due date is a deadline: once the due day has passed the class
  // test closes — the gateway shows the closed state instead of the
  // Take button, and the server refuses any late submission.
  const classTestClosed = classTest ? isClassTestClosedByDueDate(classTest.dueAt) : false;
  const classTestDue = classTest ? formatDue(classTest.dueAt) : null;
  const doneSet = new Set(progress.completedLessons);
  const doneCount = doneSet.size;
  const pct = Math.round((doneCount / Math.max(1, course.lessonCount)) * 100);
  const allDone = doneCount >= course.lessonCount;
  // Passing is mastery: test score at/above the pass mark AND all checkpoints
  // passed. A passed test with lessons left is a real result, not a pass —
  // the status names which half is missing. Derive it here from the two
  // halves rather than trusting the stored flag: rows passed before the
  // mastery rule (Learn step 2) were recorded on the test alone, so the
  // stored flag can still say "passed" at 33% with lessons unfinished.
  // The one exception is the track-certificate override in
  // fetchCourseProgress (re-run failure 9): a held track certificate
  // proves the gate was met at issue time, so progress.passed already
  // carries it — honour it here, or the course page would contradict the
  // track page about the same course.
  const testPassed = progress.bestScorePct != null && progress.bestScorePct >= course.passPct;
  const passed = (testPassed && checkpointsComplete) || progress.passed;
  // In class mode the score that counts is the class one — a personal pass
  // never shows as passed here.
  const shownTestPassed = classTest
    ? classTest.bestScorePct != null && classTest.bestScorePct >= course.passPct
    : testPassed;
  const shownPassed = classTest ? shownTestPassed && checkpointsComplete : passed;

  // Next lesson to resume = first not-yet-completed, else the first.
  const nextLesson = course.lessons.find((l) => !doneSet.has(l.id)) ?? course.lessons[0];
  const nextLessonNumber = course.lessons.findIndex((l) => l.id === nextLesson.id) + 1;
  // Has the learner attempted the test at least once (personal: a best
  // score exists; class: a trial was used)? A failed attempt is when the
  // next-step line below shows — it names the concrete retry, not just
  // "try again".
  const attempted = classTest ? classTest.attempts > 0 : progress.bestScorePct != null;
  // Checkpoint questions defined anywhere in this course (0 for beam and
  // truss — only mohr-coulomb and indeterminate-structures define any).
  // The pass rule is test + every check; with none defined the test alone
  // decides, and the copy below says so instead of implying checks exist.
  const checkpointTotal = course.lessons.reduce((n, l) => n + (l.checkpointCount ?? 0), 0);

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
      {/* Main column: lessons */}
      <div className="min-w-0 space-y-4 lg:col-span-2">
        <div className="card p-5">
          <h2 className="text-sm font-semibold text-muted">What you'll be able to do</h2>
          <ul className="mt-3 space-y-2">
            {course.outcomes.map((o) => (
              <li key={o} className="flex items-start gap-2.5 text-sm">
                <span className="mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full bg-accent-soft text-accent">
                  <Icon name="check" size={11} />
                </span>
                <span>{o}</span>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h2 className="mb-2 text-sm font-semibold text-muted">Lessons</h2>
          <ol className="space-y-2">
            {course.lessons.map((l, i) => {
              const isDone = doneSet.has(l.id);
              return (
                <li key={l.id}>
                  <Link
                    href={`/learn/${course.id}/lessons/${l.id}` as Route}
                    className="card card-hover flex items-center gap-3 p-4"
                  >
                    <span
                      className={`grid h-9 w-9 shrink-0 place-items-center rounded-full text-sm font-semibold ${
                        isDone ? "bg-accent-soft text-accent" : "bg-surface-2 text-muted"
                      }`}
                    >
                      {isDone ? <Icon name="check" size={16} /> : i + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{l.title}</p>
                      <p className="truncate text-xs text-muted">{l.summary}</p>
                    </div>
                    {l.checkpointCount > 0 ? (
                      <span className="shrink-0 rounded-full bg-accent-soft px-2 py-0.5 text-xs font-medium text-accent">
                        {l.checkpointCount} {l.checkpointCount === 1 ? "check" : "checks"}
                      </span>
                    ) : null}
                    <span className="mono hidden shrink-0 items-center gap-1 text-xs text-faint sm:inline-flex">
                      <Icon name="clock" size={13} /> {l.minutes} min
                    </span>
                    <Icon name="chevron-right" size={17} className="shrink-0 text-faint" />
                  </Link>
                </li>
              );
            })}
          </ol>
        </div>

        {/* Test gateway */}
        <div className="card overflow-hidden">
          <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-surface-2 text-primary">
                <Icon name="target" size={21} />
              </span>
              <div>
                <h3 className="font-semibold">
                  {classTest ? `Class test — ${classTest.className}` : "End-of-course test"}
                </h3>
                <p className="mt-0.5 text-sm text-muted">
                  {course.quizCount} questions · {course.totalPoints} points · pass mark {course.passPct}%.
                  {classTest
                    ? ` ${classTest.trialsLeft} of ${classTest.maxTrials} trials left.`
                    : ""}
                  {classTest && classTestDue && !classTestClosed
                    ? ` Due ${classTestDue}.`
                    : ""}
                </p>
                {classTest ? (
                  <p className="mt-1 text-xs text-muted">
                    This test counts for the class only — your own Learn points and certificates are untouched.
                    {classTestClosed
                      ? ` This class test closed on ${classTestDue} — no more trials can be taken.`
                      : ""}
                  </p>
                ) : shownTestPassed && !checkpointsComplete ? (
                  <p className="mt-1 text-xs text-warning">
                    Test passed ✓ — finish the remaining lessons (with their checks) to complete the course.
                  </p>
                ) : !allDone ? (
                  <p className="mt-1 text-xs text-warning">
                    Tip: work through the lessons first — the test covers every one.
                  </p>
                ) : null}
                {checkpointTotal > 0 ? (
                  <p className="mt-1 text-xs text-muted">
                    {checkpointTotal} checkpoint {checkpointTotal === 1 ? "question" : "questions"} across
                    the lessons (marked on each lesson) — pass them all, plus the test, to complete
                    the course.
                  </p>
                ) : (
                  <p className="mt-1 text-xs text-muted">
                    This course has no checkpoint questions — the test alone decides the pass.
                  </p>
                )}
              </div>
            </div>
            {classTest ? (
              classTestClosed ? (
                <div className="shrink-0 text-right">
                  <p className="text-sm font-medium text-muted">Closed on {classTestDue}</p>
                  <Link
                    href={`/classes/${classTest.classId}` as Route}
                    className="text-sm font-medium text-primary hover:underline"
                  >
                    Back to the class
                  </Link>
                </div>
              ) : classTest.trialsLeft > 0 ? (
                <Link
                  href={`/learn/${course.id}/test?class=${classTest.classId}` as Route}
                  className="btn btn-primary h-11 shrink-0 px-5"
                >
                  {shownPassed ? "Retake class test" : "Take the class test"}
                  <Icon name="arrow-right" size={17} />
                </Link>
              ) : (
                <div className="shrink-0 text-right">
                  <p className="text-sm font-medium text-muted">No trials left</p>
                  <Link
                    href={`/classes/${classTest.classId}` as Route}
                    className="text-sm font-medium text-primary hover:underline"
                  >
                    Back to the class
                  </Link>
                </div>
              )
            ) : (
              <Link href={`/learn/${course.id}/test` as Route} className="btn btn-primary h-11 shrink-0 px-5">
                {passed ? "Retake test" : "Take the test"}
                <Icon name="arrow-right" size={17} />
              </Link>
            )}
          </div>
          {/* Next best step after a failed test (shutdown re-run improvement,
              Sarah): names the lesson to retry and the retake, with the
              trials left in class mode — personal tests have no trial cap,
              so the copy says so instead of inventing one. */}
          {!shownPassed && attempted ? (
            <div className="border-t border-border bg-surface-2/50 px-5 py-3">
              <p className="text-sm">
                <span className="font-semibold">Your next best step: </span>
                {!allDone ? (
                  <>
                    retry lesson {nextLessonNumber} —{" "}
                    <Link
                      href={`/learn/${course.id}/lessons/${nextLesson.id}` as Route}
                      className="font-medium text-primary hover:underline"
                    >
                      {nextLesson.title}
                    </Link>
                    {classTestClosed
                      ? " — the class test has closed, so the lesson only counts for your own Learn progress now."
                      : ", then retake the test"}
                  </>
                ) : !checkpointsComplete ? (
                  classTestClosed ? (
                    <>finish the remaining checkpoint questions — the class test has closed, so they only count for your own Learn progress now.</>
                  ) : (
                    <>finish the remaining checkpoint questions, then retake the test</>
                  )
                ) : classTestClosed ? (
                  <>the lessons and checks are done — the class test has closed.</>
                ) : (
                  <>retake the test — the lessons and checks are done</>
                )}
                {classTest
                  ? classTestClosed
                    ? ` — the class test closed on ${classTestDue}.`
                    : ` — ${classTest.trialsLeft} of ${classTest.maxTrials} ${classTest.trialsLeft === 1 ? "trial" : "trials"} left.`
                  : " — you can retake as often as you need."}
              </p>
            </div>
          ) : null}
        </div>
      </div>

      {/* Side column: status */}
      <div className="min-w-0 space-y-4">
        <div className="card flex items-center gap-4 p-5">
          <ProgressRing pct={pct} size={64} stroke={6} tone={shownPassed ? "accent" : "primary"} />
          <div className="min-w-0">
            <p className="text-sm font-semibold">
              {shownPassed
                ? classTest
                  ? "Class test passed"
                  : "Course passed"
                : shownTestPassed && !checkpointsComplete
                  ? "Test passed — finish the lessons"
                  : allDone
                    ? "Ready for the test"
                    : doneCount === 0
                      ? "Not started"
                      : "In progress"}
            </p>
            <p className="text-xs text-muted">
              {`${doneCount} of ${course.lessonCount} lessons done`}
            </p>
            <Chip variant={LEVEL_VARIANT[course.level]}>{course.level}</Chip>
          </div>
        </div>

        <div className="card p-5">
          <h3 className="text-sm font-semibold">{classTest ? "Your class result" : "Your best result"}</h3>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <div className="rounded-lg bg-surface-2/60 p-3">
              <p className="mono text-2xl font-semibold tracking-tight">
                {classTest
                  ? classTest.bestScorePct != null
                    ? `${classTest.bestScorePct}%`
                    : "—"
                  : progress.bestScorePct != null
                    ? `${progress.bestScorePct}%`
                    : "—"}
              </p>
              <p className="text-xs text-muted">Best score</p>
            </div>
            <div className="rounded-lg bg-surface-2/60 p-3">
              <p className="mono text-2xl font-semibold tracking-tight text-accent">
                {classTest ? `${classTest.attempts}/${classTest.maxTrials}` : progress.bestPoints}
              </p>
              <p className="text-xs text-muted">{classTest ? "Trials used" : "Points earned"}</p>
            </div>
          </div>
          {classTest ? (
            <p className="mt-3 text-xs text-faint">
              {classTest.attempts} of {classTest.maxTrials} {classTest.attempts === 1 ? "trial" : "trials"} used ·{" "}
              {shownPassed ? "passed ✓" : shownTestPassed ? "test passed · lessons left" : "not passed yet"}
            </p>
          ) : progress.attempts > 0 ? (
            <p className="mt-3 text-xs text-faint">
              {progress.attempts} {progress.attempts === 1 ? "attempt" : "attempts"} ·{" "}
              {passed ? "passed ✓" : testPassed ? "test passed · lessons left" : "not passed yet"}
            </p>
          ) : (
            <p className="mt-3 text-xs text-faint">No attempts yet.</p>
          )}
        </div>

        <div className="card p-4">
          <Link href={`/learn/${course.id}/lessons/${nextLesson.id}` as Route} className="btn btn-soft h-10 w-full justify-start">
            <Icon name="play" size={16} /> {doneCount > 0 && !allDone ? "Resume lessons" : "Start lesson 1"}
          </Link>
        </div>

        {classTest ? null : <CertificateCard cert={certificate} courseId={course.id} passed={passed} />}
      </div>
    </div>
  );
}
