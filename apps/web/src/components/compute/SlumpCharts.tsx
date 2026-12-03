/**
 * SlumpCharts — the slump test (mat.slump), 2D + 3D: the standard cone
 * beside the subsided cone (the drop is the measurement), and the
 * BS EN 206 class scale with the reported slump marked. Drawn from the
 * plot payload only. The cone is the standard BS EN 12350-2 mould
 * (300 mm high, 100 mm top diameter, 200 mm bottom diameter). The
 * subsided cone is drawn with the mould's radii — only its height is
 * the measurement — and the figure says so. A shear/collapse slump
 * carries no plot at all.
 */
"use client";

import { useMemo } from "react";
import { IsoView } from "./IsoView";
import { wrapSvgText, wrappedExtraHeight, SvgWrappedText } from "./SvgWrappedText";
import { frustumY } from "./cylinderY";
import { type IsoFace, type V3 } from "./iso-projection";
import { fmtTick } from "./plot-utils";

const MONO = "JetBrains Mono, monospace";
const CONCRETE = "rgb(148,163,184)";
const MOULD = "rgb(100,116,139)";

export function SlumpDiagram({
  measured = 0,
  reported = 0,
  classLabel = "",
  classNo = 0,
  specified = null,
  classes = [],
  className,
}: {
  measured?: number;
  reported?: number;
  classLabel?: string;
  classNo?: number;
  specified?: string | null;
  classes?: { label: string; lo: number; hi: number | null; desc: string }[];
  className?: string;
}) {
  const W = 460;
  // Footer (the class description) is 71 glyphs at 10px mono from x = 50 —
  // 476 units, 16 past the right edge. Wrap it and grow the viewBox.
  const FOOT = wrapSvgText(
    classNo > 0
      ? (classes.find((c) => c.label === classLabel)?.desc ?? "")
      : "Below S1 — BS EN 206 assigns no class below 10 mm.",
    W - 50 - 8,
    10,
  );
  const H = 340 + wrappedExtraHeight(FOOT, 14);
  const coneTop = 60;
  const coneH = 150;
  const pxPerMm = coneH / 300;
  // Mould cone: top Ø100, bottom Ø200.
  const mouldX = 70;
  const mouldWTop = 100 * 0.35;
  const mouldWBot = 200 * 0.35;
  const subX = 210;
  const subH = Math.max(8, (300 - measured) * pxPerMm);
  const subWTop = mouldWTop;
  const subWBot = mouldWBot;
  // Class scale 0..250 mm.
  const scaleY = 268;
  const scaleX0 = 50;
  const scaleX1 = 430;
  const sOf = (mm: number) => scaleX0 + (Math.min(mm, 250) / 250) * (scaleX1 - scaleX0);
  const ariaLabel =
    `Slump test: measured ${measured} mm, reported ${reported} mm (nearest 10 mm) — ` +
    (classNo > 0 ? `consistence class ${classLabel}.` : `below S1 — BS EN 206 assigns no class.`) +
    (specified ? ` Specified class ${specified}.` : "");

  return (
    <figure className={className}>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={ariaLabel}>
        <text x={230} y={20} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 11, fontFamily: MONO }}>
          Slump — the cone drops {measured} mm
        </text>
        {/* mould cone (outline) */}
        <polygon
          points={`${mouldX - mouldWTop / 2},${coneTop} ${mouldX + mouldWTop / 2},${coneTop} ${mouldX + mouldWBot / 2},${coneTop + coneH} ${mouldX - mouldWBot / 2},${coneTop + coneH}`}
          fill="none"
          stroke={MOULD}
          strokeWidth={1.5}
          strokeDasharray="5 3"
        />
        <text x={mouldX} y={coneTop - 8} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          mould 300 mm
        </text>
        <text x={mouldX} y={coneTop + coneH + 14} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          Ø200 base
        </text>
        {/* subsided cone */}
        <polygon
          points={`${subX - subWTop / 2},${coneTop + coneH - subH} ${subX + subWTop / 2},${coneTop + coneH - subH} ${subX + subWBot / 2},${coneTop + coneH} ${subX - subWBot / 2},${coneTop + coneH}`}
          fill={CONCRETE}
          opacity={0.8}
        />
        <line x1={subX + subWBot / 2 + 8} y1={coneTop} x2={subX + subWBot / 2 + 8} y2={coneTop + coneH - subH} stroke="var(--text-muted)" strokeWidth={1.5} />
        <line x1={subX + subWBot / 2 + 2} y1={coneTop} x2={subX + subWBot / 2 + 14} y2={coneTop} stroke="var(--text-muted)" strokeWidth={1} />
        <line x1={subX + subWBot / 2 + 2} y1={coneTop + coneH - subH} x2={subX + subWBot / 2 + 14} y2={coneTop + coneH - subH} stroke="var(--text-muted)" strokeWidth={1} />
        <text x={subX + subWBot / 2 + 20} y={coneTop + (coneH - subH) / 2 + 3} fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          slump {measured} mm
        </text>
        <text x={subX} y={coneTop + coneH + 14} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          subsided to {fmtTick(300 - measured)} mm
        </text>
        {/* class scale */}
        <text x={scaleX0} y={scaleY - 30} fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          BS EN 206 classes — reported {reported} mm → {classLabel}
        </text>
        {classes.map((c) => {
          const lo = sOf(c.lo);
          const hi = c.hi == null ? scaleX1 : sOf(c.hi);
          const active = classLabel === c.label;
          return (
            <g key={c.label}>
              <rect x={lo} y={scaleY - 12} width={Math.max(2, hi - lo)} height={16} fill="var(--accent)" opacity={active ? 1 : 0.25} />
              <text x={(lo + hi) / 2} y={scaleY - 18} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
                {c.label}
              </text>
              <text x={(lo + hi) / 2} y={scaleY + 18} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 9, fontFamily: MONO }}>
                {c.hi == null ? `≥${c.lo}` : `${c.lo}–${c.hi}`}
              </text>
            </g>
          );
        })}
        {specified && (
          <text x={scaleX0} y={scaleY + 34} fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
            Specified {specified} — {classLabel === specified ? "met." : "NOT met."}
          </text>
        )}
        {/* Reported-value marker: the line stops at the top of the class
            bars and the value sits inside the (full-opacity, active) bar,
            instead of at the header's baseline — it used to be drawn over
            the header text ("BS EN 206 classes …" spans the marker's x)
            and over the S1/S2/S3 labels 8px below the header. */}
        <line x1={sOf(reported)} y1={scaleY - 22} x2={sOf(reported)} y2={scaleY - 12} stroke="var(--text-muted)" strokeWidth={1.5} />
        <text x={sOf(reported)} y={scaleY - 1} textAnchor="middle" fill="var(--text-muted)" stroke="var(--bg)" strokeWidth={3} paintOrder="stroke" style={{ fontSize: 9, fontFamily: MONO }}>
          {reported}
        </text>
        <SvgWrappedText lines={FOOT} x={scaleX0} y={H - 6} size={10} anchor="start" lineHeight={14} grow="up" />
      </svg>
    </figure>
  );
}

