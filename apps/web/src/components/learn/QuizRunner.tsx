"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import type { Route } from "next";
import type { QuizQuestion, CourseProgress } from "@/lib/data/learn";
import { buildQuizAttempt } from "@/lib/learn/quiz";
import { Icon } from "@/components/ui/Icon";
import { BrandLoader } from "@/components/ui/BrandLoader";
import { useToast } from "@/components/ui/Toast";
import { Math as Tex } from "@/components/compute/Math";
import { recordAttemptAction, retakeCourseAction } from "@/app/(app)/learn/actions";

/**
 * QuizRunner — the end-of-course test. The learner answers every question,
 * submits, and gets a transparent, hand-checkable grade: each question is worth
 * fixed points, the score is the plain sum, and passing needs a minimum
 * percentage. Scoring is deterministic arithmetic from the fixed answer key
 * (never an LLM), and the breakdown is shown in full — the same "show your
 * work" standard the whole product holds to.
 *
 * Pass → points banked, course marked passed. Fail → the learner is sent back
 * to retake the course before trying again.
 *
 * Each sitting is a randomised *attempt* drawn from the course's question bank
 * (see lib/learn/quiz.ts): a fresh selection that still covers the fundamentals,
 * in a fresh order, with every question's options re-shuffled — so answers are
 * never pinned to one position and no two attempts are identical.
 */
type Graded = {
  correct: number;
  questions: number;
  earned: number;
  total: number;
  pct: number;
  passed: boolean;
};

