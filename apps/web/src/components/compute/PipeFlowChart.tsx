import { fmtTick, niceAxis } from "./plot-utils";

/**
 * PipeFlowChart — dependency-free design figures for hyd.pipe_flow (head loss in
 * a pressurised, full-bore pipe). Two components, each framed on its own and
 * matched to one of the engine's plot modes:
 *
 *   • PipeFlowMoodyChart — the Moody chart (Darcy–Weisbach). The Darcy friction
 *     factor f against the Reynolds number Re on log–log axes: the laminar line
 *     f = 64/Re, the turbulent Colebrook–White curve for this pipe's relative
 *     roughness ε/D, and the operating point (Re, f) with dashed guides to both
 *     axes. The band Re = 2300–4000 between the two curves is the transitional
 *     range where the factor is uncertain.
 *
 *   • PipeFlowSystemChart — the pipe system curve (Hazen–Williams). Head loss h
 *     against discharge Q on linear axes, with the operating point (Q, h) marked
 *     and guides dropped to both axes.
 *
 * Nothing is derived in the drawing — every ordinate, marker and value comes from
 * the engine. Defaults reproduce the flagship turbulent case (D = 0.3 m, L = 1 km,
 * Q = 0.1 m³/s, ε = 0.045 mm ⇒ Re ≈ 422,700, f ≈ 0.0152, h_f ≈ 5.18 m) and the
 * Hazen–Williams case (C = 130 ⇒ h_f ≈ 6.42 m at Q = 0.1 m³/s), so a bare render
 * still shows the true shapes.
 */

const MONO = "JetBrains Mono, monospace";

// ── Friction-factor kernels mirrored from the engine, used ONLY to build the
//    default Moody curves so a bare render (no props) shows the real shapes. ──────
function fSwameeJain(Re: number, rel: number): number {
  return 0.25 / Math.log10(rel / 3.7 + 5.74 / Re ** 0.9) ** 2;
}

function fColebrook(Re: number, rel: number): number {
  let f = fSwameeJain(Re, rel);
  for (let i = 0; i < 60; i++) {
    const rhs = -2 * Math.log10(rel / 3.7 + 2.51 / (Re * Math.sqrt(f)));
    const fNew = 1 / (rhs * rhs);
    if (Math.abs(fNew - f) < 1e-10) {
      f = fNew;
      break;
    }
    f = fNew;
  }
  return f;
}

function logspace(a: number, b: number, n: number): number[] {
  const la = Math.log10(a);
  const lb = Math.log10(b);
  return Array.from({ length: n }, (_, i) => 10 ** (la + ((lb - la) * i) / (n - 1)));
}

type MoodyPt = { Re: number; f: number };
type SysPt = { Q: number; hf: number };

function buildMoody(rel: number): { laminar: MoodyPt[]; turbulent: MoodyPt[] } {
  const laminar = logspace(500, 2300, 16).map((re) => ({ Re: Number(re.toFixed(1)), f: Number((64 / re).toFixed(5)) }));
  const turbulent = logspace(4000, 1e8, 44).map((re) => ({ Re: Number(re.toFixed(1)), f: Number(fColebrook(re, rel).toFixed(5)) }));
  return { laminar, turbulent };
}

function buildSystem(L: number, D: number, C: number, Qop: number): SysPt[] {
  const pts: SysPt[] = [];
  for (let i = 0; i < 41; i++) {
    const q = Qop * (0.05 + (1.95 * i) / 40);
    const hf = (10.67 * L * q ** 1.852) / (C ** 1.852 * D ** 4.87);
    pts.push({ Q: Number(q.toFixed(5)), hf: Number(hf.toFixed(4)) });
  }
  return pts;
}

const DEFAULT_REL = 1.5e-4;
const DEFAULT_MOODY = buildMoody(DEFAULT_REL);
const DEFAULT_SYSTEM = buildSystem(1000, 0.3, 130, 0.1);

// ── small formatters ────────────────────────────────────────────────────────────
const SUP: Record<string, string> = { "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹" };
/** Power-of-ten label, e.g. 10000 → "10⁴". */
function powLabel(v: number): string {
  const n = Math.round(Math.log10(v));
  return `10${String(n).split("").map((d) => SUP[d] ?? d).join("")}`;
}
/** Friction factors are small; show 3 significant figures (0.0152), integers via fmtTick. */
function fmtF(v: number): string {
  if (!Number.isFinite(v)) return "—";
  if (v >= 1) return fmtTick(v);
  return Number(v.toPrecision(3)).toString();
}
/** Reynolds numbers read best grouped (422,724). */
function fmtRe(v: number): string {
  if (!Number.isFinite(v)) return "—";
  return Math.round(v).toLocaleString("en-US");
}

