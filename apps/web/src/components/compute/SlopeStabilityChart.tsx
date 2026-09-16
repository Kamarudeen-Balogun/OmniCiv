import { fmtTick } from "./plot-utils";

/**
 * SlopeStabilityChart — dependency-free design figures for
 * geotech.slope_stability. Two components, each framed on its own:
 *
 *   • SlopeFsCurve — the factor of safety swept over the slope geometry: for the
 *     infinite slope, FS versus the slope angle β; for the Culmann planar wedge,
 *     FS versus the trial plane angle θ (its minimum is the reported FS at the
 *     critical plane). A green FS = 1 line marks limit equilibrium, and the
 *     operating point (the slope as configured / the critical plane) is marked
 *     with dashed guides to both axes.
 *
 *   • SlopeSlicesSchematic — the circular method of slices drawn to scale (equal
 *     aspect, so the slip circle is a true circle): the ground surface, the trial
 *     circle and its centre, the sliding mass split into vertical slices, and the
 *     Bishop & Fellenius factors of safety.
 *
 * Nothing is derived in the drawing — every FS, ordinate and slice comes straight
 * from the engine. Defaults render the flagship infinite slope with a
 * pore-pressure ratio (β = 18°, φ′ = 28°, r_u = 0.3 ⇒ FS = 1.094).
 */

const MONO = "JetBrains Mono, monospace";

type AnglePt = { angleDeg: number; FS: number };
type ThetaPt = { thetaDeg: number; FS: number };

const DEFAULT_ANGLE_CURVE: AnglePt[] = [
  { angleDeg: 2, FS: 10.653 }, { angleDeg: 4, FS: 5.312 }, { angleDeg: 6, FS: 3.524 },
  { angleDeg: 8, FS: 2.626 }, { angleDeg: 10, FS: 2.083 }, { angleDeg: 14, FS: 1.453 },
  { angleDeg: 18, FS: 1.094 }, { angleDeg: 22, FS: 0.857 }, { angleDeg: 26, FS: 0.685 },
  { angleDeg: 30, FS: 0.553 }, { angleDeg: 36, FS: 0.396 }, { angleDeg: 42, FS: 0.27 },
  { angleDeg: 48, FS: 0.158 }, { angleDeg: 54, FS: 0.051 }, { angleDeg: 60, FS: 0.0 },
];

/** Angle-axis ticks (degrees) — a clean step for the visible span. */
function angleTicks(max: number): number[] {
  const step = max <= 24 ? 4 : max <= 50 ? 10 : 15;
  const out: number[] = [];
  for (let a = 0; a <= max + 1e-6; a += step) out.push(Number(a.toFixed(2)));
  return out;
}

/** FS-axis ticks 0…top by a nice step (top is small so the FS≈1 band is legible). */
function fsTicks(top: number): number[] {
  const step = top <= 2 ? 0.5 : top <= 4 ? 1 : 2;
  const out: number[] = [];
  for (let v = 0; v <= top + 1e-6; v += step) out.push(Number(v.toFixed(2)));
  return out;
}

/**
 * FS versus slope angle (infinite) or trial-plane angle θ (planar). The curve
 * is clipped to a legible FS ceiling so the FS = 1 crossing and the operating
 * point stay readable even when FS runs high at shallow angles.
 */
