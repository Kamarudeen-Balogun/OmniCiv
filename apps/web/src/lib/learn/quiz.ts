import type { QuizQuestion } from "@/lib/data/learn";
import { quizAskCount } from "@/lib/data/learn";

/**
 * Test assembly — turning a question *bank* into one randomised *attempt*.
 *
 * The product promise (nothing fixed that should vary, nothing that should be
 * covered left out) applies to testing too. A bank holds more questions than any
 * one test asks; each attempt:
 *   1. always includes the `core` fundamentals,
 *   2. guarantees at least one question from every `topic` (covers the basics),
 *   3. fills the rest at random up to the asked count,
 *   4. shuffles the question order, and
 *   5. shuffles every question's options and remaps the answer key,
 * so the correct choice is never pinned to the same position twice.
 *
 * `rand` is injected (the client passes `Math.random`) so these functions stay
 * pure and deterministic-testable, and so the server can render a stable
 * placeholder while the real attempt is built after mount (no hydration drift).
 *
 * Three question kinds share the bank (see lib/data/learn.ts): `mcq` (choices
 * shuffled, answer key remapped), `order-steps` (the shown step order is
 * shuffled; the canonical `steps` order stays the key), and `read-graph`
 * (nothing to shuffle — the value is read off the figure).
 */

/** Fisher–Yates shuffle into a new array (does not mutate the input). */
function shuffle<T>(arr: readonly T[], rand: () => number): T[] {
  const out = arr.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Shuffle a question's choices and remap `answer` so the correct option keeps
 *  pointing at the same text in its new position. MCQ only. */
export function shuffleChoices(q: QuizQuestion, rand: () => number): QuizQuestion {
  if (q.kind === "order-steps") return shuffleSteps(q, rand);
  if (q.kind === "read-graph") return q;
  const order = shuffle(
    q.choices.map((_, i) => i),
    rand,
  );
  return {
    ...q,
    choices: order.map((i) => q.choices[i]),
    answer: order.indexOf(q.answer),
  };
}

/** Shuffle how an order-the-steps question's steps are shown. `steps` stays in
 *  canonical (correct) order; `displayOrder` is the initial shown order
 *  (indices into `steps`) — the student's answer is their reordering of it.
 *  The shuffle is never the identity (for a one-step list it trivially is),
 *  so the question always asks for a decision, not a free pass. */
export function shuffleSteps(
  q: Extract<QuizQuestion, { kind: "order-steps" }>,
  rand: () => number,
): QuizQuestion {
  if (q.steps.length <= 1) return { ...q, displayOrder: q.steps.map((_, i) => i) };
  let displayOrder = shuffle(
    q.steps.map((_, i) => i),
    rand,
  );
  while (displayOrder.every((v, i) => v === i)) {
    displayOrder = shuffle(
      q.steps.map((_, i) => i),
      rand,
    );
  }
  return { ...q, displayOrder };
}

/** The stored kind of a question — "mcq" when the bank leaves it unset. */
export function questionKind(q: QuizQuestion): "mcq" | "order-steps" | "read-graph" {
  return q.kind ?? "mcq";
}

/** One submitted answer, as the client sends it to recordAttemptAction. MCQ
 *  answers are a choice index; order-steps answers are the student's ordering
 *  as canonical step indices; read-graph answers are the typed number. */
export type SubmittedAnswer = { questionId: string; answer: number | number[] };

/**
 * Grade one answer against the bank's fixed key. Order-steps answers are
 * correct only when they are exactly 0, 1, 2, … in order. Read-graph answers
 * are numbers checked within the question's tolerance (default 5%).
 */
export function gradeAnswer(q: QuizQuestion, answer: number | number[]): boolean {
  if (q.kind === "order-steps") {
    if (!Array.isArray(answer) || answer.length !== q.steps.length) return false;
    return answer.every((v, i) => v === i);
  }
  if (q.kind === "read-graph") {
    if (typeof answer !== "number" || !Number.isFinite(answer)) return false;
    const tol = q.tolerance ?? 0.05;
    if (q.expected === 0) return answer === 0;
    return Math.abs(answer - q.expected) <= tol * Math.abs(q.expected) + 1e-9;
  }
  return answer === q.answer;
}

/** Grade a whole attempt: per-question correctness + earned points. Missing
 *  or unknown answers count as wrong — an attempt is only ever graded on
 *  what was sent. Shared by the client preview and the server re-grade, so
 *  both grade from the same key. */
export function gradeAttempt(
  bank: QuizQuestion[],
  answers: SubmittedAnswer[],
): { questionId: string; correct: boolean; points: number }[] {
  const byId = new Map(bank.map((q) => [q.id, q]));
  return answers.map(({ questionId, answer }) => {
    const q = byId.get(questionId);
    if (!q) return { questionId, correct: false, points: 0 };
    const correct = gradeAnswer(q, answer);
    return { questionId, correct, points: correct ? q.points : 0 };
  });
}

/**
 * Build one randomised attempt from a bank: core fundamentals first, then one
 * per uncovered topic, then random fill to the asked count — finally the
 * questions and each question's options are shuffled.
 */
export function buildQuizAttempt(bank: QuizQuestion[], rand: () => number): QuizQuestion[] {
  if (bank.length === 0) return [];
  const target = quizAskCount(bank.length);

  const pool = shuffle(bank, rand);
  const picked: QuizQuestion[] = [];
  const ids = new Set<string>();
  const take = (q: QuizQuestion) => {
    picked.push(q);
    ids.add(q.id);
  };

  // 1) fundamentals — every attempt asks these
  for (const q of pool) if (q.core && !ids.has(q.id)) take(q);

  // 2) one question from each topic not yet represented (cover the basics)
  const topics = [...new Set(bank.map((q) => q.topic).filter((t): t is string => Boolean(t)))];
  for (const t of topics) {
    if (picked.some((q) => q.topic === t)) continue;
    const cand = pool.find((q) => q.topic === t && !ids.has(q.id));
    if (cand) take(cand);
  }

  // 3) random fill up to the target count
  for (const q of pool) {
    if (picked.length >= target) break;
    if (!ids.has(q.id)) take(q);
  }

  // If fundamentals + coverage overshot the target, keep every core question and
  // as many covering picks as fit — a fundamental is never dropped.
  let chosen = picked;
  if (chosen.length > target) {
    const core = chosen.filter((q) => q.core);
    const rest = chosen.filter((q) => !q.core);
    chosen = [...core, ...rest].slice(0, Math.max(target, core.length));
  }

  return shuffle(chosen, rand).map((q) => shuffleChoices(q, rand));
}
