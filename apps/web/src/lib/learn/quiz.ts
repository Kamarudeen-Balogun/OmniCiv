import type { QuizQuestion } from "@/lib/data/learn";
import { quizAskCount } from "@/lib/data/learn";

/**
 * Test assembly — turning a question *bank* into one randomised *attempt*.
 *
 * The product promise (nothing fixed that should vary, nothing that should be
 * covered left out) applies to testing too. A bank holds more questions than any
 * one test asks; each attempt:
 *   1. includes a rotating subset of the `core` fundamentals — never fewer
 *      than the hard floor (60% of the asked count, at least 4) — so repeat
 *      attempts vary but the hard mix survives rotation,
 *   2. guarantees at least one question from every `topic` (covers the basics),
 *   3. fills the rest at random up to the asked count,
 *   4. takes at most one question per `scenario` (questions built on the same
 *      numbers never come up twice in one test),
 *   5. shuffles the question order, and
 *   6. shuffles every question's options and remaps the answer key,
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

/**
 * Order a bank fresh-first for one attempt: questions the learner has not
 * seen yet come first (shuffled), seen ones after (shuffled). "Seen" is a
 * question id in `avoidIds`, or a question sharing a scenario with an
 * avoided question — a scenario reuses the same numbers, so its variants
 * feel just as repeated. With no avoid set this is a plain shuffle.
 */
function orderFreshFirst(
  bank: QuizQuestion[],
  avoidIds: ReadonlySet<string> | undefined,
  rand: () => number,
): QuizQuestion[] {
  if (!avoidIds || avoidIds.size === 0) return shuffle(bank, rand);
  const avoidScenarios = new Set(
    bank.filter((q) => avoidIds.has(q.id) && q.scenario).map((q) => q.scenario as string),
  );
  const seen = (q: QuizQuestion) =>
    avoidIds.has(q.id) || (q.scenario !== undefined && avoidScenarios.has(q.scenario));
  return [...shuffle(bank.filter((q) => !seen(q)), rand), ...shuffle(bank.filter(seen), rand)];
}

/** One submitted answer, as the client sends it to recordAttemptAction. MCQ
 *  answers are a choice index; order-steps answers are the student's ordering
 *  as canonical step indices; read-graph answers are the typed number. MCQ
 *  answers also carry the picked choice's TEXT: the client answers against a
 *  shuffled attempt, so a display index is meaningless against the
 *  unshuffled bank — the server maps the text back to the bank's canonical
 *  index before grading (see gradeAttempt). */
export type SubmittedAnswer = { questionId: string; answer: number | number[]; text?: string };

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
 *  both grade from the same key.
 *
 *  MCQ answers that carry the picked choice's text are graded BY THE TEXT:
 *  the client answers a shuffled attempt, so its display index only ever
 *  matched the bank key by luck (that was the 1/10 bug — a right answer
 *  scored wrong whenever the shuffle moved it). The text is mapped to the
 *  bank's canonical choice index here; a text matching no bank choice is
 *  wrong, never silently re-graded by index. Order-steps and read-graph
 *  answers are already canonical values and never carry text. Answers with
 *  no text grade by index as before — that is the client preview path,
 *  which grades the shuffled attempt itself. */
export function gradeAttempt(
  bank: QuizQuestion[],
  answers: SubmittedAnswer[],
): { questionId: string; correct: boolean; points: number }[] {
  const byId = new Map(bank.map((q) => [q.id, q]));
  return answers.map(({ questionId, answer, text }) => {
    const q = byId.get(questionId);
    if (!q) return { questionId, correct: false, points: 0 };
    let canonical = answer;
    if (q.kind !== "order-steps" && q.kind !== "read-graph" && typeof text === "string" && text !== "") {
      const idx = q.choices.indexOf(text);
      canonical = idx === -1 ? -1 : idx;
    }
    const correct = gradeAnswer(q, canonical);
    return { questionId, correct, points: correct ? q.points : 0 };
  });
}

