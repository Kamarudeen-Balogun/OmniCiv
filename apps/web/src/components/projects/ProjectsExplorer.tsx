"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import type { Route } from "next";
import { Icon } from "@/components/ui/Icon";
import { Chip } from "@/components/ui/Chip";
import { Explorer, type FilterSpec, type SortSpec } from "@/components/ui/Explorer";
import { STATUS_VARIANT, compareProjectsByRecent, type Project } from "@/lib/data/projects";
import {
  clearRecentlyCreatedProject,
  getRecentlyCreatedProjectId,
} from "@/lib/projects/recent-project";

const FILTERS: FilterSpec<Project>[] = [
  { value: "all", label: "All", predicate: () => true },
  { value: "active", label: "Active", predicate: (p) => p.status === "Active" },
  { value: "draft", label: "Drafts", predicate: (p) => p.status === "Draft" },
  { value: "archived", label: "Archived", predicate: (p) => p.status === "Archived" },
];

const SORTS: SortSpec<Project>[] = [
  // "Most recent" means last ACTIVITY — see compareProjectsByRecent in
  // lib/data/projects.ts (re-run failure 3, 2026-12-02).
  {
    value: "recent",
    label: "Most recent",
    compare: compareProjectsByRecent,
  },
  { value: "name", label: "Name (A–Z)", compare: (a, b) => a.name.localeCompare(b.name) },
  { value: "analyses", label: "Most analyses", compare: (a, b) => b.analyses - a.analyses },
];

/**
 * Projects list: search / filter / sort over the workspace's projects, with
 * two findability aids on every card.
 *
 * 1. Recently created pin — the project recorded at creation time
 *    (lib/projects/recent-project.ts) sorts first under every sort, tagged
 *    "Recently created", until the user opens it from here (either the card
 *    or its Open button clears the pin) or a newer project is created. The
 *    pin never overrides a filter: Explorer filters before it sorts, so a
 *    pinned Draft simply does not appear under the Active filter.
 * 2. Visible Open button — a full-width, 44px button on every card. The card
 *    itself stays a link too, but the button is a sibling link, never nested
 *    inside the card link (a button inside an anchor is invalid HTML), so
 *    the card click and the button can never double-navigate.
 */
export function ProjectsExplorer({ projects }: { projects: Project[] }) {
  // Read from localStorage in an effect so the server render and the first
  // client render agree (no hydration mismatch).
  const [pinnedId, setPinnedId] = useState<string | null>(null);

  useEffect(() => {
    const stored = getRecentlyCreatedProjectId();
    if (stored === null) return;
    // A stored id for a project that is no longer listed (deleted, or from
    // another workspace) is a stale pin — drop it instead of pinning nothing.
    if (!projects.some((p) => p.id === stored)) {
      clearRecentlyCreatedProject(stored);
      return;
    }
    setPinnedId(stored);
  }, [projects]);

  // The pin rides on top of every sort; the sort itself is otherwise
  // unchanged. Filtering/search still run first inside Explorer, so the pin
  // never shows a project the active filter excludes.
  const sorts = useMemo<SortSpec<Project>[]>(
    () =>
      SORTS.map((s) => ({
        ...s,
        compare: (a, b) => {
          const aPinned = pinnedId !== null && a.id === pinnedId;
          const bPinned = pinnedId !== null && b.id === pinnedId;
          if (aPinned !== bPinned) return aPinned ? -1 : 1;
          return s.compare(a, b);
        },
      })),
    [pinnedId],
  );

  /** Opening a project from the list means the user has found it: drop its pin. */
  function handleOpen(id: string) {
    if (id !== pinnedId) return;
    clearRecentlyCreatedProject(id);
    setPinnedId(null);
  }

  return (
    <Explorer<Project>
      items={projects}
      getKey={(p) => p.id}
      getSearchText={(p) => `${p.name} ${p.client} ${p.location} ${p.domain} ${p.standards.join(" ")}`}
      filters={FILTERS}
      sorts={sorts}
      defaultSort="recent"
      searchPlaceholder="Search projects, clients, standards…"
      emptyLabel="No projects match your search."
      appendTile={
        <Link
          href="/projects/new"
          className="flex min-h-[190px] flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border-strong text-muted transition-colors hover:border-primary hover:text-primary"
        >
          <span className="grid h-11 w-11 place-items-center rounded-full bg-surface-2">
            <Icon name="plus" size={22} />
          </span>
          <span className="text-sm font-medium">New project</span>
        </Link>
      }
      renderItem={(p) => {
        const isPinned = pinnedId !== null && p.id === pinnedId;
        const href = `/projects/${p.id}` as Route;
        return (
          <article className="card card-hover flex h-full flex-col p-4">
            <Link href={href} onClick={() => handleOpen(p.id)} className="flex flex-1 flex-col">
              <div className="flex items-start justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-primary-soft text-primary">
                    <Icon name="projects" size={19} />
                  </span>
                  <div className="min-w-0">
                    <h2 className="font-semibold leading-tight">{p.name}</h2>
                    {p.client.trim() !== "" ? (
                      <p className="text-xs text-muted">{p.client}</p>
                    ) : null}
                  </div>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1.5">
                  <Chip variant={STATUS_VARIANT[p.status]}>{p.status}</Chip>
                  {p.seeded ? <Chip variant="info">Seeded example</Chip> : null}
                  {isPinned ? <Chip variant="info">Recently created</Chip> : null}
                </div>
              </div>

              {p.description.trim() !== "" ? (
                <p className="mt-3 line-clamp-2 text-xs text-muted">{p.description}</p>
              ) : null}

              <div className="mt-3 flex flex-wrap gap-1.5">
                {p.standards.map((s) => (
                  <Chip key={s} variant="citation">
                    {s}
                  </Chip>
                ))}
              </div>

              <div className="mt-auto pt-4">
                <div className="flex items-center gap-4 border-t border-border pt-3 text-xs text-muted">
                  <span className="inline-flex items-center gap-1.5">
                    <Icon name="table" size={14} className="text-faint" />
                    <span className="mono">{p.datasets}</span> data
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Icon name="beaker" size={14} className="text-faint" />
                    <span className="mono">{p.analyses}</span> analyses
                  </span>
                  <span className="ml-auto text-faint">{p.updated}</span>
                </div>
              </div>
            </Link>

            <Link
              href={href}
              onClick={() => handleOpen(p.id)}
              aria-label={`Open ${p.name}`}
              className="btn btn-primary mt-4 h-11 w-full"
            >
              Open
              <Icon name="arrow-right" size={16} />
            </Link>
          </article>
        );
      }}
    />
  );
}
