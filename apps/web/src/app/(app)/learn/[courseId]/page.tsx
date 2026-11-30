import { notFound } from "next/navigation";
import Link from "next/link";
import { PageHeader } from "@/components/layout/PageHeader";
import { Icon } from "@/components/ui/Icon";
import { CourseOverview } from "@/components/learn/CourseOverview";
import { fetchCourse } from "@/lib/db/courses";
import { fetchCourseProgress, fetchCourseCheckpointsComplete } from "@/lib/db/learn-progress";
import { fetchCertificateForCourse } from "@/lib/db/certificates";
import { courseMeta } from "@/lib/data/learn";

export const dynamic = "force-dynamic";

export default async function CoursePage({ params }: { params: { courseId: string } }) {
  const [course, progress, checkpointsComplete, certificate] = await Promise.all([
    fetchCourse(params.courseId),
    fetchCourseProgress(params.courseId),
    fetchCourseCheckpointsComplete(params.courseId),
    fetchCertificateForCourse(params.courseId),
  ]);
  if (!course || course.status !== "available") notFound();

  return (
    <>
      <Link href="/learn" className="mb-3 inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-text">
        <Icon name="arrow-right" size={14} className="rotate-180" /> All courses
      </Link>
      <PageHeader eyebrow={`${course.domain} · ${course.level}`} title={course.title} subtitle={course.summary} />
      <CourseOverview course={courseMeta(course)} progress={progress} checkpointsComplete={checkpointsComplete} certificate={certificate} />
    </>
  );
}
