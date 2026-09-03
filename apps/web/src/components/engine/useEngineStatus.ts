"use client";

import { useCallback, useEffect, useRef, useState } from "react";

// Shared client-side engine status + wake orchestration, used by both the
// sidebar status pill and the run-failure wake panel. It:
//   • probes /api/health (GET) for live status,
//   • fires ONE held /api/engine/wake (POST) to boot a sleeping Render container
//     and waits on it — no health-poll storm alongside, because a burst at a
//     hibernating service trips Render's wake rate-limit and stops it booting,
//   • runs a smooth display countdown while that single request is in flight and
//     flips to "online" the instant it resolves,
//   • calls onOnline() once on each offline→online transition (the wake panel
//     passes the wizard's run() here, so a successful boot auto-reruns).
// All timers are cleared on unmount; setState after unmount is guarded.

export type EngineState = "checking" | "online" | "offline" | "waking";

type HealthResponse = { online?: boolean; version?: string; directUrl?: string };
type WakeResponse = {
  triggered?: boolean;
  online?: boolean;
  version?: string;
  directUrl?: string;
  reason?: string;
};

/**
 * The wake window: how long the UI waits on the single held /api/engine/wake
 * request before declaring a timeout, and the span the countdown runs over.
 * Render free-tier cold starts — especially a Docker/Python image — can run past
 * a minute, so a shorter window declared "timed out" while the engine was still
 * legitimately booting. Exported so the wake panels' progress bars divide by the
 * same window instead of a stale local copy.
 */
export const WAKE_WINDOW_S = 90;
/**
 * Idle re-probe cadence while the engine is ASLEEP (ms). Deliberately slow.
 * A health check hits the engine, and repeatedly poking a hibernating Render
 * service trips its wake rate-limit (x-render-routing: hibernate-rate-limited) —
 * the very failure that kept the engine from booting. So while offline we probe
 * rarely (just often enough to notice an external wake); while online we use the
 * caller's refreshMs to catch it going down. There is no fast poll during a wake:
 * the single held /api/engine/wake request is the signal, on purpose.
 */
const OFFLINE_POLL_MS = 300_000;

// ── Cross-instance online signal (in-process, zero network) ─────────────────
// The sidebar pill, the dashboard inline status, and a wake panel can all be
// mounted at once, each its own hook instance. When any ONE confirms the engine
// is online — above all just after a wake — the others should reflect it at once.
// But they must not each fire a probe to find out: probing a sleeping engine is
// exactly what trips Render's hibernate rate-limit. So the confirming instance
// announces in-process and its siblings adopt "online" for free. Only the real
// offline→online transition announces, so this converges immediately (siblings
// already online ignore it) with no network and no loop.
const onlineSubscribers = new Set<(version?: string) => void>();
function announceOnline(version?: string) {
  onlineSubscribers.forEach((fn) => fn(version));
}

