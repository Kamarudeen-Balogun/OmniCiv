import type { WorkedExample } from "@/lib/compute/types";
import { latexToText } from "@/lib/compute/sci-format";

/**
 * On-screen fallback for chat follow-ups (re-run failure 2, 2026-12-02).
 *
 * When the saved-analysis lookup fails ("Analysis not found.") the chat
 * must still answer from the result already on screen — the engine's own
 * numbers are right there in the thread, with their worked steps. This
 * builds a plain-language answer purely from that stored result: the
 * worked step that produced the named result, with its formula,
 * substituted values and citation. Nothing is computed here, nothing is
 * invented, and no number appears that the engine did not produce — the
 * same trust rule as the orchestrator's template fallback, just local.
 * One narrow exception (F2, 2026-12-02): for a simply supported beam
 * under a full-span UDL only, the closed form M_max = wL²/8 is shown
 * alongside the step — but only when the engine's own inputs prove the
 * loading case and the closed form reproduces the engine's value, so
 * the derivation is a restatement of engine data, not a new calculation.
 *
 * Returns null when the question names no result in this example, so the
 * caller can say so honestly instead of answering the wrong question.
 */

function squash(text: string): string {
  // "maximum" and "max" are the same word to a user asking about a result
  // ("how did you get the maximum bending moment?" names the "Max bending
  // moment" result) — normalise both sides so the match does not depend
  // on which spelling the question used.
  return text.toLowerCase().replace(/maximum/g, "max").replace(/minimum/g, "min").replace(/[^a-z0-9]/g, "");
}

/** The headline result this question is about, if it names one. */
function namedResult(question: string, example: WorkedExample) {
  const q = squash(question);
  if (!q) return null;
  let best: WorkedExample["results"][number] | null = null;
  let bestAt = Infinity;
  for (const r of example.results) {
    for (const name of [r.symbol, r.label, r.key]) {
      const needle = squash(name);
      if (needle.length < 2) continue;
      const at = q.indexOf(needle);
      if (at >= 0 && at < bestAt) {
        bestAt = at;
        best = r;
      }
    }
  }
  return best;
}

/** The worked step that produced this result's value, if one is recorded.
 * Label match wins over value match: two steps can share a value (a
 * reaction of 30 kN and a max shear of 30 kN), but only one step carries
 * the result's name. */
function stepFor(result: WorkedExample["results"][number], example: WorkedExample) {
  const label = squash(result.label);
  const byLabel =
    example.steps.find((s) => label && squash(s.label).includes(label)) ??
    example.steps.find((s) => squash(s.label).includes(squash(result.symbol))) ??
    null;
  if (byLabel) return byLabel;
  return (
    example.steps.find(
      (s) => s.value != null && Math.abs(s.value - result.value) <= Math.max(0.01, Math.abs(result.value) * 0.01),
    ) ?? null
  );
}

function fmt(n: number): string {
  return Number(n).toLocaleString("en-US", { maximumFractionDigits: 4 });
}

/**
 * Closed-form derivation M_max = wL²/8, shown ONLY for a simply supported
 * beam under a full-span uniform load — and only when the engine's own
 * inputs prove the case AND the closed form reproduces the engine's
 * value within tolerance. Nothing is computed from thin air: w and L
 * come from the engine's plot, the value is checked against the engine's
 * result, and any other loading (a point load, a couple, a partial UDL,
 * a fixed end) skips this and leaves the step text alone. The 8 m beam
 * with a point load already shows its working in the substituted line,
 * so it never takes this branch.
 *
 * Dual-emission note (2026-12-02): the current engine emits the UDL
 * twice — the legacy `udl` field AND the same band in
 * `distributedLoads[]` (beam.py folds a legacy UDL into `bands`, and the
 * plot carries both). A fresh full-span UDL run therefore always has
 * one distributed-loads band; the first version of this gate rejected
 * on ANY band, which silently disabled the compact form for every fresh
 * run while the Dec-1 stored fixture (which predates the
 * `distributed_loads` plot field) passed. The gate now allows the bands
 * only when every one of them IS the same full-span uniform load the
 * `udl` field describes; anything else (partial, tapered, extra band)
 * still skips the shortcut.
 */
