import "server-only";
import { randomUUID } from "node:crypto";
import { getDbContext } from "@/lib/db/context";
import { getAdminClient } from "@/lib/supabase/admin";
import { relativeTime } from "@/lib/db/relative-time";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Json, TablesInsert } from "@/lib/db/database.types";
import type { WorkedExample } from "@/lib/compute/types";
import { MODULE_NAMES } from "@/lib/compute/result-meta";
import type { ReportStatus } from "@/lib/data/projects";
import type { ReportBranding, ReportTemplateKey } from "@/components/compute/report-doc";
import { normalizeTemplateKey } from "@/components/compute/report-doc";
import { fetchWorkspaceBranding, parseBranding } from "@/lib/db/branding";

/**
 * The Reports layer — compiling verified analyses into a reviewable, exportable
 * document. A report is a `reports` row scoped to a project; its body is an
 * ordered list of `report_sections`. The table has no `analysis_id` column, so
 * the link to the source analysis lives in each section's `content` jsonb
 * (shape below) with `kind = "analysis"`. Reads rehydrate each section straight
 * from the analysis's `result_payload` snapshot — the same render source the
 * detail page and exporter use — so a report never recomputes and never drifts
 * from the analysis it cites.
 *
 * All reads/writes are workspace-scoped through `getDbContext` and route by slug
 * (uuid fallback for legacy rows), exactly like the Projects/Analyses layers.
 */

type DbClient = SupabaseClient<Database>;

/** What we store in report_sections.content for an analysis-backed section. */
type SectionContent = {
  analysisId: string;
  analysisSlug: string | null;
  methodKey: string;
  label: string;
};

const REPORT_STATUS: Record<string, ReportStatus> = {
  approved: "Final",
  sealed: "Final",
  draft: "Draft",
  in_review: "Draft",
};

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** URL-safe slug from a title (same rules as the Projects layer). */
function slugify(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48)
    .replace(/-+$/g, "");
}

const testTypeOf = (methodKey: string): string => MODULE_NAMES[methodKey] ?? methodKey;

/** Compact one-liner from a snapshot's headline results, e.g.
 *  "φ′ = 24.32°, c′ = 25.82 kPa" — for the add-to-report picker. */
function summarizeExample(ex: WorkedExample): string {
  const s = ex.results
    .map((r) => {
      const u = r.unit ? (r.unit === "deg" ? "°" : r.unit) : "";
      const tail = u ? (u === "°" ? u : ` ${u}`) : "";
      return `${r.symbol} = ${r.value}${tail}`;
    })
    .join(", ");
  return s.length > 96 ? `${s.slice(0, 95)}…` : s;
}

async function resolveProject(
  db: DbClient,
  workspaceId: string,
  slug: string,
): Promise<{ id: string; name: string; standards: string[]; slug: string } | null> {
  const { data, error } = await db
    .from("projects")
    .select("id,name,standards,slug")
    .eq("workspace_id", workspaceId)
    .eq("slug", slug)
    .maybeSingle();
  if (error) throw new Error(`resolveProject(${slug}): ${error.message}`);
  if (!data) return null;
  return { id: data.id, name: data.name, standards: data.standards ?? [], slug: data.slug ?? data.id };
}

/** Resolve a report slug (uuid fallback) → its row, scoped to a project. */
async function resolveReport(
  db: DbClient,
  projectId: string,
  reportSlug: string,
): Promise<{ id: string; slug: string | null; title: string; status: string; created_at: string; template_key: string | null; share_token: string | null } | null> {
  const cols = "id,slug,title,status,created_at,template_key,share_token";
  const { data, error } = await db
    .from("reports")
    .select(cols)
    .eq("project_id", projectId)
    .eq("slug", reportSlug)
    .maybeSingle();
  if (error) throw new Error(`resolveReport(${reportSlug}): ${error.message}`);
  if (data) return data;
  if (UUID_RE.test(reportSlug)) {
    const byId = await db.from("reports").select(cols).eq("project_id", projectId).eq("id", reportSlug).maybeSingle();
    if (byId.error) throw new Error(`resolveReport.byId(${reportSlug}): ${byId.error.message}`);
    return byId.data;
  }
  return null;
}

