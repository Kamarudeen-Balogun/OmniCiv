"use client";

import { useMemo } from "react";
import { IsoView } from "./IsoView";
import { memberBox, type IsoFace, type V3 } from "./iso-projection";

/**
 * ShearTruss3D — the RC shear strut-and-tie truss (struct.rc_beam_shear)
 * extruded across the web width bw: top compression chord and bottom tension
 * chord z apart, inclined concrete struts at θ, vertical link ties. Drawn
 * from the plot payload only. BS 8110 has no strut angle: its diagonals are
 * drawn at 45° as a schematic only, and no angle is labelled (same gate as
 * the 2D truss — `code !== "BS8110"`). ACI is drawn at fixed 45° — its
 * engine V_s term carries d, not z·cot θ, i.e. the 45° truss.
 *
 * The extrusion IS the web width bw (in the payload — no nominal depth
 * here). The beam length is a representative 4 panels (advance z·cot θ per
 * panel where a strut angle exists) — the payload carries no beam length,
 * and the 2D truss is drawn the same way, as a schematic of the model
 * rather than one beam.
 */
const CHORD_TOP = "rgb(71,85,105)";
const CHORD_BOTTOM = "rgb(14,159,110)";
const STRUT = "rgb(31,111,235)";
const TIE = "rgb(14,159,110)";
const MONO = "JetBrains Mono, monospace";
const PANELS = 4;

export function ShearTruss3D({
  code = "EC2",
  shape = "rectangular",
  bw = 300,
  d = 500,
  z = 450,
  thetaDeg = 21.8,
  VRd = 400,
  VEd = 400,
  aswS = 0.8178,
  mode = "links",
  lengthUnit = "mm",
  forceUnit = "kN",
  className,
  // Frame size, forwarded to IsoView (defaults are IsoView's own). The
  // truss is ~6:1 long-to-tall, so the 640×420 default leaves it a small
  // strip in a tall white card — plot-figures passes 640×280 instead.
  width = 640,
  height = 420,
}: {
  code?: string;
  shape?: string;
  bw?: number;
  d?: number;
  z?: number;
  thetaDeg?: number | null;
  VRd?: number | null;
  VEd?: number | null;
  aswS?: number | null;
  mode?: string;
  lengthUnit?: string;
  forceUnit?: string;
  className?: string;
  width?: number;
  height?: number;
}) {
  const theta = thetaDeg != null ? thetaDeg : 45;
  const cot = 1 / Math.tan((theta * Math.PI) / 180);
  const advance = z * cot;
  const length = PANELS * advance;
  // Member sizes (mm): chords read as bars, struts/ties thinner.
  const chordT = Math.max(28, z * 0.08);
  const strutT = Math.max(22, z * 0.055);
  const tieT = Math.max(16, z * 0.04);

  const faces = useMemo<IsoFace[]>(() => {
    const list: IsoFace[] = [];
    const cz = bw / 2; // members centred in the web width
    const chord = (y: number, color: string) =>
      memberBox([0, y, cz], [length, y, cz], [0, 1, 0], chordT, bw, color);
    // Top compression chord (y = 0) and bottom tension chord (y = −z).
    list.push(...chord(0, CHORD_TOP));
    list.push(...chord(-z, CHORD_BOTTOM));
    // Struts: one diagonal per panel, alternating direction (as the 2D
    // truss draws them); ties: vertical links at interior panel joints.
    for (let i = 0; i < PANELS; i++) {
      const x0 = i * advance;
      const x1 = (i + 1) * advance;
      const up = i % 2 === 0;
      const a: V3 = up ? [x0, -z, cz] : [x0, 0, cz];
      const b: V3 = up ? [x1, 0, cz] : [x1, -z, cz];
      // In-plane normal of the diagonal (perpendicular in the xy-plane).
      const dx = b[0] - a[0];
      const dy = b[1] - a[1];
      const n: V3 = [-dy, dx, 0];
      list.push(...memberBox(a, b, n, strutT, bw, STRUT));
      if (i < PANELS - 1) {
        list.push(
          ...memberBox([x1, 0, cz], [x1, -z, cz], [1, 0, 0], tieT, bw, TIE),
        );
      }
    }
    return list;
  }, [length, advance, z, bw, chordT, strutT, tieT]);

  const extra: V3[] = [
    [advance / 2, -z / 2, bw],
    [length + 40, -z / 2, bw / 2],
    [length / 2, 40, bw],
  ];

  return (
    <IsoView
      faces={faces}
      width={width}
      height={height}
      // BS 8110 has no strut angle (the engine ships thetaDeg null), so the
      // aria-label drops the strut-angle clause — and the "strut-and-tie
      // truss" name with it, mirroring the 2D ShearTruss aria-label
      // ("Shear model (BS8110)"). The raw "(BS8110)" code token is the
      // correct code and is left as-is. EC2/ACI keep the angle clause.
      ariaLabel={
        code === "BS8110"
          ? `Shear model in 3D (${code}): shear resistance V_Rd = ${(VRd ?? 0).toFixed(0)} ${forceUnit}`
          : `Shear strut-and-tie truss in 3D (${code}): strut angle θ = ${theta.toFixed(1)}°, shear resistance ${code === "ACI" ? "φV_n" : "V_Rd"} = ${(VRd ?? 0).toFixed(0)} ${forceUnit}`
      }
      extraPoints={extra}
      className={className}
      footer={
        <>
          Extruded across the web width b_w = {bw} {lengthUnit} (in the payload — no nominal depth).{" "}
          {code === "BS8110" ? (
            <>
              A representative {PANELS}-panel length; the payload carries no beam length. Concrete and
              vertical link ties — no strut angle under BS 8110 — lever arm z = {z.toFixed(0)} {lengthUnit},{" "}
            </>
          ) : (
            <>
              A representative {PANELS}-panel length (advance z·cot θ per panel); the payload carries no beam
              length. Struts at θ = {theta.toFixed(1)}°, lever arm z = {z.toFixed(0)} {lengthUnit},{" "}
            </>
          )}
          {code === "ACI" ? "φV_n" : "V_Rd"} = {(VRd ?? 0).toFixed(0)} {forceUnit}
          {mode === "links" && VEd != null ? ` (V_Ed = ${VEd.toFixed(0)} ${forceUnit})` : ""}
          {aswS != null ? `, A_sw/s = ${aswS.toFixed(4)} mm²/mm` : ""} — all engine values.
        </>
      }
    >
      {(toScreen) => {
        const th = toScreen([advance * 0.32, -z * 0.62, bw]);
        const zL = toScreen([length + 40, -z / 2, bw / 2]);
        const bwL = toScreen([length / 2, 40, bw]);
        return (
          <g>
            {/* In-scene θ label — never for BS 8110, which has no strut angle
                (same gate as the 2D truss θ marker). EC2/ACI keep it. */}
            {code !== "BS8110" ? (
              <text x={th.x} y={th.y} fill="rgb(31,111,235)" fontSize={11} fontFamily={MONO}>
                θ = {theta.toFixed(1)}°
              </text>
            ) : null}
            <text
              x={zL.x}
              y={zL.y}
              textAnchor="middle"
              fill="var(--text-muted)"
              fontSize={11}
              fontFamily={MONO}
              transform={`rotate(-90 ${zL.x} ${zL.y})`}
            >
              z = {z.toFixed(0)}
            </text>
            <text x={bwL.x} y={bwL.y} textAnchor="middle" fill="var(--text-muted)" fontSize={11} fontFamily={MONO}>
              b_w = {bw} {lengthUnit}
            </text>
          </g>
        );
      }}
    </IsoView>
  );
}
