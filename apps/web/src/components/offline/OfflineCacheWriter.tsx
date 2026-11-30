"use client";

import { useEffect } from "react";
import { offlineDb, indexedDbAvailable, type CachedAnalysis } from "@/lib/offline/db";

/**
 * Snapshots a saved analysis into the offline store when its detail page is
 * opened while online. Headline results only — the full worked calculation
 * stays server-side, and the cached copy is labelled as such wherever it is
 * shown. Renders nothing; a failed write is swallowed (offline caching is a
 * convenience, never a reason to break the page).
 */
export function OfflineCacheWriter({ analysis }: { analysis: CachedAnalysis }) {
  useEffect(() => {
    if (!indexedDbAvailable()) return;
    void offlineDb.cachedAnalyses
      .put({ ...analysis, cachedAt: Date.now() })
      .catch(() => {});
  }, [analysis]);
  return null;
}