/** Resolve an analysis slug (uuid fallback) → the fields a section needs. */
async function resolveAnalysis(
  db: DbClient,
  projectId: string,
  analysisSlug: string,
): Promise<{ id: string; slug: string | null; method_key: string } | null> {
  const cols = "id,slug,method_key";
  const { data, error } = await db
    .from("analyses")
    .select(cols)
    .eq("project_id", projectId)
    .eq("slug", analysisSlug)
    .maybeSingle();
  if (error) throw new Error(`resolveAnalysis(${analysisSlug}): ${error.message}`);
  if (data) return data;
  if (UUID_RE.test(analysisSlug)) {
    const byId = await db.from("analyses").select(cols).eq("project_id", projectId).eq("id", analysisSlug).maybeSingle();
    if (byId.error) throw new Error(`resolveAnalysis.byId(${analysisSlug}): ${byId.error.message}`);
    return byId.data;
  }
  return null;
}

const asContent = (c: Json): Partial<SectionContent> =>
  c && typeof c === "object" && !Array.isArray(c) ? (c as Record<string, unknown>) : {};

// ── Reads ───────────────────────────────────────────────────────────────────

export type ReportSectionResolved = {
  sectionId: string;
  order: number;
  label: string;
  analysisSlug: string | null;
  methodKey: string | null;
  testType: string;
  /** The render-ready snapshot; null if the source analysis was deleted. */
  example: WorkedExample | null;
};

export type ReportCandidate = {
  analysisSlug: string;
  label: string;
  methodKey: string;
  testType: string;
  result: string;
};

export type ReportDetail = {
  reportSlug: string;
  title: string;
  status: ReportStatus;
  projectName: string;
  projectSlug: string;
  standards: string[];
  updated: string;
  createdAtISO: string | null;
  testTypes: string[];
  sections: ReportSectionResolved[];
  /** Presentation template for cover/export (Standard / Formal / Compact). */
  templateKey: ReportTemplateKey;
  /** Workspace branding applied to the cover (name/tagline/accent/logo). */
  branding: ReportBranding;
  /** The live share token if this report is published to a read-only link, else null. */
  shareToken: string | null;
  /** Project analyses not yet in this report — the "add analysis" picker. */
  candidates: ReportCandidate[];
};

/** A project analysis carrying a render-ready snapshot. */
type AnalysisSnapshotRow = {
  id: string;
  slug: string | null;
  method_key: string;
  result_payload: Json | null;
};

/**
 * Rehydrate ordered report sections against the project's snapshot-bearing
 * analyses — indexed by id AND slug so a section resolves whether its content
 * stored the uuid or the slug. Shared by the workspace detail read and the
 * public share read so both render from the exact same source and never drift.
 * A section whose source analysis was deleted resolves to `example: null`.
 */
function buildResolvedSections(
  sectionRows: { id: string; order: number; content: Json }[],
  analysisRows: AnalysisSnapshotRow[] | null,
): { sections: ReportSectionResolved[]; testTypes: string[]; usedAnalysisIds: Set<string> } {
  const byId = new Map<string, AnalysisSnapshotRow>();
  const bySlug = new Map<string, AnalysisSnapshotRow>();
  for (const a of analysisRows ?? []) {
    byId.set(a.id, a);
    if (a.slug) bySlug.set(a.slug, a);
  }

  const usedAnalysisIds = new Set<string>();
  const sections: ReportSectionResolved[] = sectionRows.map((row) => {
    const c = asContent(row.content);
    const hit =
      (c.analysisId ? byId.get(c.analysisId) : undefined) ??
      (c.analysisSlug ? bySlug.get(c.analysisSlug) : undefined);
    if (hit) usedAnalysisIds.add(hit.id);
    const methodKey = hit?.method_key ?? c.methodKey ?? null;
    return {
      sectionId: row.id,
      order: row.order,
      label: c.label ?? (methodKey ? testTypeOf(methodKey) : "Section"),
      analysisSlug: hit?.slug ?? c.analysisSlug ?? null,
      methodKey,
      testType: methodKey ? testTypeOf(methodKey) : "—",
      example: (hit?.result_payload as unknown as WorkedExample) ?? null,
    };
  });

  const testTypes: string[] = [];
  const seen = new Set<string>();
  for (const s of sections) {
    if (s.example && !seen.has(s.testType)) {
      seen.add(s.testType);
      testTypes.push(s.testType);
    }
  }
  return { sections, testTypes, usedAnalysisIds };
}

/**
 * One report by slug, fully resolved for rendering + export: its metadata, its
 * ordered sections (each rehydrated to a `WorkedExample`), the de-duplicated set
 * of test types it covers, and the project analyses still addable to it.
 */
