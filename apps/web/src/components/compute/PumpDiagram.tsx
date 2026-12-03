/**
 * PumpDiagram — the pump system elevation (hyd.pump_sizing), 2D. The
 * source surface is the datum: the pump sits a suction lift above it
 * (suction_static is negative) and delivers to a point H_static above it.
 * Only the elevations are to scale — the delivery-pipe length L runs
 * along the pipe, not horizontally, so horizontal distances are nominal.
 * The head stack (static + friction + minor + residual = total dynamic
 * head) is the companion figure. Drawn from the plot payload only.
 */
import { wrapSvgText, wrappedExtraHeight, SvgWrappedText } from "./SvgWrappedText";

const MONO = "JetBrains Mono, monospace";

export function PumpDiagram({
  Q = 0.05,
  HStatic = 20,
  HResidual = 5,
  hf = 8.965,
  hMinor = 2.04,
  H = 36.005,
  V = 2.8294,
  D = 0.15,
  L = 200,
  suctionStatic = -3,
  hFSuction = 0.5,
  NPSHa = 6.59,
  NPSHr = 4,
  NPSHMargin = 2.59,
  PWater = 17.661,
  PShaft = 25.229,
  efficiency = 0.7,
  lengthUnit = "m",
  powerUnit = "kW",
  className,
}: {
  Q?: number;
  HStatic?: number;
  HResidual?: number;
  hf?: number;
  hMinor?: number;
  H?: number;
  V?: number;
  D?: number;
  L?: number;
  suctionStatic?: number;
  hFSuction?: number;
  NPSHa?: number;
  NPSHr?: number | null;
  NPSHMargin?: number | null;
  PWater?: number;
  PShaft?: number;
  efficiency?: number;
  lengthUnit?: string;
  powerUnit?: string;
  className?: string;
}) {
  const W = 460;
  // Both footers are start-anchored at x = 36 and run past the right edge
  // (line 1 by 98, line 2 by 236). Wrap them inside the viewBox and grow the
  // height for the extra lines; the lowest drawn content (source tank) ends
  // at y = 314, so the wrapped lines stay clear of it.
  const FOOT1 = wrapSvgText(
    `Q = ${Q} m³/s · V = ${V} m/s in ${D} ${lengthUnit} pipe · L = ${L} ${lengthUnit} along the pipe · H = ${H} ${lengthUnit}`,
    W - 36 - 8,
    10,
  );
  const FOOT2 = wrapSvgText(
    `Only the elevations are to scale — horizontal distances are nominal; residual head ${HResidual} ${lengthUnit} is pressure, not height`,
    W - 36 - 8,
    10,
  );
  const Hh = 354 + wrappedExtraHeight(FOOT1, 14) + wrappedExtraHeight(FOOT2, 14);
  // 354 (not 340): the footer block's first line then sits at 332, clear of
  // the source tank's bottom edge (314) — the old 316 baseline touched it.
  const ySurf = 280; // source surface (datum 0)
  const yDel = 56; // delivery level (H_static)
  const yOf = (e: number) => ySurf - (e / Math.max(HStatic, 0.01)) * (ySurf - yDel);
  const lift = -suctionStatic; // suction lift above the source (m); negative = flooded suction
  const liftLabel =
    lift >= 0 ? `suction lift ${lift} ${lengthUnit}` : `flooded suction ${-lift} ${lengthUnit} below the source`;
  const pumpY = yOf(lift);
  const pumpX = 170;

  const ariaLabel =
    `Pump system elevation: source surface at datum, pump ` +
    (lift >= 0
      ? `${lift} ${lengthUnit} above it on suction lift`
      : `${-lift} ${lengthUnit} below the source (flooded suction)`) +
    `, delivery ${HStatic} ${lengthUnit} above the source. Duty ${Q} m³/s at ${V} m/s through ${D} ${lengthUnit} pipe; ` +
    `total dynamic head ${H} ${lengthUnit}, shaft power ${PShaft} ${powerUnit}. ` +
    (NPSHr != null
      ? `NPSH available ${NPSHa} ${lengthUnit} against required ${NPSHr} ${lengthUnit} (margin ${NPSHMargin} ${lengthUnit}).`
      : `NPSH available ${NPSHa} ${lengthUnit} (no NPSH required supplied, so no check made).`);

  return (
    <figure className={className}>
      <svg viewBox={`0 0 ${W} ${Hh}`} className="h-auto w-full" role="img" aria-label={ariaLabel}>
        <text x={230} y={16} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 11, fontFamily: MONO }}>
          Pump system — source, suction lift, static lift
        </text>
        {/* source tank */}
        <rect x={36} y={ySurf} width={100} height={34} fill="var(--primary)" fillOpacity={0.18} stroke="var(--border-strong)" strokeWidth={1.5} />
        <text x={86} y={ySurf - 6} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          source
        </text>
        <text x={86} y={ySurf + 20} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          datum 0
        </text>
        {/* suction pipe (vertical, lift above the source) */}
        <line x1={86} y1={ySurf} x2={86} y2={pumpY} stroke="var(--primary)" strokeWidth={3} />
        <line x1={86} y1={pumpY} x2={pumpX - 16} y2={pumpY} stroke="var(--primary)" strokeWidth={3} />
        {/* pump */}
        <rect x={pumpX - 16} y={pumpY - 16} width={32} height={32} fill="var(--surface)" stroke="var(--border-strong)" strokeWidth={1.5} />
        <circle cx={pumpX} cy={pumpY} r={8} fill="none" stroke="var(--accent)" strokeWidth={1.5} />
        <text x={pumpX} y={pumpY + 30} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          pump
        </text>
        {/* delivery pipe (rising to the delivery tank) */}
        <line x1={pumpX + 16} y1={pumpY} x2={360} y2={yDel + 12} stroke="var(--primary)" strokeWidth={3} />
        {/* delivery tank */}
        <rect x={330} y={yDel} width={100} height={70} fill="var(--primary)" fillOpacity={0.18} stroke="var(--border-strong)" strokeWidth={1.5} />
        <text x={380} y={yDel - 6} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          delivery
        </text>
        <text x={380} y={yDel + 40} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          +{HStatic} {lengthUnit}
        </text>
        {/* static-lift dimension (left) */}
        <line x1={24} y1={yDel} x2={24} y2={ySurf} stroke="var(--text-faint)" strokeWidth={1} />
        <line x1={19} y1={yDel} x2={29} y2={yDel} stroke="var(--text-faint)" strokeWidth={1} />
        <line x1={19} y1={ySurf} x2={29} y2={ySurf} stroke="var(--text-faint)" strokeWidth={1} />
        <text x={14} y={(yDel + ySurf) / 2} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }} transform={`rotate(-90 14 ${(yDel + ySurf) / 2})`}>
          H_static = {HStatic} {lengthUnit}
        </text>
        {/* suction-lift bracket */}
        <text x={108} y={(pumpY + ySurf) / 2 + 3} fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          {liftLabel}
        </text>
        <text x={pumpX + 40} y={pumpY - 22} fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          {NPSHr != null
            ? `NPSHa ${NPSHa} m vs NPSHr ${NPSHr} m (margin ${NPSHMargin} m)`
            : `NPSHa ${NPSHa} m — no NPSHr supplied`}
        </text>
        <SvgWrappedText
          lines={FOOT1}
          x={36}
          y={Hh - 8 - FOOT2.length * 14}
          size={10}
          anchor="start"
          lineHeight={14}
          grow="up"
        />
        <SvgWrappedText
          lines={FOOT2}
          x={36}
          y={Hh - 8}
          size={10}
          anchor="start"
          lineHeight={14}
          grow="up"
        />
      </svg>
    </figure>
  );
}
