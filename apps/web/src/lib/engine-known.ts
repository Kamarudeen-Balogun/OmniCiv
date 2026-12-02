/**
 * Last-known-good engine version, shared between the client store
 * (useEngineStatus) and the server's first paint (readLastKnownEngineVersion
 * in lib/compute/health.ts).
 *
 * The version is stored twice: localStorage (client read, instant after
 * hydration) and this cookie (server read, so the SSR first paint already
 * shows the last-known version while re-checking instead of a bare
 * "Checking engine…" — re-run failure 10, 2026-12-02). The cookie carries
 * only a version string ("0.1.0") — no identity, no secret — and the UI
 * never presents it as a live claim: it is always labelled as last-known
 * while a probe is in flight.
 */
export const ENGINE_LAST_KNOWN_COOKIE = "omniciv-engine-last-known";
/** Matches the localStorage rule in useEngineStatus: older than 7 days is
 *  not "known good". */
export const ENGINE_LAST_KNOWN_MAX_AGE_S = 7 * 24 * 60 * 60;
