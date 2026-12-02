"use client";

import { useCallback, useEffect, useRef, useSyncExternalStore } from "react";
import {
  ENGINE_LAST_KNOWN_COOKIE,
  ENGINE_LAST_KNOWN_MAX_AGE_S,
} from "@/lib/engine-known";

// Shared client-side engine status + wake orchestration, used by the sidebar
// status pill, the Settings system status, and the two wizard wake panels.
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
// All timers are cleared on unmount; the shared store is updated, never a
// setState after unmount (there is no per-instance state left to leak).
//
// SINGLE SHARED SOURCE OF TRUTH (2026-12-02, P2): every instance reads ONE
// module-level snapshot via useSyncExternalStore, so the sidebar pill and the
// Settings status can never disagree — no "Checking…" in one place while the
// other already says "Engine online". A surface that mounts after another one
// already resolved (e.g. navigating to Settings with the sidebar online)
// starts from that known state at once and probes nothing. Concurrent probes
// share ONE in-flight /api/health fetch, and the 60 s online heartbeat is a
// single module-level interval no matter how many surfaces are mounted.
// Only the wake driver may move the shared state out of "waking": a probe that
// resolves while a wake is in progress can flip the store to online (the engine
// is up — the wake is over), never back to offline, so a wake is never
// clobbered by a stray probe answer.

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

// ── Shared snapshot: the one source of truth ───────────────────────────────

type SharedEngineSnapshot = {
  /** True once any probe, seed or wake has resolved at least once. */
  known: boolean;
  state: EngineState;
  version?: string;
  directUrl?: string;
  reason?: string;
  /**
   * Version of the last engine seen online (from localStorage, or from a
   * probe this session) — shown while re-checking so the pill never
   * flaps back to a bare "Checking engine…" on every page load (re-run
   * failure 10, 2026-12-02). It is labelled as last-known, never as
   * live: the live state is `state`, and the pill says "rechecking"
   * while a probe is in flight.
   */
  lastKnownVersion?: string;
  /**
   * Seconds left in the wake window. WAKE_WINDOW_S before a wake starts, so a
   * wake panel's first paint already reads "~90s" instead of "~0s"; 0 otherwise.
   * The driver publishes it as the seconds change, so every surface shows the
   * same live countdown.
   */
  countdown: number;
};

/** What the server renders before any client knowledge exists. */
const SERVER_SNAPSHOT: SharedEngineSnapshot = {
  known: false,
  state: "checking",
  countdown: WAKE_WINDOW_S,
};

/** Last engine seen online, persisted across page loads so a fresh load
 *  can show the last-known-good version while it re-checks (failure 10).
 *  Read once at module init, client-side only — the server snapshot above
 *  stays bare, and useSyncExternalStore reconciles the two after
 *  hydration, so there is no hydration mismatch. Entries older than 7
 *  days are dropped: a version from a week ago is not "known good". */
const STORED_ENGINE_KEY = "omniciv:engine-status:v1";
const STORED_ENGINE_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;
type StoredEngineStatus = { version?: string; directUrl?: string; at?: number };
function loadStoredEngineStatus(): StoredEngineStatus | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORED_ENGINE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredEngineStatus;
    if (!parsed || typeof parsed !== "object") return null;
    if (typeof parsed.at === "number" && Date.now() - parsed.at > STORED_ENGINE_MAX_AGE_MS) return null;
    if (!parsed.version && !parsed.directUrl) return null;
    return parsed;
  } catch {
    return null;
  }
}
function storeEngineStatus(version?: string, directUrl?: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      STORED_ENGINE_KEY,
      JSON.stringify({ version, directUrl, at: Date.now() }),
    );
  } catch {
    /* private mode — the pill just re-checks from scratch */
  }
  // Mirror the version into a cookie so the server's first paint can show
  // the last-known version while re-checking instead of a bare
  // "Checking engine…" (re-run failure 10, 2026-12-02). Same 7-day rule as
  // the localStorage entry; version only, no identity. Best-effort: a
  // cookie failure never blocks the store.
  if (version) {
    try {
      window.document.cookie = `${ENGINE_LAST_KNOWN_COOKIE}=${encodeURIComponent(version)}; max-age=${ENGINE_LAST_KNOWN_MAX_AGE_S}; path=/; SameSite=Lax`;
    } catch {
      /* ignore — localStorage still covers the client */
    }
  }
}

