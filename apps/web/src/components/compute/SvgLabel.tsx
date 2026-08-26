import type { ReactNode } from "react";

/**
 * SvgLabel — an SVG <text> with an optional subscript or superscript that
 * survives rasterisation to PNG (used by the report export). e.g. base "w",
 * sub "L", tail " (%)" → "w_L (%)" properly typeset; base "D", sup "2" → "D²".
 * The script is shifted by a fraction of the font size and the tail restored to
 * the baseline with an equal, opposite shift, so it works in every SVG renderer
 * (the browser AND the canvas rasteriser) without relying on baseline-shift.
 *
 * Extracted from the Atterberg chart's original `Label` so every compute figure
 * — Mohr, shear envelope, compaction, plasticity — typesets subscripts the same
 * way and no axis title ever shows a literal underscore.
 */
const MONO = "JetBrains Mono, monospace";

export function SvgLabel({
  x,
  y,
  base,
  sub,
  sup,
  tail,
  transform,
  anchor = "middle",
  fill = "var(--text-muted)",
  size = 10,
  weight,
  mono,
  italic,
}: {
  x: number;
  y: number;
  base: string;
  sub?: string;
  sup?: string;
  tail?: string;
  transform?: string;
  anchor?: "start" | "middle" | "end";
  fill?: string;
  size?: number;
  weight?: number;
  mono?: boolean;
  italic?: boolean;
}) {
  const drop = size * 0.3;
  const rise = size * 0.42;
  const script = size * 0.72;

  let after: ReactNode = null;
  if (sub) {
    after = (
      <>
        <tspan dy={drop} style={{ fontSize: script }}>
          {sub}
        </tspan>
        {tail != null ? <tspan dy={-drop}>{tail}</tspan> : null}
      </>
    );
  } else if (sup) {
    after = (
      <>
        <tspan dy={-rise} style={{ fontSize: script }}>
          {sup}
        </tspan>
        {tail != null ? <tspan dy={rise}>{tail}</tspan> : null}
      </>
    );
  } else if (tail != null) {
    after = <tspan>{tail}</tspan>;
  }

  return (
    <text
      x={x}
      y={y}
      transform={transform}
      textAnchor={anchor}
      fill={fill}
      style={{
        fontSize: size,
        fontWeight: weight,
        fontStyle: italic ? "italic" : undefined,
        fontFamily: mono ? MONO : undefined,
      }}
    >
      {base}
      {after}
    </text>
  );
}
