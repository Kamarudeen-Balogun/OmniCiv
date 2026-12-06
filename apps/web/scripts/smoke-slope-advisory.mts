/**
 * Smoke for the P2 slope design-target advisory visual fix (2026-12-06).
 *
 * The live failure: an infinite slope, permanent, FS = 1.094 (passes
 * FS ≥ 1, below the 1.5 design target) showed the design-target step
 * note in the same amber as every ordinary step note — a reader could
 * not tell the advisory apart from a note. Two causes, both covered
 * here:
 *
 *   1. DATA — the step never carried `advisory: true` on any path the
 *      live site serves (the bundled example, the generated fallback
 *      JSON, and the deployed engine, which predates the flag). The
 *      derivation in applyAdvisoryDesignTargetSteps (types.ts) marks
 *      the design-target step from its advisory check.
 *   2. VISUAL — even where the flag was honoured, the check-level
 *      rendering painted advisory checks amber (the warning tone), and
 *      the step callout used the green accent (the pass tone). The
 *      advisory now has its own treatment everywhere: the info (blue)
 *      tone, an info icon, and a "Design advice" label.
 *
 * Part 1 — data + derivation (pure, no render). Part 2 — RENDER smoke:
 * the real slope example is fed through the ACTUAL surfaces (ChatResultCard,
 * WorkedCalculation, VerifiablePanel, rendered with renderToString) and
 * the advisory step note + advisory check row must render in the blue
 * design-advice treatment while the ordinary step notes stay amber.
 * Wording and numbers are pinned too (FS 1.094, verdict ok): the fix is
 * styling + flag only, and no number may move.
 *
 * The render part needs the same two stubs as smoke-table-links.mts
 * (KaTeX stylesheet + next/link), so run from apps/web:
 *   npx tsx --tsconfig ./scripts/smoke-tsconfig.json --import ./scripts/smoke-render-register.mjs scripts/smoke-slope-advisory.mts
 */
import { renderToString } from "react-dom/server";
import React from "react";
import { ChatResultCard } from "../src/components/orchestrator/ChatResultCard.tsx";
import { WorkedCalculation } from "../src/components/compute/WorkedCalculation.tsx";
import { VerifiablePanel } from "../src/components/compute/VerifiablePanel.tsx";
import { SLOPE_STABILITY_EXAMPLE } from "../src/lib/compute/slope-stability-example.ts";
import {
  applyAdvisoryDesignTargetSteps,
  type WorkedExample,
} from "../src/lib/compute/types.ts";

