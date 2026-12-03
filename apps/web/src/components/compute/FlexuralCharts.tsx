/**
 * FlexuralCharts — the flexural-strength prism (mat.flexural_strength),
 * 2D + 3D: the prism elevation with the support and load positions for
 * the loading arrangement, the per-specimen modulus-of-rupture bars,
 * and the 3D prism. Drawn from the plot payload only. The elevation
 * shows geometry and load positions only — no forces: each specimen
 * broke at a different load, so no single force is drawable. Loads are
 * drawn as nominal markers; the prism is drawn at its own size.
 */
"use client";

import { useMemo } from "react";
import { IsoView } from "./IsoView";
import { wrapSvgText, wrappedExtraHeight, SvgWrappedText } from "./SvgWrappedText";
import { axisBox, type IsoFace, type V3 } from "./iso-projection";
import { niceAxis, fmtTick } from "./plot-utils";

const MONO = "JetBrains Mono, monospace";
const PRISM = "rgb(148,163,184)";
const LOAD = "rgb(220,38,38)";

export function FlexuralPrismDiagram({
  loading = "third_point",
  spanMm = 0,
  widthMm = 0,
  depthMm = 0,
  fRm = 0,
  fRk = null,
  specified = null,
  className,
}: {
  loading?: string;
  spanMm?: number;
  widthMm?: number;
  depthMm?: number;
  fRm?: number;
  fRk?: number | null;
  specified?: number | null;
  className?: string;
}) {
  const W = 460;
  const H = 300;
  const x0 = 80;
  const x1 = 400;
  const barY = 120;
  const barH = 48;
  const xOf = (mm: number) => x0 + (mm / Math.max(spanMm, 1)) * (x1 - x0);
  const loadPositions = loading === "centre_point" ? [spanMm / 2] : [spanMm / 3, (2 * spanMm) / 3];
  const supportX = [xOf(0), xOf(spanMm)];
  const ariaLabel =
    `Flexural prism ${widthMm} × ${depthMm} mm on a ${spanMm} mm span, ` +
    `${loading === "centre_point" ? "centre-point loading" : "third-point loading"}: ` +
    `mean modulus of rupture ${fRm} MPa` +
    (fRk != null ? `, characteristic ${fRk} MPa` : ", characteristic value needs at least two specimens") +
    (specified != null ? ` against specified ${specified} MPa.` : ".");

  return (
    <figure className={className}>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={ariaLabel}>
        <text x={230} y={20} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 11, fontFamily: MONO }}>
          Flexural prism — {loading === "centre_point" ? "centre-point" : "third-point"} loading
        </text>
        {/* prism elevation, width drawn in scale with the span */}
        <rect x={x0} y={barY} width={x1 - x0} height={barH} fill={PRISM} />
        <text x={(x0 + x1) / 2} y={barY + barH / 2 + 4} textAnchor="middle" fill="var(--surface)" style={{ fontSize: 10, fontFamily: MONO }}>
          {widthMm} × {depthMm} mm prism
        </text>
        {/* supports */}
        {supportX.map((sx, i) => (
          <g key={i}>
            <polygon points={`${sx - 8},${barY + barH + 16} ${sx + 8},${barY + barH + 16} ${sx},${barY + barH}`} fill="var(--text-muted)" />
          </g>
        ))}
        <text x={x0} y={barY + barH + 34} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          0
        </text>
        <text x={x1} y={barY + barH + 34} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          L {spanMm} mm
        </text>
        {/* load positions (nominal markers, not forces) */}
        {loadPositions.map((lp) => (
          <g key={lp}>
            <line x1={xOf(lp)} y1={barY - 34} x2={xOf(lp)} y2={barY - 6} stroke={LOAD} strokeWidth={2} />
            <polygon points={`${xOf(lp) - 5},${barY - 6} ${xOf(lp) + 5},${barY - 6} ${xOf(lp)},${barY + 2}`} fill={LOAD} />
            <text x={xOf(lp)} y={barY - 40} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
              L/{loading === "centre_point" ? 2 : 3}
            </text>
          </g>
        ))}
        <text x={x0} y={barY + barH + 56} fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          f_rm {fRm} MPa · f_rk {fRk != null ? `${fRk} MPa` : "—"} · f_spec {specified != null ? `${specified} MPa` : "—"}
        </text>
        {/* Note: the two lines were 81 and 73 glyphs at 10px mono from x = 80
            — 566 and 518 units, past the right edge. Wrap the sentence as
            one block; three lines at 240/256/272 still fit H = 300. */}
        <SvgWrappedText
          lines={wrapSvgText(
            "Load markers show positions only — each specimen broke at a different load, so no single force is drawable here; per-specimen values are in the bars below.",
            W - 80 - 8,
            10,
          )}
          x={x0}
          y={barY + barH + 72}
          size={10}
          anchor="start"
          lineHeight={16}
          grow="down"
        />
      </svg>
    </figure>
  );
}

