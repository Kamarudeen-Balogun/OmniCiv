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
import { fetchCourseProgressMap } from "@/lib/db/learn-progress";
import { fetchLearnSummary } from "@/lib/db/learn-rewards";
import { RewardsSummary } from "@/components/learn/RewardsSummary";
import { STATUS_VARIANT } from "@/lib/data/projects";
import { getCurrentUserView } from "@/lib/auth-server";

// Demo mode reads the workspace with the admin client (no cookies()), so opt out
// of static prerender — every counter and list below is a live DB read.
export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const [stats, projects, attention, latest, courses, progress, user, learn] = await Promise.all([
    fetchDashboardStats(),
    fetchProjects(),
    fetchAttention(),
    fetchLatestVerifiedResult(),
    fetchCourseMetas(),
    fetchCourseProgressMap(),
    getCurrentUserView(),
    fetchLearnSummary(),
  ]);

  // First name for the greeting — falls back to the plain greeting when the
  // account has no usable name (never an email prefix or a blank).
  const firstName = user?.name?.trim().split(/\s+/)[0] ?? "";
  // A workspace with nothing in it yet gets a short "what to do first" card;
  // it disappears the moment there's real work to show.
  const isFresh = stats.openProjects === 0 && stats.analyses === 0 && stats.reports === 0;

  // Headline counters — every value is a real COUNT for this workspace.
  // Each card links where the count lives (analyses point at the latest
  // saved analysis when there is one, else the projects list).
  const statCards: { label: string; value: number; icon: IconName; tone: string; href: Route }[] = [
    { label: "Projects", value: stats.openProjects, icon: "projects", tone: "text-primary", href: "/projects" },
    {
      label: "Analyses run",
      value: stats.analyses,
      icon: "activity",
      tone: "text-accent",
      href: latest
        ? (`/projects/${latest.projectSlug}/analyses/${latest.analysisSlug}` as Route)
        : "/projects",
    },
    { label: "Reports", value: stats.reports, icon: "reports", tone: "text-info", href: "/reports" },
    { label: "Live modules", value: stats.methodsLive, icon: "cpu", tone: "text-warning", href: "/methods" },
  ];

  const recentProjects = projects.slice(0, 5);
  // "Continue learning" points at the course the user is actually in the
  // middle of (lessons done, not passed) — not the first available one.
  // Only when nothing is in progress does it fall back to first available.
  const nextCourse =
    courses.find((c) => {
      const p = progress[c.id];
      return c.status === "available" && p !== undefined && p.completedLessons.length > 0 && !p.passed;
    }) ??
    courses.find((c) => c.status === "available") ??
    null;
  const nextProgress = nextCourse ? progress[nextCourse.id] : undefined;

  return (
    <>
      <PageHeader
        eyebrow="Workspace"
        title={firstName ? `Welcome back, ${firstName}` : "Welcome back"}
        subtitle="Resume an analysis, start a new one, or continue a lesson — every result stays cited and cross-checkable."
        actions={
          <Link href="/analyses/new" className="btn btn-primary h-10" data-tour="new-analysis">
            <Icon name="plus" size={17} />
            New analysis
          </Link>
        }
      />

      {/* First-run guidance — only while the workspace is empty. */}
      {isFresh ? (
        <div className="card mb-4 p-4 fade-in">
          <h2 className="text-sm font-semibold">Get started</h2>
          <p className="mt-1 text-sm text-muted">
            Three things to try first — each takes a couple of minutes.
          </p>
          <ol className="mt-3 space-y-2 text-sm">
            <li className="flex items-center gap-2">
              <span className="mono grid h-6 w-6 shrink-0 place-items-center rounded-full bg-primary-soft text-xs font-semibold text-primary">1</span>
              <Link href="/analyses/new" className="font-medium text-primary hover:underline">
                Run your first analysis
              </Link>
              <span className="text-muted">— pick a method, enter values, get a cited result.</span>
            </li>
            <li className="flex items-center gap-2">
              <span className="mono grid h-6 w-6 shrink-0 place-items-center rounded-full bg-primary-soft text-xs font-semibold text-primary">2</span>
              <Link href="/learn" className="font-medium text-primary hover:underline">
                Try a lesson
              </Link>
              <span className="text-muted">— learn by doing, with checks on the worked calculation.</span>
            </li>
            <li className="flex items-center gap-2">
              <span className="mono grid h-6 w-6 shrink-0 place-items-center rounded-full bg-primary-soft text-xs font-semibold text-primary">3</span>
              <Link href="/projects" className="font-medium text-primary hover:underline">
                Create a project
              </Link>
              <span className="text-muted">— keep analyses, datasets and reports together.</span>
            </li>
          </ol>
        </div>
      ) : null}

      {/* Stat row — each card is a link to where the count lives. */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {statCards.map((s, i) => (
          <Link
            key={s.label}
            href={s.href}
            className={`card card-hover p-4 fade-in fade-in-${Math.min(i + 1, 3)}`}
          >
            <div className="flex items-center justify-between">
              <span className={`grid h-8 w-8 place-items-center rounded-md bg-surface-2 ${s.tone}`}>
                <Icon name={s.icon} size={16} />
              </span>
            </div>
            <p className="mono mt-3 text-2xl font-semibold tracking-tight">{s.value}</p>
            <p className="text-xs text-muted">{s.label}</p>
          </Link>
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
              // Capped at 5 rows and internally scrollable, like every other
              // list on this page — the card never grows the page.
              <ul className="max-h-[320px] divide-y divide-border overflow-y-auto">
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
                      <span className="w-20 shrink-0 text-right text-xs text-faint">{p.updated}</span>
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
              <ul className="max-h-[320px] divide-y divide-border overflow-y-auto">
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

          {/* Continue learning — the course in progress, with real progress;
              only when nothing is in progress does it offer a fresh course. */}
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
                  {nextProgress && nextProgress.completedLessons.length > 0
                    ? `${nextProgress.completedLessons.length} of ${nextCourse.lessonCount} lessons done · `
                    : ""}
                  {nextCourse.lessonCount} {nextCourse.lessonCount === 1 ? "lesson" : "lessons"}
                  {nextCourse.quizCount > 0
                    ? ` · ${nextCourse.quizCount}-question test · ${nextCourse.totalPoints} pts`
                    : ""}
                </p>
                <Link href={`/learn/${nextCourse.id}` as Route} className="btn btn-ghost mt-3 h-9 w-full">
                  {nextProgress && nextProgress.completedLessons.length > 0 ? "Continue" : "Open course"}{" "}
                  <Icon name="arrow-right" size={15} />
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

          {/* Learning rewards — lifetime points, day streak and the badge
              shelf (Learn step 3). */}
          <RewardsSummary summary={learn} compact />
        </div>
      </div>
    </>
  );
}
