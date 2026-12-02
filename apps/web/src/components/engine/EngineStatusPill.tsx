"use client";

import { useEngineStatus } from "./useEngineStatus";
import { Icon } from "@/components/ui/Icon";

// Live compute-engine status for the sidebar footer. Replaces the old hardcoded
// "Compute engine ready" (which was always green regardless of the truth). It
// probes /api/health on mount and every 60s, and — when the engine is asleep —
// offers a one-tap Wake that boots Render's container with a live countdown.
//
// `largeWake` renders a thumb-sized (min 44px) Wake button for placements
// outside the sidebar — the sidebar footer keeps the compact button. Used by
// the More page, the only engine control reachable on phones: the sidebar
// (and this pill with it) is desktop-only, so without it a phone had no way
// to wake the engine.
export function EngineStatusPill({
  largeWake = false,
  initialLastKnownVersion,
}: {
  largeWake?: boolean;
  /** Last engine version seen online, seeded from the server cookie so the
   *  first paint already shows it while re-checking (re-run failure 10).
   *  Display only — never a live claim. */
  initialLastKnownVersion?: string;
}) {
  const { state, version, directUrl, countdown, reason, lastKnownVersion, wake } = useEngineStatus({
    autoCheck: true,
    refreshMs: 60_000,
    initialLastKnownVersion,
  });
  // The prop is available during SSR, so the first paint already shows the
  // last-known version; the store takes over after hydration.
  const lastKnown = lastKnownVersion ?? initialLastKnownVersion;

  const unreachable = state === "offline" && reason === "unreachable";

  // Honest one-liner under the pill when asleep, matched to why the last wake
  // couldn't finish. Config problems get a warning tone; transient ones stay faint.
  const note =
    state !== "offline"
      ? null
      : reason === "unreachable"
        ? { text: "URL didn't respond — check COMPUTE_URL", warn: true }
        : reason === "not-configured"
          ? { text: "No compute engine configured", warn: true }
          : reason === "throttled"
            ? { text: "Render is warming up — wait a few seconds, then Wake", warn: false }
            : reason === "booting"
              ? { text: "Still starting — tap Wake to keep waiting", warn: false }
              : null;

  const dot =
    state === "online"
      ? "bg-accent"
      : state === "waking"
        ? "bg-info"
        : state === "checking"
          ? "bg-border-strong"
          : "bg-warning";

  const label =
    state === "online"
      ? version
        ? `Engine online · v${version}`
        : "Engine online"
      : state === "waking"
        ? `Starting engine… ${countdown}s`
        : state === "checking"
          ? // Keep the last-known-good version visible while re-checking
            // (re-run failure 10): the pill no longer flaps between
            // "Engine online · v0.1.0" and a bare "Checking engine…"
            // across page loads — it says which version it last saw,
            // and that it is re-checking it now.
            lastKnown
            ? `Engine online · v${lastKnown} — rechecking`
            : "Checking engine…"
          : unreachable
            ? "Engine unreachable"
            : lastKnown
              ? `Engine asleep · last seen v${lastKnown}`
              : "Engine asleep";

  const animate = state === "online" || state === "waking" || state === "checking";

  return (
    <div className="flex flex-col gap-2 rounded-md border border-border bg-surface-2 px-3 py-2 text-xs text-muted">
      <div className="flex items-center gap-2">
        <span className="relative flex h-2 w-2 shrink-0">
          {animate ? (
            <span className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-60 ${dot}`} />
          ) : null}
          <span className={`relative inline-flex h-2 w-2 rounded-full ${dot}`} />
        </span>
        <span className="min-w-0 flex-1 truncate">{label}</span>
        {state === "offline" ? (
          <button
            type="button"
            onClick={wake}
            className={
              largeWake
                ? "min-h-11 shrink-0 rounded border border-border-strong px-3 py-2 text-xs font-medium text-text transition-colors hover:bg-surface"
                : "shrink-0 rounded border border-border-strong px-1.5 py-0.5 text-[0.68rem] font-medium text-text transition-colors hover:bg-surface"
            }
          >
            {unreachable ? "Retry" : "Wake"}
          </button>
        ) : null}
      </div>

      {note ? (
        <span className={`text-[0.68rem] ${note.warn ? "text-warning" : "text-faint"}`}>{note.text}</span>
      ) : null}

      {state === "offline" && directUrl ? (
        <a
          href={`${directUrl}/health`}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 text-[0.68rem] text-faint transition-colors hover:text-muted"
        >
          <Icon name="external" size={11} /> Open engine directly
        </a>
      ) : null}
    </div>
  );
}
