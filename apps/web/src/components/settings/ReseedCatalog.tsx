"use client";

import { useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { useToast } from "@/components/ui/Toast";

/**
 * Admin-only maintenance control (Settings → Catalog). Rebuilds the live catalog
 * from the curated source of truth by calling the idempotent seed endpoint, and
 * shows exactly what it wrote — so content edits (courses/lessons, methods,
 * materials, standards) go live without ever touching a raw URL. Rendered only
 * for role_global='admin'; the endpoint enforces the same gate server-side.
 *
 * Two scopes:
 *  - "catalog" (default): methods, materials, courses, standards, projects,
 *    datasets, reports — engine-free, instant, always safe.
 *  - "full": also re-runs the demo analyses through the compute engine (may wake
 *    a sleeping engine and take longer).
 */
type SeedResult =
  | { ok: true; scope: string; seeded: Record<string, number> }
  | { ok: false; error: string };

const LABELS: Record<string, string> = {
  method_domains: "Departments",
  method_catalog: "Methods",
  materials: "Materials",
  projects: "Projects",
  datasets: "Datasets",
  reports: "Reports",
  learning_paths: "Courses",
  lessons: "Lessons",
  lesson_blocks: "Lesson blocks",
  standards: "Standards",
  analyses: "Analyses",
};
const humanize = (k: string) => LABELS[k] ?? k.replace(/_/g, " ");

export function ReseedCatalog() {
  const toast = useToast();
  const [running, setRunning] = useState<null | "catalog" | "full">(null);
  const [result, setResult] = useState<{ scope: string; seeded: Record<string, number> } | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function run(scope: "catalog" | "full") {
    if (running) return;
    setRunning(scope);
    setError(null);
    try {
      const qs = scope === "catalog" ? "?scope=catalog" : "";
      const res = await fetch(`/api/dev/seed${qs}`, { method: "POST" });
      const data = (await res.json().catch(() => null)) as SeedResult | null;
      if (!res.ok || !data || !data.ok) {
        const msg = (data as { error?: string } | null)?.error ?? `Request failed (${res.status})`;
        setError(msg);
        setResult(null);
        toast.error("Reseed failed", msg);
        return;
      }
      setResult({ scope: data.scope, seeded: data.seeded });
      const total = Object.values(data.seeded).reduce((a, b) => a + b, 0);
      toast.success("Catalog reseeded", `${total} rows written · ${data.scope}`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setError(msg);
      setResult(null);
      toast.error("Reseed failed", msg);
    } finally {
      setRunning(null);
    }
  }

  return (
    <section className="card">
      <header className="flex items-center justify-between border-b border-border px-4 py-3">
        <h2 className="text-sm font-semibold">Catalog</h2>
        <span className="inline-flex items-center gap-1.5 text-xs text-faint">
          <Icon name="lock" size={13} /> Admin
        </span>
      </header>

      <div className="space-y-3 p-4">
        <p className="text-sm text-muted">
          Rebuild the live catalog from the curated source — courses &amp; lessons, the method
          library, materials, and reference standards. It&apos;s idempotent (upserts in place), so
          it&apos;s safe to run whenever content changes; edits go live immediately, no deploy.
        </p>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => run("catalog")}
            disabled={running !== null}
            className="btn btn-primary h-9 disabled:opacity-60"
          >
            <Icon
              name={running === "catalog" ? "activity" : "refresh"}
              size={15}
              className={running === "catalog" ? "animate-spin" : ""}
            />
            {running === "catalog" ? "Reseeding…" : "Reseed catalog"}
          </button>
          <button
            type="button"
            onClick={() => run("full")}
            disabled={running !== null}
            className="btn btn-ghost h-9 disabled:opacity-60"
          >
            <Icon
              name={running === "full" ? "activity" : "beaker"}
              size={15}
              className={running === "full" ? "animate-spin" : ""}
            />
            {running === "full" ? "Reseeding…" : "Full reseed (incl. demo analyses)"}
          </button>
        </div>

        <p className="text-xs text-faint">
          Catalog reseed is instant and never touches the compute engine. A full reseed also
          re-runs the demo analyses, which can wake a sleeping engine and take a little longer.
        </p>

        {error ? (
          <div className="flex items-start gap-2 rounded-md bg-danger-soft px-3 py-2 text-sm text-danger">
            <Icon name="alert-triangle" size={15} className="mt-0.5 shrink-0" />
            <span className="min-w-0 break-words">{error}</span>
          </div>
        ) : null}

        {result ? (
          <div className="rounded-md border border-border bg-surface-2 p-3">
            <p className="mb-2 flex items-center gap-1.5 text-xs font-medium text-accent">
              <Icon name="check" size={14} /> Wrote the {result.scope} catalog
            </p>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-1.5 sm:grid-cols-3">
              {Object.entries(result.seeded)
                .filter(([, n]) => n > 0)
                .map(([k, n]) => (
                  <div key={k} className="flex items-center justify-between gap-2 text-sm">
                    <dt className="truncate text-muted">{humanize(k)}</dt>
                    <dd className="mono font-medium">{n}</dd>
                  </div>
                ))}
            </dl>
          </div>
        ) : null}
      </div>
    </section>
  );
}
