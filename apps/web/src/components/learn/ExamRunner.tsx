"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import type { Route } from "next";
import { Icon } from "@/components/ui/Icon";
import { useToast } from "@/components/ui/Toast";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Math as Tex } from "@/components/compute/Math";
import {
  submitTrackExamAction,
  claimTrackCertificateAction,
  type StartExamResult,
  type SubmitExamResult,
} from "@/app/(app)/learn/exam-actions";
import {
  formatDuration,
  TRACK_EXAM_PASS_PCT,
  type ClientExamQuestion,
  type ExamSubmittedAnswer,
} from "@/lib/learn/track-exam";

/**
 * ExamRunner — the track exam itself.
 *
 * One question at a time with a jump-to grid, a countdown from the
 * server-fixed expires_at, and auto-submit at zero. Multiple-choice is
 * picked, written answers are typed, calculations are typed as a number
 * (with the unit shown). Nothing is scored on the client — submit sends
 * the answers and the server grades from the stored draw.
 *
 * The result screen shows the score out of 100, pass/fail, the per-course
 * breakdown, which courses to revise, and the certificate when passed.
 * Written answers were judged against the questions' marking guides, not
 * engine-verified — the result says so plainly.
 */
export function ExamRunner({
  trackSlug,
  trackTitle,
  courseTitles,
  start,
}: {
  trackSlug: string;
  trackTitle: string;
  courseTitles: Record<string, string>;
  start: Extract<StartExamResult, { ok: true }>;
}) {
  const toast = useToast();
  const [answers, setAnswers] = useState<Record<string, ExamSubmittedAnswer>>({});
  const [current, setCurrent] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(() =>
    Math.max(0, Math.floor((new Date(start.expiresAt).getTime() - Date.now()) / 1000)),
  );
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [result, setResult] = useState<Extract<SubmitExamResult, { ok: true }> | null>(null);
  const [certificateCode, setCertificateCode] = useState<string | null>(null);
  const [claiming, setClaiming] = useState(false);
  const submittedRef = useRef(false);

  const questions = start.questions;
  const answeredCount = useMemo(
    () =>
      questions.filter((q) => {
        const a = answers[q.id];
        if (!a) return false;
        if (a.kind === "mcq") return a.choiceText.length > 0;
        if (a.kind === "theory") return a.text.trim().length > 0;
        return a.value != null && Number.isFinite(a.value);
      }).length,
    [answers, questions],
  );

  // Countdown — the server-fixed expiry is the authority; at zero the
  // exam submits what has been answered.
  useEffect(() => {
    const id = window.setInterval(() => {
      setSecondsLeft((s) => Math.max(0, s - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const submit = async (auto: boolean) => {
    if (submittedRef.current || result) return;
    submittedRef.current = true;
    setSubmitting(true);
    setSubmitError(null);
    const payload: ExamSubmittedAnswer[] = questions.map((q) => {
      const a = answers[q.id];
      if (q.kind === "mcq") return { questionId: q.id, kind: "mcq", choiceText: a?.kind === "mcq" ? a.choiceText : "" };
      if (q.kind === "theory") return { questionId: q.id, kind: "theory", text: a?.kind === "theory" ? a.text : "" };
      return { questionId: q.id, kind: "calculation", value: a?.kind === "calculation" ? a.value : null };
    });
    const res = await submitTrackExamAction(start.attemptId, payload);
    setSubmitting(false);
    if (!res.ok) {
      // Retryable (e.g. the written-answer judge was unavailable): the
      // attempt stays open, nothing was recorded — try again.
      submittedRef.current = false;
      setSubmitError(res.error);
      toast.error("Could not submit yet", res.error);
      return;
    }
    setResult(res);
    if (res.certificateCode) setCertificateCode(res.certificateCode);
    if (auto) toast.success("Time expired — the exam was submitted with what you had answered.");
  };

  useEffect(() => {
    if (secondsLeft === 0 && !result) void submit(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [secondsLeft]);

  const mm = Math.floor(secondsLeft / 60);
  const ss = secondsLeft % 60;
  const lowTime = secondsLeft > 0 && secondsLeft <= 5 * 60;

  if (result) {
    const reviseTitles = result.reviseCourseSlugs.map((s) => courseTitles[s] ?? s);
    return (
      <div className="space-y-4">
        <section className="card p-5 text-center">
          <span
            className={`mx-auto grid h-14 w-14 place-items-center rounded-full ${
              result.passed ? "bg-accent/15 text-accent" : "bg-surface-2 text-muted"
            }`}
          >
            <Icon name={result.passed ? "award" : "alert-triangle"} size={26} />
          </span>
          <h2 className="mt-3 text-xl font-bold">
            {result.passed ? "You passed the exam" : "Not passed this time"}
          </h2>
          <p className="mono mt-2 text-4xl font-bold tracking-tight">
            {result.scorePct}
            <span className="text-xl text-muted"> / 100</span>
          </p>
          <p className="mt-1 text-sm text-muted">
            Pass mark {TRACK_EXAM_PASS_PCT}% · Attempt {start.attemptNo} of 3
            {result.expired ? " · time expired before you submitted" : ""}
          </p>
          {!result.passed && reviseTitles.length > 0 ? (
            <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed">
              Revise: <strong>{reviseTitles.join(", ")}</strong> — the questions you missed came
              from {reviseTitles.length === 1 ? "this course" : "these courses"}.
            </p>
          ) : null}
          {result.passed && certificateCode ? (
            <Link href={`/c/${certificateCode}` as Route} className="btn btn-primary mt-4 h-11 w-full sm:w-auto">
              <Icon name="award" size={17} /> View your certificate
            </Link>
          ) : result.passed ? (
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
                setCertificateCode(res.code);
              }}
            >
              <Icon name="award" size={17} />
              {claiming ? "Claiming…" : "Claim your certificate"}
            </button>
          ) : null}
          {!result.passed && start.attemptsLeft > 0 ? (
            <Link href={`/certificates/${trackSlug}` as Route} className="btn btn-soft mt-4 h-11 w-full sm:w-auto">
              Back to the track — {start.attemptsLeft} {start.attemptsLeft === 1 ? "attempt" : "attempts"} left
            </Link>
          ) : null}
        </section>

        <section className="card p-4 sm:p-5">
          <h3 className="text-sm font-semibold">Score by course</h3>
          <ul className="mt-3 space-y-2">
            {result.perCourse.map((p) => (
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

  const q = questions[current];
  const kindLabel = q.kind === "mcq" ? "Multiple-choice" : q.kind === "theory" ? "Written" : "Calculation";
  const answer = answers[q.id];

  return (
    <div className="space-y-4">
      {/* Sticky timer + progress */}
      <div className="card sticky top-0 z-10 flex items-center justify-between gap-3 p-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold">{trackTitle} — exam</p>
          <p className="text-xs text-muted">
            Attempt {start.attemptNo} of 3 · {answeredCount} of {questions.length} answered
          </p>
        </div>
        <span
          className={`mono shrink-0 rounded-lg px-3 py-2 text-lg font-bold ${
            lowTime ? "bg-red-500/10 text-red-600" : "bg-surface-2"
          }`}
          aria-live="polite"
        >
          {String(mm).padStart(2, "0")}:{String(ss).padStart(2, "0")}
        </span>
      </div>

      {/* Jump-to grid */}
      <div className="card flex flex-wrap gap-1.5 p-3">
        {questions.map((item, i) => {
          const a = answers[item.id];
          const done =
            !!a &&
            (a.kind === "mcq"
              ? a.choiceText.length > 0
              : a.kind === "theory"
                ? a.text.trim().length > 0
                : a.value != null && Number.isFinite(a.value));
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setCurrent(i)}
              aria-label={`Question ${i + 1}${done ? " (answered)" : ""}`}
              className={`grid h-10 w-10 place-items-center rounded-md text-sm font-medium ${
                i === current
                  ? "bg-primary text-primary-fg"
                  : done
                    ? "bg-accent/15 text-accent"
                    : "bg-surface-2 text-muted"
              }`}
            >
              {i + 1}
            </button>
          );
        })}
      </div>

      {/* Current question */}
      <section className="card p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <p className="text-xs font-medium uppercase tracking-wider text-faint">
            Question {current + 1} of {questions.length} · {kindLabel} ·{" "}
            {courseTitles[q.courseSlug] ?? q.courseSlug}
          </p>
        </div>
        <p className="mt-3 break-words text-base font-medium leading-relaxed">{q.prompt}</p>
        {q.kind === "mcq" && q.promptMath ? (
          <div className="mt-2 overflow-x-auto rounded-md border border-border bg-surface-2/50 px-3 py-2">
            <Tex display className="block">
              {q.promptMath}
            </Tex>
          </div>
        ) : null}

        {q.kind === "mcq" ? (
          <div className="mt-4 space-y-2">
            {q.choices.map((choice) => {
              const picked = answer?.kind === "mcq" && answer.choiceText === choice;
              return (
                <button
                  key={choice}
                  type="button"
                  onClick={() =>
                    setAnswers((prev) => ({
                      ...prev,
                      [q.id]: { questionId: q.id, kind: "mcq", choiceText: choice },
                    }))
                  }
                  className={`flex min-h-11 w-full items-start gap-3 rounded-lg border p-3 text-left text-sm ${
                    picked ? "border-accent bg-accent/10 font-medium" : "border-border hover:bg-surface-2"
                  }`}
                >
                  <span
                    className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full border ${
                      picked ? "border-accent bg-accent text-white" : "border-border-strong"
                    }`}
                  >
                    {picked ? <Icon name="check" size={12} /> : null}
                  </span>
                  <span className="break-words">{choice}</span>
                </button>
              );
            })}
          </div>
        ) : q.kind === "theory" ? (
          <textarea
            rows={5}
            value={answer?.kind === "theory" ? answer.text : ""}
            onChange={(e) =>
              setAnswers((prev) => ({
                ...prev,
                [q.id]: { questionId: q.id, kind: "theory", text: e.target.value },
              }))
            }
            placeholder="Write your answer — cover the points the question asks for."
            className="mt-4 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm leading-relaxed"
          />
        ) : (
          <div className="mt-4 flex items-center gap-2">
            <input
              type="number"
              inputMode="decimal"
              value={answer?.kind === "calculation" && answer.value != null ? String(answer.value) : ""}
              onChange={(e) =>
                setAnswers((prev) => ({
                  ...prev,
                  [q.id]: {
                    questionId: q.id,
                    kind: "calculation",
                    value: e.target.value === "" ? null : Number(e.target.value),
                  },
                }))
              }
              placeholder="Your answer"
              className="h-11 w-full max-w-xs rounded-lg border border-border bg-surface px-3 text-sm"
            />
            {q.unit ? <span className="mono text-sm text-muted">{q.unit}</span> : null}
          </div>
        )}
        {q.kind === "theory" ? (
          <p className="mt-2 text-xs text-faint">
            Written answers are marked against the question&apos;s marking guide — judged, not
            engine-verified.
          </p>
        ) : q.kind === "calculation" ? (
          <p className="mt-2 text-xs text-faint">
            Checked by the engine against the worked value, within tolerance.
          </p>
        ) : null}
      </section>

      {/* Prev / next / submit */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          className="btn btn-soft h-11"
          disabled={current === 0}
          onClick={() => setCurrent((c) => Math.max(0, c - 1))}
        >
          ← Previous
        </button>
        {current < questions.length - 1 ? (
          <button type="button" className="btn btn-soft h-11" onClick={() => setCurrent((c) => c + 1)}>
            Next →
          </button>
        ) : (
          <button
            type="button"
            className="btn btn-primary h-11"
            disabled={submitting}
            onClick={() => setConfirmOpen(true)}
          >
            Submit exam
          </button>
        )}
      </div>
      {current === questions.length - 1 && answeredCount < questions.length ? (
        <p className="text-center text-xs text-muted">
          {questions.length - answeredCount} unanswered — unanswered questions score 0.
        </p>
      ) : null}
      {submitError ? (
        <p className="rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-700">
          {submitError} You can try submitting again — your answers are still here and the attempt
          stays open.
        </p>
      ) : null}
      <p className="text-center text-xs text-faint">
        Time limit for this attempt: {formatDuration(start.durationMinutes)}. The exam submits
        automatically when the timer reaches zero.
      </p>

      <ConfirmDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={() => {
          setConfirmOpen(false);
          void submit(false);
        }}
        title="Submit the exam?"
        description={
          <>
            {answeredCount} of {questions.length} questions answered. Unanswered questions score 0,
            and you cannot change answers after submitting.
          </>
        }
        confirmLabel="Submit exam"
        busyLabel="Submitting…"
        tone="primary"
        pending={submitting}
        icon="check"
      />
    </div>
  );
}
