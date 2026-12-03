/**
 * PileGroupPlan — the pile group in plan (geotech.pile_group): the
 * rows × columns grid of piles at their spacing, with the dashed
 * block-failure rectangle (B_x × B_y) around the outside of the
 * outer piles and the dimensions s, D, B_x, B_y labelled. Drawn
 * from the plot payload only.
 */
const MONO = "JetBrains Mono, monospace";

export function PileGroupPlan({
  rows = 0,
  cols = 0,
  n = 0,
  spacing = 0,
  D = 0,
  Bx = 0,
  By = 0,
  QuGroup = 0,
  governs = "individual",
  className,
}: {
  rows?: number;
  cols?: number;
  n?: number;
  spacing?: number;
  D?: number;
  Bx?: number;
  By?: number;
  QuGroup?: number;
  governs?: string;
  className?: string;
}) {
  const W = 460;
  const H = 360;
  if (!(rows > 0) || !(cols > 0) || !(spacing > 0) || !(D > 0) || !(Bx > 0) || !(By > 0)) {
    return <p className="text-sm text-muted">No pile group in this result.</p>;
  }
  // Plan fits 300 × 220 px; one scale for both directions.
  const scale = Math.min(300 / Bx, 220 / By);
  const planW = Bx * scale;
  const planH = By * scale;
  const x0 = (W - planW) / 2;
  const y0 = 70 + (220 - planH) / 2;
  const xOf = (x: number) => x0 + x * scale;
  const yOf = (y: number) => y0 + y * scale;
  // Pile centres run 0..(cols-1)*s in x and 0..(rows-1)*s in y,
  // centred inside the block (the block extends D/2 past the outer
  // centres on every side).
  const offX = (Bx - (cols - 1) * spacing) / 2;
  const offY = (By - (rows - 1) * spacing) / 2;
  const r = Math.max((D / 2) * scale, 4);
  const centres: { x: number; y: number }[] = [];
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      centres.push({ x: offX + col * spacing, y: offY + row * spacing });
    }
  }
  const ariaLabel =
    `Pile group plan: ${rows} rows by ${cols} columns, ${n} piles of ${D} m diameter at ${spacing} m spacing; ` +
    `block ${Bx} by ${By} m; group capacity ${QuGroup} kN, governed by ${governs} failure.`;

  return (
    <figure className={className}>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={ariaLabel}>
        <text x={230} y={26} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 11, fontFamily: MONO }}>
          Pile group plan — {rows} × {cols} at {spacing} m
        </text>
        {/* block rectangle */}
        <rect x={xOf(0)} y={yOf(0)} width={planW} height={planH} fill="rgb(214,69,69)" fillOpacity={0.06} stroke="rgb(214,69,69)" strokeWidth={1.5} strokeDasharray="8 5" />
        <text x={xOf(Bx) + 8} y={yOf(0) + 12} fill="rgb(214,69,69)" style={{ fontSize: 10, fontFamily: MONO }}>
          block {Bx} × {By} m
        </text>
        {/* piles */}
        {centres.map((c, i) => (
          <circle key={i} cx={xOf(c.x)} cy={yOf(c.y)} r={r} fill="var(--accent)" fillOpacity={0.5} stroke="var(--border-strong)" strokeWidth={1.5} />
        ))}
        {/* spacing dimension (first row) */}
        {cols > 1 ? (
          <g>
            <line x1={xOf(offX)} y1={yOf(0) - 14} x2={xOf(offX + spacing)} y2={yOf(0) - 14} stroke="var(--text-muted)" strokeWidth={1} />
            <text x={xOf(offX + spacing / 2)} y={yOf(0) - 20} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
              s = {spacing} m
            </text>
          </g>
        ) : null}
        {/* diameter label */}
        <text x={xOf(offX)} y={yOf(offY) - r - 8} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          D = {D} m
        </text>
        {/* B_x / B_y dimensions */}
        <line x1={xOf(0)} y1={yOf(By) + 18} x2={xOf(Bx)} y2={yOf(By) + 18} stroke="var(--text-muted)" strokeWidth={1} />
        <text x={xOf(Bx / 2)} y={yOf(By) + 34} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          B_x = {Bx} m
        </text>
        <line x1={xOf(Bx) + 18} y1={yOf(0)} x2={xOf(Bx) + 18} y2={yOf(By)} stroke="var(--text-muted)" strokeWidth={1} />
        <text x={xOf(Bx) + 24} y={yOf(By / 2)} fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          B_y = {By} m
        </text>
        <text x={230} y={340} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 11, fontFamily: MONO }}>
          {n} piles · Q_u,group = {QuGroup} kN — {governs} failure governs
        </text>
      </svg>
    </figure>
  );
}
