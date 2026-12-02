import "server-only";
import type { Route } from "next";
import { getDbContext } from "@/lib/db/context";
import type { Json } from "@/lib/db/database.types";
import { MODULE_NAMES } from "@/lib/compute/result-meta";
import { isSeededProject } from "@/lib/data/projects";

/**
 * The Needs-attention layer — the app surfacing unfinished or off-nominal work
 * instead of waiting to be asked. Every item is derived from a CONCRETE database
 * state (no fabricated "stale" heuristics — there's no `updated_at` to lean on),
 * scoped either workspace-wide (dashboard) or to one project (project Overview).
 *
 * Four signals, each a real query against this workspace's projects:
 *   1. Empty reports        — a report with zero sections (info: a nudge).
 *   2. Pending datasets     — validation_status = 'pending' (info: a nudge).
 *   3. Orphaned sections    — a report section whose source analysis was deleted
 *                             (warn: the report can't render/export that part).
 *   4. Silent engine fallback — an analysis saved with a payload but no
 *                             engine_version, i.e. a result that may be a bundled
 *                             example rather than a live computation (warn: an
 *                             OmniCiv-specific honesty guard; 0 in a healthy DB).
 *
 * "warn" means something is wrong and should be fixed; "info" means work is
 * simply unfinished. When there's nothing to report the list is empty and the UI
 * says "All clear" — it never invents items.
 */

export type AttentionSeverity = "warn" | "info";
export type AttentionKind =
  | "empty-report"
  | "pending-dataset"
  | "orphaned-sections"
  | "silent-fallback";

export type AttentionItem = {
  /** Stable React key. */
  id: string;
  severity: AttentionSeverity;
  kind: AttentionKind;
  /** Primary line — the name of the thing needing attention. */
  title: string;
  /** One-line explanation of what to do. */
  detail: string;
  /** Owning project name — shown on the workspace-wide card for context. */
  project: string;
  /** Where the CTA goes (slug-routed, typedRoutes-safe). */
  href: Route;
  cta: string;
};

const SEV_RANK: Record<AttentionSeverity, number> = { warn: 0, info: 1 };

const asObj = (c: Json | null | undefined): Record<string, unknown> =>
  c && typeof c === "object" && !Array.isArray(c) ? (c as Record<string, unknown>) : {};

type SectionRow = { report_id: string; kind: string | null; content: Json };

/**
 * Build the needs-attention list. `scope.projectSlug` narrows every signal to a
 * single project (used by the project Overview strip); omit it for the
 * workspace-wide dashboard card. Returns items warn-first, then info.
 */