export async function fetchReportDetail(
  projectSlug: string,
  reportSlug: string,
): Promise<ReportDetail | null> {
  const { db, workspaceId } = await getDbContext();
  const project = await resolveProject(db, workspaceId, projectSlug);
  if (!project) return null;
  const report = await resolveReport(db, project.id, reportSlug);
  if (!report) return null;

  // Sections, the project's snapshot-bearing analyses, and workspace branding are
  // independent reads — run them together. Branding decorates the cover only.
  const [sectionRes, analysisRes, branding] = await Promise.all([
    db
      .from("report_sections")
      .select("id,order,kind,content")
      .eq("report_id", report.id)
      .order("order", { ascending: true }),
    db
      .from("analyses")
      .select("id,slug,method_key,result_payload")
      .eq("project_id", project.id)
      .not("result_payload", "is", null),
    fetchWorkspaceBranding(),
  ]);
  if (sectionRes.error) throw new Error(`fetchReportDetail.sections: ${sectionRes.error.message}`);
  if (analysisRes.error) throw new Error(`fetchReportDetail.analyses: ${analysisRes.error.message}`);
  const sectionRows = sectionRes.data ?? [];
  const analysisRows = analysisRes.data;

  const { sections: resolved, testTypes, usedAnalysisIds } = buildResolvedSections(
    sectionRows,
    analysisRows,
  );

  const candidates: ReportCandidate[] = (analysisRows ?? [])
    .filter((a) => !usedAnalysisIds.has(a.id) && a.result_payload)
    .map((a) => {
      const ex = a.result_payload as unknown as WorkedExample;
      return {
        analysisSlug: a.slug ?? a.id,
        label: testTypeOf(a.method_key),
        methodKey: a.method_key,
        testType: testTypeOf(a.method_key),
        result: summarizeExample(ex),
      };
    });

  return {
    reportSlug: report.slug ?? report.id,
    title: report.title,
    status: REPORT_STATUS[report.status] ?? "Draft",
    projectName: project.name,
    projectSlug: project.slug,
    standards: project.standards,
    updated: relativeTime(report.created_at),
    createdAtISO: report.created_at,
    testTypes,
    templateKey: normalizeTemplateKey(report.template_key),
    branding,
    shareToken: report.share_token,
    sections: resolved,
    candidates,
  };
}

/** Reports in a project (slug + title + section count) — the add-to-report
 *  picker's "add to existing" list. Newest first. */
export async function listProjectReports(
  projectSlug: string,
): Promise<{ slug: string; title: string; sections: number }[]> {
  const { db, workspaceId } = await getDbContext();
  const project = await resolveProject(db, workspaceId, projectSlug);
  if (!project) return [];
  const { data: rows, error } = await db
    .from("reports")
    .select("id,slug,title")
    .eq("project_id", project.id)
    .order("sort_order", { ascending: false });
  if (error) throw new Error(`listProjectReports(${projectSlug}): ${error.message}`);
  const reports = rows ?? [];
  if (reports.length === 0) return [];
  const { data: secs } = await db
    .from("report_sections")
    .select("report_id")
    .in("report_id", reports.map((r) => r.id));
  const countBy = new Map<string, number>();
  for (const s of secs ?? []) countBy.set(s.report_id, (countBy.get(s.report_id) ?? 0) + 1);
  return reports.map((r) => ({
    slug: r.slug ?? r.id,
    title: r.title,
    sections: countBy.get(r.id) ?? 0,
  }));
}

// ── Batch export ──────────────────────────────────────────────────────────

/** One report resolved to export-ready render data (meta + sections carrying
 *  their verified snapshots). `generatedISO`/`testTypes` are derived at export
 *  time by the client, exactly as the single-report exporter does. */
export type ReportExportBundle = {
  reportSlug: string;
  projectSlug: string;
  meta: { reportTitle: string; projectName: string; statusLabel: ReportStatus; standards: string[] };
  templateKey: ReportTemplateKey;
  sections: { label: string; example: WorkedExample }[];
};

/**
 * Every workspace report that has at least one renderable section, resolved to
 * export-ready data — reusing `buildResolvedSections` so a batch export renders
 * each report identically to its own detail page and never recomputes a value.
 * Batched into a fixed set of queries regardless of report count, with the one
 * workspace branding fetched once. A report whose sections are all orphaned (the
 * source analysis is gone) has nothing to export and is omitted, so the caller's
 * selection list only ever offers reports that will actually produce a document.
 */
