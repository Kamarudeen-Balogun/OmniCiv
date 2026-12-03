import "server-only";
import { getDbContext } from "@/lib/db/context";
import { guardNullResult } from "@/lib/db/null-guard";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/db/database.types";
import type { WorkedExample } from "@/lib/compute/types";
import { MODULE_NAMES } from "@/lib/compute/result-meta";
import { isSeededProject } from "@/lib/data/projects";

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
  /** True when the analysis lives in a seeded example project — one of the
   *  bundled examples the project ships with, not a run of the owner's own
   *  (audit finding 5, 2026-12-02). Derived from the project, because the
   *  seed stamps no per-row marker: a run the owner saves themselves under
   *  the seeded example project is shown with the same tag — the honest
   *  long-term fix is a `seeded_example` column on analyses, stamped by
   *  the seed. Until then the project-level tag is what the data supports. */
  seeded: boolean;
};

export type InsightGroup = {
  methodKey: string;
  testType: string;
  analyses: InsightAnalysis[];
};

export type ProjectInsights = {
  projectName: string;
  projectSlug: string;
  /** One group per method present, comparable groups (≥2) first. Groups still
   *  list bundled fallback columns (each tagged "fallback — not
   *  engine-verified" in the UI); the counts below never count them. */
  groups: InsightGroup[];
  /** Flat list of every analysis, for the at-a-glance matrix. */
  all: InsightAnalysis[];
  /** Verified analyses only — fallback rows are NOT counted here, so the
   *  header "Every verified result in this project, compared" is true.
   *  Seeded examples ARE counted here: their numbers are engine-verified
   *  goldens (stamped with an engine version), so they are verified results
   *  — they are separated out by `seededTotal` below, not excluded. */
  total: number;
  /** Bundled fallback examples in the project (engine_version NULL) — shown
   *  with their per-column tag, counted here and nowhere as verified. */
  fallbackTotal: number;
  /** Analyses in a seeded example project — the bundled examples the project
   *  ships with. Counted in `total` (they are verified goldens) AND named
   *  here, so the header can label them separately instead of presenting
   *  them as the owner's own runs (audit finding 5, 2026-12-02). */
  seededTotal: number;
  /** True when the project itself is a seeded example. */
  projectSeeded: boolean;
  /** Groups holding at least one verified analysis (the "methods" count). */
  verifiedGroups: number;
  /** How many methods have ≥2 verified analyses (i.e. something to compare). */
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
    .select("id,name,slug,created_by")
    .eq("workspace_id", workspaceId)
    .eq("slug", projectSlug)
    .maybeSingle();
  if (pErr) throw new Error(`fetchProjectInsights.project(${projectSlug}): ${pErr.message}`);
  // Zero rows: 404 only under a valid session — see the guard
  // (lib/db/null-guard.ts).
  if (!project) await guardNullResult();
  if (!project) return null;

  const projectSeeded = isSeededProject(project);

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
      seeded: projectSeeded,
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

  // Comparable groups (≥2 verified) first so the interesting comparisons
  // surface at the top; then alphabetical by test type for a stable order.
  // Fallback-only groups never count as comparable — they are examples, not
  // runs to compare.
  groups.sort((a, b) => {
    const ca = a.analyses.filter((x) => !x.fallback).length >= 2 ? 1 : 0;
    const cb = b.analyses.filter((x) => !x.fallback).length >= 2 ? 1 : 0;
    if (ca !== cb) return cb - ca;
    return a.testType.localeCompare(b.testType);
  });

  return {
    projectName: project.name,
    projectSlug: project.slug ?? project.id,
    groups,
    all,
    // Verified-only counts: a bundled fallback (engine_version NULL) is a
    // legacy seeded example, not an engine run — it stays visible in the
    // groups with its per-column tag, but it is never counted as a verified
    // result, method, or comparison.
    total: all.filter((a) => !a.fallback).length,
    fallbackTotal: all.filter((a) => a.fallback).length,
    seededTotal: all.filter((a) => a.seeded).length,
    projectSeeded,
    verifiedGroups: groups.filter((g) => g.analyses.some((a) => !a.fallback)).length,
    comparableGroups: groups.filter((g) => g.analyses.filter((a) => !a.fallback).length >= 2).length,
  };
}
