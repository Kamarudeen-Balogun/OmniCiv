"use client";

import { useMemo } from "react";
import { IsoView } from "./IsoView";
import { axisBox, type IsoFace, type V3 } from "./iso-projection";

/**
 * Footing3D — the shallow footing (geotech.bearing_capacity) as a 3D block:
 * the soil down to the founding depth D_f with the footing slab at its
 * base. Drawn from the plot payload only (B, D_f, L).
 *
 * Plan: strip → B × 1 m (per metre run); square → B × B; circular → a
 * cylinder of diameter B; rectangular → B × L. The soil is drawn short of
 * the founding level by the slab thickness so the slab reads as a band at
 * the base — and the slab thickness itself is schematic (the engine gives
 * B, D_f and L, not the footing's structural depth); the caption says both.
 */
const SOIL = "rgb(180,160,130)";
const CONCRETE = "rgb(148,163,184)";
const MONO = "JetBrains Mono, monospace";

/** A vertical cylinder (axis y): 24-gon ring in the x–z plane, y0 → y1. */
function verticalCylinder(
  cx: number,
  cz: number,
  r: number,
  y0: number,
  y1: number,
  color: string,
): IsoFace[] {
  const faces: IsoFace[] = [];
  const ring: [number, number][] = [];
  for (let i = 0; i < 24; i++) {
    const a = (2 * Math.PI * i) / 24;
    ring.push([cx + r * Math.cos(a), cz + r * Math.sin(a)]);
  }
  for (let i = 0; i < 24; i++) {
    const [x0, z0] = ring[i];
    const [x1, z1] = ring[(i + 1) % 24];
    const mx = (x0 + x1) / 2 - cx;
    const mz = (z0 + z1) / 2 - cz;
    const l = Math.hypot(mx, mz) || 1;
    faces.push({
      pts: [
        [x0, y0, z0],
        [x1, y0, z1],
        [x1, y1, z1],
        [x0, y1, z0],
      ],
      normal: [mx / l, 0, mz / l],
      color,
      member: -1,
    });
  }
  faces.push({
    pts: ring.map(([x, z]) => [x, y1, z] as V3),
    normal: [0, 1, 0],
    color,
    member: -1,
  });
  faces.push({
    pts: [...ring].reverse().map(([x, z]) => [x, y0, z] as V3),
    normal: [0, -1, 0],
    color,
    member: -1,
  });
  return faces;
}

export function Footing3D({
  method = "meyerhof",
  shape = "strip",
  mode = "capacity",
  B = 2.0,
  Df = 1.0,
  L = null,
  bUnit = "m",
  className,
}: {
  method?: string;
  shape?: string;
  mode?: string;
  B?: number;
  Df?: number | null;
  L?: number | null;
  bUnit?: string;
  className?: string;
}) {
  const df = Df ?? 0;
  const ok = df > 0 && B > 0;
  const circular = shape === "circular";
  // Plan length: strip is per metre run; rectangular uses L; the rest are B.
  const planL = shape === "strip" ? 1 : shape === "rectangular" && L != null && L > 0 ? L : B;
  const t = 0.12 * df; // slab thickness, schematic (see caption)

  const faces = useMemo<IsoFace[]>(() => {
    if (!ok) return [];
    if (circular) {
      return [
        ...verticalCylinder(B / 2, B / 2, B / 2, -(df - t), 0, SOIL),
        ...verticalCylinder(B / 2, B / 2, B / 2, -df, -(df - t), CONCRETE),
      ];
    }
    return [
      ...axisBox([0, -(df - t), 0], [B, 0, planL], SOIL),
      ...axisBox([0, -df, 0], [B, -(df - t), planL], CONCRETE),
    ];
  }, [ok, circular, B, df, t, planL]);

  if (!ok) return <p className="text-sm text-muted">No founding depth in this result.</p>;

  const planLabel =
    shape === "rectangular" && L != null
      ? `B × L = ${B} × ${L} ${bUnit}`
      : circular
        ? `⌀ ${B} ${bUnit}`
        : shape === "square"
          ? `${B} × ${B} ${bUnit}`
          : `${B} ${bUnit} × 1 m (per metre run)`;
  const extra: V3[] = [
    [B / 2, 0.35, planL / 2],
    [-0.5, -df / 2, planL / 2],
    [B / 2, -df - 0.35, planL / 2],
  ];

  return (
    <IsoView
      faces={faces}
      ariaLabel={`Footing in 3D: ${planLabel}, founding depth D_f = ${df} ${bUnit}`}
      extraPoints={extra}
      className={className}
      footer={
        <>
          Footing block ({planLabel}) at founding depth D_f = {df} {bUnit} ({method}
          {mode === "footing_size" ? ", required B" : ""}). The soil is drawn short of the founding level
          to reveal the footing slab, whose thickness is schematic — the engine gives B, D_f and L, not
          the footing&apos;s structural depth.
        </>
      }
    >
      {(toScreen) => {
        const bLabel = toScreen([B / 2, 0.35, planL / 2]);
        const dLabel = toScreen([-0.5, -df / 2, planL / 2]);
        const fLabel = toScreen([B / 2, -df - 0.35, planL / 2]);
        return (
          <g>
            <text x={bLabel.x} y={bLabel.y} textAnchor="middle" fill="var(--text-muted)" fontSize={11} fontFamily={MONO}>
              B = {B} {bUnit}
            </text>
            <text
              x={dLabel.x}
              y={dLabel.y}
              textAnchor="middle"
              fill="var(--text-muted)"
              fontSize={11}
              fontFamily={MONO}
              transform={`rotate(-90 ${dLabel.x} ${dLabel.y})`}
            >
              D_f = {df} {bUnit}
            </text>
            <text x={fLabel.x} y={fLabel.y} textAnchor="middle" fill="var(--text-muted)" fontSize={11} fontFamily={MONO}>
              founding level
            </text>
          </g>
        );
      }}
    </IsoView>
  );
}
