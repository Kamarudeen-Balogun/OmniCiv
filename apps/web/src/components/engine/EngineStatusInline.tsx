"use client";

import { useEngineStatus } from "./useEngineStatus";
import { Icon } from "@/components/ui/Icon";

// Live compute-engine status for the Settings → System status card. Reads the
// one shared engine status the sidebar pill reads too (see useEngineStatus),
// so the two can never disagree: no "Checking…" here while the sidebar
// already says "Engine online". A visit to Settings with the sidebar already
// resolved shows the known state at once and probes nothing; when nothing
// knows yet it shows "Checking…" only until the single shared probe answers.
// Refreshes every 60s while online, and — when asleep — offers a one-tap Wake
// with a live countdown, then flips to "Ready" the moment the container
// answers. Mirrors the sidebar pill and the run-failure panel so every place
// the engine is used behaves the same way.
export function EngineStatusInline({
  initialOnline,
  initialVersion,
  initialDirectUrl,
  initialLastKnownVersion,
}: {
  initialOnline?: boolean;
  initialVersion?: string;
  initialDirectUrl?: string;
  /** Last engine version seen online, seeded from the server cookie so the
   *  first paint already shows it while re-checking (re-run failure 10).
   *  Display only — never a live claim. */
  initialLastKnownVersion?: string;
}) {
  const { state, version, countdown, directUrl, reason, lastKnownVersion, wake } = useEngineStatus({
    autoCheck: true,
    refreshMs: 60_000,
    initialOnline,
    initialVersion,
    initialDirectUrl,
    initialLastKnownVersion,
  });
  // The prop is available during SSR, so the first paint already shows the
  // last-known version; the store takes over after hydration.
  const lastKnown = lastKnownVersion ?? initialLastKnownVersion;

  const unreachable = state === "offline" && reason === "unreachable";

  // Honest one-liner when asleep, matched to why the last wake couldn't finish.
  const note =
    state !== "offline"
      ? null
      : reason === "unreachable"
        ? { text: "Engine URL didn't respond — check COMPUTE_URL", warn: true }
        : reason === "not-configured"
          ? { text: "No compute engine configured", warn: true }
          : reason === "throttled"
            ? { text: "Render is warming up — wait a few seconds, then Wake", warn: false }
            : reason === "booting"
              ? { text: "Still starting — tap Wake to keep waiting", warn: false }
              : null;

  return (
    <span className="flex flex-col items-end gap-1">
      {state === "online" ? (
        <span className="inline-flex items-center gap-1.5 text-accent">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent opacity-60" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-accent" />
          </span>
          {version ? `Ready · v${version}` : "Ready"}
        </span>
      ) : state === "waking" ? (
        <span className="inline-flex items-center gap-1.5 text-info">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-info opacity-60" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-info" />
          </span>
          Starting… {countdown}s
        </span>
      ) : state === "checking" ? (
        <span className="inline-flex items-center gap-1.5 text-faint">
          <span className="inline-flex h-2 w-2 animate-pulse rounded-full bg-border-strong" />
          {/* Same shape as the sidebar pill while re-checking, so the two
              surfaces agree: the last-known version stays visible with a
              "rechecking" qualifier instead of a bare "Checking…" (re-run
              failure 10). Bare "Checking…" appears only when nothing is
              known at all (first visit). */}
          {lastKnown ? `Ready · v${lastKnown} — rechecking` : "Checking…"}
        </span>
      ) : (
        <span className="inline-flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-faint">
            <span className="inline-flex h-2 w-2 rounded-full bg-warning" />
            {unreachable ? "Unreachable" : lastKnown ? `Asleep · last seen v${lastKnown}` : "Asleep"}
          </span>
          <button
            type="button"
            onClick={wake}
            className="rounded border border-border-strong px-1.5 py-0.5 text-[0.68rem] font-medium text-text transition-colors hover:bg-surface-2"
          >
            {unreachable ? "Retry" : "Wake"}
          </button>
        </span>
      )}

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
    </span>
  );
}
