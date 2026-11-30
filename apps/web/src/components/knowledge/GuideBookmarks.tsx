"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { Route } from "next";
import { Icon } from "@/components/ui/Icon";
import { GUIDES } from "@/lib/data/guides";
import { getGuideBookmarks } from "@/lib/knowledge/guide-reading";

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

  return (
    <section className="mb-8">
      <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-faint">
        <Icon name="bookmark" size={14} />
        Bookmarked
      </div>
      <ul className="divide-y divide-border rounded-xl border border-border bg-surface">
        {guides.map((g) => (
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
    </section>
  );
}
