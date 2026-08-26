import type { ReactNode } from "react";
import type { BeamPlot } from "@/lib/compute/types";

/**
 * BeamDiagram — the canonical structural trio, drawn to scale and sharing one
 * horizontal axis so they line up: the loading diagram (beam, supports, loads,
 * reactions), the shear-force diagram (SFD), and the bending-moment diagram
 * (BMD). Dependency-free, theme-aware SVG.
 *
 * Pure presentation of engine output — reactions, the sampled V(x)/M(x) curves
 * and the exact maximum moment are all computed in Python; nothing here derives
 * a number. The BMD follows the civil convention: sagging moment is positive
 * and drawn on the tension side (downward).
 */
const fmt = (n: number) =>
  Number.isInteger(n) ? String(n) : Math.abs(n) < 100 ? n.toFixed(2).replace(/0$/, "") : n.toFixed(1);

// Shared horizontal geometry (all three panels use the same mapping).
const PAD_L = 46;
const PAD_R = 46;
const PLOT_W = 368;
const W = PAD_L + PLOT_W + PAD_R;

export function BeamDiagram({
  length = 0,
  lengthUnit = "m",
  forceUnit = "kN",
  momentUnit = "kN·m",
  supports = [],
  pointLoads = [],
  udl = null,
  reactions = [],
  shear = [],
  moment = [],
  maxMoment,
  className,
}: Partial<Omit<BeamPlot, "kind">> & { className?: string }) {
  if (!length || shear.length === 0 || moment.length === 0) return null;

  const X = (x: number) => PAD_L + (x / length) * PLOT_W;
  const vAbs = Math.max(1e-9, ...shear.map((p) => Math.abs(p.v)));
  const mAbs = Math.max(1e-9, ...moment.map((p) => Math.abs(p.m)));

  // Quarter-point ticks along the shared x-axis.
  const xTicks = Array.from({ length: 5 }, (_, i) => (length * i) / 4);

  const poly = (pts: { x: number; y: number }[]) =>
    pts.map((p) => `${X(p.x).toFixed(1)},${p.y.toFixed(1)}`).join(" ");

  return (
    <figure className={className}>
      {/* ── Loading diagram ─────────────────────────────────────────── */}
      <LoadingPanel
        length={length}
        lengthUnit={lengthUnit}
        forceUnit={forceUnit}
        supports={supports}
        pointLoads={pointLoads}
        udl={udl}
        reactions={reactions}
        X={X}
      />

      {/* ── Shear-force diagram ─────────────────────────────────────── */}
      <Panel label={`Shear force  V (${forceUnit})`} height={104}>
        {(zeroY, hh) => {
          const yV = (v: number) => zeroY - (v / vAbs) * hh;
          const curve = shear.map((p) => ({ x: p.x, y: yV(p.v) }));
          const area = `M ${X(shear[0].x).toFixed(1)},${zeroY} ${curve
            .map((p) => `L ${X(p.x).toFixed(1)},${p.y.toFixed(1)}`)
            .join(" ")} L ${X(shear[shear.length - 1].x).toFixed(1)},${zeroY} Z`;
          return (
            <>
              <path d={area} fill="var(--primary)" fillOpacity={0.1} />
              <polyline points={poly(curve)} fill="none" stroke="var(--primary)" strokeWidth={2} strokeLinejoin="round" />
              <line x1={X(0)} y1={zeroY} x2={X(length)} y2={zeroY} stroke="var(--border-strong)" strokeWidth={1.25} />
              <ValueTag x={X(shear[0].x)} y={yV(shear[0].v)} dy={-4} text={`${fmt(shear[0].v)}`} color="var(--primary)" />
              <ValueTag
                x={X(shear[shear.length - 1].x)}
                y={yV(shear[shear.length - 1].v)}
                dy={12}
                anchor="end"
                text={`${fmt(shear[shear.length - 1].v)}`}
                color="var(--primary)"
              />
            </>
          );
        }}
      </Panel>

      {/* ── Bending-moment diagram (sagging +ve, drawn downward) ─────── */}
      <Panel label={`Bending moment  M (${momentUnit}) — sagging +ve`} height={124} baselineAtTop>
        {(zeroY, depth) => {
          const yM = (m: number) => zeroY + (m / mAbs) * depth;
          const curve = moment.map((p) => ({ x: p.x, y: yM(p.m) }));
          const area = `M ${X(moment[0].x).toFixed(1)},${zeroY} ${curve
            .map((p) => `L ${X(p.x).toFixed(1)},${p.y.toFixed(1)}`)
            .join(" ")} L ${X(moment[moment.length - 1].x).toFixed(1)},${zeroY} Z`;
          const mx = maxMoment;
          return (
            <>
              <path d={area} fill="var(--accent)" fillOpacity={0.12} />
              <polyline points={poly(curve)} fill="none" stroke="var(--accent)" strokeWidth={2} strokeLinejoin="round" />
              <line x1={X(0)} y1={zeroY} x2={X(length)} y2={zeroY} stroke="var(--border-strong)" strokeWidth={1.25} />
              {mx ? (
                <>
                  <line
                    x1={X(mx.x)}
                    y1={zeroY}
                    x2={X(mx.x)}
                    y2={yM(mx.m)}
                    stroke="var(--accent)"
                    strokeWidth={1}
                    strokeDasharray="3 2"
                    strokeOpacity={0.7}
                  />
                  <circle cx={X(mx.x)} cy={yM(mx.m)} r={3.5} fill="var(--accent)" stroke="var(--surface)" strokeWidth={1.5} />
                  <ValueTag
                    x={X(mx.x)}
                    y={yM(mx.m)}
                    dy={16}
                    anchor={mx.x > length / 2 ? "end" : "start"}
                    base="M"
                    sub="max"
                    tail={` = ${fmt(mx.m)}`}
                    color="var(--accent)"
                    bold
                  />
                </>
              ) : null}

              {/* Shared x-axis ticks (distance along the span). */}
              {xTicks.map((t) => (
                <g key={`xt${t}`}>
                  <line x1={X(t)} y1={zeroY} x2={X(t)} y2={zeroY + 3} stroke="var(--text-faint)" strokeWidth={1} />
                  <text
                    x={X(t)}
                    y={depth + zeroY + 4}
                    textAnchor="middle"
                    fill="var(--text-faint)"
                    style={{ fontSize: 8.5, fontFamily: "JetBrains Mono, monospace" }}
                  >
                    {fmt(t)}
                  </text>
                </g>
              ))}
              <text x={X(length)} y={depth + zeroY + 4} textAnchor="start" dx={8} fill="var(--text-muted)" style={{ fontSize: 8.5 }}>
                x ({lengthUnit})
              </text>
            </>
          );
        }}
      </Panel>
    </figure>
  );
}

