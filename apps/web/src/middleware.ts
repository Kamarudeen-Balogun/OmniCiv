import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";
import { AUTH_DISABLED } from "@/lib/flags";

/**
 * Root middleware — runs on every matched request. It (1) refreshes the
 * Supabase session cookie so Server Components see a live session, and
 * (2) gates the authenticated app surface.
 *
 * Dev fallback: if Supabase isn't configured (no env), the app stays open so
 * a fresh clone runs without credentials — we never lock the user out of a
 * misconfigured install.
 *
 * Demo mode: when NEXT_PUBLIC_AUTH_DISABLED=true the gate is bypassed entirely
 * (see @/lib/flags) so the full app can be reviewed before auth is wired up.
 */

// Routes reachable without a session.
// `/api/human-challenge` mints the signup "prove you're human" question and is
// fetched client-side from the public login page. It must stay open, or the
// "New question" control silently no-ops and an expired server-rendered
// challenge can never be refreshed — for exactly the logged-out users signing up.
// `/api/search` is the ⌘K index: the route itself returns an empty index
// without a session (methods are login-gated too), so the middleware must not
// 307 an anonymous palette open to /login first — the palette would follow the
// redirect, read the login page's HTML instead of JSON, and never learn the
// index is empty by design.
// The marketing/docs/legal surface (`/`, `/docs`, `/terms`, `/privacy`),
// the contact page (`/contact`) and the public engine-verification page
// (`/verify`) and try-it page (`/try`) are public and crawlable — they must
// never redirect a logged-out visitor to /login.
const PUBLIC_PATHS = new Set<string>([
  "/",
  "/login",
  "/try",
  "/verify",
  "/donate",
  "/contact",
  "/api/human-challenge",
  "/api/search",
  "/docs",
  "/terms",
  "/privacy",
]);
// Prefixes that must always pass (auth exchange, framework internals, public
// docs pages at /docs/<slug>, public read-only shared reports at /r/<token> and
// public certificate verification at /c/<code> — the unguessable token/code
// is the auth; the public engine-verification page at /verify and its
// canned-run endpoint at /api/verify; the public API at /api/v1/ — Bearer
// key auth, no session; the ops seed endpoint at /api/dev/seed and the
// testing-account refresh at /api/admin/refresh-testing-account —
// x-seed-token auth, no session: the route itself enforces the
// token-or-admin check, so the middleware must not 307 a token-only
// caller to /login first, or the auto-publish workflow's plan GET
// follows the redirect and reads the login page's HTML instead of JSON
// — that killed run #2 and stalled run #3).
const PUBLIC_PREFIXES = ["/auth/", "/invite/", "/_next/", "/api/compute", "/api/verify", "/api/v1/", "/api/dev/seed", "/api/admin/refresh-testing-account", "/r/", "/c/", "/docs/"];

// Next's generated metadata routes must be fetchable with NO session — crawlers,
// search engines and social unfurlers hit them logged-out. The matcher below
// already lets image extensions (.svg/.png/…) skip middleware, but robots.txt,
// sitemap.xml, the web manifest and the extensionless OG/Twitter/apple-icon
// routes are NOT excluded there, so without this they'd redirect to /login and
// break previews + indexing. Matched by basename to also cover a hashed/.png
// variant (e.g. /opengraph-image, /opengraph-image.png).
const PUBLIC_METADATA = [
  "/robots.txt",
  "/sitemap.xml",
  "/manifest.webmanifest",
  // The service worker script must load with no session — a stale or missing
  // session cookie must never turn it into a /login redirect.
  "/sw.js",
  "/opengraph-image",
  "/twitter-image",
  "/apple-icon",
  "/icon",
];

function isPublic(pathname: string): boolean {
  if (PUBLIC_PATHS.has(pathname)) return true;
  if (PUBLIC_METADATA.some((p) => pathname === p || pathname.startsWith(p + "."))) return true;
  return PUBLIC_PREFIXES.some((p) => pathname.startsWith(p));
}

/**
 * Public content routes that never read the session, so the middleware must
 * not pay for a Supabase Auth round trip (`getUser()`) on them. `/login` is
 * deliberately NOT skipped — the bounce for signed-in users needs the user —
 * and neither are `/auth/*` (the callback exchange) nor `/_next/*` (RSC
 * payloads for client navigations to protected pages).
 */
function needsNoSession(pathname: string): boolean {
  if (pathname === "/login" || pathname.startsWith("/auth/") || pathname.startsWith("/_next/")) {
    return false;
  }
  return isPublic(pathname);
}

/** Copy cookies set on `source` (refreshed session) onto a redirect response. */
function carryCookies(source: NextResponse, target: NextResponse): NextResponse {
  source.cookies.getAll().forEach((cookie) => target.cookies.set(cookie));
  return target;
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Public content that never reads the session: skip the Auth round trip
  // entirely. The landing page, docs, shared reports and the compute proxy
  // all served slower for a session nobody uses there, and every wizard run
  // paid for one. The session cookie simply isn't refreshed on these routes;
  // the next protected navigation refreshes it.
  if (needsNoSession(pathname)) return NextResponse.next();

  const { response, user, configured } = await updateSession(request);

  // Demo mode → app fully open. Only redirect /login to the dashboard so a
  // stale bookmark still lands somewhere useful; everything else passes.
  if (AUTH_DISABLED) {
    if (pathname === "/login") {
      const redirect = request.nextUrl.clone();
      redirect.pathname = "/dashboard";
      redirect.search = "";
      return carryCookies(response, NextResponse.redirect(redirect));
    }
    return response;
  }

  // Not configured → open app (dev). Still return the (no-op) response.
  if (!configured) return response;

  // Unauthenticated visitor hitting a protected route → send to /login?next=…
  if (!user && !isPublic(pathname)) {
    const redirect = request.nextUrl.clone();
    redirect.pathname = "/login";
    redirect.search = `?next=${encodeURIComponent(pathname)}`;
    return carryCookies(response, NextResponse.redirect(redirect));
  }

  // Authenticated user hitting /login → bounce to the dashboard.
  if (user && pathname === "/login") {
    const redirect = request.nextUrl.clone();
    redirect.pathname = "/dashboard";
    redirect.search = "";
    return carryCookies(response, NextResponse.redirect(redirect));
  }

  return response;
}

export const config = {
  // Run on everything except static assets and image files.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)"],
};