export function Slump3D({
  measured = 0,
  reported = 0,
  classLabel = "",
  className,
}: {
  measured?: number;
  reported?: number;
  classLabel?: string;
  className?: string;
}) {
  // Model units are mm. Mould cone: bottom r=100, top r=50, height 300.
  // Subsided cone: same radii, height 300 − measured (the drop is the
  // measurement; the spread is not measured, so no spread is drawn).
  const gap = 320;
  const faces = useMemo<IsoFace[]>(() => {
    const out: IsoFace[] = [];
    out.push(...frustumY(0, 0, 300, 100, 50, 0, MOULD));
    out.push(...frustumY(gap, 0, Math.max(8, 300 - measured), 100, 50, 0, CONCRETE));
    return out;
  }, [measured]);

  const extra: V3[] = [
    [0, 380, 0],
    [gap, 380, 0],
    [0, -60, 0],
    [gap, -60, 0],
  ];
  return (
    <IsoView
      faces={faces}
      ariaLabel={
        `Slump test in 3D: the standard 300 mm cone beside the subsided cone, ${fmtTick(300 - measured)} mm high ` +
        `after a ${measured} mm slump (reported ${reported} mm, class ${classLabel}).`
      }
      extraPoints={extra}
      className={className}
      footer={
        <>
          Mould cone 300 mm high (Ø100 top, Ø200 bottom) beside the subsided concrete, drawn with
          the mould&apos;s radii — only its height ({fmtTick(300 - measured)} mm) is the measurement.
          Drag to orbit, or use Front / Iso / Top / Side.
        </>
      }
    >
      {(toScreen) => {
        const mould = toScreen([0, 380, 0]);
        const sub = toScreen([gap, 380, 0]);
        const mBase = toScreen([0, -60, 0]);
        const sBase = toScreen([gap, -60, 0]);
        return (
          <g>
            <text x={mould.x} y={mould.y} textAnchor="middle" fill="var(--text-muted)" stroke="var(--bg)" strokeWidth={3} paintOrder="stroke" fontSize={11} fontFamily={MONO}>
              mould · 300 mm
            </text>
            <text x={sub.x} y={sub.y} textAnchor="middle" fill="var(--text-muted)" stroke="var(--bg)" strokeWidth={3} paintOrder="stroke" fontSize={11} fontFamily={MONO}>
              subsided · {fmtTick(300 - measured)} mm
            </text>
            <text x={mBase.x} y={mBase.y} textAnchor="middle" fill="var(--text-muted)" stroke="var(--bg)" strokeWidth={3} paintOrder="stroke" fontSize={11} fontFamily={MONO}>
              Ø200
            </text>
            <text x={sBase.x} y={sBase.y} textAnchor="middle" fill="var(--text-muted)" stroke="var(--bg)" strokeWidth={3} paintOrder="stroke" fontSize={11} fontFamily={MONO}>
              slump {measured} mm · {classLabel}
            </text>
          </g>
        );
      }}
    </IsoView>
  );
}
