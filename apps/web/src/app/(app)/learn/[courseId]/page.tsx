import { notFound } from "next/navigation";
import Link from "next/link";
import { PageHeader } from "@/components/layout/PageHeader";
import { Icon } from "@/components/ui/Icon";
import { CourseOverview } from "@/components/learn/CourseOverview";
import { getCourse, courseMeta } from "@/lib/data/learn";

export default function CoursePage({ params }: { params: { courseId: string } }) {
  const course = getCourse(params.courseId);
  if (!course || course.status !== "available") notFound();

  return (
    <>
      <Link href="/learn" className="mb-3 inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-text">
        <Icon name="arrow-right" size={14} className="rotate-180" /> All courses
      </Link>
      <PageHeader eyebrow={`${course.domain} · ${course.level}`} title={course.title} subtitle={course.summary} />
      <CourseOverview course={courseMeta(course)} />
    </>
  );
}