let failures = 0;
function check(name: string, actual: unknown, expected: unknown): void {
  const ok = Object.is(actual, expected);
  if (!ok) failures += 1;
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: got ${JSON.stringify(actual)}, want ${JSON.stringify(expected)}`);
}
function rcheck(name: string, ok: boolean, why: string): void {
  if (!ok) failures += 1;
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${ok ? "" : `: ${why}`}`);
}
function count(hay: string, needle: string): number {
  return hay.split(needle).length - 1;
}
function stripTags(html: string): string {
  return html.replace(/<[^>]*>/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
}

const ex = SLOPE_STABILITY_EXAMPLE;
const designStep = ex.steps[4];
const designCheck = ex.checks.find((c) => c.name === "fs_design_target");

// ── Part 1 — data: the bundled example carries the flag ────────────────────
check("example status stays ok (advisory never flips the verdict)", ex.status, "ok");
check("example FS golden", ex.results.find((r) => r.key === "FS")?.value, 1.094);
check("design-target step label", designStep.label.startsWith("Design-target check"), true);
check("design-target step carries advisory", designStep.advisory, true);
check("design-target step value golden", designStep.value, 1.094);
check("design-target check exists", designCheck !== undefined, true);
check("design-target check is advisory", designCheck?.level, "advisory");
check("design-target check fails (below target)", designCheck?.passed, false);
check(
  "design-target note wording unchanged",
  designStep.note?.includes("does not carry the design margin of 1.5"),
  true,
);

// ── Part 1b — derivation: the bridge marks the step from its check ─────────
{
  // A live engine response from the deployed (stale) engine: the step has
  // no flag, the check carries the advisory level.
  const stale: WorkedExample = {
    ...ex,
    steps: ex.steps.map((s, i) => (i === 4 ? { ...s, advisory: undefined } : s)),
  };
  check("stale fixture: step flag absent before derivation", stale.steps[4].advisory, undefined);
  const derived = applyAdvisoryDesignTargetSteps(stale);
  check("bridge restores the step flag", derived.steps[4].advisory, true);
  check(
    "bridge touches only the design-target step",
    derived.steps.filter((s) => s.advisory).length,
    1,
  );
  check(
    "bridge leaves wording alone",
    derived.steps[4].note,
    ex.steps[4].note,
  );
  check(
    "bridge leaves the FS value alone",
    derived.steps[4].value,
    1.094,
  );
  // No advisory check at all → the example comes back untouched (same ref).
  const plain: WorkedExample = {
    ...ex,
    checks: ex.checks.filter((c) => c.level !== "advisory"),
  };
  check(
    "no advisory check → example returned untouched",
    applyAdvisoryDesignTargetSteps(plain) === plain,
    true,
  );
  // Flag already present → no-op (same ref, no copy).
  check(
    "flag already present → example returned untouched",
    applyAdvisoryDesignTargetSteps(ex) === ex,
    true,
  );
}

// ── Part 2 — render: the advisory reads as advice, not an amber note ──────
const workedHtml = renderToString(
  React.createElement(WorkedCalculation, {
    steps: ex.steps,
    standardCode: "BS 6031:2009",
    title: ex.title,
    limitations: ex.limitations,
  }),
);
const cardHtml = renderToString(React.createElement(ChatResultCard, { example: ex }));
const panelHtml = renderToString(React.createElement(VerifiablePanel, { example: ex }));

// The worked calculation: one blue design-advice callout (the design-target
// step), and the ordinary step notes stay amber — before it in the DOM.
rcheck(
  "worked: 'Design advice' label renders",
  workedHtml.includes("Design advice"),
  "no Design advice label in the worked calculation",
);
rcheck(
  "worked: advisory callout uses the info tone",
  workedHtml.includes("bg-info-soft"),
  "no bg-info-soft callout in the worked calculation",
);
check("worked: exactly one info callout", count(workedHtml, "bg-info-soft"), 1);
check("worked: advisory callout is the fluid bordered box", workedHtml.includes("border-info/40 bg-info-soft px-3 py-2"), true);
rcheck(
  "worked: ordinary notes still amber",
  count(workedHtml, "text-warning") >= 2,
  "ordinary step notes lost their amber tone",
);
rcheck(
  "worked: amber notes come before the advice callout",
  workedHtml.lastIndexOf("text-warning") < workedHtml.indexOf("bg-info-soft"),
  "an amber note renders after (or inside) the advice callout",
);
rcheck(
  "worked: advisory note text sits inside the advice callout",
  stripTags(workedHtml).includes("does not carry the design margin of 1.5"),
  "advisory note text missing from the worked calculation",
);
rcheck(
  "worked: verdict wording unchanged (stable, below target)",
  stripTags(workedHtml).includes("stable (FS ≥ 1) but below the design target"),
  "stated-conditions wording moved",
);

// The chat card: the step callout AND the check row both carry the treatment.
check("chat card: 'Design advice' appears twice (step + check)", count(cardHtml, "Design advice"), 2);
check("chat card: info tone appears twice (step + check)", count(cardHtml, "bg-info-soft"), 2);
rcheck(
  "chat card: advisory check detail renders",
  stripTags(cardHtml).includes("below the design target 1.5"),
  "advisory check detail missing from the chat card",
);
rcheck(
  "chat card: ordinary notes still amber",
  count(cardHtml, "text-warning") >= 2,
  "ordinary step notes lost their amber tone in the chat card",
);

// The verifiable panel: worked steps (via WorkedCalculation) + checks list.
check("panel: 'Design advice' appears twice (step + check)", count(panelHtml, "Design advice"), 2);
check("panel: info tone appears twice (step + check)", count(panelHtml, "bg-info-soft"), 2);
rcheck(
  "panel: advisory check detail renders",
  stripTags(panelHtml).includes("below the design target 1.5"),
  "advisory check detail missing from the panel",
);
rcheck(
  "panel: verdict chip still Verified (advisory never flips it)",
  stripTags(panelHtml).includes("Verified"),
  "panel no longer reads Verified",
);

if (failures > 0) {
  console.error(`${failures} FAILURES`);
  process.exit(1);
}
console.log("slope-advisory smoke: all PASS");
