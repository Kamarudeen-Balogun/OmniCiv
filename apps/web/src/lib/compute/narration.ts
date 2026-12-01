/**
 * Narration display helpers — pure functions over the orchestrator's text.
 * Kept free of React so the smoke test can exercise them directly.
 */

/**
 * Drop repeat inline citations — the orchestrator repeats the same bracket
 * citation after almost every clause ("[Static equilibrium (ΣFy = 0,
 * ΣM = 0)]" on every sentence, 2026-12-01). Display-side only: the first
 * occurrence of each distinct bracket group is kept, later identical ones
 * are removed and the leftover double spaces cleaned up. Distinct
 * citations are untouched. The deeper fix belongs in the orchestrator
 * prompt; this keeps the card readable until then.
 */
export function dedupeCitations(text: string): string {
  const seen = new Set<string>();
  return text
    .replace(/\[[^\]\n]{1,120}\]/g, (m) => {
      if (seen.has(m)) return "";
      seen.add(m);
      return m;
    })
    .replace(/ {2,}/g, " ")
    .replace(/ ([,.!?;:])/g, "$1")
    .trim();
}
