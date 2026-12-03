/**
 * InfiltrationBalance — the storm water balance (hyd.infiltration),
 * 2D-only by design: a balance bar has no 3D geometry. The storm total P
 * splits into the measured runoff R and the losses L the catchment kept;
 * the Φ-index is the steady loss rate those losses accumulate at
 * (Φ = L/t). Drawn from the plot payload only.
 */
const MONO = "JetBrains Mono, monospace";

export function InfiltrationBalance({
  rainfallMm = 60,
  runoffMm = 24,
  lossesMm = 36,
  phiMmHr = 12,
  durationHr = 3,
  className,
}: {
  rainfallMm?: number;
  runoffMm?: number;
  lossesMm?: number;
  phiMmHr?: number;
  durationHr?: number;
  className?: string;
}) {
  const W = 460;
  const H = 300;
  const barX = 150;
  const barW = 90;
  const barTop = 44;
  const barBot = 220;
  const totalH = barBot - barTop;
  const scale = totalH / Math.max(rainfallMm, 0.01);
  const lossesH = lossesMm * scale;
  const runoffH = runoffMm * scale;
  const splitY = barTop + lossesH; // losses on top, runoff below

  const ariaLabel =
    `Storm water balance over ${durationHr} hours: ${rainfallMm} mm of rain splits into ${runoffMm} mm of runoff ` +
    `and ${lossesMm} mm of losses; the Φ-index is ${phiMmHr} mm/hr.`;

  return (
    <figure className={className}>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={ariaLabel}>
        <text x={230} y={22} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 11, fontFamily: MONO }}>
          Storm water balance — where the rain went
        </text>
        {/* stacked bar: losses on top, runoff below */}
        <rect x={barX} y={barTop} width={barW} height={Math.max(lossesH, 1)} fill="var(--primary)" fillOpacity={0.35} stroke="var(--primary)" strokeWidth={1} />
        <rect x={barX} y={splitY} width={barW} height={Math.max(runoffH, 1)} fill="var(--accent)" fillOpacity={0.55} stroke="var(--accent)" strokeWidth={1} />
        <text x={barX + barW / 2} y={barTop + lossesH / 2 + 4} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          L = {lossesMm} mm
        </text>
        <text x={barX + barW / 2} y={splitY + runoffH / 2 + 4} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          R = {runoffMm} mm
        </text>
        <text x={barX + barW / 2} y={barTop - 8} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          P = {rainfallMm} mm
        </text>
        {/* Φ callout */}
        <text x={barX + barW + 16} y={barTop + 20} fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          Φ = L ÷ t
        </text>
        <text x={barX + barW + 16} y={barTop + 36} fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          = {lossesMm} ÷ {durationHr}
        </text>
        <text x={barX + barW + 16} y={barTop + 52} fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          = {phiMmHr} mm/hr
        </text>
        <text x={barX + barW + 16} y={barTop + 76} fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          Any hour raining harder
        </text>
        <text x={barX + barW + 16} y={barTop + 92} fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          than Φ contributes runoff;
        </text>
        <text x={barX + barW + 16} y={barTop + 108} fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          any hour at or below it
        </text>
        <text x={barX + barW + 16} y={barTop + 124} fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          contributes none.
        </text>
        <text x={barX} y={barBot + 24} fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          P = R + L: {rainfallMm} = {runoffMm} + {lossesMm} mm — the water balance closes
        </text>
        <text x={barX} y={barBot + 40} fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          Losses lump infiltration, interception and storage; Φ spreads them evenly over the storm
        </text>
      </svg>
    </figure>
  );
}
