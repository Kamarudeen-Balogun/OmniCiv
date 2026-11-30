"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { WAKE_WINDOW_S } from "@/components/engine/useEngineStatus";

// Client-side orchestrator status + wake orchestration for the narration
// card. A deliberate mirror of useEngineStatus (same wake saga, same
// rules — see the header comment there): the orchestrator is a third
// Render free-tier service, so it sleeps after ~15 min idle, and a
// narration request against a sleeping orchestrator just fails.
//
// THE WAKE MECHANISM (same as the engine):
//   1. TRIGGER the boot with ONE real request from THIS browser straight to
//      the orchestrator's public URL — Render HOLDS that request while the
//      container boots (~25–60s) and serves it once ready. A server-to-server
//      fetch gets `429 x-render-routing: hibernate-rate-limited`, and a burst
//      keeps that throttle window tripped so it never boots at all.
//   2. DETECT readiness by polling our own /api/orchestrator/health proxy
//      gently. By the time the first poll fires the orchestrator is already
//      BOOTING, so these hit a waking service — never the hibernate rate-limit.
//   3. FLIP to "online" the instant a poll answers, and call onOnline() once
//      (the narration card passes its explain() here, so a boot auto-continues
//      into the narration). We never poll a *sleeping* orchestrator on a fast
//      loop again. All timers are cleared on unmount; setState after unmount
//      is guarded.

export type OrchestratorState = "checking" | "online" | "offline" | "waking";

type HealthResponse = { online?: boolean; directUrl?: string };
type WakeResponse = {
  triggered?: boolean;
  online?: boolean;
  directUrl?: string;
  reason?: string;
};

/** Delay before the first readiness poll, so the browser trigger has reached
 * Render and moved the service out of hibernation into "booting" first. */
const FIRST_POLL_MS = 5_000;
/** Cadence of readiness polls during a wake. Gentle — they hit a booting service. */
const POLL_EVERY_MS = 6_000;

// Cross-instance online signal (in-process, zero network), same idea as the
// engine hook's: when any one instance confirms the orchestrator is online,
// siblings adopt it without probing. A separate set from the engine's — an
// online orchestrator says nothing about the engine.
const onlineSubscribers = new Set<() => void>();
function announceOnline() {
  onlineSubscribers.forEach((fn) => fn());
}

export type UseOrchestratorStatus = {
  state: OrchestratorState;
  directUrl?: string;
  /** Seconds left in the current wake window; 0 when not waking. */
  countdown: number;
  /**
   * Why the last wake couldn't finish, when known: "unreachable" (never
   * reached the orchestrator — almost always a wrong ORCHESTRATOR_URL),
   * "not-configured" (no orchestrator URL set), "throttled" (Render's
   * hibernate rate-limit — wait a moment) or "booting" (window elapsed while
   * it was still starting). Undefined otherwise.
   */
  reason?: string;
  /** One-shot health re-check (no wake). */
  refresh: () => void;
  /** Trigger a wake and watch until online or the window elapses. */
  wake: () => void;
};

