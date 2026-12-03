import { SvgLabel } from "./SvgLabel";

/**
 * RcSection — a dependency-free SVG of a reinforced-concrete section at the
 * ultimate limit state (module struct.rc_beam_flexure). Handles any section the
 * engine solves: rectangular or T/L flanged, singly- or doubly-reinforced, under
 * EC2, BS 8110 or ACI. Two panels sharing one depth scale:
 *
 *   • left  — the concrete section (rectangular, or a flange b_f × h_f on a web
 *             b_w): the compression zone (depth λx / 0.9x / β₁c) shaded, the neutral
 *             axis at depth x, the tension steel at effective depth d, and any
 *             compression steel A_s' at depth d′;
 *   • right — the equivalent rectangular stress block (η·f_cd, 0.67·f_cu/γ_m,
 *             or 0.85 f′_c, over depth λx / 0.9x / β₁c) with the internal couple F_c (concrete), F_s (steel) and,
 *             when doubly-reinforced, F_sc (compression steel), plus the lever
 *             arm z between the concrete and steel lines of action.
 *
 * Pure presentation of engine output — the neutral axis, lever arm and forces
 * are all solved in Python. Defaults render the golden example
 * (M_Rd = 247.56 kN·m; b = 300, d = 450, x = 156.65, z = 387.34 mm).
 */
