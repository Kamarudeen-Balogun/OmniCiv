"use client";

import { useMemo } from "react";
import { IsoView } from "./IsoView";
import { axisBox, type IsoFace, type V3 } from "./iso-projection";

/**
 * AxialBar3D — the bar (struct.axial_stress) as a 3D square prism: the
 * length is the run's own L (metres) and the square side is √A, the
 * section shape being schematic — the payload carries only the area A,
 * not a shape — and stated as such in the footer. The load arrows are
 * screen-space overlays at the bar ends (outward for tension, inward
 * for compression). Drawn from the plot payload only.
 */
const STEEL = "rgb(148,163,184)";
const MONO = "JetBrains Mono, monospace";

export function AxialBar3D({
  P = 0,
  A = 0,
  L = 0,
  sigma = 0,
  delta = 0,
  sideMm = 0,
  tension = true,
  lengthUnit = "m",
  forceUnit = "kN",
  stressUnit = "MPa",
  className,
}: {
  P?: number;
  A?: number;
  L?: number;
  sigma?: number;
  delta?: number;
  sideMm?: number;
  tension?: boolean;
  lengthUnit?: string;
  forceUnit?: string;
  stressUnit?: string;
  className?: string;
}) {
  const ok = L > 0 && A > 0 && sideMm > 0;
  const Lmm = L * 1000;
  const faces = useMemo<IsoFace[]>(() => {
    if (!ok) return [];
    // Bar along x, square sideMm × sideMm, centred on y = z = 0.
    return axisBox([0, -sideMm / 2, -sideMm / 2], [Lmm, sideMm / 2, sideMm / 2], STEEL);
  }, [ok, Lmm, sideMm]);
  if (!ok) return <p className="text-sm text-muted">No axial bar in this result.</p>;

  const dir = tension ? "tension" : "compression";
  const leftAnchor: V3 = [0, sideMm / 2 + 60, 0];
  const rightAnchor: V3 = [Lmm, sideMm / 2 + 60, 0];
  const midAnchor: V3 = [Lmm / 2, -sideMm / 2 - 90, 0];
  const extra: V3[] = [leftAnchor, rightAnchor, midAnchor];

  return (
    <IsoView
      faces={faces}
      ariaLabel={
        `Axial bar in 3D (${dir}): ${L} ${lengthUnit} long, square ${sideMm} mm on a side ` +
        `(side = √A, schematic — the run supplies only the area A = ${A} mm²), ` +
        `P = ${P} ${forceUnit}, σ = ${sigma} ${stressUnit}, δ = ${delta} mm.`
      }
      extraPoints={extra}
      className={className}
      footer={
        <>
          Square prism, side √A = {sideMm} mm — the section shape is schematic, since the run
          supplies only the area A = {A} mm². Length L = {L} {lengthUnit}; P = {P} {forceUnit},{" "}
          σ = {sigma} {stressUnit}, δ = {delta} mm.
        </>
      }
    >
      {(toScreen) => {
        const l = toScreen(leftAnchor);
        const r = toScreen(rightAnchor);
        const m = toScreen(midAnchor);
        return (
          <g>
            <text x={l.x} y={l.y} textAnchor="middle" fill="var(--text-muted)" stroke="var(--bg)" strokeWidth={3} paintOrder="stroke" fontSize={11} fontFamily={MONO}>
              P = {Math.abs(P)} {forceUnit}
            </text>
            <text x={r.x} y={r.y} textAnchor="middle" fill="var(--text-muted)" stroke="var(--bg)" strokeWidth={3} paintOrder="stroke" fontSize={11} fontFamily={MONO}>
              P = {Math.abs(P)} {forceUnit}
            </text>
            <text x={m.x} y={m.y} textAnchor="middle" fill="var(--text-muted)" stroke="var(--bg)" strokeWidth={3} paintOrder="stroke" fontSize={11} fontFamily={MONO}>
              {dir} · σ = {sigma} {stressUnit} · δ = {delta} mm
            </text>
          </g>
        );
      }}
    </IsoView>
  );
}