/** Powers of ten inside [lo, hi], for a log axis that spans several decades. */
function decadeTicks(lo: number, hi: number): number[] {
  const out: number[] = [];
  const d0 = Math.floor(Math.log10(lo));
  const d1 = Math.ceil(Math.log10(hi));
  for (let d = d0; d <= d1; d++) {
    const v = 10 ** d;
    if (v >= lo * 0.999 && v <= hi * 1.001) out.push(v);
  }
  return out;
}

/** 1, 2, 5 × 10ⁿ inside [lo, hi], for a narrow log axis (the friction factor). */
function logTicks125(lo: number, hi: number): number[] {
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

// ── Moody chart (Darcy–Weisbach): f vs Re, log–log ──────────────────────────────

/**
 * The Darcy friction factor against the Reynolds number on log–log axes — a Moody
 * chart for this one pipe. The laminar line f = 64/Re and the turbulent
 * Colebrook–White curve (for this relative roughness ε/D) are the engine's; the
 * operating point (Re, f) is marked with dashed guides to both axes.
 */
export function PipeFlowMoodyChart({
  laminar = DEFAULT_MOODY.laminar,
  turbulent = DEFAULT_MOODY.turbulent,
  operating = { Re: 422724, f: 0.01522 },
  relRough = DEFAULT_REL,
  regime = "turbulent",
  className,
}: {
  laminar?: MoodyPt[];
  turbulent?: MoodyPt[];
  operating?: { Re?: number; f?: number };
  relRough?: number | null;
  regime?: string;
  className?: string;
}) {
  const lam = (laminar ?? []).filter((p) => p.Re > 0 && p.f > 0);
  const turb = (turbulent ?? []).filter((p) => p.Re > 0 && p.f > 0);
  const opRe = operating?.Re;
  const opF = operating?.f;
  const hasOp = Number.isFinite(opRe) && Number.isFinite(opF) && (opRe as number) > 0 && (opF as number) > 0;

  const W = 460;
  const H = 300;
  const padL = 50;
  const padT = 40; // legend band
  const padB = 46;
  const padR = 16;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const bottomY = padT + plotH;

  const allRe = [...lam, ...turb].map((p) => p.Re).concat(hasOp ? [opRe as number] : []);
  const allF = [...lam, ...turb].map((p) => p.f).concat(hasOp ? [opF as number] : []);
  const reLo = Math.min(...allRe);
  const reHi = Math.max(...allRe);
  const fLo = Math.min(...allF) * 0.8;
  const fHi = Math.max(...allF) * 1.2;

  const Lx0 = Math.log10(reLo);
  const Lx1 = Math.log10(reHi);
  const Ly0 = Math.log10(fLo);
  const Ly1 = Math.log10(fHi);
  const px = (re: number) => padL + ((Math.log10(re) - Lx0) / (Lx1 - Lx0 || 1)) * plotW;
  const py = (f: number) => padT + plotH - ((Math.log10(f) - Ly0) / (Ly1 - Ly0 || 1)) * plotH;

  const path = (pts: MoodyPt[]) =>
    pts.map((p, i) => `${i === 0 ? "M" : "L"}${px(p.Re).toFixed(2)},${py(p.f).toFixed(2)}`).join(" ");

  const xTicks = decadeTicks(reLo, reHi);
  const yTicks = logTicks125(fLo, fHi);

  // transitional band Re = 2300–4000, shaded between the two curves
  const bandX0 = px(2300);
  const bandX1 = px(4000);

  return (
    <figure className={className}>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-auto w-full"
        role="img"
        aria-label={`Moody chart: Darcy friction factor versus Reynolds number on log axes. Operating point Re = ${
          hasOp ? fmtRe(opRe as number) : "n/a"
        }, f = ${hasOp ? fmtF(opF as number) : "n/a"} (${regime}).`}
      >
        {/* legend band */}
        <text x={padL} y={16} fill="var(--text)" style={{ fontSize: 11, fontFamily: MONO, fontWeight: 600 }}>
          {hasOp ? `f = ${fmtF(opF as number)}  @  Re = ${fmtRe(opRe as number)}` : "Moody chart"}
        </text>
        <text x={padL} y={30} fill="var(--text-muted)" style={{ fontSize: 8.5, fontFamily: MONO }}>
          {relRough != null ? `ε/D = ${fmtF(relRough)}   ` : ""}
          {`regime: ${regime}`}
        </text>

        {/* transitional band */}
        {Number.isFinite(bandX0) && Number.isFinite(bandX1) ? (
          <>
            <rect x={bandX0} y={padT} width={Math.max(0, bandX1 - bandX0)} height={plotH} fill="var(--warning)" fillOpacity={0.08} />
            {/* The band label sits at the BOTTOM of the band: at the top it
                collided with the "laminar 64/Re" label, which starts at the
                laminar line's left end. The bottom of the band is empty (both
                curves have left it by then). */}
            <text x={(bandX0 + bandX1) / 2} y={bottomY - 6} textAnchor="middle" fill="var(--warning)" style={{ fontSize: 7.5, fontFamily: MONO }}>
              transitional
            </text>
          </>
        ) : null}

        {/* f grid + ticks */}
        {yTicks.map((t) => (
          <line key={`gy${t}`} x1={padL} x2={padL + plotW} y1={py(t)} y2={py(t)} stroke="var(--grid-line)" strokeWidth={1} />
        ))}
        {yTicks.map((t) => (
          <text key={`ty${t}`} x={padL - 6} y={py(t) + 3} textAnchor="end" fill="var(--text-faint)" style={{ fontSize: 8, fontFamily: MONO }}>
            {fmtF(t)}
          </text>
        ))}

        {/* plot frame */}
        <rect x={padL} y={padT} width={plotW} height={plotH} fill="none" stroke="var(--border-strong)" strokeWidth={1} />

        {/* Re ticks */}
        {xTicks.map((t) => (
          <line key={`gx${t}`} x1={px(t)} x2={px(t)} y1={padT} y2={bottomY} stroke="var(--grid-line)" strokeWidth={1} />
        ))}
        {xTicks.map((t) => (
          <text key={`tx${t}`} x={px(t)} y={bottomY + 13} textAnchor="middle" fill="var(--text-faint)" style={{ fontSize: 8, fontFamily: MONO }}>
            {powLabel(t)}
          </text>
        ))}

        {/* laminar line */}
        {lam.length > 1 ? (
          <path d={path(lam)} fill="none" stroke="var(--accent)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
        ) : null}
        {lam.length > 1 ? (
          <text x={px(lam[0].Re) + 4} y={py(lam[0].f) - 4} fill="var(--accent)" style={{ fontSize: 8, fontFamily: MONO }}>
            laminar 64/Re
          </text>
        ) : null}

        {/* turbulent curve */}
        {turb.length > 1 ? (
          <path d={path(turb)} fill="none" stroke="var(--primary)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
        ) : null}
        {turb.length > 1 ? (
          <text x={px(turb[Math.floor(turb.length * 0.35)].Re)} y={py(turb[Math.floor(turb.length * 0.35)].f) - 5} fill="var(--primary)" style={{ fontSize: 8, fontFamily: MONO }}>
            turbulent (Colebrook)
          </text>
        ) : null}

        {/* operating point + dashed guides */}
        {hasOp ? (
          <g>
            <line x1={px(opRe as number)} y1={py(opF as number)} x2={px(opRe as number)} y2={bottomY} stroke="var(--warning)" strokeWidth={1} strokeDasharray="3 3" />
            <line x1={padL} y1={py(opF as number)} x2={px(opRe as number)} y2={py(opF as number)} stroke="var(--warning)" strokeWidth={1} strokeDasharray="3 3" />
            <circle cx={px(opRe as number)} cy={py(opF as number)} r={4} fill="var(--warning)" stroke="var(--surface)" strokeWidth={1.5} />
          </g>
        ) : null}

        {/* x-axis title */}
        <text x={padL + plotW / 2} y={H - 6} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 9.5, fontFamily: MONO }}>
          Reynolds number Re = V·D/ν (log scale)
        </text>

        {/* y-axis title — short: the full "friction factor f (log scale)"
            ran 18px past the top of the viewBox when rotated (the title is
            longer than the plot is tall). The ticks are powers of ten, so
            "(log)" keeps the scale note. */}
        <text
          x={12}
          y={padT + plotH / 2}
          textAnchor="middle"
          transform={`rotate(-90 12 ${padT + plotH / 2})`}
          fill="var(--text-muted)"
          style={{ fontSize: 9.5, fontFamily: MONO }}
        >
          friction factor (log)
        </text>
      </svg>
    </figure>
  );
}

