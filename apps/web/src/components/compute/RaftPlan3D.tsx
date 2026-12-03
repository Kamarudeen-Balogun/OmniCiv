"use client";

import { useMemo } from "react";
import { IsoView } from "./IsoView";
import { axisBox, type IsoFace, type V3 } from "./iso-projection";

/**
 * RaftPlan3D — the rigid raft foundation (struct.raft_foundation) as a
 * 3D block: the B×L raft drawn to the overall depth h when the payload
 * carries it (else to the effective depth d, with the disclosure), the
 * governing column stub rising from the loaded corner its edge
 * distances describe, and the punching perimeter on the top face.
 * Drawn from the plot payload only.
 *
 * Honesty notes (also in the caption): the column stub rises 1 m, a
 * stated nominal height — the payload carries no column height. The
 * punching rectangle is the full interior-column perimeter the checks
 * used, drawn at its computed size even where it leaves the raft edge.
 * No other column is drawn: the module carries no column grid. The
 * one-way shear section at d from the face is drawn in the 2D plan,
 * not here.
 */
const CONCRETE = "rgb(148,163,184)";
const COLUMN = "rgb(100,116,139)";
const STUB_MM = 1000; // 1 m nominal column stub, stated in the caption
const MONO = "JetBrains Mono, monospace";

function punchOutline(B: number, L: number, pw: number, pl: number, r: number, cx: number, cz: number): V3[] {
  const hw = pw / 2;
  const hl = pl / 2;
  if (r <= 0) {
    return [
      [cx - hw, 0, cz - hl],
      [cx + hw, 0, cz - hl],
      [cx + hw, 0, cz + hl],
      [cx - hw, 0, cz + hl],
      [cx - hw, 0, cz - hl],
    ];
  }
  const pts: V3[] = [];
  const corners: [number, number, number][] = [
    [cx + hw - r, cz - hl + r, -90],
    [cx + hw - r, cz + hl - r, 0],
    [cx - hw + r, cz + hl - r, 90],
    [cx - hw + r, cz - hl + r, 180],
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

export function RaftPlan3D({
  code = "BS8110",
  B = 0,
  L = 0,
  bc = 0,
  hc = 0,
  d = 0,
  h = null,
  unit = "mm",
  edgeB = 0,
  edgeL = 0,
  punchOffset = 0,
  punchPerimeter = 0,
  punchCornerRadius = 0,
  punchWidth = 0,
  punchLength = 0,
  qMax = 0,
  qMin = 0,
  className,
}: {
  code?: string;
  B?: number;
  L?: number;
  bc?: number;
  hc?: number;
  d?: number;
  h?: number | null;
  unit?: string;
  edgeB?: number;
  edgeL?: number;
  punchOffset?: number;
  punchPerimeter?: number;
  punchCornerRadius?: number;
  punchWidth?: number;
  punchLength?: number;
  qMax?: number;
  qMin?: number;
  className?: string;
}) {
  const ok = B > 0 && L > 0 && bc > 0 && hc > 0 && d > 0;
  const hasH = h != null && h > 0;
  const depth = hasH ? (h as number) : d;
  const hasPunch = punchWidth > 0 && punchLength > 0;
  const codeLabel = code === "BS8110" ? "BS 8110" : code === "ACI" ? "ACI 318" : "EC2";
  const punchSymbol = code === "ACI" ? "b₀" : "u₁";
  const offsetText = code === "EC2" ? "2d" : code === "ACI" ? "d/2" : "1.5d";
  const punchWord =
    code === "EC2" ? "control perimeter" : code === "ACI" ? "critical perimeter" : "punching perimeter";
  const rounded = punchCornerRadius > 0;
  // Column centre in model space: faces edge_B / edge_L from the min corner.
  const colCx = edgeB + bc / 2;
  const colCz = edgeL + hc / 2;

  const faces = useMemo<IsoFace[]>(() => {
    if (!ok) return [];
    return [
      ...axisBox([0, -depth, 0], [B, 0, L], CONCRETE),
      ...axisBox(
        [edgeB, 0, edgeL],
        [edgeB + bc, STUB_MM, edgeL + hc],
        COLUMN,
      ),
    ];
  }, [ok, B, L, bc, hc, depth, edgeB, edgeL]);

  const outline = useMemo(
    () => (ok && hasPunch ? punchOutline(B, L, punchWidth, punchLength, punchCornerRadius, colCx, colCz) : []),
    [ok, hasPunch, B, L, punchWidth, punchLength, punchCornerRadius, colCx, colCz],
  );

  if (!ok) return <p className="text-sm text-muted">No raft plan in this result.</p>;

  const bAnchor: V3 = [B / 2, 60, L + 120];
  const dAnchor: V3 = [-140, -depth / 2, L / 2];
  const colAnchor: V3 = [colCx, STUB_MM + 140, colCz];
  const punchAnchor: V3 = [colCx, 140, colCz + punchLength / 2];
  const extra: V3[] = [bAnchor, dAnchor, colAnchor, ...(hasPunch ? [punchAnchor] : [])];

  return (
    <IsoView
      faces={faces}
      ariaLabel={
        `Raft foundation in 3D (${codeLabel}): ${B} by ${L} ${unit} raft drawn to ` +
        (hasH
          ? `overall depth h = ${h} ${unit} (effective depth d = ${d} ${unit}), `
          : `effective depth ${d} ${unit} — the payload carries no overall depth h, `) +
        `governing column ${bc} by ${hc} ${unit} at the loaded corner, ` +
        (hasPunch
          ? `${punchWord} ${punchSymbol} = ${punchPerimeter} ${unit} at ${offsetText} from the face.`
          : `no punching perimeter in this result.`)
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
          Column stub rises {STUB_MM} {unit} (1 m, stated nominal — the payload carries no column
          height).{" "}
          {hasPunch ? (
            <>
              {punchWord} {punchSymbol} = {punchPerimeter} {unit} at {offsetText} from the column
              face, drawn on the top face
              {rounded ? ` with rounded corners of radius ${punchCornerRadius} ${unit}` : ""}.
              The full interior-column perimeter is drawn even where it leaves the raft edge.
            </>
          ) : (
            <>No punching perimeter in this result.</>
          )}{" "}
          Bearing pressure runs from q_min {qMin} kPa to q_max {qMax} kPa. No other column is drawn
          — the payload carries no column grid.
        </>
      }
    >
      {(toScreen) => {
        const bLabel = toScreen(bAnchor);
        const dLabel = toScreen(dAnchor);
        const colLabel = toScreen(colAnchor);
        const punchLabel = toScreen(punchAnchor);
        const outlinePts = outline.map((p) => toScreen(p));
        return (
          <g>
            {outlinePts.length > 1 ? (
              <polyline
                points={outlinePts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ")}
                fill="none"
                stroke="var(--accent)"
                strokeWidth={1.5}
                strokeDasharray="6 3"
              />
            ) : null}
            <text x={bLabel.x} y={bLabel.y} textAnchor="middle" fill="var(--text-muted)" stroke="var(--bg)" strokeWidth={3} paintOrder="stroke" fontSize={11} fontFamily={MONO}>
              B = {B} {unit} · L = {L} {unit}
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
              column {bc} × {hc}
            </text>
            {hasPunch ? (
              <text x={punchLabel.x} y={punchLabel.y} textAnchor="middle" fill="var(--accent)" stroke="var(--bg)" strokeWidth={3} paintOrder="stroke" fontSize={11} fontFamily={MONO}>
                {punchWord} {punchSymbol} = {punchPerimeter} {unit}
              </text>
            ) : null}
          </g>
        );
      }}
    </IsoView>
  );
}
