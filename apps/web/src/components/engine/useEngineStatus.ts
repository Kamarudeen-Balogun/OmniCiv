"use client";

import { useCallback, useEffect, useRef, useState } from "react";

// Shared client-side engine status + wake orchestration, used by the sidebar
// status pill, the dashboard inline status, and the two wizard wake panels.
//
// THE WAKE MECHANISM (hard-won — see the wake saga in [[engine-cold-start-wake]]):
// Render's free tier hibernates a service after ~15 min idle. The documented — and
// user-confirmed — way it wakes is a *browser* request: Render HOLDS that request
// while the container boots (~25–60s) and serves it once ready. A server-to-server
// fetch is treated differently and gets `429 x-render-routing: hibernate-rate-limited`,
// and firing a *burst* (our old poll storm) keeps that throttle window tripped so it
// never boots at all. So we wake it the proven way:
//   1. TRIGGER the boot with ONE real request from THIS browser straight to the
//      engine's public URL — exactly what a manual visit does. The response is
//      opaque (the engine sets no CORS headers) and we ignore it; its only job is
//      to make Render start the container.
//   2. DETECT readiness by polling our own /api/health proxy gently. By the time
//      the first poll fires the engine is already BOOTING (not hibernating), so
//      these hit a waking service — never the hibernate rate-limit.
//   3. FLIP to "online" the instant a poll answers, and call onOnline() once
//      (the wizard passes its run()/save() here, so a boot auto-continues).
// We never poll a *sleeping* engine on a fast loop again — that was the bug.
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
 * The wake window: how long the UI waits for the engine to come up before
 * declaring it still-booting, and the span the countdown runs over. Render
 * free-tier cold starts — especially a Docker/Python image — can run past a
 * minute, so a shorter window declared "timed out" while it was still booting.
 * Exported so the wake panels' progress bars divide by the same window.
 */
export const WAKE_WINDOW_S = 90;
/** Delay before the first readiness poll, so the browser trigger has reached
 * Render and moved the service out of hibernation into "booting" first. */
const FIRST_POLL_MS = 5_000;
/** Cadence of readiness polls during a wake. Gentle — they hit a booting engine. */
const POLL_EVERY_MS = 6_000;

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
   * Why the last wake couldn't finish, when known: "unreachable" (never reached
   * the engine — almost always a wrong COMPUTE_URL), "not-configured" (no engine
   * URL set), "throttled" (Render's hibernate rate-limit — wait a moment) or
   * "booting" (window elapsed while it was still starting). Undefined otherwise.
   */
  reason?: string;
  /** One-shot health re-check (no wake). */
  refresh: () => void;
  /** Trigger a wake and watch until online or the window elapses. */
  wake: () => void;
};

