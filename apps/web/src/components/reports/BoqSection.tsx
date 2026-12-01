import Link from "next/link";
import type { Route } from "next";
import { formatMoney, formatQty, type BoqResolved } from "@/lib/compute/boq";

/**
 * BoqSection — the read-only bill table, used on the report detail page and
 * the public share page alike (same render, same numbers, never drift).
 *
 * What it shows, and why:
 *  - Every amount is quantity × rate, re-derived at render from the live
 *    engine value — the table IS the arithmetic check, and the total is the
 *    sum of the lines. Nothing here is a stored amount.
 *  - A line whose source analysis was re-run shows the new quantity with its
 *    old value ("was X") — the move is visible, never silent.
 *  - A line whose source analysis was deleted keeps its frozen snapshot,
 *    marked as frozen — the bill stays complete, and the freeze is honest.
 *  - A cheaper option is shown only when a what-if variant of the source
 *    analysis has a smaller value for the same result AND passed every
 *    engine check — the engine re-verified the design still passes.
 *  - `projectSlug` is passed on the workspace detail page so a cheaper
 *    option links to its variant analysis; the public page omits it and
 *    shows no links.
 */
export function BoqSection({
  boq,
  projectSlug,
}: {
  boq: BoqResolved;
  projectSlug?: string;
}) {
  const { currency, lines, total } = boq;
  return (
    <div className="space-y-3">
      {lines.length === 0 ? (
        <p className="text-sm text-muted">
          No lines yet — add a line priced from a saved analysis.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] border-collapse text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs text-faint">
                <th className="py-2 pr-2 font-medium">#</th>
                <th className="py-2 pr-2 font-medium">Description</th>
                <th className="py-2 pr-2 text-right font-medium">Quantity</th>
                <th className="py-2 pr-2 text-right font-medium">Rate</th>
                <th className="py-2 text-right font-medium">Amount</th>
              </tr>
            </thead>
            <tbody>
              {lines.map((line, i) => {
                const unit = line.currentUnit ?? line.quantityUnit;
                const qty = line.currentValue ?? line.quantityValue;
                // The description defaults to the result's own label when
                // the line is added, and quantityLabel IS that label — so
                // printing both reads the same words twice ("Left reaction
                // Left reaction"). Show the label only when it adds
                // information; the frozen / re-run note always shows.
                const subParts = [
                  line.quantityLabel !== line.description ? line.quantityLabel : null,
                  line.currentValue === null
                    ? "source analysis deleted — quantity frozen"
                    : line.changed
                      ? `was ${formatQty(line.quantityValue, line.quantityUnit)} — source re-run`
                      : null,
                ].filter((p): p is string => p !== null);
                return (
                  <tr key={line.id} className="border-b border-border/60 align-top">
                    <td className="mono py-2 pr-2 text-faint">{i + 1}</td>
                    <td className="py-2 pr-2">
                      <span className="font-medium">{line.description}</span>
                      {subParts.length > 0 ? (
                        <span className="block text-xs text-faint">{subParts.join(" · ")}</span>
                      ) : null}
                      {line.cheaper ? (
                        <span className="mt-1 block text-xs text-muted">
                          Cheaper option: {line.cheaper.variantLabel} —{" "}
                          {formatQty(line.cheaper.quantityValue, line.cheaper.quantityUnit)},
                          saves {formatMoney(line.cheaper.saving, currency)} at this rate.
                          The variant passed all engine checks.
                          {projectSlug ? (
                            <>
                              {" "}
                              <Link
                                href={
                                  `/projects/${projectSlug}/analyses/${line.cheaper.variantSlug}` as Route
                                }
                                className="text-accent hover:underline"
                              >
                                View variant
                              </Link>
                            </>
                          ) : null}
                        </span>
                      ) : null}
                    </td>
                    <td className="mono py-2 pr-2 text-right">{formatQty(qty, unit)}</td>
                    <td className="mono py-2 pr-2 text-right">
                      {formatMoney(line.rate, currency)}
                      {unit ? ` / ${unit}` : ""}
                    </td>
                    <td className="mono py-2 text-right font-medium">
                      {formatMoney(line.amount, currency)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr>
                <td colSpan={4} className="py-2 pr-2 text-right text-sm font-medium">
                  Total
                </td>
                <td className="mono py-2 text-right text-sm font-semibold">
                  {formatMoney(total, currency)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}
      <p className="text-xs leading-relaxed text-muted">
        Every amount is quantity × rate, re-derived from the engine values above; the total is
        the sum of the lines. Quantities come from the saved analyses — rates are entered by the
        author, and there is no price database behind this bill.
      </p>
      {boq.frozenCount > 0 ? (
        <p className="text-xs leading-relaxed text-muted">
          {boq.frozenCount} {boq.frozenCount === 1 ? "line" : "lines"} use a frozen quantity —
          the source analysis was deleted, so the last saved value stands.
        </p>
      ) : null}
    </div>
  );
}
