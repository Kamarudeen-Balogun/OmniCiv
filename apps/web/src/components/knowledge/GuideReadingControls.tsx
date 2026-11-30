"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import {
  getGuideProgress,
  isGuideBookmarked,
  toggleGuideBookmark,
} from "@/lib/knowledge/guide-reading";

/**
 * GuideReadingControls — the reader's own marks on a chapter: a bookmark
 * toggle ("read this later") and, when a previous visit got part-way
 * through, a Resume button that jumps back to the saved position. Both live
 * in the browser only (lib/knowledge/guide-reading), never in the database.
 */
export function GuideReadingControls({ slug }: { slug: string }) {
  const [bookmarked, setBookmarked] = useState(false);
  const [savedPct, setSavedPct] = useState<number | null>(null);
  const [savedY, setSavedY] = useState(0);

  useEffect(() => {
    setBookmarked(isGuideBookmarked(slug));
    const saved = getGuideProgress(slug);
    if (saved && saved.pct >= 5 && saved.pct < 95) {
      setSavedPct(Math.round(saved.pct));
      setSavedY(saved.scrollY);
    } else {
      setSavedPct(null);
    }
  }, [slug]);

  function onToggle() {
    setBookmarked(toggleGuideBookmark(slug));
  }

  function onResume() {
    window.scrollTo({ top: savedY, behavior: "smooth" });
  }

  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={onToggle}
        aria-pressed={bookmarked}
        className={[
          "btn h-10",
          bookmarked ? "btn-primary" : "btn-soft",
        ].join(" ")}
      >
        <Icon
          name="bookmark"
          size={15}
          fill={bookmarked ? "currentColor" : "none"}
        />
        {bookmarked ? "Bookmarked" : "Bookmark"}
      </button>
      {savedPct !== null ? (
        <button type="button" onClick={onResume} className="btn btn-ghost h-10">
          <Icon name="clock" size={15} /> Resume — {savedPct}% read
        </button>
      ) : null}
    </span>
  );
}
