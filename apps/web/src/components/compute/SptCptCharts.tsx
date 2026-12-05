/**
 * SPT/CPT figures (geotech.spt_cpt_correlation), 2D-only by design:
 * charts and a schematic, not geometry, so there is no 3D view to
 * fake. Three exports, one per figure:
 *
 * - SptChainChart — the correction chain N → N60 → (N1)60 as bars,
 *   with each Skempton / Liao & Whitman factor between them and the
 *   φ′ / D_r the correlations give.
 * - CptConeDiagram — the cone sounding in section (nominal cone: no
 *   cone dimensions are inputs): q_t at the tip against σ_v and
 *   σ′_v, with φ′ or s_u.
 * - SbtChart — the sounding's point on Robertson's (1990) soil
 *   behaviour type chart: log Q_t vs log F_r with the I_c circles.
 *   I_c is the distance from (log₁₀ Q_t, log₁₀ F_r) = (3.47, −1.22),
 *   so the circles ARE the chart's own definition; both axes use the
 *   same pixels-per-decade so the circles stay circles. Zone labels
 *   sit at points whose I_c the formula gives (verified by hand).
 */
import { niceAxis, fmtTick } from "./plot-utils";
import { wrapSvgText, wrappedExtraHeight, SvgWrappedText } from "./SvgWrappedText";

const MONO = "JetBrains Mono, monospace";

export function SptChainChart({
  N,
  N60,
  N1_60,
  CE,
  CR,
  CS,
  CB,
  Cn,
  phi,
  Dr,
  className,
}: {
  N?: number | null;
  N60?: number | null;
  N1_60?: number | null;
  CE?: number | null;
  CR?: number | null;
  CS?: number | null;
  CB?: number | null;
  Cn?: number | null;
  phi?: number | null;
  Dr?: number | null;
  className?: string;
}) {
  const W = 460;
  // Footer lines wrap to the width right of the row labels and the viewBox
  // grows for the extra lines, so the φ′ / D_r citation line is never clipped.
  const sptFooter1 = `×C_E ${CE} · ×C_R ${CR} · ×C_S ${CS} · ×C_B ${CB} · ×C_n ${Cn}`;
  const sptFooter2 =
    (phi != null ? `φ′ = ${phi}° (Wolff 1989, fit to Peck et al. 1974, EMPIRICAL)` : "φ′ withheld — (N1)60 outside 4–50") +
    (Dr != null ? ` · D_r = ${Dr}% (Skempton 1986, EMPIRICAL)` : " · D_r withheld — (N1)60 above 60");
  const sptFooterLines1 = wrapSvgText(sptFooter1, W - 190 - 8, 10);
  const sptFooterLines2 = wrapSvgText(sptFooter2, W - 190 - 8, 10);
  const H = 240 + Math.max(0, sptFooterLines1.length + sptFooterLines2.length - 2) * 14;
  const n = N ?? 0;
  const n60 = N60 ?? 0;
  const n1_60 = N1_60 ?? 0;
  const bars = [
    { label: "N — raw blows", value: n },
    { label: "N60 — energy-corrected", value: n60 },
    { label: "(N1)60 — normalised", value: n1_60 },
  ];
  const maxV = Math.max(n, n60, n1_60, 1);
  const axis = niceAxis(maxV, 4);
  const x0 = 190;
  const x1 = 440;
  const xOf = (v: number) => x0 + (v / axis.max) * (x1 - x0);
  const ariaLabel =
    `SPT correction chain: raw N = ${n} blows/300 mm, N60 = ${n60}, (N1)60 = ${n1_60}; ` +
    `corrections C_E = ${CE}, C_R = ${CR}, C_S = ${CS}, C_B = ${CB}, C_n = ${Cn}` +
    (phi != null ? `; friction angle ${phi}° (Wolff 1989, fit to Peck et al. 1974, EMPIRICAL)` : "; friction angle withheld — outside the stated (N1)60 range") +
    (Dr != null ? `, relative density ${Dr}% (Skempton 1986, EMPIRICAL).` : ", relative density withheld.");
  let y = 52;

  return (
    <figure className={className}>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={ariaLabel}>
        <text x={230} y={22} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 11, fontFamily: MONO }}>
          SPT corrections — N → N60 → (N1)60
        </text>
        {axis.ticks.map((t) => (
          <g key={t}>
            <line x1={xOf(t)} y1={40} x2={xOf(t)} y2={40 + bars.length * 34} stroke="var(--border)" strokeWidth={1} />
            <text x={xOf(t)} y={40 + bars.length * 34 + 14} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
              {fmtTick(t)}
            </text>
          </g>
        ))}
        {bars.map((b) => {
          const rowY = y;
          y += 34;
          return (
            <g key={b.label}>
              <text x={x0 - 8} y={rowY + 13} textAnchor="end" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
                {b.label}
              </text>
              <rect x={x0} y={rowY} width={Math.max(xOf(b.value) - x0, 1.5)} height={18} fill="var(--accent)" fillOpacity={0.6} stroke="var(--accent)" strokeWidth={1} />
              <text x={Math.min(xOf(b.value) + 5, x1 - 4)} y={rowY + 13} fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
                {b.value}
              </text>
            </g>
          );
        })}
        <SvgWrappedText lines={sptFooterLines1} x={x0} y={40 + bars.length * 34 + 28} size={10} anchor="start" lineHeight={14} grow="down" />
        <SvgWrappedText lines={sptFooterLines2} x={x0} y={40 + bars.length * 34 + 28 + sptFooterLines1.length * 14} size={10} anchor="start" lineHeight={14} grow="down" />
      </svg>
    </figure>
  );
}

