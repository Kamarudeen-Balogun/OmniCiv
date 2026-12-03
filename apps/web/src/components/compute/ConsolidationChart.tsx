import { fmtTick } from "./plot-utils";

/**
 * ConsolidationChart — dependency-free design figures for geotech.consolidation
 * (1-D primary consolidation, Terzaghi). Three components, each framed on its own
 * and matched to one of the engine's plot modes:
 *
 *   • ConsolidationCompressionCurve — the e–log σ' compression path (settlement /
 *     index mode). Void ratio falls along a log stress axis; σ'₀, the optional
 *     preconsolidation pressure σ'p, and the final stress σ'f are marked, and the
 *     drop in void ratio between σ'₀ and σ'f is the settlement's whole story.
 *
 *   • ConsolidationRateCurve — Terzaghi's average degree of consolidation U
 *     against the time factor T_v (time / degree / cv modes). The curve rises and
 *     flattens toward the U = 100% ceiling; the operating point (the design time,
 *     the elapsed time, or the oedometer fitting point) is marked with dashed
 *     guides to both axes.
 *
 *   • ConsolidationLayerSchematic — the layer before and after primary
 *     consolidation (mv method): two columns to one scale, the settled column
 *     shorter by exactly the vertical strain, with the settlement S_c bracketed
 *     between their tops and the stress climbing σ'₀ → σ'f under the load Δσ.
 *
 * Nothing is derived in the drawing — every ordinate, marker and value comes from
 * the engine. Defaults reproduce the flagship normally-consolidated clay
 * (H₀ = 6 m, e₀ = 0.90, Cc = 0.30, σ'₀ = 100 kPa, Δσ = 120 kPa ⇒ Sc = 0.324 m).
 */

const MONO = "JetBrains Mono, monospace";

// ── Kernels mirrored from the engine, used only to build the default curves so
//    a bare render (no props) still shows the true flagship shapes. ────────────
const _TV_U60 = (Math.PI / 4) * 0.36; // U ≤ 60% parabolic branch limit

function uFromTv(Tv: number): number {
  if (Tv <= _TV_U60) return Math.sqrt((4 * Tv) / Math.PI);
  const uPct = 100 - 10 ** ((1.781 - Tv) / 0.933);
  return Math.max(0, Math.min(0.99999, uPct / 100));
}

function buildRate(opTv: number): { Tv: number; U: number }[] {
  const hi = Math.max(1, opTv * 1.3);
  const pts: { Tv: number; U: number }[] = [];
  for (let i = 1; i <= 60; i++) {
    const tv = (hi * i) / 60;
    pts.push({ Tv: Number(tv.toFixed(4)), U: Number((uFromTv(tv) * 100).toFixed(2)) });
  }
  return pts;
}

function buildCompression(
  e0: number,
  Cc: number,
  Cr: number,
  sigma0: number,
  sigmaF: number,
): { sigma: number; e: number }[] {
  const sLo = Math.min(sigma0, sigmaF) / 3;
  const sHi = Math.max(sigma0, sigmaF) * 3;
  const eAt = (s: number) => e0 - Cc * Math.log10(s / sigma0);
  void Cr;
  const pts: { sigma: number; e: number }[] = [];
  for (let i = 0; i <= 40; i++) {
    const s = sLo * (sHi / sLo) ** (i / 40);
    pts.push({ sigma: Number(s.toFixed(3)), e: Number(eAt(s).toFixed(4)) });
  }
  return pts;
}

const DEFAULT_COMPRESSION = buildCompression(0.9, 0.3, 0.03, 100, 220);
const DEFAULT_COMP_MARKERS = [
  { label: "σ'₀", sigma: 100, e: 0.9 },
  { label: "σ'f", sigma: 220, e: 0.7973 },
];
const DEFAULT_RATE = buildRate(0.848);

/** Log-decade ticks (1, 2, 5 × 10ⁿ) that fall inside [lo, hi]. */
function logTicks(lo: number, hi: number): number[] {
  const out: number[] = [];
  const d0 = Math.floor(Math.log10(lo));
  const d1 = Math.ceil(Math.log10(hi));
  for (let d = d0; d <= d1; d++) {
    for (const m of [1, 2, 5]) {
      const v = m * 10 ** d;
      if (v >= lo * 0.999 && v <= hi * 1.001) out.push(v);
    }
  }
  return out;
}

