"use client";

import { useEffect, useState } from "react";
import { useOrchestratorStatus } from "./useOrchestratorStatus";
import { WAKE_WINDOW_S } from "@/components/engine/useEngineStatus";
import { Icon } from "@/components/ui/Icon";

// The narration-failure experience when the orchestrator is asleep (Render
// free-tier cold start). Mirrors the compute engine's EngineWakePanel, same
// rules: auto-fire a wake, show a live countdown while the container boots,
// and re-ask for the narration automatically the moment it answers. While
// waking, the card shows NO narrative at all — never a stale one, never a
// template presented as if it were a real narration. The template only
// appears when the orchestrator answers and no provider key is configured,
// which is the existing behaviour and is kept.
export function OrchestratorWakePanel({
  message,
  onRetry,
}: {
  /** The honest reason the narration failed (kept visible). */
  message: string;
  /** Re-ask for the narration (also fired automatically when it comes back). */
  onRetry: () => void;
}) {
  // Auto-wake on mount; re-ask for the narration automatically once up.
  const { state, countdown, directUrl, reason, wake } = useOrchestratorStatus({
    autoWake: true,
    onOnline: onRetry,
  });

  const timedOut = state === "offline";
  const online = state === "online";
  const unreachable = timedOut && reason === "unreachable";
  const progress = Math.min(100, Math.max(0, ((WAKE_WINDOW_S - countdown) / WAKE_WINDOW_S) * 100));

  // A manual retry is one shot per panel: without this a double-click fires
  // onRetry twice (and the panel stays mounted in the error turn, unlike in
  // NarrationCard where it unmounts on click). A new error message — i.e. a
  // fresh failure — resets the button.
  const [retrying, setRetrying] = useState(false);
  useEffect(() => {
    setRetrying(false);
  }, [message]);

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
            name={timedOut ? "alert-triangle" : online ? "check" : "sparkle"}
            size={20}
            className={!timedOut && !online ? "animate-pulse" : ""}
          />
        </span>

        <div className="min-w-0 flex-1">
          {online ? (
            <>
              <h2 className="text-base font-semibold text-text">
                Orchestrator&apos;s online — explaining your result…
              </h2>
              <p className="mt-1 text-sm text-muted">
                The orchestrator is up. Asking it to explain this result now.
              </p>
            </>
          ) : timedOut ? (
            <>
              <h2 className="text-base font-semibold text-text">
                {unreachable
                  ? "Can't reach the orchestrator"
                  : "The orchestrator is taking longer than usual"}
              </h2>
              <p className="mt-1 text-sm text-muted">
                {unreachable
                  ? "The orchestrator URL didn't respond at all, which usually means it's misconfigured. Open it directly to confirm it's reachable."
                  : "It should have woken by now. It may be under heavy load or temporarily down. You can wake it again, or open it directly to confirm."}
              </p>
            </>
          ) : (
            <>
              <h2 className="text-base font-semibold text-text">Waking the orchestrator…</h2>
              <p className="mt-1 text-sm text-muted">
                The orchestrator sleeps after a spell of inactivity to save resources. Starting it
                back up usually takes under a minute — we&apos;ll ask it to explain this result
                automatically the moment it&apos;s ready.
              </p>
            </>
          )}

          {/* Live countdown while booting */}
          {!timedOut && !online ? (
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

          <p className="mt-3 text-xs text-faint">{message}</p>
          <p className="mt-2 text-xs text-faint">
            No explanation is shown while it wakes — you&apos;ll only see one once the
            orchestrator actually answers.
          </p>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        {timedOut ? (
          <button type="button" onClick={wake} className="btn btn-primary h-10">
            <Icon name="sparkle" size={16} /> Wake it now
          </button>
        ) : null}

        <button
          type="button"
          onClick={() => {
            if (retrying) return;
            setRetrying(true);
            onRetry();
          }}
          disabled={retrying}
          className={
            (timedOut ? "btn btn-soft h-10" : "btn btn-primary h-10") +
            " disabled:cursor-not-allowed disabled:opacity-50"
          }
        >
          {retrying ? (
            <>
              <Icon name="activity" size={16} className="animate-spin" /> Retrying…
            </>
          ) : (
            <>
              <Icon name="refresh" size={16} />
              Try again
            </>
          )}
        </button>

        {directUrl ? (
          <a
            href={`${directUrl}/health`}
            target="_blank"
            rel="noreferrer"
            className="ml-auto inline-flex items-center gap-1 text-xs text-faint transition-colors hover:text-muted"
          >
            <Icon name="external" size={13} /> Open orchestrator directly
          </a>
        ) : null}
      </div>
    </div>
  );
}
