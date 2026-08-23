import { AppShell } from "@/components/layout/AppShell";

/**
 * New Analysis wizard: Domain → Method → Standard → Inputs → Review → Run.
 * Standard is chosen explicitly and its citation shown BEFORE compute
 * (docs/UI_DESIGN.md §8.2, docs/GUARDRAILS.md §6). Scaffold stub.
 */
export default function NewAnalysisPage() {
  const steps = ["Domain", "Method", "Standard", "Inputs", "Review", "Run"];
  return (
    <AppShell>
      <h1 className="text-xl font-semibold">New analysis</h1>
      <ol className="mt-4 flex flex-wrap gap-2 text-xs text-muted">
        {steps.map((s, i) => (
          <li key={s} className="rounded-full border border-border px-3 py-1">
            {i + 1}. {s}
          </li>
        ))}
      </ol>
    </AppShell>
  );
}
