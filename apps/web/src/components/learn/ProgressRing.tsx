/**
 * ProgressRing — a compact circular progress indicator (SVG, theme-aware).
 * Pure/SSR-safe; used across Learn mode to show course completion at a glance.
 */
export function ProgressRing({
  pct,
  size = 44,
  stroke = 4,
  tone = "primary",
  label,
}: {
  pct: number;
  size?: number;
  stroke?: number;
  tone?: "primary" | "accent";
  label?: string;
}) {
  const clamped = Math.max(0, Math.min(100, pct));
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const dash = (clamped / 100) * circ;
  const color = tone === "accent" ? "var(--accent)" : "var(--primary)";

  return (
    <span className="relative inline-grid shrink-0 place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--surface-3)" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${dash.toFixed(2)} ${circ.toFixed(2)}`}
          style={{ transition: "stroke-dasharray 400ms var(--ease)" }}
        />
      </svg>
      <span className="mono absolute text-[0.62rem] font-semibold" style={{ color }}>
        {label ?? `${Math.round(clamped)}%`}
      </span>
    </span>
  );
}
