"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import type { Route } from "next";
import type { QuizQuestion, CourseProgress } from "@/lib/data/learn";
import { buildQuizAttempt, gradeAttempt, type SubmittedAnswer } from "@/lib/learn/quiz";
import { bestAttemptLine, earnedClausePoints, formatMultiplier, resultPointsCopy, zeroAddExplainerLine } from "@/lib/learn/rewards";
import { Icon } from "@/components/ui/Icon";
import { BrandLoader } from "@/components/ui/BrandLoader";
import { useToast } from "@/components/ui/Toast";
import { Math as Tex } from "@/components/compute/Math";
import { MohrCircle } from "@/components/compute/MohrCircle";
import { FrameDiagram } from "@/components/compute/FrameDiagram";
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
  /** Mastery: the test half AND the checkpoints half both hold. */
  passed: boolean;
  testPassed: boolean;
  checkpointsComplete: boolean;
  pendingLessons: { id: string; title: string }[];
  /** Per-question correctness, keyed by question id — from the server re-grade. */
  perQuestion: Record<string, boolean>;
  /** False when the save failed and this grade is the client-side fallback. */
  saved: boolean;
  /** Personal tests only: the points this attempt actually added to the
   *  lifetime total (0 on a retake that adds nothing — retakes never
   *  double-count). NOT the attempt's score: that is `earned`. */
  pointsAwarded?: number;
  /** The multiplier that priced pointsAwarded. */
  multiplier?: number;
  /** Personal tests only: the EARNED best (course_progress.bestPoints),
   *  not the ledger's banked best. The result page restates it next to
   *  the +0 line on a 0-add retake ("Best attempt: N points — already
   *  counted") so the claim matches the course page. Absent when the
   *  ledger couldn't be read. */
  bestAttemptPoints?: number;
  /** Personal tests only: the ledger's standing best for this course
   *  after this attempt — what the best attempt actually banked,
   *  streak multiplier included. The 0-add explainer line states it
   *  next to the best line. Absent when the ledger couldn't be read. */
  bankedBestPoints?: number;
  /** Personal tests only: the attempt count after this attempt, from
   *  the returned progress. The explainer line says "first pass" only
   *  when this is the first retake (2) — the best then provably came
   *  from the first attempt. Absent on the client-side fallback grade. */
  attemptsAfter?: number;
};

