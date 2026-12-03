"use client";

import { useMemo } from "react";
import { IsoView } from "./IsoView";
import { axisBox, extrudePolygon, type IsoFace, type V3 } from "./iso-projection";

/**
 * Hydrostatic3D — the pressure prism on the vertical gate
 * (hyd.hydrostatic_pressure) in 3D: the pressure triangle (zero at the
 * free surface, maximum at the deepest point) extruded across the gate
 * width, with the gate slab behind it. Model units are metres for depth
 * and width; the horizontal extent is pressure on a display scale — the
 * maximum maps to 0.75 × the gate height — so read pressures off the 2D
 * triangle, not the 3D lengths. Drawn from the plot payload only.
 */
const WATER = "rgb(31,111,235)";
const GATE = "rgb(148,163,184)";
const MONO = "JetBrains Mono, monospace";

export function Hydrostatic3D({
  depth = 5,
  topDepth = 2,
  gateHeight = 2,
  gateWidth = 1,
  pTop = 19.62,
  pBottom = 39.24,
  pCentroid = 29.43,
  centroidDepth = 3,
  force = 58.86,
  pGauge = 49.05,
  lengthUnit = "m",
  pressureUnit = "kPa",
  forceUnit = "kN",
  className,
}: {
  depth?: number;
  topDepth?: number;
  gateHeight?: number;
  gateWidth?: number;
  area?: number;
  pTop?: number;
  pBottom?: number;
  pCentroid?: number;
  centroidDepth?: number;
  force?: number;
  pGauge?: number;
  pAbs?: number;
  head?: number;
  lengthUnit?: string;
  pressureUnit?: string;
  forceUnit?: string;
  className?: string;
}) {
  const bottomDepth = topDepth + gateHeight;
  const maxDepth = Math.max(depth, bottomDepth, 0.1);
  const pMax = Math.max(pBottom, pGauge, 0.1);
  // Display scale: the deepest pressure reaches 0.75 × the gate height.
  const s = (0.75 * gateHeight) / pMax;
  // Model y is height above the deepest point; the surface sits at maxDepth.
  const surfY = maxDepth;
  const gateTopY = maxDepth - topDepth;
  const gateBotY = maxDepth - bottomDepth;
  const centY = maxDepth - centroidDepth;
  const prismX = pMax * s;
  const centX = pCentroid * s;

  const faces = useMemo<IsoFace[]>(() => {
    const list: IsoFace[] = [
      // Pressure prism: (0, surface) → (pMax·s, deepest) → (0, deepest).
      ...extrudePolygon(
        [
          [0, surfY],
          [prismX, 0],
          [0, 0],
        ],
        0,
        gateWidth,
        WATER,
      ),
      // Gate slab, thin, behind the prism (water side is +x).
      ...axisBox([-0.08 * gateHeight, gateBotY, 0], [0, gateTopY, gateWidth], GATE),
    ];
    return list;
  }, [surfY, prismX, gateWidth, gateBotY, gateTopY, gateHeight]);

  const extra: V3[] = [
    [0, surfY + 0.4, gateWidth],
    [prismX + 0.4, 0, gateWidth],
    [centX, centY, gateWidth],
  ];

  return (
    <IsoView
      faces={faces}
      ariaLabel={`Hydrostatic pressure prism in 3D: gate ${gateHeight} ${lengthUnit} tall × ${gateWidth} ${lengthUnit} wide, pressure ${pTop} ${pressureUnit} at the top edge, ${pBottom} ${pressureUnit} at the bottom, force ${force} ${forceUnit} at the centroid ${centroidDepth} ${lengthUnit} deep`}
      extraPoints={extra}
      className={className}
      footer={
        <>
          The blue prism is the pressure distribution, extruded across the gate width. Its horizontal
          extent is pressure on a display scale (deepest pressure = 0.75 × gate height) — read
          pressures off the 2D triangle, not the 3D lengths. The grey slab is the gate, drawn to its
          true height and width.
        </>
      }
    >
      {(toScreen) => {
        const top = toScreen([0, surfY + 0.4, gateWidth]);
        const bot = toScreen([prismX + 0.4, 0, gateWidth]);
        const cent = toScreen([centX, centY, gateWidth]);
        return (
          <g>
            <text x={top.x} y={top.y} textAnchor="middle" fill="var(--text-muted)" fontSize={11} fontFamily={MONO}>
              surface · p = 0
            </text>
            <text x={bot.x} y={bot.y} textAnchor="middle" fill="var(--text-muted)" fontSize={11} fontFamily={MONO}>
              p = {Math.max(pBottom, pGauge)} {pressureUnit} at {maxDepth} {lengthUnit}
            </text>
            <text x={cent.x} y={cent.y} textAnchor="middle" fill="var(--text-muted)" fontSize={11} fontFamily={MONO}>
              F = {force} {forceUnit} at h_c
            </text>
          </g>
        );
      }}
    </IsoView>
  );
}
