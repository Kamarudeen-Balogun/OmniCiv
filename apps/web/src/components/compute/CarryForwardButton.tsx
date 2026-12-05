"use client";

import { useState } from "react";

/**
 * H6 carry-forward: a result that can feed the next calculation.
 *
 * The wizard (NewAnalysisWizard) reads localStorage key
 * `omniciv:carried-result` on mount and offers the value on any module
 * whose engine input accepts that (module_key, output_key) pair. This
 * button is the only writer. A carried value is a snapshot, not a live
 * link — the wizard's banner says so, and the engine step states it.
 */
const CARRYABLE: Record<string, string[]> = {
  "geotech.consolidation": ["Sc"],
  "hyd.pipe_flow": ["hf"],
  "hyd.rational_runoff": ["Qp"],
  "struct.rc_beam_flexure": ["A_s_req"],
  "struct.steel_tension": ["N_t_Rd"],
  "struct.pavement_traffic": ["W18"],
  "geotech.bearing_capacity": ["q_allow"],
  "geotech.pile_capacity": ["Qult", "fs", "qb"],
};

export function isCarryable(moduleKey: string, outputKey: string): boolean {
  return (CARRYABLE[moduleKey] ?? []).includes(outputKey);
}

export function CarryForwardButton({
  moduleKey,
  outputKey,
  value,
  unit,
  label,
}: {
  moduleKey: string;
  outputKey: string;
  value: number;
  unit: string;
  label: string;
}) {
  const [carried, setCarried] = useState(false);
  return (
    <button
      type="button"
      onClick={() => {
        try {
          localStorage.setItem(
            "omniciv:carried-result",
            JSON.stringify({ module_key: moduleKey, output_key: outputKey, value, unit, label }),
          );
          setCarried(true);
        } catch {
          // Storage unavailable (private mode, quota) — the button stays
          // usable; the wizard simply shows no carried value.
        }
      }}
      className="mt-1 text-xs font-medium text-primary hover:underline"
      aria-label={`Carry ${label} forward to the next calculation`}
    >
      {carried ? "Carried — use it in a new calculation" : "Carry forward →"}
    </button>
  );
}
