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
import { EXAMPLE_PROJECT_SLUG } from "@/lib/db/onboarding";
import { fetchCourseMetas } from "@/lib/db/courses";
import { fetchCourseProgressMap } from "@/lib/db/learn-progress";
import { fetchLearnSummary } from "@/lib/db/learn-rewards";
import { fetchOnboardingProgress } from "@/lib/db/onboarding-progress";
import { OnboardingChecklist } from "@/components/onboarding/OnboardingChecklist";
import { RewardsSummary } from "@/components/learn/RewardsSummary";
import { STATUS_VARIANT } from "@/lib/data/projects";
import { plural } from "@/lib/text";
import { getCurrentUserView } from "@/lib/auth-server";
import { fetchMyUnitPreferences } from "@/lib/db/profile";

// Demo mode reads the workspace with the admin client (no cookies()), so opt out
// of static prerender — every counter and list below is a live DB read.
export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const [stats, projects, attention, latest, courses, progress, user, learn, onboarding, unitPrefs] = await Promise.all([
    fetchDashboardStats(),
    fetchProjects(),
    fetchAttention(),
    fetchLatestVerifiedResult(),
    fetchCourseMetas(),
    fetchCourseProgressMap(),
    getCurrentUserView(),
    fetchLearnSummary(),
    fetchOnboardingProgress(),
    fetchMyUnitPreferences(),
  ]);

  // First name for the greeting — falls back to the plain greeting when the
  // account has no usable name (never an email prefix or a blank).
  const firstName = user?.name?.trim().split(/\s+/)[0] ?? "";

  // Headline counters — every value is a real COUNT for this workspace.
  // Each card links where the count lives (analyses point at the latest
  // saved analysis when there is one, else the projects list).
  // The Projects tile counts exactly the projects this page lists — own
  // workspace PLUS projects shared with the caller (fetchProjects), archived
  // included — because it links to /projects, whose default "All" filter
  // shows that same list. Counting only the own workspace's open projects
  // (stats.openProjects) undercounted for an invited member: mide saw a
  // "3 Projects" tile above a 4-row Recent list, the 4th being the admin's
  // shared Bamboo project (2026-12-01). The tile and the lists share one
  // source array, so they cannot disagree again.
  // Stat labels pluralise on the count (re-run failure 7, 2026-12-02:
  // "1 Reports" read wrong). "Analyses run" is already a plural noun
  // phrase, so it never changes. The helper lives in lib/text.ts so the
  // smoke test can exercise it without rendering the page.
  const statCards: { label: string; value: number; icon: IconName; tone: string; href: Route }[] = [
    {
      label: plural(projects.length, "Project", "Projects"),
      value: projects.length,
      icon: "projects",
      tone: "text-primary",
      href: "/projects",
    },
    {
      label: "Analyses run",
      value: stats.analyses,
      icon: "activity",
      tone: "text-accent",
      href: latest
        ? (`/projects/${latest.projectSlug}/analyses/${latest.analysisSlug}` as Route)
        : "/projects",
    },
    {
      label: plural(stats.reports, "Report", "Reports"),
      value: stats.reports,
      icon: "reports",
      tone: "text-info",
      href: "/reports",
    },
    {
      label: plural(stats.methodsLive, "Live module", "Live modules"),
      value: stats.methodsLive,
      icon: "cpu",
      tone: "text-warning",
      href: "/methods",
    },
  ];

  // Recently used projects at the top of the dashboard show AT MOST ONE
  // row (2026-12-03, owner — same rule as the methods catalog's Recently
  // used section): the full list lives on /projects behind the button
  // below, shown only when there is more than one project to see. The
  // Projects tile still counts every project, and the Project rollup below
  // still lists them all, so nothing is hidden by the cap.
  const recentProjects = projects.slice(0, 1);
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
          <Link prefetch={false} href="/analyses/new" className="btn btn-primary h-10" data-tour="new-analysis">
            <Icon name="plus" size={17} />
            New analysis
          </Link>
        }
      />

      {/* First-run checklist — replaces the old passive "Get started" card.
          Each item links where the thing is done and ticks itself off from
          saved data (the seeded example project never counts); dismissible,
          and gone once everything is done. */}
      <OnboardingChecklist progress={onboarding} />

      {/* Stat row — each card is a link to where the count lives. */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {statCards.map((s, i) => (
          <Link prefetch={false}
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
                {/* The seeded example project carries genuine saved rows, so
                    "latest" is non-null on a brand-new account — but it is
                    the example's result, not the user's own (audit #10). */}
                {latest && latest.projectSlug !== EXAMPLE_PROJECT_SLUG
                  ? "Latest verified result"
                  : "Example verified result"}
              </h2>
            </div>
            <VerifiablePanel example={latest?.example ?? TRIAXIAL_EXAMPLE} collapsible unitPreferences={unitPrefs} />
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

          {/* Recent projects — live, most-recent first. At most one row at
              the top; the rest live on /projects. */}
          <div className="card">
            <header className="flex items-center justify-between border-b border-border px-4 py-3">
              <h2 className="text-sm font-semibold">Recent projects</h2>
            </header>
            {recentProjects.length === 0 ? (
              <div className="px-4 py-10 text-center">
                <p className="text-sm text-muted">No projects yet.</p>
                <Link prefetch={false} href="/projects" className="btn btn-soft mt-3 h-9">
                  <Icon name="plus" size={15} /> Create your first project
                </Link>
              </div>
            ) : (
              // One row only — no inner scroller needed any more (the 5-row
              // cap and its 320px scroll box went with the cap).
              <ul className="divide-y divide-border">
                {recentProjects.map((p) => (
                  <li key={p.id}>
                    <Link prefetch={false}
                      href={`/projects/${p.id}` as Route}
                      className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-surface-2"
                    >
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-md bg-surface-2 text-muted">
                        <Icon name="projects" size={17} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="line-clamp-2 break-words text-sm font-medium leading-snug">{p.name}</p>
                        <p className="line-clamp-2 break-words text-xs leading-relaxed text-faint">
                          {p.client ? `${p.client} · ` : ""}
                          {p.domain} · {p.analyses} {p.analyses === 1 ? "analysis" : "analyses"}
                        </p>
                      </div>
                      <Chip variant={STATUS_VARIANT[p.status]}>{p.status}</Chip>
                      <span className="hidden w-20 shrink-0 text-right text-xs text-faint sm:block">{p.updated}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            {projects.length > 1 ? (
              <div className="border-t border-border p-3">
                <Link prefetch={false} href="/projects" className="btn btn-ghost h-11 w-full">
                  <Icon name="projects" size={15} /> View all recent projects ({projects.length})
                  <Icon name="arrow-right" size={15} />
                </Link>
              </div>
            ) : null}
          </div>
        </div>

        {/* Side column */}
        <div className="min-w-0 space-y-4">
          <div className="card p-4">
            <h2 className="text-sm font-semibold">Quick actions</h2>
            <div className="mt-3 flex flex-col gap-2">
              <Link prefetch={false} href="/projects" className="btn btn-soft h-10 justify-start">
                <Icon name="projects" size={16} /> Open a project
              </Link>
              <Link prefetch={false} href="/reports" className="btn btn-soft h-10 justify-start">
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
                <Link prefetch={false} href="/projects" className="text-xs font-medium text-primary hover:underline">
                  All
                </Link>
              </header>
              <ul className="max-h-[320px] divide-y divide-border overflow-y-auto">
                {projects.map((p) => (
                  <li key={p.id}>
                    <Link prefetch={false}
                      href={`/projects/${p.id}` as Route}
                      className="flex items-center gap-3 px-4 py-2.5 transition-colors hover:bg-surface-2"
                    >
                      <span className="line-clamp-2 min-w-0 flex-1 break-words text-sm font-medium leading-snug">{p.name}</span>
                      <span className="flex shrink-0 items-center gap-3 text-xs text-muted">
                        <span className="inline-flex items-center gap-1" title={`${p.datasets} ${plural(p.datasets, "dataset", "datasets")}`}>
                          <Icon name="table" size={13} className="text-faint" />
                          <span className="mono">{p.datasets}</span>
                        </span>
                        <span className="inline-flex items-center gap-1" title={`${p.analyses} ${plural(p.analyses, "analysis", "analyses")}`}>
                          <Icon name="beaker" size={13} className="text-faint" />
                          <span className="mono">{p.analyses}</span>
                        </span>
                        <span className="inline-flex items-center gap-1" title={`${p.reports} ${plural(p.reports, "report", "reports")}`}>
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
                <Link prefetch={false} href={`/learn/${nextCourse.id}` as Route} className="btn btn-ghost mt-3 h-9 w-full">
                  {nextProgress && nextProgress.completedLessons.length > 0 ? "Continue" : "Open course"}{" "}
                  <Icon name="arrow-right" size={15} />
                </Link>
              </>
            ) : (
              <>
                <p className="mt-2 text-sm text-muted">No courses published yet.</p>
                <Link prefetch={false} href="/learn" className="btn btn-ghost mt-3 h-9 w-full">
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
