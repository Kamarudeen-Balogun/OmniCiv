"use client";

import { useMemo } from "react";
import { IsoView } from "./IsoView";
import { memberBox, type IsoFace, type V3 } from "./iso-projection";

/**
 * ShearStirrups3D — the BS 8110 shear model (struct.rc_beam_shear,
 * code = "BS8110") as a steel cage: top compression chord and bottom
 * tension chord (the longitudinal steel) d apart, with closed link
 * frames at spacing s around the section. Drawn from the plot payload
 * only. BS 8110 has no truss — no inclined struts, no strut angle —
 * so the cage is chords + vertical links, nothing diagonal.
 *
 * The spacing IS to scale: the cage runs a representative 4 spacings
 * (length 4s, s from the payload — the input spacing in capacity mode,
 * the display spacing in design mode). The payload carries no beam
 * length, and the footer says so. The concrete itself is not drawn —
 * as with the truss, only the steel the model names is shown.
 */
const CHORD_TOP = "rgb(71,85,105)";
const CHORD_BOTTOM = "rgb(14,159,110)";
const TIE = "rgb(14,159,110)";
const MONO = "JetBrains Mono, monospace";
const SPACINGS = 4;

export function ShearStirrups3D({
  code = "BS8110",
  shape = "rectangular",
  bw = 300,
  d = 450,
  VRd = 247.65,
  VEd = null,
  aswS = 0.785,
  vc = 0.6909,
  Vc = 93.28,
  Vs = 154.37,
  VRdMax = 675,
  s = 200,
  sSource = "input",
  asw = 157,
  sMax = 337.5,
  sExceedsMax = false,
  mode = "capacity",
  lengthUnit = "mm",
  forceUnit = "kN",
  className,
  // Frame size, forwarded to IsoView (defaults are IsoView's own). The
  // cage is ~1.5:1 long-to-tall; plot-figures passes 640×280, the same
  // frame as the truss, so the two shear views sit the same size.
  width = 640,
  height = 420,
}: {
  code?: string;
  shape?: string;
  bw?: number;
  d?: number;
  VRd?: number | null;
  VEd?: number | null;
  aswS?: number | null;
  vc?: number | null;
  Vc?: number | null;
  Vs?: number | null;
  VRdMax?: number | null;
  s?: number | null;
  sSource?: string;
  asw?: number | null;
  sMax?: number;
  sExceedsMax?: boolean;
  mode?: string;
  lengthUnit?: string;
  forceUnit?: string;
  className?: string;
  width?: number;
  height?: number;
}) {
  const spacing = s != null && s > 0 ? s : d * 0.5;
  const length = SPACINGS * spacing;
  // Member sizes (mm): chords read as bars, link legs thinner.
  const chordT = Math.max(28, d * 0.08);
  const tieT = Math.max(16, d * 0.04);

  const faces = useMemo<IsoFace[]>(() => {
    const list: IsoFace[] = [];
    const cz = bw / 2; // members centred in the web width
    const chord = (y: number, color: string) =>
      memberBox([0, y, cz], [length, y, cz], [0, 1, 0], chordT, bw, color);
    // Top compression chord (y = 0) and bottom tension chord (y = −d).
    list.push(...chord(0, CHORD_TOP));
    list.push(...chord(-d, CHORD_BOTTOM));
    // Closed link frames at each spacing: two vertical legs (one per
    // face) and top + bottom legs closing the rectangle around the
    // section. Each leg is a bar of thickness tieT in both directions
    // perpendicular to its run.
    for (let i = 0; i <= SPACINGS; i++) {
      const x = i * spacing;
      // Vertical legs at the two faces (z = 0 and z = bw).
      list.push(...memberBox([x, 0, 0], [x, -d, 0], [1, 0, 0], tieT, tieT, TIE));
      list.push(...memberBox([x, 0, bw], [x, -d, bw], [1, 0, 0], tieT, tieT, TIE));
      // Top and bottom legs closing the frame.
      list.push(...memberBox([x, 0, 0], [x, 0, bw], [1, 0, 0], tieT, tieT, TIE));
      list.push(...memberBox([x, -d, 0], [x, -d, bw], [1, 0, 0], tieT, tieT, TIE));
    }
    return list;
  }, [length, spacing, d, bw, chordT, tieT]);

  const extra: V3[] = [
    [spacing / 2, -d / 2, bw],
    [length + 40, -d / 2, bw / 2],
    [length / 2, 40, bw],
  ];

  return (
    <IsoView
      faces={faces}
      width={width}
      height={height}
      ariaLabel={`Shear stirrups in 3D (BS 8110): links at s = ${spacing.toFixed(0)} ${lengthUnit}, shear resistance V_Rd = ${(VRd ?? 0).toFixed(0)} ${forceUnit}`}
      extraPoints={extra}
      className={className}
      footer={
        <>
          The steel cage — top compression chord and bottom tension chord d = {d.toFixed(0)} {lengthUnit} apart,
          closed links at s = {spacing.toFixed(0)} {lengthUnit}{" "}
          {sSource === "input"
            ? "(as supplied)"
            : `(display: 2-leg H10 links, A_sw = ${asw != null ? asw.toFixed(0) : "?"} mm² — any link size giving the same A_sw/s satisfies the design)`}
          {" "}along a representative {SPACINGS}-spacing length; the payload carries no beam length. No struts
          under BS 8110. V_Rd = {(VRd ?? 0).toFixed(0)} {forceUnit}
          {Vc != null && Vs != null ? ` (V_c ${Vc.toFixed(0)} + V_s ${Vs.toFixed(0)})` : ""}
          {mode === "links" && VEd != null ? ` (V_Ed = ${VEd.toFixed(0)} ${forceUnit})` : ""}
          {aswS != null ? `, A_sw/s = ${aswS.toFixed(4)} mm²/mm` : ""}
          {sExceedsMax ? ` — s exceeds the 0.75d = ${sMax.toFixed(0)} ${lengthUnit} maximum for this link size.` : " — all engine values."}
        </>
      }
    >
      {(toScreen) => {
        // The s label sits mid-depth on the front face of the first bay
        // (inside the cage, clear of the b_w label above the top chord
        // and the d label at the far end — the audit caught an overlap
        // when it sat above the cage next to b_w).
        const sL = toScreen([spacing / 2, -d / 2, bw]);
        const dL = toScreen([length + 40, -d / 2, bw / 2]);
        const bwL = toScreen([length / 2, 40, bw]);
        return (
          <g>
            <text x={sL.x} y={sL.y} textAnchor="middle" fill="rgb(14,159,110)" fontSize={11} fontFamily={MONO}>
              s = {spacing.toFixed(0)} {lengthUnit}
            </text>
            <text
              x={dL.x}
              y={dL.y}
              textAnchor="middle"
              fill="var(--text-muted)"
              fontSize={11}
              fontFamily={MONO}
              transform={`rotate(-90 ${dL.x} ${dL.y})`}
            >
              d = {d.toFixed(0)}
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
