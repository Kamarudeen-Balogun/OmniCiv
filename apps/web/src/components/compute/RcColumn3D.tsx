"use client";

import { useMemo } from "react";
import { IsoView } from "./IsoView";
import { extrudePolygon, type IsoFace, type V3 } from "./iso-projection";

/**
 * RcColumn3D — the RC column section behind the N–M interaction diagram
 * (struct.rc_column) as an extruded column segment: a rectangular b×h
 * prism, or a circular column of diameter D. Drawn from the plot payload
 * only.
 *
 * The extrusion is a stated nominal 1 m (the payload carries no column
 * length). No steel cage is drawn — the payload carries no bar data — and
 * the caption says so; this is the concrete section only.
 */
const CONCRETE = "rgb(148,163,184)";
const EXTRUSION_MM = 1000; // 1 m nominal, stated in the caption
const MONO = "JetBrains Mono, monospace";

export function RcColumn3D({
  code = "EC2",
  shape = "rectangular",
  b = null,
  h = null,
  D = null,
  lengthUnit = "mm",
  className,
}: {
  code?: string;
  shape?: string;
  b?: number | null;
  h?: number | null;
  D?: number | null;
  lengthUnit?: string;
  className?: string;
}) {
  const circular = shape === "circular";
  const ok = circular ? D != null && D > 0 : b != null && h != null && b > 0 && h > 0;

  const faces = useMemo<IsoFace[]>(() => {
    if (!ok) return [];
    if (circular) {
      // 24-sided polygon standing in for the circular section.
      const R = D! / 2;
      const poly: [number, number][] = [];
      for (let i = 0; i < 24; i++) {
        const a = (2 * Math.PI * i) / 24;
        poly.push([R * Math.cos(a), R * Math.sin(a)]);
      }
      return extrudePolygon(poly, 0, EXTRUSION_MM, CONCRETE);
    }
    // Rectangular b×h, centred, y up.
    return extrudePolygon(
      [
        [-b! / 2, -h! / 2],
        [b! / 2, -h! / 2],
        [b! / 2, h! / 2],
        [-b! / 2, h! / 2],
      ],
      0,
      EXTRUSION_MM,
      CONCRETE,
    );
  }, [ok, circular, b, h, D]);

  if (!ok) return <p className="text-sm text-muted">No column section dimensions in this result.</p>;

  const dimLabel = circular ? `D = ${D} ${lengthUnit}` : `b × h = ${b} × ${h} ${lengthUnit}`;
  const halfW = circular ? D! / 2 : b! / 2;
  const halfH = circular ? D! / 2 : h! / 2;
  const extra: V3[] = [
    [0, halfH + 60, EXTRUSION_MM],
    [-halfW - 60, 0, EXTRUSION_MM],
  ];

  return (
    <IsoView
      faces={faces}
      ariaLabel={`Reinforced-concrete column section in 3D (${code}): ${dimLabel}`}
      extraPoints={extra}
      className={className}
      footer={
        <>
          Column segment extruded 1 m (stated nominal — the payload carries no column length). Section{" "}
          {dimLabel} from the payload; no steel cage is drawn — the payload carries no bar data. The N–M
          envelope in the 2D figure is the strength of this section.
        </>
      }
    >
      {(toScreen) => {
        const top = toScreen([0, halfH + 60, EXTRUSION_MM]);
        const left = toScreen([-halfW - 60, 0, EXTRUSION_MM]);
        return (
          <g>
            <text x={top.x} y={top.y} textAnchor="middle" fill="var(--text-muted)" fontSize={11} fontFamily={MONO}>
              {dimLabel}
            </text>
            <text
              x={left.x}
              y={left.y}
              textAnchor="middle"
              fill="var(--text-muted)"
              fontSize={11}
              fontFamily={MONO}
              transform={`rotate(-90 ${left.x} ${left.y})`}
            >
              {circular ? `D = ${D}` : `h = ${h}`} {lengthUnit}
            </text>
          </g>
        );
      }}
    </IsoView>
  );
}