export function useEngineStatus(options?: {
  /** Probe health once on mount (sidebar pill). */
  autoCheck?: boolean;
  /** Trigger a wake immediately on mount (run-failure panel). */
  autoWake?: boolean;
  /** Re-probe on this interval while ONLINE (ms) to notice it sleeping; 0 disables. */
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
  /**
   * Seed the engine's public URL (from publicEngineUrl() server-side) so a Wake
   * click can fire the browser trigger immediately, without first probing
   * /api/health just to learn the URL — one fewer request to a possibly-sleeping
   * engine, and the wake feels instant.
   */
  initialDirectUrl?: string;
}): UseEngineStatus {
  const {
    autoCheck = false,
    autoWake = false,
    refreshMs = 0,
    onOnline,
    initialOnline,
    initialVersion,
    initialDirectUrl,
  } = options ?? {};

  const [state, setState] = useState<EngineState>(
    // A server seed is authoritative: initialOnline===false means "checked, and
    // it's asleep" → show offline (with a Wake button) immediately, NOT "checking"
    // (which, with no offline heartbeat, would stick forever). Only fall to
    // "checking" when there's no seed and we'll probe on mount.
    autoWake
      ? "waking"
      : initialOnline === true
        ? "online"
        : initialOnline === false
          ? "offline"
          : autoCheck
            ? "checking"
            : "offline",
  );
  const [version, setVersion] = useState<string | undefined>(initialVersion);
  const [directUrl, setDirectUrl] = useState<string | undefined>(initialDirectUrl);
  const [countdown, setCountdown] = useState(autoWake ? WAKE_WINDOW_S : 0);
  const [reason, setReason] = useState<string | undefined>();

  const mounted = useRef(true);
  // Display/heartbeat intervals (setInterval ids).
  const timers = useRef<ReturnType<typeof setInterval>[]>([]);
  // The recursive readiness-poll timeout during a wake (setTimeout id).
  const pollTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inFlight = useRef(false);
  // When we last actually hit the engine, so the online heartbeat can throttle.
  const lastProbeAt = useRef(0);
  const stateRef = useRef(state);
  stateRef.current = state;
  const directUrlRef = useRef(directUrl);
  directUrlRef.current = directUrl;
  const onOnlineRef = useRef(onOnline);
  onOnlineRef.current = onOnline;

  const clearTimers = useCallback(() => {
    timers.current.forEach((t) => clearInterval(t));
    timers.current = [];
    if (pollTimer.current) {
      clearTimeout(pollTimer.current);
      pollTimer.current = null;
    }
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

  const endWakeOffline = useCallback(
    (why?: string) => {
      if (!mounted.current) return;
      clearTimers();
      setCountdown(0);
      setReason(why);
      stateRef.current = "offline";
      setState("offline");
    },
    [clearTimers],
  );

  // Single health probe against our own proxy. Resolves to whether the engine is
  // online, and refreshes directUrl. Never throws.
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
    if (stateRef.current === "waking") return; // don't fight a wake in progress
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
    setReason(undefined);
    stateRef.current = "waking";
    setState("waking");
    setCountdown(WAKE_WINDOW_S);
    const endAt = Date.now() + WAKE_WINDOW_S * 1000;

    // Display-only countdown; also the safety net that ends the wake if nothing
    // else resolved it (still booting past the window).
    const display = setInterval(() => {
      if (!mounted.current) return;
      const remain = Math.max(0, Math.ceil((endAt - Date.now()) / 1000));
      setCountdown(remain);
      if (remain <= 0 && stateRef.current === "waking") {
        endWakeOffline("booting");
      }
    }, 250);
    timers.current = [display];

    // Kick off trigger + readiness detection (async, self-cleaning).
    void (async () => {
      // Learn the engine's public URL if we don't have it yet (and catch an
      // engine that's already up). directUrl comes from env server-side, so this
      // works even if the engine itself doesn't answer.
      let url = directUrlRef.current;
      if (!url) {
        try {
          const res = await fetch("/api/health", { cache: "no-store" });
          const d = (await res.json().catch(() => null)) as HealthResponse | null;
          if (!mounted.current || stateRef.current !== "waking") return;
          if (d?.online) {
            becomeOnline(d.version, d.directUrl);
            return;
          }
          if (d?.directUrl) {
            url = d.directUrl;
            setDirectUrl(d.directUrl);
          }
        } catch {
          /* fall through — we'll try the server fallback below */
        }
      }
      if (!mounted.current || stateRef.current !== "waking") return;

      if (url) {
        // THE TRIGGER: one real request from this browser to the engine, like a
        // manual visit. Render holds it and boots the container. We hit /health
        // (a real route) rather than the bare origin, so an already-awake engine
        // answers 200 instead of a 404 in the console — the request still wakes a
        // sleeping one either way, since Render's edge starts the container before
        // routing to the app. Opaque response (no CORS) — we ignore it; readiness
        // is detected by the polls below.
        fetch(`${url.replace(/\/+$/, "")}/health`, {
          mode: "no-cors",
          cache: "no-store",
          signal: AbortSignal.timeout(WAKE_WINDOW_S * 1000),
        }).catch(() => {});
      } else {
        // No public https URL to hit from the browser (non-https / unconfigured).
        // Fall back to the server holding ONE request — never a retry storm, which
        // only sustains Render's hibernate throttle.
        try {
          const res = await fetch("/api/engine/wake", { method: "POST", cache: "no-store" });
          const d = (await res.json().catch(() => null)) as WakeResponse | null;
          if (!mounted.current || stateRef.current !== "waking") return;
          if (d?.directUrl) setDirectUrl(d.directUrl);
          if (d?.online) {
            becomeOnline(d.version, d.directUrl);
            return;
          }
          if (d?.reason && d.reason !== "booting") {
            // Hard stop (unreachable / not-configured / throttled) — surface it.
            endWakeOffline(d.reason);
            return;
          }
        } catch {
          /* fall through to polling; the display countdown is the safety net */
        }
      }

      // DETECT: gentle readiness polls. First a few seconds in (let the trigger
      // land), then every POLL_EVERY_MS. probe() flips us online and clears the
      // timers the instant the engine answers.
      const tick = async () => {
        if (!mounted.current || stateRef.current !== "waking") return;
        if (Date.now() >= endAt) return; // the display countdown ends the wake
        const online = await probe();
        if (online || !mounted.current || stateRef.current !== "waking") return;
        pollTimer.current = setTimeout(tick, POLL_EVERY_MS);
      };
      pollTimer.current = setTimeout(tick, FIRST_POLL_MS);
    })();
  }, [becomeOnline, endWakeOffline, clearTimers, probe]);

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

  // Online heartbeat (pill/dashboard). Runs ONLY while online, to notice the
  // engine going to sleep — that hits an awake engine, no rate-limit. We never
  // poll while offline/asleep: repeatedly touching a hibernating Render service
  // trips its wake rate-limit, and an asleep engine only changes when someone
  // wakes it (a wake through our UI broadcasts in-process, no probe needed).
  useEffect(() => {
    if (!refreshMs) return;
    const id = setInterval(() => {
      if (stateRef.current !== "online") return;
      if (Date.now() - lastProbeAt.current < refreshMs) return;
      refresh();
    }, refreshMs);
    return () => clearInterval(id);
  }, [refreshMs, refresh]);

  return { state, version, directUrl, countdown, reason, refresh, wake };
}
