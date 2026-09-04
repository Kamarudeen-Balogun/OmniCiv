/**
 * ChannelSection — a dependency-free SVG of an open-channel cross section
 * carrying uniform flow (module hyd.manning). For the trapezoidal family it
 * draws the walls (bottom width b, side slope z); for a circular pipe it draws
 * the bore and the part-full water segment to the normal depth y. Either way it
 * shades the water body, highlights the wetted perimeter, and annotates the
 * derived hydraulic quantities (area A, wetted perimeter P, hydraulic radius R)
 * plus the Froude number and the flow regime it implies.
 *
 * Pure presentation of engine output — every number is solved in Python. Defaults
 * render the golden trapezoid (b = 6, y = 2, z = 2 → Q = 30.72 m³/s, Fr = 0.41,
 * subcritical).
 */
export function ChannelSection({
  shape = "trapezoidal",
  b = 6,
  y = 2,
  sideSlope = 2,
  diameter,
  topWidth = 14,
  area = 20,
  wettedPerimeter = 14.944,
  hydraulicRadius = 1.338,
  froude = 0.41,
  regime = "subcritical",
  lengthUnit = "m",
  className,
}: {
  shape?: string;
  b?: number;
  y?: number;
  sideSlope?: number;
  diameter?: number;
  topWidth?: number;
  area?: number;
  wettedPerimeter?: number;
  hydraulicRadius?: number;
  froude?: number;
  regime?: string;
  lengthUnit?: string;
  className?: string;
}) {
  const W = 360;
  const H = 250;
  const mono = { fontSize: 8.5, fontFamily: "JetBrains Mono, monospace" } as const;
  const regimeColor = regime === "supercritical" ? "var(--accent)" : "var(--primary)";

  // ── Circular pipe running part-full ─────────────────────────────────────────
  if (shape === "circular" && diameter && diameter > 0) {
    const D = diameter;
    const padTop = 28;
    const padBot = 40;
    const r = Math.max((Math.min(W - 120, H - padTop - padBot) / 2) * 0.98, 1);
    const cx = W / 2;
    const cyc = padTop + r; // circle centre (screen y)
    const invertY = cyc + r; // pipe invert (lowest point)
    const frac = Math.max(0, Math.min(1, y / D)); // fractional fill y/D
    const offset = r * (1 - 2 * frac); // surface offset below centre (px)
    const surfY = cyc + offset;
    const halfChord = Math.sqrt(Math.max(r * r - offset * offset, 0));
    const surfL = cx - halfChord;
    const surfR = cx + halfChord;
    // Clip the filled bore to the band below the free surface → the water segment.
    // Id is derived from the geometry so multiple figures on a page never clash.
    const uid = `mnw-${Math.round(D * 1000)}-${Math.round(y * 1000)}`;

    return (
      <figure className={className}>
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="h-auto w-full"
          role="img"
          aria-label={`Circular pipe running part-full: diameter D = ${D} ${lengthUnit}, depth y = ${y.toFixed(3)} ${lengthUnit}, area A = ${area.toFixed(3)} ${lengthUnit}², Froude ${froude.toFixed(2)} (${regime})`}
        >
          <defs>
            <clipPath id={uid}>
              <rect x={0} y={surfY} width={W} height={H - surfY} />
            </clipPath>
          </defs>

          {/* water segment: the bore filled, clipped to below the free surface */}
          <circle cx={cx} cy={cyc} r={r} fill="var(--primary)" fillOpacity={0.18} clipPath={`url(#${uid})`} />
          {/* pipe wall (full bore) */}
          <circle cx={cx} cy={cyc} r={r} fill="none" stroke="var(--border-strong)" strokeWidth={1.5} />
          {/* wetted perimeter: the bore arc below the surface (heavy) */}
          <circle cx={cx} cy={cyc} r={r} fill="none" stroke="var(--primary)" strokeWidth={2} clipPath={`url(#${uid})`} />
          {/* free surface (chord at the normal depth) */}
          <line x1={surfL} y1={surfY} x2={surfR} y2={surfY} stroke="var(--accent)" strokeWidth={1.4} />

          {/* depth y — centreline from surface down to the invert */}
          <line x1={cx} y1={surfY} x2={cx} y2={invertY} stroke="var(--text-faint)" strokeWidth={1} strokeDasharray="4 3" />
          <text x={cx + 5} y={(surfY + invertY) / 2} fill="var(--text-muted)" style={mono}>
            y = {y.toFixed(3)} {lengthUnit}
          </text>

          {/* diameter D — vertical dimension on the left */}
          {(() => {
            const xDim = cx - r - 12;
            return (
              <>
                <line x1={xDim} y1={cyc - r} x2={xDim} y2={cyc + r} stroke="var(--text-faint)" strokeWidth={1} />
                <line x1={xDim - 3} y1={cyc - r} x2={xDim + 3} y2={cyc - r} stroke="var(--text-faint)" strokeWidth={1} />
                <line x1={xDim - 3} y1={cyc + r} x2={xDim + 3} y2={cyc + r} stroke="var(--text-faint)" strokeWidth={1} />
                <text x={xDim - 4} y={cyc} textAnchor="end" fill="var(--text-muted)" style={mono}>
                  D = {D} {lengthUnit}
                </text>
              </>
            );
          })()}

          {/* top width T — above the free surface */}
          {halfChord > 4 && (
            <>
              <line x1={surfL} y1={surfY - 10} x2={surfR} y2={surfY - 10} stroke="var(--text-faint)" strokeWidth={1} />
              <text x={cx} y={surfY - 13} textAnchor="middle" fill="var(--text-muted)" style={mono}>
                T = {topWidth.toFixed(3)} {lengthUnit}
              </text>
            </>
          )}

          {/* derived hydraulic quantities */}
          <text x={10} y={16} fill="var(--text-muted)" style={mono}>
            A = {area.toFixed(3)} {lengthUnit}²
          </text>
          <text x={W - 10} y={16} textAnchor="end" fill="var(--text-muted)" style={mono}>
            P = {wettedPerimeter.toFixed(3)} {lengthUnit}
          </text>
          <text x={10} y={H - 6} fill="var(--text-muted)" style={mono}>
            R = A/P = {hydraulicRadius.toFixed(3)} {lengthUnit}
          </text>
          <text x={W - 10} y={H - 6} textAnchor="end" fill={regimeColor} style={mono}>
            Fr = {froude.toFixed(2)} · {regime}
          </text>
        </svg>
      </figure>
    );
  }

  // ── Trapezoidal family (trapezoidal / rectangular z=0 / triangular b=0) ──────
  // top sits a freeboard above the water so the section reads as an open channel.
  const freeboard = Math.max(y * 0.35, 0.4);
  const wallTopWidth = topWidth + 2 * sideSlope * freeboard;
  const worldW = Math.max(wallTopWidth * 1.12, 1);
  const worldH = Math.max((y + freeboard) * 1.15, 1);

  const padX = 46;
  const padTop = 26;
  const padBot = 44;
  const sx = (W - 2 * padX) / worldW; // px per length-unit, x
  const sy = (H - padTop - padBot) / worldH; // px per length-unit, y

  const cx = W / 2;
  const bedY = padTop + (y + freeboard) * sy; // channel invert (lowest point)
  const surfY = bedY - y * sy; // water free surface
  const wallTopY = bedY - (y + freeboard) * sy;

  const half = (w: number) => (w / 2) * sx;

  // Section vertices (symmetric about the centreline).
  const bedL = cx - half(b);
  const bedR = cx + half(b);
  const surfL = cx - half(topWidth);
  const surfR = cx + half(topWidth);
  const wallL = cx - half(wallTopWidth);
  const wallR = cx + half(wallTopWidth);

  // Water polygon: free surface → down the two side slopes → across the bed.
  const water = `${surfL},${surfY} ${surfR},${surfY} ${bedR},${bedY} ${bedL},${bedY}`;
  // Channel walls (open top): left wall top → bed → right wall top.
  const walls = `${wallL},${wallTopY} ${bedL},${bedY} ${bedR},${bedY} ${wallR},${wallTopY}`;

  return (
    <figure className={className}>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-auto w-full"
        role="img"
        aria-label={`Trapezoidal channel section: depth y = ${y} ${lengthUnit}, area A = ${area.toFixed(2)} ${lengthUnit}², Froude ${froude.toFixed(2)} (${regime})`}
      >
        {/* water body */}
        <polygon points={water} fill="var(--primary)" fillOpacity={0.18} />
        {/* wetted perimeter (bed + two side slopes) — the boundary that resists flow */}
        <polyline
          points={`${surfL},${surfY} ${bedL},${bedY} ${bedR},${bedY} ${surfR},${surfY}`}
          fill="none"
          stroke="var(--primary)"
          strokeWidth={2}
        />
        {/* channel walls */}
        <polyline points={walls} fill="none" stroke="var(--border-strong)" strokeWidth={1.5} />
        {/* free surface line */}
        <line x1={surfL} y1={surfY} x2={surfR} y2={surfY} stroke="var(--accent)" strokeWidth={1.4} />
        {/* free-surface ticks (water-level marker) */}
        <path
          d={`M ${surfR - 10} ${surfY - 5} l 5 5 l -5 5`}
          fill="none"
          stroke="var(--accent)"
          strokeWidth={1}
          opacity={0.7}
        />

        {/* depth y (centreline dimension) */}
        <line x1={cx} y1={surfY} x2={cx} y2={bedY} stroke="var(--text-faint)" strokeWidth={1} strokeDasharray="4 3" />
        <text x={cx + 5} y={(surfY + bedY) / 2} fill="var(--text-muted)" style={mono}>
          y = {y} {lengthUnit}
        </text>

        {/* top width T (above the surface) */}
        <line x1={surfL} y1={surfY - 12} x2={surfR} y2={surfY - 12} stroke="var(--text-faint)" strokeWidth={1} />
        <line x1={surfL} y1={surfY - 15} x2={surfL} y2={surfY - 9} stroke="var(--text-faint)" strokeWidth={1} />
        <line x1={surfR} y1={surfY - 15} x2={surfR} y2={surfY - 9} stroke="var(--text-faint)" strokeWidth={1} />
        <text x={cx} y={surfY - 15} textAnchor="middle" fill="var(--text-muted)" style={mono}>
          T = {topWidth} {lengthUnit}
        </text>

        {/* bottom width b (below the bed) */}
        <line x1={bedL} y1={bedY + 12} x2={bedR} y2={bedY + 12} stroke="var(--text-faint)" strokeWidth={1} />
        <line x1={bedL} y1={bedY + 9} x2={bedL} y2={bedY + 15} stroke="var(--text-faint)" strokeWidth={1} />
        <line x1={bedR} y1={bedY + 9} x2={bedR} y2={bedY + 15} stroke="var(--text-faint)" strokeWidth={1} />
        <text x={cx} y={bedY + 22} textAnchor="middle" fill="var(--text-muted)" style={mono}>
          b = {b} {lengthUnit}
        </text>

        {/* side-slope label (1 V : z H) on the right batter */}
        <text
          x={(bedR + surfR) / 2 + 8}
          y={(bedY + surfY) / 2}
          fill="var(--text-faint)"
          style={mono}
        >
          1:{sideSlope}
        </text>

        {/* derived hydraulic quantities */}
        <text x={10} y={16} fill="var(--text-muted)" style={mono}>
          A = {area.toFixed(2)} {lengthUnit}²
        </text>
        <text x={W - 10} y={16} textAnchor="end" fill="var(--text-muted)" style={mono}>
          P = {wettedPerimeter.toFixed(2)} {lengthUnit}
        </text>
        <text x={10} y={H - 6} fill="var(--text-muted)" style={mono}>
          R = A/P = {hydraulicRadius.toFixed(3)} {lengthUnit}
        </text>
        <text x={W - 10} y={H - 6} textAnchor="end" fill={regimeColor} style={mono}>
          Fr = {froude.toFixed(2)} · {regime}
        </text>
      </svg>
    </figure>
  );
}
