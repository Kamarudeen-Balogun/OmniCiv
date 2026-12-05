"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { Route } from "next";
import { Icon } from "@/components/ui/Icon";
import { GUIDES } from "@/lib/data/guides";
import {
  getGuideBookmarks,
  toggleGuideBookmark,
} from "@/lib/knowledge/guide-reading";
import {
  getKnowledgeBookmarks,
  toggleKnowledgeBookmark,
} from "@/lib/knowledge/knowledge-bookmarks";
import {
  getTableBookmarks,
  toggleTableBookmark,
} from "@/lib/knowledge/table-bookmarks";
import { getTable } from "@/lib/data/tables";
import type { LibraryEntry } from "@/lib/db/knowledge";

/**
 * SavedBookmarks — the full bookmark list on /knowledge/saved. Three kinds
 * live here: bookmarked guides, bookmarked reference pages, and bookmarked
 * tables. Bookmarks live in the browser only, so this loads after mount and
 * shows the empty state only once the stored lists have actually been read
 * (never a flash of "No bookmarks yet" on a browser that has some).
 *
 * Table slugs resolve against the static table data, not the reference
 * library — they live under their own localStorage key, so a table slug can
 * never collide with a reference slug.
 *
 * Unbookmarking here is the same toggle as on the guide/reference/table
 * page — one tap, reversible by bookmarking again. Lists are single-column,
 * so any number of rows scrolls vertically and never pushes the page wide.
 */
export function SavedBookmarks({ entries }: { entries: LibraryEntry[] }) {
  const [guideSlugs, setGuideSlugs] = useState<string[] | null>(null);
  const [knowledgeSlugs, setKnowledgeSlugs] = useState<string[] | null>(null);
  const [tableSlugs, setTableSlugs] = useState<string[] | null>(null);

  useEffect(() => {
    setGuideSlugs(getGuideBookmarks());
    setKnowledgeSlugs(getKnowledgeBookmarks());
    setTableSlugs(getTableBookmarks());
  }, []);

  // Not loaded yet — render nothing rather than a wrong empty state.
  if (guideSlugs === null || knowledgeSlugs === null || tableSlugs === null) return null;

  const guides = guideSlugs
    .map((s) => GUIDES.find((g) => g.slug === s))
    .filter((g): g is NonNullable<typeof g> => Boolean(g));
  const references = knowledgeSlugs
    .map((s) => entries.find((e) => e.slug === s))
    .filter((e): e is NonNullable<typeof e> => Boolean(e));
  const tables = tableSlugs
    .map((s) => getTable(s))
    .filter((t): t is NonNullable<typeof t> => Boolean(t));

  function removeGuide(slug: string) {
    toggleGuideBookmark(slug);
    setGuideSlugs((cur) => (cur ?? []).filter((s) => s !== slug));
  }

  function removeReference(slug: string) {
    toggleKnowledgeBookmark(slug);
    setKnowledgeSlugs((cur) => (cur ?? []).filter((s) => s !== slug));
  }

  function removeTable(slug: string) {
    toggleTableBookmark(slug);
    setTableSlugs((cur) => (cur ?? []).filter((s) => s !== slug));
  }

  if (guides.length === 0 && references.length === 0 && tables.length === 0) {
    return (
      <div className="card flex items-start gap-3 p-5">
        <span className="mt-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-surface-2 text-primary">
          <Icon name="bookmark" size={18} />
        </span>
        <div className="min-w-0">
          <p className="font-semibold">No bookmarks yet</p>
          <p className="mt-1 text-sm text-muted">
            Bookmark a guide chapter, a reference page or a table to find it
            here later — the Bookmark button sits at the top of every guide,
            every reference page and every table.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Link href="/knowledge/guides" className="btn btn-soft h-9">
              <Icon name="book" size={15} /> Browse guides
            </Link>
            <Link href="/knowledge" className="btn btn-soft h-9">
              <Icon name="knowledge" size={15} /> Browse the library
            </Link>
            <Link href="/knowledge/tables" className="btn btn-soft h-9">
              <Icon name="table" size={15} /> Browse tables
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-8">
      {guides.length > 0 ? (
        <SavedSection title="Guides" count={guides.length}>
          {guides.map((g) => (
            <SavedRow
              key={g.slug}
              href={`/knowledge/guides/${g.slug}`}
              title={g.title}
              sub={`~${g.minutes} min read`}
              onRemove={() => removeGuide(g.slug)}
              removeLabel={`Remove ${g.title} from bookmarks`}
            />
          ))}
        </SavedSection>
      ) : null}
      {references.length > 0 ? (
        <SavedSection title="Reference" count={references.length}>
          {references.map((e) => (
            <SavedRow
              key={e.slug}
              href={`/knowledge/${e.slug}`}
              title={e.code}
              sub={e.title}
              onRemove={() => removeReference(e.slug)}
              removeLabel={`Remove ${e.code} from bookmarks`}
            />
          ))}
        </SavedSection>
      ) : null}
      {tables.length > 0 ? (
        <SavedSection title="Tables" count={tables.length}>
          {tables.map((t) => (
            <SavedRow
              key={t.slug}
              href={`/knowledge/tables/${t.slug}`}
              title={`${t.standard} ${t.table}`}
              sub={t.title}
              onRemove={() => removeTable(t.slug)}
              removeLabel={`Remove ${t.standard} ${t.table} from bookmarks`}
            />
          ))}
        </SavedSection>
      ) : null}
    </div>
  );
}

function SavedSection({
  title,
  count,
  children,
}: {
  title: string;
  count: number;
  children: React.ReactNode;
}) {
  return (
    <section>
      <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-faint">
        <Icon name="bookmark" size={14} />
        {title} · {count}
      </div>
      <ul className="divide-y divide-border rounded-xl border border-border bg-surface">
        {children}
      </ul>
    </section>
  );
}

function SavedRow({
  href,
  title,
  sub,
  onRemove,
  removeLabel,
}: {
  href: string;
  title: string;
  sub: string;
  onRemove: () => void;
  removeLabel: string;
}) {
  return (
    <li className="flex items-center gap-2 px-2 py-1">
      <Link
        href={href as Route}
        className="flex min-w-0 flex-1 items-center justify-between gap-3 px-2 py-2 transition-colors hover:bg-surface-2 rounded-lg"
      >
        <span className="min-w-0">
          <span className="block truncate text-sm font-medium">{title}</span>
          <span className="block truncate text-xs text-faint">{sub}</span>
        </span>
        <Icon name="chevron-right" size={16} className="shrink-0 text-faint" />
      </Link>
      <button
        type="button"
        onClick={onRemove}
        aria-label={removeLabel}
        title="Remove bookmark"
        className="grid h-9 w-9 shrink-0 place-items-center rounded-md text-faint transition-colors hover:bg-surface-2 hover:text-text"
      >
        <Icon name="x" size={16} />
      </button>
    </li>
  );
}
