/**
 * SedimentationChart — a dependency-free design figure for env.sedimentation
 * (discrete / Type I particle settling). Terminal settling velocity v_s against
 * particle diameter d on log–log axes — the settling curve bending from the Stokes
 * d² slope through the transitional range toward the Newton √d slope — with:
 *
 *   • the three regime zones marked by the diameters where Re_p = 1 (Stokes↑ limit)
 *     and Re_p = 1000 (Newton↓ limit), the transitional band between them shaded;
 *   • the operating particle (d, v_s) marked with dashed guides to both axes; and
 *   • in a basin problem, the surface overflow rate v_o as a horizontal cut-off and
 *     the critical diameter d* as a vertical one — particles at or right of d* (with
 *     v_s ≥ v_o) are completely removed (that region lightly shaded).
 *
 * Nothing is derived in the drawing — every ordinate, marker and value comes from
 * the engine's plot payload. The defaults reproduce the flagship case (fine sand,
 * ρp = 2650 kg/m³, water at 20 °C; d = 0.02 mm ⇒ v_s ≈ 0.359 mm/s, Stokes; a basin
 * at Q/A = 40 m/d ⇒ v_o ≈ 0.463 mm/s, d* ≈ 0.0227 mm), so a bare render still shows
 * the true shape.
 */

const MONO = "JetBrains Mono, monospace";
const G = 9.81;
const S_PER_DAY = 86_400;

// ── Settling kernels mirrored from the engine, used ONLY to build the default
//    curve / regime markers so a bare render (no props) shows the real shapes. ──────
function waterDensity(t: number): number {
  return 1000 * (1 - ((t + 288.9414) / (508929.2 * (t + 68.12963))) * (t - 3.9863) ** 2);
}
function waterViscosity(t: number): number {
  return 2.414e-5 * 10 ** (247.8 / (t + 133.15));
}
function dragCd(re: number): number {
  return 24 / re + 3 / Math.sqrt(re) + 0.34;
}
/** Terminal settling velocity (m/s) of a sphere of diameter d (m). */
function settlingVelocity(d: number, rhoP: number, rho: number, mu: number): number {
  const nu = mu / rho;
  const buoy = rhoP - rho;
  const vsStokes = (G * buoy * d * d) / (18 * mu);
  const reStokes = (vsStokes * d) / nu;
  if (reStokes <= 1) return vsStokes;
  const K = (4 * G * buoy * d) / (3 * rho);
  let vs = vsStokes;
  for (let i = 0; i < 60; i++) {
    const cd = dragCd((vs * d) / nu);
    const vn = Math.sqrt(K / cd);
    if (Math.abs(vn - vs) <= 1e-12 + 1e-9 * vn) {
      vs = vn;
      break;
    }
    vs = vn;
  }
  return vs;
}

type CurvePt = { d: number; vs: number }; // d in mm, vs in mm/s

function buildCurve(rhoP: number, rho: number, mu: number, dLoMm: number, dHiMm: number, n = 48): CurvePt[] {
  const la = Math.log10(dLoMm);
  const lb = Math.log10(dHiMm);
  return Array.from({ length: n }, (_, i) => {
    const dMm = 10 ** (la + ((lb - la) * i) / (n - 1));
    const vs = settlingVelocity(dMm / 1000, rhoP, rho, mu);
    return { d: Number(dMm.toFixed(6)), vs: Number((vs * 1000).toFixed(6)) };
  });
}

/** Diameter (mm) where Re_p reaches a target, by bisection on the monotone Re_p(d). */
function diameterAtRe(target: number, rhoP: number, rho: number, mu: number): number | null {
  const nu = mu / rho;
  const reOf = (dMm: number) => {
    const d = dMm / 1000;
    return (settlingVelocity(d, rhoP, rho, mu) * d) / nu;
  };
  let lo = 1e-4;
  let hi = 200;
  if (reOf(lo) > target || reOf(hi) < target) return null;
  for (let i = 0; i < 80; i++) {
    const mid = Math.sqrt(lo * hi);
    if (reOf(mid) < target) lo = mid;
    else hi = mid;
  }
  return Number(Math.sqrt(lo * hi).toFixed(6));
}

const DEF_RHO = waterDensity(20);
const DEF_MU = waterViscosity(20);
const DEFAULT_CURVE = buildCurve(2650, DEF_RHO, DEF_MU, 0.0025, 0.5);
const DEFAULT_RE1 = diameterAtRe(1, 2650, DEF_RHO, DEF_MU);
const DEFAULT_RE1000 = diameterAtRe(1000, 2650, DEF_RHO, DEF_MU);