export function FlexuralSpecimenBars({
  specimens = [],
  fRm = 0,
  fRk = null,
  specified = null,
  className,
}: {
  specimens?: { loadKn: number; fR: number }[];
  fRm?: number;
  fRk?: number | null;
  specified?: number | null;
  className?: string;
}) {
  const W = 460;
  // Footer is 101 glyphs at 10px mono from x = 110 — 716 units, 256 past
  // the right edge. Wrap it; the viewBox grows if the extra lines need it.
  const FOOT = wrapSvgText(
    `f_rm ${fRm} MPa${fRk != null ? ` · f_rk ${fRk} MPa` : " · f_rk needs at least two specimens"} — characteristic value uses the fractile factor over the sample spread.`,
    W - 110 - 8,
    10,
  );
  const footY = 44 + specimens.length * 40 + 34;
  const H = Math.max(240, footY + wrappedExtraHeight(FOOT, 14) + 10);
  const x0 = 110;
  const x1 = 400;
  const maxF = Math.max(...specimens.map((s) => s.fR), specified ?? 0, 1);
  const axis = niceAxis(maxF, 4);
  const xOf = (v: number) => x0 + (v / axis.max) * (x1 - x0);
  const ariaLabel =
    `Modulus of rupture per specimen: ` +
    specimens.map((s, i) => `specimen ${i + 1}: ${s.loadKn} kN → ${s.fR} MPa`).join("; ") +
    `. Mean ${fRm} MPa` +
    (fRk != null ? `, characteristic ${fRk} MPa` : "") +
    (specified != null ? `, specified ${specified} MPa.` : ".");
  return (
    <figure className={className}>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={ariaLabel}>
        <text x={230} y={20} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 11, fontFamily: MONO }}>
          Modulus of rupture per specimen
        </text>
        {axis.ticks.map((t) => (
          <g key={t}>
            <line x1={xOf(t)} y1={44} x2={xOf(t)} y2={44 + specimens.length * 40} stroke="var(--border)" strokeWidth={1} />
            <text x={xOf(t)} y={44 + specimens.length * 40 + 16} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
              {fmtTick(t)}
            </text>
          </g>
        ))}
        {specimens.map((s, i) => {
          const y = 56 + i * 40;
          return (
            <g key={i}>
              <text x={x0 - 8} y={y + 14} textAnchor="end" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
                #{i + 1} · {s.loadKn} kN
              </text>
              <rect x={x0} y={y} width={Math.max(2, xOf(s.fR) - x0)} height={22} fill="var(--accent)" opacity={0.85} />
              <text x={xOf(s.fR) + 6} y={y + 14} fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
                {s.fR} MPa
              </text>
            </g>
          );
        })}
        {specified != null && (
          <>
            <line x1={xOf(specified)} y1={44} x2={xOf(specified)} y2={44 + specimens.length * 40} stroke="var(--text-muted)" strokeWidth={1.5} strokeDasharray="6 3" />
            <text x={xOf(specified)} y={36} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
              f_spec {specified}
            </text>
          </>
        )}
        <SvgWrappedText lines={FOOT} x={x0} y={footY} size={10} anchor="start" lineHeight={14} grow="down" />
      </svg>
    </figure>
  );
}

export function FlexuralPrism3D({
  loading = "third_point",
  spanMm = 0,
  widthMm = 0,
  depthMm = 0,
  fRm = 0,
  fRk = null,
  className,
}: {
  loading?: string;
  spanMm?: number;
  widthMm?: number;
  depthMm?: number;
  fRm?: number;
  fRk?: number | null;
  className?: string;
}) {
  const faces = useMemo<IsoFace[]>(() => {
    if (!(spanMm > 0) || !(widthMm > 0) || !(depthMm > 0)) return [];
    const out: IsoFace[] = [];
    out.push(...axisBox([0, 0, 0], [spanMm, depthMm, widthMm], PRISM));
    const loadPositions = loading === "centre_point" ? [spanMm / 2] : [spanMm / 3, (2 * spanMm) / 3];
    for (const lp of loadPositions) {
      out.push(...axisBox([lp - 6, depthMm, widthMm / 2 - 6], [lp + 6, depthMm + 24, widthMm / 2 + 6], LOAD));
    }
    return out;
  }, [loading, spanMm, widthMm, depthMm]);

  if (!(spanMm > 0) || !(widthMm > 0) || !(depthMm > 0)) return <p className="text-sm text-muted">No prism in this result.</p>;

  const extra: V3[] = [
    [spanMm / 2, depthMm + 110, widthMm / 2],
    [0, -40, widthMm / 2],
    [spanMm, -40, widthMm / 2],
  ];
  return (
    <IsoView
      faces={faces}
      ariaLabel={
        `Flexural prism in 3D: ${widthMm} × ${depthMm} mm, ${spanMm} mm span, ` +
        `${loading === "centre_point" ? "centre-point" : "third-point"} loading. ` +
        `Mean modulus of rupture ${fRm} MPa` +
        (fRk != null ? `, characteristic ${fRk} MPa.` : ".")
      }
      extraPoints={extra}
      className={className}
      footer={
        <>
          Prism {spanMm} × {widthMm} × {depthMm} mm at its own size; the red markers show load
          positions only (24 mm high, stated nominal — each specimen broke at a different load, so
          no single force is drawn). Drag to orbit, or use Front / Iso / Top / Side.
        </>
      }
    >
      {(toScreen) => {
        const top = toScreen([spanMm / 2, depthMm + 110, widthMm / 2]);
        const left = toScreen([0, -40, widthMm / 2]);
        const right = toScreen([spanMm, -40, widthMm / 2]);
        return (
          <g>
            <text x={top.x} y={top.y} textAnchor="middle" fill="var(--text-muted)" stroke="var(--bg)" strokeWidth={3} paintOrder="stroke" fontSize={11} fontFamily={MONO}>
              {loading === "centre_point" ? "centre-point" : "third-point"} · f_rm {fRm} MPa
            </text>
            <text x={left.x} y={left.y} textAnchor="middle" fill="var(--text-muted)" stroke="var(--bg)" strokeWidth={3} paintOrder="stroke" fontSize={11} fontFamily={MONO}>
              0
            </text>
            <text x={right.x} y={right.y} textAnchor="middle" fill="var(--text-muted)" stroke="var(--bg)" strokeWidth={3} paintOrder="stroke" fontSize={11} fontFamily={MONO}>
              L {spanMm} mm
            </text>
          </g>
        );
      }}
    </IsoView>
  );
}
