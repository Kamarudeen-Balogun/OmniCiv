"use client";

import { useState, type ReactNode } from "react";
import type { PlotSpec } from "@/lib/compute/types";
import { plotFigures } from "@/components/compute/plot-figures";
import { DiagramViewToggle, type DiagramView } from "@/components/compute/DiagramViewToggle";

/**
 * LessonFigure — the 2D/3D switch for a lesson's `figure` block
 * (GUARDRAILS.md §9: lessons get the same treatment as analyses). Wraps the
 * lesson's own 2D node (passed as children, in its responsive frame) and
 * shows the plot's 3D sibling behind the switch when the plot has one for
 * this `group`. When there is no 3D sibling (pure charts, the FS curve, a
 * thrust-only earth-pressure run) it renders the 2D node unchanged, with no
 * toggle — so a lesson figure never gains a dead switch.
 *
 * Read-graph checkpoints are NOT wrapped: the student must read the value
 * off the figure the question was written against, so those stay 2D-only.
 *
 * The 3D frame's intrinsic min-width matches the 2D node's (same figure,
 * same width); the literals below are the full class names so Tailwind
 * generates them.
 */
const GROUP_MIN_WIDTH: Record<string, string> = {
  beam: "sm:min-w-[520px]",
  channel: "sm:min-w-[360px]",
  "rc-section": "sm:min-w-[360px]",
  "shear-truss": "sm:min-w-[360px]",
  truss: "sm:min-w-[460px]",
  "rc-interaction": "sm:min-w-[400px]",
  wall: "sm:min-w-[480px]",
  "slope-slices": "sm:min-w-[460px]",
  "consolidation-layer": "sm:min-w-[460px]",
};

export function LessonFigure({
  plot,
  group,
  children,
}: {
  plot: PlotSpec;
  group: string;
  children: ReactNode;
}) {
  const [view, setView] = useState<DiagramView>("2d");
  const threeD = plotFigures(plot).find((f) => f.group === group && f.view === "3d");
  if (!threeD) return <>{children}</>;
  return (
    <div className="space-y-2">
      <DiagramViewToggle view={view} onChange={setView} />
      {view === "2d" ? (
        children
      ) : (
        <div className="overflow-x-auto rounded-md border border-border bg-surface p-3">
          <div className={`min-w-0 ${GROUP_MIN_WIDTH[group] ?? "sm:min-w-[460px]"}`}>
            {threeD.node}
          </div>
        </div>
      )}
    </div>
  );
}
