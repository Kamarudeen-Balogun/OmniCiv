import Link from "next/link";
import { PageHeader } from "@/components/layout/PageHeader";
import { Icon } from "@/components/ui/Icon";
import { Chip } from "@/components/ui/Chip";

type Project = {
  id: string;
  name: string;
  client: string;
  domain: string;
  analyses: number;
  updated: string;
  status: "Active" | "Draft" | "Archived";
};

const PROJECTS: Project[] = [
  { id: "riverside", name: "Riverside Bridge", client: "Cascadia DOT", domain: "Geotechnical", analyses: 8, updated: "2h ago", status: "Active" },
  { id: "harbor", name: "Harbor Extension", client: "Port Authority", domain: "Geotechnical", analyses: 3, updated: "yesterday", status: "Active" },
  { id: "ridgeline", name: "Ridgeline Slope Study", client: "GeoSolve Ltd", domain: "Geotechnical", analyses: 1, updated: "last week", status: "Draft" },
];

const STATUS_VARIANT = { Active: "verified", Draft: "assumption", Archived: "neutral" } as const;

export default function ProjectsPage() {
  return (
    <>
      <PageHeader
        eyebrow="Workspace"
        title="Projects"
        subtitle="Every analysis, dataset, and report is organized by project — scoped and access-controlled to your workspace."
        actions={
          <button type="button" className="btn btn-primary h-10">
            <Icon name="plus" size={17} />
            New project
          </button>
        }
      />

      {/* Filter row */}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <button type="button" className="chip chip-info">All</button>
        <button type="button" className="chip chip-neutral">Active</button>
        <button type="button" className="chip chip-neutral">Drafts</button>
        <button type="button" className="chip chip-neutral">Archived</button>
        <div className="ml-auto flex h-9 items-center gap-2 rounded-md border border-border bg-surface px-3 text-sm text-muted">
          <Icon name="search" size={15} />
          <span className="text-faint">Search projects…</span>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {PROJECTS.map((p, i) => (
          <div key={p.id} className={`card card-hover flex flex-col p-4 fade-in fade-in-${Math.min(i + 1, 3)}`}>
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="grid h-10 w-10 place-items-center rounded-lg bg-primary-soft text-primary">
                  <Icon name="projects" size={19} />
                </span>
                <div>
                  <h2 className="font-semibold leading-tight">{p.name}</h2>
                  <p className="text-xs text-muted">{p.client}</p>
                </div>
              </div>
              <Chip variant={STATUS_VARIANT[p.status]}>{p.status}</Chip>
            </div>

            <div className="mt-3 flex flex-wrap gap-1.5">
              <Chip variant="neutral">{p.domain}</Chip>
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-border pt-3 text-xs text-muted">
              <span className="inline-flex items-center gap-1.5">
                <Icon name="beaker" size={14} className="text-faint" />
                <span className="mono">{p.analyses}</span> analyses
              </span>
              <span className="text-faint">Updated {p.updated}</span>
            </div>

            <Link href="/analyses/new" className="btn btn-ghost mt-3 h-9 w-full">
              Open project <Icon name="arrow-right" size={15} />
            </Link>
          </div>
        ))}

        {/* New project tile */}
        <button
          type="button"
          className="flex min-h-[190px] flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border-strong text-muted transition-colors hover:border-primary hover:text-primary"
        >
          <span className="grid h-11 w-11 place-items-center rounded-full bg-surface-2">
            <Icon name="plus" size={22} />
          </span>
          <span className="text-sm font-medium">New project</span>
        </button>
      </div>
    </>
  );
}
