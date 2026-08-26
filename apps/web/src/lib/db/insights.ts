import "server-only";
import { getDbContext } from "@/lib/db/context";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/db/database.types";
import type { WorkedExample } from "@/lib/compute/types";
import { MODULE_NAMES } from "@/lib/compute/result-meta";

/**
 * The Insights layer — reads every verified analysis in a project and groups
 * them by the module that produced them, so the project's numbers can be
 * compared at a glance. It rehydrates each analysis straight from its
 * `result_payload` snapshot (the same render source the analysis panel, report
 * builder and exporter use), so Insights never recomputes and never drifts from
 * the analysis it shows. Nothing here is fabricated: a group with one analysis
 * shows one column; a group with two-plus shows a side-by-side comparison and,
 * where the plots share an axis, an overlay.
 *
 * `engine_version IS NULL` on a row with a payload means the value came from a
 * bundled fallback, not the engine — we carry that through as `fallback` so the
 * UI can flag it honestly (it never silently presents a fallback as verified).
 */

type DbClient = SupabaseClient<Database>;

const testTypeOf = (methodKey: string): string => MODULE_NAMES[methodKey] ?? methodKey;

export type InsightAnalysis = {
  slug: string;
  /** A distinguishing label — the snapshot title, disambiguated within a group. */
  label: string;
  methodKey: string;
  example: WorkedExample;
  /** True when the row has no engine_version — a bundled fallback, not verified. */
  fallback: boolean;
};

export type InsightGroup = {
  methodKey: string;
  testType: string;
  analyses: InsightAnalysis[];
};

export type ProjectInsights = {
  projectName: string;
  projectSlug: string;
  /** One group per method present, comparable groups (≥2) first. */
  groups: InsightGroup[];
  /** Flat list of every analysis, for the at-a-glance matrix. */
  all: InsightAnalysis[];
  total: number;
  /** How many methods have ≥2 analyses (i.e. something to compare). */
  comparableGroups: number;
};

/**
 * Every verified analysis in a project, grouped by method for comparison.
 * Mirrors `fetchReportDetail`'s analyses query (payload-only rows, workspace
 * scoped through `getDbContext`). Returns null when the project isn't found in
 * the workspace; returns an empty shape when the project simply has no analyses.
 */
export async function fetchProjectInsights(projectSlug: string): Promise<ProjectInsights | null> {
  const { db, workspaceId } = await getDbContext();

  const { data: project, error: pErr } = await (db as DbClient)
    .from("projects")
    .select("id,name,slug")
    .eq("workspace_id", workspaceId)
    .eq("slug", projectSlug)
    .maybeSingle();
  if (pErr) throw new Error(`fetchProjectInsights.project(${projectSlug}): ${pErr.message}`);
  if (!project) return null;

  const { data: rows, error } = await (db as DbClient)
    .from("analyses")
    .select("id,slug,method_key,result_payload,engine_version,sort_order")
    .eq("project_id", project.id)
    .not("result_payload", "is", null)
    .order("sort_order", { ascending: true });
  if (error) throw new Error(`fetchProjectInsights.analyses(${projectSlug}): ${error.message}`);

  const groupsMap = new Map<string, InsightAnalysis[]>();
  const all: InsightAnalysis[] = [];
  for (const a of rows ?? []) {
    const ex = a.result_payload as unknown as WorkedExample | null;
    if (!ex || !Array.isArray(ex.results)) continue; // guard malformed snapshots
    const item: InsightAnalysis = {
      slug: a.slug ?? a.id,
      label: ex.title || testTypeOf(a.method_key),
      methodKey: a.method_key,
      example: ex,
      fallback: a.engine_version == null,
    };
    all.push(item);
    const list = groupsMap.get(a.method_key) ?? [];
    list.push(item);
    groupsMap.set(a.method_key, list);
  }

  // Disambiguate identical labels inside a group ("… · #1", "… · #2") so two
  // runs of the same test read as distinct columns. Mutates the shared objects,
  // so `all` and the group see the same disambiguated label.
  const groups: InsightGroup[] = [];
  for (const [methodKey, list] of groupsMap) {
    const total = new Map<string, number>();
    for (const it of list) total.set(it.label, (total.get(it.label) ?? 0) + 1);
    const seen = new Map<string, number>();
    for (const it of list) {
      if ((total.get(it.label) ?? 0) > 1) {
        const n = (seen.get(it.label) ?? 0) + 1;
        seen.set(it.label, n);
        it.label = `${it.label} · #${n}`;
      }
    }
    groups.push({ methodKey, testType: testTypeOf(methodKey), analyses: list });
  }

  // Comparable groups (≥2) first so the interesting comparisons surface at the
  // top; then alphabetical by test type for a stable order.
  groups.sort((a, b) => {
    const ca = a.analyses.length >= 2 ? 1 : 0;
    const cb = b.analyses.length >= 2 ? 1 : 0;
    if (ca !== cb) return cb - ca;
    return a.testType.localeCompare(b.testType);
  });

  return {
    projectName: project.name,
    projectSlug: project.slug ?? project.id,
    groups,
    all,
    total: all.length,
    comparableGroups: groups.filter((g) => g.analyses.length >= 2).length,
  };
}
