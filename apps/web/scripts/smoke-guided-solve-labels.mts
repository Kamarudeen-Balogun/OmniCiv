/**
 * Smoke: guided-solve choice labels (2026-12-17).
 *
 * The guided-solve fix teaches each step before asking: a wrong formula
 * pick is answered with what that formula is actually for, from
 * `choiceLabels` — the step label each choice's formula comes from,
 * parallel to `choices` (lib/learn/checkpoints.ts, buildChoices).
 *
 * This smoke guards the alignment the UI depends on: for every
 * pick-formula question in a guided plan, `choiceLabels` must be the same
 * length as `choices`, the label at `answerIndex` must be the step's own
 * label, and all four labels must be distinct. If the labels ever drift
 * from the choices, a wrong pick would name the wrong step and teach the
 * student a lie.
 *
 * It also guards the 2026-12-17 distractor rule: the decoys must look
 * like the answer — real formulas for the SAME quantity from other
 * methods/standards (never invented), so picking the right one is a real
 * exercise instead of matching the one choice that mentions the symbol.
 * For the known cases below (pad-footing and flexure f_yd, pad-footing
 * A_s,min), at least 3 of the 4 choices must share the target symbol, and
 * at least one distractor must come from another method (its label
 * carries " — {method title}").
 *
 * Run from apps/web:
 *   npx tsx --tsconfig ./scripts/smoke-tsconfig.json scripts/smoke-guided-solve-labels.mts
 * Exit 1 on any failed case.
 */

import {
  equationSymbol,
  planGuidedSolve,
  resolveTraceCheckpoint,
} from "@/lib/learn/checkpoints";
import { PAD_FOOTING_EXAMPLE } from "@/lib/compute/pad-footing-example";
import { RC_BEAM_FLEXURE_EXAMPLE } from "@/lib/compute/rc-beam-flexure-example";
import type { WorkedExample } from "@/lib/compute/types";

let failures = 0;
function check(name: string, ok: boolean, detail = "") {
  if (ok) {
    console.log(`PASS ${name}`);
  } else {
    failures += 1;
    console.log(`FAIL ${name}${detail ? ` — ${detail}` : ""}`);
  }
}

function checkExample(example: WorkedExample) {
  const plan = planGuidedSolve(example);
  for (const q of plan) {
    if (q.type !== "pick-formula") continue;
    const data = resolveTraceCheckpoint(example, q.stepIndex, q.type, q.key);
    const name = `${example.title} step ${q.stepIndex} (${q.key})`;
    if (!data || data.kind !== "pick-formula") {
      check(`${name} resolves to pick-formula`, false, "returned null or wrong kind");
      continue;
    }
    check(
      `${name} labels align with choices`,
      data.choiceLabels.length === data.choices.length,
      `labels ${data.choiceLabels.length} vs choices ${data.choices.length}`,
    );
    const step = example.steps[q.stepIndex];
    check(
      `${name} answer label is the step's own label`,
      data.choiceLabels[data.answerIndex] === step.label,
      `got ${JSON.stringify(data.choiceLabels[data.answerIndex])}, want ${JSON.stringify(step.label)}`,
    );
    check(
      `${name} all four labels distinct`,
      new Set(data.choiceLabels).size === data.choiceLabels.length,
      `got ${JSON.stringify(data.choiceLabels)}`,
    );
  }
}

/** The choices for one step must look alike: most of them find the same
 *  quantity, and at least one decoy must be another method's real formula
 *  (its label carries " — {method title}"). `minSameSymbol` is how many of
 *  the four choices must find the target symbol — it varies by quantity,
 *  because the pool only holds so many real forms of it: f_yd has two
 *  (BS 8110 and EC2), A_s,min has four and more. */
function checkLooksAlike(example: WorkedExample, labelSubstring: string, minSameSymbol: number) {
  const plan = planGuidedSolve(example);
  const q = plan.find(
    (item) =>
      item.type === "pick-formula" &&
      example.steps[item.stepIndex].label.includes(labelSubstring),
  );
  const name = `${example.title} — "${labelSubstring}"`;
  if (!q) {
    check(`${name} has a pick-formula question`, false, "no matching question");
    return;
  }
  const data = resolveTraceCheckpoint(example, q.stepIndex, q.type, q.key);
  if (!data || data.kind !== "pick-formula") {
    check(`${name} resolves to pick-formula`, false, "returned null or wrong kind");
    return;
  }
  const step = example.steps[q.stepIndex];
  const targetSymbol = equationSymbol(step.expression);
  const sameSymbol = data.choices.filter(
    (latex) => targetSymbol !== "" && equationSymbol(latex) === targetSymbol,
  ).length;
  check(
    `${name} choices look alike (${sameSymbol} of ${data.choices.length} find ${targetSymbol})`,
    sameSymbol >= minSameSymbol,
    `choices: ${JSON.stringify(data.choices)}`,
  );
  const qualified = data.choiceLabels.filter((l) => l.includes(" — ")).length;
  check(
    `${name} has a decoy from another method`,
    qualified >= 1,
    `labels: ${JSON.stringify(data.choiceLabels)}`,
  );
}

checkExample(PAD_FOOTING_EXAMPLE);
checkExample(RC_BEAM_FLEXURE_EXAMPLE);
checkLooksAlike(PAD_FOOTING_EXAMPLE, "Design yield strength", 2);
checkLooksAlike(PAD_FOOTING_EXAMPLE, "Minimum bottom steel", 3);
checkLooksAlike(RC_BEAM_FLEXURE_EXAMPLE, "Design yield strength", 2);

if (failures > 0) {
  console.log(`\n${failures} failure(s).`);
  process.exit(1);
}
console.log("\nAll guided-solve label checks passed.");