export function SlopeFsCurve({
  method = "infinite",
  slopeAngleDeg = 18,
  fsVsAngle = DEFAULT_ANGLE_CURVE,
  fsVsTheta = [],
  thetaCritDeg = null,
  operating = { angleDeg: 18, FS: 1.094 },
  className,
}: {
  method?: "infinite" | "planar" | "slices";
  slopeAngleDeg?: number;
  fsVsAngle?: AnglePt[];
  fsVsTheta?: ThetaPt[];
  thetaCritDeg?: number | null;
  operating?: { angleDeg?: number | null; FS: number | null };
  className?: string;
}) {
  const planar = method === "planar";
  const pts = planar
    ? fsVsTheta.map((p) => ({ a: p.thetaDeg, fs: p.FS }))
    : fsVsAngle.map((p) => ({ a: p.angleDeg, fs: p.FS }));

  const W = 460;
  const H = 300;
  const padL = 46;
  const padT = 24;
  const padB = 46;
  const padR = 16;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const bottomY = padT + plotH;

  // x-axis (angle, degrees): infinite spans the full 0–90°; planar spans 0–β.
  const xMax = planar ? Math.max(slopeAngleDeg, ...pts.map((p) => p.a), 1) : 90;
  const xTicks = angleTicks(xMax);

  // FS-axis: capped ceiling so the design-relevant band (FS ≈ 0–2) is readable.
  const opFs = operating.FS ?? 0;
  const fsData = Math.max(1.2, opFs, ...pts.map((p) => p.fs).filter((v) => Number.isFinite(v)));
  const yTop = Math.min(4, Math.ceil(Math.min(fsData, 4) * 2) / 2);
  const yTicks = fsTicks(yTop);

  const px = (a: number) => padL + (a / xMax) * plotW;
  const py = (fs: number) => padT + plotH - (Math.min(fs, yTop) / yTop) * plotH;

  const line = pts
    .filter((p) => Number.isFinite(p.fs))
    .map((p, i) => `${i === 0 ? "M" : "L"}${px(p.a).toFixed(2)},${py(p.fs).toFixed(2)}`)
    .join(" ");

  const opA = planar ? thetaCritDeg ?? operating.angleDeg ?? 0 : operating.angleDeg ?? slopeAngleDeg;
  const showOp = operating.FS != null && opA != null;
  const xTitle = planar ? "trial plane angle θ (°)" : "slope angle β (°)";
  const opLabel = planar ? "critical θ" : "slope β";
  const one = py(1);

  return (
    <figure className={className}>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-auto w-full"
        role="img"
        aria-label={`Factor of safety versus ${planar ? "trial plane angle" : "slope angle"}. The green line is FS = 1; the operating point is at ${fmtTick(
          opA ?? 0,
        )} degrees with FS = ${fmtTick(opFs)}.`}
      >
        {/* FS grid + ticks */}
        {yTicks.map((t) => (
          <line key={`gy${t}`} x1={padL} x2={padL + plotW} y1={py(t)} y2={py(t)} stroke="var(--grid-line)" strokeWidth={1} />
        ))}
        {yTicks.map((t) => (
          <text key={`ty${t}`} x={padL - 6} y={py(t) + 3} textAnchor="end" fill="var(--text-faint)" style={{ fontSize: 8, fontFamily: MONO }}>
            {fmtTick(t)}
          </text>
        ))}

        {/* plot frame */}
        <rect x={padL} y={padT} width={plotW} height={plotH} fill="none" stroke="var(--border-strong)" strokeWidth={1} />

        {/* angle ticks */}
        {xTicks.map((t) => (
          <line key={`gx${t}`} x1={px(t)} x2={px(t)} y1={padT} y2={bottomY} stroke="var(--grid-line)" strokeWidth={1} />
        ))}
        {xTicks.map((t) => (
          <text key={`tx${t}`} x={px(t)} y={bottomY + 13} textAnchor="middle" fill="var(--text-faint)" style={{ fontSize: 8, fontFamily: MONO }}>
            {fmtTick(t)}
          </text>
        ))}

        {/* FS = 1 limit-equilibrium line */}
        {one >= padT && one <= bottomY ? (
          <>
            <line x1={padL} x2={padL + plotW} y1={one} y2={one} stroke="var(--success, #22c55e)" strokeWidth={1.5} strokeDasharray="5 3" />
            <text x={padL + plotW - 3} y={one - 4} textAnchor="end" fill="var(--success, #22c55e)" style={{ fontSize: 8.5, fontFamily: MONO }}>
              FS = 1 (limit equilibrium)
            </text>
          </>
        ) : null}

        {/* FS(angle) curve */}
        <path d={line} fill="none" stroke="var(--primary)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />

        {/* operating point + dashed guides */}
        {showOp ? (
          <g>
            <line x1={px(opA!)} y1={py(opFs)} x2={px(opA!)} y2={bottomY} stroke="var(--warning)" strokeWidth={1} strokeDasharray="3 3" />
            <line x1={padL} y1={py(opFs)} x2={px(opA!)} y2={py(opFs)} stroke="var(--warning)" strokeWidth={1} strokeDasharray="3 3" />
            <circle cx={px(opA!)} cy={py(opFs)} r={4} fill="var(--warning)" stroke="var(--surface)" strokeWidth={1.5} />
            <text x={px(opA!) + 7} y={py(opFs) - 6} fill="var(--warning)" style={{ fontSize: 8.5, fontFamily: MONO }}>
              {opLabel} = {fmtTick(opA!)}°, FS = {fmtTick(opFs)}
            </text>
          </g>
        ) : null}

        {/* x-axis title */}
        <text x={padL + plotW / 2} y={H - 6} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 9.5, fontFamily: MONO }}>
          {xTitle}
        </text>

        {/* FS-axis title */}
        <text
          x={12}
          y={padT + plotH / 2}
          textAnchor="middle"
          transform={`rotate(-90 12 ${padT + plotH / 2})`}
          fill="var(--text-muted)"
          style={{ fontSize: 9.5, fontFamily: MONO }}
        >
          factor of safety FS
        </text>
      </svg>
    </figure>
  );
}

