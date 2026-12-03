"use client";

import { useMemo } from "react";
import { IsoView } from "./IsoView";
import { svgTextWidth } from "./SvgWrappedText";
import { cylinderX, frustumX } from "./cylinderX";
import type { IsoFace, V3 } from "./iso-projection";

/**
 * Venturi3D — the Venturi meter (hyd.venturi_meter) in 3D: the upstream
 * pipe, the contraction cone, the throat and the diffuser as one
 * horizontal run. Diameters are to scale in model metres; the segment
 * lengths are nominal (the module carries no cone lengths), stated in the
 * footer. The head difference Δh reads off the 2D view's standpipes —
 * the 3D view shows the meter's geometry. Drawn from the plot payload
 * only.
 */
const PIPE = "rgb(148,163,184)";
const THROAT = "rgb(31,111,235)";
const MONO = "JetBrains Mono, monospace";

export function Venturi3D({
  D1 = 0.3,
  D2 = 0.15,
  Q = 0.1,
  V1 = 1.4147,
  V2 = 5.6588,
  dp = 15.01,
  dh = 1.53,
  lengthUnit = "m",
  velocityUnit = "m/s",
  pressureUnit = "kPa",
  className,
}: {
  D1?: number;
  D2?: number;
  Q?: number;
  A1?: number;
  A2?: number;
  V1?: number;
  V2?: number;
  dp?: number;
  dh?: number;
  lengthUnit?: string;
  velocityUnit?: string;
  pressureUnit?: string;
  className?: string;
}) {
  // Nominal segment lengths (m) — the module carries no cone lengths.
  const L_UP = 0.45;
  const L_CONE = 0.35;
  const L_THROAT = 0.3;
  const L_DIFF = 0.4;
  const L_DOWN = 0.45;
  const x0 = 0;
  const x1 = L_UP;
  const x2 = x1 + L_CONE;
  const x3 = x2 + L_THROAT;
  const x4 = x3 + L_DIFF;
  const x5 = x4 + L_DOWN;
  const r1 = D1 / 2;
  const r2 = D2 / 2;

  const faces = useMemo<IsoFace[]>(() => {
    return [
      ...cylinderX(x0, x1, r1, 0, 0, PIPE),
      ...frustumX(x1, x2, r1, r2, 0, 0, PIPE),
      ...cylinderX(x2, x3, r2, 0, 0, THROAT),
      ...frustumX(x3, x4, r2, r1, 0, 0, PIPE),
      ...cylinderX(x4, x5, r1, 0, 0, PIPE),
    ];
  }, [r1, r2]);

  const extra: V3[] = [
    [x0, r1 + 0.25, 0],
    [x5, r1 + 0.25, 0],
    [(x2 + x3) / 2, r2 + 0.25, 0],
    [x0, -r1 - 0.25, 0],
  ];

  return (
    <IsoView
      faces={faces}
      ariaLabel={`Venturi meter in 3D: ${D1} ${lengthUnit} pipe narrowing to a ${D2} ${lengthUnit} throat, discharge ${Q} m³/s, throat velocity ${V2} ${velocityUnit}, pressure drop ${dp} ${pressureUnit}, head difference ${dh} ${lengthUnit}`}
      extraPoints={extra}
      className={className}
      footer={
        <>
          Diameters to scale; segment lengths nominal (the module carries no cone lengths). The throat
          is the blue section. The head difference Δh = {dh} {lengthUnit} reads off the 2D
          view&apos;s standpipes.
        </>
      }
    >
      {(toScreen) => {
        const up = toScreen([x0, r1 + 0.25, 0]);
        const th = toScreen([(x2 + x3) / 2, r2 + 0.25, 0]);
        const down = toScreen([x5, r1 + 0.25, 0]);
        // Middle-anchored labels drift with the orbit; the upstream one sat
        // 5.6 past the left edge. Clamp each anchor so the whole label
        // stays inside the 640-wide viewBox.
        const clampX = (x: number, text: string) => {
          const half = svgTextWidth(text, 11) / 2;
          return Math.max(half + 4, Math.min(x, 640 - half - 4));
        };
        const upLabel = `D₁ = ${D1} ${lengthUnit} · V₁ = ${V1} ${velocityUnit}`;
        const thLabel = `D₂ = ${D2} ${lengthUnit} · V₂ = ${V2} ${velocityUnit}`;
        const downLabel = `Δp = ${dp} ${pressureUnit}`;
        return (
          <g>
            <text x={clampX(up.x, upLabel)} y={up.y} textAnchor="middle" fill="var(--text-muted)" fontSize={11} fontFamily={MONO}>
              {upLabel}
            </text>
            <text x={clampX(th.x, thLabel)} y={th.y} textAnchor="middle" fill="var(--text-muted)" fontSize={11} fontFamily={MONO}>
              {thLabel}
            </text>
            <text x={clampX(down.x, downLabel)} y={down.y} textAnchor="middle" fill="var(--text-muted)" fontSize={11} fontFamily={MONO}>
              {downLabel}
            </text>
          </g>
        );
      }}
    </IsoView>
  );
}
