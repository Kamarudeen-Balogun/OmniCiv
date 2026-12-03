/**
 * MixProportionsCharts — the concrete mix (mat.concrete_mix_design),
 * 2D + 3D: the 1 m³ mass stack beside the absolute-volume stack, and
 * the same two stacks as 3D columns. Drawn from the plot payload only.
 * Heights are relative within each column (masses and volumes are
 * different quantities); the 3D columns are 1 m × 1 m in plan, stated
 * nominal.
 */
"use client";

import { useMemo } from "react";
import { IsoView } from "./IsoView";
import { wrapSvgText, wrappedExtraHeight, SvgWrappedText } from "./SvgWrappedText";
import { axisBox, type IsoFace, type V3 } from "./iso-projection";

const MONO = "JetBrains Mono, monospace";
const CEMENT = "rgb(100,116,139)";
const WATER = "rgb(31,111,235)";
const FINE = "rgb(217,179,92)";
const COARSE = "rgb(120,113,108)";
const AIR = "rgb(226,232,240)";

type Masses = { cement: number; water: number; fine: number; coarse: number };
type Volumes = { cement: number; water: number; air: number; fine: number; coarse: number };

const MASS_ROWS: { key: keyof Masses; label: string; color: string }[] = [
  { key: "cement", label: "Cement", color: CEMENT },
  { key: "water", label: "Water", color: WATER },
  { key: "fine", label: "Fine agg.", color: FINE },
  { key: "coarse", label: "Coarse agg.", color: COARSE },
];
const VOL_ROWS: { key: keyof Volumes; label: string; color: string }[] = [
  { key: "cement", label: "Cement", color: CEMENT },
  { key: "water", label: "Water", color: WATER },
  { key: "air", label: "Air", color: AIR },
  { key: "fine", label: "Fine agg.", color: FINE },
  { key: "coarse", label: "Coarse agg.", color: COARSE },
];

export function MixStacks({
  masses = { cement: 0, water: 0, fine: 0, coarse: 0 },
  volumes = { cement: 0, water: 0, air: 0, fine: 0, coarse: 0 },
  totalMass = 0,
  fCr = 0,
  wcRatio = 0,
  ratioFine = 0,
  ratioCoarse = 0,
  className,
}: {
  masses?: Masses;
  volumes?: Volumes;
  totalMass?: number;
  fCr?: number;
  wcRatio?: number;
  ratioFine?: number;
  ratioCoarse?: number;
  className?: string;
}) {
  const W = 460;
  // Footer is 73 glyphs at 10px mono from x = 60 — 498 units, 38 past the
  // right edge. Wrap it and grow the viewBox for the extra line.
  const FOOT = wrapSvgText(
    `Ratio 1 : ${ratioFine} : ${ratioCoarse} (cement : fine : coarse) · f_cr ${fCr} MPa · w/c ${wcRatio}`,
    W - 60 - 8,
    10,
  );
  const H = 320 + wrappedExtraHeight(FOOT, 14);
  const colW = 110;
  const massX = 90;
  const volX = 280;
  const top = 56;
  const stackH = 190;
  const massTotal = MASS_ROWS.reduce((s, r) => s + masses[r.key], 0);
  const volTotal = VOL_ROWS.reduce((s, r) => s + volumes[r.key], 0);
  let my = top;
  let vy = top;
  const ariaLabel =
    `One cubic metre of concrete: cement ${masses.cement}, water ${masses.water}, fine aggregate ${masses.fine}, ` +
    `coarse aggregate ${masses.coarse} kg/m³ (total ${totalMass} kg/m³), ratio 1 : ${ratioFine} : ${ratioCoarse}, ` +
    `target mean strength ${fCr} MPa, w/c ${wcRatio}.`;

  return (
    <figure className={className}>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={ariaLabel}>
        <text x={230} y={20} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 11, fontFamily: MONO }}>
          1 m³ of concrete — masses & absolute volumes
        </text>
        <text x={massX + colW / 2} y={top - 8} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          masses (kg/m³)
        </text>
        {MASS_ROWS.map((r) => {
          const h = massTotal > 0 ? (masses[r.key] / massTotal) * stackH : 0;
          const el = (
            <g key={r.key}>
              <rect x={massX} y={my} width={colW} height={Math.max(3, h)} fill={r.color} />
              <text x={massX + colW / 2} y={my + Math.max(10, h / 2) + 3} textAnchor="middle" fill="var(--surface)" style={{ fontSize: 10, fontFamily: MONO }}>
                {masses[r.key]}
              </text>
              <text x={massX - 6} y={my + Math.max(10, h / 2) + 3} textAnchor="end" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
                {r.label}
              </text>
            </g>
          );
          my += h;
          return el;
        })}
        <text x={volX + colW / 2} y={top - 8} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          volumes (m³)
        </text>
        {VOL_ROWS.map((r) => {
          const h = volTotal > 0 ? (volumes[r.key] / volTotal) * stackH : 0;
          const el = (
            <g key={r.key}>
              <rect x={volX} y={vy} width={colW} height={Math.max(3, h)} fill={r.color} stroke="var(--border)" />
              <text x={volX + colW / 2} y={vy + Math.max(10, h / 2) + 3} textAnchor="middle" fill={r.key === "air" ? "var(--text-muted)" : "var(--surface)"} style={{ fontSize: 10, fontFamily: MONO }}>
                {volumes[r.key]}
              </text>
              <text x={W - 4} y={vy + Math.max(10, h / 2) + 3} textAnchor="end" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
                {r.label}
              </text>
            </g>
          );
          vy += h;
          return el;
        })}
        <text x={massX} y={top + stackH + 18} fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          total {totalMass} kg/m³
        </text>
        <text x={volX} y={top + stackH + 18} fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          ΣV = 1.000 m³
        </text>
        <SvgWrappedText lines={FOOT} x={60} y={H - 8} size={10} anchor="start" lineHeight={14} grow="up" />
      </svg>
    </figure>
  );
}

