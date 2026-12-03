/**
 * modal-dismiss — the "tap outside the sheet closes the modal" decision,
 * kept pure so the smoke can call it with fake nodes instead of only
 * asserting on source text.
 *
 * Why this exists (Learn rewards modal, live 2026-12-03): the modal used
 * to close only when the tap hit the backdrop element itself
 * (`e.target === e.currentTarget` on the container). Taps above the sheet
 * and at the sides closed it; two taps BELOW the sheet did not. The
 * backdrop provably covers that strip — it is `fixed inset-0 z-[120]`,
 * above the TabBar (`z-30`) in the same root stacking context, with no
 * intervening stacking context on any ancestor — so the nav cannot be
 * eating the taps. What the bottom strip IS is the overlap of the page's
 * fixed bottom nav and the Android browser's bottom gesture/toolbar zone:
 * a tap aimed there is unreliable and can land where no page element
 * receives it at all. A close that depends on hit-testing the backdrop
 * element is therefore fragile exactly there. This helper lets the modal
 * close on ANY pointerdown whose target is not inside the sheet, via a
 * window-level capture listener — it does not depend on which element is
 * topmost at the tap point.
 *
 * Round 6 (2026-12-03): the below-sheet band no longer exists — the
 * sheet is bottom-flush, so no tap can land in the dead zone the
 * gesture bar used to swallow. The helper stays: it still closes the
 * modal on any outside tap (side/top backdrop, toast, hidden nav area),
 * which is exactly the area where taps provably reach the page.
 *
 * The target check is structural (`nodeType` is a number), not
 * `instanceof Node`, so the function stays callable in node (smoke) and
 * during server rendering, where the `Node` global does not exist.
 */
export function isOutsideTap(
  sheet: { contains: (node: Node | null) => boolean } | null,
  target: unknown,
): boolean {
  // No sheet mounted yet: never close on a stray event.
  if (!sheet) return false;
  // Only real DOM nodes can be inside the sheet. Anything else (window,
  // null, a stray string) never closes the modal.
  if (target == null || typeof (target as { nodeType?: unknown }).nodeType !== "number") {
    return false;
  }
  return !sheet.contains(target as Node);
}
