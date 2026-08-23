import { AppShell } from "@/components/layout/AppShell";

// Projects list → project → analyses. See docs/UI_DESIGN.md §5. Scaffold stub.
export default function ProjectsPage() {
  return (
    <AppShell>
      <h1 className="text-xl font-semibold">Projects</h1>
      <p className="mt-1 text-sm text-muted">Your workspaces and their analyses.</p>
    </AppShell>
  );
}
