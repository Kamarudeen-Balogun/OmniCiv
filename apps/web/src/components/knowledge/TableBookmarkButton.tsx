"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import {
  isTableBookmarked,
  toggleTableBookmark,
} from "@/lib/knowledge/table-bookmarks";

/**
 * TableBookmarkButton — the bookmark toggle on a structured table page
 * (/knowledge/tables/[slug]). Same behaviour and styling as the guide and
 * reference buttons: a "read this later" mark kept in the browser only
 * (lib/knowledge/table-bookmarks), never in the database. Table slugs live
 * under their own key so they never collide with reference slugs on the
 * Saved page.
 */
export function TableBookmarkButton({ slug }: { slug: string }) {
  const [bookmarked, setBookmarked] = useState(false);

  useEffect(() => {
    setBookmarked(isTableBookmarked(slug));
  }, [slug]);

  function onToggle() {
    setBookmarked(toggleTableBookmark(slug));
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