const storedEngine = loadStoredEngineStatus();
let sharedSnapshot: SharedEngineSnapshot = storedEngine
  ? {
      ...SERVER_SNAPSHOT,
      // Last-known only — `version` stays unset until a live probe
      // confirms the engine, so no surface can mistake the stored
      // version for a live one.
      lastKnownVersion: storedEngine.version,
      directUrl: storedEngine.directUrl,
    }
  : SERVER_SNAPSHOT; // same reference until the first publish, so hydration reads the identical snapshot
const sharedListeners = new Set<() => void>();
function getSharedSnapshot(): SharedEngineSnapshot {
  return sharedSnapshot;
}
function getServerSnapshot(): SharedEngineSnapshot {
  return SERVER_SNAPSHOT;
}
function subscribeShared(fn: () => void): () => void {
  sharedListeners.add(fn);
  return () => {
    sharedListeners.delete(fn);
  };
}
function publishShared(patch: Partial<SharedEngineSnapshot>) {
  sharedSnapshot = { ...sharedSnapshot, ...patch };
  sharedListeners.forEach((fn) => fn());
}

// ── Shared probe: one in-flight /api/health fetch ──────────────────────────

type ProbeResult = { online: boolean; version?: string; directUrl?: string };
let sharedProbePromise: Promise<ProbeResult> | null = null;

/**
 * Single health probe against our own proxy. Concurrent callers share the one
 * in-flight fetch instead of each firing their own — probing a sleeping engine
 * twice at once is exactly the kind of burst that trips Render's hibernate
 * rate-limit. Never throws. The in-flight slot clears once settled, so a probe
 * started afterwards fetches fresh.
 */
function sharedProbe(): Promise<ProbeResult> {
  if (sharedProbePromise) return sharedProbePromise;
  sharedProbePromise = (async (): Promise<ProbeResult> => {
    try {
      const res = await fetch("/api/health", { cache: "no-store" });
      const data = (await res.json().catch(() => null)) as HealthResponse | null;
      return { online: data?.online === true, version: data?.version, directUrl: data?.directUrl };
    } catch {
      return { online: false };
    }
  })();
  // Settles before .then continuations run, so a probe started from a
  // continuation correctly gets a new fetch rather than the settled one.
  void sharedProbePromise.finally(() => {
    sharedProbePromise = null;
  });
  return sharedProbePromise;
}

/**
 * Fold a probe answer into the shared store. A probe that resolves while a
 * wake is in progress may only end it early with "online" — an offline answer
 * there just means "not up yet", and the wake driver's own polls decide when
 * the wake is over. Never clobbers "waking" with "offline".
 */
function publishProbeResult(r: ProbeResult) {
  const cur = sharedSnapshot;
  if (cur.state === "waking") {
    if (r.online) {
      const version = r.version ?? cur.version;
      storeEngineStatus(version, r.directUrl ?? cur.directUrl);
      publishShared({
        known: true,
        state: "online",
        version,
        lastKnownVersion: version ?? cur.lastKnownVersion,
        directUrl: r.directUrl ?? cur.directUrl,
        countdown: 0,
        reason: undefined,
      });
    }
    return;
  }
  const version = r.online ? (r.version ?? cur.version) : cur.version;
  if (r.online) storeEngineStatus(version, r.directUrl ?? cur.directUrl);
  publishShared({
    known: true,
    state: r.online ? "online" : "offline",
    version,
    lastKnownVersion: r.online ? (version ?? cur.lastKnownVersion) : cur.lastKnownVersion,
    directUrl: r.directUrl ?? cur.directUrl,
    countdown: 0,
    reason: r.online ? undefined : cur.reason,
  });
}

// ── Shared online heartbeat: one interval, however many surfaces ───────────
// Runs ONLY while online, to notice the engine going to sleep — that hits an
// awake engine, no rate-limit. We never poll while offline/asleep: repeatedly
// touching a hibernating Render service trips its wake rate-limit, and an
// asleep engine only changes when someone wakes it (a wake through our UI
// publishes to the store, no probe needed).
// A single failed heartbeat never declares the engine asleep: one miss is a
// transient blip (a slow proxy, a dropped packet), and flipping the pill to
// "Asleep" on it was half the flap in re-run failure 10. Only the SECOND
// consecutive miss publishes offline — the next tick re-probes anyway, so a
// genuinely sleeping engine is still noticed within two intervals.
let heartbeatMisses = 0;
const heartbeatWanters = new Map<object, number>();
let heartbeatTimer: ReturnType<typeof setInterval> | null = null;
function restartHeartbeat() {
  if (heartbeatTimer !== null) {
    clearInterval(heartbeatTimer);
    heartbeatTimer = null;
  }
  if (heartbeatWanters.size === 0) return;
  const ms = Math.min(...heartbeatWanters.values());
  heartbeatTimer = setInterval(() => {
    if (sharedSnapshot.state !== "online") {
      heartbeatMisses = 0;
      return;
    }
    void sharedProbe().then((r) => {
      if (sharedSnapshot.state !== "online") {
        heartbeatMisses = 0;
        return;
      }
      if (r.online) {
        heartbeatMisses = 0;
        publishProbeResult(r);
        return;
      }
      heartbeatMisses += 1;
      if (heartbeatMisses >= 2) {
        heartbeatMisses = 0;
        publishProbeResult(r);
      }
      // One miss: stay online, let the next tick decide.
    });
  }, ms);
}

