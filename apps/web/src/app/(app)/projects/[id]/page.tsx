import { Suspense } from "react";
import Link from "next/link";
import type { Route } from "next";
import { notFound } from "next/navigation";
import { Icon, type IconName } from "@/components/ui/Icon";
import { Chip } from "@/components/ui/Chip";
import { VerifiablePanel } from "@/components/compute/VerifiablePanel";
import { NeedsAttention } from "@/components/dashboard/NeedsAttention";
import { ProjectStatusControl } from "@/components/projects/ProjectStatusControl";
import { ProjectStagesInfo } from "@/components/projects/ProjectStagesInfo";
import { fetchProject, fetchAnalyses } from "@/lib/db/projects";
import type { Project } from "@/lib/data/projects";
import { fetchLatestVerifiedResult } from "@/lib/db/analyses";
import { fetchAttention } from "@/lib/db/attention";
import { fetchProjectMembers } from "@/lib/db/project-members";
import { ProjectPeopleCard } from "@/components/projects/ProjectPeopleCard";
import { getDbContext } from "@/lib/db/context";
import { getProjectTemplate, resolveTemplateMethods } from "@/lib/data/project-templates";
import { fetchMyUnitPreferences } from "@/lib/db/profile";

export const dynamic = "force-dynamic";

/**
 * Project overview, streamed. Tapping a project card used to sit on the list
 * with nothing visibly happening while the page awaited seven server fetches
 * (project + analyses + latest result + attention + members + context +
 * unit prefs) before its first paint — on a slow connection that read as a
 * dead button. The shell below paints after a single fetchProject, and each
 * slow section streams in behind its own Suspense boundary, so the project
 * opens at once and the heavy parts fill in.
 */
