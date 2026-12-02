"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Route } from "next";
import { Icon } from "@/components/ui/Icon";
import { docGroups, docSearchText, topDocMatches } from "@/lib/data/docs";

/**
 * Grouped docs sidebar — the same pattern as the app shell's sidebar, for
 * the public docs. Groups in DOC_GROUPS order, an icon per entry, the active
 * page highlighted. On desktop it sticks under the header and scrolls on its
 * own; on phones it becomes a hamburger drawer (the owner reads docs on his
 * phone). The search box filters entries by title, summary or body text.
 */

function DocsNav() {
  const pathname = usePathname();
  const [query, setQuery] = useState("");
  const groups = useMemo(() => docGroups(), []);
  // One lowercased haystack per entry, built once — the filter below then
  // stays a plain substring check per keystroke.
  const indexed = useMemo(
    () =>
      groups.map((g) => ({
        ...g,
        docs: g.docs.map((d) => ({ doc: d, haystack: docSearchText(d).toLowerCase() })),
      })),
    [groups],
  );

  const q = query.trim().toLowerCase();
  const visible = q
    ? indexed
        .map((g) => ({
          ...g,
          docs: g.docs.filter((d) => d.haystack.includes(q)).map((d) => d.doc),
        }))
        .filter((g) => g.docs.length > 0)
    : groups;
  // As-you-type suggestions: EVERY match (title hits first), not just the
  // top 3 — the old top-3 cut hid "Run a computation" (api-compute) for
  // "beam" even though it matched (re-run failure 5, 2026-12-02). The
  // list below is the same complete set, grouped; the "See all matches"
  // button below is a real control that scrolls to it.
  const flat = indexed.flatMap((g) =>
    g.docs.map((d) => ({ ...d, groupName: g.group.name })),
  );
  const totalMatches = visible.reduce((n, g) => n + g.docs.length, 0);
  const suggestions = topDocMatches(q, flat, Math.max(totalMatches, 1));

  return (
    <nav aria-label="Documentation" className="px-3 py-5">
      <div className="px-1 pb-4">
        <label className="sr-only" htmlFor="docs-search">
          Search the docs
        </label>
        <div className="relative">
          <Icon
            name="search"
            size={15}
            className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-faint"
          />
          <input
            id="docs-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search the docs"
            className="h-9 w-full rounded-md border border-border bg-surface pl-8 pr-3 text-sm outline-none placeholder:text-faint focus:border-primary"
          />
        </div>
      </div>

      {visible.length === 0 ? (
        <p className="px-2 py-4 text-sm text-muted">No docs match “{query.trim()}”.</p>
      ) : (
        <>
          {suggestions.length > 0 ? (
            <div className="mb-5 max-h-[24rem] overflow-y-auto px-1">
              <p className="px-2 pb-2 text-xs font-semibold uppercase tracking-wider text-faint">
                {totalMatches} {totalMatches === 1 ? "match" : "matches"}
              </p>
              <ul className="space-y-1">
                {suggestions.map(({ doc, groupName }) => (
                  <li key={doc.slug}>
                    <Link
                      href={`/docs/${doc.slug}` as Route}
                      className="block rounded-md border border-border bg-surface-2/60 px-2 py-2 hover:border-primary"
                    >
                      <span className="block text-sm font-medium text-text">{doc.title}</span>
                      <span className="mt-0.5 block text-xs text-faint">
                        {groupName} — {doc.summary.length > 80 ? `${doc.summary.slice(0, 80)}…` : doc.summary}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
              <a
                href="#docs-all-matches"
                className="mt-2 inline-flex items-center gap-1 px-2 text-xs font-medium text-primary hover:underline"
              >
                See all {totalMatches} {totalMatches === 1 ? "match" : "matches"} below
                <Icon name="chevron-down" size={12} />
              </a>
            </div>
          ) : null}
          <div id="docs-all-matches">
          {visible.map(({ group, docs }) => (
          <div key={group.name} className="mb-5">
            <p className="flex items-center gap-1.5 px-2 pb-2 text-xs font-semibold uppercase tracking-wider text-faint">
              <Icon name={group.icon} size={13} /> {group.name}
            </p>
            <ul className="space-y-0.5">
              {docs.map((d) => {
                const active = pathname === `/docs/${d.slug}`;
                return (
                  <li key={d.slug}>
                    <Link
                      href={`/docs/${d.slug}` as Route}
                      aria-current={active ? "page" : undefined}
                      className={`flex items-center gap-2 rounded-md px-2 py-2 text-sm transition-colors ${
                        active
                          ? "bg-primary-soft font-medium text-primary"
                          : "text-muted hover:bg-surface-2 hover:text-text"
                      }`}
                    >
                      <Icon
                        name={d.icon}
                        size={15}
                        className={`shrink-0 ${active ? "text-primary" : "text-faint"}`}
                      />
                      <span className="min-w-0">{d.title}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
          </div>
        </>
      )}
    </nav>
  );
}

/** Desktop sidebar: sticky under the header, scrolls on its own. */
export function DocsSidebar() {
  return (
    <aside className="sticky top-14 hidden h-[calc(100dvh-3.5rem)] w-64 shrink-0 overflow-y-auto border-r border-border lg:block">
      <DocsNav />
    </aside>
  );
}

/** Mobile bar + drawer (hamburger). Rendered above the content on phones. */
export function DocsMobileMenu() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  // Close the drawer on navigation.
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  // Lock body scroll while the drawer is open.
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open ]);

  return (
    <div className="lg:hidden">
      <div className="sticky top-14 z-30 flex items-center gap-2 border-b border-border bg-surface/95 px-4 py-2 backdrop-blur">
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open documentation menu"
          aria-expanded={open}
          className="grid h-11 w-11 shrink-0 place-items-center rounded-md border border-border bg-surface text-text transition-colors hover:bg-surface-2"
        >
          <Icon name="list" size={19} />
        </button>
        <span className="min-w-0 truncate text-sm font-medium text-muted">Documentation</span>
      </div>

      {open ? (
        <div className="fixed inset-0 z-50" role="dialog" aria-label="Documentation menu">
          <button
            type="button"
            aria-label="Close documentation menu"
            onClick={() => setOpen(false)}
            className="absolute inset-0 bg-black/50"
          />
          <div className="absolute inset-y-0 left-0 flex w-80 max-w-[85vw] flex-col bg-surface shadow-xl">
            <div className="flex items-center justify-between border-b border-border px-4 py-3">
              <span className="text-sm font-semibold">Documentation</span>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close menu"
                className="grid h-11 w-11 place-items-center rounded-md text-muted transition-colors hover:bg-surface-2 hover:text-text"
              >
                <Icon name="x" size={19} />
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto">
              <DocsNav />
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
