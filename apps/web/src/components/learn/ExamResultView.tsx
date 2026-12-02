"use client";

import { useState } from "react";
import Link from "next/link";
import type { Route } from "next";
import { Icon } from "@/components/ui/Icon";
import { useToast } from "@/components/ui/Toast";
import { claimTrackCertificateAction } from "@/app/(app)/learn/exam-actions";
import { TRACK_EXAM_PASS_PCT } from "@/lib/learn/track-exam";

/**
 * ExamResultView — one finished attempt's result, rendered the same way
 * everywhere it appears.
 *
 * The runner shows it instantly from the submit response; the exam start
 * page renders it server-side from the STORED attempt (see
 * resolveExamPageView in lib/learn/track-exam.ts). The second rendering
 * is the durable one: the submit action's revalidatePath refreshes the
 * current route after grading, and the runner — which held the result
 * only in local state — unmounts on that refresh (live 2026-12-02:
 * attempt 3's result never rendered, the page went straight to "All 3
 * attempts used"). A result read from the stored attempt survives any
 * refresh or reload.
 *
 * The certificate claim lives here, not in the caller: when the exam was
 * passed but no certificate was issued at submit time (the store wasn't
 * ready, or the save failed), the student claims from the result itself.
 * `certificateCode` is the code already issued, if any; the component
 * keeps its own claim state, and callers pass a fresh `key` per attempt
 * so a new result resets it.
 */
export function ExamResultView({
  trackSlug,
  courseTitles,
  attemptNo,
  scorePct,
  passed,
  expired,
  perCourse,
  reviseCourseSlugs,
  certificateCode,
  attemptsLeft,
}: {
  trackSlug: string;
  courseTitles: Record<string, string>;
  attemptNo: number;
  scorePct: number;
  passed: boolean;
  expired: boolean;
  perCourse: { courseSlug: string; earned: number; total: number; pct: number }[];
  reviseCourseSlugs: string[];
  certificateCode: string | null;
  attemptsLeft: number;
}) {
  const toast = useToast();
  const [code, setCode] = useState<string | null>(certificateCode);
  const [claiming, setClaiming] = useState(false);
  const reviseTitles = reviseCourseSlugs.map((s) => courseTitles[s] ?? s);

  return (
    <div className="space-y-4">
      <section className="card p-5 text-center">
        <span
          className={`mx-auto grid h-14 w-14 place-items-center rounded-full ${
            passed ? "bg-accent/15 text-accent" : "bg-surface-2 text-muted"
          }`}
        >
          <Icon name={passed ? "award" : "alert-triangle"} size={26} />
        </span>
        <h2 className="mt-3 text-xl font-bold">
          {passed ? "You passed the exam" : "Not passed this time"}
        </h2>
        <p className="mono mt-2 text-4xl font-bold tracking-tight">
          {scorePct}
          <span className="text-xl text-muted"> / 100</span>
        </p>
        <p className="mt-1 text-sm text-muted">
          Pass mark {TRACK_EXAM_PASS_PCT}% · Attempt {attemptNo} of 3
          {expired ? " · time expired before you submitted" : ""}
        </p>
        {!passed && reviseTitles.length > 0 ? (
          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed">
            Revise: <strong>{reviseTitles.join(", ")}</strong> — the questions you missed came
            from {reviseTitles.length === 1 ? "this course" : "these courses"}.
          </p>
        ) : null}
        {passed && code ? (
          <Link href={`/c/${code}` as Route} className="btn btn-primary mt-4 h-11 w-full sm:w-auto">
            <Icon name="award" size={17} /> View your certificate
          </Link>
        ) : passed ? (
          <button
            type="button"
            className="btn btn-primary mt-4 h-11 w-full sm:w-auto"
            disabled={claiming}
            onClick={async () => {
              setClaiming(true);
              const res = await claimTrackCertificateAction(trackSlug);
              setClaiming(false);
              if (!res.ok) {
                toast.error("Could not claim the certificate", res.error);
                return;
              }
              setCode(res.code);
            }}
          >
            <Icon name="award" size={17} />
            {claiming ? "Claiming…" : "Claim your certificate"}
          </button>
        ) : null}
        {!passed && attemptsLeft > 0 ? (
          <Link href={`/certificates/${trackSlug}` as Route} className="btn btn-soft mt-4 h-11 w-full sm:w-auto">
            Back to the track — {attemptsLeft} {attemptsLeft === 1 ? "attempt" : "attempts"} left
          </Link>
        ) : null}
      </section>

      <section className="card p-4 sm:p-5">
        <h3 className="text-sm font-semibold">Score by course</h3>
        <ul className="mt-3 space-y-2">
          {perCourse.map((p) => (
            <li key={p.courseSlug} className="flex items-center justify-between gap-3 text-sm">
              <span className="min-w-0 truncate">{courseTitles[p.courseSlug] ?? p.courseSlug}</span>
              <span className="mono shrink-0">
                {p.earned}/{p.total} · {p.pct}%
              </span>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-xs text-faint">
          Written answers were marked against each question&apos;s marking guide — judged, not
          engine-verified. Calculation answers were checked by the engine against the worked
          values.
        </p>
      </section>
    </div>
  );
}
