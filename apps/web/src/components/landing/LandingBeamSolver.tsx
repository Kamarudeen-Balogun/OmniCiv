"use client";

import { useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { TryItDemo } from "./TryItDemo";

/**
 * LandingBeamSolver — the "Solve your first beam in 60 seconds" card runs
 * the beam inline, without leaving the page (shutdown re-run improvement,
 * Adaeze: final-year student in Enugu on her phone at a bus stop).
 *
 * The demo itself is the public TryItDemo (same prefilled 8 m beam, same
 * live engine run, same verified 60/60/160/60 result) — this wrapper only
 * decides when it mounts. It stays collapsed until tapped, so the landing
 * page stays light: the demo mounts on first open, not on page load. The
 * /try link stays beside it for the full-page demo.
 */
export function LandingBeamSolver() {
  const [open, setOpen] = useState(false);
  return (
    <div className="w-full">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="btn btn-primary h-11 shrink-0 px-5"
      >
        <Icon name="play" size={16} />
        {open ? "Hide the beam solver" : "Solve it here"}
      </button>
      {open ? (
        <div className="mt-4">
          <TryItDemo />
        </div>
      ) : null}
    </div>
  );
}