export function CptConeDiagram({
  soil = "",
  qt = 0,
  sigmaV = 0,
  sigmaVEff = 0,
  fs,
  phi,
  su,
  Ic,
  zone,
  className,
}: {
  soil?: string | null;
  qt?: number | null;
  sigmaV?: number | null;
  sigmaVEff?: number | null;
  fs?: number | null;
  phi?: number | null;
  su?: number | null;
  Ic?: number | null;
  zone?: string | null;
  className?: string;
}) {
  const W = 460;
  // Footer lines wrap to the viewBox width (centred) and the box grows for
  // the extra lines — the φ′ / s_u citations are long enough to clip when
  // both are present.
  const cptFooter1 =
    (phi != null ? `φ′ = ${phi}° (Robertson & Campanella 1983, EMPIRICAL)` : "") +
    (su != null ? `s_u = (q_t − σ_v)/N_k = ${su} kPa (EMPIRICAL)` : "");
  const cptFooter2 = Ic != null ? `I_c = ${Ic} — ${zone}` : "";
  const cptFooterLines1 = wrapSvgText(cptFooter1, W - 16, 11);
  const cptFooterLines2 = wrapSvgText(cptFooter2, W - 16, 11);
  const H = 340 + Math.max(0, cptFooterLines1.length + cptFooterLines2.length - 2) * 16;
  if (qt == null || sigmaV == null || sigmaVEff == null) {
    return <p className="text-sm text-muted">No CPT sounding in this result.</p>;
  }
  const groundY = 80;
  const tipY = 250;
  const cx = 230;
  const ariaLabel =
    `CPT sounding in ${soil}: corrected cone resistance q_t = ${qt} kPa at the tip, ` +
    `total stress σ_v = ${sigmaV} kPa, effective stress σ′_v = ${sigmaVEff} kPa` +
    (fs != null ? `, sleeve friction f_s = ${fs} kPa` : "") +
    (phi != null ? `; friction angle ${phi}° (Robertson & Campanella 1983, EMPIRICAL).` : "") +
    (su != null ? `; undrained strength s_u = ${su} kPa (EMPIRICAL, N_k).` : "") +
    (Ic != null ? ` Soil behaviour type index I_c = ${Ic} — ${zone}.` : "");

  return (
    <figure className={className}>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={ariaLabel}>
        <text x={230} y={26} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 11, fontFamily: MONO }}>
          Cone sounding — {soil}
        </text>
        {/* ground */}
        <line x1={40} y1={groundY} x2={420} y2={groundY} stroke="var(--border-strong)" strokeWidth={2} />
        <text x={46} y={groundY - 8} fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          ground surface
        </text>
        {/* soil */}
        <rect x={40} y={groundY} width={380} height={tipY - groundY + 20} fill="rgb(183,121,31)" fillOpacity={0.1} stroke="var(--border)" strokeWidth={1} />
        {/* rod */}
        <line x1={cx} y1={groundY - 24} x2={cx} y2={tipY - 26} stroke="var(--border-strong)" strokeWidth={3} />
        {/* cone (nominal — no cone dimensions are inputs) */}
        <polygon points={`${cx},${tipY} ${cx - 22},${tipY - 26} ${cx + 22},${tipY - 26}`} fill="var(--accent)" fillOpacity={0.7} stroke="var(--border-strong)" strokeWidth={1.5} />
        <text x={cx} y={tipY + 36} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 11, fontFamily: MONO }}>
          q_t = {qt} kPa
        </text>
        {/* stress labels */}
        <text x={cx + 40} y={150} fill="var(--text-muted)" style={{ fontSize: 11, fontFamily: MONO }}>
          σ_v = {sigmaV} kPa
        </text>
        <text x={cx + 40} y={172} fill="var(--text-muted)" style={{ fontSize: 11, fontFamily: MONO }}>
          σ′_v = {sigmaVEff} kPa
        </text>
        {fs != null ? (
          <text x={cx + 40} y={194} fill="var(--text-muted)" style={{ fontSize: 11, fontFamily: MONO }}>
            f_s = {fs} kPa
          </text>
        ) : null}
        <SvgWrappedText lines={cptFooterLines1} x={230} y={306} size={11} anchor="middle" lineHeight={16} grow="down" />
        {Ic != null ? (
          <SvgWrappedText lines={cptFooterLines2} x={230} y={306 + cptFooterLines1.length * 16} size={11} anchor="middle" lineHeight={16} grow="down" />
        ) : null}
      </svg>
    </figure>
  );
}

