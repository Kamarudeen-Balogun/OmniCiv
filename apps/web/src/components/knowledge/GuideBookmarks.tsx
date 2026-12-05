"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { Route } from "next";
import { Icon } from "@/components/ui/Icon";
import { GUIDES } from "@/lib/data/guides";
import { getGuideBookmarks } from "@/lib/knowledge/guide-reading";

/**
 * The guides strip never renders the whole bookmark list inline: at most
 * MAX_SHOWN rows, then a link to the full Saved page. 100 bookmarks used
 * to push the whole page down — the strip stays the same height no matter
 * how many are saved.
 */
export const MAX_SAVED_SHOWN = 3;

/**
 * GuideBookmarks — the "read this later" strip at the top of the guides
 * index. Bookmarks live in the browser only, so this loads after mount
 * (nothing to show on the server render) and hides entirely when empty.
 */
export function GuideBookmarks() {
  const [slugs, setSlugs] = useState<string[] | null>(null);
  useEffect(() => {
    setSlugs(getGuideBookmarks());
  }, []);

  if (!slugs || slugs.length === 0) return null;
  const guides = slugs
    .map((s) => GUIDES.find((g) => g.slug === s))
    .filter((g): g is NonNullable<typeof g> => Boolean(g));
  if (guides.length === 0) return null;
  const shown = guides.slice(0, MAX_SAVED_SHOWN);
  const extra = guides.length - shown.length;

  return (
    <section className="mb-8">
      <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-faint">
        <Icon name="bookmark" size={14} />
        Bookmarked
      </div>
      <ul className="divide-y divide-border rounded-xl border border-border bg-surface">
        {shown.map((g) => (
          <li key={g.slug}>
            <Link
              href={`/knowledge/guides/${g.slug}` as Route}
              className="flex items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-surface-2"
            >
              <span className="min-w-0">
                <span className="block truncate text-sm font-medium">{g.title}</span>
                <span className="text-xs text-faint">~{g.minutes} min read</span>
              </span>
              <Icon name="chevron-right" size={16} className="shrink-0 text-faint" />
            </Link>
          </li>
        ))}
      </ul>
      {extra > 0 ? (
        <Link
          href="/knowledge/saved"
          className="mt-2 inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
        >
          View all {guides.length} bookmarked guides
          <Icon name="arrow-right" size={15} />
        </Link>
      ) : null}
    </section>
  );
}
