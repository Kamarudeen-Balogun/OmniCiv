"use client";

import { useEffect, useRef, useState } from "react";
import { saveGuideProgress } from "@/lib/knowledge/guide-reading";

/**
 * ReadingProgress — a thin bar pinned just under the top app bar that tracks
 * how far through the page the reader has scrolled. The whole window is the
 * scroll container (AppShell keeps the main column in normal flow), so we read
 * `window.scrollY` against the document height. Purely presentational and
 * `aria-hidden`; reduced-motion users lose only the width tween.
 *
 * With a `slug` (guide chapters), the furthest position is also saved to the
 * browser (lib/knowledge/guide-reading) so a returning reader gets a Resume
 * button — throttled to one write per second plus a final save on unmount.
 */
export function ReadingProgress({ slug }: { slug?: string }) {
  const [pct, setPct] = useState(0);
  const slugRef = useRef(slug);
  slugRef.current = slug;

  useEffect(() => {
    let lastSave = 0;
    const currentPct = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      return max > 0 ? Math.min(100, Math.max(0, (window.scrollY / max) * 100)) : 0;
    };
    const update = () => {
      const p = currentPct();
      setPct(p);
      const now = Date.now();
      if (slugRef.current && now - lastSave > 1000) {
        lastSave = now;
        saveGuideProgress(slugRef.current, p, window.scrollY);
      }
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      if (slugRef.current) saveGuideProgress(slugRef.current, currentPct(), window.scrollY);
    };
  }, []);

  return (
    <div className="reading-progress print:hidden" aria-hidden="true">
      <div className="reading-progress-bar" style={{ width: `${pct}%` }} />
    </div>
  );
}