// ── Compression e–log σ' curve (settlement / index) ────────────────────────────

type CompPt = { sigma: number; e: number };
type CompMarker = { label: string; sigma: number; e: number };

/**
 * Void ratio down a logarithmic effective-stress axis — the virgin (and, when
 * over-consolidated, recompression) compression line the engine sampled. The
 * settlement is read straight off it: the void ratio drops from e(σ'₀) to e(σ'f),
 * and Sc = H₀·Δe/(1+e₀).
 */
export function ConsolidationCompressionCurve({
  compression = DEFAULT_COMPRESSION,
  markers = DEFAULT_COMP_MARKERS,
  Sc = 0.3244,
  Cc = 0.3,
  Cr = null,
  caseLabel = "normally consolidated",
  stressUnit = "kPa",
  lengthUnit = "m",
  className,
}: {
  compression?: CompPt[];
  markers?: CompMarker[];
  Sc?: number | null;
  Cc?: number | null;
  Cr?: number | null;
  caseLabel?: string | null;
  stressUnit?: string;
  lengthUnit?: string;
  className?: string;
}) {
  const pts = compression.filter((p) => p.sigma > 0 && Number.isFinite(p.e));
  const W = 460;
  const H = 300;
  const padL = 48;
  const padT = 40; // legend band
  const padB = 48;
  const padR = 16;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const bottomY = padT + plotH;

  const sigmas = pts.map((p) => p.sigma);
  const es = pts.map((p) => p.e);
  const sMin = Math.min(...sigmas);
  const sMax = Math.max(...sigmas);
  const L0 = Math.log10(sMin);
  const L1 = Math.log10(sMax);
  const eBot = Math.floor(Math.min(...es) / 0.05) * 0.05;
  const eTop = Math.ceil(Math.max(...es) / 0.05) * 0.05;

  const px = (sigma: number) => padL + ((Math.log10(sigma) - L0) / (L1 - L0 || 1)) * plotW;
  const py = (e: number) => padT + plotH - ((e - eBot) / (eTop - eBot || 1)) * plotH;

  const line = pts
    .map((p, i) => `${i === 0 ? "M" : "L"}${px(p.sigma).toFixed(2)},${py(p.e).toFixed(2)}`)
    .join(" ");

  const xTicks = logTicks(sMin, sMax);
  const eTicks: number[] = [];
  for (let v = eBot; v <= eTop + 1e-9; v += 0.05) eTicks.push(Number(v.toFixed(2)));

  // colour each marker by its role
  const markerColor = (label: string) =>
    label.includes("f") ? "var(--primary)" : label.includes("p") ? "var(--warning)" : "var(--accent)";

  return (
    <figure className={className}>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-auto w-full"
        role="img"
        aria-label={`Void ratio versus effective stress on a log axis. Settlement Sc = ${
          Sc != null ? fmtTick(Sc) : "n/a"
        } ${lengthUnit}. ${caseLabel ?? ""}.`}
      >
        {/* legend band */}
        <text x={padL} y={16} fill="var(--text)" style={{ fontSize: 11, fontFamily: MONO, fontWeight: 600 }}>
          S_c = {Sc != null ? fmtTick(Sc) : "—"} {lengthUnit}
        </text>
        <text x={padL} y={30} fill="var(--text-muted)" style={{ fontSize: 8.5, fontFamily: MONO }}>
          C_c = {Cc != null ? fmtTick(Cc) : "—"}
          {Cr != null ? `, C_r = ${fmtTick(Cr)}` : ""}
        </text>
        {caseLabel ? (
          <text x={W - padR} y={16} textAnchor="end" fill="var(--text-muted)" style={{ fontSize: 8.5, fontFamily: MONO }}>
            {caseLabel}
          </text>
        ) : null}

        {/* e grid + ticks */}
        {eTicks.map((t) => (
          <line key={`gy${t}`} x1={padL} x2={padL + plotW} y1={py(t)} y2={py(t)} stroke="var(--grid-line)" strokeWidth={1} />
        ))}
        {eTicks.map((t) => (
          <text key={`ty${t}`} x={padL - 6} y={py(t) + 3} textAnchor="end" fill="var(--text-faint)" style={{ fontSize: 8, fontFamily: MONO }}>
            {fmtTick(t)}
          </text>
        ))}

        {/* plot frame */}
        <rect x={padL} y={padT} width={plotW} height={plotH} fill="none" stroke="var(--border-strong)" strokeWidth={1} />

        {/* log σ' ticks */}
        {xTicks.map((t) => (
          <line key={`gx${t}`} x1={px(t)} x2={px(t)} y1={padT} y2={bottomY} stroke="var(--grid-line)" strokeWidth={1} />
        ))}
        {xTicks.map((t) => (
          <text key={`tx${t}`} x={px(t)} y={bottomY + 13} textAnchor="middle" fill="var(--text-faint)" style={{ fontSize: 8, fontFamily: MONO }}>
            {fmtTick(t)}
          </text>
        ))}

        {/* compression path */}
        <path d={line} fill="none" stroke="var(--primary)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />

        {/* stress markers with dashed guides to both axes */}
        {markers.map((m) => {
          const x = px(m.sigma);
          const y = py(m.e);
          if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
          const col = markerColor(m.label);
          return (
            <g key={m.label}>
              <line x1={x} y1={y} x2={x} y2={bottomY} stroke={col} strokeWidth={1} strokeDasharray="3 3" />
              <line x1={padL} y1={y} x2={x} y2={y} stroke={col} strokeWidth={1} strokeDasharray="3 3" />
              <circle cx={x} cy={y} r={4} fill={col} stroke="var(--surface)" strokeWidth={1.5} />
              <text x={x} y={py(eTop) - 3} textAnchor="middle" fill={col} style={{ fontSize: 8.5, fontFamily: MONO }}>
                {m.label} = {fmtTick(m.sigma)}
              </text>
            </g>
          );
        })}

        {/* x-axis title */}
        <text x={padL + plotW / 2} y={H - 6} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 9.5, fontFamily: MONO }}>
          effective stress σ&apos; ({stressUnit}, log scale)
        </text>

        {/* e-axis title */}
        <text
          x={12}
          y={padT + plotH / 2}
          textAnchor="middle"
          transform={`rotate(-90 12 ${padT + plotH / 2})`}
          fill="var(--text-muted)"
          style={{ fontSize: 9.5, fontFamily: MONO }}
        >
          void ratio e
        </text>
      </svg>
    </figure>
  );
}