function beamUdlMaxMomentDerivation(
  result: WorkedExample["results"][number],
  example: WorkedExample,
): string | null {
  if (example.provenance?.moduleKey !== "struct.beam_simply_supported") return null;
  if (result.key !== "M_max" && result.symbol !== "M_max") return null;
  const plot = example.plot;
  if (!plot || plot.kind !== "beam_diagram") return null;
  const L = plot.length;
  if (!(L > 0)) return null;
  const udl = plot.udl;
  if (!udl || !(udl.w > 0)) return null;
  if (Math.abs(udl.from) > 1e-9 || Math.abs(udl.to - L) > 1e-9) return null;
  if ((plot.pointLoads?.length ?? 0) > 0) return null;
  if ((plot.appliedMoments?.length ?? 0) > 0) return null;
  // Distributed-load bands: allowed only when every band is exactly the
  // same full-span uniform load the `udl` field describes (see the
  // dual-emission note above) — a partial, tapered or extra band means
  // the loading is not a single full-span UDL and the shortcut is wrong.
  const wTol = Math.max(1e-9, Math.abs(udl.w) * 1e-9);
  const extraBands = (plot.distributedLoads ?? []).filter(
    (b) =>
      Math.abs(b.start) > 1e-9 ||
      Math.abs(b.end - L) > 1e-9 ||
      Math.abs(b.wStart - b.wEnd) > wTol ||
      Math.abs(b.wStart - udl.w) > wTol,
  );
  if (extraBands.length > 0) return null;
  if (plot.supports.length !== 2) return null;
  const kinds = plot.supports.map((s) => s.kind).sort();
  if (kinds[0] !== "pin" || kinds[1] !== "roller") return null;
  const atEnds =
    plot.supports.some((s) => Math.abs(s.position) < 1e-9) &&
    plot.supports.some((s) => Math.abs(s.position - L) < 1e-9);
  if (!atEnds) return null;
  const closed = (udl.w * L * L) / 8;
  if (Math.abs(closed - result.value) > Math.max(0.01, Math.abs(result.value) * 0.01)) return null;
  const unit = result.unit ? ` ${result.unit}` : "";
  return `For a simply supported beam under a full-span uniform load, M_max = wL²/8 = ${fmt(udl.w)}×${fmt(L)}²/8 = ${fmt(closed)}${unit}.`;
}

/**
 * The compact closed-form derivation for this question, if it names the
 * max bending moment of a simply supported beam under a full-span UDL
 * AND the gate in beamUdlMaxMomentDerivation passes. One shared entry
 * point for both the on-screen fallback below and the live follow-up
 * path (followup.ts) — the gate itself lives in exactly one place, and
 * neither caller duplicates it.
 */
export function compactBeamDerivationForQuestion(
  question: string,
  example: WorkedExample,
): string | null {
  const result = namedResult(question, example);
  if (!result) return null;
  return beamUdlMaxMomentDerivation(result, example);
}

export function answerFromOnScreenResult(question: string, example: WorkedExample): string | null {
  const result = namedResult(question, example);
  if (!result) return null;
  const unit = result.unit ? ` ${result.unit}` : "";
  const step = stepFor(result, example);
  const head = `${result.label} is ${fmt(result.value)}${unit} in this calculation.`;
  const derivation = beamUdlMaxMomentDerivation(result, example);
  const provenanceNote =
    `That is the engine's own worked step for this result, shown above — the saved-analysis lookup failed, so this answer is from the result already on screen, not from a re-run.`;
  if (!step) {
    return derivation ? `${head} ${derivation} ${provenanceNote}` : `${head} The worked calculation above shows the result.`;
  }
  // Follow-up answers render as plain paragraphs (no KaTeX), so the
  // formula is flattened to plain text first. Show BOTH the general
  // expression and the substituted numbers: the substituted line alone
  // can be a bare restatement of the answer (the 6 m beam's M_max step
  // reads "M+ = 45 kN·m at x = 3 m" with no working), while the
  // expression alone shows no numbers.
  const expr = step.expression ? latexToText(step.expression) : "";
  const subst = step.substituted ? latexToText(step.substituted) : "";
  const working = expr && subst && expr !== subst ? `${expr}, with ${subst}` : subst || expr;
  const citation = step.citation ? ` (${step.citation})` : "";
  const stepSentence =
    `${head} It comes from ${step.label.toLowerCase()}: ${working} = ${fmt(step.value ?? result.value)}${step.unit ? ` ${step.unit}` : ""}${citation}.`;
  return derivation ? `${stepSentence} ${derivation} ${provenanceNote}` : `${stepSentence} ${provenanceNote}`;
}
