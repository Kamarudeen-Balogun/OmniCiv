/**
 * RigidSlabCharts — the rigid-pavement slab (transport.pavement_rigid),
 * 2D + 3D: the slab plan (2l × 2l) with the interior, edge and corner
 * load positions and their Westergaard stresses, the stress bars against
 * the flexural strength, and the 3D slab with the three loads on it.
 * Drawn from the plot payload only. The plan is 2l × 2l because the
 * radius of relative stiffness is the slab's influence size, not a plan
 * input — the module carries no slab length or width.
 */
"use client";

import { useMemo } from "react";
import { IsoView } from "./IsoView";
import { axisBox, type IsoFace, type V3 } from "./iso-projection";
import { cylinderY } from "./cylinderY";
import { niceAxis, fmtTick } from "./plot-utils";
import { wrapSvgText, wrappedExtraHeight, SvgWrappedText } from "./SvgWrappedText";

const MONO = "JetBrains Mono, monospace";
const SLAB = "rgb(148,163,184)";
const LOAD = "rgb(220,38,38)";

export function RigidSlabDiagram({
  hMm = 0,
  lMm = 0,
  bMm = 0,
  aMm = 0,
  loadKn = 0,
  sigmaI = 0,
  sigmaE = 0,
  sigmaC = 0,
  sigmaMax = 0,
  srI = 0,
  srE = 0,
  srC = 0,
  fR = 0,
  governing = "",
  className,
}: {
  hMm?: number;
  lMm?: number;
  bMm?: number;
  aMm?: number;
  loadKn?: number;
  sigmaI?: number;
  sigmaE?: number;
  sigmaC?: number;
  sigmaMax?: number;
  srI?: number;
  srE?: number;
  srC?: number;
  fR?: number;
  governing?: string;
  className?: string;
}) {
  const W = 460;
  const planX = 40;
  // Footers 1 and 3 are start-anchored at x = 40 and run past the right
  // edge (by 30 and 66). Wrap them inside the viewBox and grow the height
  // for the extra lines; the governing line between them stays one line.
  const FOOT1 = wrapSvgText(
    `plan 2l × 2l = ${fmtTick(2 * lMm)} mm · h ${hMm} mm · l ${lMm} mm · b ${bMm} mm · a ${aMm} mm`,
    W - planX - 8,
    10,
  );
  const FOOT3 = wrapSvgText(
    "corner stress is tension at the TOP of the slab; interior and edge at the bottom.",
    W - planX - 8,
    10,
  );
  const H = 320 + wrappedExtraHeight(FOOT1, 14) + wrappedExtraHeight(FOOT3, 14);
  const planY = 44;
  const planS = 200;
  const half = lMm; // plan is 2l × 2l
  const px = (mm: number) => (mm / (2 * half)) * planS;
  const cx = planX + planS / 2;
  const cy = planY + planS / 2;
  const rB = px(bMm);
  const rA = px(aMm);
  const ariaLabel =
    `Rigid slab ${fmtTick(2 * lMm)} by ${fmtTick(2 * lMm)} mm in plan (2l), ${hMm} mm thick. ` +
    `Wheel load ${loadKn} kN: interior stress ${sigmaI} MPa, edge ${sigmaE} MPa, corner ${sigmaC} MPa; ` +
    `governing ${governing} at ${sigmaMax} MPa against f_r ${fR} MPa.`;

  return (
    <figure className={className}>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={ariaLabel}>
        <text x={230} y={20} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 11, fontFamily: MONO }}>
          Rigid slab — Westergaard load positions
        </text>
        <rect x={planX} y={planY} width={planS} height={planS} fill="none" stroke="var(--text-muted)" strokeWidth={1.5} />
        {/* interior: resisting circle at the centre */}
        <circle cx={cx} cy={cy} r={Math.max(6, rB)} fill="none" stroke={LOAD} strokeWidth={1.5} />
        <circle cx={cx} cy={cy} r={Math.max(2, rA)} fill={LOAD} />
        <text x={cx} y={cy - Math.max(10, rB) - 6} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          interior σ_i {sigmaI} · SR {srI}
        </text>
        {/* edge: contact circle at the mid-right edge */}
        <circle cx={planX + planS} cy={cy} r={Math.max(3, rA)} fill={LOAD} />
        <text x={planX + planS - 4} y={cy + 26} textAnchor="end" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          edge σ_e {sigmaE} · SR {srE}
        </text>
        {/* corner: contact circle at the top-right corner */}
        <circle cx={planX + planS} cy={planY} r={Math.max(3, rA)} fill={LOAD} />
        <text x={planX + planS - 4} y={planY - 6} textAnchor="end" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          corner σ_c {sigmaC} · SR {srC}
        </text>
        <SvgWrappedText
          lines={FOOT1}
          x={planX}
          y={planY + planS + 18}
          size={10}
          anchor="start"
          lineHeight={14}
          grow="down"
        />
        <text x={planX} y={planY + planS + 34 + wrappedExtraHeight(FOOT1, 14)} fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          governing: {governing} {sigmaMax} MPa (U {fR > 0 ? fmtTick(sigmaMax / fR) : "—"})
        </text>
        <SvgWrappedText
          lines={FOOT3}
          x={planX}
          y={planY + planS + 50 + wrappedExtraHeight(FOOT1, 14) + wrappedExtraHeight(FOOT3, 14)}
          size={10}
          anchor="start"
          lineHeight={14}
          grow="up"
        />
      </svg>
    </figure>
  );
}

