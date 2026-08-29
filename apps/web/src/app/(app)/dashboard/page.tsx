import Link from "next/link";
import type { Route } from "next";
import { PageHeader } from "@/components/layout/PageHeader";
import { Icon, type IconName } from "@/components/ui/Icon";
import { Chip } from "@/components/ui/Chip";
import { VerifiablePanel } from "@/components/compute/VerifiablePanel";
import { NeedsAttention } from "@/components/dashboard/NeedsAttention";
import { TRIAXIAL_EXAMPLE } from "@/lib/compute/triaxial-example";
import { fetchDashboardStats } from "@/lib/db/stats";
import { fetchProjects } from "@/lib/db/projects";
import { fetchAttention } from "@/lib/db/attention";
import { fetchLatestVerifiedResult } from "@/lib/db/analyses";
import { fetchCourseMetas } from "@/lib/db/courses";
import { checkEngineHealth } from "@/lib/compute/health";
import { STATUS_VARIANT } from "@/lib/data/projects";

// Demo mode reads the workspace with the admin client (no cookies()), so opt out
// of static prerender — every counter and list below is a live DB read.
export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const [stats, projects, attention, latest, courses, engine] = await Promise.all([
    fetchDashboardStats(),
    fetchProjects(),
    fetchAttention(),
    fetchLatestVerifiedResult(),
    fetchCourseMetas(),
    checkEngineHealth(),
  ]);

  // Headline counters — every value is a real COUNT for this workspace.
  const statCards: { label: string; value: number; icon: IconName; tone: string }[] = [
    { label: "Active projects", value: stats.activeProjects, icon: "projects", tone: "text-primary" },
    { label: "Analyses run", value: stats.analyses, icon: "activity", tone: "text-accent" },
    { label: "Reports", value: stats.reports, icon: "reports", tone: "text-info" },
    { label: "Live modules", value: stats.methodsLive, icon: "cpu", tone: "text-warning" },
  ];

  const recentProjects = projects.slice(0, 5);
  // First course that's actually ready — never point "Continue learning" at a
  // course that isn't published yet.
  const nextCourse = courses.find((c) => c.status === "available") ?? null;

  return (
    <>
      <PageHeader
        eyebrow="Workspace"
        title="Welcome back"
        subtitle="Resume an analysis, start a new one, or continue a lesson — every result stays cited and cross-checkable."
        actions={
          <Link href="/analyses/new" className="btn btn-primary h-10" data-tour="new-analysis">
            <Icon name="plus" size={17} />
            New analysis
          </Link>
        }
      />

      {/* Stat row */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {statCards.map((s, i) => (
          <div key={s.label} className={`card p-4 fade-in fade-in-${Math.min(i + 1, 3)}`}>
            <div className="flex items-center justify-between">
              <span className={`grid h-8 w-8 place-items-center rounded-md bg-surface-2 ${s.tone}`}>
                <Icon name={s.icon} size={16} />
              </span>
            </div>
            <p className="mono mt-3 text-2xl font-semibold tracking-tight">{s.value}</p>
            <p className="text-xs text-muted">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Main grid */}
      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="min-w-0 space-y-4 lg:col-span-2">
          <div data-tour="verified">
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-muted">
                {latest ? "Latest verified result" : "Example verified result"}
              </h2>
              <Link href="/analyses/new" className="text-xs font-medium text-primary hover:underline">
                Run your own →
              </Link>
            </div>
            <VerifiablePanel example={latest?.example ?? TRIAXIAL_EXAMPLE} collapsible />
            {latest ? (
              <p className="mt-2 text-xs text-faint">
                {latest.projectName} · saved {latest.when} — every value above is cross-checkable, step by step.
              </p>
            ) : (
              <p className="mt-2 text-xs text-faint">
                A sample computation from the triaxial module — run your own to see it here. Every value is cross-checkable, step by step.
              </p>
            )}
          </div>

          {/* Recent projects — live, most-recent first */}
          <div className="card">
            <header className="flex items-center justify-between border-b border-border px-4 py-3">
              <h2 className="text-sm font-semibold">Recent projects</h2>
              <Link href="/projects" className="text-xs font-medium text-primary hover:underline">
                All projects
              </Link>
            </header>
            {recentProjects.length === 0 ? (
              <div className="px-4 py-10 text-center">
                <p className="text-sm text-muted">No projects yet.</p>
                <Link href="/projects" className="btn btn-soft mt-3 h-9">
                  <Icon name="plus" size={15} /> Create your first project
                </Link>
              </div>
            ) : (
              <ul className="divide-y divide-border">
                {recentProjects.map((p) => (
                  <li key={p.id}>
                    <Link
                      href={`/projects/${p.id}` as Route}
                      className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-surface-2"
                    >
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-md bg-surface-2 text-muted">
                        <Icon name="projects" size={17} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{p.name}</p>
                        <p className="truncate text-xs text-faint">
                          {p.client ? `${p.client} · ` : ""}
                          {p.domain} · {p.analyses} {p.analyses === 1 ? "analysis" : "analyses"}
                        </p>
                      </div>
                      <Chip variant={STATUS_VARIANT[p.status]}>{p.status}</Chip>
                      <span className="hidden w-20 text-right text-xs text-faint sm:block">{p.updated}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* Side column */}
        <div className="min-w-0 space-y-4">
          <div className="card p-4">
            <h2 className="text-sm font-semibold">Quick actions</h2>
            <div className="mt-3 flex flex-col gap-2">
              <Link href="/analyses/new" className="btn btn-soft h-10 justify-start">
                <Icon name="plus" size={16} /> New analysis
              </Link>
              <Link href="/projects" className="btn btn-soft h-10 justify-start">
                <Icon name="projects" size={16} /> Open a project
              </Link>
              <Link href="/reports" className="btn btn-soft h-10 justify-start">
                <Icon name="reports" size={16} /> Compile a report
              </Link>
            </div>
          </div>

          {/* Needs attention — real, DB-derived unfinished work across the
              workspace. Self-hides when there's genuinely nothing (no "All
              clear" filler), and sits in the side rail so it never dominates the
              first mobile screenful ahead of the result and recent projects. */}
          <NeedsAttention items={attention} showProject />

          {/* Per-project rollup — datasets / analyses / reports at a glance, a
              real count breakdown distinct from the recent-projects list. */}
          {projects.length > 0 ? (
            <div className="card">
              <header className="flex items-center justify-between border-b border-border px-4 py-3">
                <h2 className="text-sm font-semibold">Project rollup</h2>
                <Link href="/projects" className="text-xs font-medium text-primary hover:underline">
                  All
                </Link>
              </header>
              <ul className="divide-y divide-border">
                {projects.map((p) => (
                  <li key={p.id}>
                    <Link
                      href={`/projects/${p.id}` as Route}
                      className="flex items-center gap-3 px-4 py-2.5 transition-colors hover:bg-surface-2"
                    >
                      <span className="min-w-0 flex-1 truncate text-sm font-medium">{p.name}</span>
                      <span className="flex shrink-0 items-center gap-3 text-xs text-muted">
                        <span className="inline-flex items-center gap-1" title={`${p.datasets} datasets`}>
                          <Icon name="table" size={13} className="text-faint" />
                          <span className="mono">{p.datasets}</span>
                        </span>
                        <span className="inline-flex items-center gap-1" title={`${p.analyses} analyses`}>
                          <Icon name="beaker" size={13} className="text-faint" />
                          <span className="mono">{p.analyses}</span>
                        </span>
                        <span className="inline-flex items-center gap-1" title={`${p.reports} reports`}>
                          <Icon name="reports" size={13} className="text-faint" />
                          <span className="mono">{p.reports}</span>
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {/* Continue learning — first available course, real structure, no fake progress */}
          <div className="card p-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold">Continue learning</h2>
              <Chip variant="info">Learn</Chip>
            </div>
            {nextCourse ? (
              <>
                <p className="mt-2 text-sm font-medium">{nextCourse.title}</p>
                <p className="text-xs text-muted">
                  {nextCourse.domain} · {nextCourse.level}
                </p>
                <p className="mt-2 text-xs text-faint">
                  {nextCourse.lessonCount} {nextCourse.lessonCount === 1 ? "lesson" : "lessons"}
                  {nextCourse.quizCount > 0
                    ? ` · ${nextCourse.quizCount}-question test · ${nextCourse.totalPoints} pts`
                    : ""}
                </p>
                <Link href={`/learn/${nextCourse.id}` as Route} className="btn btn-ghost mt-3 h-9 w-full">
                  Open course <Icon name="arrow-right" size={15} />
                </Link>
              </>
            ) : (
              <>
                <p className="mt-2 text-sm text-muted">No courses published yet.</p>
                <Link href="/learn" className="btn btn-ghost mt-3 h-9 w-full">
                  Browse Learn <Icon name="arrow-right" size={15} />
                </Link>
              </>
            )}
          </div>

          <div className="card p-4">
            <h2 className="text-sm font-semibold">System status</h2>
            <ul className="mt-3 space-y-2 text-sm">
              <li className="flex items-center justify-between">
                <span className="text-muted">Compute engine</span>
                {engine.online ? (
                  <span className="inline-flex items-center gap-1.5 text-accent">
                    <span className="relative flex h-2 w-2">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent opacity-60" />
                      <span className="relative inline-flex h-2 w-2 rounded-full bg-accent" />
                    </span>
                    {engine.version ? `Ready · v${engine.version}` : "Ready"}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-faint">
                    <span className="inline-flex h-2 w-2 rounded-full bg-border-strong" />
                    Offline
                  </span>
                )}
              </li>
              <li className="flex items-center justify-between">
                <span className="text-muted">Live modules</span>
                <span className="mono">{stats.methodsLive}</span>
              </li>
              <li className="flex items-center justify-between">
                <span className="text-muted">Methods catalogued</span>
                <span className="mono">{stats.methodsTotal}</span>
              </li>
              <li className="flex items-center justify-between">
                <span className="text-muted">Departments</span>
                <span className="mono">{stats.domains}</span>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </>
  );
}