// ── Method of slices — slope + slip circle + slices, drawn to scale ────────────

type Slice = { x: number; alphaDeg: number; h: number; W: number; u: number };
type Geom = { cx: number; cy: number; R: number; xEntry: number; xExit: number; H: number; run: number };

const DEFAULT_GROUND = [
  { x: -1, y: 0 }, { x: 0, y: 0 }, { x: 10, y: 10 }, { x: 18.8, y: 10 },
];
const DEFAULT_GEOM: Geom = { cx: 5, cy: 12, R: 13, xEntry: 0, xExit: 17.85, H: 10, run: 10 };

/**
 * The circular slip drawn to scale (equal aspect): the ground surface, the trial
 * circle through its centre, the sliding mass as vertical slices, and the two
 * factors of safety. A true circle only if x and y share one scale — so they do.
 */
export function SlopeSlicesSchematic({
  ground = DEFAULT_GROUND,
  circle = { cx: 5, cy: 12, R: 13 },
  slices = [],
  geom = DEFAULT_GEOM,
  fsFellenius = null,
  fsBishop = null,
  lengthUnit = "m",
  className,
}: {
  ground?: { x: number; y: number }[];
  circle?: { cx: number; cy: number; R: number };
  slices?: Slice[];
  geom?: Geom;
  fsFellenius?: number | null;
  fsBishop?: number | null;
  lengthUnit?: string;
  className?: string;
}) {
  const W = 460;
  const H = 320;
  const padL = 30;
  const padT = 40; // FS legend band
  const padB = 34;
  const padR = 16;
  const availW = W - padL - padR;
  const availH = H - padT - padB;

  const arcAt = (x: number) => {
    const d = circle.R * circle.R - (x - circle.cx) ** 2;
    return d > 0 ? circle.cy - Math.sqrt(d) : circle.cy;
  };

  // Physical bounding box over ground, the sliding span (incl. the lowest arc
  // point) and the circle centre, so the whole figure fits with a true aspect.
  const xs = [...ground.map((p) => p.x), geom.xEntry, geom.xExit, circle.cx];
  const arcSamples: number[] = [];
  for (let i = 0; i <= 40; i++) {
    const x = geom.xEntry + ((geom.xExit - geom.xEntry) * i) / 40;
    arcSamples.push(arcAt(x));
  }
  const ys = [...ground.map((p) => p.y), circle.cy, geom.H, ...arcSamples, 0];
  const xMin = Math.min(...xs);
  const xMax = Math.max(...xs);
  const yMin = Math.min(...ys);
  const yMax = Math.max(...ys);
  const spanX = Math.max(xMax - xMin, 1e-6);
  const spanY = Math.max(yMax - yMin, 1e-6);

  const s = Math.min(availW / spanX, availH / spanY); // one scale → true circle
  const drawW = spanX * s;
  const drawH = spanY * s;
  const offX = padL + (availW - drawW) / 2;
  const offY = padT + (availH - drawH) / 2;
  const X = (x: number) => offX + (x - xMin) * s;
  const Y = (y: number) => offY + (yMax - y) * s;

  // Ground surface polyline.
  const groundPath = ground
    .map((p, i) => `${i === 0 ? "M" : "L"}${X(p.x).toFixed(2)},${Y(p.y).toFixed(2)}`)
    .join(" ");

  // Slip arc from entry → exit as a sampled polyline (already true-scaled).
  const arcPath = arcSamples
    .map((ya, i) => {
      const x = geom.xEntry + ((geom.xExit - geom.xEntry) * i) / 40;
      return `${i === 0 ? "M" : "L"}${X(x).toFixed(2)},${Y(ya).toFixed(2)}`;
    })
    .join(" ");

  // Sliding mass = ground over the span, closed along the arc back to entry.
  const spanGround: { x: number; y: number }[] = [];
  for (let i = 0; i <= 40; i++) {
    const x = geom.xEntry + ((geom.xExit - geom.xEntry) * i) / 40;
    // ground height at x from the piecewise-linear ground polyline
    let gy = ground[ground.length - 1].y;
    for (let k = 0; k < ground.length - 1; k++) {
      const a = ground[k];
      const b = ground[k + 1];
      if (x >= a.x && x <= b.x) {
        gy = a.y + ((b.y - a.y) * (x - a.x)) / (b.x - a.x || 1);
        break;
      }
    }
    spanGround.push({ x, y: gy });
  }
  const massTop = spanGround.map((p) => `${X(p.x).toFixed(2)},${Y(p.y).toFixed(2)}`).join(" ");
  const massBot = arcSamples
    .map((ya, i) => {
      const x = geom.xExit - ((geom.xExit - geom.xEntry) * i) / 40;
      const yaRev = arcAt(x);
      void ya;
      return `${X(x).toFixed(2)},${Y(yaRev).toFixed(2)}`;
    })
    .join(" ");
  const massPath = `M${massTop} L${massBot} Z`;

  // Slice widths: uniform b across the sliding span.
  const b = slices.length > 0 ? (geom.xExit - geom.xEntry) / slices.length : 0;

  const fsMain = fsBishop ?? fsFellenius;

  return (
    <figure className={className}>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-auto w-full"
        role="img"
        aria-label={`Circular slip by the method of slices. Bishop FS = ${
          fsBishop != null ? fmtTick(fsBishop) : "n/a"
        }, Fellenius FS = ${fsFellenius != null ? fmtTick(fsFellenius) : "n/a"}.`}
      >
        {/* FS legend band */}
        <g>
          <text x={padL} y={16} fill="var(--text)" style={{ fontSize: 11, fontFamily: MONO, fontWeight: 600 }}>
            FS(Bishop) = {fsBishop != null ? fmtTick(fsBishop) : "—"}
          </text>
          <text x={padL} y={30} fill="var(--text-muted)" style={{ fontSize: 9, fontFamily: MONO }}>
            FS(Fellenius) = {fsFellenius != null ? fmtTick(fsFellenius) : "—"}
          </text>
          <text
            x={W - padR}
            y={16}
            textAnchor="end"
            fill={fsMain != null && fsMain < 1 ? "var(--danger, #ef4444)" : "var(--success, #22c55e)"}
            style={{ fontSize: 9.5, fontFamily: MONO }}
          >
            {fsMain != null ? (fsMain < 1 ? "unstable (FS < 1)" : "stable (FS ≥ 1)") : ""}
          </text>
        </g>

        {/* sliding mass fill */}
        <path d={massPath} fill="var(--accent)" fillOpacity={0.14} stroke="none" />

        {/* vertical slices */}
        {slices.map((sl, i) => {
          const topY = (() => {
            let gy = ground[ground.length - 1].y;
            for (let k = 0; k < ground.length - 1; k++) {
              const a = ground[k];
              const bb = ground[k + 1];
              if (sl.x >= a.x && sl.x <= bb.x) {
                gy = a.y + ((bb.y - a.y) * (sl.x - a.x)) / (bb.x - a.x || 1);
                break;
              }
            }
            return gy;
          })();
          const baseY = arcAt(sl.x);
          const x0 = X(sl.x - b / 2);
          const x1 = X(sl.x + b / 2);
          return (
            <rect
              key={`sl${i}`}
              x={Math.min(x0, x1)}
              y={Y(topY)}
              width={Math.abs(x1 - x0)}
              height={Math.max(0, Y(baseY) - Y(topY))}
              fill="none"
              stroke="var(--primary)"
              strokeWidth={0.5}
              strokeOpacity={0.6}
            />
          );
        })}

        {/* slip circle arc (the failure surface) */}
        <path d={arcPath} fill="none" stroke="var(--warning)" strokeWidth={2} strokeLinecap="round" />

        {/* ground surface */}
        <path d={groundPath} fill="none" stroke="var(--text)" strokeWidth={2} strokeLinejoin="round" />

        {/* circle centre + radii to the daylight points */}
        <g stroke="var(--text-faint)" strokeWidth={0.75} strokeDasharray="3 3">
          <line x1={X(circle.cx)} y1={Y(circle.cy)} x2={X(geom.xEntry)} y2={Y(arcAt(geom.xEntry))} />
          <line x1={X(circle.cx)} y1={Y(circle.cy)} x2={X(geom.xExit)} y2={Y(arcAt(geom.xExit))} />
        </g>
        <circle cx={X(circle.cx)} cy={Y(circle.cy)} r={2.5} fill="var(--text-muted)" />
        <text x={X(circle.cx) + 5} y={Y(circle.cy) - 4} fill="var(--text-muted)" style={{ fontSize: 8, fontFamily: MONO }}>
          O ({fmtTick(circle.cx)}, {fmtTick(circle.cy)}), R = {fmtTick(circle.R)} {lengthUnit}
        </text>

        {/* toe marker */}
        <text x={X(geom.xEntry)} y={Y(arcAt(geom.xEntry)) + 12} textAnchor="middle" fill="var(--text-faint)" style={{ fontSize: 8, fontFamily: MONO }}>
          toe
        </text>
      </svg>
    </figure>
  );
}