// ── Wake driver: exactly one instance drives a wake at a time ──────────────
// The driver owns the countdown interval and the trigger + readiness polls;
// every other instance just renders the shared "waking" state (with the same
// live countdown) and its Wake button stays hidden — it only renders while
// offline — so a second wake can never start on top of the first.
let wakeDriverToken: object | null = null;

export type UseEngineStatus = {
  state: EngineState;
  version?: string;
  directUrl?: string;
  /** Version of the last engine seen online (this session or a previous
   *  page load) — for display while re-checking, never as a live claim. */
  lastKnownVersion?: string;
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
  /** Probe health once on mount (sidebar pill). Skipped when the shared store
   * already knows the state — a surface mounting onto known state renders it
   * at once and probes nothing. */
  autoCheck?: boolean;
  /** Trigger a wake immediately on mount (run-failure panel). */
  autoWake?: boolean;
  /** Re-probe on this interval while ONLINE (ms) to notice it sleeping; 0 disables.
   * The interval is shared: one probe per tick no matter how many surfaces mount. */
  refreshMs?: number;
  /** Called once on each transition into "online". */
  onOnline?: () => void;
  /**
   * Seed from a server-side check so a surface that already knows the status
   * (e.g. the dashboard, rendered with checkEngineHealth) shows the truth
   * immediately instead of a "checking…" flash. The seed only applies while
   * nothing is known yet — live shared knowledge wins over a seed rendered
   * seconds ago. The hook still re-verifies in the background on mount when
   * autoCheck is set, so a stale seed self-corrects.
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
  /**
   * Seed the last-known-good version from the server (read off the cookie
   * the client store writes — see lib/engine-known.ts) so the first paint
   * already shows it while re-checking. This seeds ONLY the last-known
   * display — never the live state: nothing here claims the engine is
   * online until a probe answers.
   */
  initialLastKnownVersion?: string;
}): UseEngineStatus {
  const {
    autoCheck = false,
    autoWake = false,
    refreshMs = 0,
    onOnline,
    initialOnline,
    initialVersion,
    initialDirectUrl,
    initialLastKnownVersion,
  } = options ?? {};

  // Every instance renders the same shared snapshot — this is what makes the
  // sidebar pill and the Settings status agree at all times.
  const snapshot = useSyncExternalStore(subscribeShared, getSharedSnapshot, getServerSnapshot);
  const { state, version, directUrl, countdown, reason, lastKnownVersion } = snapshot;

  const onOnlineRef = useRef(onOnline);
  onOnlineRef.current = onOnline;
  const prevStateRef = useRef(state);
  // The wake this instance drives, if any (module token — see wakeDriverToken).
  const driverTokenRef = useRef<object | null>(null);
  // Display/heartbeat intervals (setInterval ids).
  const timersRef = useRef<ReturnType<typeof setInterval>[]>([]);
  // The recursive readiness-poll timeout during a wake (setTimeout id).
  const pollTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cancelledRef = useRef(false);

  // Fire onOnline once per transition into "online", for every instance that
  // asked for it — whoever woke the engine (sidebar Wake, Settings Wake, or
  // this panel's own wake), the wizard panels rerun.
  useEffect(() => {
    if (snapshot.state === "online" && prevStateRef.current !== "online") {
      onOnlineRef.current?.();
    }
    prevStateRef.current = snapshot.state;
  }, [snapshot.state]);

  const clearWakeTimers = useCallback(() => {
    timersRef.current.forEach((t) => clearInterval(t));
    timersRef.current = [];
    if (pollTimerRef.current) {
      clearTimeout(pollTimerRef.current);
      pollTimerRef.current = null;
    }
  }, []);

  const stopDriving = useCallback(
    (token: object) => {
      if (wakeDriverToken !== token) return;
      wakeDriverToken = null;
      if (driverTokenRef.current === token) driverTokenRef.current = null;
      clearWakeTimers();
    },
    [clearWakeTimers],
  );

  const becomeOnline = useCallback(
    (v?: string, d?: string) => {
      // The engine is up, whoever observed it. If this instance was driving
      // the wake, hand it over — its loops see the shared state leave
      // "waking" and stop. onOnline fires from the transition effect above.
      if (driverTokenRef.current && wakeDriverToken === driverTokenRef.current) {
        wakeDriverToken = null;
        driverTokenRef.current = null;
        clearWakeTimers();
      }
      const version = v ?? sharedSnapshot.version;
      storeEngineStatus(version, d ?? sharedSnapshot.directUrl);
      publishShared({
        known: true,
        state: "online",
        version,
        lastKnownVersion: version ?? sharedSnapshot.lastKnownVersion,
        directUrl: d ?? sharedSnapshot.directUrl,
        countdown: 0,
        reason: undefined,
      });
    },
    [clearWakeTimers],
  );

  const endWake = useCallback(
    (token: object, why?: string) => {
      if (wakeDriverToken !== token) return;
      wakeDriverToken = null;
      if (driverTokenRef.current === token) driverTokenRef.current = null;
      clearWakeTimers();
      if (sharedSnapshot.state === "waking") {
        publishShared({ state: "offline", countdown: 0, reason: why });
      }
    },
    [clearWakeTimers],
  );

  const refresh = useCallback(() => {
    const cur = sharedSnapshot;
    if (cur.state === "waking") return; // don't fight a wake in progress
    // When a last-known version exists, re-check SILENTLY: the surfaces
    // already show it ("— rechecking"), so flipping the shared state to
    // "checking" would only make the pill and Settings visibly flap on
    // every page load (re-run failure 10). The probe's answer still
    // applies — online stays online, a real offline flips to asleep.
    if (cur.state !== "online" && !cur.lastKnownVersion) publishShared({ state: "checking" });
    void sharedProbe().then(publishProbeResult);
  }, []);

  // Kick off trigger + readiness detection for a wake this instance drives
  // (async, self-cleaning). See the wake-mechanism comment at the top.
  const runWakeDetection = useCallback(
    async (token: object, endAt: number) => {
      const stillDriving = () =>
        !cancelledRef.current && wakeDriverToken === token && sharedSnapshot.state === "waking";

      // Learn the engine's public URL if we don't have it yet (and catch an
      // engine that's already up). directUrl comes from env server-side, so this
      // works even if the engine itself doesn't answer. The probe is shared,
      // so this joins — never duplicates — any probe already in flight.
      let url = sharedSnapshot.directUrl;
      if (!url) {
        const r = await sharedProbe();
        if (!stillDriving()) return;
        if (r.online) {
          becomeOnline(r.version, r.directUrl);
          return;
        }
        if (r.directUrl) {
          url = r.directUrl;
          publishShared({ directUrl: url });
        }
      }
      if (!stillDriving()) return;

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
          if (!stillDriving()) return;
          if (d?.directUrl) publishShared({ directUrl: d.directUrl });
          if (d?.online) {
            becomeOnline(d.version, d.directUrl);
            return;
          }
          if (d?.reason && d.reason !== "booting") {
            // Hard stop (unreachable / not-configured / throttled) — surface it.
            endWake(token, d.reason);
            return;
          }
        } catch {
          /* fall through to polling; the display countdown is the safety net */
        }
      }

      // DETECT: gentle readiness polls. First a few seconds in (let the trigger
      // land), then every POLL_EVERY_MS. A shared probe flips us online and
      // clears the timers the instant the engine answers.
      const tick = async () => {
        if (!stillDriving()) return;
        if (Date.now() >= endAt) return; // the display countdown ends the wake
        const r = await sharedProbe();
        if (r.online) {
          becomeOnline(r.version, r.directUrl);
          return;
        }
        if (!stillDriving()) return;
        pollTimerRef.current = setTimeout(tick, POLL_EVERY_MS);
      };
      pollTimerRef.current = setTimeout(tick, FIRST_POLL_MS);
    },
    [becomeOnline, endWake],
  );

  const wake = useCallback(() => {
    if (cancelledRef.current) return;
    const cur = sharedSnapshot;
    // Already waking (another instance drives) or already up: nothing to do.
    // The waking surface renders the shared countdown; the online transition
    // fires onOnline for every instance that asked for it.
    if (cur.state === "waking" || cur.state === "online") return;
    const token: object = {};
    driverTokenRef.current = token;
    wakeDriverToken = token;
    publishShared({ known: true, state: "waking", countdown: WAKE_WINDOW_S, reason: undefined });
    const endAt = Date.now() + WAKE_WINDOW_S * 1000;

    // Display-only countdown; also the safety net that ends the wake if nothing
    // else resolved it (still booting past the window). Published only when the
    // displayed second changes, so the other surfaces re-render once a second.
    const display = setInterval(() => {
      if (cancelledRef.current || wakeDriverToken !== token) return;
      if (sharedSnapshot.state !== "waking") {
        stopDriving(token);
        return;
      }
      const remain = Math.max(0, Math.ceil((endAt - Date.now()) / 1000));
      if (remain !== sharedSnapshot.countdown) publishShared({ countdown: remain });
      if (remain <= 0) endWake(token, "booting");
    }, 250);
    timersRef.current = [display];

    void runWakeDetection(token, endAt);
  }, [endWake, runWakeDetection, stopDriving]);

  // Mount behaviour: seed, auto-wake (panel) or auto-check (pill). We skip the
  // on-mount probe when the shared store already knows the state (the sidebar
  // already checked health as it rendered, or a sibling probe resolved) — one
  // less request at page load, which matters when the engine is asleep and
  // every hit counts toward Render's hibernate rate-limit. A server seed only
  // applies while nothing is known yet.
  useEffect(() => {
    cancelledRef.current = false;
    // Seed the last-known display from the server cookie (never the live
    // state — only a probe may claim online). Applied whenever the store
    // has no last-known version yet, so the first paint already shows it.
    if (initialLastKnownVersion && !sharedSnapshot.lastKnownVersion) {
      publishShared({ lastKnownVersion: initialLastKnownVersion });
    }
    if (initialOnline !== undefined && !sharedSnapshot.known) {
      const version = initialVersion ?? sharedSnapshot.version;
      if (initialOnline) storeEngineStatus(version, initialDirectUrl ?? sharedSnapshot.directUrl);
      publishShared({
        known: true,
        state: initialOnline ? "online" : "offline",
        version,
        lastKnownVersion: initialOnline
          ? (version ?? sharedSnapshot.lastKnownVersion)
          : sharedSnapshot.lastKnownVersion,
        directUrl: initialDirectUrl ?? sharedSnapshot.directUrl,
        countdown: 0,
        reason: undefined,
      });
    } else if (initialDirectUrl && !sharedSnapshot.directUrl) {
      publishShared({ directUrl: initialDirectUrl });
    }

    if (autoWake) {
      const cur = sharedSnapshot;
      if (cur.state === "online") {
        // Already up (another surface woke it) — rerun now, no wake needed.
        onOnlineRef.current?.();
      } else if (cur.state !== "waking") {
        wake();
      }
      // Waking already: another instance drives; the online transition
      // fires onOnline for us.
    } else if (autoCheck && !sharedSnapshot.known) {
      refresh();
    } else if (!autoCheck && !autoWake && initialOnline === undefined && !sharedSnapshot.known && !sharedProbePromise) {
      // No probe, no seed, nothing known and nothing in flight: the old
      // behaviour for a bare hook was "offline", not a "checking…" that
      // would stick forever with no heartbeat to resolve it.
      publishShared({ state: "offline" });
    }

    // Shared online heartbeat: one interval for all mounted surfaces.
    let heartbeatToken: object | null = null;
    if (refreshMs > 0) {
      heartbeatToken = {};
      heartbeatWanters.set(heartbeatToken, refreshMs);
      restartHeartbeat();
    }

    return () => {
      cancelledRef.current = true;
      clearWakeTimers();
      // Abandoning a wake we drove: say so in the shared store, or every other
      // surface would read "Starting…" forever. The engine may still be
      // booting; the next Wake tap starts a fresh window.
      if (
        driverTokenRef.current &&
        wakeDriverToken === driverTokenRef.current &&
        sharedSnapshot.state === "waking"
      ) {
        wakeDriverToken = null;
        driverTokenRef.current = null;
        publishShared({ state: "offline", countdown: 0, reason: "booting" });
      }
      if (heartbeatToken) {
        heartbeatWanters.delete(heartbeatToken);
        restartHeartbeat();
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { state, version, directUrl, countdown, reason, lastKnownVersion, refresh, wake };
}
