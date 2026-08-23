import { AppShell } from "@/components/layout/AppShell";

// Knowledge Archive: browse/search by standard family × domain. docs/KNOWLEDGE_BASE.md. Scaffold stub.
export default function KnowledgePage() {
  return (
    <AppShell>
      <h1 className="text-xl font-semibold">Knowledge</h1>
      <p className="mt-1 text-sm text-muted">
        Search standards and formulas — results labeled by source, never blended.
      </p>
    </AppShell>
  );
}
