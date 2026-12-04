import { createServerClient } from "@supabase/ssr";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import {
  isTokenStale,
  readSessionFromCookies,
  storageKeyForSupabaseUrl,
} from "@/lib/supabase/session-cookies";
import { refreshSessionOnce } from "@/lib/supabase/refresh-coordinator";

/**
 * Refreshes the Supabase auth session on every request and returns the current
 * user plus the response carrying any refreshed session cookies. Called from
 * the root middleware. If Supabase env is absent we report `configured:false`
 * so the middleware can fall back to an open app (dev convenience) rather than
 * locking everyone out.
 *
 * SESSION SURVIVAL (2026-12-03): the access token lives 1 h (measured
 * Auth config: jwt_exp = 3600, rotation on, 10 s reuse window), so a
 * session that dies "very often" is a REFRESH failure, not natural
 * expiry. auth-js refreshes on demand whenever the token is inside
 * its 90 s margin, and its single-flight (`refreshingDeferred`),
 * failure cooldown and commit guard are all PER-CLIENT-INSTANCE —
 * but every middleware invocation builds a fresh client, so parallel
 * prefetch/RSC requests each presented the same stale refresh token;
 * any presentation more than 10 s after the first REVOKES the whole
 * token family. Worse, `createServerClient` registers an internal
 * `onAuthStateChange` listener, which schedules `_emitInitialSession`
 * → `__loadSession` on a microtask after construction — EVERY client
 * refreshes a stale stored session on its own, outside any
 * single-flight. The refresh below is therefore:
 *  - single-flighted across concurrent invocations
 *    (refresh-coordinator): one GoTrue presentation per token per
 *    rotation;
 *  - LAZY about clients: no client exists until the refresh outcome
 *    is known. The winner creates its client inside the refresh (its
 *    `_emitInitialSession` and its explicit refresh share one
 *    in-flight refresh via auth-js's per-client single-flight). A
 *    loser creates its client only AFTER the outcome, with the fresh
 *    session seeded into the storage read first, so its
 *    `_emitInitialSession` sees fresh tokens and never presents the
 *    stale one. A failed refresh that leaves no client behind makes
 *    no presentation at all.
 * A failed refresh never deletes the stored session here: if the
 * access token is still valid the user is verified with it, and if it
 * is expired we return no user WITHOUT another Auth call — a second
 * presentation of the same refresh token is what revokes families,
 * and the untouched cookies let the browser client still recover with
 * the refresh token when the failure was merely transient.
 */
