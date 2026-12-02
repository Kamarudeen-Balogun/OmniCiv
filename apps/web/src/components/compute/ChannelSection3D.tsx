"use client";

import { useMemo } from "react";
import { IsoView } from "./IsoView";
import { extrudePolygon, type IsoFace, type V3 } from "./iso-projection";

/**
 * ChannelSection3D — the open-channel cross-section (hyd.manning) extruded
 * along a nominal 1 m reach: the water prism at normal depth y, with the
 * wetted perimeter (bed + side slopes, or the bore arc for a circular pipe)
 * as its boundary faces. Drawn from the plot payload only.
 *
 * The reach is a stated nominal 1 m (the payload carries no reach length).
 * For the trapezoidal family the water body is the prism and the channel
 * walls read as its sides; for a circular pipe the bore is an open tube
 * (caps off, so the water segment stays visible) with the water segment
 * prism inside it.
 */
const WATER = "rgb(31,111,235)";
const WALL = "rgb(148,163,184)";
const GROUND = "rgb(120,113,108)";
const EXTRUSION_M = 1; // 1 m nominal reach, stated in the caption
const MONO = "JetBrains Mono, monospace";

export function ChannelSection3D({
  shape = "trapezoidal",
  b = 6,
  y = 2,
  sideSlope = 2,
  diameter,
  topWidth = 14,
  area = 20,
  wettedPerimeter = 14.944,
  hydraulicRadius = 1.338,
  froude = 0.41,
  regime = "subcritical",
  lengthUnit = "m",
  className,
}: {
  shape?: string;
  b?: number;
  y?: number;
  sideSlope?: number;
  diameter?: number;
  topWidth?: number;
  area?: number;
  wettedPerimeter?: number;
  hydraulicRadius?: number;
  froude?: number;
  regime?: string;
  lengthUnit?: string;
  className?: string;
}) {
  const circular = shape === "circular" && diameter != null && diameter > 0;

  const faces = useMemo<IsoFace[]>(() => {
    if (circular) {
      const D = diameter!;
      const R = D / 2;
      // Water segment: the part of the bore below the free surface
      // (surface at y = −R + y above the invert at y = −R... centre at 0).
      const ySurf = -R + y;
      const halfChord = Math.sqrt(Math.max(R * R - ySurf * ySurf, 0));
      // Water polygon: the bore segment below the free surface — or the
      // whole bore when the pipe runs full (y = D, chord vanishes).
      let poly: [number, number][];
      if (halfChord < 1e-9) {
        poly = [];
        for (let i = 0; i < 24; i++) {
          const a = (2 * Math.PI * i) / 24;
          poly.push([R * Math.cos(a), R * Math.sin(a)]);
        }
      } else {
        poly = [[-halfChord, ySurf]];
        const steps = 24;
        for (let i = 1; i < steps; i++) {
          // Arc from the left chord end, through the invert, to the right.
          const a0 = Math.atan2(ySurf, -halfChord);
          const a1 = Math.atan2(ySurf, halfChord);
          const a = a0 + ((a1 - a0 + 2 * Math.PI) % (2 * Math.PI)) * (i / steps);
          poly.push([R * Math.cos(a), R * Math.sin(a)]);
        }
        poly.push([halfChord, ySurf]);
      }
      const list: IsoFace[] = extrudePolygon(poly, 0, EXTRUSION_M, WATER);
      // Pipe bore as an open tube (no caps — the water must stay visible).
      const ring: [number, number][] = [];
      for (let i = 0; i < 24; i++) {
        const a = (2 * Math.PI * i) / 24;
        ring.push([R * Math.cos(a), R * Math.sin(a)]);
      }
      list.push(...extrudePolygon(ring, 0, EXTRUSION_M, WALL, -1, false));
      return list;
    }
    // Trapezoidal family: water polygon (surface at y = 0, bed at y = −y).
    const waterPoly: [number, number][] = [
      [-topWidth / 2, 0],
      [-b / 2, -y],
      [b / 2, -y],
      [topWidth / 2, 0],
    ];
    const list: IsoFace[] = extrudePolygon(waterPoly, 0, EXTRUSION_M, WATER);
    // Ground block under the bed, so the channel reads as cut into the ground.
    const gy = -y - Math.max(0.35 * y, 0.3);
    list.push(
      ...extrudePolygon(
        [
          [-topWidth / 2 - 0.6, gy],
          [topWidth / 2 + 0.6, gy],
          [topWidth / 2 + 0.6, -y],
          [-topWidth / 2 - 0.6, -y],
        ],
        0,
        EXTRUSION_M,
        GROUND,
      ),
    );
    return list;
  }, [circular, diameter, y, topWidth, b]);

  const dimLabel = circular
    ? `D = ${diameter} ${lengthUnit}, y = ${y.toFixed(3)} ${lengthUnit}`
    : `b = ${b} ${lengthUnit}, y = ${y} ${lengthUnit}, T = ${topWidth} ${lengthUnit}`;
  const halfW = circular ? diameter! / 2 : topWidth / 2;
  const extra: V3[] = [
    [0, 0.6, EXTRUSION_M],
    [-halfW - 0.6, -y / 2, EXTRUSION_M],
  ];

  return (
    <IsoView
      faces={faces}
      ariaLabel={`Channel section in 3D: ${dimLabel}, area A = ${area.toFixed(2)} ${lengthUnit}², Froude ${froude.toFixed(2)} (${regime})`}
      extraPoints={extra}
      className={className}
      footer={
        <>
          Extruded along a 1 m reach (stated nominal — the payload carries no reach length). The blue prism
          is the water body at normal depth y; its boundary faces are the wetted perimeter P ={" "}
          {wettedPerimeter.toFixed(2)} {lengthUnit}. A = {area.toFixed(2)} {lengthUnit}², R ={" "}
          {hydraulicRadius.toFixed(3)} {lengthUnit}, Fr = {froude.toFixed(2)} ({regime}) — all engine values.
        </>
      }
    >
      {(toScreen) => {
        const top = toScreen([0, 0.6, EXTRUSION_M]);
        const left = toScreen([-halfW - 0.6, -y / 2, EXTRUSION_M]);
        return (
          <g>
            <text x={top.x} y={top.y} textAnchor="middle" fill="var(--text-muted)" fontSize={11} fontFamily={MONO}>
              T = {topWidth} {lengthUnit}
            </text>
            <text
              x={left.x}
              y={left.y}
              textAnchor="middle"
              fill="var(--text-muted)"
              fontSize={11}
              fontFamily={MONO}
              transform={`rotate(-90 ${left.x} ${left.y})`}
            >
              y = {y} {lengthUnit}
            </text>
          </g>
        );
      }}
    </IsoView>
  );
}
