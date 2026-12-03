"use client";

import { useMemo } from "react";
import { IsoView } from "./IsoView";
import { axisBox, type IsoFace, type V3 } from "./iso-projection";

/**
 * CombinedFooting3D — the combined footing (struct.combined_footing)
 * as a 3D block: the trapezoidal (or rectangular) prism drawn to the
 * overall depth h when the payload carries it (else to the effective
 * depth d, with the disclosure), with the two column stubs rising from
 * it and the punching perimeters on the top face. Drawn from the plot
 * payload only.
 *
 * Honesty notes (also in the caption): each column stub rises 1 m, a
 * stated nominal height — the payload carries no column height. The
 * punching rectangles are drawn at their clipped sizes where they run
 * past the ends, exactly as the checks used. The one-way shear sections
 * and the moment diagram are drawn in the 2D plan, not here.
 */
const CONCRETE = "rgb(148,163,184)";
const COLUMN = "rgb(100,116,139)";
const STUB_MM = 1000; // 1 m nominal column stub, stated in the caption
const MONO = "JetBrains Mono, monospace";

function norm3(v: V3): V3 {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
}

/**
 * A vertical prism whose footprint is the (x, z) polygon, from y = y0
 * to y = y1. Side normals are fixed to point away from the footprint
 * centroid, so the winding of the input polygon does not matter.
 */
function prismY(poly: [number, number][], y0: number, y1: number, color: string): IsoFace[] {
  const cx = poly.reduce((s, p) => s + p[0], 0) / poly.length;
  const cz = poly.reduce((s, p) => s + p[1], 0) / poly.length;
  const top: V3[] = poly.map(([x, z]) => [x, y1, z]);
  const bot: V3[] = poly.map(([x, z]) => [x, y0, z]);
  const faces: IsoFace[] = [
    { pts: top, normal: [0, 1, 0], color, member: -1 },
    { pts: [...bot].reverse(), normal: [0, -1, 0], color, member: -1 },
  ];
  for (let i = 0; i < poly.length; i++) {
    const [x1, z1] = poly[i];
    const [x2, z2] = poly[(i + 1) % poly.length];
    const mx = (x1 + x2) / 2;
    const mz = (z1 + z2) / 2;
    let n: V3 = norm3([z2 - z1, 0, -(x2 - x1)]);
    if (n[0] * (cx - mx) + n[2] * (cz - mz) > 0) n = [-n[0], -n[1], -n[2]];
    faces.push({
      pts: [
        [x1, y0, z1],
        [x2, y0, z2],
        [x2, y1, z2],
        [x1, y1, z1],
      ],
      normal: n,
      color,
      member: -1,
    });
  }
  return faces;
}

function punchOutline(cx: number, cz: number, x0: number, x1: number, lp: number, r: number): V3[] {
  const z0 = cz - lp / 2;
  const z1 = cz + lp / 2;
  if (r <= 0) {
    return [
      [x0, 0, z0],
      [x1, 0, z0],
      [x1, 0, z1],
      [x0, 0, z1],
      [x0, 0, z0],
    ];
  }
  const pts: V3[] = [];
  const corners: [number, number, number][] = [
    [x1 - r, z0 + r, -90],
    [x1 - r, z1 - r, 0],
    [x0 + r, z1 - r, 90],
    [x0 + r, z0 + r, 180],
  ];
  for (const [ccx, ccz, a0] of corners) {
    for (let i = 0; i <= 4; i++) {
      const a = ((a0 + i * 22.5) * Math.PI) / 180;
      pts.push([ccx + r * Math.cos(a), 0, ccz + r * Math.sin(a)]);
    }
  }
  pts.push(pts[0]);
  return pts;
}

export type CombinedColumn3D = {
  cx: number;
  bc: number;
  hc: number;
  N: number;
  punchOffset: number;
  punchPerimeter: number;
  punchCornerRadius: number;
  punchWidth: number;
  punchLength: number;
  punchX0: number;
  punchX1: number;
  punchClipped: boolean;
};