/** Robertson (1990) I_c zone radii — the chart's own definition. */
const IC_RADII = [1.31, 2.05, 2.6, 2.95, 3.6];
const IC_CENTRE = { logQt: 3.47, logFr: -1.22 };

export function SbtChart({
  Qt = 0,
  Fr = 0,
  Ic = 0,
  zone = "",
  className,
}: {
  Qt?: number | null;
  Fr?: number | null;
  Ic?: number | null;
  zone?: string | null;
  className?: string;
}) {
  const W = 460;
  const H = 360;
  if (Qt == null || Fr == null || Ic == null || !(Qt > 0) || !(Fr > 0)) {
    return <p className="text-sm text-muted">No soil behaviour type point in this result — sleeve friction was not measured.</p>;
  }
  // Log axes, same px-per-decade on both so the I_c circles stay circles.
  const x0 = 60;
  const x1 = 430;
  const y0 = 40;
  const y1 = 300;
  const logQtMin = -1; // Q_t 0.1
  const logQtMax = 3; // Q_t 1000
  const logFrMin = -1; // F_r 0.1%
  const logFrMax = 1; // F_r 10%
  const pxPerDec = Math.min((x1 - x0) / (logQtMax - logQtMin), (y1 - y0) / (logFrMax - logFrMin));
  const plotW = pxPerDec * (logQtMax - logQtMin);
  const plotH = pxPerDec * (logFrMax - logFrMin);
  const px0 = x0 + ((x1 - x0 - plotW) / 2);
  const py1 = y1 - (y1 - y0 - plotH) / 2; // bottom of the plot area
  const xOf = (logQt: number) => px0 + (logQt - logQtMin) * pxPerDec;
  const yOf = (logFr: number) => py1 - (logFr - logFrMin) * pxPerDec;
  const cx = xOf(IC_CENTRE.logQt);
  const cy = yOf(IC_CENTRE.logFr);
  const pt = { x: xOf(Math.log10(Qt)), y: yOf(Math.log10(Fr)) };
  const ariaLabel =
    `Robertson (1990) soil behaviour type chart: the sounding plots at Q_t = ${Qt}, F_r = ${Fr}%, ` +
    `I_c = ${Ic} — ${zone}. The circles are the I_c zone boundaries (1.31, 2.05, 2.60, 2.95, 3.60).`;
  // Zone labels at points whose I_c the formula gives (verified by hand).
  // Kept clear of the golden sounding point (Q_t 78.5, F_r 1.02%).
  const zoneLabels: { qt: number; fr: number; text: string }[] = [
    { qt: 500, fr: 0.3, text: "gravelly sand" },
    { qt: 150, fr: 0.7, text: "sand" },
    { qt: 30, fr: 2, text: "sand mixture" },
    { qt: 20, fr: 3, text: "silt mixture" },
    { qt: 8, fr: 5, text: "clay" },
    { qt: 3, fr: 8, text: "organic clay" },
  ];

  return (
    <figure className={className}>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={ariaLabel}>
        <text x={230} y={22} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 11, fontFamily: MONO }}>
          Soil behaviour type — Robertson (1990)
        </text>
        {/* plot frame */}
        <rect x={px0} y={py1 - plotH} width={plotW} height={plotH} fill="none" stroke="var(--border-strong)" strokeWidth={1.5} />
        {/* decade gridlines */}
        {[0, 1, 2, 3].map((l) => (
          <g key={`q${l}`}>
            <line x1={xOf(l)} y1={py1 - plotH} x2={xOf(l)} y2={py1} stroke="var(--border)" strokeWidth={1} />
            <text x={xOf(l)} y={py1 + 16} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
              {Math.pow(10, l)}
            </text>
          </g>
        ))}
        {[-1, 0, 1].map((l) => (
          <g key={`f${l}`}>
            <line x1={px0} y1={yOf(l)} x2={px0 + plotW} y2={yOf(l)} stroke="var(--border)" strokeWidth={1} />
            <text x={px0 - 6} y={yOf(l) + 3} textAnchor="end" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
              {Math.pow(10, l)}
            </text>
          </g>
        ))}
        <text x={px0 + plotW / 2} y={py1 + 32} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          Q_t = (q_t − σ_v)/σ′_v (log)
        </text>
        <text x={18} y={py1 - plotH / 2} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }} transform={`rotate(-90 18 ${py1 - plotH / 2})`}>
          F_r (%) (log)
        </text>
        {/* I_c circles (the centre sits off-chart to the right — the visible arcs are the zone boundaries) */}
        {IC_RADII.map((r) => (
          <circle key={r} cx={cx} cy={cy} r={r * pxPerDec} fill="none" stroke="var(--text-muted)" strokeWidth={1} strokeDasharray={r === 2.05 || r === 2.95 ? "6 4" : undefined} />
        ))}
        {/* zone labels */}
        {zoneLabels.map((z) => (
          <text key={z.text} x={xOf(Math.log10(z.qt))} y={yOf(Math.log10(z.fr))} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 9, fontFamily: MONO }}>
            {z.text}
          </text>
        ))}
        {/* the sounding's point */}
        <circle cx={pt.x} cy={pt.y} r={6} fill="var(--accent)" stroke="var(--bg)" strokeWidth={2} />
        {pt.x > px0 + plotW - 160 ? (
          <text x={pt.x - 10} y={Math.max(pt.y - 8, py1 - plotH + 12)} textAnchor="end" fill="var(--text-muted)" style={{ fontSize: 11, fontFamily: MONO }}>
            Q_t = {Qt} · F_r = {Fr}%
          </text>
        ) : (
          <text x={pt.x + 10} y={Math.max(pt.y - 8, py1 - plotH + 12)} fill="var(--text-muted)" style={{ fontSize: 11, fontFamily: MONO }}>
            Q_t = {Qt} · F_r = {Fr}%
          </text>
        )}
        <text x={230} y={348} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 11, fontFamily: MONO }}>
          I_c = {Ic} — {zone}
        </text>
      </svg>
    </figure>
  );
}
