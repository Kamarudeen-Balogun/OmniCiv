/**
 * Cross-request refresh single-flight for the middleware (2026-12-03,
 * session dies too often).
 *
 * THE PROBLEM: auth-js single-flights refreshes (`refreshingDeferred`),
 * cools down after failures, and guards commits — but ALL of that state
 * lives on one GoTrueClient instance, and every middleware invocation
 * builds a FRESH client. Parallel prefetch/RSC requests therefore each
 * present the same stale refresh token to GoTrue; GoTrue rotates on
 * first use and tolerates reuse only inside its 10 s window, so any
 * presentation spread further apart REVOKES the whole refresh-token
 * family and signs the user out. Next middleware runs in one Edge
 * worker per instance, so a module-level map IS shared by every
 * concurrent invocation in this isolate — it is the only
 * cross-request coordination available here, and it is exactly what
 * the per-instance auth-js guards cannot do.
 *
 * RULES:
 * - One GoTrue presentation per refresh token per rotation, ever.
 *   Concurrent callers share the winner's promise; a caller arriving
 *   after the refresh settled (within the TTL) reuses the fresh
 *   session instead of presenting the stale token again.
 * - The cached outcome covers failures too (same 60 s window as
 *   auth-js's own `REFRESH_FAILURE_COOLDOWN_MS`): a dead token is not
 *   hammered, and a transient failure is not retried into a revocation.
 * - Keys are raw refresh tokens held in server memory only, never
 *   logged, never persisted. Entries expire (TTL) and the map is
 *   capped, so it cannot grow without bound.
 */
import type { Session } from "@supabase/supabase-js";

export interface RefreshOutcome {
  session: Session | null;
}

/** Late arrivals reuse the settled outcome instead of re-presenting. */
const OUTCOME_TTL_MS = 60_000;
/** Bound the map: one entry per distinct stale token is plenty. */
const MAX_ENTRIES = 100;

interface Entry {
  promise: Promise<RefreshOutcome>;
  settledAt: number | null;
}

const inFlight = new Map<string, Entry>();

/**
 * Run `doRefresh` at most once per refresh token: concurrent callers
 * share the in-flight promise, and callers arriving within the TTL
 * after it settles reuse its outcome. `doRefresh` must never reject —
 * a rejection is converted to a `{ session: null }` outcome.
 */
export function refreshSessionOnce(
  refreshToken: string,
  doRefresh: () => Promise<RefreshOutcome>,
): Promise<RefreshOutcome> {
  const now = Date.now();
  const existing = inFlight.get(refreshToken);
  if (existing) {
    if (existing.settledAt === null || now - existing.settledAt <= OUTCOME_TTL_MS) {
      return existing.promise;
    }
    inFlight.delete(refreshToken);
  }
  if (inFlight.size >= MAX_ENTRIES) {
    const oldest = inFlight.keys().next().value;
    if (oldest !== undefined) inFlight.delete(oldest);
  }
  const entry: Entry = { promise: Promise.resolve({ session: null }), settledAt: null };
  entry.promise = doRefresh().then(
    (outcome) => {
      entry.settledAt = Date.now();
      return outcome;
    },
    () => {
      entry.settledAt = Date.now();
      return { session: null };
    },
  );
  inFlight.set(refreshToken, entry);
  return entry.promise;
}

/** Test-only: drop all cached outcomes so scenarios start clean. */
export function __clearRefreshCoordinatorForTests(): void {
  inFlight.clear();
}
