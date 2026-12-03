"use client";

import { useMemo } from "react";
import { IsoView } from "./IsoView";
import { axisBox, type IsoFace, type V3 } from "./iso-projection";
import { cylinderX } from "./cylinderX";
import { cylinderY } from "./cylinderY";

/**
 * Pump3D — the pump system (hyd.pump_sizing) in 3D: the source tank at
 * datum 0, the pump a suction lift above it, and the delivery pipe rising
 * to the delivery tank at H_static. Elevations are to scale in model
 * metres. Two display choices are disclosed in the footer: the pipe
 * radius is enlarged for legibility (the true diameter would be ~2 px
 * against a 20 m lift), and the horizontal runs are nominal (the pipe
 * length L runs along the pipe, not horizontally). Drawn from the plot
 * payload only.
 */
const WATER = "rgb(31,111,235)";
const TANK = "rgb(148,163,184)";
const PUMP = "rgb(100,116,139)";
const MONO = "JetBrains Mono, monospace";

export function Pump3D({
  Q = 0.05,
  HStatic = 20,
  HResidual = 5,
  hf = 8.965,
  hMinor = 2.04,
  H = 36.005,
  V = 2.8294,
  D = 0.15,
  L = 200,
  suctionStatic = -3,
  hFSuction = 0.5,
  NPSHa = 6.59,
  NPSHr = 4,
  NPSHMargin = 2.59,
  PWater = 17.661,
  PShaft = 25.229,
  efficiency = 0.7,
  lengthUnit = "m",
  powerUnit = "kW",
  className,
}: {
  Q?: number;
  HStatic?: number;
  HResidual?: number;
  hf?: number;
  hMinor?: number;
  H?: number;
  V?: number;
  D?: number;
  L?: number;
  suctionStatic?: number;
  hFSuction?: number;
  NPSHa?: number;
  NPSHr?: number | null;
  NPSHMargin?: number | null;
  PWater?: number;
  PShaft?: number;
  efficiency?: number;
  lengthUnit?: string;
  powerUnit?: string;
  className?: string;
}) {
  const lift = -suctionStatic; // suction lift above the source (m); negative = flooded suction
  const rVis = Math.max(D / 2, 0.25); // enlarged pipe radius for legibility

  const faces = useMemo<IsoFace[]>(() => {
    return [
      // Source tank: surface at datum 0.
      ...axisBox([-3.5, -1.5, -1], [-1, 0, 1], TANK),
      // Suction pipe up to the pump (or down to it, for flooded suction), then a short run into it.
      ...cylinderY(-1, Math.min(0, lift), Math.max(0, lift), rVis, 0, WATER),
      ...cylinderX(-1, 0, rVis, lift, 0, WATER),
      // Pump block.
      ...axisBox([-0.5, lift - 0.5, -0.5], [0.5, lift + 0.5, 0.5], PUMP),
      // Delivery pipe up to the delivery tank, then into it.
      ...cylinderY(0, lift + 0.5, HStatic, rVis, 0, WATER),
      ...cylinderX(0, 1.5, rVis, HStatic, 0, WATER),
      // Delivery tank: bottom at H_static.
      ...axisBox([1.5, HStatic, -1], [4.5, HStatic + 2, 1], TANK),
    ];
  }, [lift, HStatic, rVis]);

  const extra: V3[] = [
    [-2.25, 0.8, 0],
    [0, lift + 0.8, 0],
    [3, HStatic + 2.8, 0],
    [0, HStatic, 0],
  ];

  return (
    <IsoView
      faces={faces}
      ariaLabel={`Pump system in 3D: source tank at datum, pump ${lift >= 0 ? `${lift} ${lengthUnit} above it on suction lift` : `${-lift} ${lengthUnit} below the source (flooded suction)`}, delivery tank at ${HStatic} ${lengthUnit}. Duty ${Q} m³/s, total dynamic head ${H} ${lengthUnit}, shaft power ${PShaft} ${powerUnit}`}
      extraPoints={extra}
      className={className}
      footer={
        <>
          Elevations to scale. The pipe radius is enlarged for legibility — the true pipe is {D}{" "}
          {lengthUnit} in diameter, which would be ~2 px against a {HStatic} {lengthUnit} lift — and the
          horizontal runs are nominal: the {L} {lengthUnit} pipe length runs along the pipe, not
          horizontally. The residual head {HResidual} {lengthUnit} is pressure at delivery, not height.
        </>
      }
    >
      {(toScreen) => {
        const src = toScreen([-2.25, 0.8, 0]);
        const pump = toScreen([0, lift + 0.8, 0]);
        const del = toScreen([3, HStatic + 2.8, 0]);
        return (
          <g>
            <text x={src.x} y={src.y} textAnchor="middle" fill="var(--text-muted)" fontSize={11} fontFamily={MONO}>
              source · datum 0
            </text>
            <text x={pump.x} y={pump.y} textAnchor="middle" fill="var(--text-muted)" fontSize={11} fontFamily={MONO}>
              pump · {lift >= 0 ? `+${lift}` : lift} {lengthUnit}
            </text>
            <text x={del.x} y={del.y} textAnchor="middle" fill="var(--text-muted)" fontSize={11} fontFamily={MONO}>
              delivery · +{HStatic} {lengthUnit} · H = {H} {lengthUnit}
            </text>
          </g>
        );
      }}
    </IsoView>
  );
}
