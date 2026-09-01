"use client";

import { useEngineStatus, WAKE_WINDOW_S } from "./useEngineStatus";
import { Icon } from "@/components/ui/Icon";

// Compact cold-start recovery for a server action that needs the engine but
// found it asleep — the wizard's "Save to project" re-runs the computation
// server-side for provenance, so a save minutes after the run can hit a slept
// Render container. Instead of a dead error line, this strip auto-wakes the
// engine, shows a live countdown, and retries the save automatically the moment
// it's back (onReady). Nothing is fabricated: the save still refuses unless the
// engine actually recomputes the inputs ([[honest-compute-failure-state]]). Same
// mechanism as the run-failure panel and the status pill, just inline-sized.
export function EngineWakeInline({
  onReady,
  busy,
  busyLabel = "Saving…",
  retryLabel = "Save now",
}: {
  /** Called once when the engine comes online (auto-retry the save). */
  onReady: () => void;
  /** The parent save transition is pending. */
  busy: boolean;
  busyLabel?: string;
  retryLabel?: string;
}) {
  const { state, countdown, directUrl, reason, wake } = useEngineStatus({
    autoWake: true,
    onOnline: onReady,
  });

  const timedOut = state === "offline";
  const online = state === "online";
  const unreachable = timedOut && reason === "unreachable";
  const progress = Math.min(100, Math.max(0, ((WAKE_WINDOW_S - countdown) / WAKE_WINDOW_S) * 100));

  return (
    <div
      className={[
        "mt-3 rounded-md border p-3",
        timedOut ? "border-warning bg-warning-soft/40" : "border-info bg-info-soft/40",
      ].join(" ")}
    >
      <div className="flex items-start gap-2.5">
        <Icon
          name={timedOut ? "alert-triangle" : online || busy ? "check" : "cpu"}
          size={16}
          className={[
            "mt-0.5 shrink-0",
            timedOut ? "text-warning" : "text-info",
            !timedOut && !online && !busy ? "animate-pulse" : "",
          ].join(" ")}
        />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-text">
            {online || busy
              ? "Engine's online — saving your analysis…"
              : unreachable
                ? "Can't reach the compute engine"
                : timedOut
                  ? "The engine is taking longer than usual"
                  : "Engine asleep — waking it to save…"}
          </p>
          <p className="mt-0.5 text-xs text-muted">
            {unreachable
              ? "The engine URL didn't respond at all — it may be misconfigured. Open it directly to check; nothing is saved unless the engine recomputes your inputs."
              : timedOut
                ? "It should have woken by now. Wake it again or save now — the save is refused unless the engine recomputes your inputs, so no made-up numbers are stored."
                : "Saving re-runs your inputs on the engine for provenance. It sleeps when idle; we'll save automatically once it's back (usually under a minute)."}
          </p>

          {!timedOut && !online && !busy ? (
            <div className="mt-2">
              <div className="flex items-center justify-between text-[0.7rem] text-muted">
                <span className="inline-flex items-center gap-1">
                  <Icon name="clock" size={12} /> Starting up
                </span>
                <span className="mono tabular-nums">~{countdown}s</span>
              </div>
              <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-surface-2">
                <div
                  className="h-full rounded-full bg-info transition-[width] duration-500 ease-linear"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          ) : null}

          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            {timedOut ? (
              <button type="button" onClick={wake} className="btn btn-soft h-8 text-xs">
                <Icon name="cpu" size={14} /> Wake again
              </button>
            ) : null}
            <button
              type="button"
              onClick={onReady}
              disabled={busy}
              className="btn btn-primary h-8 text-xs disabled:opacity-60"
            >
              <Icon name={busy ? "activity" : "upload"} size={14} className={busy ? "animate-spin" : ""} />
              {busy ? busyLabel : retryLabel}
            </button>
            {directUrl ? (
              <a
                href={`${directUrl}/health`}
                target="_blank"
                rel="noreferrer"
                className="ml-auto inline-flex items-center gap-1 text-[0.7rem] text-faint transition-colors hover:text-muted"
              >
                <Icon name="external" size={12} /> Open engine directly
              </a>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
