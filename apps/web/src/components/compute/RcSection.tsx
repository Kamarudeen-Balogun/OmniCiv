import { SvgLabel } from "./SvgLabel";

/**
 * RcSection — a dependency-free SVG of a singly-reinforced rectangular RC
 * section at the ultimate limit state (module struct.rc_beam_flexure). Two
 * panels sharing one depth scale:
 *
 *   • left  — the concrete section: the compression zone (depth λx) shaded, the
 *             neutral axis at depth x, and the tension steel at effective depth d;
 *   • right — the equivalent rectangular stress block (η·f_cd over depth λx) with
 *             the internal force couple F_c (concrete) and F_s (steel) and the
 *             lever arm z between their lines of action.
 *
 * Pure presentation of engine output — the neutral axis, lever arm and forces
 * are all solved in Python. Defaults render the golden example
 * (M_Rd = 247.56 kN·m; b = 300, d = 450, x = 156.65, z = 387.34 mm).
 */
export function RcSection({
  b = 300,
  d = 450,
  x = 156.65,
  lambdaX = 125.32,
  z = 387.34,
  etaFcd = 17,
  Fc = 639.13,
  Fs = 639.13,
  lengthUnit = "mm",
  stressUnit = "MPa",
  forceUnit = "kN",
  className,
}: {
  b?: number;
  d?: number;
  x?: number;
  lambdaX?: number;
  z?: number;
  etaFcd?: number;
  Fc?: number;
  Fs?: number;
  lengthUnit?: string;
  stressUnit?: string;
  forceUnit?: string;
  className?: string;
}) {
  const W = 360;
  const H = 250;
  const topY = 30;
  const botY = 206;

  // Shared vertical depth scale (depth increases downward), with headroom below
  // the steel so the bar sits inside the section.
  const depthMax = Math.max(d * 1.08, x * 1.1, 1);
  const yOf = (depth: number) => topY + (depth / depthMax) * (botY - topY);

  // Left panel — the concrete section.
  const secX0 = 58;
  const secW = 84;
  const secX1 = secX0 + secW;
  const yNA = yOf(x);
  const yBlock = yOf(lambdaX);
  const ySteel = yOf(d);

  // Right panel — stress block + force couple, on a common reference face.
  const baseX = 208;
  const stressW = Math.min(84, Math.max(24, etaFcd * 3.6)); // px ∝ η·f_cd
  const yFc = yOf(lambdaX / 2);
  const zX = baseX + stressW + 34;

  const steelXs = [secX0 + secW * 0.24, secX0 + secW * 0.5, secX0 + secW * 0.76];

  return (
    <figure className={className}>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-auto w-full"
        role="img"
        aria-label={`Reinforced-concrete section: neutral axis x = ${x.toFixed(1)} mm, lever arm z = ${z.toFixed(1)} mm`}
      >
        {/* ── Left: concrete section ──────────────────────────────────────── */}
        {/* compression zone (rectangular stress block depth λx) */}
        <rect x={secX0} y={topY} width={secW} height={yBlock - topY} fill="var(--primary)" fillOpacity={0.16} />
        {/* section outline */}
        <rect
          x={secX0}
          y={topY}
          width={secW}
          height={botY - topY}
          fill="none"
          stroke="var(--border-strong)"
          strokeWidth={1.5}
        />
        {/* neutral axis */}
        <line x1={secX0 - 8} y1={yNA} x2={secX1 + 8} y2={yNA} stroke="var(--primary)" strokeWidth={1.5} strokeDasharray="5 3" />
        <text x={secX1 + 10} y={yNA + 3} fill="var(--primary)" style={{ fontSize: 8.5, fontFamily: "JetBrains Mono, monospace" }}>
          N.A.
        </text>
        {/* tension steel bars */}
        {steelXs.map((sx, i) => (
          <circle key={i} cx={sx} cy={ySteel} r={4} fill="var(--accent)" stroke="var(--surface)" strokeWidth={1.5} />
        ))}

        {/* b dimension (top) */}
        <line x1={secX0} y1={topY - 12} x2={secX1} y2={topY - 12} stroke="var(--text-faint)" strokeWidth={1} />
        <text x={(secX0 + secX1) / 2} y={topY - 15} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 8.5, fontFamily: "JetBrains Mono, monospace" }}>
          b = {b} {lengthUnit}
        </text>
        {/* d dimension (left, to steel) */}
        <line x1={secX0 - 20} y1={topY} x2={secX0 - 20} y2={ySteel} stroke="var(--text-faint)" strokeWidth={1} />
        <line x1={secX0 - 23} y1={topY} x2={secX0 - 17} y2={topY} stroke="var(--text-faint)" strokeWidth={1} />
        <line x1={secX0 - 23} y1={ySteel} x2={secX0 - 17} y2={ySteel} stroke="var(--text-faint)" strokeWidth={1} />
        <text x={secX0 - 24} y={(topY + ySteel) / 2} textAnchor="middle" fill="var(--text-muted)" transform={`rotate(-90 ${secX0 - 24} ${(topY + ySteel) / 2})`} style={{ fontSize: 8.5, fontFamily: "JetBrains Mono, monospace" }}>
          d = {d}
        </text>

        {/* ── Right: stress block + internal force couple ─────────────────── */}
        {/* reference (compression) face */}
        <line x1={baseX} y1={topY} x2={baseX} y2={botY} stroke="var(--border)" strokeWidth={1} />
        {/* rectangular stress block η·f_cd over depth λx */}
        <rect x={baseX} y={topY} width={stressW} height={yBlock - topY} fill="var(--primary)" fillOpacity={0.16} stroke="var(--primary)" strokeWidth={1.2} />
        <SvgLabel x={baseX + stressW / 2} y={topY - 4} base="η·f" sub="cd" tail={` = ${etaFcd} ${stressUnit}`} fill="var(--primary)" size={8} mono />

        {/* F_c — compression resultant at the block centroid (→) */}
        <line x1={baseX} y1={yFc} x2={baseX + stressW + 6} y2={yFc} stroke="var(--text)" strokeWidth={1.6} />
        <polygon points={`${baseX + stressW + 12},${yFc} ${baseX + stressW + 4},${yFc - 3.5} ${baseX + stressW + 4},${yFc + 3.5}`} fill="var(--text)" />
        <SvgLabel x={baseX + stressW + 15} y={yFc - 4} anchor="start" base="F" sub="c" tail={` = ${Fc.toFixed(0)} ${forceUnit}`} fill="var(--text-muted)" size={8.5} mono />

        {/* F_s — steel tension resultant (←) */}
        <line x1={baseX + stressW + 6} y1={ySteel} x2={baseX} y2={ySteel} stroke="var(--accent)" strokeWidth={1.6} />
        <polygon points={`${baseX - 6},${ySteel} ${baseX + 2},${ySteel - 3.5} ${baseX + 2},${ySteel + 3.5}`} fill="var(--accent)" />
        <SvgLabel x={baseX + stressW + 9} y={ySteel + 3} anchor="start" base="F" sub="s" tail={` = ${Fs.toFixed(0)} ${forceUnit}`} fill="var(--accent)" size={8.5} mono />

        {/* lever arm z between the two force lines of action */}
        <line x1={zX} y1={yFc} x2={zX} y2={ySteel} stroke="var(--text-faint)" strokeWidth={1} />
        <polygon points={`${zX},${yFc} ${zX - 3},${yFc + 7} ${zX + 3},${yFc + 7}`} fill="var(--text-faint)" />
        <polygon points={`${zX},${ySteel} ${zX - 3},${ySteel - 7} ${zX + 3},${ySteel - 7}`} fill="var(--text-faint)" />
        <text x={zX + 5} y={(yFc + ySteel) / 2} fill="var(--text-muted)" style={{ fontSize: 8.5, fontFamily: "JetBrains Mono, monospace" }}>
          z = {z.toFixed(0)}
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
