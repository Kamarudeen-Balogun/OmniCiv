/**
 * PhaseDiagram — the classic three-phase soil diagram
 * (geotech.phase_relationships): volumes per unit volume of solids
 * on the left (solids, water, air stacked), masses per unit mass of
 * solids on the right (solids, water). Block heights are relative
 * within each column (V_s = 1, M_s = 1) — volumes and masses are
 * different quantities, so the two columns share a scale only by
 * that normalisation, stated in the caption. When the inputs are
 * inconsistent (S_r > 100%) the air volume goes negative: no air
 * block is drawn and the figure says so. Drawn from the plot
 * payload only.
 */
const MONO = "JetBrains Mono, monospace";

export function PhaseDiagram({
  e = 0,
  wPct = 0,
  Gs = 0,
  nPct = 0,
  srPct = 0,
  gammaD = 0,
  gamma = 0,
  Vs = 1,
  Vw = 0,
  Va = 0,
  Vv = 0,
  Vt = 0,
  Ms = 1,
  Mw = 0,
  className,
}: {
  e?: number;
  wPct?: number;
  Gs?: number;
  nPct?: number;
  srPct?: number;
  gammaD?: number;
  gamma?: number;
  Vs?: number;
  Vw?: number;
  Va?: number;
  Vv?: number;
  Vt?: number;
  Ms?: number;
  Mw?: number;
  className?: string;
}) {
  const W = 460;
  const H = 360;
  if (!(Vt > 0) || !(Vs > 0)) {
    return <p className="text-sm text-muted">No phase diagram in this result.</p>;
  }
  const scale = 170 / Vt; // px per unit volume
  const colH = Vt * scale;
  const top = 190 - colH / 2;
  const volX0 = 110;
  const volX1 = 190;
  const massX0 = 280;
  const massX1 = 360;
  // Volume column (bottom-up): solids Vs, water Vw, air Va.
  const airH = Math.max(Va, 0) * scale;
  const waterH = Vw * scale;
  const solidsH = Vs * scale;
  const airTop = top;
  const waterTop = top + airH;
  const solidsTop = waterTop + waterH;
  // Mass column (bottom-up): solids Ms, water Mw — same px-per-unit
  // scale, so the water block reads against the solids block.
  const mWaterH = Mw * scale;
  const mSolidsH = Ms * scale;
  const mTop = top + (colH - (mSolidsH + mWaterH));
  const inconsistent = Va < 0;
  const ariaLabel =
    `Three-phase diagram: void ratio e = ${e}, water content ${wPct}%, specific gravity ${Gs}; ` +
    `volumes per unit volume of solids — solids ${Vs}, water ${Vw}, air ${Va}, voids ${Vv}, total ${Vt}; ` +
    `porosity ${nPct}%, degree of saturation ${srPct}%, dry unit weight ${gammaD} kN/m³, bulk unit weight ${gamma} kN/m³` +
    (inconsistent ? " — the inputs are inconsistent (S_r above 100%), so there is no air volume to draw." : ".");

  return (
    <figure className={className}>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={ariaLabel}>
        <text x={230} y={26} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 11, fontFamily: MONO }}>
          Three-phase diagram — volumes and masses
        </text>
        {/* volume column */}
        <text x={(volX0 + volX1) / 2} y={top - 10} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 11, fontFamily: MONO }}>
          volumes (V_s = 1)
        </text>
        {airH > 0 ? (
          <>
            <rect x={volX0} y={airTop} width={volX1 - volX0} height={airH} fill="var(--surface)" stroke="var(--border-strong)" strokeWidth={1.5} />
            {airH >= 18 ? (
              <text x={(volX0 + volX1) / 2} y={airTop + airH / 2 + 4} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
                air V_a = {Va}
              </text>
            ) : (
              <g>
                <line x1={volX1} y1={airTop + airH / 2} x2={volX1 + 10} y2={airTop + airH / 2} stroke="var(--text-muted)" strokeWidth={1} />
                <text x={volX1 + 14} y={airTop + airH / 2 + 4} fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
                  air V_a = {Va}
                </text>
              </g>
            )}
          </>
        ) : (
          <text x={(volX0 + volX1) / 2} y={348} textAnchor="middle" fill="rgb(214,69,69)" style={{ fontSize: 10, fontFamily: MONO }}>
            {inconsistent ? "no air block — S_r > 100%, inputs inconsistent" : "no air — saturated"}
          </text>
        )}
        <rect x={volX0} y={waterTop} width={volX1 - volX0} height={waterH} fill="rgb(31,111,235)" fillOpacity={0.35} stroke="var(--border-strong)" strokeWidth={1.5} />
        {waterH >= 18 ? (
          <text x={(volX0 + volX1) / 2} y={waterTop + waterH / 2 + 4} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
            water V_w = {Vw}
          </text>
        ) : waterH > 0 ? (
          <g>
            <line x1={volX1} y1={waterTop + waterH / 2} x2={volX1 + 10} y2={waterTop + waterH / 2} stroke="var(--text-muted)" strokeWidth={1} />
            <text x={volX1 + 14} y={waterTop + waterH / 2 + 4} fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
              water V_w = {Vw}
            </text>
          </g>
        ) : null}
        <rect x={volX0} y={solidsTop} width={volX1 - volX0} height={solidsH} fill="rgb(183,121,31)" fillOpacity={0.4} stroke="var(--border-strong)" strokeWidth={1.5} />
        <text x={(volX0 + volX1) / 2} y={solidsTop + solidsH / 2 + 4} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          solids V_s = {Vs}
        </text>
        {/* voids bracket on the left of the volume column */}
        <line x1={volX0 - 14} y1={airTop} x2={volX0 - 14} y2={waterTop + waterH} stroke="var(--text-muted)" strokeWidth={1} />
        <text x={volX0 - 20} y={(airTop + waterTop + waterH) / 2} textAnchor="end" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          V_v = {Vv}
        </text>
        <text x={(volX0 + volX1) / 2} y={top + colH + 18} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          V_t = {Vt}
        </text>
        {/* mass column */}
        <text x={(massX0 + massX1) / 2} y={top - 10} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 11, fontFamily: MONO }}>
          masses (M_s = 1)
        </text>
        <rect x={massX0} y={mTop} width={massX1 - massX0} height={mWaterH} fill="rgb(31,111,235)" fillOpacity={0.35} stroke="var(--border-strong)" strokeWidth={1.5} />
        {mWaterH >= 18 ? (
          <text x={(massX0 + massX1) / 2} y={mTop + mWaterH / 2 + 4} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
            water M_w = {Mw}
          </text>
        ) : mWaterH > 0 ? (
          <g>
            <line x1={massX1} y1={mTop + mWaterH / 2} x2={massX1 + 10} y2={mTop + mWaterH / 2} stroke="var(--text-muted)" strokeWidth={1} />
            <text x={massX1 + 14} y={mTop + mWaterH / 2 + 4} fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
              water M_w = {Mw}
            </text>
          </g>
        ) : null}
        <rect x={massX0} y={mTop + mWaterH} width={massX1 - massX0} height={mSolidsH} fill="rgb(183,121,31)" fillOpacity={0.4} stroke="var(--border-strong)" strokeWidth={1.5} />
        <text x={(massX0 + massX1) / 2} y={mTop + mWaterH + mSolidsH / 2 + 4} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          solids M_s = {Ms}
        </text>
        {/* results line — shifted down 10 so its top clears the V_t label
            above it: V_t sits at y = 293 (box bottom 295.5) and this line's
            top is now 301.75, a 6-unit gap instead of an overlap */}
        <text x={230} y={310} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 11, fontFamily: MONO }}>
          n = e/(1+e) = {nPct}% · S_r = w·G_s/e = {srPct}%
        </text>
        <text x={230} y={330} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 11, fontFamily: MONO }}>
          γ_d = {gammaD} kN/m³ · γ = {gamma} kN/m³ · e = {e} · w = {wPct}% · G_s = {Gs}
        </text>
      </svg>
    </figure>
  );
}
