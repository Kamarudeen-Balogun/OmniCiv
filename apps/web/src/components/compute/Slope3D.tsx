"use client";

import { useMemo } from "react";
import { IsoView } from "./IsoView";
import { extrudePolygon, type IsoFace, type V3 } from "./iso-projection";

/**
 * Slope3D — the circular slip by the method of slices
 * (geotech.slope_stability, slices) extruded 1 m: the ground block with the
 * sliding mass (ground over the span, closed along the slip arc) standing
 * out in front of it, the slip arc itself, and the vertical slice dividers
 * on the front face. Drawn from the plot payload only — the same ground,
 * circle and slices the 2D schematic draws.
 *
 * The 1 m extrusion is the per-metre-run the slices analysis assumes.
 */
const GROUND = "rgb(148,163,184)";
const MASS = "rgb(14,159,110)";
const ARC = "rgb(183,121,31)";
const EXTRUSION_M = 1; // per-metre-run analysis unit
const MONO = "JetBrains Mono, monospace";

type Slice = { x: number; alphaDeg: number; h: number; W: number; u: number };
type Geom = { cx: number; cy: number; R: number; xEntry: number; xExit: number; H: number; run: number };

export function Slope3D({
  ground = [],
  circle = { cx: 5, cy: 12, R: 13 },
  slices = [],
  geom = { cx: 5, cy: 12, R: 13, xEntry: 0, xExit: 10, H: 5, run: 10 },
  fsFellenius = null,
  fsBishop = null,
  lengthUnit = "m",
  className,
}: {
  ground?: { x: number; y: number }[];
  circle?: { cx: number; cy: number; R: number };
  slices?: Slice[];
  geom?: Geom;
  fsFellenius?: number | null;
  fsBishop?: number | null;
  lengthUnit?: string;
  className?: string;
}) {
  const ok = ground.length >= 2 && circle.R > 0 && geom.xExit > geom.xEntry;

  const arcAt = (x: number) => {
    const d = circle.R * circle.R - (x - circle.cx) ** 2;
    return d > 0 ? circle.cy - Math.sqrt(d) : circle.cy;
  };
  const groundAt = (x: number) => {
    let gy = ground[ground.length - 1].y;
    for (let k = 0; k < ground.length - 1; k++) {
      const a = ground[k];
      const b = ground[k + 1];
      if (x >= a.x && x <= b.x) {
        gy = a.y + ((b.y - a.y) * (x - a.x)) / (b.x - a.x || 1);
        break;
      }
    }
    return gy;
  };

  const faces = useMemo<IsoFace[]>(() => {
    if (!ok) return [];
    // Ground block: the ground polyline down to a base below the arc.
    const arcSamples: number[] = [];
    for (let i = 0; i <= 40; i++) {
      const x = geom.xEntry + ((geom.xExit - geom.xEntry) * i) / 40;
      arcSamples.push(arcAt(x));
    }
    const yBase = Math.min(0, ...ground.map((p) => p.y), ...arcSamples);
    const groundPoly: [number, number][] = [
      ...ground.map((p): [number, number] => [p.x, p.y]),
      [ground[ground.length - 1].x, yBase],
      [ground[0].x, yBase],
    ];
    // Sliding mass: ground over the span, closed along the arc.
    const spanGround: [number, number][] = [];
    for (let i = 0; i <= 40; i++) {
      const x = geom.xEntry + ((geom.xExit - geom.xEntry) * i) / 40;
      spanGround.push([x, groundAt(x)]);
    }
    const massPoly: [number, number][] = [
      ...spanGround,
      ...arcSamples.map((ya, i): [number, number] => {
        const x = geom.xExit - ((geom.xExit - geom.xEntry) * i) / 40;
        return [x, arcAt(x)];
      }),
    ];
    return [
      ...extrudePolygon(groundPoly, 0, EXTRUSION_M, GROUND),
      ...extrudePolygon(massPoly, 0, EXTRUSION_M, MASS),
    ];
  }, [ok, ground, circle, geom]);

  if (!ok) return <p className="text-sm text-muted">No slices geometry in this result.</p>;

  const fsMain = fsBishop ?? fsFellenius;
  const extra: V3[] = [
    [circle.cx, circle.cy, EXTRUSION_M],
    [(geom.xEntry + geom.xExit) / 2, Math.max(...ground.map((p) => p.y)) + 0.6, EXTRUSION_M],
  ];

  return (
    <IsoView
      faces={faces}
      ariaLabel={`Circular slip in 3D: Bishop FS = ${fsBishop != null ? fsBishop.toFixed(2) : "n/a"}, Fellenius FS = ${fsFellenius != null ? fsFellenius.toFixed(2) : "n/a"}`}
      extraPoints={extra}
      className={className}
      footer={
        <>
          Slope and sliding mass extruded 1 m — the per-metre-run the slices analysis assumes. FS(Bishop) ={" "}
          {fsBishop != null ? fsBishop.toFixed(2) : "—"}, FS(Fellenius) ={" "}
          {fsFellenius != null ? fsFellenius.toFixed(2) : "—"}
          {fsMain != null ? (fsMain < 1 ? " — unstable (FS < 1) on this surface." : " — stable (FS ≥ 1) on this surface.") : "."}{" "}
          Circle, slices and factors of safety are the engine&apos;s.
        </>
      }
    >
      {(toScreen) => {
        // Slip arc on the front face, sampled like the 2D schematic.
        const arcPts: { x: number; y: number }[] = [];
        for (let i = 0; i <= 40; i++) {
          const x = geom.xEntry + ((geom.xExit - geom.xEntry) * i) / 40;
          const s = toScreen([x, arcAt(x), EXTRUSION_M]);
          arcPts.push({ x: s.x, y: s.y });
        }
        // Slice dividers on the front face (vertical, ground → arc).
        const dividers = slices.map((sl) => {
          const top = toScreen([sl.x, groundAt(sl.x), EXTRUSION_M]);
          const bot = toScreen([sl.x, arcAt(sl.x), EXTRUSION_M]);
          return { x1: top.x, y1: top.y, x2: bot.x, y2: bot.y };
        });
        const o = toScreen([circle.cx, circle.cy, EXTRUSION_M]);
        return (
          <g>
            <polyline
              points={arcPts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ")}
              fill="none"
              stroke={ARC}
              strokeWidth={2}
              strokeLinecap="round"
            />
            {dividers.map((d, i) => (
              <line key={`dv-${i}`} x1={d.x1} y1={d.y1} x2={d.x2} y2={d.y2} stroke="rgb(31,111,235)" strokeWidth={0.75} strokeOpacity={0.6} />
            ))}
            <circle cx={o.x} cy={o.y} r={2.5} fill="var(--text-muted)" />
            <text x={o.x + 5} y={o.y - 4} fill="var(--text-muted)" fontSize={11} fontFamily={MONO}>
              O, R = {circle.R} {lengthUnit}
            </text>
          </g>
        );
      }}
    </IsoView>
  );
}