export function RigidStressBars({
  sigmaI = 0,
  sigmaE = 0,
  sigmaC = 0,
  fR = 0,
  governing = "",
  className,
}: {
  sigmaI?: number;
  sigmaE?: number;
  sigmaC?: number;
  fR?: number;
  governing?: string;
  className?: string;
}) {
  const W = 460;
  const x0 = 90;
  const x1 = 400;
  // The footer is start-anchored at x = 90 and runs 224 past the right
  // edge. Wrap it inside the viewBox and grow the height for the extra
  // line; its first baseline stays at the original y = 212.
  const FOOT = wrapSvgText(
    "A ratio above 0.45 means a finite fatigue life, not an overstress — the check fails only above f_r.",
    W - x0 - 8,
    10,
  );
  const H = 220 + wrappedExtraHeight(FOOT, 14);
  const rows = [
    { label: "interior σ_i", v: sigmaI },
    { label: "edge σ_e", v: sigmaE },
    { label: "corner σ_c", v: sigmaC },
  ];
  const axis = niceAxis(Math.max(fR, sigmaE, 1), 4);
  const xOf = (v: number) => x0 + (v / axis.max) * (x1 - x0);
  const ariaLabel = `Westergaard stresses against flexural strength ${fR} MPa: interior ${sigmaI}, edge ${sigmaE}, corner ${sigmaC}; governing ${governing}.`;
  return (
    <figure className={className}>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={ariaLabel}>
        <text x={230} y={20} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 11, fontFamily: MONO }}>
          Load stresses vs flexural strength f_r = {fR} MPa
        </text>
        {axis.ticks.map((t) => (
          <g key={t}>
            <line x1={xOf(t)} y1={44} x2={xOf(t)} y2={176} stroke="var(--border)" strokeWidth={1} />
            <text x={xOf(t)} y={192} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
              {fmtTick(t)}
            </text>
          </g>
        ))}
        {rows.map((r, i) => {
          const y = 56 + i * 40;
          return (
            <g key={r.label}>
              <text x={x0 - 8} y={y + 14} textAnchor="end" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
                {r.label}
              </text>
              <rect x={x0} y={y} width={Math.max(2, xOf(r.v) - x0)} height={22} fill="var(--accent)" opacity={0.85} />
              <text x={xOf(r.v) + 6} y={y + 14} fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
                {r.v} MPa
              </text>
            </g>
          );
        })}
        <line x1={xOf(fR)} y1={44} x2={xOf(fR)} y2={176} stroke="var(--text-muted)" strokeWidth={1.5} strokeDasharray="6 3" />
        <text x={xOf(fR)} y={36} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          f_r {fR}
        </text>
        <SvgWrappedText
          lines={FOOT}
          x={x0}
          y={212 + wrappedExtraHeight(FOOT, 14)}
          size={10}
          anchor="start"
          lineHeight={14}
          grow="up"
        />
      </svg>
    </figure>
  );
}

