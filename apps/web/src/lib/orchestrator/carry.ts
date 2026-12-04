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
 *   rc-beam-shear → rc-beam-flexure
 *     b, d = the shear result's own section (mm already — the shear
 *            form works in mm, so no conversion).
 *     As   = the shear result's Asl (mm²) — the longitudinal steel the
 *            shear check was run with is the tension steel the flexure
 *            check designs for. Same steel, same section.
 *     fck/fyk are NOT carried — the form assumes them from the code.
 *     A what-if variation on the shear result (d 450 → 550) does NOT
 *            carry the varied d: the section comes from the SAVED
 *            result's own inputs (baselineInputs), never the latest
 *            what-if — a variation is hypothetical, the beam as
 *            designed is the saved result. (Live defect 2026-12-04:
 *            the form opened with d 550 from an unsaved variation and
 *            the intro mislabelled it "the shear result".)
 *
 * The rule behind both pairs: SECTION properties (b, d, Asl) come from
 * the saved result's own inputs (baselineInputs); LOADS come from the
 * latest headline (V_Ed = the latest V_max) — a what-if that changes
 * the span genuinely changes the demand on the beam as now varied,
 * while a what-if that changes a section property never re-designs
 * the beam. Same-method what-ifs still anchor on the latest
 * variation; only a switch to a DIFFERENT method reads the baseline.
 *
 *   beam → rc-beam-flexure
 *     b    = the beam section width (metres) × 1000 → mm, only when
 *            present and finite.
 *     d, As are NOT carried (d is not h; the thread never had As).
 *     fck/fyk are NOT carried — the form assumes them from the code.
 *
 * Nothing here computes anything the engine did not produce: V_Ed comes
 * from the engine's own V_max result, b is a unit conversion of a stated
 * input, and As is the stated longitudinal steel carried across by name.
 * No value is ever invented.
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

/** beam → rc-beam-shear, from the thread memory: b from the SAVED
 *  result's section (metres) — a section property, so the baseline
 *  inputs, not the latest variation — and V_Ed from the latest
 *  headline V_max (the demand on the beam as now varied). */
function carryBeamToShearFromMemory(
  memory: ThreadMemory,
): Record<string, number | string> {
  const carry: Record<string, number | string> = {};
  const bMetres = memory.baselineInputs.b;
  if (typeof bMetres === "number" && Number.isFinite(bMetres) && bMetres > 0) {
    carry.b = Math.round(bMetres * 1000 * 1000) / 1000;
  }
  const vMax = headlineValue(memory.headline, "V_max");
  if (vMax !== null && vMax > 0) carry.V_Ed = vMax;
  return carry;
}

/** A finite top-level number of a stored ComputeBody, by key. The
 *  photo-method bodies prefix their parameters per method (rsD, rsAsl
 *  for shear), so the turns fallback reads those keys, not the form
 *  names. */
function bodyNumber(body: ComputeBody, key: string): number | null {
  const v = (body as unknown as Record<string, unknown>)[key];
  return typeof v === "number" && Number.isFinite(v) ? v : null;
}

/** rc-beam-shear → rc-beam-flexure, from the thread memory: the shear
 *  result's own section in mm (b, d) and its longitudinal steel as the
 *  tension steel (As = Asl) — read from the SAVED result's inputs
 *  (baselineInputs), never the latest variation. A what-if that varied
 *  d 450 → 550 is hypothetical; the beam as designed still has d 450,
 *  and the flexure form must open with the section the shear result
 *  was actually run with. */
function carryShearToFlexureFromMemory(
  memory: ThreadMemory,
): Record<string, number | string> {
  const carry: Record<string, number | string> = {};
  const b = memory.baselineInputs.b;
  if (typeof b === "number" && Number.isFinite(b) && b > 0) carry.b = b;
  const d = memory.baselineInputs.d;
  if (typeof d === "number" && Number.isFinite(d) && d > 0) carry.d = d;
  const asl = memory.baselineInputs.Asl;
  if (typeof asl === "number" && Number.isFinite(asl) && asl > 0) carry.As = asl;
  return carry;
}

/** rc-beam-shear → rc-beam-flexure, from turns: the base body carries
 *  the section (b top-level, rsD / rsAsl prefixed). Legacy threads only
 *  — the live path reads the memory, which also tracks variations. */