/* ── A shear/moment sub-panel with its own zero-line and y-scale. ──────── */
function Panel({
  label,
  height,
  baselineAtTop = false,
  children,
}: {
  label: string;
  height: number;
  baselineAtTop?: boolean;
  children: (zeroY: number, span: number) => ReactNode;
}) {
  const labelH = 16;
  const pad = 12;
  const zeroY = baselineAtTop ? labelH + pad : labelH + (height - labelH) / 2;
  const span = baselineAtTop ? height - zeroY - pad : (height - labelH) / 2 - pad;
  return (
    <svg viewBox={`0 0 ${W} ${height}`} className="mt-1 h-auto w-full" role="img" aria-label={label}>
      <text x={PAD_L} y={11} fill="var(--text-muted)" style={{ fontSize: 9.5, fontWeight: 600 }}>
        {label}
      </text>
      {children(zeroY, span)}
    </svg>
  );
}

/* ── The loading diagram: beam, supports, applied loads, reactions. ────── */
function LoadingPanel({
  length,
  lengthUnit,
  forceUnit,
  supports,
  pointLoads,
  udl,
  reactions,
  X,
}: {
  length: number;
  lengthUnit: string;
  forceUnit: string;
  supports: { position: number; kind: "pin" | "roller" }[];
  pointLoads: { position: number; magnitude: number }[];
  udl?: { w: number; from: number; to: number } | null;
  reactions: { position: number; value: number; label: string }[];
  X: (x: number) => number;
}) {
  const H = 120;
  const yBeam = 72;
  const beamTop = yBeam - 3;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Beam loading diagram">
      <text x={PAD_L} y={11} fill="var(--text-muted)" style={{ fontSize: 9.5, fontWeight: 600 }}>
        Loading  (span L = {fmt(length)} {lengthUnit})
      </text>

      {/* UDL band with tick arrows */}
      {udl ? (
        <g>
          <rect
            x={X(udl.from)}
            y={beamTop - 18}
            width={X(udl.to) - X(udl.from)}
            height={18}
            fill="var(--primary)"
            fillOpacity={0.1}
            stroke="var(--primary)"
            strokeOpacity={0.5}
            strokeWidth={1}
          />
          {Array.from({ length: 9 }, (_, i) => {
            const xx = udl.from + ((udl.to - udl.from) * i) / 8;
            return (
              <line key={`u${i}`} x1={X(xx)} y1={beamTop - 18} x2={X(xx)} y2={beamTop - 2} stroke="var(--primary)" strokeWidth={1} strokeOpacity={0.6} />
            );
          })}
          <text
            x={(X(udl.from) + X(udl.to)) / 2}
            y={beamTop - 22}
            textAnchor="middle"
            fill="var(--primary)"
            style={{ fontSize: 9, fontWeight: 600 }}
          >
            w = {fmt(udl.w)} {forceUnit}/{lengthUnit}
          </text>
        </g>
      ) : null}

      {/* Point loads: bold downward arrows */}
      {pointLoads.map((pl, i) => (
        <g key={`p${i}`}>
          <line x1={X(pl.position)} y1={18} x2={X(pl.position)} y2={beamTop - 1} stroke="var(--text)" strokeWidth={1.75} />
          <polygon
            points={`${X(pl.position)},${beamTop} ${X(pl.position) - 4},${beamTop - 7} ${X(pl.position) + 4},${beamTop - 7}`}
            fill="var(--text)"
          />
          <text x={X(pl.position)} y={13} textAnchor="middle" fill="var(--text)" style={{ fontSize: 9, fontWeight: 600 }}>
            {fmt(pl.magnitude)} {forceUnit}
          </text>
        </g>
      ))}

      {/* Beam */}
      <rect x={X(0)} y={beamTop} width={X(length) - X(0)} height={6} rx={1} fill="var(--border-strong)" />

      {/* Supports */}
      {supports.map((s, i) => {
        const x = X(s.position);
        const top = yBeam + 4;
        const base = yBeam + 18;
        return (
          <g key={`s${i}`}>
            <polygon points={`${x},${top} ${x - 8},${base} ${x + 8},${base}`} fill="none" stroke="var(--text-muted)" strokeWidth={1.25} />
            {s.kind === "roller" ? (
              <>
                <circle cx={x - 4} cy={base + 3} r={2.5} fill="none" stroke="var(--text-muted)" strokeWidth={1} />
                <circle cx={x + 4} cy={base + 3} r={2.5} fill="none" stroke="var(--text-muted)" strokeWidth={1} />
              </>
            ) : (
              <line x1={x - 10} y1={base + 2} x2={x + 10} y2={base + 2} stroke="var(--text-muted)" strokeWidth={1.25} />
            )}
          </g>
        );
      })}

      {/* Reactions: upward arrows below supports */}
      {reactions.map((r, i) => {
        const x = X(r.position);
        const bottom = yBeam + 44;
        const topY = yBeam + 26;
        return (
          <g key={`r${i}`}>
            <line x1={x} y1={bottom} x2={x} y2={topY} stroke="var(--accent)" strokeWidth={1.75} />
            <polygon points={`${x},${topY - 1} ${x - 4},${topY + 6} ${x + 4},${topY + 6}`} fill="var(--accent)" />
            <text x={x} y={bottom + 11} textAnchor="middle" fill="var(--accent)" style={{ fontSize: 9, fontWeight: 600 }}>
              {r.label} = {fmt(r.value)} {forceUnit}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/* ── A small value label with a subtle halo for legibility over curves. ── */
function ValueTag({
  x,
  y,
  dy = 0,
  anchor = "middle",
  text,
  base,
  sub,
  tail,
  color,
  bold = false,
}: {
  x: number;
  y: number;
  dy?: number;
  anchor?: "start" | "middle" | "end";
  /** Plain single-line text; use this OR the base/sub/tail trio for a subscript. */
  text?: string;
  base?: string;
  sub?: string;
  tail?: string;
  color: string;
  bold?: boolean;
}) {
  const size = 9;
  const drop = size * 0.3;
  const body =
    text != null ? (
      text
    ) : (
      <>
        {base}
        <tspan dy={drop} style={{ fontSize: size * 0.72 }}>
          {sub}
        </tspan>
        {tail != null ? <tspan dy={-drop}>{tail}</tspan> : null}
      </>
    );
  return (
    <text
      x={x}
      y={y + dy}
      textAnchor={anchor}
      fill={color}
      stroke="var(--surface)"
      strokeWidth={2.5}
      paintOrder="stroke"
      style={{ fontSize: size, fontWeight: bold ? 700 : 600, fontFamily: "JetBrains Mono, monospace" }}
    >
      {body}
    </text>
  );
}
