/**
 * TensileCharts — the steel tensile test (mat.steel_tensile), 2D + 3D:
 * the coupon (gauge length, then the broken length showing the
 * elongation) and the elastic stress–strain line from the engine's own
 * readings; the 3D view is the coupon itself. Drawn from the plot
 * payload only. Nothing is drawn beyond the elastic range: the test
 * never measured a post-yield curve, so f_u is shown as a level only.
 * The coupon length in 3D is the gauge length; the grips are not drawn
 * (the module carries no grip geometry).
 */
"use client";

import { useMemo } from "react";
import { IsoView } from "./IsoView";
import { wrapSvgText, wrappedExtraHeight, SvgWrappedText } from "./SvgWrappedText";
import { axisBox, type IsoFace, type V3 } from "./iso-projection";
import { cylinderX } from "./cylinderX";
import { niceAxis, fmtTick } from "./plot-utils";

const MONO = "JetBrains Mono, monospace";
const STEEL = "rgb(100,116,139)";

export function TensileCouponDiagram({
  shape = "round",
  diameterMm = null,
  widthMm = null,
  thicknessMm = null,
  gaugeLengthMm = 0,
  finalLengthMm = 0,
  areaMm2 = 0,
  fY = 0,
  fU = 0,
  elongationPct = 0,
  fuFyRatio = 0,
  className,
}: {
  shape?: string;
  diameterMm?: number | null;
  widthMm?: number | null;
  thicknessMm?: number | null;
  gaugeLengthMm?: number;
  finalLengthMm?: number;
  areaMm2?: number;
  fY?: number;
  fU?: number;
  elongationPct?: number;
  fuFyRatio?: number;
  className?: string;
}) {
  const W = 460;
  const H = 300;
  const x0 = 60;
  const x1 = 400;
  const barY = 90;
  const barH = 30;
  const maxLen = Math.max(finalLengthMm, gaugeLengthMm, 1);
  const xOf = (mm: number) => x0 + (mm / maxLen) * (x1 - x0);
  const section =
    shape === "round"
      ? `Ø${diameterMm ?? "—"} mm round bar`
      : `${widthMm ?? "—"} × ${thicknessMm ?? "—"} mm flat`;
  const ariaLabel =
    `Tensile coupon, ${section}, area ${areaMm2} mm². Gauge length ${gaugeLengthMm} mm stretches to ` +
    `${finalLengthMm} mm after fracture — elongation ${elongationPct}%. Yield ${fY} MPa, ultimate ${fU} MPa, ratio ${fuFyRatio}.`;

  return (
    <figure className={className}>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={ariaLabel}>
        <text x={230} y={20} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 11, fontFamily: MONO }}>
          Tensile coupon — {section}
        </text>
        {/* original gauge length */}
        <rect x={x0} y={barY} width={Math.max(2, xOf(gaugeLengthMm) - x0)} height={barH} fill={STEEL} />
        <line x1={x0} y1={barY - 8} x2={x0} y2={barY + barH + 8} stroke="var(--text-muted)" strokeWidth={1.5} />
        <line x1={xOf(gaugeLengthMm)} y1={barY - 8} x2={xOf(gaugeLengthMm)} y2={barY + barH + 8} stroke="var(--text-muted)" strokeWidth={1.5} />
        <text x={(x0 + xOf(gaugeLengthMm)) / 2} y={barY - 14} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          L₀ {gaugeLengthMm} mm
        </text>
        {/* broken length (dashed extension) */}
        <rect x={xOf(gaugeLengthMm)} y={barY + barH + 30} width={Math.max(2, xOf(finalLengthMm) - xOf(gaugeLengthMm))} height={barH} fill="none" stroke={STEEL} strokeWidth={1.5} strokeDasharray="6 3" />
        <rect x={x0} y={barY + barH + 30} width={Math.max(2, xOf(gaugeLengthMm) - x0)} height={barH} fill={STEEL} opacity={0.5} />
        <text x={(x0 + xOf(finalLengthMm)) / 2} y={barY + barH + 24} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          L_u {finalLengthMm} mm after fracture
        </text>
        <text x={x0} y={barY + barH + 86} fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          Elongation {elongationPct}% · A {areaMm2} mm²
        </text>
        <text x={x0} y={barY + barH + 102} fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          f_y {fY} MPa · f_u {fU} MPa · f_u/f_y {fuFyRatio}
        </text>
        {/* 79 glyphs at 10px mono from x = 60 — 534 units, 74 past the
            right edge. Wrap it; the second line (254) still fits H = 300. */}
        <SvgWrappedText
          lines={wrapSvgText("Pull arrows are schematic — the loads are the test readings, not a drawn force.", W - 60 - 8, 10)}
          x={x0}
          y={barY + barH + 118}
          size={10}
          anchor="start"
          lineHeight={16}
          grow="down"
        />
      </svg>
    </figure>
  );
}

