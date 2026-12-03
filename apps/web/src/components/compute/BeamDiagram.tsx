import type { ReactNode } from "react";
import type { BeamPlot } from "@/lib/compute/types";

/**
 * BeamDiagram — the canonical structural trio, drawn to scale and sharing one
 * horizontal axis so they line up: the loading diagram (beam, supports, loads,
 * reactions), the shear-force diagram (SFD), and the bending-moment diagram
 * (BMD). Dependency-free, theme-aware SVG.
 *
 * Pure presentation of engine output — reactions, the sampled V(x)/M(x) curves,
 * the exact governing moment and the points of contraflexure are all computed
 * in Python; nothing here derives a number. It renders ANY beam the engine
 * solves — determinate (simply-supported, overhanging, cantilever) or
 * indeterminate (continuous, propped-cantilever, fixed-fixed) — under point
 * loads, partial/trapezoidal distributed bands and applied couples. The BMD
 * follows the civil convention: sagging moment is positive and drawn on the
 * tension side (downward); hogging is drawn upward. When the engine resolves
 * the flexural rigidity EI it also returns the deflected shape δ(x), drawn as a
 * fourth panel (downward deflection positive, below the undeformed axis).
 */
const fmt = (n: number) =>
  Number.isInteger(n) ? String(n) : Math.abs(n) < 100 ? n.toFixed(2).replace(/0$/, "") : n.toFixed(1);

// Shared horizontal geometry (all three panels use the same mapping).
const PAD_L = 46;
const PAD_R = 46;
const PLOT_W = 368;
const W = PAD_L + PLOT_W + PAD_R;

type Band = { start: number; end: number; wStart: number; wEnd: number };

