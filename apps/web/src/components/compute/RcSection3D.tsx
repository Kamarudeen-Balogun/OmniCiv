"use client";

import { useMemo } from "react";
import { IsoView } from "./IsoView";
import { extrudePolygon, memberBox, type IsoFace, type V3 } from "./iso-projection";
import { rcSectionLabelFitPoints, rcSectionLabels } from "./rc-section-labels";

/**
 * RcSection3D — the RC flexure section (struct.rc_beam_flexure) extruded
 * into 3D: the concrete prism, the stress block over its depth (λx / 0.9x /
 * β₁c by code — EC2 / BS 8110 / ACI), and the steel bars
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
  // Stress-block depth label by code, mirroring the 2D caption
  // (plot-figures.tsx rc_section / rc-section-3d): EC2 λx, BS 8110 0.9x
  // (engine rc_beam_flexure.py: beta = 0.9), ACI β₁c (beta = beta1).
  const blockDepthLabel = code === "BS8110" ? "0.9x" : code === "ACI" ? "β₁c" : "λx";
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
  // The fit must cover every label anchor in every regime — see
  // rcSectionLabelFitPoints (one source of truth, shared with the smoke).
  // The geometry already spans z 0…extrusion, so the fit does not grow;
  // these points only stop a label from clipping at the canvas edge.
  const extra: V3[] = rcSectionLabelFitPoints({ topW, d, x, lambdaX, extrusion: EXTRUSION_MM });

  return (
    <IsoView
      faces={faces}
      ariaLabel={`Reinforced-concrete ${shape} section in 3D (${code}): neutral axis x = ${x.toFixed(1)} mm, lever arm z = ${z.toFixed(0)} mm`}
      extraPoints={extra}
      className={className}
      footer={
        <>
          Extruded 1 m (stated nominal — the payload carries no beam length or bar layout). Prism drawn to
          effective depth d; blue is the stress block over {blockDepthLabel} = {lambdaX.toFixed(1)} {lengthUnit}; bars are
          schematic, at d (tension, F_s = {Fs.toFixed(0)} {forceUnit}){doubly && Fsc ? ` and d′ (compression, F_sc = ${Fsc.toFixed(0)} ${forceUnit})` : ""}.{" "}
          F_c = {Fc.toFixed(0)} {forceUnit}, z = {z.toFixed(0)} {lengthUnit}
          {code === "ACI" && phi != null ? `, φ = ${phi.toFixed(2)}` : ""} — all engine values.
        </>
      }
    >
      {(toScreen, view) => {
        // View-aware labels (rc-section-labels): in the front/iso regime
        // these placements are exactly the old front-face anchors, so the
        // verified default view does not move; in a side or steep view the
        // anchors spread along the extrusion instead of piling up on one
        // screen line.
        const labels = rcSectionLabels(
          toScreen,
          view,
          { topW, d, x, lambdaX, extrusion: EXTRUSION_MM },
          {
            b: `b = ${topW} ${lengthUnit}`,
            d: `d = ${d} ${lengthUnit}`,
            na: "N.A.",
            lx: blockDepthLabel,
          },
        );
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
        // Side regime: the front-face drawings are edge-on and invisible,
        // so the N.A. line and the stress band run along the length
        // instead — the band is the top stress-block depth of the section, full length.
        const naC = toScreen([0, -x, 0]);
        const naD = toScreen([0, -x, EXTRUSION_MM]);
        const band = (
          [
            [0, 0, 0],
            [0, 0, EXTRUSION_MM],
            [0, -lambdaX, EXTRUSION_MM],
            [0, -lambdaX, 0],
          ] as V3[]
        ).map((p) => toScreen(p));
        const naLine = labels.sideOverlays
          ? { x1: naC.x, y1: naC.y, x2: naD.x, y2: naD.y }
          : { x1: naA.x, y1: naA.y, x2: naB.x, y2: naB.y };
        return (
          <g>
            {labels.sideOverlays ? (
              <polygon
                points={band.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ")}
                fill="rgb(31,111,235)"
                fillOpacity={0.45}
                stroke="rgb(31,111,235)"
                strokeWidth={1}
              />
            ) : (
              stressPolys.map((p, i) => poly(p, `sb-${i}`))
            )}
            <line
              x1={naLine.x1}
              y1={naLine.y1}
              x2={naLine.x2}
              y2={naLine.y2}
              stroke="rgb(31,111,235)"
              strokeWidth={1.5}
              strokeDasharray="5 3"
            />
            <text x={labels.na.x} y={labels.na.y} textAnchor={labels.na.anchor} fill="rgb(31,111,235)" stroke="var(--bg)" strokeWidth={3} paintOrder="stroke" fontSize={11} fontFamily={MONO}>
              N.A.
            </text>
            <text x={labels.b.x} y={labels.b.y} textAnchor="middle" fill="var(--text-muted)" stroke="var(--bg)" strokeWidth={3} paintOrder="stroke" fontSize={11} fontFamily={MONO}>
              b = {topW} {lengthUnit}
            </text>
            <text
              x={labels.d.x}
              y={labels.d.y}
              textAnchor="middle"
              fill="var(--text-muted)"
              stroke="var(--bg)"
              strokeWidth={3}
              paintOrder="stroke"
              fontSize={11}
              fontFamily={MONO}
              transform={`rotate(-90 ${labels.d.x} ${labels.d.y})`}
            >
              d = {d} {lengthUnit}
            </text>
            <text x={labels.lx.x} y={labels.lx.y} textAnchor="middle" fill="rgb(31,111,235)" stroke="var(--bg)" strokeWidth={3} paintOrder="stroke" fontSize={11} fontFamily={MONO}>
              {blockDepthLabel}
            </text>
          </g>
        );
      }}
    </IsoView>
  );
}
