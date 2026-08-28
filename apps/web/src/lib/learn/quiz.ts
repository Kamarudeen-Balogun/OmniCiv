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
 *  pointing at the same text in its new position. */
export function shuffleChoices(q: QuizQuestion, rand: () => number): QuizQuestion {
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
