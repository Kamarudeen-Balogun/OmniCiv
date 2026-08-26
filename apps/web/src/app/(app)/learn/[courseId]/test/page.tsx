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
          {course.passPct}% or more to pass and bank your points — otherwise you&apos;ll retake the course.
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