export type UseEngineStatus = {
  state: EngineState;
  version?: string;
  directUrl?: string;
  /** Seconds left in the current wake window; 0 when not waking. */
  countdown: number;
  /**
   * Why the last wake couldn't proceed, when known: "unreachable" (never
   * reached the engine — almost always a wrong COMPUTE_URL) or "not-configured".
   * Undefined otherwise. Lets a status surface show an honest cause instead of a
   * bare "asleep".
   */
  reason?: string;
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
  const [reason, setReason] = useState<string | undefined>();

  const mounted = useRef(true);
  const timers = useRef<ReturnType<typeof setInterval>[]>([]);
  const inFlight = useRef(false);
  // When we last actually hit the engine, so the idle interval can throttle
  // itself to OFFLINE_POLL_MS while asleep instead of hammering a sleeping
  // service (which trips Render's hibernate rate-limit).
  const lastProbeAt = useRef(0);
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
      setReason(undefined);
      if (v !== undefined) setVersion(v);
      if (d !== undefined) setDirectUrl(d);
      const wasOnline = stateRef.current === "online";
      stateRef.current = "online";
      setState("online");
      if (!wasOnline) {
        onOnlineRef.current?.();
        announceOnline(v); // let sibling surfaces adopt online without a probe
      }
    },
    [clearTimers],
  );

  // Single health probe. Resolves to whether the engine is online. Never throws.
  const probe = useCallback(async (): Promise<boolean> => {
    if (inFlight.current) return stateRef.current === "online";
    inFlight.current = true;
    lastProbeAt.current = Date.now();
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
    // eslint-disable-next-line no-console
    console.log("[wake] clicked. state=", stateRef.current, "mounted=", mounted.current);
    if (stateRef.current === "waking" || !mounted.current) return;
    clearTimers();
    setReason(undefined);
    stateRef.current = "waking";
    setState("waking");
    setCountdown(WAKE_WINDOW_S);
    const endAt = Date.now() + WAKE_WINDOW_S * 1000;

    // ONE held request — nothing else. The server route holds this open through
    // Render's cold boot (~25s) and gently retries past the hibernate rate-limit,
    // resolving `online` the moment the engine answers. We deliberately do NOT
    // fire a health-poll loop alongside it: a burst of requests at a sleeping
    // Render service is exactly what trips `x-render-routing: hibernate-rate-limited`
    // and stops it ever booting. The countdown below is display-only.
    fetch("/api/engine/wake", { method: "POST", cache: "no-store" })
      .then(async (r) => {
        const d = (await r.json().catch(() => null)) as WakeResponse | null;
        // eslint-disable-next-line no-console
        console.log("[wake] POST resolved. status=", r.status, "online=", d?.online, "body=", d);
        if (!mounted.current) return;
        if (d?.directUrl) setDirectUrl(d.directUrl);
        if (d?.online) {
          becomeOnline(d.version, d.directUrl);
          return;
        }
        // Didn't come up within the server's budget, or a hard failure
        // (unreachable / not-configured / still booting). Stop the countdown and
        // surface an honest reason; the Wake button lets them try again.
        clearTimers();
        setCountdown(0);
        setReason(d?.reason);
        stateRef.current = "offline";
        setState("offline");
      })
      .catch(() => {
        // Connection dropped before the wake resolved. The display countdown
        // below returns the UI to "offline" rather than hanging on "waking".
      });

    // Display-only countdown; also the safety net if the held POST never resolves.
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

    timers.current = [display];
  }, [becomeOnline, clearTimers]);

  // Mount behaviour: auto-wake (panel) or auto-check (pill). We skip the on-mount
  // probe when a server seed is present (the dashboard already checked health as
  // it rendered) — one less request at page load, which matters when the engine
  // is asleep and every hit counts toward Render's hibernate rate-limit.
  useEffect(() => {
    mounted.current = true;
    if (autoWake) wake();
    else if (autoCheck && initialOnline === undefined) refresh();
    return () => {
      mounted.current = false;
      clearTimers();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Adopt an "engine is online" signal broadcast by a sibling instance (e.g. the
  // user woke it from the dashboard while this sidebar pill still reads "asleep").
  // becomeOnline is a no-op past the first transition, so this is safe and cheap.
  useEffect(() => {
    const adopt = (v?: string) => becomeOnline(v);
    onlineSubscribers.add(adopt);
    return () => {
      onlineSubscribers.delete(adopt);
    };
  }, [becomeOnline]);

  // Periodic idle refresh (pill/dashboard). Never runs while waking. Crucially,
  // while the engine is asleep we probe only every OFFLINE_POLL_MS (not every
  // refreshMs): a health check hits the engine, and hammering a hibernating
  // Render service trips its wake rate-limit. Once online we use refreshMs to
  // notice it going down (that hits an awake engine — no limit).
  useEffect(() => {
    if (!refreshMs) return;
    const id = setInterval(() => {
      if (stateRef.current === "waking") return;
      const minGap = stateRef.current === "online" ? refreshMs : OFFLINE_POLL_MS;
      if (Date.now() - lastProbeAt.current < minGap) return;
      refresh();
    }, refreshMs);
    return () => clearInterval(id);
  }, [refreshMs, refresh]);

  return { state, version, directUrl, countdown, reason, refresh, wake };
}
