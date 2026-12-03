/**
 * Carry-over for a follow-up that starts a NEW calculation.
 *
 * When the orchestrator answers a follow-up with kind "new_calculation",
 * the thread opens the target method's bulk form with values carried
 * from the result just discussed — the user confirms in the form before
 * anything solves. The source of the latest inputs is the thread memory
 * (ThreadMemory, maintained deterministically from engine results);
 * turns are the fallback for legacy threads with no memory.
 *
 * Rules, per (from → to) pair — add a pair here when a new switch is
 * supported; unknown pairs return an empty carry and the form asks
 * everything:
 *
 *   beam → rc-beam-shear
 *     b    = the beam section width (metres) × 1000 → mm, only when
 *            present and finite. A unit conversion of a stated input.
 *     V_Ed = the LATEST result's V_max in kN — latest means the last
 *            what-if variation after the base result, else the base
 *            result. So an unsaved 8 m what-if carries V_max 80, not
 *            the saved 6 m 60.
 *     d, Asl are NOT carried (d is not h; the thread never had Asl).
 *     fck/fyk are NOT carried — the form assumes them from the code.
 *
 * Nothing here computes anything the engine did not produce: V_Ed comes
 * from the engine's own V_max result, b is a unit conversion of a stated
 * input. No value is ever invented.
 */

import type { ComputeBody } from "@/lib/compute/run";
import type { WorkedExample } from "@/lib/compute/types";
import { headlineValue, type ThreadMemory } from "./thread-memory";

/** The base result turn a new calculation carries from. */
export type CarryBase = {
  body: ComputeBody;
  example: WorkedExample;
  specKey: string;
};

/** An assistant-followup turn after the base result (its variant, when
 *  a what-if ran, is the latest engine result for that base). */
export type CarryFollowupTurn = {
  answer: { kind: string; variant: WorkedExample | null };
};

function resultValue(example: WorkedExample, key: string): number | null {
  const row = (example.results ?? []).find((r) => r.key === key);
  return row && Number.isFinite(row.value) ? row.value : null;
}

function fmt(n: number): string {
  if (Number.isInteger(n)) return String(n);
  return String(Math.round(n * 1000) / 1000);
}

/** The latest engine example for the base: the last follow-up variant
 *  after it, else the base example itself. */
function latestExample(
  base: CarryBase,
  followupTurns: readonly CarryFollowupTurn[],
): WorkedExample {
  for (let i = followupTurns.length - 1; i >= 0; i--) {
    const variant = followupTurns[i].answer.variant;
    if (variant) return variant;
  }
  return base.example;
}

/** beam → rc-beam-shear, from turns: b from the base body, V_Ed from the
 *  latest example's V_max. */
function carryBeamToShearFromTurns(
  base: CarryBase,
  followupTurns: readonly CarryFollowupTurn[],
): Record<string, number | string> {
  const carry: Record<string, number | string> = {};
  const section = base.body.beamSection;
  const bMetres =
    section && typeof section.b === "number" && Number.isFinite(section.b)
      ? section.b
      : null;
  if (bMetres !== null && bMetres > 0) carry.b = Math.round(bMetres * 1000 * 1000) / 1000;
  const vMax = resultValue(latestExample(base, followupTurns), "V_max");
  if (vMax !== null && vMax > 0) carry.V_Ed = vMax;
  return carry;
}

/** beam → rc-beam-shear, from the thread memory: b from the latest
 *  inputs (metres), V_Ed from the latest headline V_max. */
export function carryFromMemory(
  memory: ThreadMemory,
  targetMethodKey: string,
): Record<string, number | string> {
  if (memory.methodKey !== "beam" || targetMethodKey !== "rc-beam-shear") return {};
  const carry: Record<string, number | string> = {};
  const bMetres = memory.inputs.b;
  if (typeof bMetres === "number" && Number.isFinite(bMetres) && bMetres > 0) {
    carry.b = Math.round(bMetres * 1000 * 1000) / 1000;
  }
  const vMax = headlineValue(memory.headline, "V_max");
  if (vMax !== null && vMax > 0) carry.V_Ed = vMax;
  return carry;
}

/**
 * Values to carry into the target method's bulk form. Memory first
 * (the latest inputs, including unsaved what-if variations); turns fill
 * any gap the memory does not cover (legacy threads). Unknown pairs
 * return an empty carry.
 */
export function carryForNewCalculation(
  base: CarryBase,
  targetMethodKey: string,
  followupTurns: readonly CarryFollowupTurn[],
  memory?: ThreadMemory | null,
): Record<string, number | string> {
  if (base.specKey !== "beam" || targetMethodKey !== "rc-beam-shear") return {};
  const fromTurns = carryBeamToShearFromTurns(base, followupTurns);
  if (!memory) return fromTurns;
  // Memory is the latest truth; turns only fill gaps it does not cover.
  return { ...fromTurns, ...carryFromMemory(memory, targetMethodKey) };
}

/** The span the latest result was solved at, as the user reads it
 *  ("8 m") — from the memory's latest inputs when present, else the
 *  latest example's input rows, else the base body. Null when unknown. */
function latestSpanText(
  base: CarryBase,
  followupTurns: readonly CarryFollowupTurn[],
  memory?: ThreadMemory | null,
): string | null {
  const span = memory?.inputs.span;
  if (typeof span === "number" && Number.isFinite(span) && span > 0) {
    return `${fmt(span)} m`;
  }
  const latest = latestExample(base, followupTurns);
  const row = (latest.inputs ?? []).find(
    (r) => r.label.trim().toLowerCase() === "span",
  );
  if (row && row.value) return row.value;
  const bodySpan = base.body.span;
  if (typeof bodySpan === "number" && Number.isFinite(bodySpan) && bodySpan > 0) {
    return `${fmt(bodySpan)} m`;
  }
  return null;
}

/**
 * The reason the switch turn shows, naming the carried values from the
 * actual carry — never hardcoded numbers. Null when nothing was
 * carried (the caller falls back to the generic switch reason).
 */
export function carryReasonForNewCalculation(
  base: CarryBase,
  targetMethodKey: string,
  followupTurns: readonly CarryFollowupTurn[],
  carry: Record<string, number | string>,
  memory?: ThreadMemory | null,
): string | null {
  if (base.specKey !== "beam" || targetMethodKey !== "rc-beam-shear") return null;
  const parts: string[] = [];
  if (typeof carry.b === "number") {
    parts.push(`width carried from the section (${fmt(carry.b)} mm)`);
  }
  if (typeof carry.V_Ed === "number") {
    const span = latestSpanText(base, followupTurns, memory);
    parts.push(
      `the design shear from the beam result (V_max ${fmt(carry.V_Ed)} kN${span ? ` at ${span}` : ""})`,
    );
  }
  if (parts.length === 0) return null;
  return `Shear check on this beam — ${parts.join(" and ")}; fill in what is still missing.`;
}
