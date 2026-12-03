/**
 * SightDistanceCharts — the sight-distance profile (trn.sight_distance),
 * 2D + 3D: the road profile with the perception–reaction and braking
 * segments that sum to the SSD, the decision and passing distances when
 * supplied, and the provided-distance check; the 3D view is the same
 * road as a strip with the driver and the object on it. Drawn from the
 * plot payload only. The carriageway width (7.3 m, two lanes), the car
 * (4.5 m) and the object block (1 m) are stated nominal — the module
 * carries no carriageway width. The 3D road is drawn level; the grade
 * reads off the 2D profile.
 */
"use client";

import { useMemo } from "react";
import { IsoView } from "./IsoView";
import { axisBox, type IsoFace, type V3 } from "./iso-projection";
import { fmtTick } from "./plot-utils";
import { svgTextWidth } from "./SvgWrappedText";

const MONO = "JetBrains Mono, monospace";
const ROAD = "rgb(100,116,139)";
const CAR = "rgb(31,111,235)";
const OBJECT = "rgb(220,38,38)";
const GROUND = "rgb(148,163,184)";

export function SightDistanceDiagram({
  speed = 100,
  speedUnit = "km/h",
  lengthUnit = "m",
  gradePercent = 0,
  dReaction = 0,
  dBraking = 0,
  ssd = 0,
  dsd = null,
  psd = null,
  psdParts = null,
  provided = null,
  className,
}: {
  speed?: number;
  speedUnit?: string;
  lengthUnit?: string;
  gradePercent?: number;
  dReaction?: number;
  dBraking?: number;
  ssd?: number;
  dsd?: number | null;
  psd?: number | null;
  psdParts?: { d1: number; d2: number; d3: number; d4: number } | null;
  provided?: number | null;
  className?: string;
}) {
  const W = 460;
  const H = 320;
  const x0 = 56;
  const x1 = 440;
  const maxDist = Math.max(ssd, dsd ?? 0, psd ?? 0, provided ?? 0, 1);
  const xOf = (d: number) => x0 + (d / maxDist) * (x1 - x0);
  // Road profile: the grade over the SSD, drawn with the vertical scale
  // set by the fall itself (a level road draws flat).
  const drop = (gradePercent / 100) * ssd;
  const yRoad0 = 96;
  const yRoad1 = 96 - Math.max(-28, Math.min(28, -drop * 2));
  const yGround = 150;
  const segY = 190;
  const segH = 26;

  const ariaLabel =
    `Sight distance at ${speed} ${speedUnit} on a ${gradePercent}% grade: ` +
    `perception–reaction ${dReaction} ${lengthUnit} plus braking ${dBraking} ${lengthUnit} ` +
    `gives SSD ${ssd} ${lengthUnit}` +
    (dsd != null ? `; decision sight distance ${dsd} ${lengthUnit}` : "") +
    (psd != null ? `; passing sight distance ${psd} ${lengthUnit}` : "") +
    (provided != null
      ? provided >= ssd
        ? `; ${provided} ${lengthUnit} available — adequate.`
        : `; only ${provided} ${lengthUnit} available — short by ${fmtTick(ssd - provided)} ${lengthUnit}.`
      : ".");

  return (
    <figure className={className}>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={ariaLabel}>
        <text x={230} y={20} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 11, fontFamily: MONO }}>
          Stopping sight distance — {speed} {speedUnit}, grade {gradePercent}%
        </text>
        {/* road profile */}
        <line x1={x0} y1={yRoad0} x2={xOf(ssd)} y2={yRoad1} stroke={GROUND} strokeWidth={10} strokeLinecap="round" />
        <line x1={xOf(ssd)} y1={yRoad1} x2={x1} y2={yRoad1} stroke={GROUND} strokeWidth={2} strokeDasharray="2 5" />
        <text x={x0} y={yRoad0 - 16} fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          driver
        </text>
        <rect x={x0 - 4} y={yRoad0 - 14} width={26} height={10} rx={2} fill={CAR} />
        <text x={xOf(ssd)} y={yRoad1 - 16} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          object at SSD
        </text>
        <rect x={xOf(ssd) - 4} y={yRoad1 - 12} width={8} height={12} fill={OBJECT} />
        <text x={(x0 + xOf(ssd)) / 2} y={yGround + 2} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          grade {gradePercent}% {gradePercent > 0 ? "(uphill — helps braking)" : gradePercent < 0 ? "(downhill — hurts braking)" : "(level)"}
        </text>
        {/* distance segments */}
        <rect x={x0} y={segY} width={Math.max(2, xOf(dReaction) - x0)} height={segH} fill="var(--accent)" opacity={0.85} />
        <rect x={xOf(dReaction)} y={segY} width={Math.max(2, xOf(ssd) - xOf(dReaction))} height={segH} fill="var(--accent)" opacity={0.45} />
        <text x={x0 + (xOf(dReaction) - x0) / 2} y={segY + 17} textAnchor="middle" fill="var(--surface)" style={{ fontSize: 10, fontFamily: MONO }}>
          d_pr {dReaction}
        </text>
        <text x={xOf(dReaction) + (xOf(ssd) - xOf(dReaction)) / 2} y={segY + 17} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          d_br {dBraking}
        </text>
        <line x1={x0} y1={segY + segH + 8} x2={xOf(ssd)} y2={segY + segH + 8} stroke="var(--text-muted)" strokeWidth={1} />
        <text x={(x0 + xOf(ssd)) / 2} y={segY + segH + 22} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          SSD = {ssd} {lengthUnit}
        </text>
        {/* optional distances */}
        {dsd != null && (
          <g>
            <line x1={xOf(dsd)} y1={segY - 8} x2={xOf(dsd)} y2={segY + segH + 8} stroke="var(--text-muted)" strokeWidth={1} strokeDasharray="4 3" />
            <text x={Math.min(xOf(dsd), x1 - 60)} y={segY - 12} fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
              DSD {dsd}
            </text>
          </g>
        )}
        {psd != null && (
          <g>
            <line x1={xOf(psd)} y1={segY - 8} x2={xOf(psd)} y2={segY + segH + 8} stroke="var(--text-muted)" strokeWidth={1} strokeDasharray="4 3" />
            <text x={Math.max(x0, xOf(psd) - 70)} y={segY + segH + 38} fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
              PSD {psd}
            </text>
          </g>
        )}
        {provided != null &&
          (() => {
            // The label sat at yRoad0 − 28, one line above the "object at
            // SSD" label (baselines 3.7 apart in the example, boxes
            // overlapping by 168): it now sits beside the provided line
            // below the road (yRoad0 + 40), clear of the object label above
            // (its box bottom is at most yRoad1 − 13.5 ≤ 110.5) and of the
            // grade label below (box top 144.5). Clamped by measured width
            // so it can never run past the right edge either.
            const providedLabel = `provided ${provided} — ${provided >= ssd ? "adequate" : `short ${fmtTick(ssd - provided)}`}`;
            const providedLabelX = Math.min(xOf(provided) + 4, W - 4 - svgTextWidth(providedLabel, 10));
            return (
              <g>
                <line x1={xOf(provided)} y1={yRoad0 - 24} x2={xOf(provided)} y2={segY + segH + 8} stroke={provided >= ssd ? "var(--accent)" : OBJECT} strokeWidth={1.5} strokeDasharray="6 3" />
                <text x={providedLabelX} y={yRoad0 + 40} fill={provided >= ssd ? "var(--accent)" : OBJECT} style={{ fontSize: 10, fontFamily: MONO }}>
                  {providedLabel}
                </text>
              </g>
            );
          })()}
        {psdParts && (
          <text x={x0} y={H - 8} fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
            PSD = d1 {psdParts.d1} + d2 {psdParts.d2} + d3 {psdParts.d3} + d4 {psdParts.d4} = {psd} {lengthUnit}
          </text>
        )}
      </svg>
    </figure>
  );
}