// ── small formatters ────────────────────────────────────────────────────────────
const SUP: Record<string, string> = { "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹", "-": "⁻" };
function powLabel(v: number): string {
  const n = Math.round(Math.log10(v));
  return `10${String(n).split("").map((d) => SUP[d] ?? d).join("")}`;
}
/** Compact value: powers of ten as 10ⁿ, ordinary magnitudes as trimmed 3-sig-fig decimals. */
function fmtVal(v: number): string {
  if (!Number.isFinite(v)) return "—";
  if (v === 0) return "0";
  const a = Math.abs(v);
  if (a >= 1000 || a < 1e-3) {
    const n = Math.log10(a);
    if (Math.abs(n - Math.round(n)) < 1e-9) return (v < 0 ? "-" : "") + powLabel(a);
    return v.toExponential(1);
  }
  return Number(v.toPrecision(3)).toString();
}

/** Powers of ten inside [lo, hi]. */
function decadeTicks(lo: number, hi: number): number[] {
  const out: number[] = [];
  for (let d = Math.floor(Math.log10(lo)); d <= Math.ceil(Math.log10(hi)); d++) {
    const v = 10 ** d;
    if (v >= lo * 0.999 && v <= hi * 1.001) out.push(v);
  }
  return out;
}
/** 1, 2, 5 × 10ⁿ inside [lo, hi], for a narrow log axis. */
function logTicks125(lo: number, hi: number): number[] {
  const out: number[] = [];
  for (let d = Math.floor(Math.log10(lo)); d <= Math.ceil(Math.log10(hi)); d++) {
    for (const m of [1, 2, 5]) {
      const v = m * 10 ** d;
      if (v >= lo * 0.999 && v <= hi * 1.001) out.push(v);
    }
  }
  return out;
}
/** Fine grid for a narrow span, coarse (decades only) for a wide one. */
function autoLogTicks(lo: number, hi: number): number[] {
  const decades = Math.log10(hi) - Math.log10(lo);
  const t = decades > 3 ? decadeTicks(lo, hi) : logTicks125(lo, hi);
  return t.length >= 2 ? t : decadeTicks(lo, hi);
}

// ── The chart ────────────────────────────────────────────────────────────────────

