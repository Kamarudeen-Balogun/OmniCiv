"use client";

import { useEffect } from "react";
import { processOutbox } from "@/lib/offline/sync";

/**
 * Drives the outbox: whenever the browser comes back online (or the tab
 * becomes visible again while online) any queued field runs are sent through
 * the engine and saved. Mounted once in the app shell; renders nothing.
 * The /offline page also offers a manual "Sync now".
 */
export function OfflineSyncer() {
  useEffect(() => {
    const maybeSync = () => {
      if (navigator.onLine) void processOutbox();
    };
    const onVisible = () => {
      if (!document.hidden) maybeSync();
    };
    // A fresh load with a connection picks up anything queued last session.
    maybeSync();
    window.addEventListener("online", maybeSync);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.removeEventListener("online", maybeSync);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);
  return null;
}