export async function fetchWorkspaceReportsForExport(): Promise<{
  reports: ReportExportBundle[];
  branding: ReportBranding;
}> {
  const { db, workspaceId } = await getDbContext();

  const { data: projectRows, error: pErr } = await db
    .from("projects")
    .select("id,name,slug,standards")
    .eq("workspace_id", workspaceId);
  if (pErr) throw new Error(`fetchWorkspaceReportsForExport.projects: ${pErr.message}`);
  const projects = projectRows ?? [];
  const branding = await fetchWorkspaceBranding();
  if (projects.length === 0) return { reports: [], branding };

  const projectById = new Map(projects.map((p) => [p.id, p]));
  const projectIds = projects.map((p) => p.id);

  const [reportRes, analysisRes] = await Promise.all([
    db
      .from("reports")
      .select("id,slug,title,status,template_key,project_id")
      .in("project_id", projectIds)
      .order("sort_order", { ascending: false }),
    db
      .from("analyses")
      .select("id,slug,method_key,result_payload,project_id")
      .in("project_id", projectIds)
      .not("result_payload", "is", null),
  ]);
  if (reportRes.error) throw new Error(`fetchWorkspaceReportsForExport.reports: ${reportRes.error.message}`);
  if (analysisRes.error) throw new Error(`fetchWorkspaceReportsForExport.analyses: ${analysisRes.error.message}`);
  const reports = reportRes.data ?? [];
  if (reports.length === 0) return { reports: [], branding };

  const { data: sectionRows, error: sErr } = await db
    .from("report_sections")
    .select("id,order,content,report_id")
    .in("report_id", reports.map((r) => r.id))
    .order("order", { ascending: true });
  if (sErr) throw new Error(`fetchWorkspaceReportsForExport.sections: ${sErr.message}`);

  // Group the project analyses by project and the sections by report, so each
  // report resolves against exactly its own project's snapshots.
  const analysesByProject = new Map<string, AnalysisSnapshotRow[]>();
  for (const a of analysisRes.data ?? []) {
    const arr = analysesByProject.get(a.project_id);
    if (arr) arr.push(a);
    else analysesByProject.set(a.project_id, [a]);
  }
  const sectionsByReport = new Map<string, { id: string; order: number; content: Json }[]>();
  for (const s of sectionRows ?? []) {
    const arr = sectionsByReport.get(s.report_id);
    if (arr) arr.push(s);
    else sectionsByReport.set(s.report_id, [s]);
  }

  const bundles: ReportExportBundle[] = [];
  for (const r of reports) {
    const project = projectById.get(r.project_id);
    if (!project) continue;
    const { sections } = buildResolvedSections(
      sectionsByReport.get(r.id) ?? [],
      analysesByProject.get(r.project_id) ?? [],
    );
    const renderable = sections.filter((s) => s.example);
    if (renderable.length === 0) continue; // orphaned-only report → nothing to export
    bundles.push({
      reportSlug: r.slug ?? r.id,
      projectSlug: project.slug ?? project.id,
      meta: {
        reportTitle: r.title,
        projectName: project.name,
        statusLabel: REPORT_STATUS[r.status] ?? "Draft",
        standards: project.standards ?? [],
      },
      templateKey: normalizeTemplateKey(r.template_key),
      sections: renderable.map((s) => ({ label: s.label, example: s.example! })),
    });
  }
  return { reports: bundles, branding };
}

// ── Writes ───────────────────────────────────────────────────────────────────

export type ReportWriteResult =
  | { ok: true; reportSlug: string; projectSlug: string; reportId: string }
  | { ok: false; error: string };

export type SectionWriteResult = { ok: true; already?: boolean } | { ok: false; error: string };
export type SimpleWriteResult = { ok: true } | { ok: false; error: string };
/** Batch add: how many sections were actually inserted vs skipped (already in
 *  the report, or the slug didn't resolve) — so the UI can report honestly. */
export type BatchSectionWriteResult =
  | { ok: true; added: number; skipped: number }
  | { ok: false; error: string };

/** Create an empty report under a project. Unique slug within the project;
 *  sort_order = max+1 so it sorts newest-first like `fetchReports`. */
