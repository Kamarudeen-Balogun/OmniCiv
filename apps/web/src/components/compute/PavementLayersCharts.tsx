/**
 * PavementLayersCharts — the flexible-pavement section
 * (transport.pavement_flexible), 2D + 3D: the layer cross-section with
 * each layer's thickness and structural-number contribution, and the
 * required vs provided SN. The 3D blocks are 1 m × 1 m in plan (stated
 * nominal — the module sizes thickness only). Drawn from the plot
 * payload only.
 */
"use client";

import { useMemo } from "react";
import { IsoView } from "./IsoView";
import { axisBox, type IsoFace, type V3 } from "./iso-projection";
import { fmtTick } from "./plot-utils";
import { wrapSvgText, SvgWrappedText } from "./SvgWrappedText";

const MONO = "JetBrains Mono, monospace";
const LAYER_COLORS = ["rgb(51,65,85)", "rgb(100,116,139)", "rgb(148,163,184)"];
const SUBGRADE = "rgb(183,121,31)";

export function PavementLayersDiagram({
  layers = [],
  snReq = 0,
  snProv = 0,
  margin = 0,
  utilisation = null,
  mrMpa = 0,
  className,
}: {
  layers?: { name: string; thicknessMm: number; sn: number }[];
  snReq?: number;
  snProv?: number;
  margin?: number;
  utilisation?: number | null;
  mrMpa?: number;
  className?: string;
}) {
  const W = 460;
  const H = 320;
  const totalThick = layers.reduce((s, l) => s + l.thicknessMm, 0);
  const stackX = 60;
  const stackW = 150;
  const stackTop = 56;
  const stackH = 180;
  const pxPerMm = totalThick > 0 ? stackH / totalThick : 0;
  let y = stackTop;
  const barsX = 260;
  // barsW 150 -> 120: the "SN_req 3.47" label starts at barsX + barsW + 10
  // and at 150 ran 26 past the right edge; at 120 it ends at 456.
  const barsW = 120;
  const snMax = Math.max(snReq, snProv, 1) * 1.15;
  const snY = (sn: number) => 200 - (sn / snMax) * 140;
  const ariaLabel =
    `Flexible pavement: ${layers.map((l) => `${l.name} ${l.thicknessMm} mm (SN ${l.sn})`).join(", ")} ` +
    `on a subgrade of M_r ${mrMpa} MPa. Provided SN ${snProv} against required ${snReq} (margin ${margin}).`;

  return (
    <figure className={className}>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={ariaLabel}>
        <text x={230} y={20} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 11, fontFamily: MONO }}>
          Flexible pavement — layers & structural number
        </text>
        {layers.map((l, i) => {
          const h = l.thicknessMm * pxPerMm;
          const rect = (
            <g key={l.name}>
              <rect x={stackX} y={y} width={stackW} height={Math.max(4, h)} fill={LAYER_COLORS[i % LAYER_COLORS.length]} />
              <text x={stackX + stackW + 6} y={y + Math.max(10, h / 2) + 3} fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
                {l.thicknessMm} mm
              </text>
              <text x={stackX + stackW / 2} y={y + Math.max(10, h / 2) + 3} textAnchor="middle" fill="var(--surface)" style={{ fontSize: 10, fontFamily: MONO }}>
                SN {l.sn}
              </text>
            </g>
          );
          y += h;
          return rect;
        })}
        <rect x={stackX} y={y} width={stackW} height={18} fill={SUBGRADE} opacity={0.7} />
        <text x={stackX + stackW / 2} y={y + 13} textAnchor="middle" fill="var(--surface)" style={{ fontSize: 10, fontFamily: MONO }}>
          subgrade M_r {mrMpa} MPa
        </text>
        {layers.map((l, i) => {
          let yy = stackTop;
          for (let j = 0; j < i; j++) yy += layers[j].thicknessMm * pxPerMm;
          // The name is end-anchored at x = 54, but "Asphalt surface" is
          // 90 wide and ran 36 past the left edge. Wrap it to the 46 units
          // available (8..54) and centre the lines on the layer's middle.
          const nameLines = wrapSvgText(l.name.replace("Granular ", ""), stackX - 6 - 8, 10);
          return (
            <SvgWrappedText
              key={l.name}
              lines={nameLines}
              x={stackX - 6}
              y={yy + (l.thicknessMm * pxPerMm) / 2 + 3 - (nameLines.length - 1) * 6}
              size={10}
              anchor="end"
              lineHeight={12}
              grow="down"
            />
          );
        })}
        {/* SN comparison */}
        <text x={barsX + barsW / 2} y={44} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          Structural number
        </text>
        <rect x={barsX} y={snY(snProv)} width={barsW} height={200 - snY(snProv)} fill="var(--accent)" opacity={0.85} />
        <text x={barsX + barsW / 2} y={snY(snProv) - 6} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          SN {snProv}
        </text>
        <line x1={barsX - 8} y1={snY(snReq)} x2={barsX + barsW + 8} y2={snY(snReq)} stroke="var(--text-muted)" strokeWidth={1.5} strokeDasharray="6 3" />
        <text x={barsX + barsW + 10} y={snY(snReq) + 3} fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          SN_req {snReq}
        </text>
        <text x={barsX} y={236} fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          margin {margin >= 0 ? "+" : ""}{fmtTick(margin)}
          {utilisation != null ? ` · U ${utilisation}` : ""}
        </text>
        <text x={barsX} y={252} fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          {margin >= 0 ? "Provided reaches required." : "Provided falls short of required."}
        </text>
        <text x={stackX} y={H - 8} fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          Total thickness {fmtTick(totalThick)} mm · layer heights to scale
        </text>
      </svg>
    </figure>
  );
}