// ── Terzaghi U–Tv rate curve (time / degree / cv) ──────────────────────────────

type RatePt = { Tv: number; U: number };

/**
 * Average degree of consolidation U against the time factor T_v — Terzaghi's
 * dimensionless settlement-rate curve. The operating point is the design/elapsed
 * time (time & degree modes, t in years) or the oedometer fitting point (cv mode,
 * t in minutes at U = 50% or 90%). Dashed guides drop to both axes.
 */
export function ConsolidationRateCurve({
  mode = "time",
  rate = DEFAULT_RATE,
  operating = { Tv: 0.848, U: 90, t: 3.05 },
  Hdr = null,
  cv = null,
  fitU = null,
  lengthUnit = "m",
  className,
}: {
  mode?: string;
  rate?: RatePt[];
  operating?: { Tv: number; U: number; t: number } | undefined;
  Hdr?: number | null;
  cv?: number | null;
  fitU?: number | null;
  lengthUnit?: string;
  className?: string;
}) {
  const pts = rate.filter((p) => Number.isFinite(p.Tv) && Number.isFinite(p.U));
  const W = 460;
  const H = 300;
  const padL = 46;
  const padT = 40; // legend band
  const padB = 46;
  const padR = 16;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const bottomY = padT + plotH;

  const opTv = operating?.Tv ?? 0;
  const xMax = Math.max(1e-6, ...pts.map((p) => p.Tv), opTv);
  // nice-ish Tv ticks: aim for ~5 across the span
  const rawStep = xMax / 5;
  const pow = Math.pow(10, Math.floor(Math.log10(rawStep)));
  const f = rawStep / pow;
  const step = (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * pow;
  const xTicks: number[] = [];
  for (let v = 0; v <= xMax + 1e-9; v += step) xTicks.push(Number(v.toFixed(4)));

  const px = (tv: number) => padL + (tv / xMax) * plotW;
  const py = (u: number) => padT + plotH - (Math.min(u, 100) / 100) * plotH;

  const line = pts.map((p, i) => `${i === 0 ? "M" : "L"}${px(p.Tv).toFixed(2)},${py(p.U).toFixed(2)}`).join(" ");
  const uTicks = [0, 20, 40, 60, 80, 100];

  const isCv = mode === "cv";
  const tUnit = isCv ? "min" : "yr";
  const tSym = isCv ? `t_${fitU ?? 90}` : "t";
  const hundred = py(100);

  const showOp = operating != null && Number.isFinite(operating.Tv) && Number.isFinite(operating.U);

  return (
    <figure className={className}>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-auto w-full"
        role="img"
        aria-label={`Average degree of consolidation versus time factor. Operating point T_v = ${
          showOp ? fmtTick(operating!.Tv) : "n/a"
        }, U = ${showOp ? fmtTick(operating!.U) : "n/a"} percent.`}
      >
        {/* legend band */}
        <text x={padL} y={16} fill="var(--text)" style={{ fontSize: 11, fontFamily: MONO, fontWeight: 600 }}>
          {showOp ? `U = ${fmtTick(operating!.U)}%  @  T_v = ${fmtTick(operating!.Tv)}` : "U–T_v curve"}
        </text>
        <text x={padL} y={30} fill="var(--text-muted)" style={{ fontSize: 8.5, fontFamily: MONO }}>
          {showOp ? `${tSym} = ${fmtTick(operating!.t)} ${tUnit}` : ""}
          {Hdr != null ? `   H_dr = ${fmtTick(Hdr)} ${lengthUnit}` : ""}
          {cv != null ? `   c_v = ${fmtTick(cv)} m²/yr` : ""}
        </text>

        {/* U grid + ticks */}
        {uTicks.map((t) => (
          <line key={`gy${t}`} x1={padL} x2={padL + plotW} y1={py(t)} y2={py(t)} stroke="var(--grid-line)" strokeWidth={1} />
        ))}
        {uTicks.map((t) => (
          <text key={`ty${t}`} x={padL - 6} y={py(t) + 3} textAnchor="end" fill="var(--text-faint)" style={{ fontSize: 8, fontFamily: MONO }}>
            {t}
          </text>
        ))}

        {/* plot frame */}
        <rect x={padL} y={padT} width={plotW} height={plotH} fill="none" stroke="var(--border-strong)" strokeWidth={1} />

        {/* Tv ticks */}
        {xTicks.map((t) => (
          <line key={`gx${t}`} x1={px(t)} x2={px(t)} y1={padT} y2={bottomY} stroke="var(--grid-line)" strokeWidth={1} />
        ))}
        {xTicks.map((t) => (
          <text key={`tx${t}`} x={px(t)} y={bottomY + 13} textAnchor="middle" fill="var(--text-faint)" style={{ fontSize: 8, fontFamily: MONO }}>
            {fmtTick(t)}
          </text>
        ))}

        {/* U = 100% ceiling (full primary consolidation) */}
        <line x1={padL} x2={padL + plotW} y1={hundred} y2={hundred} stroke="var(--success, #22c55e)" strokeWidth={1.5} strokeDasharray="5 3" />
        <text x={padL + plotW - 3} y={hundred + 11} textAnchor="end" fill="var(--success, #22c55e)" style={{ fontSize: 8.5, fontFamily: MONO }}>
          U = 100% (primary complete)
        </text>

        {/* U(Tv) curve */}
        <path d={line} fill="none" stroke="var(--primary)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />

        {/* operating point + dashed guides */}
        {showOp ? (
          <g>
            <line x1={px(operating!.Tv)} y1={py(operating!.U)} x2={px(operating!.Tv)} y2={bottomY} stroke="var(--warning)" strokeWidth={1} strokeDasharray="3 3" />
            <line x1={padL} y1={py(operating!.U)} x2={px(operating!.Tv)} y2={py(operating!.U)} stroke="var(--warning)" strokeWidth={1} strokeDasharray="3 3" />
            <circle cx={px(operating!.Tv)} cy={py(operating!.U)} r={4} fill="var(--warning)" stroke="var(--surface)" strokeWidth={1.5} />
            <text x={px(operating!.Tv) - 7} y={py(operating!.U) + 12} textAnchor="end" fill="var(--warning)" style={{ fontSize: 8.5, fontFamily: MONO }}>
              {tSym} = {fmtTick(operating!.t)} {tUnit}
            </text>
          </g>
        ) : null}

        {/* x-axis title */}
        <text x={padL + plotW / 2} y={H - 6} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 9.5, fontFamily: MONO }}>
          time factor T_v = c_v·t / H_dr²
        </text>

        {/* U-axis title */}
        <text
          x={12}
          y={padT + plotH / 2}
          textAnchor="middle"
          transform={`rotate(-90 12 ${padT + plotH / 2})`}
          fill="var(--text-muted)"
          style={{ fontSize: 9.5, fontFamily: MONO }}
        >
          degree of consolidation U (%)
        </text>
      </svg>
    </figure>
  );
}

