import { TRIAXIAL_EXAMPLE } from "@/lib/compute/triaxial-example";
import type { WorkedExample } from "@/lib/compute/types";
import type { LessonBlock } from "@/lib/data/learn";

/**
 * Interactive lesson checkpoints (Learn step 1).
 *
 * A checkpoint is a small check on the worked calculation the lesson just
 * taught — fill in one value, or pick the formula that computes a step. Every
 * expected value and every formula comes from the engine's own worked example
 * (`TRIAXIAL_EXAMPLE` steps / provenance); nothing here authors a number.
 *
 * Pure functions only — no server-only imports — so both the server render
 * (LessonContent) and the client island (CheckpointBlock) can use them.
 */

/** One checkpoint's saved state, as stored in `lesson_checkpoints`. */
export type CheckpointState = { correct: boolean; attempts: number };

/** A checkpoint block with every engine value resolved — what the client
 *  component renders and checks against. Plain data only (serializable). */
export type CheckpointData =
  | {
      kind: "fill-value";
      key: string;
      label: string;
      expression: string; // first equation of the step, symbolic LaTeX
      symbol: string; // LHS of that equation, e.g. "\\sigma_3'"
      expected: number;
      unit: string | null;
      prompt?: string;
    }
  | {
      kind: "pick-formula";
      key: string;
      label: string;
      choices: string[]; // LaTeX, in deterministic order
      answerIndex: number;
      formulaId: string;
      prompt?: string;
    };

/** Fill-value answers must land within ±1% of the engine step's value. */
export const CHECKPOINT_TOLERANCE = 0.01;

/**
 * Client-side event fired when a checkpoint newly passes. The lesson footer
 * listens for it so its "n of N done" count updates together with the pass,
 * instead of waiting for the server round-trip + router refresh to land (on a
 * slow connection the old count would sit there a pass behind).
 */
export const CHECKPOINT_PASSED_EVENT = "omniciv:checkpoint-passed";
export type CheckpointPassedDetail = { lessonId: string; key: string };
export function notifyCheckpointPassed(lessonId: string, key: string): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent<CheckpointPassedDetail>(CHECKPOINT_PASSED_EVENT, {
      detail: { lessonId, key },
    }),
  );
}

/** The worked example a checkpoint checks against. Only triaxial so far —
 *  extend this map when another course grows checkpoints. */
function exampleByRef(ref: string): WorkedExample | undefined {
  if (ref === "triaxial") return TRIAXIAL_EXAMPLE;
  return undefined;
}

/** First equation of a (possibly multi-equation) step expression. Engine
 *  steps join independent equations with \quad — the checkpoint asks for the
 *  value of the first one, which is the step's `value`. */
export function firstEquation(expression: string): string {
  const first = expression.split(/\\quad|\\qquad/)[0] ?? expression;
  return first.replace(/,\s*$/, "").trim();
}

/** The symbol a fill-value checkpoint asks for: the LHS of its equation. */
export function equationSymbol(expression: string): string {
  return (firstEquation(expression).split("=")[0] ?? "").trim();
}

/** Display unit for a step — the engine stores degrees as "deg". */
export function displayUnit(unit: string | null | undefined): string | null {
  if (!unit) return null;
  return unit === "deg" ? "°" : unit;
}

/** FNV-1a string hash — deterministic ordering without Math.random, so the
 *  server render and the client agree on choice order. */
function hashString(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/**
 * Pick-formula choices: the correct formula plus three distractors taken from
 * steps of the same example that use a *different* formulaId, in a
 * deterministic order keyed by the checkpoint key. Returns null when the
 * example cannot supply three distinct distractors.
 */
function buildChoices(
  example: WorkedExample,
  targetFormulaId: string,
  correctLatex: string,
  key: string,
): { choices: string[]; answerIndex: number } | null {
  const seen = new Set<string>([correctLatex]);
  const distractors: string[] = [];
  const ordered = example.steps
    .map((s, i) => ({ step: s, index: i }))
    .filter(({ step }) => (step.formulaId ?? "") !== targetFormulaId)
    .sort((a, b) => {
      const fa = a.step.formulaId ?? "";
      const fb = b.step.formulaId ?? "";
      if (fa !== fb) return fa < fb ? -1 : 1;
      return a.index - b.index;
    });
  for (const { step } of ordered) {
    if (distractors.length >= 3) break;
    const latex = firstEquation(step.expression);
    if (!latex || seen.has(latex)) continue;
    seen.add(latex);
    distractors.push(latex);
  }
  if (distractors.length < 3) return null;
  const choices = [correctLatex, ...distractors].sort(
    (a, b) => hashString(`${key}|${a}`) - hashString(`${key}|${b}`),
  );
  return { choices, answerIndex: choices.indexOf(correctLatex) };
}

/**
 * Resolve a checkpoint block against its worked example. Returns null when
 * the reference, the step, or the expected value cannot be resolved — the
 * block is then dropped, exactly like an unresolvable figure/worked block.
 */
export function resolveCheckpoint(
  block: Extract<LessonBlock, { kind: "checkpoint" }>,
): CheckpointData | null {
  const example = exampleByRef(block.exampleRef);
  if (!example) return null;
  const step = example.steps[block.stepIndex];
  if (!step) return null;

  if (block.type === "fill-value") {
    if (typeof step.value !== "number") return null;
    return {
      kind: "fill-value",
      key: block.key,
      label: step.label,
      expression: firstEquation(step.expression),
      symbol: equationSymbol(step.expression),
      expected: step.value,
      unit: displayUnit(step.unit),
      prompt: block.prompt,
    };
  }

  const formulaId = block.formulaId ?? step.formulaId ?? undefined;
  const correctLatex = block.formulaLatex ?? firstEquation(step.expression);
  if (!formulaId || !correctLatex) return null;
  const built = buildChoices(example, formulaId, correctLatex, block.key);
  if (!built) return null;
  return {
    kind: "pick-formula",
    key: block.key,
    label: step.label,
    choices: built.choices,
    answerIndex: built.answerIndex,
    formulaId,
    prompt: block.prompt,
  };
}

/** Within ±1% of the engine value (exact match when the expected value is 0).
 *  A 1e-9 epsilon keeps the exact boundary inclusive despite float dust. */
export function checkFillValue(input: number, expected: number): boolean {
  if (!Number.isFinite(input)) return false;
  if (expected === 0) return input === 0;
  return Math.abs(input - expected) <= CHECKPOINT_TOLERANCE * Math.abs(expected) + 1e-9;
}