// ── System curve (Hazen–Williams): head loss vs discharge, linear ────────────────

/**
 * Head loss against discharge — the pipe system curve. Head loss rises steeply
 * with flow (h ∝ Q^1.852 for Hazen–Williams); the operating point (Q, h) is the
 * engine's, marked with dashed guides to both axes.
 */
export function PipeFlowSystemChart({
  curve = DEFAULT_SYSTEM,
  operating = { Q: 0.1, hf: 6.42 },
  regime = "turbulent",
  lengthUnit = "m",
  className,
}: {
  curve?: SysPt[];
  operating?: { Q?: number; hf?: number };
  regime?: string;
  lengthUnit?: string;
  className?: string;
}) {
  const pts = (curve ?? []).filter((p) => Number.isFinite(p.Q) && Number.isFinite(p.hf) && p.Q >= 0 && p.hf >= 0);
  const opQ = operating?.Q;
  const opH = operating?.hf;
  const hasOp = Number.isFinite(opQ) && Number.isFinite(opH);

  const W = 460;
  const H = 300;
  const padL = 50;
  const padT = 40; // legend band
  const padB = 46;
  const padR = 16;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const bottomY = padT + plotH;

  const qMax = Math.max(1e-9, ...pts.map((p) => p.Q), hasOp ? (opQ as number) : 0);
  const hMax = Math.max(1e-9, ...pts.map((p) => p.hf), hasOp ? (opH as number) : 0);
  const xAxis = niceAxis(qMax, 5);
  const yAxis = niceAxis(hMax, 5);

  const px = (q: number) => padL + (q / xAxis.max) * plotW;
  const py = (h: number) => padT + plotH - (h / yAxis.max) * plotH;

  const line = pts.map((p, i) => `${i === 0 ? "M" : "L"}${px(p.Q).toFixed(2)},${py(p.hf).toFixed(2)}`).join(" ");

  return (
    <figure className={className}>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-auto w-full"
        role="img"
        aria-label={`Pipe system curve: head loss versus discharge. Operating point Q = ${
          hasOp ? fmtTick(opQ as number) : "n/a"
        } m³/s, head loss ${hasOp ? fmtTick(opH as number) : "n/a"} ${lengthUnit}.`}
      >
        {/* legend band */}
        <text x={padL} y={16} fill="var(--text)" style={{ fontSize: 11, fontFamily: MONO, fontWeight: 600 }}>
          {hasOp ? `h = ${fmtTick(opH as number)} ${lengthUnit}  @  Q = ${fmtTick(opQ as number)} m³/s` : "system curve"}
        </text>
        <text x={padL} y={30} fill="var(--text-muted)" style={{ fontSize: 8.5, fontFamily: MONO }}>
          Hazen–Williams  ·  h ∝ Q^1.852  ·  {regime}
        </text>

        {/* h grid + ticks */}
        {yAxis.ticks.map((t) => (
          <line key={`gy${t}`} x1={padL} x2={padL + plotW} y1={py(t)} y2={py(t)} stroke="var(--grid-line)" strokeWidth={1} />
        ))}
        {yAxis.ticks.map((t) => (
          <text key={`ty${t}`} x={padL - 6} y={py(t) + 3} textAnchor="end" fill="var(--text-faint)" style={{ fontSize: 8, fontFamily: MONO }}>
            {fmtTick(t)}
          </text>
        ))}

        {/* plot frame */}
        <rect x={padL} y={padT} width={plotW} height={plotH} fill="none" stroke="var(--border-strong)" strokeWidth={1} />

        {/* Q ticks */}
        {xAxis.ticks.map((t) => (
          <line key={`gx${t}`} x1={px(t)} x2={px(t)} y1={padT} y2={bottomY} stroke="var(--grid-line)" strokeWidth={1} />
        ))}
        {xAxis.ticks.map((t) => (
          <text key={`tx${t}`} x={px(t)} y={bottomY + 13} textAnchor="middle" fill="var(--text-faint)" style={{ fontSize: 8, fontFamily: MONO }}>
            {fmtTick(t)}
          </text>
        ))}

        {/* system curve */}
        {pts.length > 1 ? (
          <path d={line} fill="none" stroke="var(--primary)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
        ) : null}

        {/* operating point + dashed guides */}
        {hasOp ? (
          <g>
            <line x1={px(opQ as number)} y1={py(opH as number)} x2={px(opQ as number)} y2={bottomY} stroke="var(--warning)" strokeWidth={1} strokeDasharray="3 3" />
            <line x1={padL} y1={py(opH as number)} x2={px(opQ as number)} y2={py(opH as number)} stroke="var(--warning)" strokeWidth={1} strokeDasharray="3 3" />
            <circle cx={px(opQ as number)} cy={py(opH as number)} r={4} fill="var(--warning)" stroke="var(--surface)" strokeWidth={1.5} />
            <text x={px(opQ as number) - 7} y={py(opH as number) - 7} textAnchor="end" fill="var(--warning)" style={{ fontSize: 8.5, fontFamily: MONO }}>
              operating point
            </text>
          </g>
        ) : null}

        {/* x-axis title */}
        <text x={padL + plotW / 2} y={H - 6} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 9.5, fontFamily: MONO }}>
          discharge Q (m³/s)
        </text>

        {/* y-axis title */}
        <text
          x={12}
          y={padT + plotH / 2}
          textAnchor="middle"
          transform={`rotate(-90 12 ${padT + plotH / 2})`}
          fill="var(--text-muted)"
          style={{ fontSize: 9.5, fontFamily: MONO }}
        >
          head loss h ({lengthUnit})
        </text>
      </svg>
    </figure>
  );
}
