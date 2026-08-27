"use client";

import { Children, useState, type ReactNode } from "react";

/**
 * ProgressiveSteps — a thin client wrapper that reveals a derivation one step
 * at a time. Used only on the marketing landing page, where showing all of a
 * nine-step calculation at once buries the graph and makes the page scroll
 * forever; here the reader opens the next step when they want it, so the first
 * screenful stays short and the plot beside it is what draws the eye.
 *
 * The steps themselves are rendered on the SERVER (WorkedCalculation → Math →
 * KaTeX `renderToString`) and handed in as `children`. This wrapper only slices
 * which of those already-rendered nodes are shown — so KaTeX never ships to the
 * client, and revealing a step just mounts HTML the server already produced.
 * Every step is present in the payload, so nothing here hides content from
 * no-JS readers beyond the initial fold, and the full transcript is always one
 * "Copy steps" click away.
 */
export function ProgressiveSteps({
  children,
  initial = 1,
}: {
  children: ReactNode;
  initial?: number;
}) {
  const items = Children.toArray(children);
  const start = Math.min(Math.max(initial, 1), items.length);
  const [shown, setShown] = useState(start);
  const hasMore = shown < items.length;
  // You can step/compact back down whenever more than the initial fold is open.
  const canBack = shown > start;

  return (
    <div>
      {/* Same <ol> shell as the non-progressive path, so the step rail, the
          connecting line and spacing look identical. The connector under the
          last visible step is server-rendered (it isn't the overall-last step),
          so a line naturally trails down toward the reveal control. */}
      <ol className="relative space-y-3">{items.slice(0, shown)}</ol>

      {hasMore || canBack ? (
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 pl-9">
          {hasMore ? (
            <>
              <button
                type="button"
                onClick={() => setShown((s) => Math.min(s + 1, items.length))}
                className="btn btn-soft h-8 text-xs"
              >
                Show next step
                <span className="mono text-faint">
                  {shown} / {items.length}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setShown(items.length)}
                className="text-xs font-medium text-primary hover:underline"
              >
                Show all {items.length} steps
              </button>
            </>
          ) : (
            <span className="text-xs text-faint">
              All {items.length} steps shown
            </span>
          )}

          {/* Go back — one step at a time, or compact the whole thing back to
              the initial fold. Present whenever you're past that fold. */}
          {canBack ? (
            <>
              <button
                type="button"
                onClick={() => setShown((s) => Math.max(s - 1, start))}
                className="text-xs font-medium text-muted hover:underline"
              >
                Step back
              </button>
              <button
                type="button"
                onClick={() => setShown(start)}
                className="text-xs font-medium text-muted hover:underline"
              >
                Collapse
              </button>
            </>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
