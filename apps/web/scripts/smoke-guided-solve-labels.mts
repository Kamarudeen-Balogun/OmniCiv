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
 * label, and every other label must be a different step's label. If the
 * labels ever drift from the choices, a wrong pick would name the wrong
 * step and teach the student a lie.
 *
 * Run from apps/web:
 *   npx tsx --tsconfig ./scripts/smoke-tsconfig.json scripts/smoke-guided-solve-labels.mts
 * Exit 1 on any failed case.
 */

import { planGuidedSolve, resolveTraceCheckpoint } from "@/lib/learn/checkpoints";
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
  const labels = new Set(example.steps.map((s) => s.label));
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
    const others = data.choiceLabels.filter((_, i) => i !== data.answerIndex);
    check(
      `${name} distractor labels are other steps' labels`,
      others.length === 3 &&
        others.every((l) => labels.has(l) && l !== step.label),
      `got ${JSON.stringify(others)}`,
    );
    check(
      `${name} distractor labels are distinct`,
      new Set(others).size === others.length,
      `got ${JSON.stringify(others)}`,
    );
  }
}

checkExample(PAD_FOOTING_EXAMPLE);
checkExample(RC_BEAM_FLEXURE_EXAMPLE);

if (failures > 0) {
  console.log(`\n${failures} failure(s).`);
  process.exit(1);
}
console.log("\nAll guided-solve label checks passed.");
