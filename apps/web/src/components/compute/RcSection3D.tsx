"use client";

import { useMemo } from "react";
import { IsoView } from "./IsoView";
import { extrudePolygon, memberBox, type IsoFace, type V3 } from "./iso-projection";

/**
 * RcSection3D — the RC flexure section (struct.rc_beam_flexure) extruded
 * into 3D: the concrete prism, the stress block over λx, and the steel bars
 * at d (tension) and d′ (compression). Drawn from the plot payload only.
 *
 * Honesty notes (also in the caption): the payload carries no beam length
 * and no bar layout, so the extrusion is a stated nominal 1 m and the bars
 * are schematic — three tension bars across the web, two compression bars
 * when doubly reinforced. The prism is drawn to the effective depth d (the
 * payload carries no overall depth h). The stress block is an overlay on
 * the front face, not a second solid.
 */
const CONCRETE = "rgb(148,163,184)";
const STEEL_TENSION = "rgb(14,159,110)";
const STEEL_COMPRESSION = "rgb(31,111,235)";
const EXTRUSION_MM = 1000; // 1 m nominal, stated in the caption
const MONO = "JetBrains Mono, monospace";

export function RcSection3D({
  shape = "rectangular",
  code = "EC2",
  b = 300,
  d = 450,
  bf = null,
  hf = null,
  bw = null,
  x = 156.65,
  lambdaX = 125.32,
  z = 387.34,
  dPrime = null,
  AsPrime = null,
  etaFcd = 17,
  Fc = 639.13,
  Fs = 639.13,
  Fsc = null,
  phi = null,
  lengthUnit = "mm",
  forceUnit = "kN",
  className,
}: {
  shape?: string;
  code?: string;
  b?: number;
  d?: number;
  bf?: number | null;
  hf?: number | null;
  bw?: number | null;
  x?: number;
  lambdaX?: number;
  z?: number;
  dPrime?: number | null;
  AsPrime?: number | null;
  etaFcd?: number;
  Fc?: number;
  Fs?: number;
  Fsc?: number | null;
  phi?: number | null;
  lengthUnit?: string;
  stressUnit?: string;
  forceUnit?: string;
  className?: string;
}) {
  const flanged = (shape === "T" || shape === "L") && !!bf && !!hf && !!bw;
  const doubly = !!AsPrime && AsPrime > 0 && dPrime != null;
  // Web span the bars sit in: full width rectangular, the web when flanged
  // (centred for T, flush left for L).
  const webX0 = flanged ? (shape === "L" ? -bf! / 2 : -bw! / 2) : -b / 2;
  const webW = flanged ? bw! : b;

  const faces = useMemo<IsoFace[]>(() => {
    // Section outline in (x, y): y up, top of the section at y = 0.
    const outline: [number, number][] = flanged
      ? shape === "L"
        ? [
            [-bf! / 2, 0], [bf! / 2, 0], [bf! / 2, -hf!],
            [-bf! / 2 + bw!, -hf!], [-bf! / 2 + bw!, -d], [-bf! / 2, -d],
          ]
        : [
            [-bf! / 2, 0], [bf! / 2, 0], [bf! / 2, -hf!],
            [bw! / 2, -hf!], [bw! / 2, -d], [-bw! / 2, -d],
            [-bw! / 2, -hf!], [-bf! / 2, -hf!],
          ]
      : [
          [-b / 2, 0], [b / 2, 0], [b / 2, -d], [-b / 2, -d],
        ];
    const list: IsoFace[] = extrudePolygon(outline, 0, EXTRUSION_MM, CONCRETE);
    // Tension bars along the extrusion at depth d; compression bars at d′.
    const bar = 26;
    [0.25, 0.5, 0.75].forEach((t) => {
      const bx = webX0 + webW * t;
      list.push(
        ...memberBox(
          [bx, -d, 0],
          [bx, -d, EXTRUSION_MM],
          [1, 0, 0],
          bar,
          bar,
          STEEL_TENSION,
        ),
      );
    });
    if (doubly) {
      [0.3, 0.7].forEach((t) => {
        const bx = webX0 + webW * t;
        list.push(
          ...memberBox(
            [bx, -dPrime!, 0],
            [bx, -dPrime!, EXTRUSION_MM],
            [1, 0, 0],
            bar,
            bar,
            STEEL_COMPRESSION,
          ),
        );
      });
    }
    return list;
  }, [flanged, shape, bf, hf, bw, b, d, doubly, dPrime, webX0, webW]);

  // Stress-block region on the front face (z = extrusion), as 2D polygons
  // in model space: flange part, then web part when the block runs deep.
  const stressPolys: [number, number][][] = useMemo(() => {
    if (!flanged) return [[[-b / 2, 0], [b / 2, 0], [b / 2, -lambdaX], [-b / 2, -lambdaX]]];
    if (lambdaX <= hf!) return [[[-bf! / 2, 0], [bf! / 2, 0], [bf! / 2, -lambdaX], [-bf! / 2, -lambdaX]]];
    return [
      [[-bf! / 2, 0], [bf! / 2, 0], [bf! / 2, -hf!], [-bf! / 2, -hf!]],
      [[webX0, -hf!], [webX0 + webW, -hf!], [webX0 + webW, -lambdaX], [webX0, -lambdaX]],
    ];
  }, [flanged, b, bf, hf, lambdaX, webX0, webW]);

  const topW = flanged ? bf! : b;
  const extra: V3[] = [
    [0, 60, EXTRUSION_MM],
    [-topW / 2 - 60, -d / 2, EXTRUSION_MM],
    [topW / 2 + 30, -x, EXTRUSION_MM],
    [0, -lambdaX / 2, EXTRUSION_MM],
  ];

  return (
    <IsoView
      faces={faces}
      ariaLabel={`Reinforced-concrete ${shape} section in 3D (${code}): neutral axis x = ${x.toFixed(1)} mm, lever arm z = ${z.toFixed(0)} mm`}
      extraPoints={extra}
      className={className}
      footer={
        <>
          Extruded 1 m (stated nominal — the payload carries no beam length or bar layout). Prism drawn to
          effective depth d; blue is the stress block over λx = {lambdaX.toFixed(1)} {lengthUnit}; bars are
          schematic, at d (tension, F_s = {Fs.toFixed(0)} {forceUnit}){doubly && Fsc ? ` and d′ (compression, F_sc = ${Fsc.toFixed(0)} ${forceUnit})` : ""}.{" "}
          F_c = {Fc.toFixed(0)} {forceUnit}, z = {z.toFixed(0)} {lengthUnit}
          {code === "ACI" && phi != null ? `, φ = ${phi.toFixed(2)}` : ""} — all engine values.
        </>
      }
    >
      {(toScreen) => {
        const poly = (pts: [number, number][], key: string) => {
          const sp = pts.map(([px, py]) => toScreen([px, py, EXTRUSION_MM]));
          return (
            <polygon
              key={key}
              points={sp.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ")}
              fill="rgb(31,111,235)"
              fillOpacity={0.45}
              stroke="rgb(31,111,235)"
              strokeWidth={1}
            />
          );
        };
        const naA = toScreen([-topW / 2, -x, EXTRUSION_MM]);
        const naB = toScreen([topW / 2, -x, EXTRUSION_MM]);
        const bLabel = toScreen([0, 60, EXTRUSION_MM]);
        const dLabel = toScreen([-topW / 2 - 60, -d / 2, EXTRUSION_MM]);
        const lxLabel = toScreen([0, -lambdaX / 2, EXTRUSION_MM]);
        return (
          <g>
            {stressPolys.map((p, i) => poly(p, `sb-${i}`))}
            <line
              x1={naA.x}
              y1={naA.y}
              x2={naB.x}
              y2={naB.y}
              stroke="rgb(31,111,235)"
              strokeWidth={1.5}
              strokeDasharray="5 3"
            />
            <text x={naB.x + 6} y={naB.y + 3} fill="rgb(31,111,235)" fontSize={11} fontFamily={MONO}>
              N.A.
            </text>
            <text x={bLabel.x} y={bLabel.y} textAnchor="middle" fill="var(--text-muted)" fontSize={11} fontFamily={MONO}>
              b = {topW} {lengthUnit}
            </text>
            <text
              x={dLabel.x}
              y={dLabel.y}
              textAnchor="middle"
              fill="var(--text-muted)"
              fontSize={11}
              fontFamily={MONO}
              transform={`rotate(-90 ${dLabel.x} ${dLabel.y})`}
            >
              d = {d} {lengthUnit}
            </text>
            <text x={lxLabel.x} y={lxLabel.y} textAnchor="middle" fill="rgb(31,111,235)" fontSize={11} fontFamily={MONO}>
              λx
            </text>
          </g>
        );
      }}
    </IsoView>
  );
}
