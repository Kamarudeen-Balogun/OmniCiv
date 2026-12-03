import { niceStep, niceAxis, fmtTick } from "./plot-utils";

/**
 * HydraulicJumpPlot — a dependency-free specific-energy diagram (module
 * hyd.hydraulic_jump). It draws, straight from the deterministic engine output
 * (nothing derived in the UI):
 *
 *   • the classic C-shaped specific-energy curve E(y) = y + q²/(2g·y²) — for a
 *     given energy above the minimum there are two possible depths, one
 *     supercritical (lower limb) and one subcritical (upper limb);
 *   • the critical nose (E_min, y_c) where the two limbs meet — the least energy
 *     the discharge can pass at;
 *   • the E = y asymptote the upper limb approaches (velocity head → 0 as y grows);
 *   • the approach state y₁ on the supercritical limb and the sequent depth y₂ on
 *     the subcritical limb — the jump carries the flow from one to the other; and
 *   • the energy loss ΔE = E₁ − E₂ as the horizontal gap between the two states,
 *     the head the jump destroys.
 *
 * Both axes are linear from 0 with round "nice" ticks, so the depth of the sag
 * toward the critical nose and the size of ΔE are honestly to scale.
 *
 * Defaults render the golden example (y₁=0.5 m, q=3 m²/s, g=9.81 → y₂=1.682 m,
 * ΔE=0.491 m, y_c=0.972 m, oscillating jump).
 */
type Pt = { depth: number; energy: number };
type Side = { depth: number; energy: number; froude: number; label: string };

const MONO = "JetBrains Mono, monospace";

