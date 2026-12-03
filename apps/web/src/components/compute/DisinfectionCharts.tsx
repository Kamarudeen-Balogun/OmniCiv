/**
 * DisinfectionCharts — the disinfection CT check (env.water_disinfection),
 * 2D-only: an accumulation line and a dose stack, neither of which has 3D
 * geometry. Two figures: the CT(t) line against the required CT, and the
 * dose stack (demand plus residual). Drawn from the plot payload only.
 */
import { niceAxis, fmtTick } from "./plot-utils";

const MONO = "JetBrains Mono, monospace";

export function DisinfectionCtChart({
  dose = 1.5,
  demand = 1,
  residual = 0.5,
  contactTimeMin = 30,
  ct = 45,
  ctRequired = 45,
  ctMargin = 0,
  utilisation = 1,
  dailyKg = 15,
  flowM3Day = 10000,
  tRequiredMin = 30,
  curve = [],
  className,
}: {
  dose?: number;
  demand?: number;
  residual?: number;
  contactTimeMin?: number;
  ct?: number;
  ctRequired?: number;
  ctMargin?: number;
  utilisation?: number;
  dailyKg?: number;
  flowM3Day?: number;
  tRequiredMin?: number | null;
  curve?: { tMin: number; ct: number }[];
  className?: string;
}) {
  const W = 460;
  const H = 320;
  const x0 = 64;
  const x1 = 440;
  const y0 = 44;
  const y1 = 246;
  const xOf = (t: number) => x0 + (t / Math.max(contactTimeMin, 0.01)) * (x1 - x0);
  const maxCt = Math.max(ct, ctRequired, 1);
  const axis = niceAxis(maxCt, 4);
  const yOf = (c: number) => y1 - (c / axis.max) * (y1 - y0);
  const xTicks = [0, 0.25, 0.5, 0.75, 1].map((f) => f * contactTimeMin);
  const line = curve.map((p) => `${xOf(p.tMin).toFixed(1)},${yOf(p.ct).toFixed(1)}`).join(" ");

  const ariaLabel =
    `Disinfection CT: dose ${dose} mg/L over ${contactTimeMin} minutes accumulates CT = ${ct} mg·min/L ` +
    `against a required ${ctRequired} mg·min/L (margin ${ctMargin}, utilisation ${utilisation})` +
    (tRequiredMin != null ? `; the required CT is reached at ${tRequiredMin} minutes.` : "; the dose is zero, so the required CT is never reached.");

  return (
    <figure className={className}>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={ariaLabel}>
        <text x={230} y={22} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 11, fontFamily: MONO }}>
          CT accumulation — dose × contact time
        </text>
        {axis.ticks.map((t) => (
          <g key={t}>
            <line x1={x0} y1={yOf(t)} x2={x1} y2={yOf(t)} stroke="var(--border)" strokeWidth={1} />
            <text x={x0 - 6} y={yOf(t) + 3} textAnchor="end" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
              {fmtTick(t)}
            </text>
          </g>
        ))}
        <text x={18} y={(y0 + y1) / 2} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }} transform={`rotate(-90 18 ${(y0 + y1) / 2})`}>
          CT (mg·min/L)
        </text>
        {xTicks.map((t) => (
          <text key={t} x={xOf(t)} y={y1 + 16} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
            {t}
          </text>
        ))}
        <text x={(x0 + x1) / 2} y={y1 + 32} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          contact time (min)
        </text>
        {/* required-CT line */}
        <line x1={x0} y1={yOf(ctRequired)} x2={x1} y2={yOf(ctRequired)} stroke="var(--text-muted)" strokeWidth={1.5} strokeDasharray="6 4" />
        <text x={x1 - 4} y={yOf(ctRequired) - 6} textAnchor="end" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          CT required = {ctRequired} mg·min/L
        </text>
        {/* t_required marker (absent when the dose is zero) */}
        {tRequiredMin != null && (
          <>
            <line x1={xOf(tRequiredMin)} y1={yOf(0)} x2={xOf(tRequiredMin)} y2={yOf(ctRequired)} stroke="var(--text-muted)" strokeWidth={1} strokeDasharray="3 3" />
            <text x={xOf(tRequiredMin)} y={yOf(0) - 8} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
              t_required = {tRequiredMin} min
            </text>
          </>
        )}
        {/* accumulation line */}
        {curve.length > 0 && <polyline points={line} fill="none" stroke="var(--accent)" strokeWidth={2} />}
        {curve.map((p) => (
          <circle key={p.tMin} cx={xOf(p.tMin)} cy={yOf(p.ct)} r={3} fill="var(--accent)" />
        ))}
        <circle cx={xOf(contactTimeMin)} cy={yOf(ct)} r={5} fill="var(--accent)" stroke="var(--surface)" strokeWidth={1.5} />
        <text x={Math.min(xOf(contactTimeMin) - 8, x1 - 150)} y={yOf(ct) - 10} textAnchor="end" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          CT = {ct} at t = {contactTimeMin} min
        </text>
        <text x={x0} y={y1 + 48} fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          CT = dose × time = {dose} × {contactTimeMin} = {ct} mg·min/L — margin {ctMargin}, utilisation {utilisation}
        </text>
        <text x={x0} y={y1 + 64} fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          {ctMargin === 0
            ? "Exactly met — there is no spare CT in this duty"
            : ctMargin > 0
              ? "Met with spare CT in hand"
              : "Below the requirement — this duty does not pass"}
        </text>
      </svg>
    </figure>
  );
}

