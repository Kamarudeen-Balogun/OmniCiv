"use client";

import { useRouter } from "next/navigation";
import type { Route } from "next";
import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { useCourseProgress, useLearnProgress, useHydrated } from "@/lib/stores/learn-progress";

/**
 * LessonFooterNav — the lesson's forward path. Marks the current lesson
 * complete (persisted) and moves the learner on: to the next lesson, or to the
 * end-of-course test after the last one. Also offers plain prev/next paging.
 */
export function LessonFooterNav({
  courseId,
  lessonId,
  prevHref,
  nextHref,
  isLast,
}: {
  courseId: string;
  lessonId: string;
  prevHref: Route | null;
  nextHref: Route | null; // next lesson, or null on the last lesson
  isLast: boolean;
}) {
  const router = useRouter();
  const hydrated = useHydrated();
  const completeLesson = useLearnProgress((s) => s.completeLesson);
  const progress = useCourseProgress(courseId);
  const done = hydrated && progress.completedLessons.includes(lessonId);

  const testHref = `/learn/${courseId}/test` as Route;

  const advance = () => {
    completeLesson(courseId, lessonId);
    router.push(isLast ? testHref : (nextHref as Route));
  };

  return (
    <div className="mt-8 flex flex-col gap-3 border-t border-border pt-5 sm:flex-row sm:items-center sm:justify-between">
      <div>
        {prevHref ? (
          <Link href={prevHref} className="btn btn-ghost h-10">
            <Icon name="arrow-right" size={16} className="rotate-180" /> Previous
          </Link>
        ) : (
          <Link href={`/learn/${courseId}` as Route} className="btn btn-ghost h-10">
            <Icon name="arrow-right" size={16} className="rotate-180" /> Course overview
          </Link>
        )}
      </div>

      <div className="flex items-center gap-2">
        {done ? (
          <span className="chip chip-verified">
            <Icon name="check" size={13} /> Completed
          </span>
        ) : null}
        <button type="button" onClick={advance} className="btn btn-primary h-10 px-5">
          {isLast ? (
            <>
              {done ? "Go to the test" : "Finish & take the test"}
              <Icon name="target" size={16} />
            </>
          ) : (
            <>
              {done ? "Next lesson" : "Mark complete & continue"}
              <Icon name="arrow-right" size={16} />
            </>
          )}
        </button>
      </div>
    </div>
  );
}