export function CombinedFooting3D({
  code = "BS8110",
  shape = "rectangular",
  B = 0,
  L = 0,
  B1 = 0,
  B2 = 0,
  d = 0,
  h = null,
  unit = "mm",
  columns = [],
  qApplied = 0,
  utilisation = 0,
  className,
}: {
  code?: string;
  shape?: string;
  B?: number;
  L?: number;
  B1?: number;
  B2?: number;
  d?: number;
  h?: number | null;
  unit?: string;
  columns?: CombinedColumn3D[];
  qApplied?: number;
  utilisation?: number;
  className?: string;
}) {
  const ok = L > 0 && B1 > 0 && B2 > 0 && columns.length >= 2;
  const hasH = h != null && h > 0;
  const depth = hasH ? (h as number) : d;
  const codeLabel = code === "BS8110" ? "BS 8110" : code === "ACI" ? "ACI 318" : "EC2";
  const punchSymbol = code === "ACI" ? "b₀" : "u₁";
  const offsetText = code === "EC2" ? "2d" : code === "ACI" ? "d/2" : "1.5d";
  const punchWord =
    code === "EC2" ? "control perimeter" : code === "ACI" ? "critical perimeter" : "punching perimeter";
  const widthAt = (x: number) => B1 + ((B2 - B1) * x) / L;

  const faces = useMemo<IsoFace[]>(() => {
    if (!ok) return [];
    const prism = prismY(
      [
        [0, 0],
        [L, 0],
        [L, B2],
        [0, B1],
      ],
      -depth,
      0,
      CONCRETE,
    );
    const stubs = columns.flatMap((c) =>
      axisBox(
        [c.cx - c.hc / 2, 0, widthAt(c.cx) / 2 - c.bc / 2],
        [c.cx + c.hc / 2, STUB_MM, widthAt(c.cx) / 2 + c.bc / 2],
        COLUMN,
      ),
    );
    return [...prism, ...stubs];
  }, [ok, L, B1, B2, depth, columns]);

  const outlines = useMemo(
    () =>
      ok
        ? columns.map((c) =>
            punchOutline(c.cx, widthAt(c.cx) / 2, c.punchX0, c.punchX1, c.punchLength, c.punchCornerRadius),
          )
        : [],
    [ok, columns],
  );

  if (!ok) return <p className="text-sm text-muted">No combined footing in this result.</p>;

  const lAnchor: V3 = [L / 2, 60, Math.max(B1, B2) + 120];
  const dAnchor: V3 = [-140, -depth / 2, Math.max(B1, B2) / 2];
  const colAnchor: V3 = [columns[1].cx, STUB_MM + 140, widthAt(columns[1].cx) / 2];
  const extra: V3[] = [lAnchor, dAnchor, colAnchor];

  return (
    <IsoView
      faces={faces}
      ariaLabel={
        `Combined footing in 3D (${codeLabel}, ${shape}): ${B1} to ${B2} ${unit} wide, ${L} ${unit} long, drawn to ` +
        (hasH
          ? `overall depth h = ${h} ${unit} (effective depth d = ${d} ${unit}), `
          : `effective depth ${d} ${unit} — the payload carries no overall depth h, `) +
        `two column stubs, punching perimeters on the top face. Applied pressure q = ${qApplied} kPa.`
      }
      extraPoints={extra}
      className={className}
      footer={
        <>
          {hasH ? (
            <>Block drawn to the overall depth h = {h} {unit} (effective depth d = {d} {unit}).</>
          ) : (
            <>Block drawn to the effective depth d = {d} {unit} — the payload carries no overall depth h.</>
          )}{" "}
          Column stubs rise {STUB_MM} {unit} (1 m, stated nominal — the payload carries no column
          height). The {punchWord} ({punchSymbol}) at {offsetText} from each column face is drawn
          on the top face at its clipped size where it runs past an end. U = {utilisation}.
        </>
      }
    >
      {(toScreen) => {
        const lLabel = toScreen(lAnchor);
        const dLabel = toScreen(dAnchor);
        const colLabel = toScreen(colAnchor);
        return (
          <g>
            {outlines.map((outline, i) => {
              const pts = outline.map((p) => toScreen(p));
              return (
                <polyline
                  key={i}
                  points={pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ")}
                  fill="none"
                  stroke="var(--accent)"
                  strokeWidth={1.5}
                  strokeDasharray="6 3"
                />
              );
            })}
            <text x={lLabel.x} y={lLabel.y} textAnchor="middle" fill="var(--text-muted)" stroke="var(--bg)" strokeWidth={3} paintOrder="stroke" fontSize={11} fontFamily={MONO}>
              L = {L} {unit} · {B1} → {B2} {unit}
            </text>
            <text
              x={dLabel.x}
              y={dLabel.y}
              textAnchor="middle"
              fill="var(--text-muted)"
              stroke="var(--bg)"
              strokeWidth={3}
              paintOrder="stroke"
              fontSize={11}
              fontFamily={MONO}
              transform={`rotate(-90 ${dLabel.x} ${dLabel.y})`}
            >
              {hasH ? `h = ${h} ${unit}` : `d = ${d} ${unit}`}
            </text>
            <text x={colLabel.x} y={colLabel.y} textAnchor="middle" fill="var(--text-muted)" stroke="var(--bg)" strokeWidth={3} paintOrder="stroke" fontSize={11} fontFamily={MONO}>
              N2 {columns[1].N} kN
            </text>
          </g>
        );
      }}
    </IsoView>
  );
}