export async function fetchAttention(scope?: { projectSlug?: string }): Promise<AttentionItem[]> {
  const { db, workspaceId } = await getDbContext();

  // Projects in scope — their ids scope every child query below, exactly like
  // the childCount pattern in stats.ts.
  let projectQuery = db.from("projects").select("id,slug,name,created_by").eq("workspace_id", workspaceId);
  if (scope?.projectSlug) projectQuery = projectQuery.eq("slug", scope.projectSlug);
  const { data: projectRows, error: pErr } = await projectQuery;
  if (pErr) throw new Error(`fetchAttention.projects: ${pErr.message}`);
  const projects = projectRows ?? [];
  if (projects.length === 0) return [];
  const projectIds = projects.map((p) => p.id);
  const projectById = new Map(projects.map((p) => [p.id, { slug: p.slug ?? p.id, name: p.name }]));

  // Reports, resolvable analyses (for orphan detection), silent-fallback
  // analyses, and pending datasets — four bounded queries, no N+1.
  const [reportsRes, analysesRes, fallbackRes, datasetsRes] = await Promise.all([
    db.from("reports").select("id,slug,title,project_id").in("project_id", projectIds),
    // Only analyses carrying a snapshot can back a report section — mirror the
    // resolution set that fetchReportDetail uses (result_payload not null).
    db.from("analyses").select("id,slug,project_id").in("project_id", projectIds).not("result_payload", "is", null),
    db
      .from("analyses")
      .select("id,slug,method_key,project_id")
      .in("project_id", projectIds)
      .is("engine_version", null)
      .not("result_payload", "is", null),
    db
      .from("datasets")
      .select("id,slug,name,project_id")
      .in("project_id", projectIds)
      .eq("validation_status", "pending"),
  ]);
  if (reportsRes.error) throw new Error(`fetchAttention.reports: ${reportsRes.error.message}`);
  if (analysesRes.error) throw new Error(`fetchAttention.analyses: ${analysesRes.error.message}`);
  if (fallbackRes.error) throw new Error(`fetchAttention.fallback: ${fallbackRes.error.message}`);
  if (datasetsRes.error) throw new Error(`fetchAttention.datasets: ${datasetsRes.error.message}`);
  const reports = reportsRes.data ?? [];

  // Sections for those reports (guard the empty-`.in` case, per stats.ts).
  let sections: SectionRow[] = [];
  if (reports.length > 0) {
    const { data: secRows, error: sErr } = await db
      .from("report_sections")
      .select("report_id,kind,content")
      .in("report_id", reports.map((r) => r.id));
    if (sErr) throw new Error(`fetchAttention.sections: ${sErr.message}`);
    sections = (secRows ?? []) as SectionRow[];
  }

  // Valid analysis ids/slugs per project — a section resolves if EITHER matches
  // (content may store the uuid or the slug), exactly like fetchReportDetail.
  const validByProject = new Map<string, { ids: Set<string>; slugs: Set<string> }>();
  for (const a of analysesRes.data ?? []) {
    const v = validByProject.get(a.project_id) ?? { ids: new Set<string>(), slugs: new Set<string>() };
    v.ids.add(a.id);
    if (a.slug) v.slugs.add(a.slug);
    validByProject.set(a.project_id, v);
  }

  const secByReport = new Map<string, SectionRow[]>();
  for (const s of sections) {
    const list = secByReport.get(s.report_id) ?? [];
    list.push(s);
    secByReport.set(s.report_id, list);
  }

  const items: AttentionItem[] = [];

  for (const r of reports) {
    const proj = projectById.get(r.project_id);
    if (!proj) continue;
    const reportSlug = r.slug ?? r.id;
    const secs = secByReport.get(r.id) ?? [];

    // (1) Empty report — no sections at all.
    if (secs.length === 0) {
      items.push({
        id: `empty-report:${r.id}`,
        severity: "info",
        kind: "empty-report",
        title: r.title,
        detail: "This report has no sections yet — add a verified analysis to it.",
        project: proj.name,
        href: `/projects/${proj.slug}/reports/${reportSlug}` as Route,
        cta: "Open report",
      });
      continue; // an empty report can't also have orphaned sections
    }

    // (3) Orphaned sections — an analysis-backed section whose source is gone.
    const valid = validByProject.get(r.project_id) ?? { ids: new Set<string>(), slugs: new Set<string>() };
    let orphans = 0;
    for (const s of secs) {
      if (s.kind !== "analysis") continue; // non-analysis sections carry no source
      const c = asObj(s.content);
      const aId = typeof c.analysisId === "string" ? c.analysisId : null;
      const aSlug = typeof c.analysisSlug === "string" ? c.analysisSlug : null;
      const resolved = (aId != null && valid.ids.has(aId)) || (aSlug != null && valid.slugs.has(aSlug));
      if (!resolved) orphans++;
    }
    if (orphans > 0) {
      items.push({
        id: `orphaned:${r.id}`,
        severity: "warn",
        kind: "orphaned-sections",
        title: r.title,
        detail: `${orphans} ${orphans === 1 ? "section references" : "sections reference"} a deleted analysis — remove ${orphans === 1 ? "it" : "them"} to tidy the report.`,
        project: proj.name,
        href: `/projects/${proj.slug}/reports/${reportSlug}` as Route,
        cta: "Resolve",
      });
    }
  }

  // (2) Pending datasets — registered but not yet validated against a schema.
  for (const d of datasetsRes.data ?? []) {
    const proj = projectById.get(d.project_id);
    if (!proj) continue;
    items.push({
      id: `pending-dataset:${d.id}`,
      severity: "info",
      kind: "pending-dataset",
      title: d.name,
      detail: "Registered but not yet validated against a schema.",
      project: proj.name,
      href: `/projects/${proj.slug}/data` as Route,
      cta: "Review",
    });
  }

  // (4) Silent engine fallback — a saved result with no engine_version. This is
  // the honesty guard: it should never appear in a healthy DB. Seeded demo
  // projects are EXCLUDED: their analyses are bundled examples by design
  // (labelled "Seeded example" wherever they are listed), so flagging them
  // put a permanent "2 Needs attention" on the example project — 3
  // Verified analyses, 0 reports, 0 datasets — with nothing for the
  // owner to fix (re-run failure 1a, 2026-12-02). A seeded analysis that
  // a user re-runs and saves as their own is a new row in their own
  // project, so it is still guarded.
  const seededProjectIds = new Set(
    projects
      .filter((p) =>
        isSeededProject({
          slug: (p as { slug?: string | null }).slug ?? (p as { id: string }).id,
          name: (p as { name?: string | null }).name,
          created_by: (p as { created_by?: string | null }).created_by,
        }),
      )
      .map((p) => p.id),
  );
  for (const a of fallbackRes.data ?? []) {
    if (seededProjectIds.has(a.project_id)) continue;
    const proj = projectById.get(a.project_id);
    if (!proj) continue;
    const analysisSlug = a.slug ?? a.id;
    items.push({
      id: `fallback:${a.id}`,
      severity: "warn",
      kind: "silent-fallback",
      title: MODULE_NAMES[a.method_key] ?? a.method_key,
      detail: "Saved without an engine version — this may be a bundled example, not a live computation. Re-run to verify.",
      project: proj.name,
      href: `/projects/${proj.slug}/analyses/${analysisSlug}` as Route,
      cta: "Inspect",
    });
  }

  // Warn before info; stable by kind then title within a severity.
  items.sort(
    (a, b) =>
      SEV_RANK[a.severity] - SEV_RANK[b.severity] ||
      a.kind.localeCompare(b.kind) ||
      a.title.localeCompare(b.title),
  );
  return items;
}
