import { AppShell } from "@/components/layout/AppShell";

// Report Studio: Draft → Review → Approved/Sealed. docs/UI_DESIGN.md §8.4. Scaffold stub.
export default function ReportsPage() {
  return (
    <AppShell>
      <h1 className="text-xl font-semibold">Reports</h1>
      <p className="mt-1 text-sm text-muted">
        Cited, standards-compliant reports with an appended audit trail.
      </p>
    </AppShell>
  );
}
