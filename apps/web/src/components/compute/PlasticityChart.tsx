import { SvgLabel } from "./SvgLabel";

/**
 * Atterberg-limits plots (module geotech.atterberg) as dependency-free,
 * theme-aware SVG. This test produces TWO distinct figures, each exported and
 * enlarged on its own (see `plot-figures.ts`):
 *
 *   • PlasticityCasagrande — the Casagrande classification chart: the A-line
 *     I_P = 0.73(w_L − 20) and U-line I_P = 0.9(w_L − 8), the w_L = 50 low/high
 *     divider, the CL/CH/ML/MH zones, and the classified soil at (w_L, I_P).
 *   • FlowLine — the liquid-limit determination: the cup trials in w–log₁₀N
 *     space, the least-squares flow line and the liquid limit read at 25 blows.
 *
 * Every figure carries its own title and both axis titles (with typeset
 * subscripts) so a downloaded image stands on its own. All numbers come from
 * the Python engine; nothing is derived here.
 */
type FlowPoint = { blows: number; water: number };

const MONO = "JetBrains Mono, monospace";

export function PlasticityCasagrande({
  point,
  classification,
  aLine,
  uLine,
}: {
  point: { ll: number; pi: number };
  classification: string;
  aLine: { slope: number; ll0: number };
  uLine: { slope: number; ll0: number };
}) {
  const W = 360;
  const H = 256;
  const padL = 48;
  const padR = 16;
  const padT = 26;
  const padB = 40;
  const xMax = 100; // liquid limit w_L
  const yMax = 60; // plasticity index I_P

  const x = (ll: number) => padL + (ll / xMax) * (W - padL - padR);
  const y = (ip: number) => H - padB - (ip / yMax) * (H - padT - padB);

  // A reference line I_P = slope·(w_L − ll0), clipped to the chart box.
  const lineEnds = (slope: number, ll0: number) => {
    const endLL = Math.min(xMax, ll0 + yMax / slope);
    return { x1: ll0, y1: 0, x2: endLL, y2: slope * (endLL - ll0) };
  };
  const a = lineEnds(aLine.slope, aLine.ll0);
  const u = lineEnds(uLine.slope, uLine.ll0);

  const xTicks = [0, 20, 40, 50, 60, 80, 100];
  const yTicks = [0, 20, 40, 60];
  const zones = [
    { label: "CL", ll: 35, ip: 22 },
    { label: "CH", ll: 72, ip: 44 },
    { label: "ML", ll: 32, ip: 6 },
    { label: "MH", ll: 74, ip: 16 },
  ];

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="h-auto w-full"
      role="img"
      aria-label={`Casagrande plasticity chart: soil plots at liquid limit ${point.ll}%, plasticity index ${point.pi}% → group ${classification}`}
    >
      {/* figure title */}
      <SvgLabel x={padL} y={14} anchor="start" base="Casagrande plasticity chart" fill="var(--text)" size={11} weight={600} />

      {/* gridlines */}
      {yTicks.map((t) => (
        <line key={`gy${t}`} x1={x(0)} x2={x(xMax)} y1={y(t)} y2={y(t)} stroke="var(--grid-line)" strokeWidth={1} />
      ))}
      {/* w_L = 50 low/high-plasticity divider */}
      <line x1={x(50)} y1={y(0)} x2={x(50)} y2={y(yMax)} stroke="var(--border-strong)" strokeWidth={1} strokeDasharray="3 3" />
      <SvgLabel x={x(50)} y={y(yMax) - 3} base="w" sub="L" tail=" = 50" fill="var(--text-faint)" size={8} mono />

      {/* axes */}
      <line x1={x(0)} y1={y(0)} x2={x(xMax)} y2={y(0)} stroke="var(--border-strong)" strokeWidth={1} />
      <line x1={x(0)} y1={y(0)} x2={x(0)} y2={y(yMax)} stroke="var(--border-strong)" strokeWidth={1} />

      {/* U-line (upper bound, dashed) */}
      <line x1={x(u.x1)} y1={y(u.y1)} x2={x(u.x2)} y2={y(u.y2)} stroke="var(--text-faint)" strokeWidth={1.25} strokeDasharray="4 3" />
      {/* A-line (clay/silt divider) */}
      <line x1={x(a.x1)} y1={y(a.y1)} x2={x(a.x2)} y2={y(a.y2)} stroke="var(--primary)" strokeWidth={2} strokeLinecap="round" />
      <text x={x(a.x2) - 4} y={y(a.y2) - 4} textAnchor="end" fill="var(--primary)" style={{ fontSize: 8.5, fontFamily: MONO }}>
        A-line
      </text>
      <text x={x(u.x2) - 4} y={y(u.y2) + 10} textAnchor="end" fill="var(--text-faint)" style={{ fontSize: 8.5, fontFamily: MONO }}>
        U-line
      </text>

      {/* zone labels */}
      {zones.map((z) => (
        <text key={z.label} x={x(z.ll)} y={y(z.ip)} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO, opacity: 0.75 }}>
          {z.label}
        </text>
      ))}

      {/* axis ticks */}
      {xTicks.map((t) => (
        <text key={`xt${t}`} x={x(t)} y={y(0) + 13} textAnchor="middle" fill="var(--text-faint)" style={{ fontSize: 9, fontFamily: MONO }}>
          {t}
        </text>
      ))}
      {yTicks.map((t) => (
        <text key={`yt${t}`} x={x(0) - 6} y={y(t) + 3} textAnchor="end" fill="var(--text-faint)" style={{ fontSize: 9, fontFamily: MONO }}>
          {t}
        </text>
      ))}

      {/* the classified soil */}
      <circle cx={x(point.ll)} cy={y(point.pi)} r={5} fill="var(--accent)" stroke="var(--surface)" strokeWidth={2} />
      <text x={x(point.ll) + 8} y={y(point.pi) - 6} fill="var(--accent)" style={{ fontSize: 10, fontFamily: MONO, fontWeight: 600 }}>
        {classification}
      </text>
      <text x={x(point.ll) + 8} y={y(point.pi) + 6} fill="var(--text-muted)" style={{ fontSize: 8.5, fontFamily: MONO }}>
        ({point.ll}, {point.pi})
      </text>

      {/* axis titles */}
      <SvgLabel x={(x(0) + x(xMax)) / 2} y={H - 6} base="Liquid limit  w" sub="L" tail=" (%)" fill="var(--text-muted)" size={10} />
      <SvgLabel
        x={13}
        y={(y(0) + y(yMax)) / 2}
        transform={`rotate(-90 13 ${(y(0) + y(yMax)) / 2})`}
        base="Plasticity index  I"
        sub="P"
        tail=" (%)"
        fill="var(--text-muted)"
        size={10}
      />
    </svg>
  );
}

