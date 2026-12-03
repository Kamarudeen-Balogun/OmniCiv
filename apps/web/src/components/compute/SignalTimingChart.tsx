/**
 * SignalTimingChart — the signal timing diagrams (trn.signal_timing),
 * 2D only: the cycle timeline (greens in phase order, lost time, the
 * optimum-cycle mark and the pedestrian minimum) and the Webster delay
 * bars. Drawn from the plot payload only. No 3D: a timing diagram has
 * no geometry.
 */
import { niceAxis, fmtTick } from "./plot-utils";

const MONO = "JetBrains Mono, monospace";

export function SignalCycleChart({
  cycle = 0,
  optimumCycle = 0,
  lostTime = 0,
  phases = [],
  ped = null,
  className,
}: {
  cycle?: number;
  optimumCycle?: number;
  lostTime?: number;
  phases?: { name: string; y: number; green: number; delay: number | null }[];
  ped?: { phase: string; minGreen: number } | null;
  className?: string;
}) {
  const W = 460;
  const H = 320;
  const x0 = 60;
  const x1 = 440;
  const barY = 84;
  const barH = 44;
  const xOf = (s: number) => x0 + (s / Math.max(cycle, 1)) * (x1 - x0);
  let t = 0;
  const ariaLabel =
    `Signal cycle ${cycle} s (Webster optimum ${optimumCycle} s, lost time ${lostTime} s): ` +
    phases.map((p) => `${p.name} green ${p.green} s`).join(", ") +
    (ped ? `; pedestrian minimum ${ped.minGreen} s on ${ped.phase}.` : ".");

  return (
    <figure className={className}>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={ariaLabel}>
        <text x={230} y={20} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 11, fontFamily: MONO }}>
          One cycle — C = {cycle} s (optimum {optimumCycle} s)
        </text>
        {phases.map((p, i) => {
          const x = xOf(t);
          const w = Math.max(2, xOf(t + p.green) - x);
          const el = (
            <g key={p.name}>
              <rect x={x} y={barY} width={w} height={barH} fill="var(--accent)" opacity={0.9 - i * 0.25} />
              <text x={x + w / 2} y={barY + 18} textAnchor="middle" fill="var(--surface)" style={{ fontSize: 10, fontFamily: MONO }}>
                {p.name}
              </text>
              <text x={x + w / 2} y={barY + 34} textAnchor="middle" fill="var(--surface)" style={{ fontSize: 10, fontFamily: MONO }}>
                g {p.green} s
              </text>
              <text x={x + w / 2} y={barY + barH + 16} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
                y {p.y}
              </text>
            </g>
          );
          t += p.green;
          return el;
        })}
        {/* lost time, hatched */}
        <defs>
          <pattern id="sig-lost" width="8" height="8" patternTransform="rotate(45)" patternUnits="userSpaceOnUse">
            <rect width="8" height="8" fill="var(--surface)" />
            <line x1="0" y1="0" x2="0" y2="8" stroke="var(--text-muted)" strokeWidth="2" />
          </pattern>
        </defs>
        <rect x={xOf(t)} y={barY} width={Math.max(2, xOf(cycle) - xOf(t))} height={barH} fill="url(#sig-lost)" stroke="var(--text-muted)" />
        <text x={(xOf(t) + xOf(cycle)) / 2} y={barY + barH + 16} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          lost {lostTime} s
        </text>
        <line x1={xOf(optimumCycle)} y1={barY - 10} x2={xOf(optimumCycle)} y2={barY + barH + 6} stroke="var(--text-muted)" strokeWidth={1.5} strokeDasharray="6 3" />
        <text x={Math.min(xOf(optimumCycle) + 4, x1 - 90)} y={barY - 14} fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          C_o {optimumCycle} s
        </text>
        {ped && (
          <g>
            <text x={x0} y={barY + barH + 44} fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
              Pedestrian minimum on {ped.phase}: {ped.minGreen} s — green there is{" "}
              {phases.find((p) => p.name === ped.phase)?.green ?? "—"} s,{" "}
              {(phases.find((p) => p.name === ped.phase)?.green ?? 0) >= ped.minGreen ? "adequate." : "INADEQUATE."}
            </text>
          </g>
        )}
        <text x={x0} y={barY + barH + 64} fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          Greens split the practical cycle in proportion to the flow ratios; Σg = C − L ={" "}
          {fmtTick(cycle - lostTime)} s.
        </text>
        <text x={x0} y={barY + barH + 80} fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          Practical cycle is the optimum rounded up to the next 5 s.
        </text>
        {[0, 0.25, 0.5, 0.75, 1].map((f) => (
          <text key={f} x={xOf(f * cycle)} y={barY + barH + 100} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
            {fmtTick(f * cycle)} s
          </text>
        ))}
      </svg>
    </figure>
  );
}

export function SignalDelayBars({
  phases = [],
  className,
}: {
  phases?: { name: string; y: number; green: number; delay: number | null }[];
  className?: string;
}) {
  const W = 460;
  const H = 240;
  const x0 = 110;
  const x1 = 400;
  const maxD = Math.max(...phases.map((p) => p.delay ?? 0), 1);
  const axis = niceAxis(maxD, 4);
  const xOf = (d: number) => x0 + (d / axis.max) * (x1 - x0);
  const ariaLabel =
    `Webster average delay per vehicle: ` +
    phases.map((p) => `${p.name} ${p.delay != null ? `${p.delay} s/veh` : "undefined (saturated)"}`).join(", ") +
    `.`;
  return (
    <figure className={className}>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={ariaLabel}>
        <text x={230} y={20} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 11, fontFamily: MONO }}>
          Webster average delay per approach
        </text>
        {axis.ticks.map((t) => (
          <g key={t}>
            <line x1={xOf(t)} y1={44} x2={xOf(t)} y2={44 + phases.length * 40} stroke="var(--border)" strokeWidth={1} />
            <text x={xOf(t)} y={44 + phases.length * 40 + 16} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
              {fmtTick(t)}
            </text>
          </g>
        ))}
        {phases.map((p, i) => {
          const y = 56 + i * 40;
          return (
            <g key={p.name}>
              <text x={x0 - 8} y={y + 14} textAnchor="end" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
                {p.name}
              </text>
              {p.delay != null ? (
                <>
                  <rect x={x0} y={y} width={Math.max(2, xOf(p.delay) - x0)} height={22} fill="var(--accent)" opacity={0.85} />
                  <text x={xOf(p.delay) + 6} y={y + 14} fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
                    {p.delay} s/veh
                  </text>
                </>
              ) : (
                <text x={x0} y={y + 14} fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
                  delay undefined — degree of saturation ≥ 1 on this cycle
                </text>
              )}
            </g>
          );
        })}
        <text x={x0} y={44 + phases.length * 40 + 34} fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          Delay is defined only while a phase&apos;s degree of saturation stays below 1.
        </text>
      </svg>
    </figure>
  );
}
