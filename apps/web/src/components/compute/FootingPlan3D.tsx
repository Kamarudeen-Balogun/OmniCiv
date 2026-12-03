"use client";

import { useMemo } from "react";
import { IsoView } from "./IsoView";
import { axisBox, type IsoFace, type V3 } from "./iso-projection";

/**
 * FootingPlan3D — the pad footing (struct.pad_footing) as a 3D block: the
 * B×L pad, the column stub rising from it, and the punching perimeter
 * drawn on the top (plan) face, where the 2D FootingPlan shows it.
 * Drawn from the plot payload only (B, L, column, d, h, the code's
 * punching offset/perimeter/width/length/corner radius — all engine
 * values).
 *
 * Honesty notes (also in the caption): the block is drawn to the overall
 * depth h when the payload carries it; when h is null (a run supplied
 * without an overall depth) it falls back to the effective depth d and
 * the footer says so plainly ("the payload carries no overall depth h")
 * — the RcSection3D precedent for the fallback. The column stub rises
 * 1 m, a stated nominal height: the payload carries no column height.
 * No bar layout is drawn: the payload carries no bar data. The punching
 * rectangle is drawn at its computed size even where it leaves the
 * footing edge — the check uses the full computed perimeter, and the
 * caption says so. The one-way shear section at d from the face is drawn
 * in the 2D plan, not here.
 */
const CONCRETE = "rgb(148,163,184)";
const COLUMN = "rgb(100,116,139)";
const STUB_MM = 1000; // 1 m nominal column stub, stated in the caption
const MONO = "JetBrains Mono, monospace";

/**
 * The punching rectangle on the top face (y = 0), centred on the pad:
 * square corners for BS 8110 / ACI, rounded corners of radius r for EC2
 * (sampled arcs, so the outline reads as the rounded rectangle the 2D
 * plan draws). Returns the closed loop in model space.
 */
function punchOutline(B: number, L: number, pw: number, pl: number, r: number): V3[] {
  const cx = B / 2;
  const cz = L / 2;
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

export function FootingPlan3D({
  code = "BS8110",
  B = 0,
  L = 0,
  bc = 0,
  hc = 0,
  d = 0,
  h = null,
  unit = "mm",
  punchOffset = 0,
  punchPerimeter = 0,
  punchCornerRadius = 0,
  punchWidth = 0,
  punchLength = 0,
  className,
}: {
  code?: string;
  B?: number;
  L?: number;
  bc?: number;
  hc?: number;
  d?: number;
  h?: number | null; // overall depth — null when the run did not supply one
  unit?: string;
  punchOffset?: number;
  punchPerimeter?: number;
  punchCornerRadius?: number;
  punchWidth?: number;
  punchLength?: number;
  className?: string;
}) {
  const ok = B > 0 && L > 0 && bc > 0 && hc > 0 && d > 0;
  const hasH = h != null && h > 0;
  // True block thickness: the overall depth h when the payload carries
  // it, else the effective depth d (with the footer disclosure).
  const depth = hasH ? (h as number) : d;
  const hasPunch = punchWidth > 0 && punchLength > 0;
  const codeLabel = code === "BS8110" ? "BS 8110" : code === "ACI" ? "ACI 318" : "EC2";
  const punchSymbol = code === "ACI" ? "b₀" : "u₁";
  const offsetText = code === "EC2" ? "2d" : code === "ACI" ? "d/2" : "1.5d";
  const punchWord =
    code === "EC2" ? "control perimeter" : code === "ACI" ? "critical perimeter" : "punching perimeter";
  const rounded = punchCornerRadius > 0;

  const faces = useMemo<IsoFace[]>(() => {
    if (!ok) return [];
    return [
      // Pad block: top face at y = 0, base at y = −depth (the overall
      // depth h when supplied, else the effective depth d).
      ...axisBox([0, -depth, 0], [B, 0, L], CONCRETE),
      // Column stub, centred on the pad, rising STUB_MM (stated nominal).
      ...axisBox(
        [(B - bc) / 2, 0, (L - hc) / 2],
        [(B + bc) / 2, STUB_MM, (L + hc) / 2],
        COLUMN,
      ),
    ];
  }, [ok, B, L, bc, hc, depth]);

  const outline = useMemo(
    () => (ok && hasPunch ? punchOutline(B, L, punchWidth, punchLength, punchCornerRadius) : []),
    [ok, hasPunch, B, L, punchWidth, punchLength, punchCornerRadius],
  );

  if (!ok) return <p className="text-sm text-muted">No footing plan in this result.</p>;

  // Label anchors (model space): B just beyond the front top edge, the
  // drawn depth just outside the left face, the column above the stub,
  // the punching label above the front edge of the punching rectangle.
  // They join the fit so nothing clips.
  const bAnchor: V3 = [B / 2, 60, L + 120];
  const dAnchor: V3 = [-140, -depth / 2, L / 2];
  const colAnchor: V3 = [B / 2, STUB_MM + 140, L / 2];
  const punchAnchor: V3 = [B / 2, 140, (L + punchLength) / 2];
  const extra: V3[] = [bAnchor, dAnchor, colAnchor, ...(hasPunch ? [punchAnchor] : [])];

  return (
    <IsoView
      faces={faces}
      ariaLabel={
        `Pad footing in 3D (${codeLabel}): ${B} by ${L} ${unit} pad drawn to ` +
        (hasH
          ? `overall depth h = ${h} ${unit} (effective depth d = ${d} ${unit}), `
          : `effective depth ${d} ${unit} — the payload carries no overall depth h, `) +
        `${bc} by ${hc} ${unit} column stub, ` +
        (hasPunch
          ? `${punchWord} ${punchSymbol} = ${punchPerimeter} ${unit} at ${offsetText} from the face` +
            (rounded ? `, rounded corners of radius ${punchCornerRadius} ${unit}` : "") +
            `.`
          : `no punching perimeter in this result.`)
      }
      extraPoints={extra}
      className={className}
      footer={
        <>
          {hasH ? (
            <>
              Block drawn to the overall depth h = {h} {unit} (effective depth d = {d} {unit}).
            </>
          ) : (
            <>
              Block drawn to the effective depth d = {d} {unit} — the payload carries no overall depth h.
            </>
          )}{" "}
          Column stub rises {STUB_MM} {unit} (1 m, stated nominal — the payload carries no column
          height).{" "}
          {hasPunch ? (
            <>
              {punchWord} {punchSymbol} = {punchPerimeter} {unit} at {offsetText} from the column
              face, drawn on the top face
              {rounded ? ` with rounded corners of radius ${punchCornerRadius} ${unit}` : ""}.
            </>
          ) : (
            <>No punching perimeter in this result.</>
          )}{" "}
          No bar layout is drawn — the payload carries no bar data.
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
              B = {B} {unit}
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
