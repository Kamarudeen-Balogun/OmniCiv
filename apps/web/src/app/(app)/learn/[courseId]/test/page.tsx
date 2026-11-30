import { notFound } from "next/navigation";
import Link from "next/link";
import type { Route } from "next";
import { Icon } from "@/components/ui/Icon";
import { QuizRunner } from "@/components/learn/QuizRunner";
import { fetchCourse } from "@/lib/db/courses";
import { fetchCourseProgress } from "@/lib/db/learn-progress";

export const dynamic = "force-dynamic";

export default async function CourseTestPage({ params }: { params: { courseId: string } }) {
  const [course, progress] = await Promise.all([
    fetchCourse(params.courseId),
    fetchCourseProgress(params.courseId),
  ]);
  if (!course || course.status !== "available" || course.quiz.length === 0 || course.lessons.length === 0)
    notFound();

  // The test covers the whole course, so it only opens once the learner has
  // started it — a student with no lesson done cannot open it at all. The
  // check is server-side: the link is never the enforcement.
  if (progress.completedLessons.length === 0) {
    return (
      <div className="mx-auto max-w-3xl">
        <Link
          href={`/learn/${course.id}` as Route}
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
            This test covers the whole course, so it opens once you have started it. Work through the
            lessons below — each one ends with checks on its worked calculation, and marking a lesson
            complete needs those checks passed.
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
        href={`/learn/${course.id}` as Route}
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
          {course.passPct}% or more <em>and</em> pass every lesson&apos;s checks to complete the course
          and bank your points — a passed test on its own is not a pass.
        </p>
      </header>

      <QuizRunner
        courseId={course.id}
        courseTitle={course.title}
        firstLessonId={course.lessons[0].id}
        passPct={course.passPct}
        questions={course.quiz}
        progress={progress}
      />
    </div>
  );
}
