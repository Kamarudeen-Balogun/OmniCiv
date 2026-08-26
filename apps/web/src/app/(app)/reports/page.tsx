import Link from "next/link";
import type { Route } from "next";
import { PageHeader } from "@/components/layout/PageHeader";
import { Icon } from "@/components/ui/Icon";
import { Chip } from "@/components/ui/Chip";
import { fetchWorkspaceReports } from "@/lib/db/projects";

// Live read of every report in the workspace (demo workspace while auth is off).
export const dynamic = "force-dynamic";

export default async function ReportsPage() {
  const reports = await fetchWorkspaceReports();

  return (
    <>
      <PageHeader
        eyebrow="Deliverables"
        title="Reports"
        subtitle="Reports compile your cited results and their Worked Calculations into a reviewable, exportable document — every figure traceable to its source."
        actions={
          <Link href="/projects" className="btn btn-primary h-10">
            <Icon name="plus" size={17} />
            New report
          </Link>
        }
      />

      {reports.length === 0 ? (
        <div className="card flex flex-col items-center gap-3 px-6 py-16 text-center">
          <span className="grid h-12 w-12 place-items-center rounded-xl bg-info-soft text-info">
            <Icon name="reports" size={22} />
          </span>
          <div>
            <p className="font-medium">No reports yet</p>
            <p className="mt-1 text-sm text-muted">
              Reports are compiled from a project&apos;s verified analyses. Open a project to build its first one.
            </p>
          </div>
          <Link href="/projects" className="btn btn-soft h-9">
            <Icon name="projects" size={15} /> Go to projects
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {reports.map((r, i) => (
            <Link
              key={r.id}
              href={`/projects/${r.projectSlug}/reports/${r.id}` as Route}
              className={`card card-hover flex flex-col gap-3 p-4 sm:flex-row sm:items-center fade-in fade-in-${Math.min(i + 1, 3)}`}
            >
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-info-soft text-info">
                <Icon name="reports" size={20} />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-medium">{r.title}</h2>
                  <Chip variant={r.status === "Final" ? "verified" : "assumption"}>{r.status}</Chip>
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
                  {r.project ? (
                    <span className="inline-flex items-center gap-1.5">
                      <Icon name="projects" size={13} className="text-faint" /> {r.project}
                    </span>
                  ) : null}
                  <span className="mono">
                    {r.sections} {r.sections === 1 ? "section" : "sections"}
                  </span>
                  {r.standards.map((s) => (
                    <span key={s} className="inline-flex items-center gap-1.5">
                      <Icon name="book" size={13} className="text-faint" /> {s}
                    </span>
                  ))}
                  <span className="text-faint">Updated {r.updated}</span>
                </div>
              </div>
              <div className="flex shrink-0 gap-2">
                {/* The whole row is the link; this is a visual affordance. */}
                <span className="btn btn-soft h-9">
                  <Icon name="external" size={15} /> Open
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
