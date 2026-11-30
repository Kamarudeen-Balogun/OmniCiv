import Link from "next/link";
import type { Route } from "next";
import { notFound } from "next/navigation";
import { Icon, type IconName } from "@/components/ui/Icon";
import { Chip } from "@/components/ui/Chip";
import { VerifiablePanel } from "@/components/compute/VerifiablePanel";
import { NeedsAttention } from "@/components/dashboard/NeedsAttention";
import { ProjectStatusControl } from "@/components/projects/ProjectStatusControl";
import { ProjectStagesInfo } from "@/components/projects/ProjectStagesInfo";
import { DeleteProjectButton } from "@/components/projects/DeleteProjectButton";
import { fetchProject, fetchAnalyses } from "@/lib/db/projects";
import { fetchLatestVerifiedResult } from "@/lib/db/analyses";
import { fetchAttention } from "@/lib/db/attention";

export const dynamic = "force-dynamic";

export default async function ProjectOverviewPage({ params }: { params: { id: string } }) {
  const project = await fetchProject(params.id);
  if (!project) notFound(); // layout also guards, but keep types honest
  const [analyses, latest, attention] = await Promise.all([
    fetchAnalyses(project.id),
    fetchLatestVerifiedResult(project.id),
    fetchAttention({ projectSlug: params.id }),
  ]);

  const stats: { label: string; value: number; icon: IconName; href: Route }[] = [
    { label: "Datasets", value: project.datasets, icon: "table", href: `/projects/${project.id}/data` as Route },
    { label: "Analyses", value: project.analyses, icon: "beaker", href: `/projects/${project.id}/analyses` as Route },
    { label: "Reports", value: project.reports, icon: "reports", href: `/projects/${project.id}/reports` as Route },
  ];

  return (
    <div className="space-y-4">
      {/* Project-scoped attention strip — self-hides when this project is clean
          (NeedsAttention returns null on an empty list; no empty state here). */}
      <NeedsAttention items={attention} heading="Needs attention in this project" />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
      <div className="min-w-0 space-y-4 lg:col-span-2">
        {/* Stat tiles — compact on phones so all three fit the row without
            clipping (min-w-0 + smaller padding/number below sm). */}
        <div className="grid grid-cols-3 gap-2 sm:gap-3">
          {stats.map((s) => (
            <Link key={s.label} href={s.href} className="card card-hover min-w-0 p-3 sm:p-4">
              <span className="grid h-7 w-7 place-items-center rounded-md bg-surface-2 text-primary sm:h-8 sm:w-8">
                <Icon name={s.icon} size={16} />
              </span>
              <p className="mono mt-2 text-xl font-semibold tracking-tight sm:mt-3 sm:text-2xl">{s.value}</p>
              <p className="truncate text-xs text-muted">{s.label}</p>
            </Link>
          ))}
        </div>

        {/* About — only when the project actually has a description; a
            name-only project used to show an empty card with a blank line. */}
        {project.description.trim() !== "" ? (
          <div className="card p-4 sm:p-5">
            <h2 className="text-sm font-semibold text-muted">About this project</h2>
            <p className="mt-2 text-sm leading-relaxed">{project.description}</p>
          </div>
        ) : null}

        {/* Latest verified result — the real most-recent saved analysis */}
        {latest ? (
          <div>
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-muted">Latest verified result</h2>
              <Link
                href={`/projects/${project.id}/analyses` as Route}
                className="text-xs font-medium text-primary hover:underline"
              >
                All analyses →
              </Link>
            </div>
            <VerifiablePanel example={latest.example} collapsible />
            <p className="mt-2 text-xs text-faint">Saved {latest.when} · every value above is cross-checkable, step by step.</p>
          </div>
        ) : analyses.length > 0 ? (
          <div className="card flex flex-col items-center gap-2 p-10 text-center">
            <span className="grid h-11 w-11 place-items-center rounded-full bg-surface-2 text-faint">
              <Icon name="beaker" size={20} />
            </span>
            <p className="text-sm font-medium">{analyses.length} {analyses.length === 1 ? "analysis" : "analyses"} on file</p>
            <p className="text-xs text-muted">Open the analyses tab to review each cited, cross-checkable result.</p>
            <Link href={`/projects/${project.id}/analyses` as Route} className="btn btn-soft mt-2 h-9">
              <Icon name="beaker" size={15} /> View analyses
            </Link>
          </div>
        ) : (
          <div className="card flex flex-col items-center gap-2 p-10 text-center">
            <span className="grid h-11 w-11 place-items-center rounded-full bg-surface-2 text-faint">
              <Icon name="beaker" size={20} />
            </span>
            <p className="text-sm font-medium">No analyses yet</p>
            <p className="text-xs text-muted">Run a verified computation to see results here.</p>
            <Link href="/analyses/new" className="btn btn-primary mt-2 h-9">
              <Icon name="plus" size={15} /> New analysis
            </Link>
          </div>
        )}
      </div>

      {/* Side column */}
      <div className="min-w-0 space-y-4">
        <div className="card p-4">
          <h2 className="text-sm font-semibold">Quick actions</h2>
          <div className="mt-3 flex flex-col gap-2">
            <Link href="/analyses/new" className="btn btn-soft h-10 justify-start">
              <Icon name="plus" size={16} /> New analysis
            </Link>
            <Link href={`/projects/${project.id}/data` as Route} className="btn btn-soft h-10 justify-start">
              <Icon name="upload" size={16} /> Add dataset
            </Link>
            <Link href={`/projects/${project.id}/reports` as Route} className="btn btn-soft h-10 justify-start">
              <Icon name="reports" size={16} /> Compile a report
            </Link>
          </div>
        </div>

        <div className="card p-4">
          <h2 className="text-sm font-semibold">Recent analyses</h2>
          {analyses.length > 0 ? (
            <ul className="mt-3 space-y-2">
              {analyses.slice(0, 3).map((a) => (
                <li key={a.id} className="flex items-center gap-2.5">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-md bg-surface-2 text-muted">
                    <Icon name="beaker" size={15} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{a.name}</p>
                    <p className="mono truncate text-xs text-faint">{a.result}</p>
                  </div>
                  <Chip variant={a.status === "Verified" ? "verified" : a.status === "Review" ? "danger" : "assumption"}>
                    {a.status}
                  </Chip>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-xs text-muted">Nothing yet.</p>
          )}
        </div>

        {/* Manage project — stage control, an explanation of every stage, and
            the (guarded) delete. Addresses "how do stages work / how do I set
            them" and "let me delete a project" in one place. */}
        <div className="card p-4">
          <h2 className="text-sm font-semibold">Manage project</h2>
          <p className="mt-0.5 text-xs text-muted">Set the project&rsquo;s stage.</p>
          <div className="mt-3">
            <ProjectStatusControl slug={project.id} status={project.status} />
          </div>
          <div className="mt-3.5">
            <ProjectStagesInfo />
          </div>
          <div className="mt-4 border-t border-border pt-3.5">
            <p className="text-xs font-semibold text-danger">Danger zone</p>
            <p className="mb-2.5 mt-0.5 text-xs text-muted">
              Permanently delete this project and everything in it. This cannot be undone.
            </p>
            <DeleteProjectButton
              slug={project.id}
              name={project.name}
              counts={{
                analyses: project.analyses,
                datasets: project.datasets,
                reports: project.reports,
              }}
            />
          </div>
        </div>
      </div>
    </div>
    </div>
  );
}
