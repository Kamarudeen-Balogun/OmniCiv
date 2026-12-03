/**
 * Per-request session overlay for the server Supabase client (2026-12-03,
 * session dies too often).
 *
 * THE PROBLEM: every db function builds a FRESH server client from the
 * same stale request cookies, and every PostgREST query calls
 * `_getSessionToken()` → `getSession()`, which refreshes on demand
 * whenever the access token is inside its 90 s margin. In a Server
 * Component `cookies().set()` throws and @supabase/ssr swallows it, so
 * a rotation is never persisted in-request: one slow render presents
 * the SAME refresh token to GoTrue over and over, spaced by query
 * latency, and any presentation more than 10 s after the first
 * (GoTrue's reuse window) REVOKES the whole refresh-token family.
 *
 * THE FIX: the storage adapter records what THIS request's client
 * saved into an in-memory overlay, and `getAll()` prefers the overlay
 * over the (stale, unwritable) request cookies. The first query in a
 * request refreshes once; every later query reads the fresh tokens
 * from the overlay and never presents the stale token again. The
 * overlay is created per request (React `cache()` in server.ts), so
 * sessions never leak between requests or users — it only ever holds
 * the session this request's own cookies presented.
 *
 * The adapter wraps any underlying cookie store with the @supabase/ssr
 * `{ getAll, setAll }` shape. `setAll` still attempts the real store
 * first (it works in middleware and Route Handlers); the try/catch is
 * only for Server Components, where the overlay is the whole point.
 * Removals (empty value or `maxAge: 0`) delete from the overlay, so a
 * genuinely dead session is never resurrected from it.
 */

export interface CookieListItem {
  name: string;
  value: string;
  options?: { maxAge?: number; [key: string]: unknown };
}

export interface CookieStoreAdapter {
  getAll(): { name: string; value: string }[];
  setAll(cookiesToSet: CookieListItem[]): void;
}

export interface SessionOverlayAdapter extends CookieStoreAdapter {
  /** Test visibility: what this request's client has saved. */
  snapshot(): Map<string, string>;
}

export function createSessionOverlayAdapter(underlying: CookieStoreAdapter): SessionOverlayAdapter {
  const overlay = new Map<string, string>();

  return {
    getAll() {
      const fromStore = underlying.getAll();
      const out = fromStore.map((c) =>
        overlay.has(c.name) ? { name: c.name, value: overlay.get(c.name) as string } : c,
      );
      for (const [name, value] of overlay) {
        if (!fromStore.some((c) => c.name === name)) out.push({ name, value });
      }
      return out;
    },
    setAll(cookiesToSet) {
      for (const { name, value, options } of cookiesToSet) {
        if (!value || options?.maxAge === 0) overlay.delete(name);
        else overlay.set(name, value);
      }
      try {
        underlying.setAll(cookiesToSet);
      } catch {
        // Server Components: `cookies().set()` throws and @supabase/ssr
        // swallows it. The overlay above already recorded the write, so
        // this request's later reads still see the fresh session.
      }
    },
    snapshot() {
      return new Map(overlay);
    },
  };
}