export function useOrchestratorStatus(options?: {
  /** Trigger a wake immediately on mount (wake panel). */
  autoWake?: boolean;
  /** Called once on each transition into "online". */
  onOnline?: () => void;
  /** Seed the orchestrator's public URL so a Wake click can fire the browser
   * trigger immediately, without first probing /api/orchestrator/health just
   * to learn the URL. */
  initialDirectUrl?: string;
}): UseOrchestratorStatus {
  const { autoWake = false, onOnline, initialDirectUrl } = options ?? {};

  const [state, setState] = useState<OrchestratorState>(autoWake ? "waking" : "offline");
  const [directUrl, setDirectUrl] = useState<string | undefined>(initialDirectUrl);
  const [countdown, setCountdown] = useState(autoWake ? WAKE_WINDOW_S : 0);
  const [reason, setReason] = useState<string | undefined>();

  const mounted = useRef(true);
  const timers = useRef<ReturnType<typeof setInterval>[]>([]);
  const pollTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inFlight = useRef(false);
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
    (d?: string) => {
      if (!mounted.current) return;
      clearTimers();
      setCountdown(0);
      setReason(undefined);
      if (d !== undefined) setDirectUrl(d);
      const wasOnline = stateRef.current === "online";
      stateRef.current = "online";
      setState("online");
      if (!wasOnline) {
        onOnlineRef.current?.();
        announceOnline();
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

  // Single health probe against our own proxy. Resolves to whether the
  // orchestrator is online, and refreshes directUrl. Never throws.
  const probe = useCallback(async (): Promise<boolean> => {
    if (inFlight.current) return stateRef.current === "online";
    inFlight.current = true;
    try {
      const res = await fetch("/api/orchestrator/health", { cache: "no-store" });
      const data = (await res.json().catch(() => null)) as HealthResponse | null;
      if (data?.directUrl && mounted.current) setDirectUrl(data.directUrl);
      if (data?.online) {
        becomeOnline(data.directUrl);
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
    if (stateRef.current === "waking") return;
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

    const display = setInterval(() => {
      if (!mounted.current) return;
      const remain = Math.max(0, Math.ceil((endAt - Date.now()) / 1000));
      setCountdown(remain);
      if (remain <= 0 && stateRef.current === "waking") {
        endWakeOffline("booting");
      }
    }, 250);
    timers.current = [display];

    void (async () => {
      let url = directUrlRef.current;
      if (!url) {
        try {
          const res = await fetch("/api/orchestrator/health", { cache: "no-store" });
          const d = (await res.json().catch(() => null)) as HealthResponse | null;
          if (!mounted.current || stateRef.current !== "waking") return;
          if (d?.online) {
            becomeOnline(d.directUrl);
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
        // THE TRIGGER: one real request from this browser to the orchestrator,
        // like a manual visit. Render holds it and boots the container. We hit
        // /health so an already-awake service answers 200 instead of a 404 in
        // the console. Opaque response (no CORS) — ignored; readiness is
        // detected by the polls below.
        fetch(`${url.replace(/\/+$/, "")}/health`, {
          mode: "no-cors",
          cache: "no-store",
          signal: AbortSignal.timeout(WAKE_WINDOW_S * 1000),
        }).catch(() => {});
      } else {
        // No public https URL to hit from the browser. Fall back to the server
        // holding ONE request — never a retry storm.
        try {
          const res = await fetch("/api/orchestrator/wake", { method: "POST", cache: "no-store" });
          const d = (await res.json().catch(() => null)) as WakeResponse | null;
          if (!mounted.current || stateRef.current !== "waking") return;
          if (d?.directUrl) setDirectUrl(d.directUrl);
          if (d?.online) {
            becomeOnline(d.directUrl);
            return;
          }
          if (d?.reason && d.reason !== "booting") {
            endWakeOffline(d.reason);
            return;
          }
        } catch {
          /* fall through to polling; the display countdown is the safety net */
        }
      }

      const tick = async () => {
        if (!mounted.current || stateRef.current !== "waking") return;
        if (Date.now() >= endAt) return;
        const online = await probe();
        if (online || !mounted.current || stateRef.current !== "waking") return;
        pollTimer.current = setTimeout(tick, POLL_EVERY_MS);
      };
      pollTimer.current = setTimeout(tick, FIRST_POLL_MS);
    })();
  }, [becomeOnline, endWakeOffline, clearTimers, probe]);

  useEffect(() => {
    mounted.current = true;
    if (autoWake) wake();
    return () => {
      mounted.current = false;
      clearTimers();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const adopt = () => becomeOnline();
    onlineSubscribers.add(adopt);
    return () => {
      onlineSubscribers.delete(adopt);
    };
  }, [becomeOnline]);

  return { state, directUrl, countdown, reason, refresh, wake };
}
