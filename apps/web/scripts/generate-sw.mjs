/**
 * Service-worker generation (Workbox, Apache-2.0).
 *
 * Runs as the `postbuild` step (`pnpm build` → `next build` → this), so the
 * worker is generated from the build that is actually being deployed — the
 * precache list always matches the shipped JS/CSS. The output
 * `public/sw.js` is a build artifact and is NOT committed.
 *
 * Caching policy (deliberately conservative — data is never cached):
 * - App shell + static assets: precached (hashed JS/CSS, icons, manifest).
 * - Navigations (documents): NetworkFirst with a 5 s timeout, then the
 *   cached copy of a page already visited. Pages never visited while online
 *   simply fail offline — the banner says so.
 * - `/_next/static/*` and Google Fonts: CacheFirst / StaleWhileRevalidate.
 * - Everything else (API routes, Supabase, auth): NetworkOnly — the worker
 *   never serves or stores data, auth state, or computed results. Saved
 *   results offline come from the Dexie store, not the worker.
 */
import { generateSW } from "workbox-build";

const out = await generateSW({
  swDest: "public/sw.js",
  globDirectory: ".",
  globPatterns: ["public/**/*.{png,svg,ico,webmanifest}", ".next/static/**/*.{js,css,woff2}"],
  modifyURLPrefix: {
    public: "",
    ".next/static": "/_next/static",
  },
  skipWaiting: true,
  clientsClaim: true,
  cleanupOutdatedCaches: true,
  runtimeCaching: [
    {
      // Document navigations: live when possible, cached page when offline.
      urlPattern: ({ request }) => request.mode === "navigate",
      handler: "NetworkFirst",
      options: {
        cacheName: "omniciv-pages",
        networkTimeoutSeconds: 5,
        cacheableResponse: { statuses: [0, 200] },
        expiration: { maxEntries: 50, maxAgeSeconds: 7 * 24 * 60 * 60 },
      },
    },
    {
      // Hashed Next.js chunks: immutable by content hash.
      urlPattern: ({ url }) => url.pathname.startsWith("/_next/static/"),
      handler: "CacheFirst",
      options: {
        cacheName: "omniciv-static",
        cacheableResponse: { statuses: [0, 200] },
        expiration: { maxEntries: 200, maxAgeSeconds: 30 * 24 * 60 * 60 },
      },
    },
    {
      // Google Fonts (the only third-party origin the shell loads).
      urlPattern: ({ url }) =>
        url.origin === "https://fonts.googleapis.com" || url.origin === "https://fonts.gstatic.com",
      handler: "StaleWhileRevalidate",
      options: {
        cacheName: "omniciv-fonts",
        cacheableResponse: { statuses: [0, 200] },
        expiration: { maxEntries: 30, maxAgeSeconds: 30 * 24 * 60 * 60 },
      },
    },
  ],
});

console.log(
  `service worker written: ${out.count} files precached (${out.size} bytes), ${out.warnings.length} warnings`,
);
for (const warning of out.warnings) console.warn(`  workbox: ${warning}`);
