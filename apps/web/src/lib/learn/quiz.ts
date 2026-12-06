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
 * Split a bank into the questions the learner has NOT seen and the ones
 * they have. "Seen" is a question id in `avoidIds`, or a question sharing
 * a scenario with an avoided question — a scenario reuses the same
 * numbers, so its variants feel just as repeated. With no avoid set the
 * whole bank is fresh.
 */
function splitFreshSeen(
  bank: QuizQuestion[],
  avoidIds: ReadonlySet<string> | undefined,
): { fresh: QuizQuestion[]; seen: QuizQuestion[] } {
  if (!avoidIds || avoidIds.size === 0) return { fresh: bank.slice(), seen: [] };
  const avoidScenarios = new Set(
    bank.filter((q) => avoidIds.has(q.id) && q.scenario).map((q) => q.scenario as string),
  );
  const isSeen = (q: QuizQuestion) =>
    avoidIds.has(q.id) || (q.scenario !== undefined && avoidScenarios.has(q.scenario));
  return { fresh: bank.filter((q) => !isSeen(q)), seen: bank.filter(isSeen) };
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
 * Retake freshness (2026-12-06 polish P1, fixed same day): `avoidIds`
 * holds the question ids the learner has already seen — the previous
 * attempt in this sitting, and the most recent saved attempt for the
 * course when the page knows it. The attempt is built from FRESH
 * questions first (unseen id, unseen scenario); a seen question only
 * ever enters as a last-resort fill when the fresh pool cannot reach
 * the asked count — same-scenario variants before verbatim repeats —
 * and NEVER to reach the hard core floor. The first version ordered
 * the pool fresh-first but still backfilled the floor from seen core,
 * so a second Mohr–Coulomb retake replayed 3–5 just-seen core
 * questions verbatim: the bank had only 7 core groups and one attempt
 * spends 6 of them, leaving 1–3 fresh core groups against a floor of
 * 6. (The 2026-12-06 bank expansion added an 8th core group — the
 * specimen-1 trio on σ₃′ = 100, σ₁′ = 317.72 kPa — so a second retake
 * has more fresh core to draw on.) The floor still binds every attempt the fresh pool can supply it
 * for (first attempts always meet it); on a retake where the pool
 * cannot supply 6 fresh core, the attempt fills with fresh non-core
 * instead of replaying what the learner has just answered — a retake
 * that re-asks the questions just scored 10/10 proves nothing. With
 * no avoid set the build is exactly today's behaviour.
 */
export function buildQuizAttempt(
  bank: QuizQuestion[],
  rand: () => number,
  avoidIds?: ReadonlySet<string>,
): QuizQuestion[] {
  if (bank.length === 0) return [];
  const target = quizAskCount(bank.length);

  // Fresh first, seen only as a last resort: the attempt is built from
  // questions the learner has NOT seen (unseen id, unseen scenario).
  // Seen questions are a fallback to reach the asked count only — never
  // to reach the core floor (see stage 1).
  const { fresh, seen } = splitFreshSeen(bank, avoidIds);
  const freshPool = shuffle(fresh, rand);
  const seenPool = shuffle(seen, rand);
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

  // 1) hard fundamentals — FRESH core only, up to the floor. When the
  // fresh pool cannot supply the floor (a retake after a full attempt),
  // the floor is NOT backfilled from seen core: replaying the questions
  // the learner has just answered is exactly the staleness the retake
  // is supposed to avoid. The attempt fills with fresh questions
  // instead (stages 2–3); the floor still binds every attempt the pool
  // can supply it for, and the 70% pass bar is untouched.
  let hardTaken = 0;
  for (const q of freshPool) {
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
    const cand = freshPool.find((q) => q.topic === t && !blocked(q));
    if (cand) take(cand);
  }

  // 3) random fill up to the target count — fresh only
  for (const q of freshPool) {
    if (picked.length >= target) break;
    if (!blocked(q)) take(q);
  }

  // 4) fallback — only when the fresh pool cannot fill the test (a small
  // bank, or a retake that has already spent most of it). Same-scenario
  // variants (a different question on numbers already seen) come before
  // verbatim repeats, and questions covering a topic the attempt still
  // lacks come before ones it already has, so the coverage promise
  // survives even a small bank. This is the only place a seen question
  // can enter an attempt.
  if (picked.length < target) {
    const isVerbatim = (q: QuizQuestion) => avoidIds?.has(q.id) ?? false;
    const coversNewTopic = (q: QuizQuestion) => !picked.some((p) => p.topic === q.topic);
    const takeFallback = (pred: (q: QuizQuestion) => boolean) => {
      for (const q of seenPool) {
        if (picked.length >= target) break;
        if (!blocked(q) && pred(q)) take(q);
      }
    };
    takeFallback((q) => !isVerbatim(q) && coversNewTopic(q));
    takeFallback((q) => isVerbatim(q) && coversNewTopic(q));
    takeFallback((q) => !isVerbatim(q));
    takeFallback(() => true);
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
