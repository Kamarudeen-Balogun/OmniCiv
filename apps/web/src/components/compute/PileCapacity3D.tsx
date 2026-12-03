"use client";

import { useMemo } from "react";
import { IsoView } from "./IsoView";
import { axisBox, type IsoFace, type V3 } from "./iso-projection";
import { cylinderY } from "./cylinderY";

/**
 * PileCapacity3D — the single pile (geotech.pile_capacity) in 3D: the
 * pile as an upright cylinder of diameter D and length L below the
 * ground surface, with the cap block and column stub over it when
 * the cap was checked. Lengths are the engine's metres.
 */
const PILE = "rgb(148,163,184)";
const CAP = "rgb(183,121,31)";
const MONO = "JetBrains Mono, monospace";

export function PileCapacity3D({
  D = 0,
  L = 0,
  soil = "",
  Qs = 0,
  Qb = 0,
  Qult = 0,
  allowable,
  allowableLabel = "Q_a",
  cap,
  className,
}: {
  D?: number;
  L?: number;
  soil?: string;
  Qs?: number;
  Qb?: number;
  Qult?: number;
  allowable?: number | null;
  allowableLabel?: string;
  cap?: {
    Bm: number;
    Lm: number;
    bcM: number;
    hcM: number;
    dM: number;
    hM?: number | null;
    nPiles: number;
    spacingM: number;
    MFace: number;
    AsReq: number;
    VEd: number;
    VRd?: number | null;
    vEd: number;
    vRd: number;
    UCap: number;
  } | null;
  className?: string;
}) {
  const ok = D > 0 && L > 0;
  const capH = cap ? Math.max(cap.hM ?? cap.dM, 0.1) : 0;
  const colH = cap ? Math.max(cap.hcM, 0.1) : 0;

  const faces = useMemo<IsoFace[]>(() => {
    if (!ok) return [];
    const out: IsoFace[] = [];
    out.push(...cylinderY(0, -L, 0, D / 2, L, PILE));
    if (cap) {
      out.push(...axisBox([-cap.Bm / 2, 0, -cap.Lm / 2], [cap.Bm / 2, capH, cap.Lm / 2], CAP));
      out.push(
        ...axisBox(
          [-cap.bcM / 2, capH, -cap.bcM / 2],
          [cap.bcM / 2, capH + colH, cap.bcM / 2],
          CAP,
        ),
      );
    }
    return out;
  }, [ok, D, L, cap, capH, colH]);

  if (!ok) return <p className="text-sm text-muted">No pile in this result.</p>;

  const topY = capH + colH + 0.4;
  const extra: V3[] = [
    [0, topY, 0],
    [0, -L - 0.4, 0],
  ];

  return (
    <IsoView
      faces={faces}
      ariaLabel={
        `Single pile in ${soil}: diameter ${D} m, length ${L} m; shaft ${Qs} kN, base ${Qb} kN, ` +
        `ultimate ${Qult} kN, allowable ${allowableLabel} = ${allowable} kN` +
        (cap ? `; pile cap ${cap.Bm} × ${cap.Lm} m on ${cap.nPiles} piles.` : ".")
      }
      extraPoints={extra}
      className={className}
      footer={
        <>
          One pile of {D} m diameter and {L} m length in {soil}: Q_s = {Qs} kN, Q_b = {Qb} kN,
          Q_u = {Qult} kN, {allowableLabel} = {allowable} kN
          {cap ? `; cap ${cap.Bm} × ${cap.Lm} m on ${cap.nPiles} piles (U_cap = ${cap.UCap})` : ""}.
          Drag to orbit, or use Front / Iso / Top / Side.
        </>
      }
    >
      {(toScreen) => {
        const top = toScreen([0, topY, 0]);
        const bot = toScreen([0, -L - 0.4, 0]);
        return (
          <g>
            <text x={top.x} y={top.y} textAnchor="middle" fill="var(--text-muted)" stroke="var(--bg)" strokeWidth={3} paintOrder="stroke" fontSize={11} fontFamily={MONO}>
              D = {D} m · L = {L} m
            </text>
            <text x={bot.x} y={bot.y} textAnchor="middle" fill="var(--text-muted)" stroke="var(--bg)" strokeWidth={3} paintOrder="stroke" fontSize={11} fontFamily={MONO}>
              Q_u = {Qult} kN · {allowableLabel} = {allowable} kN
            </text>
          </g>
        );
      }}
    </IsoView>
  );
}
