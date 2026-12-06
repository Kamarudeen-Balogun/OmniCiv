/**
 * Smoke: Learn retake rotation (polish P1, 2026-12-06).
 *
 * The live pass (section 5) caught a retake repeating 4 of 10 questions
 * verbatim (2 more near-variants reusing the same numbers): the sampler
 * drew every attempt independently, with no memory of what the learner
 * had just seen. `buildQuizAttempt` now takes an optional avoid set —
 * the previous attempt's question ids (in-sitting memory + the most
 * recent saved attempt, from the test page) — and orders the pool
 * fresh-first, so every stage (core floor, topic coverage, fill) prefers
 * questions the learner has NOT seen. A question counts as seen when its
 * id is avoided OR it shares a scenario with an avoided question (a
 * scenario reuses the same numbers — the near-variant). Avoidance is a
 * preference, never a ban: when the fresh pool cannot fill the test, or
 * cannot reach the hard core floor, the stages fall back to seen
 * questions — the floor (60% of asked, at least 4) and the topic
 * coverage are never broken by a small bank.
 *
 * Run from apps/web:
 *   npx tsx --tsconfig ./scripts/smoke-tsconfig.json scripts/smoke-learn-retake-rotation.mts
 * (plain tsx — quiz.ts has no server-only imports. Exit 1 on any
 * failed case. The rand is a fixed-seed LCG, so the builds are stable;
 * every assertion is on the picked SET, never the order.)
 */
import { buildQuizAttempt } from "../src/lib/learn/quiz";
import { quizAskCount, type QuizQuestion } from "../src/lib/data/learn";

let failures = 0;
function check(name: string, actual: unknown, expected: unknown): void {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  if (!ok) failures += 1;
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: got ${JSON.stringify(actual)}, want ${JSON.stringify(expected)}`);
}

// Fixed-seed LCG — deterministic across runs.
function seededRand(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 1103515245 + 12345) % 2147483648;
    return s / 2147483648;
  };
}

function mcq(
  id: string,
  opts: { core?: boolean; topic?: string; scenario?: string } = {},
): QuizQuestion {
  return {
    id,
    prompt: `Question ${id}`,
    points: 20,
    explanation: "Smoke fixture.",
    choices: ["a", "b", "c", "d"],
    answer: 0,
    ...opts,
  };
}

// Bank of 20: 12 core (c1–c12, scenarios s1–s12, topics t1/t2/t3) and
// 8 non-core (n1–n8, scenarios s13–s20). Ask count is 10, hard core
// floor is 6.
const bank20: QuizQuestion[] = [
  ...["c1", "c2", "c3", "c4"].map((id, i) => mcq(id, { core: true, topic: "t1", scenario: `s${i + 1}` })),
  ...["c5", "c6", "c7", "c8"].map((id, i) => mcq(id, { core: true, topic: "t2", scenario: `s${i + 5}` })),
  ...["c9", "c10", "c11", "c12"].map((id, i) => mcq(id, { core: true, topic: "t3", scenario: `s${i + 9}` })),
  ...["n1", "n2", "n3"].map((id, i) => mcq(id, { topic: "t1", scenario: `s${i + 13}` })),
  ...["n4", "n5", "n6"].map((id, i) => mcq(id, { topic: "t2", scenario: `s${i + 16}` })),
  ...["n7", "n8"].map((id, i) => mcq(id, { topic: "t3", scenario: `s${i + 19}` })),
];
const ids = (qs: QuizQuestion[]) => qs.map((q) => q.id).sort();

check("bank asks 10", quizAskCount(bank20.length), 10);

// 1) No avoid set: today's behaviour — full attempt, core floor met,
// at most one per scenario, every topic covered.
{
  const picked = buildQuizAttempt(bank20, seededRand(7));
  check("no-avoid: 10 picked", picked.length, 10);
  check("no-avoid: core floor met", picked.filter((q) => q.core).length >= 6, true);
  check(
    "no-avoid: at most one per scenario",
    new Set(picked.map((q) => q.scenario)).size === picked.length,
    true,
  );
  check(
    "no-avoid: all topics covered",
    [...new Set(picked.map((q) => q.topic))].sort(),
    ["t1", "t2", "t3"],
  );
}

// 2) Avoid 9 ids spread across all three topics: the fresh pool (11)
// covers every topic and the core floor, so the build is 10 fresh
// questions and zero seen ones.
{
  const avoid = new Set(["c1", "c2", "c5", "c6", "c9", "c10", "n1", "n4", "n7"]);
  const picked = buildQuizAttempt(bank20, seededRand(7), avoid);
  check("avoid-9: 10 picked", picked.length, 10);
  check("avoid-9: zero seen ids picked", picked.filter((q) => avoid.has(q.id)).length, 0);
  check("avoid-9: core floor still met", picked.filter((q) => q.core).length, 6);
}

// 3) Avoid ALL core questions: the hard floor is never broken — the
// sampler falls back to seen core questions to reach it.
{
  const avoid = new Set(bank20.filter((q) => q.core).map((q) => q.id));
  const picked = buildQuizAttempt(bank20, seededRand(7), avoid);
  check("avoid-all-core: 10 picked", picked.length, 10);
  check("avoid-all-core: floor met from seen core", picked.filter((q) => q.core).length, 6);
}

// 4) Avoid the whole bank: a full attempt still builds (pure fallback).
{
  const avoid = new Set(bank20.map((q) => q.id));
  const picked = buildQuizAttempt(bank20, seededRand(7), avoid);
  check("avoid-all: 10 picked", picked.length, 10);
  check("avoid-all: core floor met", picked.filter((q) => q.core).length >= 6, true);
}

// 5) Scenario deprioritisation: q1 is avoided; q2 shares q1's scenario
// (same numbers, near-variant) and must be passed over while 12 fresh
// questions can fill the 8 asked.
{
  const bank: QuizQuestion[] = [
    mcq("q1", { core: true, topic: "t1", scenario: "sc1" }),
    mcq("q2", { core: true, topic: "t1", scenario: "sc1" }),
    ...["q3", "q4", "q5", "q6", "q7", "q8", "q9", "q10"].map((id, i) =>
      mcq(id, { core: true, topic: "t1", scenario: `sc${i + 2}` }),
    ),
    ...["n1", "n2", "n3", "n4"].map((id, i) => mcq(id, { topic: "t1", scenario: `sn${i + 1}` })),
  ];
  check("scenario bank asks 8", quizAskCount(bank.length), 8);
  const picked = buildQuizAttempt(bank, seededRand(7), new Set(["q1"]));
  check("scenario: 8 picked", picked.length, 8);
  check("scenario: avoided q1 not picked", picked.some((q) => q.id === "q1"), false);
  check("scenario: same-scenario q2 not picked", picked.some((q) => q.id === "q2"), false);
  check("scenario: picked ids are the fresh set", ids(picked).every((id) => id !== "q1" && id !== "q2"), true);
}

if (failures > 0) {
  console.error(`${failures} smoke check(s) failed`);
  process.exit(1);
}
console.log("learn-retake-rotation smoke: all checks passed");
