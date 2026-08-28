/**
 * BrandLoader — OmniCiv's own loading animation for moments that might otherwise
 * look hung: a gradient "comet" arc (primary → accent) sweeping a soft track, a
 * radar ping, and a pulsing accent core. Theme-aware (drawn from CSS tokens) and
 * dependency-free. Honours `prefers-reduced-motion`: the ring still renders, it
 * just stops moving.
 */
export function BrandLoader({
  label,
  sublabel,
  size = 52,
  className = "",
}: {
  label?: string;
  sublabel?: string;
  size?: number;
  className?: string;
}) {
  return (
    <div className={`flex flex-col items-center justify-center gap-3.5 py-10 text-center ${className}`}>
      <span className="relative grid place-items-center" style={{ height: size, width: size }} aria-hidden>
        {/* soft radar ping */}
        <span
          className="absolute inline-flex h-full w-full rounded-full bg-primary/15 animate-ping motion-reduce:animate-none"
          style={{ animationDuration: "1.4s" }}
        />
        {/* track + sweeping gradient comet */}
        <svg
          viewBox="0 0 50 50"
          className="absolute h-full w-full animate-spin motion-reduce:animate-none"
          style={{ animationDuration: "0.9s" }}
        >
          <circle cx="25" cy="25" r="21" fill="none" stroke="var(--border)" strokeWidth="4" />
          <path
            d="M25 4 A21 21 0 0 1 46 25"
            fill="none"
            stroke="url(#omni-loader-grad)"
            strokeWidth="4"
            strokeLinecap="round"
          />
          <defs>
            <linearGradient id="omni-loader-grad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="var(--primary)" />
              <stop offset="100%" stopColor="var(--accent)" />
            </linearGradient>
          </defs>
        </svg>
        {/* pulsing core */}
        <span className="absolute h-2 w-2 rounded-full bg-accent animate-pulse motion-reduce:animate-none" />
      </span>
      {label ? <p className="text-sm font-medium">{label}</p> : null}
      {sublabel ? <p className="max-w-xs text-xs text-muted">{sublabel}</p> : null}
      <span className="sr-only" role="status">
        {label ?? "Loading"}
      </span>
    </div>
  );
}
