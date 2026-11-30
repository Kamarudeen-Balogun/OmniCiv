"use client";

import Link from "next/link";
import type { Route } from "next";
import { Icon } from "@/components/ui/Icon";
import { Chip } from "@/components/ui/Chip";
import { Explorer, type FilterSpec, type SortSpec } from "@/components/ui/Explorer";
import { STATUS_VARIANT, type Project } from "@/lib/data/projects";

const FILTERS: FilterSpec<Project>[] = [
  { value: "all", label: "All", predicate: () => true },
  { value: "active", label: "Active", predicate: (p) => p.status === "Active" },
  { value: "draft", label: "Drafts", predicate: (p) => p.status === "Draft" },
  { value: "archived", label: "Archived", predicate: (p) => p.status === "Archived" },
];

const SORTS: SortSpec<Project>[] = [
  { value: "recent", label: "Most recent", compare: (a, b) => b.order - a.order },
  { value: "name", label: "Name (A–Z)", compare: (a, b) => a.name.localeCompare(b.name) },
  { value: "analyses", label: "Most analyses", compare: (a, b) => b.analyses - a.analyses },
];

export function ProjectsExplorer({ projects }: { projects: Project[] }) {
  return (
    <Explorer<Project>
      items={projects}
      getKey={(p) => p.id}
      getSearchText={(p) => `${p.name} ${p.client} ${p.location} ${p.domain} ${p.standards.join(" ")}`}
      filters={FILTERS}
      sorts={SORTS}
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
      renderItem={(p) => (
        <Link
          href={`/projects/${p.id}` as Route}
          className="card card-hover flex h-full flex-col p-4"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="grid h-10 w-10 place-items-center rounded-lg bg-primary-soft text-primary">
                <Icon name="projects" size={19} />
              </span>
              <div>
                <h2 className="font-semibold leading-tight">{p.name}</h2>
                {p.client.trim() !== "" ? (
                  <p className="text-xs text-muted">{p.client}</p>
                ) : null}
              </div>
            </div>
            <Chip variant={STATUS_VARIANT[p.status]}>{p.status}</Chip>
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

          <div className="mt-4 flex items-center gap-4 border-t border-border pt-3 text-xs text-muted">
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
        </Link>
      )}
    />
  );
}
