import type {
  CalculationQuestion,
  DisciplineTrack,
  QuizQuestion,
  TheoryQuestion,
} from "@/lib/data/learn";
import { shuffleChoices } from "@/lib/learn/quiz";

/**
 * Track exam — pure logic (draw, duration, scoring). No I/O, safe to import
 * from client components and smoke scripts.
 *
 * The exam is the certificate gate for a discipline track (owner, 2026-12-01):
 * after mastery-passing every course test in the track, the student sits ONE
 * exam — 5 random questions per course (2 multiple-choice + 1 written/theory
 * + 2 calculation), mixed across the track's courses, random order. Score
 * out of 100, pass mark 70%. Max 3 attempts; fresh random questions each
 * attempt (the draw prefers questions the student has not seen in an earlier
 * attempt of this track, and only repeats when a bank is exhausted — the
 * handover reports per-course freshness honestly).
 *
 * Duration is computed from the DRAWN mix, by type — multiple-choice 1
 * minute, written/theory 4 minutes, calculation 5 minutes — capped at 2h30m
 * (owner, 2026-12-01 ~21:57 WAT, superseding 1 min/question). It must be
 * fair and give time for calculations; that is the point of the 5-minute
 * calculation allowance. The limit is shown on the start screen and counted
 * down during the exam; on expiry the exam submits what has been answered.
 *
 * Scoring: every question counts equally. Multiple-choice and calculation
 * are 0 or 1; a written answer is a 0..1 fraction from the judge (the LLM
 * orchestrator scores it against the question's marking guide — judged, not
 * engine-verified, and stated as such on the result). Score = round(100 ×
 * earned / asked). A course lands on the "revise" list when it contributed
 * a failed question (multiple-choice/calculation wrong, or theory below
 * 0.6) — so the student knows exactly what to revise.
 */

export const TRACK_EXAM_PASS_PCT = 70;
export const TRACK_EXAM_MAX_ATTEMPTS = 3;
export const TRACK_EXAM_MAX_MINUTES = 150;
export const EXAM_MCQ_PER_COURSE = 2;
export const EXAM_THEORY_PER_COURSE = 1;
export const EXAM_CALC_PER_COURSE = 2;
export const EXAM_QUESTIONS_PER_COURSE =
  EXAM_MCQ_PER_COURSE + EXAM_THEORY_PER_COURSE + EXAM_CALC_PER_COURSE;
export const MINUTES_PER_MCQ = 1;
export const MINUTES_PER_THEORY = 4;
export const MINUTES_PER_CALC = 5;
/** A written answer below this fraction counts as a failed question. */
export const THEORY_FAIL_BELOW = 0.6;

/** One drawn exam question, server-side (full — includes answer keys and
 *  theory marking guides; NEVER sent wholesale to the client). */
export type ExamQuestion =
  | {
      kind: "mcq";
      courseSlug: string;
      id: string;
      prompt: string;
      promptMath?: string;
      choices: string[];
      answer: number;
      points: number;
    }
  | {
      kind: "theory";
      courseSlug: string;
      id: string;
      prompt: string;
      guide: string[];
      points: number;
    }
  | {
      kind: "calculation";
      courseSlug: string;
      id: string;
      prompt: string;
      expected: number;
      unit: string | null;
      tolerance: number;
      points: number;
    };

/** The client-safe view of a drawn question (no keys, no guides, no
 *  expected values). */
export type ClientExamQuestion =
  | {
      kind: "mcq";
      courseSlug: string;
      id: string;
      prompt: string;
      promptMath?: string;
      choices: string[];
    }
  | { kind: "theory"; courseSlug: string; id: string; prompt: string }
  | {
      kind: "calculation";
      courseSlug: string;
      id: string;
      prompt: string;
      unit: string | null;
    };

export function toClientQuestion(q: ExamQuestion): ClientExamQuestion {
  if (q.kind === "mcq") {
    return {
      kind: "mcq",
      courseSlug: q.courseSlug,
      id: q.id,
      prompt: q.prompt,
      promptMath: q.promptMath,
      choices: q.choices,
    };
  }
  if (q.kind === "theory") {
    return { kind: "theory", courseSlug: q.courseSlug, id: q.id, prompt: q.prompt };
  }
  return {
    kind: "calculation",
    courseSlug: q.courseSlug,
    id: q.id,
    prompt: q.prompt,
    unit: q.unit,
  };
}

