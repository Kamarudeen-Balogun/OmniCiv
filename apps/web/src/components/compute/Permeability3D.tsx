"use client";

import { useMemo } from "react";
import { IsoView } from "./IsoView";
import { axisBox, type IsoFace, type V3 } from "./iso-projection";
import { cylinderY } from "./cylinderY";

/**
 * Permeability3D — the head-test apparatus (geotech.permeability) in
 * 3D: the specimen cylinder (equivalent circular diameter of the
 * given area) with the water above it — a head column for the
 * constant-head test, the standpipe for the falling-head test. Model
 * units are mm, heights the engine's. The Hazen mode has no
 * apparatus and no 3D view.
 */
const SPECIMEN = "rgb(183,121,31)";
const WATER = "rgb(31,111,235)";
const BASE = "rgb(148,163,184)";
const MONO = "JetBrains Mono, monospace";

export function Permeability3D({
  mode = "constant_head",
  kMs = 0,
  kCmS = 0,
  band = "",
  lengthMm,
  diameterMm,
  headMm,
  standpipeDiameterMm,
  h1Mm,
  h2Mm,
  lengthUnit = "mm",
  className,
}: {
  mode?: string;
  kMs?: number;
  kCmS?: number;
  band?: string;
  lengthMm?: number | null;
  diameterMm?: number | null;
  headMm?: number | null;
  standpipeDiameterMm?: number | null;
  h1Mm?: number | null;
  h2Mm?: number | null;
  lengthUnit?: string;
  className?: string;
}) {
  const L = lengthMm ?? 0;
  const d = diameterMm ?? 0;
  const headTop = mode === "falling_head" ? (h1Mm ?? 0) : (headMm ?? 0);
  const ok = mode !== "hazen" && L > 0 && d > 0 && headTop > 0;
  const r = d / 2;
  const sr = (standpipeDiameterMm ?? 0) / 2;

  const faces = useMemo<IsoFace[]>(() => {
    if (!ok) return [];
    const out: IsoFace[] = [
      // Base plate under the specimen.
      ...axisBox([-r - 8, -6, -r - 8], [r + 8, 0, r + 8], BASE),
      // Specimen cylinder, y 0 → L.
      ...cylinderY(0, 0, L, r, 0, SPECIMEN),
    ];
    if (mode === "falling_head" && sr > 0) {
      // Standpipe cylinder above the specimen, y L → L + h1.
      out.push(...cylinderY(0, L, L + headTop, sr, 0, WATER));
    } else {
      // Constant head: the head column above the specimen, same bore.
      out.push(...cylinderY(0, L, L + headTop, r, 0, WATER));
    }
    return out;
  }, [ok, L, r, sr, headTop, mode]);

  if (!ok) return <p className="text-sm text-muted">No test apparatus in this result — the Hazen estimate has no 3D view.</p>;

  const topY = L + headTop;
  const extra: V3[] = [
    [0, topY + 30, 0],
    [0, -30, 0],
    [r + 40, L / 2, 0],
  ];

  return (
    <IsoView
      faces={faces}
      ariaLabel={
        mode === "constant_head"
          ? `Constant-head apparatus in 3D: specimen ${L} mm long, diameter ${d} mm, head ${headMm} mm; k = ${kMs} m/s — ${band}.`
          : `Falling-head apparatus in 3D: specimen ${L} mm long, diameter ${d} mm, standpipe diameter ${standpipeDiameterMm} mm, head falling ${h1Mm} to ${h2Mm} mm; k = ${kMs} m/s — ${band}.`
      }
      extraPoints={extra}
      className={className}
      footer={
        <>
          Specimen ⌀ {d} {lengthUnit} × L = {L} {lengthUnit}
          {mode === "falling_head" ? (
            <>; standpipe ⌀ {standpipeDiameterMm} {lengthUnit}, head {h1Mm} → {h2Mm} {lengthUnit}</>
          ) : (
            <>; head h = {headMm} {lengthUnit}</>
          )}
          ; k = {kCmS} cm/s ({kMs} m/s) — {band}. Heights are the engine&apos;s; the
          base plate is a display aid. Drag to orbit, or use Front / Iso / Top / Side.
        </>
      }
    >
      {(toScreen) => {
        const top = toScreen([0, topY + 30, 0]);
        const bot = toScreen([0, -30, 0]);
        const mid = toScreen([r + 40, L / 2, 0]);
        return (
          <g>
            <text x={top.x} y={top.y} textAnchor="middle" fill="var(--text-muted)" stroke="var(--bg)" strokeWidth={3} paintOrder="stroke" fontSize={11} fontFamily={MONO}>
              {mode === "falling_head" ? `h1 = ${h1Mm} mm` : `h = ${headMm} mm`}
            </text>
            <text x={bot.x} y={bot.y} textAnchor="middle" fill="var(--text-muted)" stroke="var(--bg)" strokeWidth={3} paintOrder="stroke" fontSize={11} fontFamily={MONO}>
              k = {kCmS} cm/s
            </text>
            <text x={mid.x} y={mid.y} textAnchor="middle" fill="var(--text-muted)" stroke="var(--bg)" strokeWidth={3} paintOrder="stroke" fontSize={11} fontFamily={MONO}>
              L = {L} mm
            </text>
          </g>
        );
      }}
    </IsoView>
  );
}
