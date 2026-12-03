"use client";

import { useMemo } from "react";
import { IsoView } from "./IsoView";
import { svgTextWidth } from "./SvgWrappedText";
import { axisBox, extrudePolygon, type IsoFace, type V3 } from "./iso-projection";

/**
 * StressProfile3D — the stress distribution as a solid (struct.bending_stress,
 * struct.shear_stress, struct.torsion), drawn from the engine's sampled
 * profile points only.
 *
 * Rectangular: the profile polygon (stress on the horizontal axis, depth
 * vertical — the bottom fibre down) extruded along the section width b,
 * with a thin plate at the zero plane standing for the section itself.
 * The stress axis is a display scale: the maximum maps to 0.75× the
 * section depth, stated in the footer — the numbers on it are the
 * engine's. Circular: the shaft as a 12-sided cylinder with a cone on
 * its end face — the cone's slope is the τ(r) gradient (zero at the
 * centre, τ_max at the surface), its height a display scale of 0.75×
 * the shaft radius.
 */
const STRESS = "rgb(59,130,246)";
const SECTION = "rgb(148,163,184)";
const SHAFT = "rgb(148,163,184)";
const MONO = "JetBrains Mono, monospace";
const N_SIDES = 12;

function tri(a: V3, b: V3, c: V3, color: string): IsoFace {
  const u: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const v: V3 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  const n: V3 = [
    u[1] * v[2] - u[2] * v[1],
    u[2] * v[0] - u[0] * v[2],
    u[0] * v[1] - u[1] * v[0],
  ];
  const l = Math.hypot(n[0], n[1], n[2]) || 1;
  return { pts: [a, b, c], normal: [n[0] / l, n[1] / l, n[2] / l], color, member: -1 };
}

