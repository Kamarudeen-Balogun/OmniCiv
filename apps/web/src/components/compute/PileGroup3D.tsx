"use client";

import { useMemo } from "react";
import { IsoView } from "./IsoView";
import type { IsoFace, V3 } from "./iso-projection";
import { cylinderY } from "./cylinderY";

/**
 * PileGroup3D — the pile group (geotech.pile_group) in 3D: each pile
 * as an upright cylinder at its grid position, all of diameter D and
 * length L below the ground surface. The block-failure envelope is
 * drawn as edge lines only — a solid block would hide the piles
 * inside it. Lengths are the engine's metres.
 */
const PILE = "rgb(148,163,184)";
const BLOCK = "rgb(214,69,69)";
const MONO = "JetBrains Mono, monospace";

export function PileGroup3D({
  rows = 0,
  cols = 0,
  n = 0,
  spacing = 0,
  D = 0,
  L = 0,
  Bx = 0,
  By = 0,
  QuGroup = 0,
  governs = "individual",
  className,
}: {
  rows?: number;
  cols?: number;
  n?: number;
  spacing?: number;
  D?: number;
  L?: number;
  Bx?: number;
  By?: number;
  QuGroup?: number;
  governs?: string;
  className?: string;
}) {
  const ok = rows > 0 && cols > 0 && spacing > 0 && D > 0 && L > 0 && Bx > 0 && By > 0;
  const offX = (Bx - (cols - 1) * spacing) / 2;
  const offZ = (By - (rows - 1) * spacing) / 2;

  const faces = useMemo<IsoFace[]>(() => {
    if (!ok) return [];
    const out: IsoFace[] = [];
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const x = -Bx / 2 + offX + col * spacing;
        const z = -By / 2 + offZ + row * spacing;
        out.push(...cylinderY(x, -L, z, D / 2, L, PILE));
      }
    }
    return out;
  }, [ok, rows, cols, spacing, D, L, Bx, By, offX, offZ]);

  if (!ok) return <p className="text-sm text-muted">No pile group in this result.</p>;

  const topY = 0.4;
  const extra: V3[] = [
    [0, topY, 0],
    [Bx / 2, -L - 0.4, By / 2],
    [-Bx / 2, -L - 0.4, -By / 2],
  ];
  // Block envelope corners (top at the surface, bottom at pile toe).
  const corners: V3[] = [
    [-Bx / 2, 0, -By / 2],
    [Bx / 2, 0, -By / 2],
    [Bx / 2, 0, By / 2],
    [-Bx / 2, 0, By / 2],
    [-Bx / 2, -L, -By / 2],
    [Bx / 2, -L, -By / 2],
    [Bx / 2, -L, By / 2],
    [-Bx / 2, -L, By / 2],
  ];
  const edges: [number, number][] = [
    [0, 1], [1, 2], [2, 3], [3, 0], // top
    [4, 5], [5, 6], [6, 7], [7, 4], // bottom
    [0, 4], [1, 5], [2, 6], [3, 7], // verticals
  ];

  return (
    <IsoView
      faces={faces}
      ariaLabel={
        `Pile group in 3D: ${rows} by ${cols}, ${n} piles of ${D} m diameter at ${spacing} m spacing, ` +
        `length ${L} m; block ${Bx} by ${By} m shown as edge lines; group capacity ${QuGroup} kN, ${governs} governs.`
      }
      extraPoints={extra}
      className={className}
      footer={
        <>
          {n} piles of {D} m diameter, {L} m long, at {spacing} m spacing; block {Bx} × {By} m
          drawn as edge lines only (a solid block would hide the piles). Q_u,group = {QuGroup} kN
          — {governs} failure governs. Drag to orbit, or use Front / Iso / Top / Side.
        </>
      }
    >
      {(toScreen) => {
        const top = toScreen([0, topY, 0]);
        const bot = toScreen([Bx / 2, -L - 0.4, By / 2]);
        const pts = corners.map((c) => toScreen(c));
        return (
          <g>
            {edges.map(([a, b]) => (
              <line
                key={`${a}-${b}`}
                x1={pts[a].x}
                y1={pts[a].y}
                x2={pts[b].x}
                y2={pts[b].y}
                stroke={BLOCK}
                strokeWidth={1.5}
                strokeDasharray="6 4"
              />
            ))}
            <text x={top.x} y={top.y} textAnchor="middle" fill="var(--text-muted)" stroke="var(--bg)" strokeWidth={3} paintOrder="stroke" fontSize={11} fontFamily={MONO}>
              {rows} × {cols} · s = {spacing} m · D = {D} m
            </text>
            <text x={bot.x} y={bot.y} textAnchor="middle" fill="var(--text-muted)" stroke="var(--bg)" strokeWidth={3} paintOrder="stroke" fontSize={11} fontFamily={MONO}>
              block {Bx} × {By} m · Q_u,group = {QuGroup} kN
            </text>
          </g>
        );
      }}
    </IsoView>
  );
}
