"use client";

import { useEngineStatus, WAKE_WINDOW_S } from "./useEngineStatus";
import { Icon } from "@/components/ui/Icon";

// The run-failure experience when the compute engine is asleep (Render free-tier
// cold start). Instead of a dead "couldn't reach the engine" wall, we auto-fire
// a wake, show a live countdown while the container boots, and rerun the user's
// analysis automatically the moment it answers. Nothing is fabricated — no
// result is shown until the engine actually computes the entered inputs
// ([[honest-compute-failure-state]]). A subtle "open engine directly" link keeps
// the mechanism transparent.
export function EngineWakePanel({
  message,
  detail,
  rerunning,
  onRerun,
  onEditInputs,
  onToggleExample,
  showingExample,
}: {
  message: string;
  detail?: string;
  rerunning: boolean;
  onRerun: () => void;
  onEditInputs: () => void;
  onToggleExample: () => void;
  showingExample: boolean;
}) {
  // Auto-wake on mount; rerun the analysis automatically once the engine is up.
  const { state, countdown, directUrl, reason, wake } = useEngineStatus({
    autoWake: true,
    onOnline: onRerun,
  });

  const timedOut = state === "offline";
  const online = state === "online";
  const unreachable = timedOut && reason === "unreachable";
  const progress = Math.min(100, Math.max(0, ((WAKE_WINDOW_S - countdown) / WAKE_WINDOW_S) * 100));

  return (
    <div
      className={[
        "rounded-lg border p-4",
        timedOut ? "border-warning bg-warning-soft/40" : "border-info bg-info-soft/40",
      ].join(" ")}
    >
      <div className="flex items-start gap-3">
        <span
          className={[
            "grid h-10 w-10 shrink-0 place-items-center rounded-full",
            timedOut ? "bg-warning-soft text-warning" : "bg-info-soft text-info",
          ].join(" ")}
        >
          <Icon
            name={timedOut ? "alert-triangle" : online ? "check" : "cpu"}
            size={20}
            className={!timedOut && !online ? "animate-pulse" : ""}
          />
        </span>

        <div className="min-w-0 flex-1">
          {online || rerunning ? (
            <>
              <h2 className="text-base font-semibold text-text">Engine&apos;s online — rerunning your analysis…</h2>
              <p className="mt-1 text-sm text-muted">
                The compute engine is up. Recomputing the exact inputs you entered now.
              </p>
            </>
          ) : timedOut ? (
            <>
              <h2 className="text-base font-semibold text-text">
                {unreachable ? "Can't reach the compute engine" : "The engine is taking longer than usual"}
              </h2>
              <p className="mt-1 text-sm text-muted">
                {unreachable
                  ? "The engine URL didn't respond at all, which usually means it's misconfigured. Open it directly to confirm it's reachable, or view a worked example while you sort it out."
                  : "It should have woken by now. It may be under heavy load or temporarily down. You can wake it again, open it directly to confirm, or view a worked example while you wait."}
              </p>
            </>
          ) : (
            <>
              <h2 className="text-base font-semibold text-text">Waking the compute engine…</h2>
              <p className="mt-1 text-sm text-muted">
                The engine sleeps after a spell of inactivity to save resources. Starting it back up
                usually takes under a minute — we&apos;ll rerun your analysis automatically the moment
                it&apos;s ready.
              </p>
            </>
          )}

          {/* Live countdown while booting */}
          {!timedOut && !online && !rerunning ? (
            <div className="mt-3">
              <div className="flex items-center justify-between text-xs text-muted">
                <span className="inline-flex items-center gap-1.5">
                  <Icon name="clock" size={13} /> Starting up
                </span>
                <span className="mono tabular-nums">~{countdown}s</span>
              </div>
              <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-surface-2">
                <div
                  className="h-full rounded-full bg-info transition-[width] duration-500 ease-linear"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          ) : null}

          {/* The original honest reason, kept available */}
          <p className="mt-3 text-xs text-faint">{message}</p>
          {detail ? (
            <details className="mt-1">
              <summary className="cursor-pointer text-xs font-medium text-faint hover:text-muted">
                Technical detail
              </summary>
              <pre className="mono mt-1 max-h-40 overflow-auto whitespace-pre-wrap break-words rounded-md bg-surface-2 p-2 text-[0.7rem] leading-relaxed text-muted">
                {detail}
              </pre>
            </details>
          ) : null}
          <p className="mt-2 text-xs text-faint">
            Your inputs weren&apos;t changed and OmniCiv won&apos;t show made-up numbers — you&apos;ll only
            see real results once the engine computes them.
          </p>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        {timedOut ? (
          <button type="button" onClick={wake} className="btn btn-primary h-10">
            <Icon name="cpu" size={16} /> Wake engine again
          </button>
        ) : null}

        <button
          type="button"
          onClick={onRerun}
          disabled={rerunning}
          className={timedOut ? "btn btn-soft h-10" : "btn btn-primary h-10"}
        >
          <Icon name="refresh" size={16} className={rerunning ? "animate-spin" : ""} />
          {rerunning ? "Rerunning…" : "Rerun now"}
        </button>

        <button type="button" onClick={onToggleExample} className="btn btn-soft h-10">
          <Icon name="book" size={16} />
          {showingExample ? "Hide worked example" : "View a worked example"}
        </button>

        <button type="button" onClick={onEditInputs} className="btn btn-ghost h-10">
          Edit inputs
        </button>

        {directUrl ? (
          <a
            href={`${directUrl}/health`}
            target="_blank"
            rel="noreferrer"
            className="ml-auto inline-flex items-center gap-1 text-xs text-faint transition-colors hover:text-muted"
          >
            <Icon name="external" size={13} /> Open engine directly
          </a>
        ) : null}
      </div>
    </div>
  );
}
