/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // PWA / offline support (Pillar 9): the service worker is generated at
  // build time by workbox-build (`pnpm build` runs `scripts/generate-sw.mjs`
  // as `postbuild`). It caches the app shell + static assets and pages
  // already visited; data and auth are never cached. Saved results offline
  // come from the Dexie store, not the worker.
  // Keep the app talking only to /api/* — no engineering math on the client
  // except the offline Pyodide core-calc path behind FEATURE_OFFLINE_PYODIDE.
  experimental: {
    typedRoutes: true,
    // 2026-12-03 intermittent-404 / stale-render fix: the Next 14 client
    // router cache reuses dynamic segments for 30 s (and static ones for
    // 5 min) on client-side navigation, so a page could show a stale
    // render — or a stale layout — that a fresh direct load did not
    // (the "Calculation reports needs review" link that appeared on a
    // client-side visit to Reports and vanished on a direct load).
    // Every gated page is force-dynamic and its data comes from the
    // server; refetching on every navigation is the honest behaviour.
    staleTimes: { dynamic: 0, static: 0 },
  },
  // Security headers (hardening batch, Dec 2026). The app previously sent
  // none, so any injected markup ran with the page's full authority.
  // - CSP: same-origin scripts/styles (the theme script + Tailwind/KaTeX
  //   inline styles need 'unsafe-inline'; Next's own inline bootstrap
  //   scripts need it too — a nonce setup would tighten this later).
  //   Images may be data: (logos/photos) or blob: (canvas exports);
  //   connections only to self, Supabase, and the two Render services.
  //   `http://localhost:*` is for local dev (engine/orchestrator on
  //   localhost) — it can only ever reach the visitor's own machine.
  //   If the service hostnames change, update connect-src here too.
  // - frame-ancestors 'none' + X-Frame-Options DENY: no clickjacking embed.
  // - Permissions-Policy: camera/mic only for this origin (the app uses
  //   both — photo solve + voice questions); geolocation off entirely.
  async headers() {
    const csp = [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline'",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob: https:",
      "font-src 'self' data:",
      "connect-src 'self' https://*.supabase.co wss://*.supabase.co https://omniciv-compute.onrender.com https://omniciv-orchestrator.onrender.com http://localhost:* ws://localhost:*",
      "worker-src 'self' blob:",
      "frame-ancestors 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "object-src 'none'",
      "upgrade-insecure-requests",
    ].join("; ");
    return [
      // Service-worker files must never be cached: a cached /sw.js is the
      // old worker, and an old worker serves the old build's documents
      // (the 2026-12-01 live check needed a fresh navigation after the
      // cecc35d5 deploy because hard reloads kept serving the old build).
      // These entries come first — Next matches headers in order.
      {
        source: "/sw.js",
        headers: [
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Service-Worker-Allowed", value: "/" },
        ],
      },
      {
        source: "/sw-activate-cleanup.js",
        headers: [{ key: "Cache-Control", value: "no-cache, no-store, must-revalidate" }],
      },
      {
        source: "/workbox-:file.js",
        headers: [{ key: "Cache-Control", value: "no-cache, no-store, must-revalidate" }],
      },
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: csp },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(self), microphone=(self), geolocation=()",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