function carryShearToFlexureFromTurns(base: CarryBase): Record<string, number | string> {
  const carry: Record<string, number | string> = {};
  const b = bodyNumber(base.body, "b");
  if (b !== null && b > 0) carry.b = b;
  const d = bodyNumber(base.body, "rsD");
  if (d !== null && d > 0) carry.d = d;
  const asl = bodyNumber(base.body, "rsAsl");
  if (asl !== null && asl > 0) carry.As = asl;
  return carry;
}

/** beam → rc-beam-flexure, from the thread memory: the section width
 *  (metres) × 1000 → mm only, from the SAVED result's inputs. d is not
 *  h, and the thread never had As. */
function carryBeamToFlexureFromMemory(
  memory: ThreadMemory,
): Record<string, number | string> {
  const carry: Record<string, number | string> = {};
  const bMetres = memory.baselineInputs.b;
  if (typeof bMetres === "number" && Number.isFinite(bMetres) && bMetres > 0) {
    carry.b = Math.round(bMetres * 1000 * 1000) / 1000;
  }
  return carry;
}

/** beam → rc-beam-flexure, from turns: the section width from the
 *  base body's beamSection (metres) × 1000 → mm. */
function carryBeamToFlexureFromTurns(base: CarryBase): Record<string, number | string> {
  const carry: Record<string, number | string> = {};
  const section = base.body.beamSection;
  const bMetres =
    section && typeof section.b === "number" && Number.isFinite(section.b)
      ? section.b
      : null;
  if (bMetres !== null && bMetres > 0) carry.b = Math.round(bMetres * 1000 * 1000) / 1000;
  return carry;
}

/** The carry for one supported pair, from the thread memory. Unknown
 *  pairs return an empty carry and the form asks everything. */
export function carryFromMemory(
  memory: ThreadMemory,
  targetMethodKey: string,
): Record<string, number | string> {
  if (memory.methodKey === "beam" && targetMethodKey === "rc-beam-shear") {
    return carryBeamToShearFromMemory(memory);
  }
  if (memory.methodKey === "rc-beam-shear" && targetMethodKey === "rc-beam-flexure") {
    return carryShearToFlexureFromMemory(memory);
  }
  if (memory.methodKey === "beam" && targetMethodKey === "rc-beam-flexure") {
    return carryBeamToFlexureFromMemory(memory);
  }
  return {};
}

/** The carry for one supported pair, from turns (legacy threads with
 *  no memory). Unknown pairs return an empty carry. */
function carryFromTurns(
  base: CarryBase,
  targetMethodKey: string,
  followupTurns: readonly CarryFollowupTurn[],
): Record<string, number | string> {
  if (base.specKey === "beam" && targetMethodKey === "rc-beam-shear") {
    return carryBeamToShearFromTurns(base, followupTurns);
  }
  if (base.specKey === "rc-beam-shear" && targetMethodKey === "rc-beam-flexure") {
    return carryShearToFlexureFromTurns(base);
  }
  if (base.specKey === "beam" && targetMethodKey === "rc-beam-flexure") {
    return carryBeamToFlexureFromTurns(base);
  }
  return {};
}

/**
 * Values to carry into the target method's bulk form. Memory first —
 * but for a switch to a DIFFERENT method the section comes from the
 * saved result's own inputs (baselineInputs), never an unsaved what-if
 * variation; turns fill any gap the memory does not cover (legacy
 * threads). Unknown pairs return an empty carry.
 */
export function carryForNewCalculation(
  base: CarryBase,
  targetMethodKey: string,
  followupTurns: readonly CarryFollowupTurn[],
  memory?: ThreadMemory | null,
): Record<string, number | string> {
  const fromTurns = carryFromTurns(base, targetMethodKey, followupTurns);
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
  if (base.specKey === "beam" && targetMethodKey === "rc-beam-shear") {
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
  if (base.specKey === "rc-beam-shear" && targetMethodKey === "rc-beam-flexure") {
    const parts: string[] = [];
    if (typeof carry.b === "number") parts.push(`b ${fmt(carry.b)} mm`);
    if (typeof carry.d === "number") parts.push(`d ${fmt(carry.d)} mm`);
    if (typeof carry.As === "number") parts.push(`As ${fmt(carry.As)} mm²`);
    if (parts.length === 0) return null;
    return `Flexure check on this beam — section carried from the shear result (${parts.join(", ")}); fill in what is still missing.`;
  }
  if (base.specKey === "beam" && targetMethodKey === "rc-beam-flexure") {
    if (typeof carry.b !== "number") return null;
    return `Flexure check on this beam — width carried from the section (${fmt(carry.b)} mm); fill in what is still missing.`;
  }
  return null;
}
