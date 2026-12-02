/**
 * Small text helpers shared by pages — kept pure so the smoke test can
 * exercise them without rendering anything.
 */

/** "1 Report" / "2 Reports": the singular only when the count is exactly 1. */
export function plural(n: number, one: string, many: string): string {
  return n === 1 ? one : many;
}
