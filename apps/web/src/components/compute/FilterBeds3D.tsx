"use client";

import { useMemo } from "react";
import { IsoView } from "./IsoView";
import { axisBox, type IsoFace, type V3 } from "./iso-projection";

/**
 * FilterBeds3D — the rapid-sand filter beds (env.water_filtration) in 3D:
 * the beds as square blocks, each side √A_f, in a row. The block height
 * is nominal (1 m — the module carries no media depth) and the square
 * shape is a schematic choice (the module sizes area only), both stated
 * in the footer. Drawn from the plot payload only.
 */
const BED = "rgb(31,111,235)";
const MONO = "JetBrains Mono, monospace";

export function FilterBeds3D({
  nBeds = 4,
  bedArea = 21,
  bedSideM = 4.58,
  totalArea = 83.33,
  areaProvided = 84,
  filtrationRate = 5,
  vActual = 4.96,
  vOneOut = 6.61,
  Qm3h = 416.67,
  backwashM3Day = 420,
  backwashPct = 4.2,
  className,
}: {
  nBeds?: number;
  bedArea?: number;
  bedSideM?: number;
  totalArea?: number;
  areaProvided?: number;
  filtrationRate?: number;
  vActual?: number;
  vOneOut?: number | null;
  Qm3h?: number;
  backwashM3Day?: number;
  backwashPct?: number;
  className?: string;
}) {
  const gap = 0.6;
  const faces = useMemo<IsoFace[]>(() => {
    const list: IsoFace[] = [];
    for (let i = 0; i < nBeds; i++) {
      const x0 = i * (bedSideM + gap);
      list.push(...axisBox([x0, 0, 0], [x0 + bedSideM, 1, bedSideM], BED));
    }
    return list;
  }, [nBeds, bedSideM]);

  const totalW = nBeds * bedSideM + (nBeds - 1) * gap;
  const extra: V3[] = [
    [0, 1.6, 0],
    [totalW, 1.6, 0],
    [totalW / 2, 1.6, bedSideM],
  ];

  return (
    <IsoView
      faces={faces}
      ariaLabel={`${nBeds} filter beds in 3D, each ${bedArea} m² (${bedSideM} m square), ${areaProvided} m² provided against ${totalArea} m² required, flow ${Qm3h} m³/h at ${vActual} m/day`}
      extraPoints={extra}
      className={className}
      footer={
        <>
          Beds drawn square with a nominal 1 m block height — the module sizes area only, not shape or
          media depth. Flow Q = {Qm3h} m³/h at v = {vActual} m/day (design rate {filtrationRate}{" "}
          m/day)
          {vOneOut != null && vOneOut > filtrationRate
            ? `; with one bed out the rest run at ${vOneOut} m/day, above the design rate.`
            : vOneOut != null
              ? `; with one bed out the rest run at ${vOneOut} m/day.`
              : "; single bed, so there is no bed to take out of service."}
        </>
      }
    >
      {(toScreen) => {
        const a = toScreen([0, 1.6, 0]);
        const b = toScreen([totalW, 1.6, 0]);
        const c = toScreen([totalW / 2, 1.6, bedSideM]);
        return (
          <g>
            <text x={a.x} y={a.y} textAnchor="middle" fill="var(--text-muted)" fontSize={11} fontFamily={MONO}>
              bed 1 · {bedArea} m²
            </text>
            <text x={b.x} y={b.y} textAnchor="middle" fill="var(--text-muted)" fontSize={11} fontFamily={MONO}>
              bed {nBeds}
            </text>
            <text x={c.x} y={c.y} textAnchor="middle" fill="var(--text-muted)" fontSize={11} fontFamily={MONO}>
              {bedSideM} m square
            </text>
          </g>
        );
      }}
    </IsoView>
  );
}