export function TensileStressStrainChart({
  elasticPoints = [],
  fY = 0,
  fU = 0,
  E = null,
  className,
}: {
  elasticPoints?: { sigma: number; eps: number }[];
  fY?: number;
  fU?: number;
  E?: number | null;
  className?: string;
}) {
  const W = 460;
  // Note is one sentence split over two lines; the first line alone is
  // 81 glyphs at 10px mono from x = 64 — 520 units, 60 past the right
  // edge. Wrap it as one block and grow the viewBox for a third line.
  const NOTE = wrapSvgText(
    `${E != null ? `E = ${E.toLocaleString()} MPa (least squares through the origin).` : "No elastic readings — no modulus."} The line stops at yield: the test measured no post-yield curve, so none is drawn.`,
    W - 64 - 8,
    10,
  );
  const H = 320 + Math.max(0, NOTE.length - 2) * 16;
  const x0 = 64;
  const x1 = 440;
  const y0 = 44;
  const y1 = 246;
  const epsY = E != null && E > 0 ? fY / E : 0;
  const maxEps = Math.max(...elasticPoints.map((p) => p.eps), epsY, 1e-6) * 1.15;
  const maxSig = Math.max(fU, fY, 1) * 1.1;
  const sigAxis = niceAxis(maxSig, 4);
  const xOf = (e: number) => x0 + (e / maxEps) * (x1 - x0);
  const yOf = (s: number) => y1 - (s / sigAxis.max) * (y1 - y0);
  const line =
    elasticPoints.length > 0
      ? `M ${xOf(0).toFixed(1)},${yOf(0).toFixed(1)} L ${xOf(epsY).toFixed(1)},${yOf(fY).toFixed(1)}`
      : "";
  const ariaLabel =
    elasticPoints.length > 0
      ? `Elastic stress–strain: ${elasticPoints.length} readings on a line of slope E = ${E ?? "—"} MPa, ` +
        `yield ${fY} MPa at strain ${fmtTick(epsY)}; ultimate ${fU} MPa is a level only — no post-yield curve was measured.`
      : "No elastic readings were supplied, so no stress–strain line is drawn.";

  return (
    <figure className={className}>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={ariaLabel}>
        <text x={230} y={22} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 11, fontFamily: MONO }}>
          Elastic stress–strain — readings & fitted line
        </text>
        {sigAxis.ticks.map((t) => (
          <g key={t}>
            <line x1={x0} y1={yOf(t)} x2={x1} y2={yOf(t)} stroke="var(--border)" strokeWidth={1} />
            <text x={x0 - 6} y={yOf(t) + 3} textAnchor="end" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
              {fmtTick(t)}
            </text>
          </g>
        ))}
        <text x={18} y={(y0 + y1) / 2} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }} transform={`rotate(-90 18 ${(y0 + y1) / 2})`}>
          σ (MPa)
        </text>
        <text x={(x0 + x1) / 2} y={y1 + 32} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          ε (mm/mm)
        </text>
        {elasticPoints.length > 0 && (
          <>
            <path d={line} fill="none" stroke="var(--accent)" strokeWidth={2} />
            {elasticPoints.map((p) => (
              <circle key={p.eps} cx={xOf(p.eps)} cy={yOf(p.sigma)} r={4} fill="var(--accent)" stroke="var(--surface)" strokeWidth={1} />
            ))}
            <circle cx={xOf(epsY)} cy={yOf(fY)} r={5} fill="none" stroke="var(--accent)" strokeWidth={2} />
            <text x={Math.min(xOf(epsY) + 8, x1 - 90)} y={yOf(fY) - 8} fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
              f_y {fY} MPa
            </text>
          </>
        )}
        <line x1={x0} y1={yOf(fU)} x2={x1} y2={yOf(fU)} stroke="var(--text-muted)" strokeWidth={1.5} strokeDasharray="6 3" />
        <text x={x1 - 4} y={yOf(fU) - 6} textAnchor="end" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          f_u {fU} MPa (level only)
        </text>
        <SvgWrappedText lines={NOTE} x={x0} y={y1 + 48} size={10} anchor="start" lineHeight={16} grow="down" />
      </svg>
    </figure>
  );
}