export function HydraulicJumpPlot({
  depthUnit = "m",
  energyUnit = "m",
  critical = { depth: 0.9717, energy: 1.4575 },
  upstream = { depth: 0.5, energy: 2.3349, froude: 2.7091, label: "supercritical" },
  downstream = { depth: 1.6819, energy: 1.8441, froude: 0.4391, label: "subcritical" },
  energyLoss = 0.4908,
  jumpType = "oscillating jump",
  curve = [
    { depth: 0.45, energy: 2.7153 },
    { depth: 0.5442, energy: 2.093 },
    { depth: 0.6384, energy: 1.7638 },
    { depth: 0.7327, energy: 1.5872 },
    { depth: 0.8269, energy: 1.4978 },
    { depth: 0.9211, energy: 1.4618 },
    { depth: 0.9682, energy: 1.4575 },
    { depth: 1.0624, energy: 1.4688 },
    { depth: 1.2038, energy: 1.5203 },
    { depth: 1.3922, energy: 1.6289 },
    { depth: 1.6278, energy: 1.8009 },
    { depth: 1.9104, energy: 2.0361 },
    { depth: 2.2402, energy: 2.3316 },
    { depth: 2.5228, energy: 2.5949 },
  ],
  className,
}: {
  depthUnit?: string;
  energyUnit?: string;
  critical?: { depth: number; energy: number };
  upstream?: Side;
  downstream?: Side;
  energyLoss?: number;
  jumpType?: string;
  curve?: Pt[];
  className?: string;
}) {
  const W = 380;
  const H = 320;
  const padL = 46;
  const padR = 16;
  const padT = 26; // legend
  const padB = 44; // x ticks + axis title
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  // Energy (x) and depth (y) both start at 0 so the nose position and ΔE are to
  // scale, and the E = y asymptote reads as a true 45° line at equal scales.
  const eData = Math.max(...curve.map((p) => p.energy), upstream.energy, 1e-6);
  const yData = Math.max(...curve.map((p) => p.depth), downstream.depth, 1e-6);
  const xAxis = niceAxis(eData * 1.04);
  const yAxis = niceAxis(yData * 1.06);
  const maxX = xAxis.max;
  const maxY = yAxis.max;

  const px = (e: number) => padL + (e / maxX) * plotW;
  const py = (d: number) => padT + plotH - (d / maxY) * plotH;

  const xTicks = xAxis.ticks;
  const yTicks = yAxis.ticks;
  const bottomY = padT + plotH;

  const path = curve.map((p, i) => `${i === 0 ? "M" : "L"}${px(p.energy)},${py(p.depth)}`).join(" ");

  // The E = y line (upper-limb asymptote): from the origin to the largest depth
  // that still fits both axes.
  const diagMax = Math.min(maxX, maxY);

  // ΔE bracket sits low on the depth axis, spanning E₂ → E₁ just above the frame
  // base so it doesn't collide with the nose or the marked states.
  const dEy = py(maxY * 0.08);

  // State labels sit right of their point — unless the point is near the
  // right edge, in which case the label flips to the left of it so the
  // text never runs past the viewBox (the upstream label did: its point
  // sits at ~77% of the width and the label ran 10px over the edge).
  const stateLabel = (depth: number, froude: number, sub: string) =>
    `${sub} ${fmtTick(depth)} · Fr ${fmtTick(froude)}`;
  const labelW = (s: string) => s.length * 0.6 * 8.5;
  const upLabel = stateLabel(upstream.depth, upstream.froude, "y₁");
  const downLabel = stateLabel(downstream.depth, downstream.froude, "y₂");
  const upFlip = px(upstream.energy) + 7 + labelW(upLabel) > padL + plotW;
  const downFlip = px(downstream.energy) + 7 + labelW(downLabel) > padL + plotW;

  return (
    <figure className={className}>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-auto w-full"
        role="img"
        aria-label={`Specific-energy diagram: critical depth ${fmtTick(critical.depth)} ${depthUnit} at minimum energy ${fmtTick(
          critical.energy,
        )} ${energyUnit}; jump from y₁ ${fmtTick(upstream.depth)} ${depthUnit} (Fr ${fmtTick(
          upstream.froude,
        )}) to y₂ ${fmtTick(downstream.depth)} ${depthUnit} (Fr ${fmtTick(
          downstream.froude,
        )}); energy loss ${fmtTick(energyLoss)} ${energyUnit}; ${jumpType}`}
      >
        {/* legend */}
        <g>
          <line x1={padL} x2={padL + 18} y1={12} y2={12} stroke="var(--primary)" strokeWidth={2} strokeLinecap="round" />
          <text x={padL + 22} y={15} fill="var(--text-muted)" style={{ fontSize: 8.5, fontFamily: MONO }}>
            E(y)
          </text>
          <circle cx={padL + 66} cy={12} r={3} fill="var(--warning)" stroke="var(--surface)" strokeWidth={1.5} />
          <text x={padL + 74} y={15} fill="var(--text-muted)" style={{ fontSize: 8.5, fontFamily: MONO }}>
            y₁ super
          </text>
          <circle cx={padL + 138} cy={12} r={3} fill="var(--primary)" stroke="var(--surface)" strokeWidth={1.5} />
          <text x={padL + 146} y={15} fill="var(--text-muted)" style={{ fontSize: 8.5, fontFamily: MONO }}>
            y₂ sub
          </text>
          <circle cx={padL + 198} cy={12} r={3} fill="var(--text-muted)" stroke="var(--surface)" strokeWidth={1.5} />
          <text x={padL + 206} y={15} fill="var(--text-muted)" style={{ fontSize: 8.5, fontFamily: MONO }}>
            critical
          </text>
        </g>

        {/* grid */}
        {xTicks.map((t) => (
          <line key={`gx${t}`} x1={px(t)} x2={px(t)} y1={padT} y2={bottomY} stroke="var(--grid-line)" strokeWidth={1} />
        ))}
        {yTicks.map((t) => (
          <line key={`gy${t}`} x1={padL} x2={padL + plotW} y1={py(t)} y2={py(t)} stroke="var(--grid-line)" strokeWidth={1} />
        ))}

        {/* frame */}
        <rect x={padL} y={padT} width={plotW} height={plotH} fill="none" stroke="var(--border-strong)" strokeWidth={1} />

        {/* E = y asymptote */}
        <line
          x1={px(0)}
          y1={py(0)}
          x2={px(diagMax)}
          y2={py(diagMax)}
          stroke="var(--text-faint)"
          strokeWidth={1.25}
          strokeDasharray="4 3"
        />
        <text
          x={px(diagMax) - 2}
          y={py(diagMax) - 4}
          textAnchor="end"
          fill="var(--text-muted)"
          style={{ fontSize: 8, fontFamily: MONO }}
        >
          E = y
        </text>

        {/* x tick values (energy) */}
        {xTicks.map((t) => (
          <text
            key={`tx${t}`}
            x={px(t)}
            y={bottomY + 13}
            textAnchor="middle"
            fill="var(--text-faint)"
            style={{ fontSize: 8, fontFamily: MONO }}
          >
            {fmtTick(t)}
          </text>
        ))}
        {/* y tick values (depth) */}
        {yTicks.map((t) => (
          <text
            key={`ty${t}`}
            x={padL - 5}
            y={py(t) + 3}
            textAnchor="end"
            fill="var(--text-faint)"
            style={{ fontSize: 8, fontFamily: MONO }}
          >
            {fmtTick(t)}
          </text>
        ))}

        {/* the specific-energy C-curve */}
        <path d={path} fill="none" stroke="var(--primary)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />

        {/* critical nose: E_min vertical guide + marked point */}
        <line
          x1={px(critical.energy)}
          y1={padT}
          x2={px(critical.energy)}
          y2={bottomY}
          stroke="var(--text-faint)"
          strokeWidth={1}
          strokeDasharray="3 3"
        />
        <text
          x={px(critical.energy) + 3}
          y={padT + 9}
          fill="var(--text-muted)"
          style={{ fontSize: 7.5, fontFamily: MONO }}
        >
          E_min {fmtTick(critical.energy)}
        </text>
        <circle cx={px(critical.energy)} cy={py(critical.depth)} r={3.4} fill="var(--text-muted)" stroke="var(--surface)" strokeWidth={1.3} />
        <text x={px(critical.energy) - 6} y={py(critical.depth) + 3} textAnchor="end" fill="var(--text-muted)" style={{ fontSize: 8, fontFamily: MONO }}>
          y_c {fmtTick(critical.depth)}
        </text>

        {/* upstream (supercritical) state y₁ on the lower limb */}
        <g>
          <line x1={padL} y1={py(upstream.depth)} x2={px(upstream.energy)} y2={py(upstream.depth)} stroke="var(--warning)" strokeWidth={1} strokeDasharray="3 3" />
          <line x1={px(upstream.energy)} y1={py(upstream.depth)} x2={px(upstream.energy)} y2={bottomY} stroke="var(--warning)" strokeWidth={1} strokeDasharray="3 3" />
          <circle cx={px(upstream.energy)} cy={py(upstream.depth)} r={4} fill="var(--warning)" stroke="var(--surface)" strokeWidth={1.5} />
          <text
            x={upFlip ? px(upstream.energy) - 7 : px(upstream.energy) + 7}
            y={py(upstream.depth) + 3}
            textAnchor={upFlip ? "end" : "start"}
            fill="var(--warning)"
            style={{ fontSize: 8.5, fontFamily: MONO }}
          >
            {upLabel}
          </text>
        </g>

        {/* downstream (subcritical) state y₂ on the upper limb */}
        <g>
          <line x1={padL} y1={py(downstream.depth)} x2={px(downstream.energy)} y2={py(downstream.depth)} stroke="var(--primary)" strokeWidth={1} strokeDasharray="3 3" />
          <line x1={px(downstream.energy)} y1={py(downstream.depth)} x2={px(downstream.energy)} y2={bottomY} stroke="var(--primary)" strokeWidth={1} strokeDasharray="3 3" />
          <circle cx={px(downstream.energy)} cy={py(downstream.depth)} r={4} fill="var(--primary)" stroke="var(--surface)" strokeWidth={1.5} />
          <text
            x={downFlip ? px(downstream.energy) - 7 : px(downstream.energy) + 7}
            y={py(downstream.depth) + 3}
            textAnchor={downFlip ? "end" : "start"}
            fill="var(--primary)"
            style={{ fontSize: 8.5, fontFamily: MONO }}
          >
            {downLabel}
          </text>
        </g>

        {/* ΔE = E₁ − E₂ : horizontal gap between the two states, low on the frame */}
        <g>
          <line x1={px(downstream.energy)} y1={dEy} x2={px(upstream.energy)} y2={dEy} stroke="var(--accent, var(--primary))" strokeWidth={1.5} />
          <line x1={px(downstream.energy)} y1={dEy - 3} x2={px(downstream.energy)} y2={dEy + 3} stroke="var(--accent, var(--primary))" strokeWidth={1.5} />
          <line x1={px(upstream.energy)} y1={dEy - 3} x2={px(upstream.energy)} y2={dEy + 3} stroke="var(--accent, var(--primary))" strokeWidth={1.5} />
          <text
            x={(px(downstream.energy) + px(upstream.energy)) / 2}
            y={dEy - 5}
            textAnchor="middle"
            fill="var(--accent, var(--primary))"
            style={{ fontSize: 8.5, fontFamily: MONO }}
          >
            ΔE {fmtTick(energyLoss)}
          </text>
        </g>

        {/* jump classification tag */}
        <text x={padL + plotW - 3} y={bottomY - 6} textAnchor="end" fill="var(--text-faint)" style={{ fontSize: 8, fontFamily: MONO }}>
          {jumpType}
        </text>

        {/* axis titles */}
        <text
          x={padL + plotW / 2}
          y={H - 6}
          textAnchor="middle"
          fill="var(--text-muted)"
          style={{ fontSize: 9.5, fontFamily: MONO }}
        >
          Specific energy E ({energyUnit})
        </text>
        <text
          x={13}
          y={padT + plotH / 2}
          textAnchor="middle"
          transform={`rotate(-90 13 ${padT + plotH / 2})`}
          fill="var(--text-muted)"
          style={{ fontSize: 9.5, fontFamily: MONO }}
        >
          Depth y ({depthUnit})
        </text>
      </svg>
    </figure>
  );
}
