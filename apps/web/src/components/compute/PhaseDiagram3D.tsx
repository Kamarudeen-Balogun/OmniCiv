"use client";

import { useMemo } from "react";
import { IsoView } from "./IsoView";
import { axisBox, type IsoFace, type V3 } from "./iso-projection";

/**
 * PhaseDiagram3D — the three-phase diagram (geotech.phase_relationships)
 * in 3D: the volume column (solids, water, air stacked) beside the
 * mass column (solids, water), each block 1 × 1 m in plan (stated
 * nominal — the payload carries relative volumes and masses, not
 * plan dims) and its height the engine's relative volume or mass
 * (V_s = 1, M_s = 1). No air block is drawn when V_a ≤ 0.
 */
const SOLIDS = "rgb(183,121,31)";
const WATER = "rgb(31,111,235)";
const AIR = "rgb(226,232,240)";
const MONO = "JetBrains Mono, monospace";

export function PhaseDiagram3D({
  nPct = 0,
  srPct = 0,
  gammaD = 0,
  gamma = 0,
  Vs = 1,
  Vw = 0,
  Va = 0,
  Ms = 1,
  Mw = 0,
  className,
}: {
  nPct?: number;
  srPct?: number;
  gammaD?: number;
  gamma?: number;
  Vs?: number;
  Vw?: number;
  Va?: number;
  Ms?: number;
  Mw?: number;
  className?: string;
}) {
  const Vt = Vs + Vw + Math.max(Va, 0);
  const Mt = Ms + Mw;
  const ok = Vt > 0 && Vs > 0;
  const gap = 0.7;

  const faces = useMemo<IsoFace[]>(() => {
    if (!ok) return [];
    const out: IsoFace[] = [];
    // Volume column at x 0..1: solids 0..Vs, water Vs..Vs+Vw, air on top.
    out.push(...axisBox([0, 0, 0], [1, Vs, 1], SOLIDS));
    if (Vw > 0) out.push(...axisBox([0, Vs, 0], [1, Vs + Vw, 1], WATER));
    if (Va > 0) out.push(...axisBox([0, Vs + Vw, 0], [1, Vs + Vw + Va, 1], AIR));
    // Mass column at x 1+gap..2+gap: solids 0..Ms, water Ms..Ms+Mw.
    out.push(...axisBox([1 + gap, 0, 0], [2 + gap, Ms, 1], SOLIDS));
    if (Mw > 0) out.push(...axisBox([1 + gap, Ms, 0], [2 + gap, Ms + Mw, 1], WATER));
    return out;
  }, [ok, Vs, Vw, Va, Ms, Mw, gap]);

  if (!ok) return <p className="text-sm text-muted">No phase diagram in this result.</p>;

  const topY = Math.max(Vt, Mt);
  const extra: V3[] = [
    [0.5, topY + 0.4, 0.5],
    [1.5 + gap, topY + 0.4, 0.5],
    [0.5, -0.4, 0.5],
    [1.5 + gap, -0.4, 0.5],
  ];

  return (
    <IsoView
      faces={faces}
      ariaLabel={
        `Three-phase diagram in 3D: volumes per unit volume of solids — solids ${Vs}, water ${Vw}, air ${Va}; ` +
        `masses per unit mass of solids — solids ${Ms}, water ${Mw}. Porosity ${nPct}%, saturation ${srPct}%, ` +
        `dry unit weight ${gammaD} kN/m³, bulk unit weight ${gamma} kN/m³.`
      }
      extraPoints={extra}
      className={className}
      footer={
        <>
          Volumes (V_s = 1) beside masses (M_s = 1); plan 1 m × 1 m (stated nominal — the payload
          carries relative volumes and masses). Heights V_w = {Vw}, V_a = {Va}, M_w = {Mw} are the
          engine&apos;s. n = {nPct}%, S_r = {srPct}%, γ_d = {gammaD} kN/m³, γ = {gamma} kN/m³.
          {Va <= 0 ? " No air block: the air volume is not positive." : ""} Drag to orbit, or use
          Front / Iso / Top / Side.
        </>
      }
    >
      {(toScreen) => {
        const volLabel = toScreen([0.5, -0.4, 0.5]);
        const massLabel = toScreen([1.5 + gap, -0.4, 0.5]);
        const volTop = toScreen([0.5, topY + 0.4, 0.5]);
        const massTop = toScreen([1.5 + gap, topY + 0.4, 0.5]);
        return (
          <g>
            <text x={volLabel.x} y={volLabel.y} textAnchor="middle" fill="var(--text-muted)" stroke="var(--bg)" strokeWidth={3} paintOrder="stroke" fontSize={11} fontFamily={MONO}>
              volumes · V_t = {Vt}
            </text>
            <text x={massLabel.x} y={massLabel.y} textAnchor="middle" fill="var(--text-muted)" stroke="var(--bg)" strokeWidth={3} paintOrder="stroke" fontSize={11} fontFamily={MONO}>
              masses · M_t = {Mt}
            </text>
            <text x={volTop.x} y={volTop.y} textAnchor="middle" fill="var(--text-muted)" stroke="var(--bg)" strokeWidth={3} paintOrder="stroke" fontSize={11} fontFamily={MONO}>
              V_w = {Vw}
              {Va > 0 ? ` · V_a = ${Va}` : ""}
            </text>
            <text x={massTop.x} y={massTop.y} textAnchor="middle" fill="var(--text-muted)" stroke="var(--bg)" strokeWidth={3} paintOrder="stroke" fontSize={11} fontFamily={MONO}>
              M_w = {Mw}
            </text>
          </g>
        );
      }}
    </IsoView>
  );
}