export function RigidSlab3D({
  hMm = 0,
  lMm = 0,
  bMm = 0,
  aMm = 0,
  loadKn = 0,
  sigmaI = 0,
  sigmaE = 0,
  sigmaC = 0,
  governing = "",
  className,
}: {
  hMm?: number;
  lMm?: number;
  bMm?: number;
  aMm?: number;
  loadKn?: number;
  sigmaI?: number;
  sigmaE?: number;
  sigmaC?: number;
  governing?: string;
  className?: string;
}) {
  const side = 2 * lMm;
  const faces = useMemo<IsoFace[]>(() => {
    if (!(side > 0) || !(hMm > 0)) return [];
    const out: IsoFace[] = [];
    out.push(...axisBox([0, -hMm, 0], [side, 0, side], SLAB));
    const r = Math.max(aMm, 20);
    out.push(...cylinderY(side / 2, 0, 60, r, side / 2, LOAD));
    out.push(...cylinderY(side, 0, 60, r, side / 2, LOAD));
    out.push(...cylinderY(side, 0, 60, r, side, LOAD));
    return out;
  }, [side, hMm, aMm]);

  if (!(side > 0) || !(hMm > 0)) return <p className="text-sm text-muted">No rigid slab in this result.</p>;

  const extra: V3[] = [
    [side / 2, 200, side / 2],
    [side, 200, side / 2],
    [side, 200, side],
    [side / 2, -hMm - 120, side / 2],
  ];
  return (
    <IsoView
      faces={faces}
      ariaLabel={
        `Rigid slab in 3D: ${side} by ${side} mm plan, ${hMm} mm thick, wheel load ${loadKn} kN. ` +
        `Interior stress ${sigmaI} MPa, edge ${sigmaE} MPa, corner ${sigmaC} MPa; governing ${governing}.`
      }
      extraPoints={extra}
      className={className}
      footer={
        <>
          Slab {side} × {side} mm in plan (2l) by {hMm} mm thick; the three red markers are the
          wheel loads (contact radius a = {aMm} mm, markers 60 mm high, stated nominal). The
          resisting radius b = {bMm} mm reads off the 2D plan. Drag to orbit, or use Front / Iso /
          Top / Side.
        </>
      }
    >
      {(toScreen) => {
        const interior = toScreen([side / 2, 200, side / 2]);
        const edge = toScreen([side, 200, side / 2]);
        const corner = toScreen([side, 200, side]);
        const dim = toScreen([side / 2, -hMm - 120, side / 2]);
        return (
          <g>
            <text x={interior.x} y={interior.y} textAnchor="middle" fill="var(--text-muted)" stroke="var(--bg)" strokeWidth={3} paintOrder="stroke" fontSize={11} fontFamily={MONO}>
              interior σ_i {sigmaI}
            </text>
            <text x={edge.x} y={edge.y} textAnchor="middle" fill="var(--text-muted)" stroke="var(--bg)" strokeWidth={3} paintOrder="stroke" fontSize={11} fontFamily={MONO}>
              edge σ_e {sigmaE}
            </text>
            <text x={corner.x} y={corner.y} textAnchor="middle" fill="var(--text-muted)" stroke="var(--bg)" strokeWidth={3} paintOrder="stroke" fontSize={11} fontFamily={MONO}>
              corner σ_c {sigmaC}
            </text>
            <text x={dim.x} y={dim.y} textAnchor="middle" fill="var(--text-muted)" stroke="var(--bg)" strokeWidth={3} paintOrder="stroke" fontSize={11} fontFamily={MONO}>
              {side} × {side} × {hMm} mm
            </text>
          </g>
        );
      }}
    </IsoView>
  );
}
