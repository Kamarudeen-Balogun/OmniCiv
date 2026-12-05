/**
 * Quote click (user, 2026-12-04): tapping the quote threaded above a
 * bubble — or the quoted chip above the composer — jumps to the quoted
 * turn so the user can see what was quoted in context.
 *
 * The mechanism is a stable DOM anchor per turn: every turn's wrapper
 * carries `id="chat-turn-<turn id>"` (the id comes from the thread
 * record, so the anchor survives reload), and the jump scrolls that
 * element into view inside the page's scroll container. The sticky
 * top bar (56px app header + ~57px chat title bar) is cleared with
 * `scroll-mt-32` on the wrapper, so the jumped-to turn lands below
 * it on a phone instead of under it.
 *
 * A quote whose target turn is not in the loaded thread (e.g. quoted
 * in another thread before switching) fails gracefully: the lookup
 * finds nothing, nothing scrolls, nothing throws.
 *
 * Pure functions, no React: the node smoke drives them against a fake
 * document and proves the scroll + the graceful miss without a
 * browser. The component owns the highlight state (see ChatThread).
 */

/** The DOM id of a turn's wrapper — the single source of truth, used
 *  by both the render and the jump. */
export function turnAnchorId(turnId: string): string {
  return `chat-turn-${turnId}`;
}

/** The only document surface the jump needs — structural, so the
 *  smoke can hand it a fake. The option type is the DOM's own
 *  ScrollIntoViewOptions, so a real Document satisfies it. */
export type JumpableDocument = {
  getElementById(id: string): {
    scrollIntoView(options?: ScrollIntoViewOptions): void;
  } | null;
};

/**
 * Scroll the quoted turn into view. Returns true when the target was
 * found and scrolled, false when it is not in this thread — no jump,
 * no error.
 */
export function jumpToTurnInDocument(
  doc: JumpableDocument,
  turnId: string,
): boolean {
  const el = doc.getElementById(turnAnchorId(turnId));
  if (!el) return false;
  el.scrollIntoView({ behavior: "smooth", block: "start" });
  return true;
}