export function StressProfile3D({
  distribution = "linear",
  shape = "rectangular",
  b = null,
  d = 0,
  moment = null,
  sigmaMax = null,
  V = null,
  tauAvg = null,
  tauMax = null,
  T = null,
  L = null,
  phiDeg = null,
  profile = [],
  lengthUnit = "mm",
  stressUnit = "MPa",
  momentUnit = "kN·m",
  forceUnit = "kN",
  className,
}: {
  distribution?: "linear" | "parabolic" | "radial";
  shape?: "rectangular" | "circular";
  b?: number | null;
  d?: number;
  moment?: number | null;
  sigmaMax?: number | null;
  V?: number | null;
  tauAvg?: number | null;
  tauMax?: number | null;
  T?: number | null;
  L?: number | null;
  phiDeg?: number | null;
  profile?: { x: number; value: number }[];
  lengthUnit?: string;
  stressUnit?: string;
  momentUnit?: string;
  forceUnit?: string;
  className?: string;
}) {
  const isRadial = distribution === "radial";
  const maxAbs = Math.max(...profile.map((q) => Math.abs(q.value)), 1e-9);
  const ok = d > 0 && profile.length >= 2;
  const width = b ?? d;
  const Lmm = (L ?? 0) * 1000;

  const faces = useMemo<IsoFace[]>(() => {
    if (!ok) return [];
    if (isRadial) {
      const R = d / 2;
      const ring: [number, number][] = Array.from({ length: N_SIDES }, (_, i) => {
        const a = (2 * Math.PI * i) / N_SIDES;
        return [R * Math.cos(a), R * Math.sin(a)];
      });
      const out: IsoFace[] = [...extrudePolygon(ring, 0, Lmm, SHAFT)];
      // Stress cone on the end face: apex at z = Lmm + h, base ring at z = Lmm.
      const h = 0.75 * R;
      const apex: V3 = [0, 0, Lmm + h];
      for (let i = 0; i < N_SIDES; i++) {
        const p: V3 = [ring[i][0], ring[i][1], Lmm];
        const q: V3 = [ring[(i + 1) % N_SIDES][0], ring[(i + 1) % N_SIDES][1], Lmm];
        out.push(tri(apex, p, q, STRESS));
      }
      return out;
    }
    // Rectangular: profile polygon in (stress·k, depth) — model y up, so
    // the engine's +y (bottom fibre) maps to model y = −x.
    const k = (0.75 * d) / maxAbs;
    const poly: [number, number][] = [
      [0, d / 2],
      ...profile.map((q) => [q.value * k, -q.x] as [number, number]),
      [0, -d / 2],
    ];
    const out: IsoFace[] = [...extrudePolygon(poly, 0, width, STRESS)];
    // Thin plate at the zero plane: the section the profile hangs from.
    const plateT = 0.02 * d;
    out.push(...axisBox([-plateT, -d / 2, 0], [plateT, d / 2, width], SECTION));
    return out;
  }, [ok, isRadial, d, Lmm, width, maxAbs, profile]);

  if (!ok) return <p className="text-sm text-muted">No stress profile in this result.</p>;

  const valueLabel = distribution === "linear" ? "σ" : "τ";
  const head =
    distribution === "linear"
      ? `bending stress, M = ${moment} ${momentUnit}, σ_max = ${sigmaMax} ${stressUnit}`
      : distribution === "parabolic"
        ? `shear stress, V = ${V} ${forceUnit}, τ_max = ${tauMax} ${stressUnit}`
        : `torsional shear, T = ${T} ${momentUnit}, τ_max = ${tauMax} ${stressUnit}, φ = ${phiDeg}°`;
  const footer = isRadial ? (
    <>
      The shaft is a 12-sided cylinder of diameter {d} mm and length {L} {lengthUnit}; the cone
      on its end face has the τ(r) gradient — zero at the centre, τ_max = {tauMax} {stressUnit} at
      the surface — its height is a display scale (0.75× the shaft radius), not a result.
    </>
  ) : (
    <>
      The {valueLabel} solid is the engine&apos;s sampled profile extruded along the width{" "}
      {width} mm; the stress axis is a display scale (the maximum maps to 0.75× the depth{" "}
      {d} mm). The thin plate at the zero plane is the section itself.
    </>
  );

  // Label anchors in model space.
  const k = (0.75 * d) / maxAbs;
  const anchors: V3[] = isRadial
    ? [
        [d / 2, 0, Lmm],
        [0, 0, Lmm + 0.75 * (d / 2)],
      ]
    : [
        [profile[0].value * k, d / 2, width / 2],
        [profile[profile.length - 1].value * k, -d / 2, width / 2],
      ];

  return (
    <IsoView
      faces={faces}
      ariaLabel={`Stress distribution in 3D (${head}). ${isRadial ? "Shaft with a stress cone on its end face." : "Stress solid extruded along the section width."}`}
      extraPoints={anchors}
      className={className}
      footer={footer}
    >
      {(toScreen) => {
        const a = toScreen(anchors[0]);
        const b2 = toScreen(anchors[1]);
        // IsoView is 640 × 420 here (its defaults). Clamp each label's
        // centre so the whole label stays inside the viewBox.
        const clampLabel = (p: { x: number; y: number }, text: string, dy = 0) => {
          const half = svgTextWidth(text, 11) / 2;
          return {
            x: Math.max(half + 4, Math.min(p.x, 640 - half - 4)),
            y: Math.min(Math.max(p.y + dy, 15), 404),
          };
        };
        const label1 = isRadial ? `τ_max = ${tauMax} ${stressUnit} at the surface` : `${valueLabel} = ${profile[0].value} ${stressUnit}`;
        const label2 = isRadial ? `T = ${T} ${momentUnit} · φ = ${phiDeg}°` : `${valueLabel} = ${profile[profile.length - 1].value} ${stressUnit}`;
        // Torsion: the surface point and the cone apex project to almost
        // the same screen point in the default view (106, 364) vs (90, 364),
        // so the two labels sat exactly on top of each other. Lift the
        // T / φ label 28px above the τ_max label.
        const p1 = clampLabel(a, label1);
        const p2 = clampLabel(b2, label2, isRadial ? -28 : 0);
        return (
          <g>
            <text x={p1.x} y={p1.y} textAnchor="middle" fill="var(--text-muted)" stroke="var(--bg)" strokeWidth={3} paintOrder="stroke" fontSize={11} fontFamily={MONO}>
              {label1}
            </text>
            <text x={p2.x} y={p2.y} textAnchor="middle" fill="var(--text-muted)" stroke="var(--bg)" strokeWidth={3} paintOrder="stroke" fontSize={11} fontFamily={MONO}>
              {label2}
            </text>
          </g>
        );
      }}
    </IsoView>
  );
}
