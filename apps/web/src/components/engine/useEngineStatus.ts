"use client";

import { useCallback, useEffect, useRef, useState } from "react";

// Shared client-side engine status + wake orchestration, used by both the
// sidebar status pill and the run-failure wake panel. It:
//   • probes /api/health (GET) for live status,
//   • fires /api/engine/wake (POST) to boot a sleeping Render container,
//   • runs a smooth countdown while a booting engine is polled every few
//     seconds, and flips to "online" the instant it answers,
//   • calls onOnline() once on each offline→online transition (the wake panel
//     passes the wizard's run() here, so a successful boot auto-reruns).
// All timers are cleared on unmount; setState after unmount is guarded.

export type EngineState = "checking" | "online" | "offline" | "waking";

type HealthResponse = { online?: boolean; version?: string; directUrl?: string };
type WakeResponse = { triggered?: boolean; online?: boolean; version?: string; directUrl?: string };

/** How long we keep polling after a wake trigger before declaring a timeout. */
const WAKE_WINDOW_S = 60;
/** Health poll cadence while waking (ms). */
const POLL_MS = 3000;

export type UseEngineStatus = {
  state: EngineState;
  version?: string;
  directUrl?: string;
  /** Seconds left in the current wake window; 0 when not waking. */
  countdown: number;
  /** One-shot health re-check (no wake). */
  refresh: () => void;
  /** Trigger a wake and poll until online or the window elapses. */
  wake: () => void;
};

export function useEngineStatus(options?: {
  /** Probe health once on mount (sidebar pill). */
  autoCheck?: boolean;
  /** Trigger a wake immediately on mount (run-failure panel). */
  autoWake?: boolean;
  /** Re-probe on this interval while idle (ms); 0 disables. Skipped while waking. */
  refreshMs?: number;
  /** Called once on each transition into "online". */
  onOnline?: () => void;
  /**
   * Seed from a server-side check so a surface that already knows the status
   * (e.g. the dashboard, rendered with checkEngineHealth) shows the truth
   * immediately instead of a "checking…" flash. The hook still re-verifies in
   * the background on mount when autoCheck is set, so a stale seed self-corrects.
   */
  initialOnline?: boolean;
  initialVersion?: string;
}): UseEngineStatus {
  const {
    autoCheck = false,
    autoWake = false,
    refreshMs = 0,
    onOnline,
    initialOnline,
    initialVersion,
  } = options ?? {};

  const [state, setState] = useState<EngineState>(
    autoWake ? "waking" : initialOnline ? "online" : autoCheck ? "checking" : "offline",
  );
  const [version, setVersion] = useState<string | undefined>(initialVersion);
  const [directUrl, setDirectUrl] = useState<string | undefined>();
  const [countdown, setCountdown] = useState(autoWake ? WAKE_WINDOW_S : 0);

  const mounted = useRef(true);
  const timers = useRef<ReturnType<typeof setInterval>[]>([]);
  const inFlight = useRef(false);
  const stateRef = useRef(state);
  stateRef.current = state;
  const onOnlineRef = useRef(onOnline);
  onOnlineRef.current = onOnline;

  const clearTimers = useCallback(() => {
    timers.current.forEach((t) => clearInterval(t));
    timers.current = [];
  }, []);

  const becomeOnline = useCallback(
    (v?: string, d?: string) => {
      if (!mounted.current) return;
      clearTimers();
      setCountdown(0);
      if (v !== undefined) setVersion(v);
      if (d !== undefined) setDirectUrl(d);
      const wasOnline = stateRef.current === "online";
      stateRef.current = "online";
      setState("online");
      if (!wasOnline) onOnlineRef.current?.();
    },
    [clearTimers],
  );

  // Single health probe. Resolves to whether the engine is online. Never throws.
  const probe = useCallback(async (): Promise<boolean> => {
    if (inFlight.current) return stateRef.current === "online";
    inFlight.current = true;
    try {
      const res = await fetch("/api/health", { cache: "no-store" });
      const data = (await res.json().catch(() => null)) as HealthResponse | null;
      if (data?.directUrl && mounted.current) setDirectUrl(data.directUrl);
      if (data?.online) {
        becomeOnline(data.version, data.directUrl);
        return true;
      }
      return false;
    } catch {
      return false;
    } finally {
      inFlight.current = false;
    }
  }, [becomeOnline]);

  const refresh = useCallback(() => {
    if (stateRef.current === "waking") return; // don't fight the wake loop
    if (mounted.current && stateRef.current !== "online") {
      stateRef.current = "checking";
      setState("checking");
    }
    void probe().then((online) => {
      if (!online && mounted.current && stateRef.current !== "waking") {
        stateRef.current = "offline";
        setState("offline");
      }
    });
  }, [probe]);

  const wake = useCallback(() => {
    if (stateRef.current === "waking" || !mounted.current) return;
    clearTimers();
    stateRef.current = "waking";
    setState("waking");
    setCountdown(WAKE_WINDOW_S);
    const endAt = Date.now() + WAKE_WINDOW_S * 1000;

    // Kick Render's boot; we poll regardless of how long this call takes.
    fetch("/api/engine/wake", { method: "POST", cache: "no-store" })
      .then(async (r) => {
        const d = (await r.json().catch(() => null)) as WakeResponse | null;
        if (d?.directUrl && mounted.current) setDirectUrl(d.directUrl);
        if (d?.online) becomeOnline(d.version, d.directUrl);
      })
      .catch(() => {});

    // Smooth display countdown; declare a timeout when it reaches zero.
    const display = setInterval(() => {
      if (!mounted.current) return;
      const remain = Math.max(0, Math.ceil((endAt - Date.now()) / 1000));
      setCountdown(remain);
      if (remain <= 0) {
        clearTimers();
        if (stateRef.current === "waking") {
          stateRef.current = "offline";
          setState("offline");
        }
      }
    }, 250);

    // Health polling until online (probe → becomeOnline clears these timers).
    const poll = setInterval(() => {
      void probe();
    }, POLL_MS);

    timers.current = [display, poll];
  }, [becomeOnline, clearTimers, probe]);

  // Mount behaviour: auto-wake (panel) or auto-check (pill).
  useEffect(() => {
    mounted.current = true;
    if (autoWake) wake();
    else if (autoCheck) refresh();
    return () => {
      mounted.current = false;
      clearTimers();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Periodic idle refresh (pill). Never runs while waking.
  useEffect(() => {
    if (!refreshMs) return;
    const id = setInterval(() => {
      if (stateRef.current !== "waking") refresh();
    }, refreshMs);
    return () => clearInterval(id);
  }, [refreshMs, refresh]);

  return { state, version, directUrl, countdown, refresh, wake };
}
