/**
 * Smoke: Learn retake rotation (polish P1, 2026-12-06, fixed same day).
 *
 * The live pass (section 5) caught a retake repeating 4 of 10 questions
 * verbatim (2 more near-variants reusing the same numbers): the sampler
 * drew every attempt independently, with no memory of what the learner
 * had just seen. `buildQuizAttempt` now takes an optional avoid set —
 * the previous attempt's question ids (in-sitting memory + the most
 * recent saved attempt, from the test page) — and builds from FRESH
 * questions first (unseen id, unseen scenario). A seen question only
 * ever enters as a last-resort fill when the fresh pool cannot reach
 * the asked count — same-scenario variants before verbatim repeats —
 * and NEVER to reach the hard core floor.
 *
 * The floor fix (2026-12-06): the first version ordered the pool
 * fresh-first but still backfilled the floor from seen core, so a second
 * Mohr–Coulomb retake replayed 3–5 just-seen core questions verbatim
 * (seed 23 reproduced the live 5). The bank has only 7 core groups and
 * one attempt spends 6 of them, leaving 1–3 fresh core groups against a
 * floor of 6 — the floor cannot be met from fresh on a second retake,
 * so the attempt fills with fresh non-core instead of replaying what the
 * learner has just answered. The floor still binds every attempt the
 * fresh pool can supply it for (first attempts always meet it); the 60%
 * floor constant and the 70% pass bar are unchanged.
 *
 * The figure fix (2026-12-06, same day): the two read-graph questions
 * (`graph-phi`, `graph-cohesion`) read two values off the SAME Mohr
 * figure but carried no scenario, so the sampler served the figure on
 * consecutive attempts — φ′ one sitting, c′ the next. Both now share
 * the scenario "triaxial-envelope-figure": at most one per attempt, and
 * a retake avoids the figure when the previous attempt used it (case 7).
 *
 * The bank expansion (2026-12-06, same day): radius/centre/deviator
 * core variants on the worked example's first specimen (effective
 * σ₃′ = 100, σ₁′ = 317.72 kPa) share the scenario "triaxial-100-318"
 * — an 8th core group (case 8), so a second retake keeps fresh core
 * to draw on instead of filling only with non-core. The bank is now
 * 32 questions, 12 core, 8 core groups.
 *
 * Run from apps/web:
 *   npx tsx --tsconfig ./scripts/smoke-tsconfig.json scripts/smoke-learn-retake-rotation.mts
 * (plain tsx — quiz.ts has no server-only imports. Exit 1 on any
 * failed case. The rand is a fixed-seed LCG, so the builds are stable;
 * every assertion is on the picked SET, never the order.)
 */
import { buildQuizAttempt } from "../src/lib/learn/quiz";
import { getCourse, quizAskCount, type QuizQuestion } from "../src/lib/data/learn";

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

// 3) Avoid ALL core questions: the floor is met from FRESH core only —
// replaying just-seen core to reach it is the staleness the retake is
// supposed to avoid (the live failure: 5 verbatim core repeats on the
// second Mohr–Coulomb retake). The attempt still fills to 10: all 8
// fresh non-core questions, plus the 2 seen-core questions the pool
// forces as last-resort fill — and no more.
{
  const avoid = new Set(bank20.filter((q) => q.core).map((q) => q.id));
  const picked = buildQuizAttempt(bank20, seededRand(7), avoid);
  check("avoid-all-core: 10 picked", picked.length, 10);
  check("avoid-all-core: all 8 fresh questions used", picked.filter((q) => !avoid.has(q.id)).length, 8);
  check("avoid-all-core: only the forced 2 seen core", picked.filter((q) => avoid.has(q.id)).length, 2);
  check(
    "avoid-all-core: all topics covered",
    [...new Set(picked.map((q) => q.topic))].sort(),
    ["t1", "t2", "t3"],
  );
}

