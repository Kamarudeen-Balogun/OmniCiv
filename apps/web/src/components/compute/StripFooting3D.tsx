"use client";

import { useMemo } from "react";
import { IsoView } from "./IsoView";
import { axisBox, type IsoFace, type V3 } from "./iso-projection";

/**
 * StripFooting3D — the continuous strip footing (struct.strip_footing)
 * as a 3D block: the B-wide footing drawn to the overall depth h when
 * the payload carries it (else to the effective depth d, with the
 * disclosure), extruded along a 1 m run, with the wall stub of thickness
 * t rising from it. Drawn from the plot payload only.
 *
 * Honesty notes (also in the caption): the block is 1 m long because the
 * run is analysed per 1 m; the wall stub rises 1 m, a stated nominal
 * height — the payload carries no wall height. No bar layout is drawn:
 * the payload carries no bar data. The one-way shear section at d from
 * the face is drawn in the 2D section, not here.
 */
const CONCRETE = "rgb(148,163,184)";
const WALL = "rgb(100,116,139)";
const STUB_MM = 1000; // 1 m nominal wall stub, stated in the caption
const RUN_MM = 1000; // 1 m run — the analysis unit
const MONO = "JetBrains Mono, monospace";

export function StripFooting3D({
  code = "BS8110",
  B = 0,
  t = 0,
  d = 0,
  h = null,
  unit = "mm",
  qApplied = 0,
  mFace = 0,
  asReq = 0,
  utilisation = 0,
  className,
}: {
  code?: string;
  B?: number;
  t?: number;
  d?: number;
  h?: number | null;
  unit?: string;
  qApplied?: number;
  mFace?: number;
  asReq?: number;
  utilisation?: number;
  className?: string;
}) {
  const ok = B > 0 && t > 0 && d > 0;
  const hasH = h != null && h > 0;
  const depth = hasH ? (h as number) : d;
  const codeLabel = code === "BS8110" ? "BS 8110" : code === "ACI" ? "ACI 318" : "EC2";

  const faces = useMemo<IsoFace[]>(() => {
    if (!ok) return [];
    return [
      // Footing block: top face at y = 0, base at y = −depth, 1 m run.
      ...axisBox([0, -depth, 0], [B, 0, RUN_MM], CONCRETE),
      // Wall stub, centred on the strip, rising STUB_MM (stated nominal).
      ...axisBox([(B - t) / 2, 0, 0], [(B + t) / 2, STUB_MM, RUN_MM], WALL),
    ];
  }, [ok, B, t, depth]);

  if (!ok) return <p className="text-sm text-muted">No strip footing in this result.</p>;

  // B label below the base, centred on the front-bottom edge: it used to sit
  // above the top face (y = 60), where its left end met the vertical h/d
  // label on the left face and the two overlapped at the corner.
  const bAnchor: V3 = [B / 2, -depth - 70, RUN_MM + 120];
  const dAnchor: V3 = [-140, -depth / 2, RUN_MM / 2];
  const wallAnchor: V3 = [B / 2, STUB_MM + 140, RUN_MM / 2];
  const extra: V3[] = [bAnchor, dAnchor, wallAnchor];

  return (
    <IsoView
      faces={faces}
      ariaLabel={
        `Strip footing in 3D (${codeLabel}): ${B} ${unit} wide, 1 m run, drawn to ` +
        (hasH
          ? `overall depth h = ${h} ${unit} (effective depth d = ${d} ${unit}), `
          : `effective depth ${d} ${unit} — the payload carries no overall depth h, `) +
        `wall ${t} ${unit} thick. Applied pressure q = ${qApplied} kPa, face moment M = ${mFace} kN·m/m.`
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
          The block is 1 m long (the run is analysed per 1 m) and the wall stub rises {STUB_MM}{" "}
          {unit} (1 m, stated nominal — the payload carries no wall height). No bar layout is drawn
          — the payload carries no bar data. A_s = {asReq} mm²/m, U = {utilisation}.
        </>
      }
    >
      {(toScreen) => {
        const bLabel = toScreen(bAnchor);
        const dLabel = toScreen(dAnchor);
        const wallLabel = toScreen(wallAnchor);
        return (
          <g>
            <text x={bLabel.x} y={bLabel.y} textAnchor="middle" fill="var(--text-muted)" stroke="var(--bg)" strokeWidth={3} paintOrder="stroke" fontSize={11} fontFamily={MONO}>
              B = {B} {unit} · 1 m run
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
            <text x={wallLabel.x} y={wallLabel.y} textAnchor="middle" fill="var(--text-muted)" stroke="var(--bg)" strokeWidth={3} paintOrder="stroke" fontSize={11} fontFamily={MONO}>
              wall t = {t} {unit}
            </text>
          </g>
        );
      }}
    </IsoView>
  );
}
