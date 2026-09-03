"use client";

import { useEngineStatus } from "./useEngineStatus";
import { Icon } from "@/components/ui/Icon";

// Live compute-engine status for the dashboard "System status" card. Replaces a
// server-rendered snapshot that was truthful but frozen at page-load — so a
// engine that slept afterwards still read "Ready". Seeded with the server's
// check (no "checking…" flash), it re-verifies on mount, refreshes every 60s,
// and — when asleep — offers a one-tap Wake with a live countdown, then flips to
// "Ready" the moment the container answers. Mirrors the sidebar pill and the
// run-failure panel so every place the engine is used behaves the same way.
export function EngineStatusInline({
  initialOnline,
  initialVersion,
  initialDirectUrl,
}: {
  initialOnline?: boolean;
  initialVersion?: string;
  initialDirectUrl?: string;
}) {
  const { state, version, countdown, directUrl, reason, wake } = useEngineStatus({
    autoCheck: true,
    refreshMs: 60_000,
    initialOnline,
    initialVersion,
    initialDirectUrl,
  });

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
          Checking…
        </span>
      ) : (
        <span className="inline-flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-faint">
            <span className="inline-flex h-2 w-2 rounded-full bg-warning" />
            {unreachable ? "Unreachable" : "Asleep"}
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