export async function createReport(input: {
  projectSlug: string;
  title: string;
}): Promise<ReportWriteResult> {
  const title = input.title?.trim();
  if (!title) return { ok: false, error: "Give the report a name." };

  const { db, workspaceId, userId } = await getDbContext();
  const project = await resolveProject(db, workspaceId, input.projectSlug);
  if (!project) return { ok: false, error: `Project "${input.projectSlug}" not found.` };

  const base = slugify(title) || "report";
  // Slug-uniqueness check + next sort order are independent (both need only
  // the project id) — run them together instead of one at a time.
  const [existingRes, maxRes] = await Promise.all([
    db.from("reports").select("slug").eq("project_id", project.id).like("slug", `${base}%`),
    db
      .from("reports")
      .select("sort_order")
      .eq("project_id", project.id)
      .order("sort_order", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);
  const { data: existing, error: exErr } = existingRes;
  if (exErr) return { ok: false, error: `Could not create report: ${exErr.message}` };
  const taken = new Set((existing ?? []).map((r) => r.slug));
  let slug = base;
  for (let n = 2; taken.has(slug); n++) slug = `${base}-${n}`;

  const sortOrder = (maxRes.data?.sort_order ?? 0) + 1;

  const row: TablesInsert<"reports"> = {
    project_id: project.id,
    created_by: userId,
    title,
    slug,
    status: "draft",
    sort_order: sortOrder,
  };
  // Return the new row's id so callers that need it (combined report) don't
  // have to re-fetch the report they just created.
  const { data: inserted, error } = await db.from("reports").insert(row).select("id").single();
  if (error) return { ok: false, error: `Could not create report: ${error.message}` };
  return { ok: true, reportSlug: slug, projectSlug: project.slug, reportId: inserted.id };
}

/**
 * Append an analysis to a report as a new section. Idempotent: if the analysis
 * is already in the report it's a no-op (returns `already: true`), so "Add to
 * report" is safe to click twice. The label defaults to the analysis's test type.
 */
export async function addAnalysisSection(input: {
  projectSlug: string;
  reportSlug: string;
  analysisSlug: string;
  label?: string;
}): Promise<SectionWriteResult> {
  const { db, workspaceId } = await getDbContext();
  const project = await resolveProject(db, workspaceId, input.projectSlug);
  if (!project) return { ok: false, error: "Project not found." };
  const report = await resolveReport(db, project.id, input.reportSlug);
  if (!report) return { ok: false, error: "Report not found." };
  const analysis = await resolveAnalysis(db, project.id, input.analysisSlug);
  if (!analysis) return { ok: false, error: "Analysis not found." };

  const { data: existing, error: exErr } = await db
    .from("report_sections")
    .select("id,order,content")
    .eq("report_id", report.id);
  if (exErr) return { ok: false, error: `Could not read report: ${exErr.message}` };
  for (const s of existing ?? []) {
    if (asContent(s.content).analysisId === analysis.id) return { ok: true, already: true };
  }
  const order = (existing ?? []).reduce((m, s) => Math.max(m, s.order), -1) + 1;

  const content: SectionContent = {
    analysisId: analysis.id,
    analysisSlug: analysis.slug,
    methodKey: analysis.method_key,
    label: input.label?.trim() || testTypeOf(analysis.method_key),
  };
  const row: TablesInsert<"report_sections"> = {
    report_id: report.id,
    order,
    kind: "analysis",
    content: content as unknown as Json,
  };
  const { error } = await db.from("report_sections").insert(row);
  if (error) return { ok: false, error: `Could not add section: ${error.message}` };
  return { ok: true };
}

/**
 * Batch-add several analyses to a report in one write — the "select all / add
 * selected" path. Resolves the report once and reads its existing sections
 * once (not per analysis), skips any slug that's already sectioned, unknown, or
 * repeated within the batch, and inserts the survivors in a single call with
 * contiguous order values. Returns added/skipped counts so the UI stays honest
 * ("Added 3, 1 already in the report") rather than claiming a blanket success.
 */
export async function addAnalysisSections(input: {
  projectSlug: string;
  reportSlug: string;
  analysisSlugs: string[];
}): Promise<BatchSectionWriteResult> {
  const { db, workspaceId } = await getDbContext();
  const project = await resolveProject(db, workspaceId, input.projectSlug);
  if (!project) return { ok: false, error: "Project not found." };
  const report = await resolveReport(db, project.id, input.reportSlug);
  if (!report) return { ok: false, error: "Report not found." };

  const slugs = [...new Set(input.analysisSlugs.filter(Boolean))];
  if (slugs.length === 0) return { ok: true, added: 0, skipped: 0 };

  const { data: existing, error: exErr } = await db
    .from("report_sections")
    .select("id,order,content")
    .eq("report_id", report.id);
  if (exErr) return { ok: false, error: `Could not read report: ${exErr.message}` };

  // Analysis ids already in the report — the dedupe guard (also updated as we
  // build the batch, so a slug can't be added twice in one call).
  const present = new Set<string>();
  for (const s of existing ?? []) {
    const id = asContent(s.content).analysisId;
    if (id) present.add(id);
  }
  let order = (existing ?? []).reduce((m, s) => Math.max(m, s.order), -1) + 1;

  const rows: TablesInsert<"report_sections">[] = [];
  let skipped = 0;
  for (const slug of slugs) {
    const analysis = await resolveAnalysis(db, project.id, slug);
    if (!analysis || present.has(analysis.id)) {
      skipped++;
      continue;
    }
    present.add(analysis.id);
    const content: SectionContent = {
      analysisId: analysis.id,
      analysisSlug: analysis.slug,
      methodKey: analysis.method_key,
      label: testTypeOf(analysis.method_key),
    };
    rows.push({
      report_id: report.id,
      order: order++,
      kind: "analysis",
      content: content as unknown as Json,
    });
  }

  if (rows.length === 0) return { ok: true, added: 0, skipped };
  const { error } = await db.from("report_sections").insert(rows);
  if (error) return { ok: false, error: `Could not add sections: ${error.message}` };
  return { ok: true, added: rows.length, skipped };
}

/** Create a report seeded with a single analysis (the "New report from this
 *  analysis" path). Title defaults to the test type + " report". */
export async function createReportFromAnalysis(input: {
  projectSlug: string;
  analysisSlug: string;
  title?: string;
}): Promise<ReportWriteResult> {
  const { db, workspaceId } = await getDbContext();
  const project = await resolveProject(db, workspaceId, input.projectSlug);
  if (!project) return { ok: false, error: `Project "${input.projectSlug}" not found.` };
  const analysis = await resolveAnalysis(db, project.id, input.analysisSlug);
  if (!analysis) return { ok: false, error: "Analysis not found." };

  const title = input.title?.trim() || `${testTypeOf(analysis.method_key)} — report`;
  const created = await createReport({ projectSlug: input.projectSlug, title });
  if (!created.ok) return created;

  const added = await addAnalysisSection({
    projectSlug: input.projectSlug,
    reportSlug: created.reportSlug,
    analysisSlug: input.analysisSlug,
  });
  if (!added.ok) return { ok: false, error: added.error };
  return created;
}

/**
 * Compile a combined report over EVERY analysis in the project that carries a
 * snapshot — the "one document for the whole project" path. Sections are ordered
 * oldest→newest (the order the work was done), which reads naturally in a report.
 */
export async function createCombinedReport(input: {
  projectSlug: string;
  title?: string;
}): Promise<ReportWriteResult> {
  const { db, workspaceId } = await getDbContext();
  const project = await resolveProject(db, workspaceId, input.projectSlug);
  if (!project) return { ok: false, error: `Project "${input.projectSlug}" not found.` };

  const title = input.title?.trim() || `${project.name} — combined report`;
  const created = await createReport({ projectSlug: input.projectSlug, title });
  if (!created.ok) return created;
  // createReport already returns the new row's id — no re-fetch of the report
  // we just created (that was a wasted round trip on every compile).
  const reportId = created.reportId;

  const { data: analyses, error: aErr } = await db
    .from("analyses")
    .select("id,slug,method_key")
    .eq("project_id", project.id)
    .not("result_payload", "is", null)
    .order("sort_order", { ascending: true });
  if (aErr) return { ok: false, error: `Could not list analyses: ${aErr.message}` };

  const rows: TablesInsert<"report_sections">[] = (analyses ?? []).map((a, i) => {
    const content: SectionContent = {
      analysisId: a.id,
      analysisSlug: a.slug,
      methodKey: a.method_key,
      label: testTypeOf(a.method_key),
    };
    return { report_id: reportId, order: i, kind: "analysis", content: content as unknown as Json };
  });
  if (rows.length > 0) {
    const { error } = await db.from("report_sections").insert(rows);
    if (error) return { ok: false, error: `Could not add sections: ${error.message}` };
  }
  return created;
}

/** Rename a report. Slug is kept stable so existing links keep working. */
export async function renameReport(input: {
  projectSlug: string;
  reportSlug: string;
  title: string;
}): Promise<SimpleWriteResult> {
  const title = input.title?.trim();
  if (!title) return { ok: false, error: "Give the report a name." };
  const { db, workspaceId } = await getDbContext();
  const project = await resolveProject(db, workspaceId, input.projectSlug);
  if (!project) return { ok: false, error: "Project not found." };
  const report = await resolveReport(db, project.id, input.reportSlug);
  if (!report) return { ok: false, error: "Report not found." };
  const { error } = await db.from("reports").update({ title }).eq("id", report.id);
  if (error) return { ok: false, error: `Could not rename: ${error.message}` };
  return { ok: true };
}

/**
 * Set a report's presentation template (Standard / Formal / Compact). This is
 * layout only — it never adds, removes or alters a section or a computed value,
 * so switching templates can never change what the report says.
 */
export async function setReportTemplate(input: {
  projectSlug: string;
  reportSlug: string;
  templateKey: ReportTemplateKey;
}): Promise<SimpleWriteResult> {
  const { db, workspaceId } = await getDbContext();
  const project = await resolveProject(db, workspaceId, input.projectSlug);
  if (!project) return { ok: false, error: "Project not found." };
  const report = await resolveReport(db, project.id, input.reportSlug);
  if (!report) return { ok: false, error: "Report not found." };
  const templateKey = normalizeTemplateKey(input.templateKey);
  const { error } = await db.from("reports").update({ template_key: templateKey }).eq("id", report.id);
  if (error) return { ok: false, error: `Could not update template: ${error.message}` };
  return { ok: true };
}

/**
 * Delete a whole report (and its sections). Scoped through resolveProject, so
 * only a report under a project this workspace owns can be removed. Sections are
 * deleted first so the write succeeds whether or not the FK cascades. The source
 * analyses are untouched — a report is only a curated view over them.
 */
export async function deleteReport(input: {
  projectSlug: string;
  reportSlug: string;
}): Promise<SimpleWriteResult> {
  const { db, workspaceId } = await getDbContext();
  const project = await resolveProject(db, workspaceId, input.projectSlug);
  if (!project) return { ok: false, error: "Project not found." };
  const report = await resolveReport(db, project.id, input.reportSlug);
  if (!report) return { ok: false, error: "Report not found." };

  const { error: secErr } = await db.from("report_sections").delete().eq("report_id", report.id);
  if (secErr) return { ok: false, error: `Could not delete report: ${secErr.message}` };
  const { error } = await db.from("reports").delete().eq("id", report.id);
  if (error) return { ok: false, error: `Could not delete report: ${error.message}` };
  return { ok: true };
}

/** Remove one section from a report (scoped through the report to its project). */
export async function removeReportSection(input: {
  projectSlug: string;
  reportSlug: string;
  sectionId: string;
}): Promise<SimpleWriteResult> {
  const { db, workspaceId } = await getDbContext();
  const project = await resolveProject(db, workspaceId, input.projectSlug);
  if (!project) return { ok: false, error: "Project not found." };
  const report = await resolveReport(db, project.id, input.reportSlug);
  if (!report) return { ok: false, error: "Report not found." };
  const { error } = await db
    .from("report_sections")
    .delete()
    .eq("id", input.sectionId)
    .eq("report_id", report.id);
  if (error) return { ok: false, error: `Could not remove section: ${error.message}` };
  return { ok: true };
}

// ── Shareable read-only links ────────────────────────────────────────────────

export type ShareLinkResult = { ok: true; token: string } | { ok: false; error: string };

/** Accept only what the column ever holds — a hex token. Guards the public route
 *  before it touches the DB, and keeps `fetchSharedReport` from running a query
 *  for an obviously malformed path. */
const SHARE_TOKEN_RE = /^[a-f0-9]{16,64}$/i;

/**
 * Publish a report to an unguessable read-only link, or return the existing one.
 * Idempotent: a report keeps a single stable token across clicks, so re-sharing an
 * already-shared report just hands back its live link (existing recipients keep
 * working). The token is 128 bits of random hex and IS the authorization for the
 * public `/r/<token>` route, which resolves the report with no workspace scoping
 * (see `fetchSharedReport`). Scoped through `getDbContext` like every other write.
 */
export async function createShareLink(input: {
  projectSlug: string;
  reportSlug: string;
}): Promise<ShareLinkResult> {
  const { db, workspaceId } = await getDbContext();
  const project = await resolveProject(db, workspaceId, input.projectSlug);
  if (!project) return { ok: false, error: "Project not found." };
  const report = await resolveReport(db, project.id, input.reportSlug);
  if (!report) return { ok: false, error: "Report not found." };
  if (report.share_token) return { ok: true, token: report.share_token };

  // 128 bits of random hex. A collision is astronomically unlikely; retry a few
  // times against the partial unique index just so a rare clash never surfaces.
  for (let attempt = 0; attempt < 4; attempt++) {
    const token = randomUUID().replace(/-/g, "");
    const { error } = await db.from("reports").update({ share_token: token }).eq("id", report.id);
    if (!error) return { ok: true, token };
    if (!/duplicate|unique/i.test(error.message)) {
      return { ok: false, error: `Could not create share link: ${error.message}` };
    }
  }
  return { ok: false, error: "Could not create a unique share link — please try again." };
}

/** Revoke a report's share link. The public `/r/<token>` URL 404s immediately
 *  after, since `fetchSharedReport` finds no row for the (now-null) token. */
export async function revokeShareLink(input: {
  projectSlug: string;
  reportSlug: string;
}): Promise<SimpleWriteResult> {
  const { db, workspaceId } = await getDbContext();
  const project = await resolveProject(db, workspaceId, input.projectSlug);
  if (!project) return { ok: false, error: "Project not found." };
  const report = await resolveReport(db, project.id, input.reportSlug);
  if (!report) return { ok: false, error: "Report not found." };
  const { error } = await db.from("reports").update({ share_token: null }).eq("id", report.id);
  if (error) return { ok: false, error: `Could not revoke share link: ${error.message}` };
  return { ok: true };
}

/**
 * Resolve a report from its public share token — the ONE read in this layer that
 * bypasses workspace scoping. The unguessable token is the authorization: we look
 * the report up by `share_token` through the service-role client (`getAdminClient`),
 * then load its project, sections, analyses and branding with no identity check.
 * Returns the exact `ReportDetail` shape the private detail page renders (so
 * `/r/<token>` is a faithful read-only snapshot), except `candidates` is always
 * empty — a public viewer never sees the "add analysis" picker.
 */
export async function fetchSharedReport(token: string): Promise<ReportDetail | null> {
  if (!SHARE_TOKEN_RE.test(token)) return null;
  const db = getAdminClient();

  const { data: report, error: rErr } = await db
    .from("reports")
    .select("id,slug,title,status,created_at,template_key,share_token,project_id")
    .eq("share_token", token)
    .maybeSingle();
  if (rErr) throw new Error(`fetchSharedReport: ${rErr.message}`);
  if (!report) return null;

  const { data: project, error: pErr } = await db
    .from("projects")
    .select("id,name,slug,standards,workspace_id")
    .eq("id", report.project_id)
    .maybeSingle();
  if (pErr) throw new Error(`fetchSharedReport.project: ${pErr.message}`);
  if (!project) return null;

  const [sectionRes, analysisRes, wsRes] = await Promise.all([
    db
      .from("report_sections")
      .select("id,order,kind,content")
      .eq("report_id", report.id)
      .order("order", { ascending: true }),
    db
      .from("analyses")
      .select("id,slug,method_key,result_payload")
      .eq("project_id", project.id)
      .not("result_payload", "is", null),
    db.from("workspaces").select("branding").eq("id", project.workspace_id).maybeSingle(),
  ]);
  if (sectionRes.error) throw new Error(`fetchSharedReport.sections: ${sectionRes.error.message}`);
  if (analysisRes.error) throw new Error(`fetchSharedReport.analyses: ${analysisRes.error.message}`);

  const { sections, testTypes } = buildResolvedSections(sectionRes.data ?? [], analysisRes.data);

  return {
    reportSlug: report.slug ?? report.id,
    title: report.title,
    status: REPORT_STATUS[report.status] ?? "Draft",
    projectName: project.name,
    projectSlug: project.slug ?? project.id,
    standards: project.standards ?? [],
    updated: relativeTime(report.created_at),
    createdAtISO: report.created_at,
    testTypes,
    templateKey: normalizeTemplateKey(report.template_key),
    branding: parseBranding(wsRes.data?.branding),
    shareToken: report.share_token,
    sections,
    candidates: [],
  };
}
