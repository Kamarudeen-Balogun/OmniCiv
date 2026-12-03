"use client";

import { useMemo } from "react";
import { IsoView } from "./IsoView";
import { axisBox, extrudePolygon, type IsoFace, type V3 } from "./iso-projection";

/**
 * TensionBar3D — the flat bar (struct.steel_tension) as a 3D block at
 * the nominal length of 3× its width, with the holes as dark cylinders
 * through the thickness at the critical cross-section (mid-length,
 * evenly spaced across the width — the spacing is a display choice,
 * stated in the footer, since it is not an input). Drawn from the plot
 * payload only.
 */
const STEEL = "rgb(148,163,184)";
const HOLE = "rgb(51,65,85)";
const MONO = "JetBrains Mono, monospace";
const N_SIDES = 12;

export function TensionBar3D({
  b = 0,
  t = 0,
  nHoles = 0,
  d0 = 0,
  ANet = 0,
  ntRd = 0,
  governing = "",
  lengthMm = 0,
  lengthUnit = "mm",
  forceUnit = "kN",
  className,
}: {
  b?: number;
  t?: number;
  nHoles?: number;
  d0?: number;
  ANet?: number;
  ntRd?: number;
  governing?: string;
  lengthMm?: number;
  lengthUnit?: string;
  forceUnit?: string;
  className?: string;
}) {
  const ok = b > 0 && t > 0 && lengthMm > 0;
  const faces = useMemo<IsoFace[]>(() => {
    if (!ok) return [];
    // Bar plan in x–y (length × width), thickness along z — so the hole
    // cylinders (rings in x–y, swept along z) run through the thickness.
    const out: IsoFace[] = [...axisBox([0, 0, 0], [lengthMm, b, t], STEEL)];
    for (let i = 0; i < nHoles; i++) {
      const cy = ((i + 0.5) / nHoles) * b;
      const ring: [number, number][] = Array.from({ length: N_SIDES }, (_, j) => {
        const a = (2 * Math.PI * j) / N_SIDES;
        return [lengthMm / 2 + (d0 / 2) * Math.cos(a), cy + (d0 / 2) * Math.sin(a)];
      });
      out.push(...extrudePolygon(ring, -1, t + 1, HOLE));
    }
    return out;
  }, [ok, lengthMm, t, b, nHoles, d0]);
  if (!ok) return <p className="text-sm text-muted">No tension bar in this result.</p>;

  const midAnchor: V3 = [lengthMm / 2, b / 2, t + 90];
  const endAnchor: V3 = [lengthMm + 120, b / 2, t / 2];

  return (
    <IsoView
      faces={faces}
      ariaLabel={
        `Flat bar in tension in 3D: ${lengthMm} ${lengthUnit} long (nominal, 3× the width), ` +
        `${b} mm wide, ${t} mm thick, ${nHoles} holes of ${d0} mm; net area ${ANet} mm², ` +
        `N_t,Rd = ${ntRd} ${forceUnit} (${governing} governs).`
      }
      extraPoints={[midAnchor, endAnchor]}
      className={className}
      footer={
        <>
          Bar drawn at the nominal length of 3× its width ({lengthMm} {lengthUnit}) — bar length
          is not an input — with the holes evenly spaced across the width (hole spacing is not
          an input). A_net = {ANet} mm², N_t,Rd = {ntRd} {forceUnit} ({governing} governs).
        </>
      }
    >
      {(toScreen) => {
        const m = toScreen(midAnchor);
        const e = toScreen(endAnchor);
        return (
          <g>
            <text x={m.x} y={m.y} textAnchor="middle" fill="var(--text-muted)" stroke="var(--bg)" strokeWidth={3} paintOrder="stroke" fontSize={11} fontFamily={MONO}>
              net section · A_net = {ANet} mm²
            </text>
            <text x={e.x} y={e.y} textAnchor="middle" fill="var(--text-muted)" stroke="var(--bg)" strokeWidth={3} paintOrder="stroke" fontSize={11} fontFamily={MONO}>
              N_t,Rd = {ntRd} {forceUnit}
            </text>
          </g>
        );
      }}
    </IsoView>
  );
}