export default async function ProjectOverviewPage({ params }: { params: { id: string } }) {
  const project = await fetchProject(params.id);
  if (!project) notFound(); // layout also guards, but keep types honest

  const stats: { label: string; value: number; icon: IconName; href: Route }[] = [
    { label: "Datasets", value: project.datasets, icon: "table", href: `/projects/${project.id}/data` as Route },
    { label: "Analyses", value: project.analyses, icon: "beaker", href: `/projects/${project.id}/analyses` as Route },
    { label: "Reports", value: project.reports, icon: "reports", href: `/projects/${project.id}/reports` as Route },
  ];

  return (
    <div className="space-y-4">
      {/* Project-scoped attention strip — self-hides when this project is clean
          (NeedsAttention returns null on an empty list; no empty state here). */}
      <Suspense fallback={null}>
        <OverviewAttention projectSlug={params.id} />
      </Suspense>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
      <div className="min-w-0 space-y-4 lg:col-span-2">
        {/* Stat tiles — compact on phones so all three fit the row without
            clipping (min-w-0 + smaller padding/number below sm). */}
        <div className="grid grid-cols-3 gap-2 sm:gap-3">
          {stats.map((s) => (
            <Link key={s.label} href={s.href} className="card card-hover min-w-0 p-3 sm:p-4" prefetch={false}>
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

        {/* Next step + latest verified result — the slowest reads on this
            page, streamed in so they never hold the shell back. */}
        <Suspense fallback={<OverviewSkeleton label="Latest result" />}>
          <OverviewLatest project={project} />
        </Suspense>
      </div>

      {/* Side column */}
      <div className="min-w-0 space-y-4">
        <div className="card p-4">
          <h2 className="text-sm font-semibold">Quick actions</h2>
          <div className="mt-3 flex flex-col gap-2">
            <Link href="/analyses/new" className="btn btn-soft h-10 justify-start" prefetch={false}>
              <Icon name="plus" size={16} /> New analysis
            </Link>
            <Link href={`/projects/${project.id}/data` as Route} className="btn btn-soft h-10 justify-start" prefetch={false}>
              <Icon name="upload" size={16} /> Add dataset
            </Link>
            <Link href={`/projects/${project.id}/reports` as Route} className="btn btn-soft h-10 justify-start" prefetch={false}>
              <Icon name="reports" size={16} /> Compile a report
            </Link>
          </div>
        </div>

        {/* Recent analyses — at most ONE row at the top (2026-12-03,
            owner — same rule as the methods catalog's Recently used
            section and the dashboard's Recent projects): the full list
            lives on the Analyses tab behind the button below, shown only
            when there is more than one analysis to see. */}
        <Suspense fallback={<OverviewSkeleton label="Recent analyses" />}>
          <OverviewRecent projectId={project.id} />
        </Suspense>

        {/* Manage project — stage control + an explanation of every stage.
            The permanent delete lives under the Settings tab, not here. */}
        <div className="card p-4">
          <h2 className="text-sm font-semibold">Manage project</h2>
          <p className="mt-0.5 text-xs text-muted">Set the project&rsquo;s stage.</p>
          <div className="mt-3">
            <ProjectStatusControl slug={project.id} status={project.status} />
          </div>
          <div className="mt-3.5">
            <ProjectStagesInfo />
          </div>
        </div>

        {/* People — who can see this project, invite, remove, change roles.
            Sharing is per-project: the workspace is just the account
            container, so there is no workspace member list any more. */}
        <Suspense fallback={<OverviewSkeleton label="People" />}>
          <OverviewPeople projectSlug={params.id} />
        </Suspense>
      </div>
    </div>
    </div>
  );
}

/** Skeleton shown while a streamed section loads — same card chrome, no fake content. */
function OverviewSkeleton({ label }: { label: string }) {
  return (
    <div className="card p-4" aria-busy="true" aria-label={`Loading ${label}`}>
      <div className="h-4 w-32 animate-pulse rounded bg-surface-2 motion-reduce:animate-none" />
      <div className="mt-3 h-3 w-full animate-pulse rounded bg-surface-2 motion-reduce:animate-none" />
      <div className="mt-2 h-3 w-3/4 animate-pulse rounded bg-surface-2 motion-reduce:animate-none" />
    </div>
  );
}

async function OverviewAttention({ projectSlug }: { projectSlug: string }) {
  const attention = await fetchAttention({ projectSlug });
  return <NeedsAttention items={attention} heading="Needs attention in this project" />;
}

async function OverviewLatest({ project }: { project: Project }) {
  const [analyses, latest, unitPrefs] = await Promise.all([
    fetchAnalyses(project.id),
    fetchLatestVerifiedResult(project.id),
    fetchMyUnitPreferences(),
  ]);

  // Project templates: when the project was started from a template and has
  // no analyses yet, the hub suggests the template's first analyses instead
  // of the generic empty state. The links land in the wizard with this
  // project pre-selected.
  const template = getProjectTemplate(project.templateKey);
  const suggestedMethods = resolveTemplateMethods(template);

  return (
    <>
      {/* Next step — analyses exist but no report yet: say so, and point at
          the one action that moves the project forward. Stacked at base
          like the Data/Reports headers: the old flex-wrap row squeezed
          the text beside the button on phones. */}
      {analyses.length > 0 && project.reports === 0 ? (
        <div className="card flex flex-col gap-3 border-accent/30 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="text-sm font-medium">Next step: compile a report</p>
            <p className="mt-0.5 text-xs text-muted">
              {analyses.length} {analyses.length === 1 ? "analysis" : "analyses"} verified and no
              report yet — bring them together into a citable document.
            </p>
          </div>
          <Link href={`/projects/${project.id}/reports` as Route} className="btn btn-primary h-9 shrink-0" prefetch={false}>
            <Icon name="reports" size={15} /> Compile a report
          </Link>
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
             prefetch={false}>
              All analyses →
            </Link>
          </div>
          <VerifiablePanel example={latest.example} collapsible unitPreferences={unitPrefs} />
          <p className="mt-2 text-xs text-faint">Saved {latest.when} · every value above is cross-checkable, step by step.</p>
        </div>
      ) : analyses.length > 0 ? (
        <div className="card flex flex-col items-center gap-2 p-10 text-center">
          <span className="grid h-11 w-11 place-items-center rounded-full bg-surface-2 text-faint">
            <Icon name="beaker" size={20} />
          </span>
          <p className="text-sm font-medium">{analyses.length} {analyses.length === 1 ? "analysis" : "analyses"} on file</p>
          <p className="text-xs text-muted">Open the analyses tab to review each cited, cross-checkable result.</p>
          <Link href={`/projects/${project.id}/analyses` as Route} className="btn btn-soft mt-2 h-9" prefetch={false}>
            <Icon name="beaker" size={15} /> View analyses
          </Link>
        </div>
      ) : suggestedMethods.length > 0 ? (
        <div className="card p-4 sm:p-5">
          <h2 className="text-sm font-semibold">Suggested first analyses</h2>
          <p className="mt-0.5 text-xs text-muted">
            Started from the {template.name} template — these are the analyses it usually
            begins with. Each one runs on the verified engine.
          </p>
          <ul className="mt-3 space-y-2">
            {suggestedMethods.map((m) => (
              <li
                key={m.id}
                className="flex items-center justify-between gap-3 rounded-md border border-border px-3 py-2.5"
              >
                <div className="min-w-0">
                  <p className="line-clamp-2 break-words text-sm font-medium leading-snug">{m.abbrev ?? m.name}</p>
                  <p className="line-clamp-2 break-words text-xs leading-relaxed text-muted">{m.standards.join(" · ")}</p>
                </div>
                <Link
                  href={`${m.href}&project=${project.id}` as Route}
                  className="btn btn-soft h-8 shrink-0 px-3 text-xs"
                 prefetch={false}>
                  Start
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <div className="card flex flex-col items-center gap-2 p-10 text-center">
          <span className="grid h-11 w-11 place-items-center rounded-full bg-surface-2 text-faint">
            <Icon name="beaker" size={20} />
          </span>
          <p className="text-sm font-medium">No analyses yet</p>
          <p className="text-xs text-muted">Run a verified computation to see results here — use “New analysis” in the header or Quick actions.</p>
        </div>
      )}
    </>
  );
}

async function OverviewRecent({ projectId }: { projectId: string }) {
  const analyses = await fetchAnalyses(projectId);
  return (
    <div className="card p-4">
      <h2 className="text-sm font-semibold">Recent analyses</h2>
      {analyses.length > 0 ? (
        <ul className="mt-3 space-y-2">
          {analyses.slice(0, 1).map((a) => (
            <li key={a.id} className="flex items-center gap-2.5">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-md bg-surface-2 text-muted">
                <Icon name="beaker" size={15} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="line-clamp-2 break-words text-sm font-medium leading-snug">{a.name}</p>
                <p className="mono line-clamp-2 break-words text-xs leading-relaxed text-faint">{a.result}</p>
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
      {analyses.length > 1 ? (
        <Link href={`/projects/${projectId}/analyses` as Route} className="btn btn-ghost mt-3 h-11 w-full" prefetch={false}>
          <Icon name="beaker" size={15} /> View all analyses ({analyses.length})
          <Icon name="arrow-right" size={15} />
        </Link>
      ) : null}
    </div>
  );
}

async function OverviewPeople({ projectSlug }: { projectSlug: string }) {
  const [people, ctx] = await Promise.all([fetchProjectMembers(projectSlug), getDbContext()]);
  return (
    <ProjectPeopleCard
      projectSlug={projectSlug}
      members={people.members}
      invites={people.invites}
      myRole={people.myRole}
      sharingReady={people.sharingReady}
      currentUserId={ctx.userId}
    />
  );
}
