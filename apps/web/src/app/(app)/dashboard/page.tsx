import { AppShell } from "@/components/layout/AppShell";

/**
 * Dashboard — Practice/Learn home. Recent projects, resume analysis,
 * quick actions, and system trust indicators (see docs/UI_DESIGN.md §8.1).
 * Scaffold stub.
 */
export default function DashboardPage() {
  return (
    <AppShell>
      <h1 className="text-xl font-semibold">Dashboard</h1>
      <p className="mt-1 text-sm text-muted">
        Resume an analysis, start a new one, or continue a lesson.
      </p>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {/* Responsive card grid: stacks on mobile, 2-up sm, 3-up xl */}
        <div className="rounded-md border border-border bg-surface p-4">
          <h2 className="text-sm font-medium">Recent projects</h2>
          <p className="mt-2 text-sm text-muted">No projects yet.</p>
        </div>
        <div className="rounded-md border border-border bg-surface p-4">
          <h2 className="text-sm font-medium">Quick actions</h2>
          <p className="mt-2 text-sm text-muted">New analysis · Upload data</p>
        </div>
        <div className="rounded-md border border-border bg-surface p-4">
          <h2 className="text-sm font-medium">System status</h2>
          <p className="mt-2 text-sm text-accent">Compute engine: ready</p>
        </div>
      </div>
    </AppShell>
  );
}
