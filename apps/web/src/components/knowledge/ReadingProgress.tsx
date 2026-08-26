"use client";

import { useEffect, useState } from "react";

/**
 * ReadingProgress — a thin bar pinned just under the top app bar that tracks
 * how far through the page the reader has scrolled. The whole window is the
 * scroll container (AppShell keeps the main column in normal flow), so we read
 * `window.scrollY` against the document height. Purely presentational and
 * `aria-hidden`; reduced-motion users lose only the width tween.
 */
export function ReadingProgress() {
  const [pct, setPct] = useState(0);

  useEffect(() => {
    const update = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setPct(max > 0 ? Math.min(100, Math.max(0, (window.scrollY / max) * 100)) : 0);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  return (
    <div className="reading-progress" aria-hidden="true">
      <div className="reading-progress-bar" style={{ width: `${pct}%` }} />
    </div>
  );
}
