"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Route } from "next";
import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { useToast } from "@/components/ui/Toast";
import { completeLessonAction } from "@/app/(app)/learn/actions";

/**
 * LessonFooterNav — the lesson's forward path. Marks the current lesson
 * complete (persisted to the database) and moves the learner on: to the next
 * lesson, or to the end-of-course test after the last one. Also offers plain
 * prev/next paging. `done` reflects the saved completion state at render time.
 */
export function LessonFooterNav({
  courseId,
  lessonId,
  prevHref,
  nextHref,
  isLast,
  done,
}: {
  courseId: string;
  lessonId: string;
  prevHref: Route | null;
  nextHref: Route | null; // next lesson, or null on the last lesson
  isLast: boolean;
  done: boolean;
}) {
  const router = useRouter();
  const toast = useToast();
  const [saving, setSaving] = useState(false);

  const testHref = `/learn/${courseId}/test` as Route;

  const advance = async () => {
    if (saving) return;
    setSaving(true);
    try {
      await completeLessonAction(courseId, lessonId);
      // Only celebrate a *new* completion — re-reading a done lesson is silent.
      if (!done) {
        toast.success(
          "Lesson complete",
          isLast ? "Last lesson — time for the test." : "Nice — on to the next lesson.",
        );
      }
    } finally {
      // Move on regardless — the next page re-reads the saved state fresh.
      router.push(isLast ? testHref : (nextHref as Route));
    }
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
        <button type="button" onClick={advance} disabled={saving} className="btn btn-primary h-10 px-5 disabled:opacity-60">
          {saving ? (
            <>
              <Icon name="activity" size={16} className="animate-spin" /> Saving…
            </>
          ) : isLast ? (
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
