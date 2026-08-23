import { AppShell } from "@/components/layout/AppShell";

// Learn hub: paths → lessons → live sandbox on the real compute engine. docs/UI_DESIGN.md §8.6. Scaffold stub.
export default function LearnPage() {
  return (
    <AppShell>
      <h1 className="text-xl font-semibold">Learn</h1>
      <p className="mt-1 text-sm text-muted">
        Interactive lessons that run on the same verified engine as Practice mode.
      </p>
    </AppShell>
  );
}
