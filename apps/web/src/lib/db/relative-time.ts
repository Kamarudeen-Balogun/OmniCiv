/**
 * Turn a stored timestamptz into the short "updated" label the UI shows
 * ("just now", "2h ago", "3d ago"). The database keeps the real, honest
 * timestamp; this only formats it. Dependency-free and client-safe (no
 * `server-only`) so both server reads and client components can use it.
 *
 * Right after a seed everything is genuinely "just now" — that is truthful,
 * not fabricated, which is exactly why we derive the label instead of storing
 * a made-up string like "2 months ago".
 */
export function relativeTime(input: string | number | Date | null | undefined): string {
  if (input === null || input === undefined) return "just now";
  const then = input instanceof Date ? input.getTime() : new Date(input).getTime();
  if (Number.isNaN(then)) return "just now";

  const diffMs = Date.now() - then;
  if (diffMs < 0) return "just now"; // clock skew — never show a negative age

  const sec = Math.round(diffMs / 1000);
  if (sec < 45) return "just now";
  const min = Math.round(sec / 60);
  if (min < 60) return `${min}m ago`;
  const hr = Math.round(min / 60);
  if (hr < 24) return `${hr}h ago`;
  const day = Math.round(hr / 24);
  if (day === 1) return "yesterday";
  if (day < 7) return `${day}d ago`;
  const wk = Math.round(day / 7);
  if (wk < 5) return `${wk}w ago`;
  const mo = Math.round(day / 30);
  if (mo < 12) return `${mo}mo ago`;
  const yr = Math.round(day / 365);
  return `${yr}y ago`;
}
