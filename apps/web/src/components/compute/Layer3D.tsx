"use client";

import { useMemo } from "react";
import { IsoView } from "./IsoView";
import { axisBox, type IsoFace, type V3 } from "./iso-projection";

/**
 * Layer3D — the consolidation layer (geotech.consolidation, layer mode) as
 * two blocks side by side: the clay layer before consolidation (height H₀)
 * and after (height H₀ − S_c), under the applied stress increment Δσ′.
 * Drawn from the plot payload only.
 *
 * The plan is a stated nominal 1 m × 1 m (the payload carries no plan
 * dims); the heights H₀ and H₀ − S_c are the engine's.
 */
const BEFORE = "rgb(14,159,110)";
const AFTER = "rgb(31,111,235)";
const LOAD = "rgb(214,69,69)";
const MONO = "JetBrains Mono, monospace";

export function Layer3D({
  H0 = 6,
  Sc = 0.18,
  strain = 3.0,
  sigma0 = 100,
  sigmaF = 220,
  deltaSigma = 120,
  stressUnit = "kPa",
  lengthUnit = "m",
  className,
}: {
  H0?: number | null;
  Sc?: number | null;
  strain?: number | null;
  sigma0?: number | null;
  sigmaF?: number | null;
  deltaSigma?: number | null;
  stressUnit?: string;
  lengthUnit?: string;
  className?: string;
}) {
  const h0 = H0 ?? 0;
  const sc = Sc ?? 0;
  const afterH = Math.max(h0 - sc, 0.05 * h0);
  const ok = h0 > 0;
  const gap = 0.6; // gap between the two blocks, in plan metres

  const faces = useMemo<IsoFace[]>(() => {
    if (!ok) return [];
    return [
      // Before: 1 × 1 m plan, height H₀.
      ...axisBox([0, 0, 0], [1, h0, 1], BEFORE),
      // After: same plan, settled to H₀ − S_c.
      ...axisBox([1 + gap, 0, 0], [2 + gap, afterH, 1], AFTER),
    ];
  }, [ok, h0, afterH, gap]);

  if (!ok) return <p className="text-sm text-muted">No layer thickness in this result.</p>;

  const extra: V3[] = [
    [0.5, h0 + 0.5, 0.5],
    [1.5 + gap, afterH + 0.5, 0.5],
    [0.5, -0.4, 0.5],
    [1.5 + gap, -0.4, 0.5],
  ];

  return (
    <IsoView
      faces={faces}
      ariaLabel={`Clay layer in 3D, before and after primary consolidation. Settlement S_c = ${sc} ${lengthUnit}, vertical strain ${strain != null ? strain : "n/a"} percent.`}
      extraPoints={extra}
      className={className}
      footer={
        <>
          Blocks before and after consolidation — plan 1 m × 1 m (stated nominal; the payload carries no
          plan dims). Heights H₀ = {h0} {lengthUnit} → H₀ − S_c = {afterH.toFixed(3)} {lengthUnit} are the
          engine&apos;s; settlement S_c = {sc} {lengthUnit} (ε_v = {strain != null ? strain : "—"}%), σ′₀ ={" "}
          {sigma0 != null ? sigma0 : "—"} → σ′f = {sigmaF != null ? sigmaF : "—"} {stressUnit} under Δσ′ ={" "}
          {deltaSigma != null ? deltaSigma : "—"} {stressUnit}.
        </>
      }
    >
      {(toScreen) => {
        // Load arrows above each block (three short down-arrows each).
        const arrow = (cx: number, topY: number, key: string) => (
          <g key={key} stroke={LOAD} strokeWidth={1.5} fill={LOAD}>
            {[-0.28, 0, 0.28].map((dx) => {
              const t1 = toScreen([cx + dx, topY + 0.45, 0.5]);
              const t2 = toScreen([cx + dx, topY + 0.08, 0.5]);
              return (
                <g key={dx}>
                  <line x1={t1.x} y1={t1.y} x2={t2.x} y2={t2.y} />
                  <polygon
                    points={`${t2.x},${t2.y} ${t2.x - 3},${t2.y - 6} ${t2.x + 3},${t2.y - 6}`}
                    stroke="none"
                  />
                </g>
              );
            })}
          </g>
        );
        const beforeLabel = toScreen([0.5, -0.4, 0.5]);
        const afterLabel = toScreen([1.5 + gap, -0.4, 0.5]);
        const scTop = toScreen([2 + gap + 0.25, h0, 0.5]);
        const scBot = toScreen([2 + gap + 0.25, afterH, 0.5]);
        return (
          <g>
            {arrow(0.5, h0, "arr-before")}
            {arrow(1.5 + gap, afterH, "arr-after")}
            <text x={beforeLabel.x} y={beforeLabel.y} textAnchor="middle" fill="var(--text-muted)" fontSize={11} fontFamily={MONO}>
              before · H₀ = {h0}
            </text>
            <text x={afterLabel.x} y={afterLabel.y} textAnchor="middle" fill="var(--text-muted)" fontSize={11} fontFamily={MONO}>
              after · H₀ − S_c
            </text>
            <line x1={scTop.x} y1={scTop.y} x2={scBot.x} y2={scBot.y} stroke="rgb(183,121,31)" strokeWidth={1.25} />
            <text x={scBot.x + 5} y={(scTop.y + scBot.y) / 2} fill="rgb(183,121,31)" fontSize={11} fontFamily={MONO}>
              S_c
            </text>
          </g>
        );
      }}
    </IsoView>
  );
}
