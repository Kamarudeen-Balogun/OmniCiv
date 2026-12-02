"use client";

import { useMemo } from "react";
import { IsoView } from "./IsoView";
import { axisBox, type IsoFace, type V3 } from "./iso-projection";

/**
 * Wall3D — the gravity retaining wall (geotech.lateral_earth_pressure,
 * wall_stability) extruded 1 m: the wall block, the backfill wedge behind
 * it, and the ground it sits on, with the earth thrust P drawn on the back
 * face at its line of action ȳ. Drawn from the plot payload only.
 *
 * The 1 m extrusion is honest, not nominal: retaining walls are designed
 * per metre run, so this is the design unit itself.
 */
const WALL = "rgb(148,163,184)";
const BACKFILL = "rgb(196,164,120)";
const GROUND = "rgb(120,113,108)";
const THRUST = "rgb(183,121,31)";
const EXTRUSION_M = 1; // per-metre-run design unit
const MONO = "JetBrains Mono, monospace";

export function Wall3D({
  wall = { B: 2.5, H: 5.0, W: 300.0, fsOverturning: 3.0, fsSliding: 2.31, e: 0.417, qToe: 240.0, qHeel: 0.0 },
  resultant = { P: 75.0, Ph: 75.0, Pv: 0.0, yBar: 1.667, inclDeg: 0.0 },
  pressureUnit = "kPa",
  depthUnit = "m",
  thrustUnit = "kN/m",
  className,
}: {
  wall?: {
    B: number;
    H: number;
    W: number;
    fsOverturning: number | null;
    fsSliding: number | null;
    e: number;
    qToe: number;
    qHeel: number;
  };
  resultant?: { P: number; Ph: number; Pv: number; yBar: number; inclDeg: number };
  pressureUnit?: string;
  depthUnit?: string;
  thrustUnit?: string;
  className?: string;
}) {
  // Model: toe at x = 0, wall 0..B, backfill B..B+0.8B, base at y = 0.
  const backW = 0.8 * wall.B;
  const groundD = 0.18 * wall.H;

  const faces = useMemo<IsoFace[]>(
    () => [
      // Ground the wall sits on.
      ...axisBox(
        [-0.25 * wall.B, -groundD, 0],
        [wall.B + backW + 0.25 * wall.B, 0, EXTRUSION_M],
        GROUND,
      ),
      // The wall block.
      ...axisBox([0, 0, 0], [wall.B, wall.H, EXTRUSION_M], WALL),
      // Backfill wedge behind the wall, up to the wall top.
      ...axisBox([wall.B, 0, 0], [wall.B + backW, wall.H, EXTRUSION_M], BACKFILL),
    ],
    [wall.B, wall.H, backW, groundD],
  );

  const yThrust = Math.max(0, Math.min(wall.H, resultant.yBar));
  const extra: V3[] = [
    [wall.B + backW + 0.4, yThrust, EXTRUSION_M / 2],
    [-0.5, wall.H + 0.4, EXTRUSION_M / 2],
    [wall.B / 2, -groundD - 0.3, EXTRUSION_M / 2],
  ];

  return (
    <IsoView
      faces={faces}
      ariaLabel={`Gravity retaining wall in 3D: ${wall.B} ${depthUnit} wide by ${wall.H} ${depthUnit} tall, thrust P = ${resultant.P} ${thrustUnit}`}
      extraPoints={extra}
      className={className}
      footer={
        <>
          Wall and backfill extruded 1 m — the per-metre-run the wall is designed for, so this depth is
          honest, not nominal. Thrust P = {resultant.P} {thrustUnit} acts at ȳ = {resultant.yBar}{" "}
          {depthUnit} above the base; FS overturning = {wall.fsOverturning ?? "∞"}, FS sliding ={" "}
          {wall.fsSliding ?? "∞"}, base pressure {wall.qToe} → {wall.qHeel} {pressureUnit} — all engine values.
        </>
      }
    >
      {(toScreen) => {
        const tail = toScreen([wall.B + backW + 0.35, yThrust, EXTRUSION_M / 2]);
        const head = toScreen([wall.B + 0.05, yThrust, EXTRUSION_M / 2]);
        const dx = head.x - tail.x;
        const dy = head.y - tail.y;
        const dl = Math.hypot(dx, dy) || 1;
        const ux = dx / dl;
        const uy = dy / dl;
        const bLabel = toScreen([wall.B / 2, -groundD - 0.3, EXTRUSION_M / 2]);
        const hLabel = toScreen([-0.5, wall.H / 2, EXTRUSION_M / 2]);
        const pLabel = toScreen([wall.B + backW + 0.4, yThrust + 0.35, EXTRUSION_M / 2]);
        return (
          <g>
            {/* Thrust arrow on the back face at its line of action. */}
            <line x1={tail.x} y1={tail.y} x2={head.x} y2={head.y} stroke={THRUST} strokeWidth={2.5} />
            <polygon
              points={`${head.x},${head.y} ${head.x - ux * 10 - uy * 4},${head.y - uy * 10 + ux * 4} ${head.x - ux * 10 + uy * 4},${head.y - uy * 10 - ux * 4}`}
              fill={THRUST}
            />
            <text x={pLabel.x} y={pLabel.y} textAnchor="middle" fill={THRUST} fontSize={11} fontFamily={MONO}>
              P = {resultant.P}
            </text>
            <text x={bLabel.x} y={bLabel.y} textAnchor="middle" fill="var(--text-muted)" fontSize={11} fontFamily={MONO}>
              B = {wall.B} {depthUnit}
            </text>
            <text
              x={hLabel.x}
              y={hLabel.y}
              textAnchor="middle"
              fill="var(--text-muted)"
              fontSize={11}
              fontFamily={MONO}
              transform={`rotate(-90 ${hLabel.x} ${hLabel.y})`}
            >
              H = {wall.H} {depthUnit}
            </text>
          </g>
        );
      }}
    </IsoView>
  );
}
