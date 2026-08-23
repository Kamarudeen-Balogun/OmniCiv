import Link from "next/link";
import type { Route } from "next";
import { PageHeader } from "@/components/layout/PageHeader";
import { Icon, type IconName } from "@/components/ui/Icon";
import { Chip } from "@/components/ui/Chip";
import { VerifiablePanel } from "@/components/compute/VerifiablePanel";
import { TRIAXIAL_EXAMPLE } from "@/lib/compute/triaxial-example";

const STATS: { label: string; value: string; icon: IconName; tone: string }[] = [
  { label: "Active projects", value: "3", icon: "projects", tone: "text-primary" },
  { label: "Analyses run", value: "12", icon: "activity", tone: "text-accent" },
  { label: "Reports", value: "4", icon: "reports", tone: "text-info" },
  { label: "Modules available", value: "1", icon: "cpu", tone: "text-warning" },
];

const RECENT: { name: string; module: string; project: string; projectId: string; status: "ok" | "anomaly"; when: string }[] = [
  { name: "Triaxial CD — Borehole BH-04", module: "geotech.triaxial", project: "Riverside Bridge", projectId: "riverside", status: "ok", when: "just now" },
  { name: "Triaxial CD — Borehole BH-02", module: "geotech.triaxial", project: "Riverside Bridge", projectId: "riverside", status: "ok", when: "2h ago" },
  { name: "Bearing capacity — Pier 3", module: "geotech.bearing", project: "Harbor Extension", projectId: "harbor", status: "anomaly", when: "yesterday" },
];

export default function DashboardPage() {
  return (
    <>
      <PageHeader
        eyebrow="Workspace"
        title="Welcome back"
        subtitle="Resume an analysis, start a new one, or continue a lesson — every result stays cited and cross-checkable."
        actions={
          <Link href="/analyses/new" className="btn btn-primary h-10">
            <Icon name="plus" size={17} />
            New analysis
          </Link>
        }
      />

      {/* Stat row */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {STATS.map((s, i) => (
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
      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <div>
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-muted">Latest result</h2>
              <Link href="/analyses/new" className="text-xs font-medium text-primary hover:underline">
                Run another →
              </Link>
            </div>
            <VerifiablePanel example={TRIAXIAL_EXAMPLE} />
          </div>

          {/* Recent analyses */}
          <div className="card">
            <header className="flex items-center justify-between border-b border-border px-4 py-3">
              <h2 className="text-sm font-semibold">Recent analyses</h2>
              <Link href="/projects" className="text-xs font-medium text-primary hover:underline">
                All projects
              </Link>
            </header>
            <ul className="divide-y divide-border">
              {RECENT.map((r) => (
                <li key={r.name}>
                  <Link
                    href={`/projects/${r.projectId}` as Route}
                    className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-surface-2"
                  >
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-md bg-surface-2 text-muted">
                      <Icon name="beaker" size={17} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{r.name}</p>
                      <p className="mono truncate text-xs text-faint">
                        {r.module} · {r.project}
                      </p>
                    </div>
                    <Chip variant={r.status === "ok" ? "verified" : "danger"}>
                      {r.status === "ok" ? "Verified" : "Review"}
                    </Chip>
                    <span className="hidden w-16 text-right text-xs text-faint sm:block">{r.when}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Side column */}
        <div className="space-y-4">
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

          <div className="card p-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold">Continue learning</h2>
              <Chip variant="info">Learn</Chip>
            </div>
            <p className="mt-2 text-sm font-medium">Mohr-Coulomb failure envelope</p>
            <p className="text-xs text-muted">Lesson 3 of 5</p>
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-surface-2">
              <div className="h-full w-3/5 rounded-full bg-primary" />
            </div>
            <Link href="/learn" className="btn btn-ghost mt-3 h-9 w-full">
              Resume lesson <Icon name="arrow-right" size={15} />
            </Link>
          </div>

          <div className="card p-4">
            <h2 className="text-sm font-semibold">System status</h2>
            <ul className="mt-3 space-y-2 text-sm">
              <li className="flex items-center justify-between">
                <span className="text-muted">Compute engine</span>
                <span className="inline-flex items-center gap-1.5 text-accent">
                  <span className="relative flex h-2 w-2">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent opacity-60" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-accent" />
                  </span>
                  Ready
                </span>
              </li>
              <li className="flex items-center justify-between">
                <span className="text-muted">Registered modules</span>
                <span className="mono">1</span>
              </li>
              <li className="flex items-center justify-between">
                <span className="text-muted">Standards library</span>
                <span className="mono">1</span>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </>
  );
}
