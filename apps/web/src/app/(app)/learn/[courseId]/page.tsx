import { notFound } from "next/navigation";
import Link from "next/link";
import { PageHeader } from "@/components/layout/PageHeader";
import { Icon } from "@/components/ui/Icon";
import { CourseOverview } from "@/components/learn/CourseOverview";
import { fetchCourse } from "@/lib/db/courses";
import { fetchCourseProgress, fetchCourseCheckpointsComplete, touchCourseVisit } from "@/lib/db/learn-progress";
import { fetchCertificateForCourse } from "@/lib/db/certificates";
import { fetchClassTestState } from "@/lib/db/classes";
import { courseMeta } from "@/lib/data/learn";

export const dynamic = "force-dynamic";

export default async function CoursePage({
  params,
  searchParams,
}: {
  params: { courseId: string };
  searchParams?: { class?: string | string[] };
}) {
  const classId = typeof searchParams?.class === "string" ? searchParams.class : null;
  const [course, progress, checkpointsComplete, certificate] = await Promise.all([
    fetchCourse(params.courseId),
    fetchCourseProgress(params.courseId),
    fetchCourseCheckpointsComplete(params.courseId),
    fetchCertificateForCourse(params.courseId),
    // Opening the course stamps the visit for the hub's Continue banner
    // (best-effort, runs alongside the reads).
    touchCourseVisit(params.courseId),
  ]);
  if (!course || course.status !== "available") notFound();

  // Class mode (?class= from the class page): the test gateway shows this
  // class's own trial budget and score. An invalid class context here just
  // shows the personal course — the test page is the strict one.
  let classTest: {
    classId: string;
    className: string;
    attempts: number;
    bestScorePct: number | null;
    trialsLeft: number;
    maxTrials: number;
    dueAt: string | null;
  } | null = null;
  if (classId) {
    const res = await fetchClassTestState(classId, course.id);
    if (res.ok) {
      classTest = {
        classId: res.state.classId,
        className: res.state.className,
        attempts: res.state.attempts,
        bestScorePct: res.state.bestScorePct,
        trialsLeft: res.state.trialsLeft,
        maxTrials: res.state.maxTrials,
        dueAt: res.state.dueAt,
      };
    }
  }

  return (
    <>
      <Link href="/learn" className="mb-3 inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-text">
        <Icon name="arrow-right" size={14} className="rotate-180" /> All courses
      </Link>
      <PageHeader eyebrow={`${course.domain} · ${course.level}`} title={course.title} subtitle={course.summary} />
      <CourseOverview
        course={courseMeta(course)}
        progress={progress}
        checkpointsComplete={checkpointsComplete}
        certificate={certificate}
        classTest={classTest ?? undefined}
      />
    </>
  );
}