export function BeamDiagram({
  length = 0,
  lengthUnit = "m",
  forceUnit = "kN",
  momentUnit = "kN·m",
  supports = [],
  pointLoads = [],
  distributedLoads = [],
  udl = null,
  appliedMoments = [],
  reactions = [],
  shear = [],
  moment = [],
  maxMoment,
  maxHogging = null,
  contraflexure = [],
  deflection = [],
  maxDeflection = null,
  deflectionUnit = "mm",
  className,
}: Partial<Omit<BeamPlot, "kind">> & { className?: string }) {
  if (!length || shear.length === 0 || moment.length === 0) return null;

  const X = (x: number) => PAD_L + (x / length) * PLOT_W;
  const vAbs = Math.max(1e-9, ...shear.map((p) => Math.abs(p.v)));

  // Prefer the general band list; fall back to a legacy single full-span UDL so
  // previously-stored results still draw their load.
  const bands: Band[] =
    distributedLoads && distributedLoads.length
      ? distributedLoads.map((b) => ({ start: b.start, end: b.end, wStart: b.wStart, wEnd: b.wEnd }))
      : udl
        ? [{ start: udl.from, end: udl.to, wStart: udl.w, wEnd: udl.w }]
        : [];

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
        momentUnit={momentUnit}
        supports={supports}
        pointLoads={pointLoads}
        bands={bands}
        appliedMoments={appliedMoments ?? []}
        reactions={reactions}
        X={X}
      />

      {/* ── Shear-force diagram (positive shear drawn upward) ─────────── */}
      <Panel label={`Shear force  V (${forceUnit})`} height={104}>
        {({ plotTop, plotBottom }) => {
          const zeroY = (plotTop + plotBottom) / 2;
          const half = zeroY - plotTop;
          const yV = (v: number) => zeroY - (v / vAbs) * half;
          const curve = shear.map((p) => ({ x: p.x, y: yV(p.v) }));
          const area = `M ${X(shear[0].x).toFixed(1)},${zeroY} ${curve
            .map((p) => `L ${X(p.x).toFixed(1)},${p.y.toFixed(1)}`)
            .join(" ")} L ${X(shear[shear.length - 1].x).toFixed(1)},${zeroY} Z`;
          return (
            <>
              <path d={area} fill="var(--primary)" fillOpacity={0.1} />
              <polyline points={poly(curve)} fill="none" stroke="var(--primary)" strokeWidth={2} strokeLinejoin="round" />
              <line x1={X(0)} y1={zeroY} x2={X(length)} y2={zeroY} stroke="var(--border-strong)" strokeWidth={1.25} />
              {/* First value tag: when the opening shear is at the top of
                  the panel (v = ±vAbs) the tag at dy −4 sat 7 units below
                  the panel label's baseline and the boxes overlapped;
                  drop it below the point instead. */}
              <ValueTag
                x={X(shear[0].x)}
                y={yV(shear[0].v)}
                dy={yV(shear[0].v) <= plotTop + 8 ? 14 : -4}
                text={`${fmt(shear[0].v)}`}
                color="var(--primary)"
              />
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

      {/* ── Bending-moment diagram (sagging +ve down, hogging up) ─────── */}
      <Panel label={`Bending moment  M (${momentUnit}) — sagging +ve`} height={132}>
        {({ plotTop, plotBottom }) => {
          // Reposition the zero line so hogging (negative M) has room above it
          // and sagging below — a cantilever (all hogging) is no longer clipped.
          const mMax = Math.max(0, ...moment.map((p) => p.m));
          const mMin = Math.min(0, ...moment.map((p) => p.m));
          const range = Math.max(1e-9, mMax - mMin);
          const plotH = plotBottom - plotTop;
          const zeroY = plotTop + (Math.abs(mMin) / range) * plotH;
          const k = plotH / range;
          const yM = (m: number) => zeroY + m * k;

          const curve = moment.map((p) => ({ x: p.x, y: yM(p.m) }));
          const area = `M ${X(moment[0].x).toFixed(1)},${zeroY} ${curve
            .map((p) => `L ${X(p.x).toFixed(1)},${p.y.toFixed(1)}`)
            .join(" ")} L ${X(moment[moment.length - 1].x).toFixed(1)},${zeroY} Z`;
          const mx = maxMoment;
          const hog = maxHogging;
          const showHog = hog && mx && Math.abs(hog.x - mx.x) > 1e-3 && Math.abs(hog.m - mx.m) > 1e-6;
          return (
            <>
              <path d={area} fill="var(--accent)" fillOpacity={0.12} />
              <polyline points={poly(curve)} fill="none" stroke="var(--accent)" strokeWidth={2} strokeLinejoin="round" />
              <line x1={X(0)} y1={zeroY} x2={X(length)} y2={zeroY} stroke="var(--border-strong)" strokeWidth={1.25} />

              {/* Points of contraflexure (M = 0) on the zero line. */}
              {(contraflexure ?? []).map((xc, i) => (
                <g key={`cf${i}`}>
                  <circle cx={X(xc)} cy={zeroY} r={2.6} fill="var(--surface)" stroke="var(--text-muted)" strokeWidth={1.25} />
                  <text x={X(xc)} y={zeroY - 5} textAnchor="middle" fill="var(--text-faint)" style={{ fontSize: 7.5, fontFamily: "JetBrains Mono, monospace" }}>
                    {fmt(xc)}
                  </text>
                </g>
              ))}

              {/* Governing extreme (signed; hogging when negative). */}
              {mx ? (
                <>
                  <line x1={X(mx.x)} y1={zeroY} x2={X(mx.x)} y2={yM(mx.m)} stroke="var(--accent)" strokeWidth={1} strokeDasharray="3 2" strokeOpacity={0.7} />
                  <circle cx={X(mx.x)} cy={yM(mx.m)} r={3.5} fill="var(--accent)" stroke="var(--surface)" strokeWidth={1.5} />
                  {/* Governing extreme: a sagging max at the bottom of the
                      plot (yM ≈ plotBottom) put its tag 4 units below the
                      x-tick baseline, on top of the tick at the same x
                      (e.g. "Mmax = 135" over "3"); place it above the
                      point, inside the filled area, instead. */}
                  <ValueTag
                    x={X(mx.x)}
                    y={yM(mx.m)}
                    dy={mx.m >= 0 ? (yM(mx.m) > plotBottom - 24 ? -8 : 16) : -8}
                    anchor={mx.x > length / 2 ? "end" : "start"}
                    base="M"
                    sub="max"
                    tail={` = ${fmt(mx.m)}`}
                    color="var(--accent)"
                    bold
                  />
                </>
              ) : null}

              {/* Secondary hogging peak, when both regions coexist. */}
              {showHog ? (
                <>
                  <circle cx={X(hog!.x)} cy={yM(hog!.m)} r={3} fill="var(--surface)" stroke="var(--accent)" strokeWidth={1.5} />
                  <ValueTag
                    x={X(hog!.x)}
                    y={yM(hog!.m)}
                    dy={-6}
                    anchor={hog!.x > length / 2 ? "end" : "start"}
                    text={`${fmt(hog!.m)}`}
                    color="var(--accent)"
                  />
                </>
              ) : null}

              {/* Shared x-axis ticks (distance along the span). */}
              {xTicks.map((t) => (
                <g key={`xt${t}`}>
                  <line x1={X(t)} y1={plotBottom} x2={X(t)} y2={plotBottom + 3} stroke="var(--text-faint)" strokeWidth={1} />
                  <text
                    x={X(t)}
                    y={plotBottom + 12}
                    textAnchor="middle"
                    fill="var(--text-faint)"
                    style={{ fontSize: 8.5, fontFamily: "JetBrains Mono, monospace" }}
                  >
                    {fmt(t)}
                  </text>
                </g>
              ))}
              <text x={X(length)} y={plotBottom + 12} textAnchor="start" dx={8} fill="var(--text-muted)" style={{ fontSize: 8.5 }}>
                x ({lengthUnit})
              </text>
            </>
          );
        }}
      </Panel>

      {/* ── Deflected shape δ(x) — only when the engine resolved EI ─────── */}
      {deflection && deflection.length ? (
        <Panel label={`Deflected shape  δ (${deflectionUnit}) — downward +ve`} height={112}>
          {({ plotTop, plotBottom }) => {
            // Downward deflection (positive) is drawn below the undeformed axis,
            // mirroring the sagging convention; an upward heave sits above it.
            const dMax = Math.max(0, ...deflection.map((p) => p.y));
            const dMin = Math.min(0, ...deflection.map((p) => p.y));
            const range = Math.max(1e-9, dMax - dMin);
            const plotH = plotBottom - plotTop;
            const zeroY = plotTop + (Math.abs(dMin) / range) * plotH;
            const k = plotH / range;
            const yD = (y: number) => zeroY + y * k;
            const curve = deflection.map((p) => ({ x: p.x, y: yD(p.y) }));
            const md = maxDeflection;
            return (
              <>
                {/* Undeformed axis (dashed) — the reference δ is measured from. */}
                <line
                  x1={X(0)}
                  y1={zeroY}
                  x2={X(length)}
                  y2={zeroY}
                  stroke="var(--border-strong)"
                  strokeWidth={1}
                  strokeDasharray="4 3"
                />
                <polyline
                  points={poly(curve)}
                  fill="none"
                  stroke="var(--primary)"
                  strokeWidth={2}
                  strokeLinejoin="round"
                />
                {md && Math.abs(md.y) > 1e-9 ? (
                  <>
                    <line
                      x1={X(md.x)}
                      y1={zeroY}
                      x2={X(md.x)}
                      y2={yD(md.y)}
                      stroke="var(--primary)"
                      strokeWidth={1}
                      strokeDasharray="3 2"
                      strokeOpacity={0.7}
                    />
                    <circle cx={X(md.x)} cy={yD(md.y)} r={3.5} fill="var(--primary)" stroke="var(--surface)" strokeWidth={1.5} />
                    <ValueTag
                      x={X(md.x)}
                      y={yD(md.y)}
                      dy={md.y >= 0 ? 16 : -8}
                      anchor={md.x > length / 2 ? "end" : "start"}
                      base="δ"
                      sub="max"
                      tail={` = ${fmt(md.y)} ${deflectionUnit}`}
                      color="var(--primary)"
                      bold
                    />
                  </>
                ) : null}
              </>
            );
          }}
        </Panel>
      ) : null}
    </figure>
  );
}

/* ── A sub-panel with a label and a drawable box; the child places its own
      zero line, so the SFD can centre it and the BMD can shift it. ────────── */
function Panel({
  label,
  height,
  children,
}: {
  label: string;
  height: number;
  children: (box: { plotTop: number; plotBottom: number }) => ReactNode;
}) {
  const plotTop = 22;
  const plotBottom = height - 18;
  return (
    <svg viewBox={`0 0 ${W} ${height}`} className="mt-1 h-auto w-full" role="img" aria-label={label}>
      <text x={PAD_L} y={11} fill="var(--text-muted)" style={{ fontSize: 9.5, fontWeight: 600 }}>
        {label}
      </text>
      {children({ plotTop, plotBottom })}
    </svg>
  );
}

/* ── The loading diagram: beam, supports, applied loads/couples, reactions. ── */
function LoadingPanel({
  length,
  lengthUnit,
  forceUnit,
  momentUnit,
  supports,
  pointLoads,
  bands,
  appliedMoments,
  reactions,
  X,
}: {
  length: number;
  lengthUnit: string;
  forceUnit: string;
  momentUnit: string;
  supports: { position: number; kind: "pin" | "roller" | "fixed" }[];
  pointLoads: { position: number; magnitude: number }[];
  bands: Band[];
  appliedMoments: { position: number; magnitude: number }[];
  reactions: { position: number; value: number; label: string; moment?: number | null }[];
  X: (x: number) => number;
}) {
  const H = 150;
  const yBeam = 88;
  const beamTop = yBeam - 3;
  const bandH = 20; // pixels for the tallest load intensity
  const wPeak = Math.max(1e-9, ...bands.map((b) => Math.max(Math.abs(b.wStart), Math.abs(b.wEnd))));
  const wY = (w: number) => beamTop - (Math.abs(w) / wPeak) * bandH; // profile height above the beam

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Beam loading diagram">
      <text x={PAD_L} y={11} fill="var(--text-muted)" style={{ fontSize: 9.5, fontWeight: 600 }}>
        Loading  (span L = {fmt(length)} {lengthUnit})
      </text>

      {/* Distributed-load bands (uniform, triangular or trapezoidal). */}
      {bands.map((b, i) => {
        const x0 = X(b.start);
        const x1 = X(b.end);
        const y0 = wY(b.wStart);
        const y1 = wY(b.wEnd);
        const uniform = Math.abs(b.wStart - b.wEnd) < 1e-9;
        const nTicks = Math.max(2, Math.min(12, Math.round((b.end - b.start) / (length / 12)) + 1));
        return (
          <g key={`b${i}`}>
            <path
              d={`M ${x0},${beamTop - 1} L ${x0},${y0.toFixed(1)} L ${x1},${y1.toFixed(1)} L ${x1},${beamTop - 1} Z`}
              fill="var(--primary)"
              fillOpacity={0.1}
              stroke="var(--primary)"
              strokeOpacity={0.5}
              strokeWidth={1}
            />
            {Array.from({ length: nTicks }, (_, j) => {
              const t = nTicks === 1 ? 0 : j / (nTicks - 1);
              const xx = b.start + (b.end - b.start) * t;
              const yy = b.wStart + (b.wEnd - b.wStart) * t;
              return (
                <line key={`t${j}`} x1={X(xx)} y1={wY(yy)} x2={X(xx)} y2={beamTop - 2} stroke="var(--primary)" strokeWidth={1} strokeOpacity={0.6} />
              );
            })}
            <text x={(x0 + x1) / 2} y={Math.min(y0, y1) - 4} textAnchor="middle" fill="var(--primary)" style={{ fontSize: 9, fontWeight: 600 }}>
              {uniform
                ? `w = ${fmt(b.wStart)} ${forceUnit}/${lengthUnit}`
                : `${fmt(b.wStart)}→${fmt(b.wEnd)} ${forceUnit}/${lengthUnit}`}
            </text>
          </g>
        );
      })}

      {/* Point loads: bold downward arrows. */}
      {pointLoads.map((pl, i) => (
        <g key={`p${i}`}>
          <line x1={X(pl.position)} y1={30} x2={X(pl.position)} y2={beamTop - 1} stroke="var(--text)" strokeWidth={1.75} />
          <polygon
            points={`${X(pl.position)},${beamTop} ${X(pl.position) - 4},${beamTop - 7} ${X(pl.position) + 4},${beamTop - 7}`}
            fill="var(--text)"
          />
          <text x={X(pl.position)} y={25} textAnchor="middle" fill="var(--text)" style={{ fontSize: 9, fontWeight: 600 }}>
            {fmt(pl.magnitude)} {forceUnit}
          </text>
        </g>
      ))}

      {/* Applied couples: curved arrows straddling the beam (CCW +). */}
      {appliedMoments.map((mo, i) => (
        <MomentArc
          key={`m${i}`}
          cx={X(mo.position)}
          cy={beamTop - 13}
          ccw={mo.magnitude >= 0}
          color="var(--text)"
          label={`${fmt(Math.abs(mo.magnitude))} ${momentUnit}`}
        />
      ))}

      {/* Beam */}
      <rect x={X(0)} y={beamTop} width={X(length) - X(0)} height={6} rx={1} fill="var(--border-strong)" />

      {/* Supports */}
      {supports.map((s, i) => {
        const x = X(s.position);
        const top = yBeam + 4;
        const base = yBeam + 18;
        if (s.kind === "fixed") {
          // A wall on the side away from the span, with diagonal hatching.
          const leftWall = s.position <= length / 2;
          const wx = leftWall ? x - 3 : x + 3;
          return (
            <g key={`s${i}`}>
              <line x1={x} y1={yBeam - 14} x2={x} y2={yBeam + 14} stroke="var(--text-muted)" strokeWidth={1.5} />
              {Array.from({ length: 6 }, (_, j) => {
                const hy = yBeam - 12 + j * 5;
                return (
                  <line
                    key={`h${j}`}
                    x1={wx}
                    y1={hy}
                    x2={wx + (leftWall ? -7 : 7)}
                    y2={hy + 6}
                    stroke="var(--text-muted)"
                    strokeWidth={1}
                    strokeOpacity={0.8}
                  />
                );
              })}
            </g>
          );
        }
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

      {/* Reactions: upward force arrows + a curved arrow for any fixing moment. */}
      {reactions.map((r, i) => {
        const x = X(r.position);
        const bottom = yBeam + 46;
        const topY = yBeam + 28;
        const up = r.value >= 0;
        return (
          <g key={`r${i}`}>
            {/* arrow points up for a positive (upward) reaction, down if it pulls down */}
            <line x1={x} y1={up ? bottom : topY} x2={x} y2={up ? topY : bottom} stroke="var(--accent)" strokeWidth={1.75} />
            <polygon
              points={
                up
                  ? `${x},${topY - 1} ${x - 4},${topY + 6} ${x + 4},${topY + 6}`
                  : `${x},${bottom + 1} ${x - 4},${bottom - 6} ${x + 4},${bottom - 6}`
              }
              fill="var(--accent)"
            />
            <text x={x} y={bottom + 12} textAnchor="middle" fill="var(--accent)" style={{ fontSize: 9, fontWeight: 600 }}>
              {r.label} = {fmt(r.value)} {forceUnit}
            </text>
            {r.moment != null && Math.abs(r.moment) > 1e-9 ? (
              <>
                <MomentArc cx={x} cy={yBeam} ccw={r.moment >= 0} color="var(--accent)" />
                <text x={x} y={bottom + 23} textAnchor="middle" fill="var(--accent)" style={{ fontSize: 8.5, fontWeight: 600 }}>
                  M = {fmt(r.moment)} {momentUnit}
                </text>
              </>
            ) : null}
          </g>
        );
      })}
    </svg>
  );
}

/* ── A curved arrow denoting a couple; direction by `ccw`. ─────────────────── */
function MomentArc({
  cx,
  cy,
  r = 10,
  ccw,
  color,
  label,
}: {
  cx: number;
  cy: number;
  r?: number;
  ccw: boolean;
  color: string;
  label?: string;
}) {
  // A ~280° arc leaving a gap; the arrowhead sits at the leading tip.
  const p = (deg: number) => {
    const a = (deg * Math.PI) / 180;
    return { x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) };
  };
  // In screen coords (y down) an increasing SVG sweep is clockwise; flip for CCW.
  const startDeg = ccw ? 40 : 140;
  const endDeg = ccw ? -240 : 400; // 280° span, opposite directions
  const s = p(startDeg);
  const e = p(endDeg);
  const sweep = endDeg > startDeg ? 1 : 0;
  const path = `M ${s.x.toFixed(1)},${s.y.toFixed(1)} A ${r} ${r} 0 1 ${sweep} ${e.x.toFixed(1)},${e.y.toFixed(1)}`;
  // Arrowhead: small triangle tangent to the arc at the leading end.
  const near = p(endDeg + (ccw ? 12 : -12));
  const ang = Math.atan2(e.y - near.y, e.x - near.x);
  const ah = 4.5;
  const a1 = { x: e.x - ah * Math.cos(ang - 0.5), y: e.y - ah * Math.sin(ang - 0.5) };
  const a2 = { x: e.x - ah * Math.cos(ang + 0.5), y: e.y - ah * Math.sin(ang + 0.5) };
  return (
    <g>
      <path d={path} fill="none" stroke={color} strokeWidth={1.6} />
      <polygon points={`${e.x.toFixed(1)},${e.y.toFixed(1)} ${a1.x.toFixed(1)},${a1.y.toFixed(1)} ${a2.x.toFixed(1)},${a2.y.toFixed(1)}`} fill={color} />
      {label ? (
        <text x={cx} y={cy - r - 4} textAnchor="middle" fill={color} style={{ fontSize: 9, fontWeight: 600 }}>
          {label}
        </text>
      ) : null}
    </g>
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