export function SedimentationChart({
  curve = DEFAULT_CURVE,
  operating = { d: 0.02, vs: 0.3594, regime: "stokes" },
  reStokesD = DEFAULT_RE1,
  reNewtonD = DEFAULT_RE1000,
  vo = 40,
  voMmS = (40 / S_PER_DAY) * 1000,
  dCrit = 0.0227,
  mode = "basin",
  lengthUnit = "mm",
  velocityUnit = "mm/s",
  className,
}: {
  curve?: CurvePt[];
  operating?: { d?: number; vs?: number; regime?: string };
  reStokesD?: number | null;
  reNewtonD?: number | null;
  vo?: number | null;
  voMmS?: number | null;
  dCrit?: number | null;
  mode?: string;
  lengthUnit?: string;
  velocityUnit?: string;
  className?: string;
}) {
  const pts = (curve ?? []).filter((p) => Number.isFinite(p.d) && Number.isFinite(p.vs) && p.d > 0 && p.vs > 0);
  const opD = operating?.d;
  const opVs = operating?.vs;
  const regime = operating?.regime ?? "";
  const hasOp = Number.isFinite(opD) && Number.isFinite(opVs) && (opD as number) > 0 && (opVs as number) > 0;
  const basin = mode === "basin";
  const hasVo = basin && voMmS != null && Number.isFinite(voMmS) && (voMmS as number) > 0;
  const hasDcrit = basin && dCrit != null && Number.isFinite(dCrit) && (dCrit as number) > 0;

  const W = 460;
  const H = 300;
  const padL = 52;
  const padT = 40; // legend band
  const padB = 46;
  const padR = 16;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const bottomY = padT + plotH;

  // axis extents from every drawn quantity (curve, operating point, cut-offs)
  const dExtra = [hasOp ? (opD as number) : null, hasDcrit ? (dCrit as number) : null, reStokesD ?? null, reNewtonD ?? null].filter(
    (x): x is number => x != null && Number.isFinite(x) && x > 0,
  );
  const vsExtra = [hasOp ? (opVs as number) : null, hasVo ? (voMmS as number) : null].filter(
    (x): x is number => x != null && Number.isFinite(x) && x > 0,
  );
  const allD = pts.map((p) => p.d).concat(dExtra);
  const allVs = pts.map((p) => p.vs).concat(vsExtra);
  if (allD.length === 0 || allVs.length === 0) {
    return (
      <figure className={className}>
        <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Settling-velocity chart (no data)." />
      </figure>
    );
  }
  const dLo = Math.min(...allD) / 1.6;
  const dHi = Math.max(...allD) * 1.6;
  const vsLo = Math.min(...allVs) / 2;
  const vsHi = Math.max(...allVs) * 2;

  const Lx0 = Math.log10(dLo);
  const Lx1 = Math.log10(dHi);
  const Ly0 = Math.log10(vsLo);
  const Ly1 = Math.log10(vsHi);
  const px = (d: number) => padL + ((Math.log10(d) - Lx0) / (Lx1 - Lx0 || 1)) * plotW;
  const py = (vs: number) => padT + plotH - ((Math.log10(vs) - Ly0) / (Ly1 - Ly0 || 1)) * plotH;

  const clampX = (x: number) => Math.max(padL, Math.min(padL + plotW, x));
  const line = pts.map((p, i) => `${i === 0 ? "M" : "L"}${px(p.d).toFixed(2)},${py(p.vs).toFixed(2)}`).join(" ");

  const xTicks = autoLogTicks(dLo, dHi);
  const yTicks = autoLogTicks(vsLo, vsHi);

  // transitional band between Re_p = 1 and Re_p = 1000 (if both are within view)
  const bandLo = reStokesD != null && Number.isFinite(reStokesD) ? clampX(px(reStokesD)) : null;
  const bandHi = reNewtonD != null && Number.isFinite(reNewtonD) ? clampX(px(reNewtonD)) : null;

  return (
    <figure className={className}>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-auto w-full"
        role="img"
        aria-label={`Settling velocity versus particle diameter on log axes. Operating particle d = ${
          hasOp ? fmtVal(opD as number) : "n/a"
        } mm, v_s = ${hasOp ? fmtVal(opVs as number) : "n/a"} ${velocityUnit} (${regime}).${
          hasVo ? ` Surface overflow rate v_o = ${fmtVal(vo as number)} m/d.` : ""
        }${hasDcrit ? ` Smallest fully-removed particle d* = ${fmtVal(dCrit as number)} mm.` : ""}`}
      >
        {/* legend band */}
        <text x={padL} y={16} fill="var(--text)" style={{ fontSize: 11, fontFamily: MONO, fontWeight: 600 }}>
          {hasOp ? `v_s = ${fmtVal(opVs as number)} ${velocityUnit}  @  d = ${fmtVal(opD as number)} ${lengthUnit}` : "settling velocity"}
        </text>
        <text x={padL} y={30} fill="var(--text-muted)" style={{ fontSize: 8.5, fontFamily: MONO }}>
          {`regime: ${regime}`}
          {hasVo ? `   ·   v_o = ${fmtVal(vo as number)} m/d` : ""}
        </text>

        {/* transitional band */}
        {bandLo != null && bandHi != null && bandHi > bandLo ? (
          <>
            <rect x={bandLo} y={padT} width={bandHi - bandLo} height={plotH} fill="var(--warning)" fillOpacity={0.08} />
            <text x={(bandLo + bandHi) / 2} y={padT + 10} textAnchor="middle" fill="var(--warning)" style={{ fontSize: 7.5, fontFamily: MONO }}>
              transitional
            </text>
          </>
        ) : null}
        {/* Stokes zone label (left of the Re_p = 1 boundary) */}
        {bandLo != null && bandLo > padL + 24 ? (
          <text x={padL + 4} y={padT + 10} fill="var(--accent)" style={{ fontSize: 7.5, fontFamily: MONO }}>
            Stokes
          </text>
        ) : null}
        {bandHi != null && bandHi < padL + plotW - 30 ? (
          <text x={padL + plotW - 4} y={padT + 10} textAnchor="end" fill="var(--text-muted)" style={{ fontSize: 7.5, fontFamily: MONO }}>
            Newton
          </text>
        ) : null}

        {/* fully-removed region: d ≥ d* (basin mode) */}
        {hasDcrit ? (
          <rect x={clampX(px(dCrit as number))} y={padT} width={Math.max(0, padL + plotW - clampX(px(dCrit as number)))} height={plotH} fill="var(--primary)" fillOpacity={0.05} />
        ) : null}

        {/* y grid + ticks */}
        {yTicks.map((t) => (
          <line key={`gy${t}`} x1={padL} x2={padL + plotW} y1={py(t)} y2={py(t)} stroke="var(--grid-line)" strokeWidth={1} />
        ))}
        {yTicks.map((t) => (
          <text key={`ty${t}`} x={padL - 6} y={py(t) + 3} textAnchor="end" fill="var(--text-faint)" style={{ fontSize: 8, fontFamily: MONO }}>
            {fmtVal(t)}
          </text>
        ))}

        {/* plot frame */}
        <rect x={padL} y={padT} width={plotW} height={plotH} fill="none" stroke="var(--border-strong)" strokeWidth={1} />

        {/* x ticks */}
        {xTicks.map((t) => (
          <line key={`gx${t}`} x1={px(t)} x2={px(t)} y1={padT} y2={bottomY} stroke="var(--grid-line)" strokeWidth={1} />
        ))}
        {xTicks.map((t) => (
          <text key={`tx${t}`} x={px(t)} y={bottomY + 13} textAnchor="middle" fill="var(--text-faint)" style={{ fontSize: 8, fontFamily: MONO }}>
            {fmtVal(t)}
          </text>
        ))}

        {/* regime boundary markers */}
        {bandLo != null ? (
          <line x1={bandLo} x2={bandLo} y1={padT} y2={bottomY} stroke="var(--accent)" strokeWidth={1} strokeDasharray="2 3" />
        ) : null}
        {bandHi != null ? (
          <line x1={bandHi} x2={bandHi} y1={padT} y2={bottomY} stroke="var(--text-muted)" strokeWidth={1} strokeDasharray="2 3" />
        ) : null}

        {/* settling curve */}
        {pts.length > 1 ? (
          <path d={line} fill="none" stroke="var(--primary)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
        ) : null}

        {/* overflow-rate cut-off (basin mode) */}
        {hasVo ? (
          <>
            <line x1={padL} x2={padL + plotW} y1={py(voMmS as number)} y2={py(voMmS as number)} stroke="var(--warning)" strokeWidth={1.25} strokeDasharray="5 3" />
            <text x={padL + plotW - 2} y={py(voMmS as number) - 4} textAnchor="end" fill="var(--warning)" style={{ fontSize: 8, fontFamily: MONO }}>
              overflow rate v_o
            </text>
          </>
        ) : null}

        {/* critical diameter (basin mode) */}
        {hasDcrit ? (
          <>
            <line x1={clampX(px(dCrit as number))} x2={clampX(px(dCrit as number))} y1={padT} y2={bottomY} stroke="var(--primary)" strokeWidth={1.25} strokeDasharray="5 3" />
            <text x={clampX(px(dCrit as number)) + 4} y={bottomY - 4} fill="var(--primary)" style={{ fontSize: 8, fontFamily: MONO }}>
              d* {fmtVal(dCrit as number)} → fully removed
            </text>
          </>
        ) : null}

        {/* operating point + dashed guides */}
        {hasOp ? (
          <g>
            <line x1={px(opD as number)} y1={py(opVs as number)} x2={px(opD as number)} y2={bottomY} stroke="var(--text)" strokeWidth={1} strokeDasharray="3 3" />
            <line x1={padL} y1={py(opVs as number)} x2={px(opD as number)} y2={py(opVs as number)} stroke="var(--text)" strokeWidth={1} strokeDasharray="3 3" />
            <circle cx={px(opD as number)} cy={py(opVs as number)} r={4} fill="var(--text)" stroke="var(--surface)" strokeWidth={1.5} />
          </g>
        ) : null}

        {/* x-axis title */}
        <text x={padL + plotW / 2} y={H - 6} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 9.5, fontFamily: MONO }}>
          particle diameter d ({lengthUnit}, log scale)
        </text>

        {/* y-axis title — short: the full "settling velocity v_s (mm/s, log)"
            ran 41px past the top of the viewBox when rotated. Symbol, unit
            and scale all survive; the figure title names the quantity. */}
        <text
          x={12}
          y={padT + plotH / 2}
          textAnchor="middle"
          transform={`rotate(-90 12 ${padT + plotH / 2})`}
          fill="var(--text-muted)"
          style={{ fontSize: 9.5, fontFamily: MONO }}
        >
          v_s ({velocityUnit}, log)
        </text>
      </svg>
    </figure>
  );
}
