"use client";

import { useState } from "react";
import type { PlotFigure } from "./plot-figures";
import { PlotFrame } from "./PlotFrame";
import { DiagramViewToggle, type DiagramView } from "./DiagramViewToggle";

/**
 * FigureGroup — one figure group, one frame. A group is the 2D figure(s)
 * and the 3D sibling of a single PlotSpec (see `groupFigures` in
 * plot-figures.tsx): the toggle above the frame switches between them, and
 * only the active view renders — the page gets shorter, not longer
 * (GUARDRAILS.md §9). Default 2D.
 *
 * Groups without a 3D figure (pure charts, flat plans, the earth-pressure
 * diagram) render exactly as before — one PlotFrame per figure, no toggle.
 * The frame case keeps its four 2D variants: with 2D active, a second row
 * of variant buttons (Elevation | Moment | Shear | Deflection) picks which
 * one shows; 3D shows the Frame3DView.
 *
 * Display-only: exports render `plotFigures()` directly and still get both
 * views — this component never gates what an export sees. PlotFrame's
 * download gives you the view you see.
 */
export function FigureGroup({ figures }: { figures: PlotFigure[] }) {
  const threeD = figures.find((f) => f.view === "3d");
  const twoD = figures.filter((f) => f.view !== "3d");
  const [view, setView] = useState<DiagramView>("2d");
  const [variant, setVariant] = useState(0);

  if (!threeD) {
    return (
      <>
        {figures.map((f) => (
          <PlotFrame key={f.id} wide={f.wide} title={f.title} caption={f.caption}>
            {f.node}
          </PlotFrame>
        ))}
      </>
    );
  }

  const active = view === "3d" ? threeD : twoD[Math.min(variant, twoD.length - 1)];
  return (
    <div className="min-w-0">
      <div className="mb-2 flex flex-wrap items-center gap-2 print:hidden">
        <DiagramViewToggle view={view} onChange={setView} />
        {view === "2d" && twoD.length > 1 ? (
          <span className="flex flex-wrap gap-1" role="group" aria-label="2D diagram">
            {twoD.map((f, i) => (
              <button
                key={f.id}
                type="button"
                className={`btn h-11 ${variant === i ? "btn-primary" : "btn-ghost"}`}
                aria-pressed={variant === i}
                onClick={() => setVariant(i)}
              >
                {f.variantLabel ?? f.title}
              </button>
            ))}
          </span>
        ) : null}
      </div>
      <PlotFrame key={active.id} wide={active.wide} title={active.title} caption={active.caption}>
        {active.node}
      </PlotFrame>
    </div>
  );
}