export function SightDistance3D({
  speed = 100,
  speedUnit = "km/h",
  lengthUnit = "m",
  gradePercent = 0,
  dReaction = 0,
  dBraking = 0,
  ssd = 0,
  dsd = null,
  psd = null,
  provided = null,
  className,
}: {
  speed?: number;
  speedUnit?: string;
  lengthUnit?: string;
  gradePercent?: number;
  dReaction?: number;
  dBraking?: number;
  ssd?: number;
  dsd?: number | null;
  psd?: number | null;
  provided?: number | null;
  className?: string;
}) {
  const ROAD_HALF = 3.65; // 7.3 m two-lane carriageway, stated nominal
  const CAR_LEN = 4.5; // m, stated nominal
  const faces = useMemo<IsoFace[]>(() => {
    if (!(ssd > 0)) return [];
    const out: IsoFace[] = [];
    out.push(...axisBox([0, -0.3, -ROAD_HALF], [ssd, 0, ROAD_HALF], ROAD));
    out.push(...axisBox([0, 0, -1.1], [CAR_LEN, 1.5, 1.1], CAR));
    out.push(...axisBox([ssd - 0.5, 0, -0.5], [ssd + 0.5, 1, 0.5], OBJECT));
    if (provided != null && provided > 0) {
      out.push(...axisBox([provided - 0.25, 0, -ROAD_HALF], [provided + 0.25, 0.6, ROAD_HALF], "rgb(34,197,94)"));
    }
    return out;
  }, [ssd, provided]);

  if (!(ssd > 0)) return <p className="text-sm text-muted">No sight distance in this result.</p>;

  const extra: V3[] = [
    [0, 2.6, 0],
    [ssd, 2.2, 0],
    [ssd / 2, -1.2, ROAD_HALF + 0.8],
  ];
  return (
    <IsoView
      faces={faces}
      ariaLabel={
        `Sight-distance road in 3D: ${ssd} ${lengthUnit} of carriageway at ${speed} ${speedUnit} on a ${gradePercent}% grade, ` +
        `reaction ${dReaction} ${lengthUnit} plus braking ${dBraking} ${lengthUnit}.` +
        (dsd != null ? ` Decision sight distance ${dsd} ${lengthUnit}.` : "") +
        (psd != null ? ` Passing sight distance ${psd} ${lengthUnit}.` : "") +
        (provided != null ? ` ${provided} ${lengthUnit} available.` : "")
      }
      extraPoints={extra}
      className={className}
      footer={
        <>
          Road strip {ssd} {lengthUnit} long, 7.3 m wide (two lanes, stated nominal — the module
          carries no carriageway width); the car is 4.5 m long and the object block 1 m, both
          stated nominal. The road is drawn level — the {gradePercent}% grade reads off the 2D
          profile. Drag to orbit, or use Front / Iso / Top / Side.
        </>
      }
    >
      {(toScreen) => {
        const car = toScreen([CAR_LEN / 2, 2.6, 0]);
        const obj = toScreen([ssd, 2.2, 0]);
        const len = toScreen([ssd / 2, -1.2, ROAD_HALF + 0.8]);
        return (
          <g>
            <text x={car.x} y={car.y} textAnchor="middle" fill="var(--text-muted)" stroke="var(--bg)" strokeWidth={3} paintOrder="stroke" fontSize={11} fontFamily={MONO}>
              driver
            </text>
            <text x={obj.x} y={obj.y} textAnchor="middle" fill="var(--text-muted)" stroke="var(--bg)" strokeWidth={3} paintOrder="stroke" fontSize={11} fontFamily={MONO}>
              object · SSD {ssd} {lengthUnit}
            </text>
            <text x={len.x} y={len.y} textAnchor="middle" fill="var(--text-muted)" stroke="var(--bg)" strokeWidth={3} paintOrder="stroke" fontSize={11} fontFamily={MONO}>
              d_pr {dReaction} + d_br {dBraking}
            </text>
          </g>
        );
      }}
    </IsoView>
  );
}