export function QuizRunner({
  courseId,
  courseTitle,
  firstLessonId,
  passPct,
  questions,
  progress,
  recentQuestionIds,
  classTest,
}: {
  courseId: string;
  courseTitle: string;
  firstLessonId: string;
  passPct: number;
  questions: QuizQuestion[];
  progress: CourseProgress;
  /**
   * Retake rotation (polish P1): question ids from the learner's most
   * recent saved attempt for this course, from the test page. The sampler
   * deprioritises them, so a fresh sitting doesn't repeat the last test
   * verbatim. Personal mode only — class tests pass none (their attempts
   * keep no per-question history); the in-sitting memory below still
   * applies to them.
   */
  recentQuestionIds?: string[];
  /**
   * Class mode: the attempt belongs to this class — its own trial budget
   * (set by the lecturer for the assignment, 3 unless set) and its own
   * score, separate from personal Learn. No points, no certificate, no
   * personal progress write.
   */
  classTest?: {
    classId: string;
    className: string;
    attempts: number;
    bestScorePct: number | null;
    trialsLeft: number;
    maxTrials: number;
  };
}) {
  const router = useRouter();
  const toast = useToast();

  // Class trial budget, live: the page loads it, each graded submission
  // returns the new count — the header and the "Try again" button follow it.
  const [trials, setTrials] = useState(
    classTest
      ? { attempts: classTest.attempts, trialsLeft: classTest.trialsLeft, bestScorePct: classTest.bestScorePct }
      : null,
  );
  const inClass = classTest != null && trials != null;

  // Answers hold one shape per question kind: a choice index (mcq), the
  // student's ordering as canonical step indices (order-steps), or a typed
  // number (read-graph). `graphText` keeps the raw input text so an
  // in-progress entry ("2", "24.") is never clobbered by parsing.
  const [answers, setAnswers] = useState<Record<string, number | number[]>>({});
  const [graphText, setGraphText] = useState<Record<string, string>>({});
  // Order-the-steps questions start showing their shuffled order — that order
  // only counts as an answer once the student has moved a step.
  const [interacted, setInteracted] = useState<Record<string, boolean>>({});
  const [result, setResult] = useState<Graded | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [retaking, setRetaking] = useState(false);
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
  // Answers/result reset with every fresh attempt. Order-the-steps questions
  // start at their shuffled display order — that order IS the current answer
  // until the student moves a step.
  //
  // Retake rotation (polish P1, fixed 2026-12-06): the sampler builds from
  // questions the learner has NOT seen — the most recent saved attempt (the
  // `recentQuestionIds` prop) AND the attempt just finished in this
  // sitting (remembered in this ref, so "Try again" right after a submit
  // also feels fresh). A seen question only ever enters as a last-resort
  // fill when the fresh pool cannot reach the asked count; it is never
  // replayed to meet the core floor (that fallback was the live failure:
  // a second retake replayed 5 just-seen core questions verbatim).
  const lastAttemptIdsRef = useRef<string[]>([]);
  useEffect(() => {
    const avoid = new Set([...(recentQuestionIds ?? []), ...lastAttemptIdsRef.current]);
    const built = buildQuizAttempt(bank, Math.random, avoid);
    lastAttemptIdsRef.current = built.map((q) => q.id);
    setAttempt(built);
    const initial: Record<string, number | number[]> = {};
    for (const q of built) {
      if (q.kind === "order-steps") {
        initial[q.id] = q.displayOrder ?? q.steps.map((_, i) => i);
      }
    }
    setAnswers(initial);
    setGraphText({});
    setInteracted({});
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
  const isAnswered = (q: QuizQuestion): boolean => {
    if (q.kind === "order-steps") return Boolean(interacted[q.id]);
    const a = answers[q.id];
    if (q.kind === "read-graph") return typeof a === "number" && Number.isFinite(a);
    return typeof a === "number";
  };
  const answeredCount = questionList.filter(isAnswered).length;
  const allAnswered = answeredCount === questionList.length;

  const submit = async () => {
    if (submitting) return;
    // Send only the answers — the server re-grades from the bank's fixed key
    // and returns the grade, so a client-reported score is never trusted.
    // MCQ answers also carry the picked choice's TEXT: this attempt's
    // options are shuffled, so the display index is meaningless against the
    // unshuffled bank — the server maps the text to the canonical index.
    // Order-steps and read-graph answers are already canonical values.
    const submitted: SubmittedAnswer[] = questionList.map((q) => {
      const answer = answers[q.id] as number | number[];
      if (q.kind !== "order-steps" && q.kind !== "read-graph" && typeof answer === "number" && q.choices[answer] !== undefined) {
        return { questionId: q.id, answer, text: q.choices[answer] };
      }
      return { questionId: q.id, answer };
    });
    setSubmitting(true);
    try {
      const res = await recordAttemptAction(courseId, submitted, classTest?.classId ?? null);
      if (!res.ok) {
        toast.error("Result not saved", res.error);
        // Fall back to the client-side grade from the same key, so the learner
        // still sees their result even when the save failed — but it is
        // marked unsaved, and the banner never claims a pass it can't prove.
        const graded = gradeAttempt(questionList, submitted);
        const earned = graded.reduce((s, g) => s + g.points, 0);
        const total = questionList.reduce((s, q) => s + q.points, 0);
        const pct = total > 0 ? Math.round((earned / total) * 100) : 0;
        setResult({
          correct: graded.filter((g) => g.correct).length,
          questions: questionList.length,
          earned,
          total,
          pct,
          passed: false,
          testPassed: pct >= passPct,
          checkpointsComplete: false,
          pendingLessons: [],
          perQuestion: Object.fromEntries(graded.map((g) => [g.questionId, g.correct])),
          saved: false,
        });
      } else {
        if (res.classTest) {
          // The trial budget moved — the header and "Try again" follow it.
          // The returned progress carries the class best score, not the
          // personal one.
          setTrials({
            attempts: res.classTest.attempts,
            trialsLeft: res.classTest.trialsLeft,
            bestScorePct: res.progress.bestScorePct,
          });
        } else if (!res.historySaved) {
          toast.info(
            "Attempt recorded",
            "Per-question history needs the latest database update — it will be kept from the next attempt.",
          );
        }
        setResult({
          correct: res.graded.filter((g) => g.correct).length,
          questions: questionList.length,
          earned: res.earned,
          total: res.total,
          pct: res.pct,
          passed: res.testPassed && res.checkpointsComplete,
          testPassed: res.testPassed,
          checkpointsComplete: res.checkpointsComplete,
          pendingLessons: res.pendingLessons,
          perQuestion: Object.fromEntries(res.graded.map((g) => [g.questionId, g.correct])),
          saved: true,
          // Class attempts bank no points — the streak line stays hidden there.
          ...(res.classTest
            ? {}
            : {
                pointsAwarded: res.pointsAwarded,
                multiplier: res.multiplier,
                bestAttemptPoints: res.bestAttemptPoints,
                bankedBestPoints: res.bankedBestPoints,
                attemptsAfter: res.progress.attempts,
              }),
        });
      }
    } finally {
      setSubmitting(false);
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
    // Destructive course reset — guard against a double-tap firing it twice.
    if (retaking) return;
    setRetaking(true);
    try {
      await retakeCourseAction(courseId);
      toast.info("Course reset", "Progress cleared — starting from the first lesson.");
      router.push(`/learn/${courseId}/lessons/${firstLessonId}` as Route);
    } finally {
      setRetaking(false);
    }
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
          retaking={retaking}
          onTryAgain={tryAgain}
          classTest={
            classTest && trials
              ? {
                  classId: classTest.classId,
                  className: classTest.className,
                  trialsLeft: trials.trialsLeft,
                }
              : undefined
          }
        />
      ) : (
        <div className="card flex flex-wrap items-center justify-between gap-3 p-4">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-lg bg-surface-2 text-primary">
              <Icon name="target" size={20} />
            </span>
            <div>
              <p className="text-sm font-semibold">
                {inClass ? `Class test · ${classTest.className}` : `Answer all ${questionList.length} questions`}
              </p>
              <p className="text-xs text-muted">
                {total} points · pass mark {passPct}%
                {inClass && trials
                  ? ` · trial ${trials.attempts + 1} of ${classTest.maxTrials} · ${trials.trialsLeft} ${
                      trials.trialsLeft === 1 ? "trial" : "trials"
                    } left${
                      trials.bestScorePct != null ? ` · best so far ${trials.bestScorePct}%` : ""
                    }`
                  : progress.attempts > 0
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
                {/* The stem wraps in full — never truncated: the question
                    must be readable before answering (2026-12-01). No
                    truncate / line-clamp anywhere on this path; break-words
                    keeps even a long unbroken token on the line instead of
                    overflowing it. */}
                <p className="break-words text-sm font-medium leading-relaxed">{q.prompt}</p>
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

            {q.kind === "order-steps" ? (
              <OrderStepsQuestion
                q={q}
                order={
                  (answers[q.id] as number[] | undefined) ??
                  q.displayOrder ??
                  q.steps.map((_, i) => i)
                }
                disabled={graded}
                correct={graded ? (result?.perQuestion[q.id] ?? false) : null}
                onMove={(from, dir) => {
                  const cur = (
                    (answers[q.id] as number[] | undefined) ??
                    q.displayOrder ??
                    q.steps.map((_, i) => i)
                  ).slice();
                  const to = from + dir;
                  if (to < 0 || to >= cur.length) return;
                  [cur[from], cur[to]] = [cur[to], cur[from]];
                  setAnswers((a) => ({ ...a, [q.id]: cur }));
                  setInteracted((m) => ({ ...m, [q.id]: true }));
                }}
              />
            ) : q.kind === "read-graph" ? (
              <ReadGraphQuestion
                q={q}
                value={graphText[q.id] ?? ""}
                disabled={graded}
                onChange={(text) => {
                  setGraphText((t) => ({ ...t, [q.id]: text }));
                  const n = Number(text.trim().replace(",", "."));
                  setAnswers((a) => {
                    const next = { ...a };
                    if (text.trim() === "" || !Number.isFinite(n)) delete next[q.id];
                    else next[q.id] = n;
                    return next;
                  });
                }}
              />
            ) : (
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
            )}

            {/* Explanation after grading */}
            {graded ? (
              <div
                className={`mt-3 flex gap-2.5 rounded-lg border px-3 py-2.5 text-sm ${
                  result?.perQuestion[q.id]
                    ? "border-accent/40 bg-accent-soft/40"
                    : "border-warning/40 bg-warning-soft/50"
                }`}
              >
                <Icon
                  name={result?.perQuestion[q.id] ? "check" : "book"}
                  size={16}
                  className={`mt-0.5 shrink-0 ${result?.perQuestion[q.id] ? "text-accent" : "text-warning"}`}
                />
                <p className="leading-relaxed text-text/90">
                  <span className="font-semibold">
                    {result?.perQuestion[q.id] ? "Correct. " : "Not quite. "}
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
          <Link
            href={
              (classTest
                ? `/learn/${courseId}?class=${classTest.classId}`
                : `/learn/${courseId}`) as Route
            }
            className="btn btn-ghost h-11"
           prefetch={false}>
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

      {/* Bottom spacer — the fixed mobile TabBar (56 px + the phone's
          safe-area inset) half-covered the submit button at phone width:
          the shell's main padding alone did not clear it on the test page,
          so the test page carries its own clearance. 7 rem + safe area
          exceeds the bar on any phone; desktop has no TabBar (lg:hidden). */}
      <div
        aria-hidden="true"
        className="h-[calc(7rem+env(safe-area-inset-bottom,0px))] lg:hidden"
      />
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
  retaking,
  onTryAgain,
  classTest,
}: {
  result: Graded;
  passPct: number;
  courseId: string;
  courseTitle: string;
  onRetakeCourse: () => void;
  /** A course reset is running — the button stays disabled until it lands. */
  retaking: boolean;
  onTryAgain: () => void;
  /**
   * Class mode: the result belongs to this class only — no points banked,
   * no certificate, and "Retake the course" (a personal reset) is never
   * offered; the student just uses another of the assignment's trials,
   * while any are left.
   */
  classTest?: { classId: string; className: string; trialsLeft: number };
}) {
  const { passed, testPassed, checkpointsComplete, pendingLessons, saved, correct, earned, total, pct } =
    result;
  // Passing is mastery: the test half AND the checkpoints half. A passed test
  // with unfinished lessons is a real result, but not a passed course — the
  // banner names exactly which half is still missing.
  const mastered = saved && passed;
  const partial = saved && testPassed && !checkpointsComplete;
  const tone = mastered ? "accent" : partial ? "warning" : "danger";
  const trialsNote =
    classTest != null
      ? classTest.trialsLeft > 0
        ? ` You have ${classTest.trialsLeft} ${classTest.trialsLeft === 1 ? "trial" : "trials"} left in this class.`
        : " That was your last trial in this class."
      : "";
  // Points wording: on a 0-add retake (pointsAwarded === 0) the page must
  // nowhere claim the attempt earned its test score — the score stays
  // visible as the test score, and the +0 line below says why the bank
  // didn't move. Class tests carry no pointsAwarded and keep their
  // existing wording.
  const pointsCopy = resultPointsCopy(result.pointsAwarded);
  // The earned clause prints the delta actually banked, not the test
  // score (first pass: the same number; improved retake: only the
  // improvement; class tests: the attempt score, as today).
  const clausePoints = earnedClausePoints(result.pointsAwarded, earned);
  // The "Best attempt" restatement, shown only on a 0-add retake with
  // a known, positive best — null everywhere else (first pass,
  // improved retake, class test, ledger unreadable).
  const bestLine = bestAttemptLine(result.pointsAwarded, result.bestAttemptPoints);
  // The one-line explanation of the +0, shown only on the same 0-add
  // retakes — null everywhere else, and never with a multiplier the
  // ledger data cannot prove (see zeroAddExplainerLine).
  const explainerLine = zeroAddExplainerLine(
    result.pointsAwarded,
    result.bestAttemptPoints,
    result.bankedBestPoints,
    result.attemptsAfter,
  );
  return (
    <div
      className={`card overflow-hidden border-2 fade-in ${
        tone === "accent"
          ? "border-accent/50"
          : tone === "warning"
            ? "border-warning/50"
            : "border-danger/50"
      }`}
    >
      <div
        className={`flex items-center gap-4 px-5 py-4 ${
          tone === "accent" ? "bg-accent-soft/60" : tone === "warning" ? "bg-warning-soft/50" : "bg-danger-soft/50"
        }`}
      >
        <span
          className={`grid h-14 w-14 shrink-0 place-items-center rounded-full ${
            tone === "accent"
              ? "bg-accent text-primary-fg"
              : tone === "warning"
                ? "bg-warning text-primary-fg"
                : "bg-danger text-primary-fg"
          }`}
        >
          <Icon name={mastered ? "award" : partial ? "book" : "refresh"} size={28} />
        </span>
        <div className="min-w-0">
          <h2 className="text-lg font-semibold">
            {mastered
              ? classTest
                ? "Class test passed!"
                : "Course passed!"
              : partial
                ? "Test passed — course not complete yet"
                : !saved && testPassed
                  ? `Scored ${pct}% — but not saved`
                  : "Not passed — yet"}
          </h2>
          <p className="text-sm text-muted">
            {mastered
              ? classTest
                ? `You scored ${pct}% on the class test in “${classTest.className}”. This counts for the class only — your own Learn points and certificates are untouched.`
                : pointsCopy.showEarnedClause
                  ? `You scored ${pct}% and earned ${clausePoints} points on “${courseTitle}”.`
                  : `You scored ${pct}% on “${courseTitle}”.`
              : partial
                ? classTest
                  ? `You scored ${pct}%. Passing also needs every lesson's checks — finish the lessons below to complete the class test.${trialsNote}`
                  : pointsCopy.showEarnedClause
                    ? `You scored ${pct}% and earned ${clausePoints} points. Passing also needs every lesson's checks — finish the lessons below to complete the course.`
                    : `You scored ${pct}%. Passing also needs every lesson's checks — finish the lessons below to complete the course.`
                : !saved
                  ? classTest
                    ? `You scored ${pct}%. This attempt was not saved, so it does not count toward your trials — try submitting again.`
                    : `You scored ${pct}%. This attempt was not saved, so it does not count yet — try submitting again.`
                  : checkpointsComplete
                    ? `You scored ${pct}%. You need ${passPct}% to pass — your lesson checks are all done, so the test is the only part left.${trialsNote}`
                    : classTest
                      ? `You scored ${pct}%. You need ${passPct}% to pass — finish the lessons, then try again.${trialsNote}`
                      : `You scored ${pct}%. You need ${passPct}% to pass — retake the course, then try again.`}
          </p>
        </div>
        <span
          className="mono ml-auto hidden text-4xl font-bold tracking-tight sm:block"
          style={{
            color: tone === "accent" ? "var(--accent)" : tone === "warning" ? "var(--warning)" : "var(--danger)",
          }}
        >
          {pct}%
        </span>
      </div>

      {/* Transparent scoring breakdown */}
      <div className="grid grid-cols-2 gap-px bg-border sm:grid-cols-4">
        <Stat label="Correct answers" value={`${correct} of ${result.questions}`} />
        <Stat label={pointsCopy.statLabel} value={`${earned} / ${total}`} tone="accent" />
        <Stat label="Score" value={`${earned} ÷ ${total} = ${pct}%`} />
        <Stat label="Pass mark" value={`${passPct}%`} tone={passed ? "accent" : "danger"} />
      </div>

      {/* Streak-priced points (personal tests only — class tests bank none) */}
      {result.pointsAwarded != null && classTest == null ? (
        <p className="border-t border-border px-5 py-3 text-sm text-muted">
          {result.pointsAwarded > 0 ? (
            <>
              This attempt earned +{result.pointsAwarded} points
              {result.multiplier != null && result.multiplier > 1
                ? ` at a ${formatMultiplier(result.multiplier)} streak`
                : ""}
              .
            </>
          ) : (
            <>
              This attempt earned +0 points — retakes never double-count.
              {bestLine != null ? (
                <>
                  <br />
                  {bestLine}
                </>
              ) : null}
              {explainerLine != null ? (
                <>
                  <br />
                  {explainerLine}
                </>
              ) : null}
            </>
          )}
        </p>
      ) : null}

      {/* Lessons still to finish (partial pass only) */}
      {partial && pendingLessons.length > 0 ? (
        <div className="border-t border-border px-5 py-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-faint">Still to finish</p>
          <ul className="mt-2 space-y-1.5">
            {pendingLessons.map((l) => (
              <li key={l.id}>
                <Link
                  href={`/learn/${courseId}/lessons/${l.id}` as Route}
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
                 prefetch={false}>
                  <Icon name="book" size={14} /> {l.title}
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-muted">
            Each lesson ends with checks on its worked calculation — passing those is what marks it complete.
          </p>
        </div>
      ) : null}

      {/* Actions */}
      <div className="flex flex-wrap items-center gap-2 px-5 py-4">
        {classTest ? (
          <>
            {mastered ? (
              <>
                <Link href={`/classes/${classTest.classId}` as Route} className="btn btn-primary h-10" prefetch={false}>
                  <Icon name="check" size={16} /> Back to the class
                </Link>
                <Link
                  href={`/learn/${courseId}?class=${classTest.classId}` as Route}
                  className="btn btn-ghost h-10"
                 prefetch={false}>
                  Back to course
                </Link>
              </>
            ) : partial ? (
              <>
                <Link
                  href={`/learn/${courseId}/lessons/${pendingLessons[0]?.id ?? ""}` as Route}
                  className="btn btn-primary h-10"
                 prefetch={false}>
                  <Icon name="book" size={16} /> Continue the lessons
                </Link>
                {classTest.trialsLeft > 0 ? (
                  <button type="button" onClick={onTryAgain} className="btn btn-ghost h-10">
                    Try the test again
                  </button>
                ) : null}
              </>
            ) : classTest.trialsLeft > 0 ? (
              <>
                <button type="button" onClick={onTryAgain} className="btn btn-primary h-10">
                  Try the test again
                </button>
                <Link href={`/classes/${classTest.classId}` as Route} className="btn btn-ghost h-10" prefetch={false}>
                  Back to the class
                </Link>
              </>
            ) : (
              <>
                <p className="text-sm text-muted">
                  No trials left in this class — ask your lecturer if you need another trial.
                </p>
                <Link href={`/classes/${classTest.classId}` as Route} className="btn btn-primary h-10" prefetch={false}>
                  Back to the class
                </Link>
              </>
            )}
          </>
        ) : mastered ? (
          <>
            <Link href={`/learn/${courseId}` as Route} className="btn btn-primary h-10" prefetch={false}>
              <Icon name="check" size={16} /> Back to course
            </Link>
            <Link href="/learn" className="btn btn-ghost h-10" prefetch={false}>
              Explore more courses <Icon name="arrow-right" size={16} />
            </Link>
          </>
        ) : partial ? (
          <>
            <Link
              href={`/learn/${courseId}/lessons/${pendingLessons[0]?.id ?? ""}` as Route}
              className="btn btn-primary h-10"
             prefetch={false}>
              <Icon name="book" size={16} /> Continue the lessons
            </Link>
            <button type="button" onClick={onTryAgain} className="btn btn-ghost h-10">
              Try the test again
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={onRetakeCourse}
              disabled={retaking}
              className="btn btn-primary h-10 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {retaking ? (
                <>
                  <Icon name="activity" size={16} className="animate-spin" /> Resetting…
                </>
              ) : (
                <>
                  <Icon name="refresh" size={16} /> Retake the course
                </>
              )}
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

/* ── Order-the-steps: put the worked-calculation steps in engine order. ────
 *  The rows show the student's current order; ↑ ↓ move a step. The answer is
 *  the ordering as canonical step indices — correct only when it is exactly
 *  the engine's order. After grading a wrong answer, the correct order is
 *  shown outright: the point is learning the sequence, not guessing it. */
function OrderStepsQuestion({
  q,
  order,
  disabled,
  correct,
  onMove,
}: {
  q: Extract<QuizQuestion, { kind: "order-steps" }>;
  order: number[];
  disabled: boolean;
  /** null until graded. */
  correct: boolean | null;
  onMove: (from: number, dir: -1 | 1) => void;
}) {
  return (
    <div className="mt-3">
      <p className="text-xs text-muted">
        Move the steps into the order the engine does them — first step at the top.
      </p>
      <ol className="mt-2 space-y-2">
        {order.map((stepIdx, pos) => (
          <li key={stepIdx} className="flex items-center gap-2.5 rounded-lg border border-border bg-surface px-3 py-2">
            <span className="mono grid h-6 w-6 shrink-0 place-items-center rounded-full bg-surface-2 text-xs font-semibold text-muted">
              {pos + 1}
            </span>
            <span className="min-w-0 flex-1 text-sm">{q.steps[stepIdx].label}</span>
            <span className="flex shrink-0 flex-col">
              <button
                type="button"
                aria-label={`Move “${q.steps[stepIdx].label}” up`}
                disabled={disabled || pos === 0}
                onClick={() => onMove(pos, -1)}
                className="grid h-7 w-8 place-items-center rounded-md text-muted hover:bg-surface-2 hover:text-text disabled:opacity-30"
              >
                <Icon name="chevron-down" size={15} className="rotate-180" />
              </button>
              <button
                type="button"
                aria-label={`Move “${q.steps[stepIdx].label}” down`}
                disabled={disabled || pos === order.length - 1}
                onClick={() => onMove(pos, 1)}
                className="grid h-7 w-8 place-items-center rounded-md text-muted hover:bg-surface-2 hover:text-text disabled:opacity-30"
              >
                <Icon name="chevron-down" size={15} />
              </button>
            </span>
          </li>
        ))}
      </ol>
      {correct === false ? (
        <div className="mt-2 rounded-lg border border-border bg-surface-2/50 px-3 py-2.5">
          <p className="text-xs font-semibold text-muted">Correct order</p>
          <ol className="mt-1 list-decimal space-y-0.5 pl-5 text-sm">
            {q.steps.map((s) => (
              <li key={s.label}>{s.label}</li>
            ))}
          </ol>
        </div>
      ) : null}
    </div>
  );
}

/* ── Read-the-graph: read one value off the figure and type it in. ────────
 *  The figure is the same one the lesson teaches from; the answer is checked
 *  within the question's tolerance (a graph read is an estimate, not a
 *  calculation). Numeric keyboard on mobile, like the lesson checkpoints. */
function ReadGraphQuestion({
  q,
  value,
  disabled,
  onChange,
}: {
  q: Extract<QuizQuestion, { kind: "read-graph" }>;
  value: string;
  disabled: boolean;
  onChange: (text: string) => void;
}) {
  return (
    <div className="mt-3 space-y-3">
      {q.plot.kind === "mohr_circles" ? (
        <div className="rounded-md border border-border bg-surface p-2">
          <MohrCircle circles={q.plot.circles} phi={q.plot.phi} cohesion={q.plot.cohesion} unit={q.plot.unit} />
        </div>
      ) : q.plot.kind === "frame_diagram" ? (
        <div className="rounded-md border border-border bg-surface p-2">
          <FrameDiagram plot={q.plot} variant="moment" />
        </div>
      ) : null}
      <div className="flex flex-wrap items-center gap-2">
        <input
          type="text"
          inputMode="decimal"
          autoComplete="off"
          value={value}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value)}
          aria-label="Value read from the figure"
          placeholder="?"
          className="h-11 w-32 rounded-md border border-border bg-surface px-3 text-sm text-text placeholder:text-faint focus:border-primary focus:outline-none disabled:opacity-60"
        />
        {q.unit ? <span className="text-sm text-muted">{q.unit}</span> : null}
        <span className="text-xs text-faint">within {Math.round((q.tolerance ?? 0.05) * 100)}%</span>
      </div>
    </div>
  );
}
