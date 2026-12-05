"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import {
  isKnowledgeBookmarked,
  toggleKnowledgeBookmark,
} from "@/lib/knowledge/knowledge-bookmarks";

/**
 * KnowledgeBookmarkButton — the bookmark toggle on a Knowledge detail page
 * (/knowledge/[slug]). Same behaviour and styling as the guide button
 * (GuideReadingControls): a "read this later" mark kept in the browser
 * only (lib/knowledge/knowledge-bookmarks), never in the database.
 */
export function KnowledgeBookmarkButton({ slug }: { slug: string }) {
  const [bookmarked, setBookmarked] = useState(false);

  useEffect(() => {
    setBookmarked(isKnowledgeBookmarked(slug));
  }, [slug]);

  function onToggle() {
    setBookmarked(toggleKnowledgeBookmark(slug));
  }

  return (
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
  );
}