export function RcSection({
  shape = "rectangular",
  code = "EC2",
  b = 300,
  d = 450,
  bf = null,
  hf = null,
  bw = null,
  x = 156.65,
  lambdaX = 125.32,
  z = 387.34,
  dPrime = null,
  AsPrime = null,
  etaFcd = 17,
  Fc = 639.13,
  Fs = 639.13,
  Fsc = null,
  phi = null,
  lengthUnit = "mm",
  stressUnit = "MPa",
  forceUnit = "kN",
  className,
}: {
  shape?: string;
  code?: string;
  b?: number;
  d?: number;
  bf?: number | null;
  hf?: number | null;
  bw?: number | null;
  x?: number;
  lambdaX?: number;
  z?: number;
  dPrime?: number | null;
  AsPrime?: number | null;
  etaFcd?: number;
  Fc?: number;
  Fs?: number;
  Fsc?: number | null;
  phi?: number | null;
  lengthUnit?: string;
  stressUnit?: string;
  forceUnit?: string;
  className?: string;
}) {
  const W = 360;
  const H = 250;
  const topY = 30;
  const botY = 206;

  const flanged = (shape === "T" || shape === "L") && !!bf && !!hf && !!bw;
  const doubly = !!AsPrime && AsPrime > 0 && dPrime != null;

  // Shared vertical depth scale (depth increases downward), with headroom below
  // the steel so the bar sits inside the section.
  const depthMax = Math.max(d * 1.08, x * 1.1, 1);
  const yOf = (depth: number) => topY + (depth / depthMax) * (botY - topY);

  // Left panel — the concrete section. The drawn full width maps to the widest
  // part (b for rectangular, b_f for flanged); the web is scaled from it.
  const secX0 = 58;
  const secW = 84;
  const secX1 = secX0 + secW;
  const webW = flanged ? Math.max(10, secW * (bw! / bf!)) : secW;
  // T-section web is centred; L-section web is flush left.
  const webX0 = shape === "L" ? secX0 : secX0 + (secW - webW) / 2;
  const webX1 = webX0 + webW;
  const yNA = yOf(x);
  const yBlock = yOf(lambdaX);
  const yHf = flanged ? yOf(hf!) : topY;
  const ySteel = yOf(d);
  const yDp = doubly ? yOf(dPrime!) : topY;

  // Right panel — stress block + force couple, on a common reference face.
  const baseX = 208;
  const stressW = Math.min(84, Math.max(24, etaFcd * 3.6)); // px ∝ stress intensity
  const yFc = yOf(lambdaX / 2);
  const zX = baseX + stressW + 34;

  // Tension steel sits in the web (flanged) or across the section (rectangular).
  const barLo = flanged ? webX0 : secX0;
  const barHi = flanged ? webX1 : secX1;
  const steelXs = [barLo + (barHi - barLo) * 0.22, (barLo + barHi) / 2, barHi - (barHi - barLo) * 0.22];
  const compXs = [secX0 + secW * 0.3, secX0 + secW * 0.7];

  // Section outline: a plain rectangle, or a T/L polygon (flange over web).
  const outline = flanged
    ? `${secX0},${topY} ${secX1},${topY} ${secX1},${yHf} ${webX1},${yHf} ${webX1},${botY} ${webX0},${botY} ${webX0},${yHf} ${secX0},${yHf}`
    : null;

  // EC2 renders η·f_cd via SvgLabel below; ACI and BS 8110 carry their own
  // stress in plain text (0.85·f′c, 0.67·f_cu/γ_m — the BS 8110 simplified
  // stress block, engine rc_beam_flexure.py: the uniform stress 0.67·f_cu/γ_m
  // over 0.9x).
  const stressLabel = code === "ACI" ? "0.85·f′c" : code === "BS8110" ? "0.67·f_cu/γ_m" : null;

  return (
    <figure className={className}>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-auto w-full"
        role="img"
        aria-label={`Reinforced-concrete ${shape} section (${code}): neutral axis x = ${x.toFixed(1)} mm, lever arm z = ${z.toFixed(1)} mm`}
      >
        {/* ── Left: concrete section ──────────────────────────────────────── */}
        {/* compression zone (stress-block depth): flange part, then web part */}
        {flanged ? (
          <>
            <rect x={secX0} y={topY} width={secW} height={Math.min(yBlock, yHf) - topY} fill="var(--primary)" fillOpacity={0.16} />
            {yBlock > yHf ? (
              <rect x={webX0} y={yHf} width={webW} height={yBlock - yHf} fill="var(--primary)" fillOpacity={0.16} />
            ) : null}
          </>
        ) : (
          <rect x={secX0} y={topY} width={secW} height={yBlock - topY} fill="var(--primary)" fillOpacity={0.16} />
        )}
        {/* section outline */}
        {flanged ? (
          <polygon points={outline!} fill="none" stroke="var(--border-strong)" strokeWidth={1.5} />
        ) : (
          <rect x={secX0} y={topY} width={secW} height={botY - topY} fill="none" stroke="var(--border-strong)" strokeWidth={1.5} />
        )}
        {/* neutral axis */}
        <line x1={secX0 - 8} y1={yNA} x2={secX1 + 8} y2={yNA} stroke="var(--primary)" strokeWidth={1.5} strokeDasharray="5 3" />
        <text x={secX1 + 10} y={yNA + 3} fill="var(--primary)" style={{ fontSize: 8.5, fontFamily: "JetBrains Mono, monospace" }}>
          N.A.
        </text>
        {/* compression steel bars (doubly-reinforced) at depth d′ */}
        {doubly
          ? compXs.map((sx, i) => (
              <circle key={`c${i}`} cx={sx} cy={yDp} r={3.4} fill="var(--primary)" stroke="var(--surface)" strokeWidth={1.3} />
            ))
          : null}
        {/* tension steel bars */}
        {steelXs.map((sx, i) => (
          <circle key={i} cx={sx} cy={ySteel} r={4} fill="var(--accent)" stroke="var(--surface)" strokeWidth={1.5} />
        ))}

        {/* width dimension (top) — b, or b_f for flanged */}
        <line x1={secX0} y1={topY - 12} x2={secX1} y2={topY - 12} stroke="var(--text-faint)" strokeWidth={1} />
        <text x={(secX0 + secX1) / 2} y={topY - 15} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 8.5, fontFamily: "JetBrains Mono, monospace" }}>
          {flanged ? "b" : "b"}
          {flanged ? <tspan dy={2} style={{ fontSize: 6.5 }}>f</tspan> : null}
          {flanged ? <tspan dy={-2}> = {bf} {lengthUnit}</tspan> : ` = ${b} ${lengthUnit}`}
        </text>
        {/* d dimension (left, to steel) */}
        <line x1={secX0 - 20} y1={topY} x2={secX0 - 20} y2={ySteel} stroke="var(--text-faint)" strokeWidth={1} />
        <line x1={secX0 - 23} y1={topY} x2={secX0 - 17} y2={topY} stroke="var(--text-faint)" strokeWidth={1} />
        <line x1={secX0 - 23} y1={ySteel} x2={secX0 - 17} y2={ySteel} stroke="var(--text-faint)" strokeWidth={1} />
        <text x={secX0 - 24} y={(topY + ySteel) / 2} textAnchor="middle" fill="var(--text-muted)" transform={`rotate(-90 ${secX0 - 24} ${(topY + ySteel) / 2})`} style={{ fontSize: 8.5, fontFamily: "JetBrains Mono, monospace" }}>
          d = {d} {lengthUnit}
        </text>

        {/* ── Right: stress block + internal force couple ─────────────────── */}
        {/* reference (compression) face */}
        <line x1={baseX} y1={topY} x2={baseX} y2={botY} stroke="var(--border)" strokeWidth={1} />
        {/* rectangular stress block over its depth (λx / 0.9x / β₁c by code) */}
        <rect x={baseX} y={topY} width={stressW} height={yBlock - topY} fill="var(--primary)" fillOpacity={0.16} stroke="var(--primary)" strokeWidth={1.2} />
        {stressLabel ? (
          <text x={baseX + stressW / 2} y={topY - 4} textAnchor="middle" fill="var(--primary)" style={{ fontSize: 8, fontFamily: "JetBrains Mono, monospace" }}>
            {stressLabel} = {etaFcd} {stressUnit}
          </text>
        ) : (
          <SvgLabel x={baseX + stressW / 2} y={topY - 4} base="η·f" sub="cd" tail={` = ${etaFcd} ${stressUnit}`} fill="var(--primary)" size={8} mono />
        )}

        {/* F_c — compression resultant at the block centroid (→) */}
        <line x1={baseX} y1={yFc} x2={baseX + stressW + 6} y2={yFc} stroke="var(--text)" strokeWidth={1.6} />
        <polygon points={`${baseX + stressW + 12},${yFc} ${baseX + stressW + 4},${yFc - 3.5} ${baseX + stressW + 4},${yFc + 3.5}`} fill="var(--text)" />
        <SvgLabel x={baseX + stressW + 15} y={yFc - 4} anchor="start" base="F" sub="c" tail={` = ${Fc.toFixed(0)} ${forceUnit}`} fill="var(--text-muted)" size={8.5} mono />

        {/* F_sc — compression-steel resultant (doubly-reinforced) at depth d′ (→) */}
        {doubly && Fsc ? (
          <>
            <line x1={baseX} y1={yDp} x2={baseX + 18} y2={yDp} stroke="var(--primary)" strokeWidth={1.4} />
            <polygon points={`${baseX + 24},${yDp} ${baseX + 16},${yDp - 3} ${baseX + 16},${yDp + 3}`} fill="var(--primary)" />
            <SvgLabel x={baseX + 27} y={yDp - 3} anchor="start" base="F" sub="sc" tail={` = ${Fsc.toFixed(0)}`} fill="var(--primary)" size={8} mono />
          </>
        ) : null}

        {/* F_s — steel tension resultant (←) */}
        <line x1={baseX + stressW + 6} y1={ySteel} x2={baseX} y2={ySteel} stroke="var(--accent)" strokeWidth={1.6} />
        <polygon points={`${baseX - 6},${ySteel} ${baseX + 2},${ySteel - 3.5} ${baseX + 2},${ySteel + 3.5}`} fill="var(--accent)" />
        <SvgLabel x={baseX + stressW + 9} y={ySteel + 3} anchor="start" base="F" sub="s" tail={` = ${Fs.toFixed(0)} ${forceUnit}`} fill="var(--accent)" size={8.5} mono />

        {/* lever arm z between the two force lines of action — anchored to the
            LEFT of the dimension line: one decimal (the engine's value, 387.3
            not 387) plus its unit, and the text stays inside the viewBox. */}
        <line x1={zX} y1={yFc} x2={zX} y2={ySteel} stroke="var(--text-faint)" strokeWidth={1} />
        <polygon points={`${zX},${yFc} ${zX - 3},${yFc + 7} ${zX + 3},${yFc + 7}`} fill="var(--text-faint)" />
        <polygon points={`${zX},${ySteel} ${zX - 3},${ySteel - 7} ${zX + 3},${ySteel - 7}`} fill="var(--text-faint)" />
        <text x={zX - 5} y={(yFc + ySteel) / 2} textAnchor="end" fill="var(--text-muted)" style={{ fontSize: 8.5, fontFamily: "JetBrains Mono, monospace" }}>
          z = {z.toFixed(1)} {lengthUnit}
        </text>

        {/* code / φ badge */}
        <text x={W - 6} y={topY - 15} textAnchor="end" fill="var(--text-faint)" style={{ fontSize: 8, fontFamily: "JetBrains Mono, monospace" }}>
          {code === "BS8110" ? "BS 8110" : code === "ACI" ? "ACI 318" : "EC2"}
          {code === "ACI" && phi != null ? `  φ=${phi.toFixed(2)}` : ""}
        </text>

        {/* panel captions */}
        <text x={(secX0 + secX1) / 2} y={H - 6} textAnchor="middle" fill="var(--text-faint)" style={{ fontSize: 8.5 }}>
          section
        </text>
        <text x={baseX + 30} y={H - 6} textAnchor="middle" fill="var(--text-faint)" style={{ fontSize: 8.5 }}>
          stress block &amp; couple
        </text>
      </svg>
    </figure>
  );
}
