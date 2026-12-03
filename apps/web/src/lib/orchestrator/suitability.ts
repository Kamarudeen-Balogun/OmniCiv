/**
 * Post-solve suitability for the foundation family — pure, engine-number
 * driven. After a footing solve, the engine's own outputs (bearing
 * pressure vs allowable, required size, utilisation) may point to a
 * different footing suiting better. This module reads those numbers and
 * says so plainly; the orchestrator only narrates it, and the chat offers
 * to switch with the values carried over. Every rule is guidance with the
 * computed numbers cited, never a code rule and never invented:
 *
 *   pad / strip / combined design with utilisation > 1 — the footing
 *     cannot carry the load at the allowable pressure; a raft spreads it.
 *   pad design whose required width exceeds 2500 mm — pads that big
 *     overlap in practice; a raft fits better.
 *   raft design with utilisation > 1 — the raft cannot carry the total
 *     load at the allowable pressure; a pile is the next step.
 *   raft design with utilisation < 0.5 — the raft is far bigger than the
 *     load needs; a pad under the governing column does the job.
 *
 * A `null` return means the solved footing suits as it is — no suggestion.
 * Only design-mode solves carry a suggestion; a check of a given footing
 * is a verdict on that footing, not a selection.
 */

import type { WorkedExample } from "@/lib/compute/types";

export type SuitabilitySuggestion = {
  /** Method key to switch to. */
  target: string;
  /** Plain-words reason, with the engine's numbers cited. */
  message: string;
  /** Values to carry into the target method's form, by the target
   *  method's parameter names. The caller merges them over the target's
   *  defaults; anything the target needs that cannot be carried (the
   *  raft's total load, a pile's soil) stays empty with a hint. */
  carry: Record<string, number | string>;
};

function resultValue(example: WorkedExample, key: string): number | null {
  const r = example.results.find((x) => x.key === key);
  return r && Number.isFinite(r.value) ? r.value : null;
}

function utilisation(example: WorkedExample): number | null {
  // Every footing module reports utilisation under the same key.
  return resultValue(example, "utilisation");
}

export function suitabilitySuggestion(
  methodKey: string,
  example: WorkedExample,
  inputs: Record<string, number | string>,
): SuitabilitySuggestion | null {
  if (example.status !== "ok") return null;
  const u = utilisation(example);
  const qAllow = typeof inputs.q_allow === "number" ? inputs.q_allow : null;
  const fck = typeof inputs.fck === "number" ? inputs.fck : null;
  const fyk = typeof inputs.fyk === "number" ? inputs.fyk : null;
  const d = typeof inputs.d === "number" ? inputs.d : null;
  const shared =
    qAllow != null && fck != null && fyk != null && d != null
      ? { q_allow: qAllow, fck, fyk, d }
      : null;

  if (methodKey === "pad-footing" || methodKey === "strip-footing" || methodKey === "combined-footing") {
    const qApplied = resultValue(example, "q_applied");
    if (u != null && u > 1 && shared) {
      const pressure =
        qApplied != null && qAllow != null
          ? `the bearing pressure is ${qApplied.toFixed(2)} kPa against ${qAllow} kPa allowed`
          : `utilisation is ${u.toFixed(2)}`;
      return {
        target: "raft-foundation",
        message: `With these numbers a ${methodKey === "pad-footing" ? "pad" : methodKey === "strip-footing" ? "strip" : "combined"} footing is too small — ${pressure}. A raft fits this better: one slab under the whole building spreads the load.`,
        carry: shared,
      };
    }
    if (methodKey === "pad-footing" && shared) {
      const b = resultValue(example, "B_prov");
      if (b != null && b > 2500) {
        return {
          target: "raft-foundation",
          message: `With these numbers the pad would need to be ${Math.round(b)} mm wide — pads that big overlap in practice. A raft fits this better: one slab under the whole building.`,
          carry: shared,
        };
      }
    }
    return null;
  }

  if (methodKey === "raft-foundation") {
    const nCol = typeof inputs.N_col === "number" ? inputs.N_col : null;
    if (u != null && u > 1 && nCol != null) {
      return {
        target: "pile-capacity",
        message: `With these numbers even a raft is too small — utilisation is ${u.toFixed(2)}. A pile is the next step: a deep foundation to reach stronger ground.`,
        carry: { Q: nCol },
      };
    }
    if (u != null && u < 0.5 && nCol != null && qAllow != null && fck != null && fyk != null && d != null) {
      return {
        target: "pad-footing",
        message: `With these numbers the raft is far bigger than the load needs — utilisation is only ${u.toFixed(2)}. A pad footing under the governing column does the job.`,
        carry: { N_Ed: nCol, q_allow: qAllow, fck, fyk, d },
      };
    }
    return null;
  }

  return null;
}
