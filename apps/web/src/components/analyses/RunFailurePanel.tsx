import { Icon } from "@/components/ui/Icon";

/**
 * RunFailurePanel — the honest "Analysis didn't run" card on the wizard's
 * Run step (NewAnalysisWizard.tsx).
 *
 * Two cases share it, and the distinction matters:
 *
 *   1. The engine could not be reached / did not answer (`unavailable`):
 *      the message says so and the helper offers a rerun or a worked example.
 *   2. A REFUSAL — the engine answered but refused these inputs (status
 *      `anomaly` with NO results, e.g. a cavitating pump duty, a Y ≥ 1
 *      signal plan). The message is the failed check's own teaching detail
 *      (what failed and what to change), front and centre — and NO computed
 *      parameter or step is shown anywhere on the refused result. A refused
 *      run shows no computed numbers, full stop: the parameters/steps the
 *      engine computed on the way to the refusal point are never rendered
 *      as results. The caller passes the teaching detail as `message` and
 *      no `detail`; the worked example stays behind its opt-in toggle and
 *      is labelled as a bundled reference, never the user's result.
 *
 * Kept as its own component (rather than inline JSX in the wizard) so the
 * round-3 smoke can render it directly and prove a refused pump run shows
 * the teaching detail and no H / P_w / P anywhere.
 */
export function RunFailurePanel({
  message,
  detail,
  helper,
  loading,
  onRerun,
  showExample,
  onToggleExample,
  onEditInputs,
}: {
  /** The headline reason — for a refusal, the failed check's teaching detail. */
  message: string;
  /** Optional collapsible technical detail (engine-unavailable only). */
  detail?: string | null;
  /** The small line under the message (inputs unchanged + what to do next). */
  helper: string;
  loading: boolean;
  onRerun: () => void;
  showExample: boolean;
  onToggleExample: () => void;
  onEditInputs: () => void;
}) {
  return (
    <div className="rounded-lg border border-danger bg-danger-soft/50 p-4">
      <div className="flex items-start gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-danger-soft text-danger">
          <Icon name="x" size={20} />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-base font-semibold text-text">Analysis didn&apos;t run</h2>
          <p className="mt-1 text-sm text-muted">{message}</p>
          {detail ? (
            <details className="mt-2">
              <summary className="cursor-pointer text-xs font-medium text-faint hover:text-muted">
                Technical detail
              </summary>
              <pre className="mono mt-1 max-h-40 overflow-auto whitespace-pre-wrap break-words rounded-md bg-surface-2 p-2 text-[0.7rem] leading-relaxed text-muted">
                {detail}
              </pre>
            </details>
          ) : null}
          <p className="mt-2 text-xs text-faint">{helper}</p>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" onClick={onRerun} disabled={loading} className="btn btn-primary h-10">
          <Icon name="refresh" size={16} className={loading ? "animate-spin" : ""} />
          {loading ? "Rerunning…" : "Rerun analysis"}
        </button>
        <button type="button" onClick={onToggleExample} className="btn btn-soft h-10">
          <Icon name="book" size={16} />
          {showExample ? "Hide worked example" : "View a worked example"}
        </button>
        <button type="button" onClick={onEditInputs} className="btn btn-ghost h-10">
          Edit inputs
        </button>
      </div>
    </div>
  );
}
