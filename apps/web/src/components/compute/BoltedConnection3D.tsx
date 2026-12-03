"use client";

import { useMemo } from "react";
import { IsoView } from "./IsoView";
import { axisBox, extrudePolygon, type IsoFace, type V3 } from "./iso-projection";

/**
 * BoltedConnection3D — the plate (struct.steel_bolted_connection) as a
 * 3D block (length × width × thickness t) with the bolts as dark
 * cylinders through it, protruding slightly each side so they read as
 * bolts. The layout is the module's own two-lines-of-two assumption.
 * Drawn from the plot payload only.
 */
const PLATE = "rgb(148,163,184)";
const BOLT = "rgb(51,65,85)";
const MONO = "JetBrains Mono, monospace";
const N_SIDES = 12;

export function BoltedConnection3D({
  rows = 0,
  d = 0,
  t = 0,
  b = 0,
  e1 = 0,
  e2 = 0,
  p1 = 0,
  lengthMm = 0,
  fRd = 0,
  governing = "",
  lengthUnit = "mm",
  forceUnit = "kN",
  className,
}: {
  rows?: number;
  d?: number;
  t?: number;
  b?: number;
  e1?: number;
  e2?: number;
  p1?: number;
  lengthMm?: number;
  fRd?: number;
  governing?: string;
  lengthUnit?: string;
  forceUnit?: string;
  className?: string;
}) {
  const ok = lengthMm > 0 && b > 0 && t > 0 && rows >= 1;
  const faces = useMemo<IsoFace[]>(() => {
    if (!ok) return [];
    // Plate plan in x–y (length × width), thickness along z.
    const out: IsoFace[] = [...axisBox([0, 0, 0], [lengthMm, b, t], PLATE)];
    for (let i = 0; i < rows; i++) {
      const cx = e1 + i * p1;
      for (const cy of [e2, b - e2]) {
        const ring: [number, number][] = Array.from({ length: N_SIDES }, (_, j) => {
          const a = (2 * Math.PI * j) / N_SIDES;
          return [cx + (d / 2) * Math.cos(a), cy + (d / 2) * Math.sin(a)];
        });
        out.push(...extrudePolygon(ring, -2, t + 2, BOLT));
      }
    }
    return out;
  }, [ok, lengthMm, b, t, rows, e1, e2, p1, d]);
  if (!ok) return <p className="text-sm text-muted">No bolted connection in this result.</p>;

  const midAnchor: V3 = [lengthMm / 2, b / 2, t + 90];
  const endAnchor: V3 = [lengthMm + 100, b / 2, t / 2];

  return (
    <IsoView
      faces={faces}
      ariaLabel={
        `Bolted connection in 3D: plate ${lengthMm} × ${b} × ${t} ${lengthUnit}, ` +
        `${rows * 2} bolts of ${d} mm in two lines of two; group resistance ${fRd} ${forceUnit} (${governing} governs).`
      }
      extraPoints={[midAnchor, endAnchor]}
      className={className}
      footer={
        <>
          Plate {lengthMm} × {b} × {t} {lengthUnit}; bolts drawn through the plate, protruding
          slightly each side so they read as bolts. F_Rd = {fRd} {forceUnit} ({governing} governs).
        </>
      }
    >
      {(toScreen) => {
        const m = toScreen(midAnchor);
        const e = toScreen(endAnchor);
        return (
          <g>
            <text x={m.x} y={m.y} textAnchor="middle" fill="var(--text-muted)" stroke="var(--bg)" strokeWidth={3} paintOrder="stroke" fontSize={11} fontFamily={MONO}>
              {rows * 2} bolts · d = {d} mm
            </text>
            <text x={e.x} y={e.y} textAnchor="middle" fill="var(--text-muted)" stroke="var(--bg)" strokeWidth={3} paintOrder="stroke" fontSize={11} fontFamily={MONO}>
              F_Rd = {fRd} {forceUnit} ({governing})
            </text>
          </g>
        );
      }}
    </IsoView>
  );
}
