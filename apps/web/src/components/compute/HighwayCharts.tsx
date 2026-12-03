/**
 * HighwayCharts — the highway segment (trn.highway_capacity), 2D + 3D:
 * the lane plan with cars at the engine's mean vehicle spacing, the
 * demand-vs-capacity bars and the LOS scale; the 3D road with one car
 * per spacing in each lane. Drawn from the plot payload only. The lane
 * width (3.65 m, a standard 12 ft lane) is nominal — the module carries
 * none. The 3D road is three spacings long, per the payload.
 */
"use client";

import { useMemo } from "react";
import { IsoView } from "./IsoView";
import { axisBox, type IsoFace, type V3 } from "./iso-projection";
import { fmtTick } from "./plot-utils";
import { wrapSvgText, wrappedExtraHeight, SvgWrappedText } from "./SvgWrappedText";

const MONO = "JetBrains Mono, monospace";
const ROAD = "rgb(100,116,139)";
const CAR = "rgb(31,111,235)";
const LOS_BANDS: { letter: string; max: number }[] = [
  { letter: "A", max: 11 },
  { letter: "B", max: 18 },
  { letter: "C", max: 26 },
  { letter: "D", max: 35 },
  { letter: "E", max: 45 },
  { letter: "F", max: 60 },
];

export function HighwayPlan({
  facility = "freeway",
  numLanes = 1,
  vp = 0,
  capLane = 0,
  capTotal = 0,
  vcRatio = 0,
  density = 0,
  los = "",
  ffs = 0,
  spacingM = null,
  lengthM = null,
  laneWidthM = 3.65,
  className,
}: {
  facility?: string;
  numLanes?: number;
  vp?: number;
  capLane?: number;
  capTotal?: number;
  vcRatio?: number;
  density?: number;
  los?: string;
  ffs?: number;
  spacingM?: number | null;
  lengthM?: number | null;
  laneWidthM?: number;
  className?: string;
}) {
  const W = 460;
  const x0 = 50;
  const x1 = 440;
  const len = lengthM ?? 1;
  // The spacing line (mid-figure) and the FFS footer are start-anchored at
  // x = 50 and run past the right edge (by 64 and 40). Wrap both inside the
  // viewBox; the spacing line grows down into the demand/capacity block,
  // so that block and the LOS scale shift down by its extra lines, and the
  // height grows for both wraps.
  const LINE1 = wrapSvgText(
    `${len} m drawn (three spacings) · mean spacing ${spacingM != null ? fmtTick(spacingM) : "—"} m/vehicle/lane · lane ${laneWidthM} m`,
    W - x0 - 8,
    10,
  );
  const FOOT2 = wrapSvgText(
    "Speed is held at FFS — near capacity the true density and LOS can be worse.",
    W - x0 - 8,
    10,
  );
  const H = 340 + wrappedExtraHeight(LINE1, 14) + wrappedExtraHeight(FOOT2, 14);
  const planTop = 48;
  const laneH = 22;
  const planH = Math.max(1, numLanes) * laneH;
  const xOf = (m: number) => x0 + (m / len) * (x1 - x0);
  const carW = Math.max(4, xOf(4.5) - x0);
  // LOS scale: density 0..60 pc/mi/ln
  const losX0 = 50;
  const losX1 = 440;
  const losY = 236 + wrappedExtraHeight(LINE1, 14);
  const losOf = (d: number) => losX0 + (Math.min(d, 60) / 60) * (losX1 - losX0);
  const ariaLabel =
    `${facility} segment, ${numLanes} lanes, free-flow speed ${ffs} mph: demand ${vp} pc/h/ln ` +
    `against capacity ${capLane} pc/h/ln (v/c ${vcRatio}), density ${density} pc/mi/ln, LOS ${los}.`;

  return (
    <figure className={className}>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={ariaLabel}>
        <text x={230} y={20} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 11, fontFamily: MONO }}>
          {facility} — {numLanes} lanes, FFS {ffs} mph
        </text>
        {/* lane plan */}
        <rect x={x0} y={planTop} width={x1 - x0} height={planH} fill="none" stroke="var(--text-muted)" strokeWidth={1.5} />
        {Array.from({ length: Math.max(0, numLanes - 1) }, (_, i) => (
          <line key={i} x1={x0} y1={planTop + (i + 1) * laneH} x2={x1} y2={planTop + (i + 1) * laneH} stroke="var(--text-muted)" strokeWidth={1} strokeDasharray="8 6" />
        ))}
        {spacingM != null &&
          Array.from({ length: Math.max(1, numLanes) }, (_, lane) =>
            [0, 1, 2].map((k) => {
              const cx = xOf(k * spacingM);
              if (cx > x1 - carW) return null;
              return (
                <rect key={`${lane}-${k}`} x={cx} y={planTop + lane * laneH + 4} width={carW} height={laneH - 8} rx={2} fill={CAR} opacity={0.85} />
              );
            }),
          )}
        <SvgWrappedText
          lines={LINE1}
          x={x0}
          y={planTop + planH + 16}
          size={10}
          anchor="start"
          lineHeight={14}
          grow="down"
        />
        {/* demand vs capacity */}
        <text x={x0} y={planTop + planH + 40 + wrappedExtraHeight(LINE1, 14)} fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          demand v_p {vp} pc/h/ln
        </text>
        <rect x={x0} y={planTop + planH + 46 + wrappedExtraHeight(LINE1, 14)} width={((x1 - x0) * vp) / Math.max(capLane, 1)} height={14} fill="var(--accent)" />
        <text x={x0} y={planTop + planH + 80 + wrappedExtraHeight(LINE1, 14)} fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          capacity {capLane} pc/h/ln/lane · {capTotal} pc/h total · v/c {vcRatio}
        </text>
        <rect x={x0} y={planTop + planH + 86 + wrappedExtraHeight(LINE1, 14)} width={x1 - x0} height={14} fill="var(--accent)" opacity={0.35} />
        {/* LOS scale */}
        <text x={x0} y={losY - 22} fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          Density {density} pc/mi/ln → LOS {los}
        </text>
        {LOS_BANDS.map((b, i) => {
          const lo = i === 0 ? 0 : LOS_BANDS[i - 1].max;
          const bx0 = losOf(lo);
          const bx1 = losOf(b.max);
          return (
            <g key={b.letter}>
              <rect x={bx0} y={losY - 12} width={Math.max(2, bx1 - bx0)} height={18} fill="var(--accent)" opacity={b.letter === los ? 1 : 0.25} />
              <text x={(bx0 + bx1) / 2} y={losY + 1} textAnchor="middle" fill={b.letter === los ? "var(--surface)" : "var(--text-muted)"} style={{ fontSize: 10, fontFamily: MONO }}>
                {b.letter}
              </text>
            </g>
          );
        })}
        <line x1={losOf(density)} y1={losY - 20} x2={losOf(density)} y2={losY + 14} stroke="var(--text-muted)" strokeWidth={1.5} />
        <text x={x0} y={losY + 30} fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          A ≤ 11 · B ≤ 18 · C ≤ 26 · D ≤ 35 · E ≤ 45 · F above 45 or v/c &gt; 1
        </text>
        <SvgWrappedText
          lines={FOOT2}
          x={x0}
          y={losY + 46 + wrappedExtraHeight(FOOT2, 14)}
          size={10}
          anchor="start"
          lineHeight={14}
          grow="up"
        />
      </svg>
    </figure>
  );
}

