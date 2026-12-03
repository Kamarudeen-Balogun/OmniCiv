"use client";

import { useMemo } from "react";
import { IsoView } from "./IsoView";
import { svgTextWidth } from "./SvgWrappedText";
import { axisBox, type IsoFace, type V3 } from "./iso-projection";

/**
 * WindLoad3D — the building (struct.wind_load) as a 3D block: the B×H
 * face, depth along the wind direction (H/(h/d) for EC1; a nominal
 * depth equal to B for ASCE 7, stated in the footer). The windward
 * push and leeward suction are screen-space arrows on the two faces.
 * Drawn from the plot payload only. Model axes: x = depth (wind
 * direction), y = height, z = face width.
 */
const BUILDING = "rgb(148,163,184)";
const MONO = "JetBrains Mono, monospace";

export function WindLoad3D({
  B = 0,
  H = 0,
  depth = 0,
  pWindward = 0,
  pLeeward = 0,
  fWind = 0,
  code = "ASCE7",
  lengthUnit = "m",
  pressureUnit = "kPa",
  forceUnit = "kN",
  className,
}: {
  B?: number;
  H?: number;
  depth?: number;
  pWindward?: number;
  pLeeward?: number;
  fWind?: number;
  code?: string;
  lengthUnit?: string;
  pressureUnit?: string;
  forceUnit?: string;
  className?: string;
}) {
  const ok = B > 0 && H > 0 && depth > 0;
  const faces = useMemo<IsoFace[]>(() => {
    if (!ok) return [];
    return axisBox([0, 0, 0], [depth, H, B], BUILDING);
  }, [ok, depth, H, B]);
  if (!ok) return <p className="text-sm text-muted">No wind load in this result.</p>;

  const midY = H / 2;
  const midZ = B / 2;
  // Arrow anchors: windward face (x = 0) push, leeward face (x = depth) pull.
  const wFrom: V3 = [-depth * 0.45, midY, midZ];
  const wTo: V3 = [0, midY, midZ];
  const lFrom: V3 = [depth, midY, midZ];
  const lTo: V3 = [depth * 1.45, midY, midZ];
  const topAnchor: V3 = [depth / 2, H + H * 0.12, midZ];
  const extra: V3[] = [wFrom, wTo, lFrom, lTo, topAnchor];

  return (
    <IsoView
      faces={faces}
      ariaLabel={
        `Building in 3D (${code}): ${B} × ${H} ${lengthUnit} face, ${depth} ${lengthUnit} deep; ` +
        `windward pressure ${pWindward} ${pressureUnit}, leeward ${pLeeward} ${pressureUnit}, ` +
        `total force F_w = ${fWind} ${forceUnit}.`
      }
      extraPoints={extra}
      className={className}
      footer={
        <>
          Block {depth} {lengthUnit} deep
          {code === "EC1" ? " (H/(h/d) — an input of the run)" : ` — nominal, equal to the face width B (ASCE 7 takes no depth input)`}.
          Windward p_D = {pWindward} {pressureUnit}, leeward p_E = {pLeeward} {pressureUnit},
          F_w = {fWind} {forceUnit}.
        </>
      }
    >
      {(toScreen) => {
        const wf = toScreen(wFrom);
        const wt = toScreen(wTo);
        const lf = toScreen(lFrom);
        const lt = toScreen(lTo);
        const tp = toScreen(topAnchor);
        const head = (a: { x: number; y: number }, b: { x: number; y: number }) => {
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const len = Math.hypot(dx, dy) || 1;
          const ux = dx / len;
          const uy = dy / len;
          const px = -uy;
          const py = ux;
          return `${b.x},${b.y} ${b.x - 10 * ux + 4 * px},${b.y - 10 * uy + 4 * py} ${b.x - 10 * ux - 4 * px},${b.y - 10 * uy - 4 * py}`;
        };
        return (
          <g>
            <line x1={wf.x} y1={wf.y} x2={wt.x} y2={wt.y} stroke="var(--accent)" strokeWidth={1.5} />
            <polygon points={head(wf, wt)} fill="var(--accent)" />
            <line x1={lf.x} y1={lf.y} x2={lt.x} y2={lt.y} stroke="var(--accent)" strokeWidth={1.5} />
            <polygon points={head(lf, lt)} fill="var(--accent)" />
            {/* Pressure labels are anchored to the arrow ends, which sit
                ~2–8 units past the 640-wide viewBox at the default orbit.
                Clamp each label (not the arrow) inside the viewBox. */}
            <text
              x={Math.max(wf.x - 6, svgTextWidth(`p_D = ${pWindward} ${pressureUnit}`, 11) + 4)}
              y={wf.y - 8}
              textAnchor="end"
              fill="var(--text-muted)"
              stroke="var(--bg)"
              strokeWidth={3}
              paintOrder="stroke"
              fontSize={11}
              fontFamily={MONO}
            >
              p_D = {pWindward} {pressureUnit}
            </text>
            <text
              x={Math.min(lt.x + 6, 640 - svgTextWidth(`p_E = ${pLeeward} ${pressureUnit}`, 11) - 4)}
              y={lt.y - 8}
              textAnchor="start"
              fill="var(--text-muted)"
              stroke="var(--bg)"
              strokeWidth={3}
              paintOrder="stroke"
              fontSize={11}
              fontFamily={MONO}
            >
              p_E = {pLeeward} {pressureUnit}
            </text>
            <text x={tp.x} y={tp.y} textAnchor="middle" fill="var(--text-muted)" stroke="var(--bg)" strokeWidth={3} paintOrder="stroke" fontSize={11} fontFamily={MONO}>
              {B} × {H} {lengthUnit} · F_w = {fWind} {forceUnit}
            </text>
          </g>
        );
      }}
    </IsoView>
  );
}