// ── Layer before/after settlement schematic (mv method) ────────────────────────

/**
 * The clay layer before and after primary consolidation, drawn to one scale: the
 * settled column is shorter by exactly the vertical strain, the settlement S_c is
 * bracketed between the two tops, and the effective stress climbs σ'₀ → σ'f under
 * the applied increment Δσ.
 */
export function ConsolidationLayerSchematic({
  H0 = 6,
  Sc = 0.18,
  strain = 3.0,
  sigma0 = 100,
  sigmaF = 220,
  deltaSigma = 120,
  stressUnit = "kPa",
  lengthUnit = "m",
  className,
}: {
  H0?: number | null;
  Sc?: number | null;
  strain?: number | null; // %
  sigma0?: number | null;
  sigmaF?: number | null;
  deltaSigma?: number | null;
  stressUnit?: string;
  lengthUnit?: string;
  className?: string;
}) {
  const W = 460;
  const H = 320;
  const padT = 54; // load + legend band
  const baseY = H - 44; // common base line (impermeable stratum)
  const colTop = padT + 8;
  const colH = baseY - colTop; // pixel height mapped to H₀

  const eps = Math.max(0, Math.min(0.6, (strain ?? 0) / 100));
  const beforeH = colH;
  const afterH = colH * (1 - eps);
  const colW = 96;
  const xBefore = 74;
  const xAfter = 262;
  const beforeTopY = baseY - beforeH;
  const afterTopY = baseY - afterH;

  // hatch pattern id (unique enough within one figure)
  const hatch = "cons-soil-hatch";

  const arrow = (cx: number, topY: number) => (
    <g stroke="var(--danger, #ef4444)" strokeWidth={1.5} fill="var(--danger, #ef4444)">
      {[-28, 0, 28].map((dx) => (
        <g key={dx}>
          <line x1={cx + dx} y1={topY - 30} x2={cx + dx} y2={topY - 6} />
          <path d={`M${cx + dx - 3},${topY - 12} L${cx + dx},${topY - 5} L${cx + dx + 3},${topY - 12} Z`} stroke="none" />
        </g>
      ))}
    </g>
  );

  return (
    <figure className={className}>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-auto w-full"
        role="img"
        aria-label={`Clay layer before and after primary consolidation. Settlement Sc = ${
          Sc != null ? fmtTick(Sc) : "n/a"
        } ${lengthUnit}, vertical strain ${strain != null ? fmtTick(strain) : "n/a"} percent.`}
      >
        <defs>
          <pattern id={hatch} width={7} height={7} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width={7} height={7} fill="var(--accent)" fillOpacity={0.1} />
            <line x1={0} y1={0} x2={0} y2={7} stroke="var(--accent)" strokeWidth={0.75} strokeOpacity={0.5} />
          </pattern>
        </defs>

        {/* legend band */}
        <text x={24} y={18} fill="var(--text)" style={{ fontSize: 11, fontFamily: MONO, fontWeight: 600 }}>
          S_c = {Sc != null ? fmtTick(Sc) : "—"} {lengthUnit}
        </text>
        <text x={24} y={32} fill="var(--text-muted)" style={{ fontSize: 9, fontFamily: MONO }}>
          ε_v = {strain != null ? fmtTick(strain) : "—"}%   Δσ' = {deltaSigma != null ? fmtTick(deltaSigma) : "—"} {stressUnit}
        </text>

        {/* applied load Δσ over both columns — one label, over the AFTER
            column: the legend's second line already states Δσ′, and a label
            over the before column (y = beforeTopY − 34) sat 4 units above
            that legend line's baseline and overlapped it. Over the after
            column its x-range (272–348) never meets the legend line's
            (24–~164), at any strain. */}
        {arrow(xBefore + colW / 2, beforeTopY)}
        {arrow(xAfter + colW / 2, afterTopY)}
        <text x={xAfter + colW / 2} y={afterTopY - 34} textAnchor="middle" fill="var(--danger, #ef4444)" style={{ fontSize: 8.5, fontFamily: MONO }}>
          Δσ&apos; = {deltaSigma != null ? fmtTick(deltaSigma) : "—"} {stressUnit}
        </text>

        {/* impermeable base line (hatched underside) */}
        <line x1={40} y1={baseY} x2={W - 24} y2={baseY} stroke="var(--border-strong)" strokeWidth={1.5} />
        {Array.from({ length: 14 }).map((_, i) => (
          <line key={i} x1={44 + i * 30} y1={baseY} x2={38 + i * 30} y2={baseY + 7} stroke="var(--text-faint)" strokeWidth={1} />
        ))}

        {/* BEFORE column */}
        <rect x={xBefore} y={beforeTopY} width={colW} height={beforeH} fill={`url(#${hatch})`} stroke="var(--accent)" strokeWidth={1.5} />
        <text x={xBefore + colW / 2} y={baseY + 20} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 9, fontFamily: MONO }}>
          before
        </text>
        <text x={xBefore + colW / 2} y={(beforeTopY + baseY) / 2} textAnchor="middle" fill="var(--text)" style={{ fontSize: 9, fontFamily: MONO }}>
          σ&apos;₀ = {sigma0 != null ? fmtTick(sigma0) : "—"}
        </text>
        {/* H₀ dimension (left of before column) */}
        <g stroke="var(--text-muted)" strokeWidth={1}>
          <line x1={xBefore - 16} y1={beforeTopY} x2={xBefore - 16} y2={baseY} />
          <line x1={xBefore - 20} y1={beforeTopY} x2={xBefore - 12} y2={beforeTopY} />
          <line x1={xBefore - 20} y1={baseY} x2={xBefore - 12} y2={baseY} />
        </g>
        <text
          x={xBefore - 22}
          y={(beforeTopY + baseY) / 2}
          textAnchor="middle"
          transform={`rotate(-90 ${xBefore - 22} ${(beforeTopY + baseY) / 2})`}
          fill="var(--text-muted)"
          style={{ fontSize: 8.5, fontFamily: MONO }}
        >
          H₀ = {H0 != null ? fmtTick(H0) : "—"} {lengthUnit}
        </text>

        {/* AFTER column */}
        <rect x={xAfter} y={afterTopY} width={colW} height={afterH} fill={`url(#${hatch})`} stroke="var(--primary)" strokeWidth={1.5} />
        <text x={xAfter + colW / 2} y={baseY + 20} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 9, fontFamily: MONO }}>
          after
        </text>
        <text x={xAfter + colW / 2} y={(afterTopY + baseY) / 2} textAnchor="middle" fill="var(--text)" style={{ fontSize: 9, fontFamily: MONO }}>
          σ&apos;f = {sigmaF != null ? fmtTick(sigmaF) : "—"}
        </text>

        {/* original top level carried across to the after column (dashed) */}
        <line x1={xBefore} y1={beforeTopY} x2={xAfter + colW + 10} y2={beforeTopY} stroke="var(--text-faint)" strokeWidth={1} strokeDasharray="4 3" />

        {/* Sc settlement bracket on the after column (between original & settled tops) */}
        <g stroke="var(--warning)" strokeWidth={1.25}>
          <line x1={xAfter + colW + 10} y1={beforeTopY} x2={xAfter + colW + 10} y2={afterTopY} />
          <line x1={xAfter + colW + 6} y1={beforeTopY} x2={xAfter + colW + 14} y2={beforeTopY} />
          <line x1={xAfter + colW + 6} y1={afterTopY} x2={xAfter + colW + 14} y2={afterTopY} />
        </g>
        <text x={xAfter + colW + 16} y={(beforeTopY + afterTopY) / 2 + 3} fill="var(--warning)" style={{ fontSize: 8.5, fontFamily: MONO }}>
          S_c
        </text>

        {/* settled surface highlighted */}
        <line x1={xAfter} y1={afterTopY} x2={xAfter + colW} y2={afterTopY} stroke="var(--primary)" strokeWidth={2} />
      </svg>
    </figure>
  );
}
