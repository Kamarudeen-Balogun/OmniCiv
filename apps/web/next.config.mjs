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
  },
};

export default nextConfig;
