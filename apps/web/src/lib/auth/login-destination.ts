/**
 * Safe post-login destination (2026-12-02: sign-in landed on /app, a 404).
 *
 * `next` is user-controlled input: the middleware records whatever path an
 * unauthenticated visitor requested (`/login?next=<pathname>`), and the
 * login form used to honour ANY path starting with "/" — including dead
 * ones (`/app` has never been a route) and, worse, protocol-relative
 * `//host` values (an open redirect). The live failure: mide signed in
 * promptly on build da373a54 and landed on /app, which 404s.
 *
 * The rule is an allowlist of first path segments that are real routes of
 * this app. Anything else — a dead path, a non-page path (`/api/...`), a
 * loop back to `/login`, the bare `/`, an absolute URL, a protocol-relative
 * URL — falls back to /dashboard. The query string and hash of an allowed
 * path are preserved (`/projects/abc?tab=reports` still lands there).
 *
 * Pure, no imports: usable from the login form (client), the login
 * actions, and the auth callback (server) alike, so there is one
 * chokepoint instead of three copies of the check.
 */
const LOGIN_DESTINATION_SEGMENTS = new Set([
  // Authenticated app surface (app/(app) route groups).
  "dashboard",
  "projects",
  "analyses",
  "chat",
  "classes",
  "custom-calcs",
  "knowledge",
  "learn",
  "materials",
  "methods",
  "more",
  "notifications",
  "offline",
  "reports",
  "settings",
  "certificates",
  // Public pages a signed-in user may still land on.
  "try",
  "verify",
  "donate",
  "docs",
  "terms",
  "privacy",
  // Token/code routes (unguessable token is the auth).
  "invite",
  "r",
  "c",
]);

export function resolveLoginDestination(raw: string | null | undefined): string {
  if (typeof raw !== "string" || raw.length === 0) return "/dashboard";
  // Same-origin absolute path only: never protocol-relative (`//host`) or
  // an absolute URL — those would be an open redirect.
  if (!raw.startsWith("/") || raw.startsWith("//")) return "/dashboard";
  const pathname = raw.split(/[?#]/, 1)[0];
  if (pathname === "/") return "/dashboard";
  const segment = pathname.split("/")[1] ?? "";
  if (!LOGIN_DESTINATION_SEGMENTS.has(segment)) return "/dashboard";
  return raw;
}