/** Duration in minutes for a drawn mix, capped at 2h30m. Computed from the
 *  actual questions, never hard-coded per track. */
export function examDurationMinutes(questions: readonly ExamQuestion[]): number {
  let minutes = 0;
  for (const q of questions) {
    minutes +=
      q.kind === "mcq" ? MINUTES_PER_MCQ : q.kind === "theory" ? MINUTES_PER_THEORY : MINUTES_PER_CALC;
  }
  return Math.min(TRACK_EXAM_MAX_MINUTES, minutes);
}

/** "112 minutes" → "1 hour 52 minutes"; "48 minutes" stays as is. */
export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} minutes`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m === 0 ? `${h} ${h === 1 ? "hour" : "hours"}` : `${h} ${h === 1 ? "hour" : "hours"} ${m} minutes`;
}

/** The question banks one course contributes to the exam draw. */
export type ExamBank = {
  mcq: QuizQuestion[];
  theory: TheoryQuestion[];
  calc: CalculationQuestion[];
};

/** Narrow a bank question to the MCQ variant (kind unset means MCQ). */
function isMcqQuestion(q: QuizQuestion): q is Extract<QuizQuestion, { kind?: "mcq" }> {
  return (q.kind ?? "mcq") === "mcq";
}

function shuffle<T>(arr: readonly T[], rand: () => number): T[] {
  const out = arr.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Take up to `count` items, preferring ones the student has not seen in an
 *  earlier attempt of this track; only repeats when the bank is exhausted. */
function drawPreferUnseen<T>(
  items: readonly T[],
  count: number,
  usedIds: ReadonlySet<string>,
  rand: () => number,
  idOf: (item: T) => string,
): T[] {
  const shuffled = shuffle(items, rand);
  const unseen = shuffled.filter((i) => !usedIds.has(idOf(i)));
  const seen = shuffled.filter((i) => usedIds.has(idOf(i)));
  return [...unseen, ...seen].slice(0, count);
}

/**
 * Draw one exam attempt for a track: per course 2 MCQ + 1 theory + 2
 * calculation, then the whole set shuffled. MCQ comes from the course's quiz
 * bank (kind mcq only — order-steps and read-graph are course-test kinds,
 * not exam kinds). A short bank falls back honestly: a missing theory or
 * calculation is filled with an extra MCQ from that course (preferring
 * unseen), so the attempt still asks 5 per course; the actual mix is what
 * the duration is computed from, and the handover reports which courses
 * fell short. Nothing is silently shrunk: a course with fewer than 5
 * drawable questions asks fewer, and the score denominator is the drawn
 * count.
 */
export function drawTrackExam(
  track: DisciplineTrack,
  banksByCourse: Record<string, ExamBank>,
  usedQuestionIds: ReadonlySet<string>,
  rand: () => number,
): ExamQuestion[] {
  const drawn: ExamQuestion[] = [];
  for (const courseSlug of track.courseIds) {
    const bank = banksByCourse[courseSlug] ?? { mcq: [], theory: [], calc: [] };
    const mcqBank = bank.mcq.filter(isMcqQuestion);
    const mcq = drawPreferUnseen(mcqBank, EXAM_MCQ_PER_COURSE, usedQuestionIds, rand, (q) => q.id);
    const theory = drawPreferUnseen(
      bank.theory,
      EXAM_THEORY_PER_COURSE,
      usedQuestionIds,
      rand,
      (q) => q.id,
    );
    const calc = drawPreferUnseen(
      bank.calc,
      EXAM_CALC_PER_COURSE,
      usedQuestionIds,
      rand,
      (q) => q.id,
    );
    for (const q of mcq) {
      const shuffled = shuffleChoices(q, rand);
      if (!isMcqQuestion(shuffled)) continue;
      drawn.push({
        kind: "mcq",
        courseSlug,
        id: q.id,
        prompt: q.prompt,
        promptMath: q.promptMath,
        choices: shuffled.choices,
        answer: shuffled.answer,
        points: q.points,
      });
    }
    for (const q of theory) {
      drawn.push({ kind: "theory", courseSlug, id: q.id, prompt: q.prompt, guide: q.guide, points: q.points });
    }
    for (const q of calc) {
      drawn.push({
        kind: "calculation",
        courseSlug,
        id: q.id,
        prompt: q.prompt,
        expected: q.expected,
        unit: q.unit,
        tolerance: q.tolerance ?? 0.02,
        points: q.points,
      });
    }
    // Shortfall fill: a missing theory/calculation becomes an extra MCQ from
    // the same course (still 5 per course); the mix — and therefore the
    // duration — reflects what was actually drawn.
    const shortfall =
      EXAM_QUESTIONS_PER_COURSE -
      (mcq.length + theory.length + calc.length);
    if (shortfall > 0) {
      const pickedIds = new Set(drawn.filter((d) => d.courseSlug === courseSlug).map((d) => d.id));
      const extra = drawPreferUnseen(
        mcqBank.filter((q) => !pickedIds.has(q.id)),
        shortfall,
        usedQuestionIds,
        rand,
        (q) => q.id,
      );
      for (const q of extra) {
        const shuffled = shuffleChoices(q, rand);
        if (!isMcqQuestion(shuffled)) continue;
        drawn.push({
          kind: "mcq",
          courseSlug,
          id: q.id,
          prompt: q.prompt,
          promptMath: q.promptMath,
          choices: shuffled.choices,
          answer: shuffled.answer,
          points: q.points,
        });
      }
    }
  }
  return shuffle(drawn, rand);
}

/** One submitted answer, as the client sends it. MCQ carries the picked
 *  choice's TEXT (the client answers a shuffled attempt, so a display index
 *  is meaningless server-side — the server maps the text back to the bank's
 *  canonical index, the same pattern as course tests). */
export type ExamSubmittedAnswer =
  | { questionId: string; kind: "mcq"; choiceText: string }
  | { questionId: string; kind: "theory"; text: string }
  | { questionId: string; kind: "calculation"; value: number | null };

/** Grade a multiple-choice answer by the picked text. */
export function gradeExamMcq(q: Extract<ExamQuestion, { kind: "mcq" }>, choiceText: string): boolean {
  const idx = q.choices.indexOf(choiceText);
  return idx !== -1 && idx === q.answer;
}

/** Grade a calculation answer: the typed number within tolerance of the
 *  engine value. A missing or non-finite answer is wrong, never guessed. */
export function gradeExamCalc(
  q: Extract<ExamQuestion, { kind: "calculation" }>,
  value: number | null,
): boolean {
  if (value == null || !Number.isFinite(value)) return false;
  if (q.expected === 0) return value === 0;
  return Math.abs(value - q.expected) <= q.tolerance * Math.abs(q.expected) + 1e-9;
}

export type PerCourseExamResult = {
  courseSlug: string;
  earned: number;
  total: number;
  pct: number;
  failedQuestionIds: string[];
};

export type ExamScore = {
  scorePct: number;
  passed: boolean;
  perCourse: PerCourseExamResult[];
  /** Courses that contributed a failed question — the revise list. */
  reviseCourseSlugs: string[];
};

/**
 * Score a graded attempt. `fractions` maps question id → 0..1 (MCQ and
 * calculation are 0 or 1; theory is the judge's fraction). Score is out of
 * 100 across the drawn questions; pass is 70%. A question counts as failed
 * when its fraction is 0 (MCQ/calculation) or below 0.6 (theory).
 */
export function scoreExam(
  track: DisciplineTrack,
  questions: readonly ExamQuestion[],
  fractions: ReadonlyMap<string, number>,
): ExamScore {
  let earned = 0;
  const byCourse = new Map<string, { earned: number; total: number; failed: string[] }>();
  for (const slug of track.courseIds) {
    byCourse.set(slug, { earned: 0, total: 0, failed: [] });
  }
  for (const q of questions) {
    const f = Math.min(1, Math.max(0, fractions.get(q.id) ?? 0));
    earned += f;
    const row = byCourse.get(q.courseSlug) ?? { earned: 0, total: 0, failed: [] };
    row.total += 1;
    row.earned += f;
    const failed = q.kind === "theory" ? f < THEORY_FAIL_BELOW : f === 0;
    if (failed) row.failed.push(q.id);
    byCourse.set(q.courseSlug, row);
  }
  const scorePct = questions.length > 0 ? Math.round((earned / questions.length) * 100) : 0;
  const perCourse: PerCourseExamResult[] = track.courseIds.map((slug) => {
    const row = byCourse.get(slug) ?? { earned: 0, total: 0, failed: [] };
    return {
      courseSlug: slug,
      earned: row.earned,
      total: row.total,
      pct: row.total > 0 ? Math.round((row.earned / row.total) * 100) : 0,
      failedQuestionIds: row.failed,
    };
  });
  return {
    scorePct,
    passed: scorePct >= TRACK_EXAM_PASS_PCT,
    perCourse,
    reviseCourseSlugs: perCourse.filter((p) => p.failedQuestionIds.length > 0).map((p) => p.courseSlug),
  };
}

/** The attempt fields the exam page's view decision needs — a structural
 *  subset of StoredExamAttempt (lib/db/track-exam.ts), so this stays pure
 *  and importable from client components and the smoke script. */
export type ExamAttemptSummary = {
  attemptNo: number;
  status: "in_progress" | "submitted" | "expired";
  scorePct: number | null;
  passed: boolean;
  perCourse: PerCourseExamResult[];
};

/** The passed attempt a certificate claim rests on, if any — the newest
 *  passed attempt. (A retake that passes again never changes the first
 *  certificate, but the claim re-checks the pass itself.) */
export function findPassedAttempt(
  attempts: readonly ExamAttemptSummary[],
): ExamAttemptSummary | null {
  const passed = attempts.filter(
    (a) => a.status !== "in_progress" && a.passed && a.scorePct != null,
  );
  if (passed.length === 0) return null;
  return passed.reduce((a, b) => (b.attemptNo > a.attemptNo ? b : a));
}

/** The newest finished attempt (submitted or expired), if any. */
export function latestFinishedAttempt(
  attempts: readonly ExamAttemptSummary[],
): ExamAttemptSummary | null {
  const finished = attempts.filter((a) => a.status !== "in_progress");
  if (finished.length === 0) return null;
  return finished.reduce((a, b) => (b.attemptNo > a.attemptNo ? b : a));
}

/** Which view the exam start page shows.
 *
 * This is a VIEW DECISION, not just data — it is the fix for the
 * 2026-12-02 live failure where attempt 3's result never rendered: the
 * submit action's revalidatePath refreshes the current route, the page
 * re-rendered into its "All 3 attempts used" branch, and the runner —
 * which held the result only in local state — unmounted with it. The
 * result now has a server-rendered branch of its own, read from the
 * stored attempt, so it survives any refresh or reload.
 *
 * Order matters: an already-earned certificate first; an open attempt
 * resumes (the student is mid-exam — the old result can wait); then the
 * latest finished attempt's result, even when it used the last attempt
 * (the result is the record — the "locked" view must never swallow it);
 * then the locked start screen; otherwise the start screen.
 */
export type ExamPageView =
  | { view: "earned" }
  | { view: "resume"; openAttempt: ExamAttemptSummary }
  | { view: "result"; attempt: ExamAttemptSummary; attemptsLeft: number }
  | { view: "locked" }
  | { view: "start"; attemptsLeft: number };

export function resolveExamPageView(input: {
  hasCertificate: boolean;
  examReady: boolean;
  attempts: readonly ExamAttemptSummary[];
}): ExamPageView {
  const attemptsLeft = Math.max(0, TRACK_EXAM_MAX_ATTEMPTS - input.attempts.length);
  if (input.hasCertificate) return { view: "earned" };
  const open = input.attempts.find((a) => a.status === "in_progress");
  if (open) return { view: "resume", openAttempt: open };
  const latest = latestFinishedAttempt(input.attempts);
  if (latest) return { view: "result", attempt: latest, attemptsLeft };
  if (!input.examReady) return { view: "locked" };
  return { view: "start", attemptsLeft };
}
