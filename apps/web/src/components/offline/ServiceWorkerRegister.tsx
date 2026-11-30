"use client";

import { useEffect } from "react";
import { Workbox } from "workbox-window";

/**
 * Registers the service worker (`/sw.js`, generated at build time by
 * workbox-build — see `scripts/generate-sw.mjs`). Mounted once in the app
 * shell. Registration is best-effort and silent: browsers without service
 * workers, or a missing build artifact, simply mean no offline shell — the
 * online app is never blocked by it. Updates apply on the next navigation
 * (the worker uses skipWaiting + clientsClaim).
 */
export function ServiceWorkerRegister() {
  useEffect(() => {
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;
    const wb = new Workbox("/sw.js");
    wb.register().catch(() => {
      // No service worker (unsupported browser, or the build artifact is
      // absent) — offline mode is unavailable, online use is unaffected.
    });
  }, []);
  return null;
}
