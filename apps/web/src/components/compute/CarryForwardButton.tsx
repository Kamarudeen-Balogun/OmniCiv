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
 *
 * The carryable map itself lives in `@/lib/compute/carry-forward`
 * (server-safe): VerifiablePanel is a server component and calls
 * `isCarryable` during render, so the map must NOT live in this
 * "use client" file — a plain function exported from a client module is
 * `undefined` on the server and broke the production build.
 */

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