export function TensileCoupon3D({
  shape = "round",
  diameterMm = null,
  widthMm = null,
  thicknessMm = null,
  gaugeLengthMm = 0,
  finalLengthMm = 0,
  fY = 0,
  fU = 0,
  elongationPct = 0,
  className,
}: {
  shape?: string;
  diameterMm?: number | null;
  widthMm?: number | null;
  thicknessMm?: number | null;
  gaugeLengthMm?: number;
  finalLengthMm?: number;
  fY?: number;
  fU?: number;
  elongationPct?: number;
  className?: string;
}) {
  const r = shape === "round" ? (diameterMm ?? 0) / 2 : Math.max(widthMm ?? 0, thicknessMm ?? 0) / 2;
  const faces = useMemo<IsoFace[]>(() => {
    if (!(gaugeLengthMm > 0) || !(r > 0)) return [];
    if (shape === "round") {
      return cylinderX(0, gaugeLengthMm, r, 0, 0, STEEL);
    }
    const w = widthMm ?? 0;
    const t = thicknessMm ?? 0;
    if (!(w > 0) || !(t > 0)) return [];
    return axisBox([0, -t / 2, -w / 2], [gaugeLengthMm, t / 2, w / 2], STEEL);
  }, [shape, gaugeLengthMm, r, widthMm, thicknessMm]);

  if (!(gaugeLengthMm > 0) || !(r > 0)) return <p className="text-sm text-muted">No coupon in this result.</p>;

  const extra: V3[] = [
    [gaugeLengthMm / 2, r + 14, 0],
    [0, -r - 14, 0],
    [gaugeLengthMm, -r - 14, 0],
  ];
  return (
    <IsoView
      faces={faces}
      ariaLabel={
        `Tensile coupon in 3D: ${shape === "round" ? `Ø${diameterMm} mm round bar` : `${widthMm} × ${thicknessMm} mm flat`}, ` +
        `gauge length ${gaugeLengthMm} mm stretching to ${finalLengthMm} mm (elongation ${elongationPct}%). ` +
        `Yield ${fY} MPa, ultimate ${fU} MPa.`
      }
      extraPoints={extra}
      className={className}
      footer={
        <>
          Coupon drawn to its gauge length ({gaugeLengthMm} mm) and nominal section; the grips are
          not drawn (the module carries no grip geometry). Drag to orbit, or use Front / Iso / Top /
          Side.
        </>
      }
    >
      {(toScreen) => {
        const mid = toScreen([gaugeLengthMm / 2, r + 14, 0]);
        const left = toScreen([0, -r - 14, 0]);
        const right = toScreen([gaugeLengthMm, -r - 14, 0]);
        return (
          <g>
            <text x={mid.x} y={mid.y} textAnchor="middle" fill="var(--text-muted)" stroke="var(--bg)" strokeWidth={3} paintOrder="stroke" fontSize={11} fontFamily={MONO}>
              {shape === "round" ? `Ø${diameterMm} mm` : `${widthMm} × ${thicknessMm} mm`} · f_y {fY} MPa
            </text>
            <text x={left.x} y={left.y} textAnchor="middle" fill="var(--text-muted)" stroke="var(--bg)" strokeWidth={3} paintOrder="stroke" fontSize={11} fontFamily={MONO}>
              0
            </text>
            <text x={right.x} y={right.y} textAnchor="middle" fill="var(--text-muted)" stroke="var(--bg)" strokeWidth={3} paintOrder="stroke" fontSize={11} fontFamily={MONO}>
              L₀ {gaugeLengthMm} mm → L_u {finalLengthMm} mm
            </text>
          </g>
        );
      }}
    </IsoView>
  );
}