export function Highway3D({
  numLanes = 1,
  vp = 0,
  capLane = 0,
  density = 0,
  los = "",
  ffs = 0,
  spacingM = null,
  lengthM = null,
  laneWidthM = 3.65,
  className,
}: {
  numLanes?: number;
  vp?: number;
  capLane?: number;
  density?: number;
  los?: string;
  ffs?: number;
  spacingM?: number | null;
  lengthM?: number | null;
  laneWidthM?: number;
  className?: string;
}) {
  const width = numLanes * laneWidthM;
  const len = lengthM ?? 0;
  const CAR_LEN = 4.5;
  const CAR_W = 1.8;
  const CAR_H = 1.5;
  const faces = useMemo<IsoFace[]>(() => {
    if (!(len > 0) || !(width > 0)) return [];
    const out: IsoFace[] = [];
    out.push(...axisBox([0, -0.2, 0], [len, 0, width], ROAD));
    if (spacingM != null && spacingM > 0) {
      for (let lane = 0; lane < numLanes; lane++) {
        const zc = lane * laneWidthM + laneWidthM / 2;
        for (let k = 0; k < 3; k++) {
          const x = k * spacingM;
          if (x + CAR_LEN > len) continue;
          out.push(...axisBox([x, 0, zc - CAR_W / 2], [x + CAR_LEN, CAR_H, zc + CAR_W / 2], CAR));
        }
      }
    }
    return out;
  }, [len, width, numLanes, laneWidthM, spacingM]);

  if (!(len > 0)) return <p className="text-sm text-muted">No highway segment in this result.</p>;

  const extra: V3[] = [
    [len / 2, 3.2, width / 2],
    [0, -1.4, width + 1.5],
    [len, -1.4, width + 1.5],
  ];
  return (
    <IsoView
      faces={faces}
      ariaLabel={
        `Highway in 3D: ${numLanes} lanes, ${len} m long, one car per ${spacingM ?? "—"} m spacing in each lane. ` +
        `Demand ${vp} against capacity ${capLane} pc/h/ln, density ${density} pc/mi/ln, LOS ${los}, free-flow speed ${ffs} mph.`
      }
      extraPoints={extra}
      className={className}
      footer={
        <>
          Road {len} m long (three mean spacings) by {fmtTick(width)} m wide; lanes {laneWidthM} m
          (stated nominal — the module carries no lane width); cars 4.5 m long, stated nominal.
          Drag to orbit, or use Front / Iso / Top / Side.
        </>
      }
    >
      {(toScreen) => {
        const top = toScreen([len / 2, 3.2, width / 2]);
        const left = toScreen([0, -1.4, width + 1.5]);
        const right = toScreen([len, -1.4, width + 1.5]);
        return (
          <g>
            <text x={top.x} y={top.y} textAnchor="middle" fill="var(--text-muted)" stroke="var(--bg)" strokeWidth={3} paintOrder="stroke" fontSize={11} fontFamily={MONO}>
              {numLanes} lanes · LOS {los} · v/c {fmtTick(vp / Math.max(capLane, 1))}
            </text>
            <text x={left.x} y={left.y} textAnchor="middle" fill="var(--text-muted)" stroke="var(--bg)" strokeWidth={3} paintOrder="stroke" fontSize={11} fontFamily={MONO}>
              0 m
            </text>
            <text x={right.x} y={right.y} textAnchor="middle" fill="var(--text-muted)" stroke="var(--bg)" strokeWidth={3} paintOrder="stroke" fontSize={11} fontFamily={MONO}>
              {len} m
            </text>
          </g>
        );
      }}
    </IsoView>
  );
}