export function FlowLine({ points, fit, ll }: { points: FlowPoint[]; fit: { slope: number; intercept: number }; ll: number }) {
  const W = 360;
  const H = 210;
  const padL = 48;
  const padR = 16;
  const padT = 26;
  const padB = 42;

  // x is log₁₀(N) over a decade that always brackets the trials and N = 25.
  const waters = points.map((p) => p.water).concat(ll);
  const wLo = Math.floor((Math.min(...waters) - 2) / 5) * 5;
  const wHi = Math.ceil((Math.max(...waters) + 2) / 5) * 5;
  const nLo = 10;
  const nHi = 100;
  const lx = (n: number) => padL + ((Math.log10(n) - Math.log10(nLo)) / (Math.log10(nHi) - Math.log10(nLo))) * (W - padL - padR);
  const y = (w: number) => H - padB - ((w - wLo) / (wHi - wLo)) * (H - padT - padB);

  const nTicks = [10, 20, 25, 40, 100];
  const wTicks = [wLo, (wLo + wHi) / 2, wHi];
  const fitW = (n: number) => fit.slope * Math.log10(n) + fit.intercept;

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="h-auto w-full"
      role="img"
      aria-label={`Flow line: water content against number of blows (log scale); liquid limit ${ll}% read at 25 blows`}
    >
      {/* figure title */}
      <SvgLabel x={padL} y={14} anchor="start" base="Flow line — liquid-limit determination" fill="var(--text)" size={11} weight={600} />

      {/* gridlines */}
      {wTicks.map((t) => (
        <line key={`fgy${t}`} x1={lx(nLo)} x2={lx(nHi)} y1={y(t)} y2={y(t)} stroke="var(--grid-line)" strokeWidth={1} />
      ))}
      {/* axes */}
      <line x1={lx(nLo)} y1={y(wLo)} x2={lx(nHi)} y2={y(wLo)} stroke="var(--border-strong)" strokeWidth={1} />
      <line x1={lx(nLo)} y1={y(wLo)} x2={lx(nLo)} y2={y(wHi)} stroke="var(--border-strong)" strokeWidth={1} />

      {/* N = 25 marker up to the liquid limit */}
      <line x1={lx(25)} y1={y(wLo)} x2={lx(25)} y2={y(ll)} stroke="var(--accent)" strokeWidth={1} strokeDasharray="3 3" />
      <line x1={lx(nLo)} y1={y(ll)} x2={lx(25)} y2={y(ll)} stroke="var(--accent)" strokeWidth={1} strokeDasharray="3 3" />

      {/* fitted flow line across the decade */}
      <line x1={lx(nLo)} y1={y(fitW(nLo))} x2={lx(nHi)} y2={y(fitW(nHi))} stroke="var(--primary)" strokeWidth={2} strokeLinecap="round" />

      {/* trial points */}
      {points.map((p, i) => (
        <circle key={i} cx={lx(p.blows)} cy={y(p.water)} r={4} fill="var(--accent)" stroke="var(--surface)" strokeWidth={2} />
      ))}

      {/* the liquid limit at 25 blows */}
      <circle cx={lx(25)} cy={y(ll)} r={4.5} fill="var(--primary)" stroke="var(--surface)" strokeWidth={2} />
      <SvgLabel x={lx(25) + 8} y={y(ll) - 6} anchor="start" base="w" sub="L" tail={` = ${ll}%`} fill="var(--primary)" size={9} weight={600} mono />

      {/* ticks */}
      {nTicks.map((n) => (
        <text key={`fnx${n}`} x={lx(n)} y={y(wLo) + 13} textAnchor="middle" fill={n === 25 ? "var(--accent)" : "var(--text-faint)"} style={{ fontSize: 9, fontFamily: MONO }}>
          {n}
        </text>
      ))}
      {wTicks.map((t) => (
        <text key={`fwy${t}`} x={lx(nLo) - 6} y={y(t) + 3} textAnchor="end" fill="var(--text-faint)" style={{ fontSize: 9, fontFamily: MONO }}>
          {t}
        </text>
      ))}

      {/* axis titles */}
      <SvgLabel x={(lx(nLo) + lx(nHi)) / 2} y={H - 6} base="Number of blows  N  (log scale)" fill="var(--text-muted)" size={10} />
      <SvgLabel
        x={13}
        y={(y(wLo) + y(wHi)) / 2}
        transform={`rotate(-90 13 ${(y(wLo) + y(wHi)) / 2})`}
        base="Water content  w (%)"
        fill="var(--text-muted)"
        size={10}
      />
    </svg>
  );
}

/**
 * Combined view (both figures stacked). Retained for any caller that wants the
 * pair in one block; the analysis panel renders the two figures separately so
 * each can be enlarged and downloaded on its own.
 */
export function PlasticityChart({
  point,
  classification,
  aLine,
  uLine,
  flow,
}: {
  point: { ll: number; pi: number };
  classification: string;
  description?: string;
  aLine: { slope: number; ll0: number };
  uLine: { slope: number; ll0: number };
  flow: { points: FlowPoint[]; fit: { slope: number; intercept: number }; ll: number };
}) {
  return (
    <div className="space-y-3">
      <PlasticityCasagrande point={point} classification={classification} aLine={aLine} uLine={uLine} />
      <div className="border-t border-border pt-3">
        <FlowLine points={flow.points} fit={flow.fit} ll={flow.ll} />
      </div>
    </div>
  );
}