export function PavementLayers3D({
  layers = [],
  snReq = 0,
  snProv = 0,
  mrMpa = 0,
  className,
}: {
  layers?: { name: string; thicknessMm: number; sn: number }[];
  snReq?: number;
  snProv?: number;
  mrMpa?: number;
  className?: string;
}) {
  const PLAN = 1000; // mm, stated nominal plan size
  const SUB_MM = 300; // mm subgrade block, stated nominal
  const faces = useMemo<IsoFace[]>(() => {
    if (layers.length === 0) return [];
    const out: IsoFace[] = [];
    let y = 0;
    // Build top-down: the surface is the top layer; stack upward from the subgrade.
    out.push(...axisBox([0, -SUB_MM, 0], [PLAN, 0, PLAN], SUBGRADE));
    for (let i = layers.length - 1; i >= 0; i--) {
      const l = layers[i];
      out.push(...axisBox([0, y, 0], [PLAN, y + l.thicknessMm, PLAN], LAYER_COLORS[i % LAYER_COLORS.length]));
      y += l.thicknessMm;
    }
    return out;
  }, [layers]);
  const totalThick = layers.reduce((s, l) => s + l.thicknessMm, 0);

  if (layers.length === 0) return <p className="text-sm text-muted">No pavement layers in this result.</p>;

  const extra: V3[] = [
    [PLAN / 2, totalThick + 220, PLAN / 2],
    [PLAN / 2, -SUB_MM - 120, PLAN / 2],
    [-160, totalThick / 2, PLAN / 2],
  ];
  return (
    <IsoView
      faces={faces}
      ariaLabel={
        `Flexible pavement in 3D: ${layers.map((l) => `${l.name} ${l.thicknessMm} mm`).join(", ")} ` +
        `over the subgrade (M_r ${mrMpa} MPa). Provided SN ${snProv} against required ${snReq}.`
      }
      extraPoints={extra}
      className={className}
      footer={
        <>
          Layers to scale in thickness, 1 m × 1 m in plan (stated nominal — the module sizes
          thickness only); the subgrade block is 300 mm, stated nominal. Drag to orbit, or use
          Front / Iso / Top / Side.
        </>
      }
    >
      {(toScreen) => {
        const top = toScreen([PLAN / 2, totalThick + 220, PLAN / 2]);
        const bot = toScreen([PLAN / 2, -SUB_MM - 120, PLAN / 2]);
        const mid = toScreen([-160, totalThick / 2, PLAN / 2]);
        return (
          <g>
            <text x={top.x} y={top.y} textAnchor="middle" fill="var(--text-muted)" stroke="var(--bg)" strokeWidth={3} paintOrder="stroke" fontSize={11} fontFamily={MONO}>
              {layers[0].name} {layers[0].thicknessMm} mm
            </text>
            <text x={bot.x} y={bot.y} textAnchor="middle" fill="var(--text-muted)" stroke="var(--bg)" strokeWidth={3} paintOrder="stroke" fontSize={11} fontFamily={MONO}>
              subgrade M_r {mrMpa} MPa
            </text>
            <text x={mid.x} y={mid.y} textAnchor="middle" fill="var(--text-muted)" stroke="var(--bg)" strokeWidth={3} paintOrder="stroke" fontSize={11} fontFamily={MONO}>
              SN {snProv} / {snReq}
            </text>
          </g>
        );
      }}
    </IsoView>
  );
}
