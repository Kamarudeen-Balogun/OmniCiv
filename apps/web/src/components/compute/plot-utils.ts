/**
 * plot-utils — shared scaling helpers so every compute figure ticks the same
 * legible way: axes start at a clean 0 origin and step by round "nice" numbers
 * (1, 2, 2.5, 5 × 10ⁿ), so a reader can see at a glance how the range was chosen
 * and cross-check a value off the gridlines. Pure maths, no DOM.
 */

/** The smallest "nice" number (1, 2, 2.5, 5 × 10ⁿ) that is ≥ `rough`. */
export function niceStep(rough: number): number {
  if (!(rough > 0)) return 1;
  const pow = Math.pow(10, Math.floor(Math.log10(rough)));
  const f = rough / pow;
  const nice = f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10;
  return nice * pow;
}

export type Axis = { max: number; step: number; ticks: number[] };

/**
 * Build an axis from 0 to a nice ceiling ≥ `dataMax`, aiming for ~`target`
 * intervals of a round size. Returns the rounded axis top, the step, and every
 * tick value (0 … top inclusive). The data always fits below the top.
 */
export function niceAxis(dataMax: number, target = 5): Axis {
  const safe = dataMax > 0 ? dataMax : 1;
  const step = niceStep(safe / Math.max(1, target));
  const max = Math.ceil(safe / step - 1e-9) * step;
  const ticks: number[] = [];
  for (let i = 0; i <= target * 4; i++) {
    const v = Number((i * step).toPrecision(12));
    ticks.push(v);
    if (v >= max - step * 1e-6) break;
  }
  return { max, step, ticks };
}

/** Format a tick value compactly: integers bare, otherwise trimmed decimals. */
export function fmtTick(v: number): string {
  if (Number.isInteger(v)) return String(v);
  return Number(v.toFixed(2)).toString();
}
