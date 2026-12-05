import { notFound } from "next/navigation";
import Link from "next/link";
import type { Route } from "next";
import { Icon } from "@/components/ui/Icon";
import { LessonContent } from "@/components/learn/LessonContent";
import { LessonFooterNav } from "@/components/learn/LessonFooterNav";
import { LessonReferences } from "@/components/learn/LessonReferences";
import { fetchCourse } from "@/lib/db/courses";
import { fetchLessonReferences } from "@/lib/db/knowledge";
import { fetchCourseProgress, fetchLessonCheckpointState, touchCourseVisit } from "@/lib/db/learn-progress";

export const dynamic = "force-dynamic";

export default async function LessonPage({
  params,
}: {
  params: { courseId: string; lessonId: string };
}) {
  const [course, progress, checkpointState, referencesResult] = await Promise.all([
    fetchCourse(params.courseId),
    fetchCourseProgress(params.courseId),
    fetchLessonCheckpointState(params.courseId, params.lessonId),
    // Settled, not awaited strictly: the knowledge-base section is an
    // enhancement — if its table is not seeded yet (or the migration has
    // not landed), the lesson itself must still render, just without the
    // section, the same as an unmapped lesson.
    Promise.allSettled([fetchLessonReferences(params.courseId, params.lessonId)]),
    // Opening a lesson stamps the course visit for the hub's Continue
    // banner (best-effort, runs alongside the reads; last in the list so
    // the destructure above keeps the four reads in order).
    touchCourseVisit(params.courseId),
  ]);
  const references =
    referencesResult[0].status === "fulfilled" ? referencesResult[0].value : [];
  if (!course || course.status !== "available") notFound();

  const index = course.lessons.findIndex((l) => l.id === params.lessonId);
  if (index === -1) notFound();
  const lesson = course.lessons[index];

  const prev = index > 0 ? course.lessons[index - 1] : null;
  const next = index < course.lessons.length - 1 ? course.lessons[index + 1] : null;
  const isLast = index === course.lessons.length - 1;
  const done = progress.completedLessons.includes(lesson.id);

  // Interactive checkpoints in this lesson (0 on lessons without any).
  const checkpoints = lesson.blocks.filter((b) => b.kind === "checkpoint");
  const passedKeys = checkpoints
    .filter((b) => checkpointState[b.key]?.correct)
    .map((b) => b.key);

  const prevHref = prev ? (`/learn/${course.id}/lessons/${prev.id}` as Route) : null;
  const nextHref = next ? (`/learn/${course.id}/lessons/${next.id}` as Route) : null;

  return (
    <div className="mx-auto max-w-3xl">
      {/* Breadcrumb + progress rail */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <Link
          href={`/learn/${course.id}` as Route}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-text"
        >
          <Icon name="arrow-right" size={14} className="rotate-180" /> {course.title}
        </Link>
        <span className="mono text-xs text-faint">
          Lesson {index + 1} of {course.lessons.length}
        </span>
      </div>

      {/* Step dots */}
      <div className="mb-5 flex items-center gap-1.5">
        {course.lessons.map((l, i) => (
          <span
            key={l.id}
            className={`h-1.5 flex-1 rounded-full ${i <= index ? "bg-primary" : "bg-surface-2"}`}
            aria-hidden
          />
        ))}
      </div>

      <header className="mb-6 fade-in">
        <div className="flex items-center gap-2 text-xs font-medium text-faint">
          <Icon name="clock" size={14} /> {lesson.minutes} min read
        </div>
        <h1 className="mt-1.5 text-2xl font-semibold tracking-tight">{lesson.title}</h1>
        <p className="mt-1.5 text-sm text-muted">{lesson.summary}</p>

        {/* Objectives */}
        <div className="mt-4 rounded-lg border border-border bg-surface-2/40 p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-faint">In this lesson</p>
          <ul className="mt-2 space-y-1.5">
            {lesson.objectives.map((o) => (
              <li key={o} className="flex items-start gap-2 text-sm">
                <Icon name="check" size={15} className="mt-0.5 shrink-0 text-primary" />
                <span>{o}</span>
              </li>
            ))}
          </ul>
        </div>
      </header>

      {/* Body */}
      <article className="fade-in fade-in-2">
        <LessonContent
          blocks={lesson.blocks}
          checkpointState={checkpointState}
          courseId={course.id}
          lessonId={lesson.id}
        />
      </article>

      {/* The textbook behind this lesson — the same route serves Learn
          browsing and class-assigned lessons, so the section appears on
          both paths. Renders nothing for an unmapped lesson. */}
      <LessonReferences references={references} />

      <LessonFooterNav
        courseId={course.id}
        lessonId={lesson.id}
        prevHref={prevHref}
        nextHref={nextHref}
        isLast={isLast}
        done={done}
        checkpointsTotal={checkpoints.length}
        passedKeys={passedKeys}
      />
    </div>
  );
}
