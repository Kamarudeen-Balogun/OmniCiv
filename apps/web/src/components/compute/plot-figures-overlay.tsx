import type { PlotSpec } from "@/lib/compute/types";
import type { PlotFigure } from "./plot-figures";
import { CompactionCurveOverlay } from "./CompactionCurveOverlay";

/**
 * Overlay figures — the companion to `plotFigures` for the Insights tab. Where
 * `plotFigures` maps ONE spec to its figures, `plotFiguresOverlay` maps SEVERAL
 * specs of the same kind onto one shared-axis figure so two-plus analyses of a
 * method can be compared directly. It handles only the kinds whose series share
 * an axis; everything else (and any not-yet-built overlay) returns null, and the
 * page falls back to side-by-side single figures — never a misleading
 * half-overlay. `plotFigures` is left completely untouched.
 */

/** A small, theme-stable palette; the same order is used by the comparison table
 *  so a curve's colour matches its column. */
export const SERIES_COLORS = ["#0f766e", "#b45309", "#4f46e5", "#be123c", "#0369a1", "#7c3aed"];
export const seriesColor = (i: number): string => SERIES_COLORS[i % SERIES_COLORS.length];

/** The plot kinds whose series share an axis and can be sensibly overlaid. */
export const OVERLAY_KINDS: ReadonlySet<PlotSpec["kind"]> = new Set([
  "mohr_circles",
  "shear_envelope",
  "compaction_curve",
  "grading_curve",
  "plasticity_chart",
]);

export type OverlayItem = { label: string; color: string; plot: PlotSpec | null | undefined };

export function plotFiguresOverlay(items: OverlayItem[]): PlotFigure | null {
  const withPlot = items.filter((it): it is OverlayItem & { plot: PlotSpec } => !!it.plot);
  if (withPlot.length < 2) return null;
  const kind = withPlot[0].plot.kind;
  // Every series must share the same kind to overlay on one axis.
  if (!withPlot.every((it) => it.plot.kind === kind)) return null;

  switch (kind) {
    case "compaction_curve": {
      const series = withPlot.map((it) => {
        const p = it.plot as Extract<PlotSpec, { kind: "compaction_curve" }>;
        return { label: it.label, color: it.color, points: p.points, fit: p.fit, peak: p.peak, zav: p.zav };
      });
      const unit = (withPlot[0].plot as Extract<PlotSpec, { kind: "compaction_curve" }>).unit;
      return {
        id: "compaction-overlay",
        title: "Compaction curves — overlay",
        caption: (
          <>
            Every specimen&apos;s fitted curve, measured points, peak (OMC, MDD) and zero-air-voids ceiling on
            shared axes — one colour per analysis (keyed in the comparison below). The higher, left-shifted peak is
            the denser, drier optimum.
          </>
        ),
        node: <CompactionCurveOverlay series={series} unit={unit} />,
      };
    }
    // Other shared-axis kinds fall back to side-by-side single figures until
    // their overlay renderer lands.
    default:
      return null;
  }
}