export function QuizRunner({
  courseId,
  courseTitle,
  firstLessonId,
  passPct,
  questions,
  progress,
}: {
  courseId: string;
  courseTitle: string;
  firstLessonId: string;
  passPct: number;
  questions: QuizQuestion[];
  progress: CourseProgress;
}) {
  const router = useRouter();
  const toast = useToast();

  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [result, setResult] = useState<Graded | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [attempt, setAttempt] = useState<QuizQuestion[] | null>(null);
  const [nonce, setNonce] = useState(0);
  const topRef = useRef<HTMLDivElement>(null);

  // Freeze the question bank for this sitting. The parent re-renders with a
  // fresh `questions` array whenever the test page revalidates — and the
  // submit action (`recordAttemptAction`) revalidates it — so keying the
  // attempt build on the prop identity wiped the sitting: the effect rebuilt
  // a freshly shuffled attempt and cleared the answers and the just-graded
  // result, which is why submitting showed a blank new test instead of the
  // score. A sitting's questions are fixed once it starts; only "Try again"
  // (nonce) rebuilds it.
  const [bank] = useState(questions);

  // Build the randomised attempt after mount (never during SSR — avoids a
  // hydration mismatch), and rebuild it whenever `nonce` bumps ("Try again").
  // Answers/result reset with every fresh attempt.
  useEffect(() => {
    setAttempt(buildQuizAttempt(bank, Math.random));
    setAnswers({});
    setResult(null);
  }, [bank, nonce]);

  const total = useMemo(() => (attempt ?? []).reduce((s, q) => s + q.points, 0), [attempt]);

  // Until the attempt is built, show the branded loader rather than a flash of
  // the unshuffled bank. (All hooks run above this guard.)
  if (!attempt) {
    return (
      <div className="card">
        <BrandLoader label="Building your test…" sublabel="Selecting questions and shuffling the options." />
      </div>
    );
  }

  const questionList = attempt;
  const answeredCount = Object.keys(answers).length;
  const allAnswered = answeredCount === questionList.length;

  const submit = async () => {
    if (submitting) return;
    let correct = 0;
    let earned = 0;
    for (const q of questionList) {
      if (answers[q.id] === q.answer) {
        correct += 1;
        earned += q.points;
      }
    }
    const pct = Math.round((earned / total) * 100);
    const passed = pct >= passPct;
    // The grade is deterministic arithmetic from the fixed answer key (never an
    // LLM); persist the attempt, then reveal the hand-checkable breakdown.
    // The grade is shown even if the save fails — but then the user is told
    // honestly that it wasn't recorded, never left believing it was.
    setSubmitting(true);
    try {
      const res = await recordAttemptAction(courseId, pct, earned, passed);
      if (!res.ok) toast.error("Result not saved", res.error);
    } finally {
      setSubmitting(false);
      setResult({ correct, questions: questionList.length, earned, total, pct, passed });
      topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const tryAgain = () => {
    // Rebuild a fresh randomised attempt (the effect clears answers + result).
    setResult(null);
    setNonce((n) => n + 1);
    topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const retakeAndReview = async () => {
    await retakeCourseAction(courseId);
    toast.info("Course reset", "Progress cleared — starting from the first lesson.");
    router.push(`/learn/${courseId}/lessons/${firstLessonId}` as Route);
  };

  return (
    <div ref={topRef} className="space-y-4">
      {/* Result banner */}
      {result ? (
        <ResultBanner
          result={result}
          passPct={passPct}
          courseId={courseId}
          courseTitle={courseTitle}
          onRetakeCourse={retakeAndReview}
          onTryAgain={tryAgain}
        />
      ) : (
        <div className="card flex flex-wrap items-center justify-between gap-3 p-4">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-lg bg-surface-2 text-primary">
              <Icon name="target" size={20} />
            </span>
            <div>
              <p className="text-sm font-semibold">Answer all {questionList.length} questions</p>
              <p className="text-xs text-muted">
                {total} points · pass mark {passPct}%
                {progress.attempts > 0
                  ? ` · best so far ${progress.bestScorePct ?? 0}%`
                  : ""}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="mono text-xs text-muted">
              {answeredCount}/{questionList.length} answered
            </span>
            <div className="h-1.5 w-28 overflow-hidden rounded-full bg-surface-2">
              <div
                className="h-full rounded-full bg-primary transition-all"
                style={{ width: `${(answeredCount / questionList.length) * 100}%` }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Questions */}
      {questionList.map((q, i) => {
        const selected = answers[q.id];
        const graded = result != null;
        return (
          <fieldset key={q.id} className="card p-5" disabled={graded}>
            <legend className="sr-only">Question {i + 1}</legend>
            <div className="flex items-start gap-3">
              <span className="mono grid h-7 w-7 shrink-0 place-items-center rounded-full bg-surface-2 text-xs font-semibold text-muted">
                {i + 1}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium leading-relaxed">{q.prompt}</p>
                {q.promptMath ? (
                  <div className="mt-2 overflow-x-auto rounded-md border border-border bg-surface-2/50 px-3 py-2">
                    <Tex display className="block">
                      {q.promptMath}
                    </Tex>
                  </div>
                ) : null}
                <span className="mono mt-1 inline-block text-[0.7rem] text-faint">{q.points} pts</span>
              </div>
            </div>

            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {q.choices.map((choice, ci) => {
                const isSelected = selected === ci;
                const isCorrect = ci === q.answer;
                // Post-grade coloring.
                let tone = "border-border bg-surface hover:border-border-strong hover:bg-surface-2";
                if (graded) {
                  if (isCorrect) tone = "border-accent/60 bg-accent-soft/60";
                  else if (isSelected) tone = "border-danger/60 bg-danger-soft/60";
                  else tone = "border-border bg-surface opacity-70";
                } else if (isSelected) {
                  tone = "border-primary bg-primary-soft";
                }
                return (
                  <button
                    key={ci}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => !graded && setAnswers((a) => ({ ...a, [q.id]: ci }))}
                    className={`flex items-center gap-3 rounded-lg border px-3 py-2.5 text-left transition-colors ${tone}`}
                  >
                    <span
                      className={`grid h-5 w-5 shrink-0 place-items-center rounded-full border text-[0.7rem] ${
                        graded && isCorrect
                          ? "border-accent bg-accent text-primary-fg"
                          : graded && isSelected
                            ? "border-danger bg-danger text-primary-fg"
                            : isSelected
                              ? "border-primary bg-primary text-primary-fg"
                              : "border-border-strong text-transparent"
                      }`}
                    >
                      {graded && isCorrect ? (
                        <Icon name="check" size={12} />
                      ) : graded && isSelected ? (
                        <Icon name="x" size={12} />
                      ) : (
                        String.fromCharCode(65 + ci)
                      )}
                    </span>
                    <span className="min-w-0 flex-1 text-sm">
                      {q.mathChoices ? <Tex>{choice}</Tex> : choice}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Explanation after grading */}
            {graded ? (
              <div
                className={`mt-3 flex gap-2.5 rounded-lg border px-3 py-2.5 text-sm ${
                  answers[q.id] === q.answer
                    ? "border-accent/40 bg-accent-soft/40"
                    : "border-warning/40 bg-warning-soft/50"
                }`}
              >
                <Icon
                  name={answers[q.id] === q.answer ? "check" : "book"}
                  size={16}
                  className={`mt-0.5 shrink-0 ${answers[q.id] === q.answer ? "text-accent" : "text-warning"}`}
                />
                <p className="leading-relaxed text-text/90">
                  <span className="font-semibold">
                    {answers[q.id] === q.answer ? "Correct. " : "Not quite. "}
                  </span>
                  {q.explanation}
                </p>
              </div>
            ) : null}
          </fieldset>
        );
      })}

      {/* Submit */}
      {!result ? (
        <div className="flex items-center justify-between gap-3">
          <Link href={`/learn/${courseId}` as Route} className="btn btn-ghost h-11">
            <Icon name="arrow-right" size={16} className="rotate-180" /> Back to course
          </Link>
          <button
            type="button"
            onClick={submit}
            disabled={!allAnswered || submitting}
            className="btn btn-primary h-11 px-6 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting ? (
              <>
                <Icon name="activity" size={17} className="animate-spin" /> Submitting…
              </>
            ) : (
              <>
                {allAnswered ? "Submit test" : `Answer all ${questionList.length} to submit`}
                <Icon name="check" size={17} />
              </>
            )}
          </button>
        </div>
      ) : null}
    </div>
  );
}

/* ── The pass/fail result summary with a full, hand-checkable breakdown. ───── */
function ResultBanner({
  result,
  passPct,
  courseId,
  courseTitle,
  onRetakeCourse,
  onTryAgain,
}: {
  result: Graded;
  passPct: number;
  courseId: string;
  courseTitle: string;
  onRetakeCourse: () => void;
  onTryAgain: () => void;
}) {
  const { passed, correct, earned, total, pct } = result;
  return (
    <div
      className={`card overflow-hidden border-2 fade-in ${
        passed ? "border-accent/50" : "border-danger/50"
      }`}
    >
      <div className={`flex items-center gap-4 px-5 py-4 ${passed ? "bg-accent-soft/60" : "bg-danger-soft/50"}`}>
        <span
          className={`grid h-14 w-14 shrink-0 place-items-center rounded-full ${
            passed ? "bg-accent text-primary-fg" : "bg-danger text-primary-fg"
          }`}
        >
          <Icon name={passed ? "award" : "refresh"} size={28} />
        </span>
        <div className="min-w-0">
          <h2 className="text-lg font-semibold">{passed ? "Course passed!" : "Not passed — yet"}</h2>
          <p className="text-sm text-muted">
            {passed
              ? `You scored ${pct}% and earned ${earned} points on “${courseTitle}”.`
              : `You scored ${pct}%. You need ${passPct}% to pass — retake the course, then try again.`}
          </p>
        </div>
        <span className="mono ml-auto hidden text-4xl font-bold tracking-tight sm:block" style={{ color: passed ? "var(--accent)" : "var(--danger)" }}>
          {pct}%
        </span>
      </div>

      {/* Transparent scoring breakdown */}
      <div className="grid grid-cols-2 gap-px bg-border sm:grid-cols-4">
        <Stat label="Correct answers" value={`${correct} of ${result.questions}`} />
        <Stat label="Points earned" value={`${earned} / ${total}`} tone="accent" />
        <Stat label="Score" value={`${earned} ÷ ${total} = ${pct}%`} />
        <Stat label="Pass mark" value={`${passPct}%`} tone={passed ? "accent" : "danger"} />
      </div>

      {/* Actions */}
      <div className="flex flex-wrap items-center gap-2 px-5 py-4">
        {passed ? (
          <>
            <Link href={`/learn/${courseId}` as Route} className="btn btn-primary h-10">
              <Icon name="check" size={16} /> Back to course
            </Link>
            <Link href="/learn" className="btn btn-ghost h-10">
              Explore more courses <Icon name="arrow-right" size={16} />
            </Link>
          </>
        ) : (
          <>
            <button type="button" onClick={onRetakeCourse} className="btn btn-primary h-10">
              <Icon name="refresh" size={16} /> Retake the course
            </button>
            <button type="button" onClick={onTryAgain} className="btn btn-ghost h-10">
              Try the test again
            </button>
          </>
        )}
      </div>
    </div>
  );
}

function Stat({ label, value, tone }: { label: string; value: string; tone?: "accent" | "danger" }) {
  const color = tone === "accent" ? "text-accent" : tone === "danger" ? "text-danger" : "text-text";
  return (
    <div className="bg-surface px-4 py-3">
      <p className={`mono text-sm font-semibold ${color}`}>{value}</p>
      <p className="mt-0.5 text-xs text-muted">{label}</p>
    </div>
  );
}
