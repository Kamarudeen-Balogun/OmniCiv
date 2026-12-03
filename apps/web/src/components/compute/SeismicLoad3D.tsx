"use client";

import { useMemo } from "react";
import { IsoView } from "./IsoView";
import { axisBox, type IsoFace, type V3 } from "./iso-projection";

/**
 * SeismicLoad3D — the building (struct.seismic_base_shear) as a 3D
 * block at height H on a nominal square footprint of side H/2 (no plan
 * width is an input — stated in the footer). The storey forces are
 * screen-space arrows at their heights, length in proportion to the
 * force; the base shear arrow sits at the ground. Drawn from the plot
 * payload only.
 */
const BUILDING = "rgb(148,163,184)";
const MONO = "JetBrains Mono, monospace";

export function SeismicLoad3D({
  H = 0,
  V = 0,
  T = 0,
  code = "ASCE7",
  storeys = null,
  lengthUnit = "m",
  forceUnit = "kN",
  className,
}: {
  H?: number;
  V?: number;
  T?: number;
  code?: string;
  storeys?: { height: number; force: number }[] | null;
  lengthUnit?: string;
  forceUnit?: string;
  className?: string;
}) {
  const ok = H > 0;
  const side = H / 2;
  const faces = useMemo<IsoFace[]>(() => {
    if (!ok) return [];
    return axisBox([0, 0, 0], [side, H, side], BUILDING);
  }, [ok, side, H]);
  if (!ok) return <p className="text-sm text-muted">No seismic load in this result.</p>;

  const maxF = Math.max(V, ...(storeys ?? []).map((q) => q.force), 1e-9);
  const arrowLen = (f: number) => side * (0.5 + (f / maxF) * 1.1);
  const topAnchor: V3 = [side / 2, H + H * 0.1, side / 2];
  const extra: V3[] = [topAnchor];
  for (const q of storeys ?? []) {
    extra.push([side, q.height, side / 2], [side + arrowLen(q.force), q.height, side / 2]);
  }
  extra.push([side / 2, 0, side / 2], [side / 2 + arrowLen(V) * 1.2, 0, side / 2]);

  return (
    <IsoView
      faces={faces}
      ariaLabel={
        `Building in 3D (${code}): ${H} ${lengthUnit} high on a nominal ${side} ${lengthUnit} ` +
        `square footprint; base shear V = ${V} ${forceUnit}, period T = ${T} s` +
        (storeys ? `; storey forces up to ${maxF} ${forceUnit}.` : ".")
      }
      extraPoints={extra}
      className={className}
      footer={
        <>
          Block on a nominal square footprint of side H/2 = {side} {lengthUnit} — no plan width
          is an input, so the footprint is a display choice, not a result. V = {V} {forceUnit},
          T = {T} s.
        </>
      }
    >
      {(toScreen) => {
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
        const tp = toScreen(topAnchor);
        const baseA = toScreen([side / 2, 0, side / 2] as V3);
        const baseB = toScreen([side / 2 + arrowLen(V) * 1.2, 0, side / 2] as V3);
        return (
          <g>
            {(storeys ?? []).map((q) => {
              const a = toScreen([side, q.height, side / 2] as V3);
              const b = toScreen([side + arrowLen(q.force), q.height, side / 2] as V3);
              return (
                <g key={q.height}>
                  <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="var(--accent)" strokeWidth={1.5} />
                  <polygon points={head(a, b)} fill="var(--accent)" />
                  <text x={b.x + 6} y={b.y + 4} textAnchor="start" fill="var(--text-muted)" stroke="var(--bg)" strokeWidth={3} paintOrder="stroke" fontSize={10} fontFamily={MONO}>
                    {q.force} {forceUnit}
                  </text>
                </g>
              );
            })}
            <line x1={baseA.x} y1={baseA.y} x2={baseB.x} y2={baseB.y} stroke="var(--accent)" strokeWidth={2} />
            <polygon points={head(baseA, baseB)} fill="var(--accent)" />
            <text x={baseB.x + 6} y={baseB.y + 4} textAnchor="start" fill="var(--text-muted)" stroke="var(--bg)" strokeWidth={3} paintOrder="stroke" fontSize={11} fontFamily={MONO}>
              V = {V} {forceUnit}
            </text>
            <text x={tp.x} y={tp.y} textAnchor="middle" fill="var(--text-muted)" stroke="var(--bg)" strokeWidth={3} paintOrder="stroke" fontSize={11} fontFamily={MONO}>
              H = {H} {lengthUnit} · T = {T} s
            </text>
          </g>
        );
      }}
    </IsoView>
  );
}