export async function updateSession(request: NextRequest): Promise<{
  response: NextResponse;
  user: Awaited<ReturnType<ReturnType<typeof createServerClient>["auth"]["getUser"]>>["data"]["user"];
  configured: boolean;
}> {
  let response = NextResponse.next({ request });

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) {
    return { response, user: null, configured: false };
  }

  // Override for the storage read: a loser applies the winner's fresh
  // session, but only AFTER it is seeded here — set BEFORE the loser
  // client is created, so the client's `_emitInitialSession` (fired by
  // createServerClient's internal onAuthStateChange) reads fresh tokens
  // and never presents the stale one. The value is plain JSON, which
  // the ssr storage layer hands to auth-js as-is (the base64- encoding
  // only matters for the wire — setSession's _saveSession re-encodes
  // it properly when it writes the response cookies).
  let sessionOverride: { name: string; value: string } | null = null;

  const createClient = (): SupabaseClient =>
    createServerClient(url, key, {
      cookies: {
        getAll() {
          const all = request.cookies.getAll();
          if (!sessionOverride) return all;
          const filtered = all.filter(
            (c) =>
              c.name !== sessionOverride!.name &&
              !c.name.startsWith(`${sessionOverride!.name}.`),
          );
          return [...filtered, sessionOverride];
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
        },
      },
    });

  // Single-flighted refresh when the token is stale: the request's own
  // client would otherwise present the same refresh token as every
  // concurrent request (and as the render's per-query clients).
  const incoming = readSessionFromCookies(request.cookies.getAll());

  // FAST PATH (navigation-speed fix, 2026-12-04): the access token is
  // present and fresh (outside the 90 s refresh margin), so the session is
  // valid for gating and the Auth round trip is skipped — one fewer
  // Render → Supabase call on every navigation, including every RSC
  // payload. The render re-verifies the user server-side via
  // getSessionUser() (memoized per request), and the (app) layout redirects
  // to /login when the render finds no user, so a forged or revoked token
  // still lands on /login exactly as the getUser() path did. Only a stored
  // user object with a string id is trusted for the gate; anything else
  // falls through to the verified path below. The stale-token refresh flow
  // underneath is untouched.
  const storedUser = incoming?.user as { id?: unknown } | null | undefined;
  if (
    incoming &&
    incoming.refresh_token &&
    storedUser &&
    typeof storedUser.id === "string" &&
    !isTokenStale(incoming.expires_at * 1000)
  ) {
    return { response, user: incoming.user as User, configured: true };
  }

  if (incoming && incoming.refresh_token && isTokenStale(incoming.expires_at * 1000)) {
    // Closure-assigned `let`s are invisible to TS flow analysis after
    // the await (it still sees their initializers: `ranRefresh` as
    // `false`, `winnerClient` as `null`, so the winner branch narrows
    // to `never`). A state object avoids that: property types come
    // from the declaration, never from literal narrowing.
    const refreshState: { ran: boolean; client: SupabaseClient | null } = {
      ran: false,
      client: null,
    };
    const outcome = await refreshSessionOnce(incoming.refresh_token, async () => {
      refreshState.ran = true;
      // The winner's client is created here, inside the single-flight:
      // its `_emitInitialSession` and this getSession share one
      // in-flight refresh via auth-js's per-client single-flight, so
      // the winner presents the token exactly once. (getSession() is
      // the one-presentation path: _useSession → __loadSession
      // refreshes on demand exactly once when the stored token is
      // stale. refreshSession({ refresh_token }) would present the
      // token a second time — once inside _useSession, once
      // explicitly.)
      const client = createClient();
      refreshState.client = client;
      const { data } = await client.auth.getSession();
      return { session: data.session ?? null };
    });

    if (outcome.session) {
      if (refreshState.ran && refreshState.client) {
        // This invocation performed the refresh: its tokens are already
        // saved on this response (and on the request, for the render).
        // getSession() does not verify server-side, so verify the fresh
        // token with getUser() — it makes no refresh call, the token is
        // fresh. A transient verify failure still trusts the user
        // GoTrue verified when it issued the session moments ago.
        const {
          data: { user },
        } = await refreshState.client.auth.getUser();
        return { response, user: user ?? outcome.session.user, configured: true };
      }
      // A concurrent invocation refreshed first: this invocation has
      // NO client yet (so nothing has presented the stale token).
      // Seed the fresh session into the storage read BEFORE creating
      // the client, then apply it to this response (chunked cookies
      // via the library) and verify.
      sessionOverride = {
        name: storageKeyForSupabaseUrl(url),
        value: JSON.stringify(outcome.session),
      };
      const loserClient = createClient();
      const { data, error } = await loserClient.auth.setSession(outcome.session);
      if (!error && data.user) {
        return { response, user: data.user, configured: true };
      }
      // setSession's verification hiccuped, but GoTrue verified this
      // user when it issued the session moments ago.
      return { response, user: outcome.session.user, configured: true };
    }

    // The refresh failed. If the access token is still valid, the
    // session is usable — verify it without presenting the refresh
    // token again. (A client created here may retry the refresh once
    // via its `_emitInitialSession`; that is a first presentation of
    // a still-valid token after a transient failure, not a reuse
    // after the window, so it can only recover the session, never
    // revoke it for being late.)
    if (incoming.expires_at * 1000 > Date.now()) {
      const client = refreshState.client ?? createClient();
      const {
        data: { user },
      } = await client.auth.getUser();
      return { response, user, configured: true };
    }
    // Access token expired AND refresh failed: no user for this
    // request, and deliberately no further Auth call and no cookie
    // writes — the stored session stays untouched so a transient
    // failure can still recover on the next request, while a
    // genuinely revoked token lands on /login (never a 404).
    return { response, user: null, configured: true };
  }

  // IMPORTANT: getUser() (not getSession) so the token is verified server-side.
  const {
    data: { user },
  } = await createClient().auth.getUser();

  return { response, user, configured: true };
}