// 4) Avoid the whole bank: a full attempt still builds (pure fallback) —
// every question is a repeat, which a 20-question bank cannot avoid, but
// the attempt still covers every topic (the fallback prefers questions
// covering a topic the attempt still lacks).
{
  const avoid = new Set(bank20.map((q) => q.id));
  const picked = buildQuizAttempt(bank20, seededRand(7), avoid);
  check("avoid-all: 10 picked", picked.length, 10);
  check(
    "avoid-all: all topics covered",
    [...new Set(picked.map((q) => q.topic))].sort(),
    ["t1", "t2", "t3"],
  );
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

// 6) LIVE FAILURE reproduction (2026-12-06): the real Mohr–Coulomb bank
// (32 questions, 12 core, 8 core groups, asks 10 — the 8th core group
// is the specimen-1 trio added the same day; before it the bank was 29
// questions, 9 core, 7 core groups). A full attempt spends 6 of the
// core groups, so a second retake avoiding the first attempt has only
// 1–3 fresh core groups left — the old sampler backfilled the 6-core
// floor from seen core and replayed 3–5 just-seen core questions
// verbatim (seed 23 reproduced the live 5: mc-circle-fresh, mc-centre,
// es-def, fe-phi, order-specimen1). With the fix the second retake is
// 10 fully fresh questions — no verbatim repeats, no same-scenario
// variants — and the third retake (avoiding the second) is fresh
// against the second. First attempts still meet the 6-core floor.
{
  const mohr = getCourse("mohr-coulomb");
  if (!mohr) {
    failures += 1;
    console.log("FAIL real-bank: mohr-coulomb course missing");
  } else {
    const bank = mohr.quiz;
    check("real-bank: 32 questions", bank.length, 32);
    check("real-bank: asks 10", quizAskCount(bank.length), 10);
    for (const seed of [7, 11, 23, 42, 99]) {
      const a1 = buildQuizAttempt(bank, seededRand(seed));
      check(`real-bank seed ${seed}: attempt 1 asks 10`, a1.length, 10);
      check(`real-bank seed ${seed}: attempt 1 core floor met`, a1.filter((q) => q.core).length >= 6, true);
      const avoid1 = new Set(a1.map((q) => q.id));
      const a2 = buildQuizAttempt(bank, seededRand(seed + 1000), avoid1);
      check(`real-bank seed ${seed}: attempt 2 asks 10`, a2.length, 10);
      check(`real-bank seed ${seed}: attempt 2 zero verbatim repeats`, a2.filter((q) => avoid1.has(q.id)).length, 0);
      check(
        `real-bank seed ${seed}: attempt 2 zero same-scenario repeats`,
        a2.filter((q) => q.scenario !== undefined && a1.some((p) => p.scenario === q.scenario)).length,
        0,
      );
      check(
        `real-bank seed ${seed}: attempt 2 no seen core replayed`,
        a2.filter((q) => q.core && avoid1.has(q.id)).length,
        0,
      );
      check(
        `real-bank seed ${seed}: attempt 2 still takes fresh core`,
        a2.filter((q) => q.core).length >= 1,
        true,
      );
      check(
        `real-bank seed ${seed}: attempt 2 all topics covered`,
        [...new Set(a2.map((q) => q.topic))].sort(),
        ["effective-stress", "fit-envelope", "mohr-circle"],
      );
      check(
        `real-bank seed ${seed}: attempt 2 at most one per scenario`,
        new Set(a2.map((q) => q.scenario ?? `q:${q.id}`)).size === a2.length,
        true,
      );
      const avoid2 = new Set(a2.map((q) => q.id));
      const a3 = buildQuizAttempt(bank, seededRand(seed + 2000), avoid2);
      check(`real-bank seed ${seed}: attempt 3 asks 10`, a3.length, 10);
      check(`real-bank seed ${seed}: attempt 3 zero repeats of attempt 2`, a3.filter((q) => avoid2.has(q.id)).length, 0);
    }
  }
}

// 7) FIGURE FIX (2026-12-06): the live failure — the φ′ read-graph
// question on one attempt, the c′ read-graph question on the next:
// two values read off the SAME Mohr figure, served on consecutive
// sittings because neither question carried a scenario. Both now share
// "triaxial-envelope-figure", so the sampler treats the pair as one
// question: at most one per attempt, and a retake that follows an
// attempt which used the figure uses neither version.
{
  const mohr = getCourse("mohr-coulomb");
  if (!mohr) {
    failures += 1;
    console.log("FAIL figure: mohr-coulomb course missing");
  } else {
    const bank = mohr.quiz;
    const figure = bank.filter((q) => q.id === "graph-phi" || q.id === "graph-cohesion");
    check("figure: both read-graph questions exist", figure.length, 2);
    check(
      "figure: both share one scenario",
      [...new Set(figure.map((q) => q.scenario))],
      ["triaxial-envelope-figure"],
    );
    for (const seed of [7, 11, 23, 42, 99]) {
      const a1 = buildQuizAttempt(bank, seededRand(seed));
      const graph1 = a1.filter((q) => q.id === "graph-phi" || q.id === "graph-cohesion");
      check(`figure seed ${seed}: attempt 1 at most one figure question`, graph1.length <= 1, true);
      const avoid1 = new Set(a1.map((q) => q.id));
      const a2 = buildQuizAttempt(bank, seededRand(seed + 1000), avoid1);
      const graph2 = a2.filter((q) => q.id === "graph-phi" || q.id === "graph-cohesion");
      check(`figure seed ${seed}: attempt 2 at most one figure question`, graph2.length <= 1, true);
      if (graph1.length > 0) {
        check(`figure seed ${seed}: attempt 2 avoids the figure after attempt 1 used it`, graph2.length, 0);
      }
    }
  }
}

// 8) SPECIMEN-1 EXPANSION (2026-12-06): radius / centre / deviator core
// variants on the worked example's first specimen (effective σ₃′ = 100,
// σ₁′ = 317.72 kPa — TRIAXIAL_EXAMPLE: t = 108.9, s′ = 208.9,
// q = 217.72). All three are core and share the scenario
// "triaxial-100-318", so the sampler treats the trio as one core group:
// at most one per attempt, and a retake avoids the specimen when the
// previous attempt used it. The expansion takes the bank from 7 to 8
// core groups, so a second retake keeps fresh core to draw on.
{
  const mohr = getCourse("mohr-coulomb");
  if (!mohr) {
    failures += 1;
    console.log("FAIL specimen-1: mohr-coulomb course missing");
  } else {
    const bank = mohr.quiz;
    const trio = bank.filter(
      (q) => q.id === "mc-radius-s1" || q.id === "mc-centre-s1" || q.id === "mc-deviator-s1",
    );
    check("specimen-1: all three questions exist", trio.length, 3);
    check("specimen-1: all three are core", trio.every((q) => q.core), true);
    check(
      "specimen-1: all three share one scenario",
      [...new Set(trio.map((q) => q.scenario))],
      ["triaxial-100-318"],
    );
    check(
      "specimen-1: prompts are self-contained (no cross-reference)",
      trio.every((q) => !/that same test|that second test|another test|second test/i.test(q.prompt)),
      true,
    );
    check(
      "specimen-1: bank now has 8 core groups",
      new Set(bank.filter((q) => q.core).map((q) => q.scenario ?? `q:${q.id}`)).size,
      8,
    );
    check("specimen-1: bank now has 12 core questions", bank.filter((q) => q.core).length, 12);
    for (const seed of [7, 11, 23, 42, 99]) {
      const a1 = buildQuizAttempt(bank, seededRand(seed));
      const s1 = a1.filter((q) => q.scenario === "triaxial-100-318");
      check(`specimen-1 seed ${seed}: attempt 1 at most one trio question`, s1.length <= 1, true);
      const avoid1 = new Set(a1.map((q) => q.id));
      const a2 = buildQuizAttempt(bank, seededRand(seed + 1000), avoid1);
      const s2 = a2.filter((q) => q.scenario === "triaxial-100-318");
      check(`specimen-1 seed ${seed}: attempt 2 at most one trio question`, s2.length <= 1, true);
      if (s1.length > 0) {
        check(`specimen-1 seed ${seed}: attempt 2 avoids the trio after attempt 1 used it`, s2.length, 0);
      }
    }
  }
}

if (failures > 0) {
  console.error(`${failures} smoke check(s) failed`);
  process.exit(1);
}
console.log("learn-retake-rotation smoke: all checks passed");
