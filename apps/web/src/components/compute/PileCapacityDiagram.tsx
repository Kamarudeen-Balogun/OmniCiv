/**
 * PileCapacityDiagram — the single pile in elevation
 * (geotech.pile_capacity): the pile of diameter D and length L in
 * the ground, the applied load Q on top, shaft friction f_s along
 * the shaft and end-bearing pressure q_b at the base, with Q_s, Q_b,
 * Q_u and the allowable alongside. Where the cap was checked, the
 * cap block and column stub sit over the pile (one pile of the grid
 * is drawn — the others are out of the section). Widths are fixed
 * for legibility (a 0.6 m pile next to 15 m of length); only the
 * length is to scale. Drawn from the plot payload only.
 */
const MONO = "JetBrains Mono, monospace";

export function PileCapacityDiagram({
  D = 0,
  L = 0,
  soil = "",
  code = "",
  Q,
  Qs = 0,
  Qb = 0,
  Qult = 0,
  allowable,
  allowableLabel = "Q_a",
  fs = 0,
  qb = 0,
  utilisation,
  cap,
  className,
}: {
  D?: number;
  L?: number;
  soil?: string;
  code?: string;
  Q?: number | null;
  Qs?: number;
  Qb?: number;
  Qult?: number;
  allowable?: number | null;
  allowableLabel?: string;
  fs?: number;
  qb?: number;
  utilisation?: number | null;
  cap?: {
    Bm: number;
    Lm: number;
    bcM: number;
    hcM: number;
    dM: number;
    hM?: number | null;
    nPiles: number;
    spacingM: number;
    MFace: number;
    AsReq: number;
    VEd: number;
    VRd?: number | null;
    vEd: number;
    vRd: number;
    UCap: number;
  } | null;
  className?: string;
}) {
  const W = 460;
  const H = 400;
  if (!(D > 0) || !(L > 0)) {
    return <p className="text-sm text-muted">No pile in this result.</p>;
  }
  const groundY = cap ? 140 : 70;
  const pileTop = groundY;
  const pileBot = 310;
  const vs = (pileBot - pileTop) / L; // px per m of length
  const pileX0 = 200;
  const pileX1 = 246; // pile width fixed at 46 px
  const cx = (pileX0 + pileX1) / 2;
  const capH = cap ? Math.max((cap.hM ?? cap.dM) * vs, 10) : 0;
  const capW = cap ? Math.min(cap.Bm * (46 / D), 300) : 0;
  const capX0 = cx - capW / 2;
  const capX1 = cx + capW / 2;
  const colW = cap ? Math.max(cap.bcM * (46 / D), 8) : 0;
  const ariaLabel =
    `Single pile in ${soil} (${code}): diameter ${D} m, length ${L} m; shaft resistance Q_s = ${Qs} kN ` +
    `(f_s = ${fs} kPa), end bearing Q_b = ${Qb} kN (q_b = ${qb} kPa), ultimate Q_u = ${Qult} kN, ` +
    `allowable ${allowableLabel} = ${allowable} kN` +
    (Q != null ? `, applied load ${Q} kN, utilisation ${utilisation}.` : ".") +
    (cap ? ` Pile cap ${cap.Bm} × ${cap.Lm} m on ${cap.nPiles} piles, cap utilisation ${cap.UCap}.` : "");

  return (
    <figure className={className}>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={ariaLabel}>
        <text x={230} y={26} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 11, fontFamily: MONO }}>
          Single pile — shaft + base ({soil}, {code})
        </text>
        {/* ground */}
        <line x1={40} y1={groundY} x2={420} y2={groundY} stroke="var(--border-strong)" strokeWidth={2} />
        <text x={46} y={groundY - 8} fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          ground surface
        </text>
        {/* cap + column (when checked) */}
        {cap ? (
          <>
            <rect x={capX0} y={groundY - capH} width={capW} height={capH} fill="var(--accent)" fillOpacity={0.12} stroke="var(--border-strong)" strokeWidth={1.5} />
            <rect x={cx - colW / 2} y={groundY - capH - 30} width={colW} height={30} fill="var(--accent)" fillOpacity={0.12} stroke="var(--border-strong)" strokeWidth={1.5} />
          </>
        ) : null}
        {/* pile */}
        <rect x={pileX0} y={pileTop} width={pileX1 - pileX0} height={pileBot - pileTop} fill="rgb(148,163,184)" fillOpacity={0.35} stroke="var(--border-strong)" strokeWidth={1.5} />
        {/* applied load arrow */}
        {Q != null ? (
          <g>
            <line x1={cx} y1={pileTop - (cap ? capH + 30 : 0) - 34} x2={cx} y2={pileTop - (cap ? capH + 30 : 0) - 6} stroke="var(--accent)" strokeWidth={2} />
            <polygon points={`${cx},${pileTop - (cap ? capH + 30 : 0) - 6} ${cx - 5},${pileTop - (cap ? capH + 30 : 0) - 14} ${cx + 5},${pileTop - (cap ? capH + 30 : 0) - 14}`} fill="var(--accent)" />
            <text x={cx + 10} y={pileTop - (cap ? capH + 30 : 0) - 22} fill="var(--text-muted)" style={{ fontSize: 11, fontFamily: MONO }}>
              Q = {Q} kN
            </text>
          </g>
        ) : null}
        {/* shaft friction arrows */}
        {[0.25, 0.5, 0.75].map((f) => {
          const y = pileTop + f * (pileBot - pileTop);
          return (
            <g key={f}>
              <line x1={pileX0 - 26} y1={y} x2={pileX0 - 6} y2={y} stroke="var(--accent)" strokeWidth={1.5} />
              <polygon points={`${pileX0 - 6},${y - 5} ${pileX0 - 6},${y + 5} ${pileX0 + 2},${y}`} fill="var(--accent)" />
              <line x1={pileX1 + 6} y1={y} x2={pileX1 + 26} y2={y} stroke="var(--accent)" strokeWidth={1.5} />
              <polygon points={`${pileX1 + 6},${y - 5} ${pileX1 + 6},${y + 5} ${pileX1 - 2},${y}`} fill="var(--accent)" />
            </g>
          );
        })}
        <text x={pileX0 - 32} y={pileTop + (pileBot - pileTop) / 2 - 8} textAnchor="end" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          f_s = {fs} kPa
        </text>
        <text x={pileX0 - 32} y={pileTop + (pileBot - pileTop) / 2 + 8} textAnchor="end" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          Q_s = {Qs} kN
        </text>
        {/* base resistance */}
        <line x1={cx} y1={pileBot} x2={cx} y2={pileBot + 22} stroke="var(--accent)" strokeWidth={2} />
        <polygon points={`${cx},${pileBot + 22} ${cx - 5},${pileBot + 14} ${cx + 5},${pileBot + 14}`} fill="var(--accent)" />
        <text x={cx + 10} y={pileBot + 20} fill="var(--text-muted)" style={{ fontSize: 11, fontFamily: MONO }}>
          q_b = {qb} kPa · Q_b = {Qb} kN
        </text>
        {/* length + diameter dimensions */}
        <line x1={pileX1 + 34} y1={pileTop} x2={pileX1 + 34} y2={pileBot} stroke="var(--text-muted)" strokeWidth={1} />
        <text x={pileX1 + 42} y={(pileTop + pileBot) / 2} fill="var(--text-muted)" style={{ fontSize: 11, fontFamily: MONO }}>
          L = {L} m
        </text>
        <line x1={pileX0} y1={pileBot + 34} x2={pileX1} y2={pileBot + 34} stroke="var(--text-muted)" strokeWidth={1} />
        <text x={cx} y={pileBot + 50} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 11, fontFamily: MONO }}>
          D = {D} m
        </text>
        <text x={230} y={cap ? 368 : 386} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 11, fontFamily: MONO }}>
          Q_u = {Qs} + {Qb} = {Qult} kN · {allowableLabel} = {allowable} kN
          {utilisation != null ? ` · U = ${utilisation}` : ""}
        </text>
        {cap ? (
          <text x={230} y={386} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
            cap {cap.Bm} × {cap.Lm} m · {cap.nPiles} piles at {cap.spacingM} m · V_Ed {cap.VEd} kN
            {cap.VRd != null ? ` vs V_Rd ${cap.VRd} kN` : ""} · U_cap = {cap.UCap}
          </text>
        ) : null}
      </svg>
    </figure>
  );
}
