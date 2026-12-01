"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { Route } from "next";
import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { useToast } from "@/components/ui/Toast";
import { completeLessonAction } from "@/app/(app)/learn/actions";
import { formatMultiplier } from "@/lib/learn/rewards";
import {
  CHECKPOINT_PASSED_EVENT,
  type CheckpointPassedDetail,
} from "@/lib/learn/checkpoints";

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
  checkpointsTotal = 0,
  passedKeys = [],
}: {
  courseId: string;
  lessonId: string;
  prevHref: Route | null;
  nextHref: Route | null; // next lesson, or null on the last lesson
  isLast: boolean;
  done: boolean;
  /** Interactive checkpoints in this lesson (0 = the old click-to-complete). */
  checkpointsTotal?: number;
  /** Keys of the checkpoints already passed at render time (server state). */
  passedKeys?: string[];
}) {
  const router = useRouter();
  const toast = useToast();
  const [saving, setSaving] = useState(false);

  // Checkpoints this session has just passed. The server count only moves
  // once the save round-trip + router refresh lands, so the footer would sit
  // a pass behind; each passing CheckpointBlock fires
  // CHECKPOINT_PASSED_EVENT, and the count below is the union of the saved
  // keys and these — it moves together with the pass, and the refresh
  // re-reading the saved state never double-counts a key.
  const [optimisticKeys, setOptimisticKeys] = useState<string[]>([]);
  useEffect(() => {
    setOptimisticKeys([]);
  }, [lessonId]);
  useEffect(() => {
    const onPass = (e: Event) => {
      const detail = (e as CustomEvent<CheckpointPassedDetail>).detail;
      if (!detail || detail.lessonId !== lessonId) return;
      setOptimisticKeys((prev) =>
        prev.includes(detail.key) ? prev : [...prev, detail.key],
      );
    };
    window.addEventListener(CHECKPOINT_PASSED_EVENT, onPass);
    return () => window.removeEventListener(CHECKPOINT_PASSED_EVENT, onPass);
  }, [lessonId]);

  const checkpointsPassed = new Set([...passedKeys, ...optimisticKeys]).size;

  const testHref = `/learn/${courseId}/test` as Route;

  // A lesson with checkpoints can only be marked complete once they all
  // pass — the server re-checks this, so the disable here is only UX.
  // Lessons already completed (e.g. before checkpoints existed) stay open.
  const blocked = !done && checkpointsTotal > 0 && checkpointsPassed < checkpointsTotal;

  const advance = async () => {
    if (saving || blocked) return;
    // Already complete: just move on. Re-saving would re-run the checkpoint
    // gate on a lesson finished before checkpoints existed, which refused
    // the save and stranded the learner on this lesson ("Saving…" then
    // nothing). There is nothing left to persist here.
    if (done) {
      router.push(isLast ? testHref : (nextHref as Route));
      return;
    }
    setSaving(true);
    try {
      const res = await completeLessonAction(courseId, lessonId);
      if (!res.ok) {
        toast.error("Could not complete", res.error);
        return;
      }
      // Only celebrate a *new* completion — re-reading a done lesson is silent.
      if (!done) {
        const pointsNote =
          res.pointsAwarded != null
            ? ` +${res.pointsAwarded} points${
                res.multiplier != null && res.multiplier > 1
                  ? ` (${formatMultiplier(res.multiplier)} streak)`
                  : ""
              }.`
            : "";
        toast.success(
          res.restored ? "Streak restored" : "Lesson complete",
          isLast
            ? `Last lesson — time for the test.${pointsNote}`
            : `Nice — on to the next lesson.${pointsNote}`,
        );
      }
      // The next page re-reads the saved state fresh.
      router.push(isLast ? testHref : (nextHref as Route));
    } finally {
      setSaving(false);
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

      <div className="flex flex-col items-start gap-2 sm:items-end">
        <div className="flex items-center gap-2">
          {done ? (
            <span className="chip chip-verified">
              <Icon name="check" size={13} /> Completed
            </span>
          ) : null}
          <button
            type="button"
            onClick={advance}
            disabled={saving || blocked}
            className="btn btn-primary h-10 px-5 disabled:opacity-60"
          >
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
        {blocked ? (
          <p className="text-xs text-muted">
            Complete the {checkpointsTotal} {checkpointsTotal === 1 ? "check" : "checks"} in this
            lesson to continue ({checkpointsPassed} of {checkpointsTotal} done).
          </p>
        ) : null}
      </div>
    </div>
  );
}