export function DisinfectionDoseBars({
  dose = 1.5,
  demand = 1,
  residual = 0.5,
  contactTimeMin = 30,
  ct = 45,
  ctRequired = 45,
  ctMargin = 0,
  utilisation = 1,
  dailyKg = 15,
  flowM3Day = 10000,
  tRequiredMin = 30,
  className,
}: {
  dose?: number;
  demand?: number;
  residual?: number;
  contactTimeMin?: number;
  ct?: number;
  ctRequired?: number;
  ctMargin?: number;
  utilisation?: number;
  dailyKg?: number;
  flowM3Day?: number;
  tRequiredMin?: number;
  curve?: { tMin: number; ct: number }[];
  className?: string;
}) {
  const W = 460;
  const H = 260;
  const barX = 90;
  const barY = 80;
  const barH = 44;
  const availW = 300;
  const scale = availW / Math.max(dose, 0.01);
  const demandW = demand * scale;
  const residualW = residual * scale;

  const ariaLabel =
    `Dose stack: chlorine demand ${demand} mg/L plus residual ${residual} mg/L makes the dose ${dose} mg/L; ` +
    `at ${flowM3Day} m³/day that is ${dailyKg} kg of chlorine a day.`;

  return (
    <figure className={className}>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={ariaLabel}>
        <text x={230} y={22} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 11, fontFamily: MONO }}>
          Dose stack — demand plus residual
        </text>
        <rect x={barX} y={barY} width={Math.max(demandW, 1)} height={barH} fill="var(--primary)" fillOpacity={0.45} stroke="var(--primary)" strokeWidth={1} />
        <rect x={barX + demandW} y={barY} width={Math.max(residualW, 1)} height={barH} fill="var(--accent)" fillOpacity={0.55} stroke="var(--accent)" strokeWidth={1} />
        <text x={barX + demandW / 2} y={barY + barH / 2 + 4} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          demand {demand}
        </text>
        <text x={barX + demandW + residualW / 2} y={barY + barH / 2 + 4} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          residual {residual}
        </text>
        <text x={barX} y={barY - 10} fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          dose = demand + residual = {demand} + {residual} = {dose} mg/L
        </text>
        <text x={barX} y={barY + barH + 24} fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          Daily use: {dailyKg} kg/day at {flowM3Day} m³/day — the plant buys chlorine by this number
        </text>
        <text x={barX} y={barY + barH + 40} fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          The demand is consumed by the water; only the residual does the disinfecting
        </text>
      </svg>
    </figure>
  );
}