/**
 * Build one randomised attempt from a bank: a rotating set of hard (core)
 * fundamentals, then one per uncovered topic, then random fill to the asked
 * count — finally the questions and each question's options are shuffled.
 *
 * Rotation (2026-12-05 Learn batch): core questions no longer all appear in
 * every attempt — with a 10-core bank and a 10-question test that left zero
 * variety for repeat takers. Each attempt takes a shuffled subset of core
 * questions, but never fewer than the hard floor (60% of the asked count,
 * at least 4), so the hard mix survives rotation. Scenario groups
 * (`scenario` on the question) contribute at most one question per attempt,
 * so the same numbers never come up twice in one test.
 *
 * Retake freshness (2026-12-06 polish P1): `avoidIds` holds the question
 * ids the learner has already seen — the previous attempt in this sitting,
 * and the most recent saved attempt for the course when the page knows it.
 * The pool is ordered fresh-first, so every stage (core floor, topic
 * coverage, fill) prefers questions the learner has NOT seen yet. A
 * question counts as seen when its id is avoided OR it shares a scenario
 * with an avoided question (a scenario reuses the same numbers — the
 * near-variant the live pass caught). Avoidance is a preference, never a
 * ban: when the fresh pool cannot fill the test — or cannot reach the hard
 * core floor — the stages fall back to seen questions, so the floor and
 * the topic coverage are never broken by a small bank. With no avoid set
 * the build is exactly today's behaviour.
 */
export function buildQuizAttempt(
  bank: QuizQuestion[],
  rand: () => number,
  avoidIds?: ReadonlySet<string>,
): QuizQuestion[] {
  if (bank.length === 0) return [];
  const target = quizAskCount(bank.length);

  // Fresh-first pool: unseen questions first (shuffled), seen ones after
  // (shuffled). Every stage below walks the pool in order, so it prefers
  // fresh questions and only reaches seen ones when fresh runs out.
  const pool = orderFreshFirst(bank, avoidIds, rand);
  const picked: QuizQuestion[] = [];
  const ids = new Set<string>();
  const scenarios = new Set<string>();
  const take = (q: QuizQuestion) => {
    picked.push(q);
    ids.add(q.id);
    if (q.scenario) scenarios.add(q.scenario);
  };
  const blocked = (q: QuizQuestion) =>
    ids.has(q.id) || (q.scenario !== undefined && scenarios.has(q.scenario));

  // Hard floor: at most one question per scenario can ever be taken, so
  // the reachable core count is the number of distinct scenario groups
  // the core questions span (an ungrouped question is its own group).
  const coreGroups = new Set(
    bank.filter((q) => q.core).map((q) => q.scenario ?? `q:${q.id}`),
  );
  const hardTarget = Math.min(coreGroups.size, Math.max(4, Math.ceil(target * 0.6)));

  // 1) hard fundamentals — a rotating subset, scenario-aware
  let hardTaken = 0;
  for (const q of pool) {
    if (hardTaken >= hardTarget) break;
    if (q.core && !blocked(q)) {
      take(q);
      hardTaken++;
    }
  }

  // 2) one question from each topic not yet represented (cover the basics)
  const topics = [...new Set(bank.map((q) => q.topic).filter((t): t is string => Boolean(t)))];
  for (const t of topics) {
    if (picked.some((q) => q.topic === t)) continue;
    const cand = pool.find((q) => q.topic === t && !blocked(q));
    if (cand) take(cand);
  }

  // 3) random fill up to the target count
  for (const q of pool) {
    if (picked.length >= target) break;
    if (!blocked(q)) take(q);
  }

  // If fundamentals + coverage overshot the target, keep the hard core
  // first and as many covering picks as fit — the hard floor is never cut.
  let chosen = picked;
  if (chosen.length > target) {
    const core = chosen.filter((q) => q.core);
    const rest = chosen.filter((q) => !q.core);
    chosen = [...core, ...rest].slice(0, Math.max(target, core.length));
  }

  return shuffle(chosen, rand).map((q) => shuffleChoices(q, rand));
}