export function MixProportions3D({
  masses = { cement: 0, water: 0, fine: 0, coarse: 0 },
  volumes = { cement: 0, water: 0, air: 0, fine: 0, coarse: 0 },
  totalMass = 0,
  fCr = 0,
  className,
}: {
  masses?: Masses;
  volumes?: Volumes;
  totalMass?: number;
  fCr?: number;
  className?: string;
}) {
  const gap = 0.7;
  const faces = useMemo<IsoFace[]>(() => {
    const out: IsoFace[] = [];
    // Mass column at x 0..1: heights are mass/1000 (m per tonne/m³).
    let y = 0;
    for (const r of MASS_ROWS) {
      const h = masses[r.key] / 1000;
      if (h > 0) out.push(...axisBox([0, y, 0], [1, y + h, 1], r.color));
      y += h;
    }
    // Volume column at x 1+gap..2+gap: heights are the volumes (m³).
    y = 0;
    for (const r of VOL_ROWS) {
      const h = volumes[r.key];
      if (h > 0) out.push(...axisBox([1 + gap, y, 0], [2 + gap, y + h, 1], r.color));
      y += h;
    }
    return out;
  }, [masses, volumes]);
  const massH = MASS_ROWS.reduce((s, r) => s + masses[r.key] / 1000, 0);
  const volH = VOL_ROWS.reduce((s, r) => s + volumes[r.key], 0);
  const topY = Math.max(massH, volH);

  if (massH <= 0) return <p className="text-sm text-muted">No mix proportions in this result.</p>;

  const extra: V3[] = [
    [0.5, topY + 0.4, 0.5],
    [1.5 + gap, topY + 0.4, 0.5],
    [0.5, -0.4, 0.5],
    [1.5 + gap, -0.4, 0.5],
  ];
  return (
    <IsoView
      faces={faces}
      ariaLabel={
        `Concrete mix in 3D: masses per cubic metre — cement ${masses.cement}, water ${masses.water}, ` +
        `fine ${masses.fine}, coarse ${masses.coarse} kg/m³ (total ${totalMass}); volumes sum to 1 m³. ` +
        `Target mean strength ${fCr} MPa.`
      }
      extraPoints={extra}
      className={className}
      footer={
        <>
          Masses beside absolute volumes; plan 1 m × 1 m (stated nominal — the payload carries
          relative masses and volumes). Heights are relative within each column. Drag to orbit, or
          use Front / Iso / Top / Side.
        </>
      }
    >
      {(toScreen) => {
        const massLabel = toScreen([0.5, -0.4, 0.5]);
        const volLabel = toScreen([1.5 + gap, -0.4, 0.5]);
        const massTop = toScreen([0.5, topY + 0.4, 0.5]);
        const volTop = toScreen([1.5 + gap, topY + 0.4, 0.5]);
        return (
          <g>
            <text x={massLabel.x} y={massLabel.y} textAnchor="middle" fill="var(--text-muted)" stroke="var(--bg)" strokeWidth={3} paintOrder="stroke" fontSize={11} fontFamily={MONO}>
              masses · {totalMass} kg/m³
            </text>
            <text x={volLabel.x} y={volLabel.y} textAnchor="middle" fill="var(--text-muted)" stroke="var(--bg)" strokeWidth={3} paintOrder="stroke" fontSize={11} fontFamily={MONO}>
              volumes · ΣV 1.000 m³
            </text>
            <text x={massTop.x} y={massTop.y} textAnchor="middle" fill="var(--text-muted)" stroke="var(--bg)" strokeWidth={3} paintOrder="stroke" fontSize={11} fontFamily={MONO}>
              cement {masses.cement} kg
            </text>
            <text x={volTop.x} y={volTop.y} textAnchor="middle" fill="var(--text-muted)" stroke="var(--bg)" strokeWidth={3} paintOrder="stroke" fontSize={11} fontFamily={MONO}>
              coarse {volumes.coarse} m³
            </text>
          </g>
        );
      }}
    </IsoView>
  );
}
