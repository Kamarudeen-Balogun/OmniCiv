import "server-only";
import { randomUUID } from "node:crypto";
import { getDbContext } from "@/lib/db/context";
import { getAdminClient } from "@/lib/supabase/admin";
import { emitWebhookEvent } from "@/lib/webhooks/deliver";
import { reportUrl } from "@/lib/webhooks/events";
import { recordAudit } from "@/lib/db/audit";
import { notifyMembers, fetchProjectMemberList } from "@/lib/db/notifications";
import { fetchDisplayName } from "@/lib/db/notifications";
import {
  resolveAccessibleProjectId,
  requireProjectEditor,
} from "@/lib/db/project-access";
import { relativeTime } from "@/lib/db/relative-time";
import { guardNullResult } from "@/lib/db/null-guard";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Json, TablesInsert } from "@/lib/db/database.types";
import type { WorkedExample } from "@/lib/compute/types";
import { MODULE_NAMES } from "@/lib/compute/result-meta";
import type { ReportStatus } from "@/lib/data/projects";
import type {
  ReportBranding,
  ReportTemplateKey,
  ReportSignOff,
  SignOffEntry,
} from "@/components/compute/report-doc";
import { normalizeTemplateKey } from "@/components/compute/report-doc";
import { fetchAccessibleProjectRows } from "@/lib/db/projects";
import { fetchWorkspaceBranding, parseBranding } from "@/lib/db/branding";
import { runComputeInputs } from "@/lib/compute/run";
import { summarizeInputs } from "@/lib/compute/what-if";
import { compareResultSets, type ResultCheck } from "@/lib/compute/verify";
import {
  asBoqContent,
  BOQ_TITLE,
  DEFAULT_BOQ_CURRENCY,
  isBoqCurrency,
  resolveBoq,
  validateBoqLineInput,
  type BoqCurrency,
  type BoqLineInput,
  type BoqLineStored,
  type BoqResolved,
  type BoqSectionContent,
  type BoqVariantSnapshot,
} from "@/lib/compute/boq";
import type { ReportExportSection } from "@/components/compute/report-doc";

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
 * A report can also carry one Bill of Quantities section (`kind = "boq"`):
 * lines priced from engine results of the project's saved analyses (see
 * lib/compute/boq.ts). A BOQ section resolves its quantities live against the
 * same snapshots, so a re-run moves the bill with it — and the move is shown.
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
  in_review: "In review",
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
): Promise<{ id: string; name: string; standards: string[]; slug: string; workspaceId: string } | null> {
  const projectId = await resolveAccessibleProjectId(db, workspaceId, slug);
  if (!projectId) return null;
  const { data, error } = await db
    .from("projects")
    .select("id,name,standards,slug,workspace_id")
    .eq("id", projectId)
    .maybeSingle();
  if (error) throw new Error(`resolveProject(${slug}): ${error.message}`);
  // The id just resolved via resolveAccessibleProjectId, so a clean
  // zero-row re-read is a load failure, not a missing project — the guard
  // throws (retryable) under a stale session and only then lets the page
  // 404 under a valid one.
  if (!data) await guardNullResult();
  if (!data) return null;
  return { id: data.id, name: data.name, standards: data.standards ?? [], slug: data.slug ?? data.id, workspaceId: data.workspace_id };
}

/** Resolve a report slug (uuid fallback) → its row, scoped to a project.
 *  `archived_at` is read best-effort: before migration
 *  20261202091500_reports_archived_at is applied the column does not exist,
 *  so a column-missing error retries without it (nothing can be archived
 *  yet, so archived_at reads as null) instead of failing the page. */
async function resolveReport(
  db: DbClient,
  projectId: string,
  reportSlug: string,
): Promise<{ id: string; slug: string | null; title: string; status: string; created_at: string; template_key: string | null; share_token: string | null; created_by: string | null; reviewed_by: string | null; approved_by: string | null; sealed_at: string | null; archived_at: string | null; reviewers: string[] } | null> {
  const cols = "id,slug,title,status,created_at,template_key,share_token,created_by,reviewed_by,approved_by,sealed_at,archived_at";
  const colsKnown = cols.replace(",archived_at", "");
  async function selectOne(by: "slug" | "id") {
    const { data, error } = await db
      .from("reports")
      .select(cols)
      .eq("project_id", projectId)
      .eq(by, reportSlug)
      .maybeSingle();
    if (!error) return data;
    if (!/archived_at/i.test(error.message)) throw new Error(`resolveReport(${reportSlug}): ${error.message}`);
    const retry = await db
      .from("reports")
      .select(colsKnown)
      .eq("project_id", projectId)
      .eq(by, reportSlug)
      .maybeSingle();
    if (retry.error) throw new Error(`resolveReport(${reportSlug}): ${retry.error.message}`);
    if (!retry.data) return null;
    // colsKnown is a computed string, so the typed client cannot infer the
    // row shape — spell the known columns out rather than spreading blind.
    const d = retry.data as unknown as {
      id: string;
      slug: string | null;
      title: string;
      status: string;
      created_at: string;
      template_key: string | null;
      share_token: string | null;
      created_by: string | null;
      reviewed_by: string | null;
      approved_by: string | null;
      sealed_at: string | null;
    };
    return { ...d, archived_at: null };
  }
  const data = await selectOne("slug");
  let row = data;
  if (!row && UUID_RE.test(reportSlug)) {
    row = await selectOne("id");
  }
  if (!row) {
    // Zero rows after both lookups: 404 only under a valid session — see
    // the guard (lib/db/null-guard.ts).
    await guardNullResult();
    return null;
  }
  // The reviewer list rides with the row so every gate sees ALL reviewers,
  // not just the legacy single slot (R1).
  return { ...row, reviewers: await fetchReviewerIds(db, row.id, row.reviewed_by) };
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
    if (byId.data) return byId.data;
  }
  // Zero rows after both lookups: 404 only under a valid session — see
  // the guard (lib/db/null-guard.ts).
  await guardNullResult();
  return null;
}

const asContent = (c: Json): Partial<SectionContent> =>
  c && typeof c === "object" && !Array.isArray(c) ? (c as Record<string, unknown>) : {};

// ── Reads ───────────────────────────────────────────────────────────────────

export type ReportSectionResolved = {
  sectionId: string;
  order: number;
  /** "analysis" — a section backed by one saved analysis; "boq" — the report's
   *  bill of quantities (one per report, resolved live from engine results). */
  kind: "analysis" | "boq";
  label: string;
  analysisSlug: string | null;
  methodKey: string | null;
  testType: string;
  /** The render-ready snapshot; null if the source analysis was deleted
   *  (analysis sections) or for BOQ sections, which carry `boq` instead. */
  example: WorkedExample | null;
  /** Resolved bill — quantities re-derived from the live engine values,
   *  amounts re-multiplied, total re-summed. Only on kind "boq". */
  boq?: BoqResolved | null;
};

export type ReportCandidate = {
  analysisSlug: string;
  label: string;
  methodKey: string;
  testType: string;
  result: string;
};

export type ReportDetail = {
  /** Database id — the comments target (never shown in the UI). */
  id: string;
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
  /** Raw DB status — the sign-off card needs in_review distinct from draft. */
  dbStatus: "draft" | "in_review" | "approved" | "sealed";
  /** Archived (hidden from the reports lists) — orthogonal to status: a
   *  sealed report can be archived and stays sealed. Null when active. */
  archived: boolean;
  archivedAtISO: string | null;
  /** The recorded sign-off (who did each step, and when) for the formal export. */
  signOff: ReportSignOff;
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
 *
 * A BOQ section (`kind = "boq"`) resolves differently: its lines are priced
 * from the same snapshots (quantities re-read live, amounts re-multiplied —
 * see lib/compute/boq.ts), and its cheaper options from the variant rows
 * passed in (what-if re-runs of the line's source analysis). A BOQ line never
 * marks its source analysis as "used" — the analysis can still be added as
 * its own section — and a BOQ never contributes a test type.
 */
function buildResolvedSections(
  sectionRows: { id: string; order: number; kind: string | null; content: Json }[],
  analysisRows: AnalysisSnapshotRow[] | null,
  variantRows?: VariantRow[] | null,
): { sections: ReportSectionResolved[]; testTypes: string[]; usedAnalysisIds: Set<string> } {
  const byId = new Map<string, AnalysisSnapshotRow>();
  const bySlug = new Map<string, AnalysisSnapshotRow>();
  for (const a of analysisRows ?? []) {
    byId.set(a.id, a);
    if (a.slug) bySlug.set(a.slug, a);
  }
  // Live snapshots by analysis id (for BOQ quantities) and what-if variants
  // grouped by their baseline id (for BOQ cheaper options).
  const liveById = new Map<string, WorkedExample | null>();
  for (const a of analysisRows ?? []) {
    liveById.set(a.id, (a.result_payload as unknown as WorkedExample) ?? null);
  }
  const variantsById = new Map<string, BoqVariantSnapshot[]>();
  for (const v of variantRows ?? []) {
    const ex = v.result_payload as unknown as WorkedExample | null;
    if (!ex || !v.baseline_analysis_id) continue;
    const snap: BoqVariantSnapshot = {
      slug: v.slug ?? v.id,
      label: `${testTypeOf(v.method_key)} variant · ${relativeTime(v.created_at)}`,
      results: ex.results ?? [],
      checks: ex.checks ?? [],
    };
    const arr = variantsById.get(v.baseline_analysis_id);
    if (arr) arr.push(snap);
    else variantsById.set(v.baseline_analysis_id, [snap]);
  }

  const usedAnalysisIds = new Set<string>();
  const sections: ReportSectionResolved[] = sectionRows.map((row) => {
    if (row.kind === "boq") {
      const content = asBoqContent(row.content);
      const boq: BoqResolved | null = content
        ? resolveBoq(content, liveById, variantsById)
        : null;
      return {
        sectionId: row.id,
        order: row.order,
        kind: "boq" as const,
        label: content?.title ?? BOQ_TITLE,
        analysisSlug: null,
        methodKey: null,
        testType: BOQ_TITLE,
        example: null,
        boq,
      };
    }
    const c = asContent(row.content);
    const hit =
      (c.analysisId ? byId.get(c.analysisId) : undefined) ??
      (c.analysisSlug ? bySlug.get(c.analysisSlug) : undefined);
    if (hit) usedAnalysisIds.add(hit.id);
    const methodKey = hit?.method_key ?? c.methodKey ?? null;
    return {
      sectionId: row.id,
      order: row.order,
      kind: "analysis" as const,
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
    if (s.kind === "analysis" && s.example && !seen.has(s.testType)) {
      seen.add(s.testType);
      testTypes.push(s.testType);
    }
  }
  return { sections, testTypes, usedAnalysisIds };
}

/** A what-if variant row, as the BOQ resolver needs it: the baseline it
 *  varies, its snapshot, and enough to label it. */
type VariantRow = {
  id: string;
  slug: string | null;
  method_key: string;
  created_at: string;
  baseline_analysis_id: string | null;
  result_payload: Json | null;
};

/**
 * What-if variants for a set of source analyses, for BOQ cheaper options —
 * one query, only run when the report actually has a BOQ section. A variant
 * is a re-run of the same module through the engine, so its results and
 * engine self-checks are the verification the cheaper-option rule needs.
 * Returns [] (never throws) when there is nothing to look up.
 */
async function fetchBoqVariantRows(
  db: DbClient,
  sourceIds: string[],
): Promise<VariantRow[]> {
  if (sourceIds.length === 0) return [];
  try {
    const { data, error } = await db
      .from("analyses")
      .select("id,slug,method_key,created_at,baseline_analysis_id,result_payload")
      .in("baseline_analysis_id", sourceIds)
      .not("result_payload", "is", null);
    if (error || !data) return [];
    return data as VariantRow[];
  } catch {
    return [];
  }
}

/** The source-analysis ids a report's BOQ sections price from. */
function boqSourceIds(sectionRows: { kind: string | null; content: Json }[]): string[] {
  const ids = new Set<string>();
  for (const row of sectionRows) {
    if (row.kind !== "boq") continue;
    const content = asBoqContent(row.content);
    for (const line of content?.lines ?? []) ids.add(line.analysisId);
  }
  return [...ids];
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

  // What-if variants for any BOQ lines, so cheaper options are resolved
  // from engine re-runs (one extra query, only when a BOQ exists).
  const variantRows = await fetchBoqVariantRows(db, boqSourceIds(sectionRows));
  const { sections: resolved, testTypes, usedAnalysisIds } = buildResolvedSections(
    sectionRows,
    analysisRows,
    variantRows,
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
    id: report.id,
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
    dbStatus: toDbStatus(report.status),
    archived: report.archived_at != null,
    archivedAtISO: report.archived_at ?? null,
    signOff: await resolveSignOff(db, report),
    sections: resolved,
    candidates,
  };
}

/** Reports in a project (slug + title + section count) — the add-to-report
 *  picker's "add to existing" list. Newest first. Archived reports are
 *  excluded: a report put away is not a live target for new sections.
 *  archived_at is read best-effort (pre-migration retry, as in
 *  resolveReport) so the picker keeps working before the migration lands. */
export async function listProjectReports(
  projectSlug: string,
): Promise<{ slug: string; title: string; sections: number }[]> {
  const { db, workspaceId } = await getDbContext();
  const project = await resolveProject(db, workspaceId, projectSlug);
  if (!project) return [];
  const { data, error } = await db
    .from("reports")
    .select("id,slug,title,archived_at")
    .eq("project_id", project.id)
    .order("sort_order", { ascending: false });
  let rows: { id: string; slug: string | null; title: string; archived_at: string | null }[] | null = data as typeof data;
  if (error) {
    if (!/archived_at/i.test(error.message)) throw new Error(`listProjectReports(${projectSlug}): ${error.message}`);
    const retry = await db
      .from("reports")
      .select("id,slug,title")
      .eq("project_id", project.id)
      .order("sort_order", { ascending: false });
    if (retry.error) throw new Error(`listProjectReports(${projectSlug}): ${retry.error.message}`);
    rows = (retry.data ?? []).map((r) => ({ ...r, archived_at: null }));
  }
  const reports = (rows ?? []).filter((r) => r.archived_at == null);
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
  sections: ReportExportSection[];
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

  // Every project the caller can see (own workspace PLUS shared) — the
  // export must cover the same reports /reports lists (fix 7, 2026-12-02).
  const projects = await fetchAccessibleProjectRows(db, workspaceId);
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
    .select("id,order,kind,content,report_id")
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
  const sectionsByReport = new Map<
    string,
    { id: string; order: number; kind: string | null; content: Json }[]
  >();
  for (const s of sectionRows ?? []) {
    const arr = sectionsByReport.get(s.report_id);
    if (arr) arr.push(s);
    else sectionsByReport.set(s.report_id, [s]);
  }

  const bundles: ReportExportBundle[] = [];
  for (const r of reports) {
    const project = projectById.get(r.project_id);
    if (!project) continue;
    // Batch exports resolve without variant rows — a BOQ in a batch still
    // renders (quantities live, totals re-summed); its cheaper options are
    // simply absent until the report's own page resolves them.
    const { sections } = buildResolvedSections(
      sectionsByReport.get(r.id) ?? [],
      analysesByProject.get(r.project_id) ?? [],
    );
    const renderable = sections.filter((s) => s.example || s.boq);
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
      sections: renderable.map((s): ReportExportSection =>
        s.kind === "boq"
          ? { label: s.label, boq: s.boq! }
          : { label: s.label, example: s.example! },
      ),
    });
  }
  return { reports: bundles, branding };
}

// ── Writes ───────────────────────────────────────────────────────────────────

export type ReportWriteResult =
  | { ok: true; reportSlug: string; projectSlug: string; reportId: string; sections?: number }
  | { ok: false; error: string };

export type SectionWriteResult = { ok: true; already?: boolean } | { ok: false; error: string };
export type SimpleWriteResult = { ok: true } | { ok: false; error: string };
/** Batch add: how many sections were actually inserted vs skipped (already in
 *  the report, or the slug didn't resolve) — so the UI can report honestly. */
export type BatchSectionWriteResult =
  | { ok: true; added: number; skipped: number }
  | { ok: false; error: string };

/** A sealed report is the source of truth for its title: creating another
 *  report with the same name (trimmed, case-insensitive) would leave two
 *  documents with one name and no way to tell which one is the truth.
 *  Returns the sealed title that clashes, or null. Pure, so the smoke can
 *  check it without a database. */
export function sealedTitleClash(
  existing: { title: string | null; status: string | null }[],
  title: string,
): string | null {
  const wanted = title.trim().toLowerCase();
  const hit = existing.find(
    (r) => r.status === "sealed" && (r.title ?? "").trim().toLowerCase() === wanted,
  );
  return hit ? (hit.title ?? title) : null;
}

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
  const editError = await requireProjectEditor(db, userId, project.id);
  if (editError) return { ok: false, error: editError };

  const base = slugify(title) || "report";
  // Slug-uniqueness check + next sort order are independent (both need only
  // the project id) — run them together instead of one at a time.
  const [existingRes, maxRes] = await Promise.all([
    db.from("reports").select("slug,title,status").eq("project_id", project.id).like("slug", `${base}%`),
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
  // A sealed report cannot be duplicated under the same title — it is the
  // source of truth for that name. (The 2026-12-02 sealed check: compiling
  // "Beam Design Summary — Riverside" a second time silently made a
  // duplicate Draft instead of refusing.)
  const clash = sealedTitleClash(existing ?? [], title);
  if (clash)
    return {
      ok: false,
      error: `A sealed report named "${clash}" already exists in this project — it is the source of truth and cannot be duplicated. Choose a different title.`,
    };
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
  const { db, userId, workspaceId } = await getDbContext();
  const project = await resolveProject(db, workspaceId, input.projectSlug);
  if (!project) return { ok: false, error: "Project not found." };
  const report = await resolveReport(db, project.id, input.reportSlug);
  if (!report) return { ok: false, error: "Report not found." };
  const editError = await requireProjectEditor(db, userId, project.id);
  if (editError) return { ok: false, error: editError };
  const sealed = sealedError(report);
  if (sealed) return { ok: false, error: sealed };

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
  const { db, userId, workspaceId } = await getDbContext();
  const project = await resolveProject(db, workspaceId, input.projectSlug);
  if (!project) return { ok: false, error: "Project not found." };
  const report = await resolveReport(db, project.id, input.reportSlug);
  if (!report) return { ok: false, error: "Report not found." };
  const editError = await requireProjectEditor(db, userId, project.id);
  if (editError) return { ok: false, error: editError };
  const sealed = sealedError(report);
  if (sealed) return { ok: false, error: sealed };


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

/**
 * Add the report's Bill of Quantities section — one per report. The section
 * starts empty (no lines, NGN); lines are added by `updateBoqSection`. If a
 * BOQ already exists the call succeeds with `already: true` — the bill is
 * edited in place, never duplicated.
 */
export async function addBoqSection(input: {
  projectSlug: string;
  reportSlug: string;
}): Promise<SectionWriteResult> {
  const { db, userId, workspaceId } = await getDbContext();
  const project = await resolveProject(db, workspaceId, input.projectSlug);
  if (!project) return { ok: false, error: "Project not found." };
  const report = await resolveReport(db, project.id, input.reportSlug);
  if (!report) return { ok: false, error: "Report not found." };
  const editError = await requireProjectEditor(db, userId, project.id);
  if (editError) return { ok: false, error: editError };
  const sealed = sealedError(report);
  if (sealed) return { ok: false, error: sealed };

  const { data: existing, error: exErr } = await db
    .from("report_sections")
    .select("id,order,kind")
    .eq("report_id", report.id);
  if (exErr) return { ok: false, error: `Could not read report: ${exErr.message}` };
  if ((existing ?? []).some((s) => s.kind === "boq")) return { ok: true, already: true };
  const order = (existing ?? []).reduce((m, s) => Math.max(m, s.order), -1) + 1;

  const content: BoqSectionContent = {
    kind: "boq",
    title: BOQ_TITLE,
    currency: DEFAULT_BOQ_CURRENCY,
    lines: [],
  };
  const { error } = await db.from("report_sections").insert({
    report_id: report.id,
    order,
    kind: "boq",
    content: content as unknown as Json,
  });
  if (error) return { ok: false, error: `Could not add bill: ${error.message}` };
  return { ok: true };
}

/**
 * Rewrite a BOQ section's currency and lines wholesale — the editor sends the
 * whole bill on every save, and the server re-validates every line. The
 * quantity is NEVER taken from the browser: for each line the server reads
 * the source analysis's stored snapshot and snapshots the engine result
 * (value + unit + label + symbol) itself. A line whose analysis is gone, or
 * whose result key is not in the snapshot, is rejected with the line's
 * description named — the whole save fails rather than writing a bill with
 * a quantity nobody can trace. Line ids the client already knows are kept,
 * so an edit never renumbers the bill; new lines get fresh ids.
 */
export async function updateBoqSection(input: {
  projectSlug: string;
  reportSlug: string;
  sectionId: string;
  currency?: string;
  lines: BoqLineInput[];
}): Promise<{ ok: true; bill: BoqResolved } | { ok: false; error: string }> {
  const { db, userId, workspaceId } = await getDbContext();
  const project = await resolveProject(db, workspaceId, input.projectSlug);
  if (!project) return { ok: false, error: "Project not found." };
  const report = await resolveReport(db, project.id, input.reportSlug);
  if (!report) return { ok: false, error: "Report not found." };
  const editError = await requireProjectEditor(db, userId, project.id);
  if (editError) return { ok: false, error: editError };
  const sealed = sealedError(report);
  if (sealed) return { ok: false, error: sealed };

  const { data: row, error: rowErr } = await db
    .from("report_sections")
    .select("id,kind,content")
    .eq("report_id", report.id)
    .eq("id", input.sectionId)
    .maybeSingle();
  if (rowErr) return { ok: false, error: `Could not read bill: ${rowErr.message}` };
  if (!row || row.kind !== "boq") return { ok: false, error: "Bill of quantities not found." };
  const prev = asBoqContent(row.content);
  const prevById = new Map((prev?.lines ?? []).map((l) => [l.id, l]));

  const currency: BoqCurrency = isBoqCurrency(input.currency)
    ? input.currency
    : (prev?.currency ?? DEFAULT_BOQ_CURRENCY);

  // Resolve every line's quantity from the engine snapshot before writing
  // anything — one read of the project's snapshots, then pure mapping.
  const analysisIds = [...new Set(input.lines.map((l) => l.analysisId))];
  const { data: analyses, error: aErr } = await db
    .from("analyses")
    .select("id,result_payload")
    .eq("project_id", project.id)
    .in("id", analysisIds)
    .not("result_payload", "is", null);
  if (aErr) return { ok: false, error: `Could not read analyses: ${aErr.message}` };
  const snapshotById = new Map<string, WorkedExample>();
  for (const a of analyses ?? []) {
    snapshotById.set(a.id, a.result_payload as unknown as WorkedExample);
  }

  const stored: BoqLineStored[] = [];
  for (const line of input.lines) {
    const problem = validateBoqLineInput(line);
    if (problem) return { ok: false, error: problem };
    const ex = snapshotById.get(line.analysisId);
    if (!ex) {
      return { ok: false, error: `“${line.description.trim()}” — its source analysis is no longer in this project.` };
    }
    const result = ex.results.find((r) => r.key === line.resultKey);
    if (!result || typeof result.value !== "number" || !Number.isFinite(result.value)) {
      return { ok: false, error: `“${line.description.trim()}” — that engine result is not in the analysis any more.` };
    }
    const prevLine = line.id ? prevById.get(line.id) : undefined;
    stored.push({
      id: prevLine?.id ?? randomUUID(),
      analysisId: line.analysisId,
      analysisSlug: line.analysisSlug,
      resultKey: line.resultKey,
      description: line.description.trim(),
      rate: line.rate,
      // Snapshot the engine value now; the render re-reads the live value
      // and shows "was" when it moves, so the snapshot is the audit trail.
      quantityValue: result.value,
      quantityUnit: result.unit,
      quantityLabel: result.label,
      quantitySymbol: result.symbol,
    });
  }

  const content: BoqSectionContent = {
    kind: "boq",
    title: BOQ_TITLE,
    currency,
    lines: stored,
  };
  const { error } = await db
    .from("report_sections")
    .update({ content: content as unknown as Json })
    .eq("id", input.sectionId);
  if (error) return { ok: false, error: `Could not save bill: ${error.message}` };
  // Hand the saved bill back so the editor can paint it at once instead of
  // waiting on the revalidated server render. Variants resolve with an
  // empty map here — the refresh that follows fills in any "was" notes;
  // the lines, quantities, amounts and total are exact either way.
  return { ok: true, bill: resolveBoq(content, snapshotById, new Map()) };
}

/** Every saved analysis in the project that can price a BOQ line, with the
 *  numeric engine results each offers as quantities. The picker shows the
 *  test type + a one-line result summary per analysis; the quantity list is
 *  the result's own key/symbol/label/value/unit — nothing the browser could
 *  have invented. */
export type BoqSource = {
  analysisId: string;
  analysisSlug: string;
  label: string;
  testType: string;
  result: string;
  results: { key: string; symbol: string; label: string; value: number; unit: string }[];
};

export async function listBoqSources(input: {
  projectSlug: string;
}): Promise<BoqSource[]> {
  const { db, workspaceId } = await getDbContext();
  const project = await resolveProject(db, workspaceId, input.projectSlug);
  if (!project) return [];
  const { data, error } = await db
    .from("analyses")
    .select("id,slug,method_key,result_payload")
    .eq("project_id", project.id)
    .not("result_payload", "is", null)
    .order("sort_order", { ascending: true });
  if (error || !data) return [];
  const out: BoqSource[] = [];
  for (const a of data) {
    const ex = a.result_payload as unknown as WorkedExample | null;
    if (!ex || !a.slug) continue;
    const results = (ex.results ?? [])
      .filter((r) => typeof r.value === "number" && Number.isFinite(r.value))
      .map((r) => ({ key: r.key, symbol: r.symbol, label: r.label, value: r.value, unit: r.unit }));
    if (results.length === 0) continue;
    out.push({
      analysisId: a.id,
      analysisSlug: a.slug,
      label: testTypeOf(a.method_key),
      testType: testTypeOf(a.method_key),
      result: summarizeExample(ex),
      results,
    });
  }
  return out;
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
 *
 * Polish P5 (2026-12-06): `analysisSlugs` restricts the compile to a chosen
 * subset — a QS compiling a report for one analysis no longer has to take
 * all of them or build it up by hand. When it is a non-empty list, only
 * those analyses (that still carry a snapshot) become sections; when it is
 * absent the compile covers every snapshotted analysis, as before. The
 * result carries the sections actually added, so the UI reports honestly.
 */
export async function createCombinedReport(input: {
  projectSlug: string;
  title?: string;
  analysisSlugs?: string[];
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

  const query = db
    .from("analyses")
    .select("id,slug,method_key")
    .eq("project_id", project.id)
    .not("result_payload", "is", null)
    .order("sort_order", { ascending: true });
  const { data: analyses, error: aErr } =
    input.analysisSlugs && input.analysisSlugs.length > 0
      ? await query.in("slug", input.analysisSlugs)
      : await query;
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
  return { ...created, sections: rows.length };
}

/**
 * The analyses a compile can include for one project — the same set
 * `createCombinedReport` seeds from (a snapshot carried, oldest first),
 * with the label the section will wear. The compile picker lists exactly
 * this set, so the picker can never promise an analysis the compile
 * would skip.
 */
export async function fetchCompilableAnalyses(
  projectSlug: string,
): Promise<{ slug: string; label: string }[]> {
  const { db, workspaceId } = await getDbContext();
  const project = await resolveProject(db, workspaceId, projectSlug);
  if (!project) return [];
  const { data, error } = await db
    .from("analyses")
    .select("slug,method_key")
    .eq("project_id", project.id)
    .not("result_payload", "is", null)
    .order("sort_order", { ascending: true });
  if (error) return [];
  // A row without a slug can't be picked or compiled — the compile keys
  // sections by slug — so it stays out of the list instead of reaching
  // the picker as a null.
  return (data ?? []).flatMap((a) =>
    a.slug === null ? [] : [{ slug: a.slug, label: testTypeOf(a.method_key) }],
  );
}

/** Rename a report. Slug is kept stable so existing links keep working. */
export async function renameReport(input: {
  projectSlug: string;
  reportSlug: string;
  title: string;
}): Promise<SimpleWriteResult> {
  const title = input.title?.trim();
  if (!title) return { ok: false, error: "Give the report a name." };
  const { db, userId, workspaceId } = await getDbContext();
  const project = await resolveProject(db, workspaceId, input.projectSlug);
  if (!project) return { ok: false, error: "Project not found." };
  const report = await resolveReport(db, project.id, input.reportSlug);
  if (!report) return { ok: false, error: "Report not found." };
  const editError = await requireProjectEditor(db, userId, project.id);
  if (editError) return { ok: false, error: editError };
  const sealed = sealedError(report);
  if (sealed) return { ok: false, error: sealed };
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
  const { db, userId, workspaceId } = await getDbContext();
  const project = await resolveProject(db, workspaceId, input.projectSlug);
  if (!project) return { ok: false, error: "Project not found." };
  const report = await resolveReport(db, project.id, input.reportSlug);
  if (!report) return { ok: false, error: "Report not found." };
  const editError = await requireProjectEditor(db, userId, project.id);
  if (editError) return { ok: false, error: editError };
  const sealed = sealedError(report);
  if (sealed) return { ok: false, error: sealed };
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
 *
 * A sealed report is never deleted: it is the source of truth, so the only way
 * to put one away is to archive it (`archiveReport`).
 */
export async function deleteReport(input: {
  projectSlug: string;
  reportSlug: string;
}): Promise<SimpleWriteResult> {
  const { db, userId, workspaceId } = await getDbContext();
  const project = await resolveProject(db, workspaceId, input.projectSlug);
  if (!project) return { ok: false, error: "Project not found." };
  const report = await resolveReport(db, project.id, input.reportSlug);
  if (!report) return { ok: false, error: "Report not found." };
  const editError = await requireProjectEditor(db, userId, project.id);
  if (editError) return { ok: false, error: editError };
  if (report.status === "sealed")
    return {
      ok: false,
      error: "Sealed reports are the source of truth and cannot be deleted — archive it instead.",
    };

  const { error: secErr } = await db.from("report_sections").delete().eq("report_id", report.id);
  if (secErr) return { ok: false, error: `Could not delete report: ${secErr.message}` };
  const { error } = await db.from("reports").delete().eq("id", report.id);
  if (error) return { ok: false, error: `Could not delete report: ${error.message}` };
  return { ok: true };
}

/** Write archived_at (or clear it). Before migration
 *  20261202091500_reports_archived_at is applied the column does not exist,
 *  so the write fails honestly naming the migration instead of pretending
 *  the report was archived. */
async function updateReportArchived(
  db: DbClient,
  reportId: string,
  projectId: string,
  archivedAt: string | null,
): Promise<SimpleWriteResult> {
  const { error } = await db
    .from("reports")
    .update({ archived_at: archivedAt })
    .eq("id", reportId)
    .eq("project_id", projectId);
  if (error) {
    if (/archived_at/i.test(error.message))
      return {
        ok: false,
        error:
          "Archiving needs the database update applied — run migration 20261202091500_reports_archived_at.sql in the Supabase dashboard, then try again.",
      };
    return { ok: false, error: error.message };
  }
  return { ok: true };
}

/** Archive a report: hide it from the reports lists without touching its
 *  status — a sealed report stays sealed, a draft stays a draft, and the
 *  share link keeps working (archiving is tidiness, not revocation).
 *  Archiving is reversible housekeeping (the replacement for deleting a
 *  sealed report), so the gate is the editor role (owner/editor), the same
 *  roles that may seal — without the sign-off separation-of-duties rules,
 *  which exist to keep sign-off independent, not to gate tidiness.
 *  Idempotent: archiving an already-archived report keeps its original
 *  archived_at. */
export async function archiveReport(input: {
  projectSlug: string;
  reportSlug: string;
}): Promise<SimpleWriteResult> {
  const { db, userId, workspaceId } = await getDbContext();
  const project = await resolveProject(db, workspaceId, input.projectSlug);
  if (!project) return { ok: false, error: "Project not found." };
  const report = await resolveReport(db, project.id, input.reportSlug);
  if (!report) return { ok: false, error: "Report not found." };
  const editError = await requireProjectEditor(db, userId, project.id);
  if (editError) return { ok: false, error: editError };
  if (report.archived_at) return { ok: true };
  const now = new Date().toISOString();
  const res = await updateReportArchived(db, report.id, project.id, now);
  if (!res.ok) return res;
  await recordAudit({
    action: "report_archived",
    targetType: "report",
    targetId: report.id,
    workspaceId: project.workspaceId,
    actorId: userId,
    before: { status: report.status },
    after: { status: report.status, archived_at: now },
  });
  return { ok: true };
}

/** Bring an archived report back: clears archived_at and nothing else, so
 *  the report returns to its exact prior state (status, seal and share link
 *  untouched). Same editor gate as archiving. Idempotent: unarchiving a
 *  report that isn't archived is a no-op success. */
export async function unarchiveReport(input: {
  projectSlug: string;
  reportSlug: string;
}): Promise<SimpleWriteResult> {
  const { db, userId, workspaceId } = await getDbContext();
  const project = await resolveProject(db, workspaceId, input.projectSlug);
  if (!project) return { ok: false, error: "Project not found." };
  const report = await resolveReport(db, project.id, input.reportSlug);
  if (!report) return { ok: false, error: "Report not found." };
  const editError = await requireProjectEditor(db, userId, project.id);
  if (editError) return { ok: false, error: editError };
  if (!report.archived_at) return { ok: true };
  const res = await updateReportArchived(db, report.id, project.id, null);
  if (!res.ok) return res;
  await recordAudit({
    action: "report_unarchived",
    targetType: "report",
    targetId: report.id,
    workspaceId: project.workspaceId,
    actorId: userId,
    before: { status: report.status, archived_at: report.archived_at },
    after: { status: report.status },
  });
  return { ok: true };
}

/** Remove one section from a report (scoped through the report to its project). */
export async function removeReportSection(input: {
  projectSlug: string;
  reportSlug: string;
  sectionId: string;
}): Promise<SimpleWriteResult> {
  const { db, userId, workspaceId } = await getDbContext();
  const project = await resolveProject(db, workspaceId, input.projectSlug);
  if (!project) return { ok: false, error: "Project not found." };
  const report = await resolveReport(db, project.id, input.reportSlug);
  if (!report) return { ok: false, error: "Report not found." };
  const editError = await requireProjectEditor(db, userId, project.id);
  if (editError) return { ok: false, error: editError };
  const sealed = sealedError(report);
  if (sealed) return { ok: false, error: sealed };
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
  const { db, userId, workspaceId } = await getDbContext();
  const project = await resolveProject(db, workspaceId, input.projectSlug);
  if (!project) return { ok: false, error: "Project not found." };
  const report = await resolveReport(db, project.id, input.reportSlug);
  if (!report) return { ok: false, error: "Report not found." };
  const editError = await requireProjectEditor(db, userId, project.id);
  if (editError) return { ok: false, error: editError };
  if (report.share_token) return { ok: true, token: report.share_token };

  // 128 bits of random hex. A collision is astronomically unlikely; retry a few
  // times against the partial unique index just so a rare clash never surfaces.
  for (let attempt = 0; attempt < 4; attempt++) {
    const token = randomUUID().replace(/-/g, "");
    const { error } = await db.from("reports").update({ share_token: token }).eq("id", report.id);
    if (!error) {
      // A fresh public link is shared work: the workspace hears about it.
      // An already-existing token is not a new share — no notification.
      await notifyReportEvent({
        workspaceId: project.workspaceId,
        actorId: userId,
        kind: "shared",
        reportTitle: report.title,
        projectId: project.id,
        reportId: report.id,
        projectSlug: input.projectSlug,
        reportSlug: report.slug ?? input.reportSlug,
      });
      return { ok: true, token };
    }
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
  const { db, userId, workspaceId } = await getDbContext();
  const project = await resolveProject(db, workspaceId, input.projectSlug);
  if (!project) return { ok: false, error: "Project not found." };
  const report = await resolveReport(db, project.id, input.reportSlug);
  if (!report) return { ok: false, error: "Report not found." };
  const editError = await requireProjectEditor(db, userId, project.id);
  if (editError) return { ok: false, error: editError };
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

  // archived_at is read best-effort (same pre-migration retry as
  // resolveReport): an archived report's share page says so honestly.
  const baseCols =
    "id,slug,title,status,created_at,template_key,share_token,project_id,created_by,reviewed_by,approved_by";
  const { data, error: rErr } = await db
    .from("reports")
    .select(`${baseCols},archived_at`)
    .eq("share_token", token)
    .maybeSingle();
  let report: (typeof data & { archived_at: string | null }) | null = data as typeof data & { archived_at: string | null };
  if (rErr) {
    if (!/archived_at/i.test(rErr.message)) throw new Error(`fetchSharedReport: ${rErr.message}`);
    const retry = await db.from("reports").select(baseCols).eq("share_token", token).maybeSingle();
    if (retry.error) throw new Error(`fetchSharedReport: ${retry.error.message}`);
    report = retry.data ? { ...retry.data, archived_at: null } : null;
  }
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

  const variantRows = await fetchBoqVariantRows(db, boqSourceIds(sectionRes.data ?? []));
  const { sections, testTypes } = buildResolvedSections(
    sectionRes.data ?? [],
    analysisRes.data,
    variantRows,
  );

  return {
    id: report.id,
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
    dbStatus: toDbStatus(report.status),
    archived: report.archived_at != null,
    archivedAtISO: report.archived_at ?? null,
    signOff: await resolveSignOff(db, report),
    sections,
    candidates: [],
  };
}

// ── Sign-off workflow + public verification ─────────────────────────────

/** Raw report status → the sign-off union (the DB CHECK constrains it, so any
 *  unexpected value falls back to draft rather than breaking the page). */
function toDbStatus(status: string): "draft" | "in_review" | "approved" | "sealed" {
  return status === "in_review" || status === "approved" || status === "sealed" ? status : "draft";
}

/**
 * Fresh sign-off state for one report — status + who/when — read straight
 * after a sign-off write, so the action can hand the card the new state
 * in its own answer instead of the card waiting on a re-render (which the
 * service worker could serve stale — the 2026-12-01 live check saw "Not
 * yet reviewed" survive a hard reload). Null when the report can't be seen.
 */
export async function fetchReportSignOffState(input: {
  projectSlug: string;
  reportSlug: string;
}): Promise<{ status: "draft" | "in_review" | "approved" | "sealed"; signOff: ReportSignOff } | null> {
  const { db, workspaceId } = await getDbContext();
  const project = await resolveProject(db, workspaceId, input.projectSlug);
  if (!project) return null;
  const report = await resolveReport(db, project.id, input.reportSlug);
  if (!report) return null;
  return { status: toDbStatus(report.status), signOff: await resolveSignOff(db, report) };
}

type ReportSignOffRow = {
  id: string;
  created_by: string | null;
  reviewed_by: string | null;
  approved_by: string | null;
  created_at: string;
};

/**
 * The reviewer list for one report, earliest first (R1, 2026-12-05).
 * Reads `report_reviewers`; before migration 20261205194200 lands the
 * table does not exist, so the read fails and the caller falls back to the
 * legacy single `reviewed_by` slot — the card still shows the one recorded
 * reviewer instead of breaking.
 */
type ReviewerRow = { reviewer_id: string; reviewed_at: string | null };

async function fetchReviewerRows(
  db: DbClient,
  reportId: string,
): Promise<ReviewerRow[] | null> {
  try {
    const { data, error } = await db
      .from("report_reviewers")
      .select("reviewer_id,reviewed_at")
      .eq("report_id", reportId)
      .order("reviewed_at", { ascending: true });
    if (error) return null;
    return (data ?? []).map((r) => ({ reviewer_id: r.reviewer_id, reviewed_at: r.reviewed_at }));
  } catch {
    return null;
  }
}

/** Reviewer ids only, for the gates — same pre-migration fallback. */
async function fetchReviewerIds(
  db: DbClient,
  reportId: string,
  legacyReviewedBy: string | null,
): Promise<string[]> {
  const rows = await fetchReviewerRows(db, reportId);
  if (rows) return rows.map((r) => r.reviewer_id);
  return legacyReviewedBy ? [legacyReviewedBy] : [];
}

/**
 * Add one reviewer to the list (R1). The insert is idempotent — a reviewer
 * who reviews again adds no second row (PK), and the legacy
 * `reports.reviewed_by` mirror is only set when it is still empty, so it
 * keeps pointing at the FIRST reviewer. Pre-migration the table is absent
 * and the call falls back to the old single-slot update, so review keeps
 * working (with the old overwrite behaviour) until the migration lands.
 */
async function addReportReviewer(
  db: DbClient,
  reportId: string,
  projectId: string,
  userId: string,
  now: string,
  legacyReviewedBy: string | null,
): Promise<SimpleWriteResult> {
  let tableMissing = false;
  try {
    const { error } = await db
      .from("report_reviewers")
      .upsert(
        { report_id: reportId, reviewer_id: userId, reviewed_at: now },
        { onConflict: "report_id,reviewer_id", ignoreDuplicates: true },
      );
    if (error) {
      if (/report_reviewers|does not exist|PGRST205|42P01/i.test(error.message)) {
        tableMissing = true;
      } else {
        return { ok: false, error: error.message };
      }
    }
  } catch {
    tableMissing = true;
  }
  if (tableMissing) {
    // No list yet — the single slot is all there is.
    return updateReportSignOff(reportId, projectId, {
      reviewed_by: userId,
      reviewed_at: now,
    });
  }
  if (legacyReviewedBy) return { ok: true };
  return updateReportSignOff(reportId, projectId, {
    reviewed_by: userId,
    reviewed_at: now,
  });
}

/**
 * Clear the reviewer list — send-back and reopen start a fresh review
 * round, so no reviewer carries over. Best-effort: pre-migration the
 * table is absent and there is nothing to clear (the mirror is cleared by
 * the caller's patch either way).
 */
async function clearReportReviewers(db: DbClient, reportId: string): Promise<void> {
  try {
    await db.from("report_reviewers").delete().eq("report_id", reportId);
  } catch {
    // Table absent pre-migration — nothing to clear.
  }
}

/**
 * Resolve the recorded sign-off for a report row: who prepared / reviewed /
 * approved it, and when. `reviewed` is the FIRST reviewer (kept for every
 * existing reader); `reviewers` is the full list, earliest first — a
 * second review appends, it never replaces the first (R1). Names come from
 * `profiles` in one query; a missing profile (or a profile without a name)
 * falls back to the member's email (admin listUsers), and only to
 * "Project member" when neither exists — the step still shows as done,
 * just unnamed. `reviewed_at` / `approved_at`
 * land with migration 20261130191500; until then the timestamp query fails
 * and the slots render names without dates (the audit log still carries the
 * exact time of each step).
 */
async function resolveSignOff(db: DbClient, report: ReportSignOffRow): Promise<ReportSignOff> {
  let reviewedAt: string | null = null;
  let approvedAt: string | null = null;
  try {
    const { data, error } = await db
      .from("reports")
      .select("reviewed_at,approved_at")
      .eq("id", report.id)
      .maybeSingle();
    if (!error && data) {
      reviewedAt = data.reviewed_at ?? null;
      approvedAt = data.approved_at ?? null;
    }
  } catch {
    // Columns absent until the migration lands — names without dates.
  }
  // The list is the authority; the single slot is only the pre-migration
  // fallback (one entry, dated from the legacy reviewed_at above).
  const reviewerRows = await fetchReviewerRows(db, report.id);
  const reviewers: { id: string; at: string | null }[] =
    reviewerRows !== null
      ? reviewerRows.map((r) => ({ id: r.reviewer_id, at: r.reviewed_at }))
      : report.reviewed_by
        ? [{ id: report.reviewed_by, at: reviewedAt }]
        : [];
  const ids = [report.created_by, ...reviewers.map((r) => r.id), report.approved_by].filter(
    (x): x is string => Boolean(x),
  );
  const names = new Map<string, string>();
  if (ids.length > 0) {
    const { data } = await db.from("profiles").select("id,full_name").in("id", ids);
    for (const p of data ?? []) if (p.full_name) names.set(p.id, p.full_name);
  }
  // A member with no name anywhere still deserves a real identity on the
  // record: fall back to their email (admin listUsers — the same pattern
  // memberEmails uses), and only to the role label when even that is
  // missing. The 2026-12-01 live check found the Final "Verify 2026-12-01
  // report" showing "Project member" for all three slots because the
  // Gmail test account has no name in auth metadata or profiles — the
  // stored ids were right, the display was not.
  const unnamed = ids.filter((id) => !names.has(id));
  if (unnamed.length > 0) {
    try {
      const admin = getAdminClient();
      const { data } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
      for (const u of data?.users ?? []) {
        if (u.email && unnamed.includes(u.id)) names.set(u.id, u.email);
      }
    } catch {
      // Admin lookup unavailable — the role label below still applies.
    }
  }
  const slot = (id: string | null, at: string | null): SignOffEntry | null =>
    id ? { name: names.get(id) ?? "Project member", dateISO: at } : null;
  const reviewerEntries: SignOffEntry[] = reviewers
    .map((r) => slot(r.id, r.at))
    .filter((e): e is SignOffEntry => e !== null);
  return {
    prepared: slot(report.created_by, report.created_at),
    // First reviewer, earliest — the legacy single slot, kept for every
    // reader that only knows one reviewer. The full list is `reviewers`.
    reviewed: reviewerEntries[0] ?? null,
    reviewers: reviewerEntries,
    approved: slot(report.approved_by, approvedAt),
  };
}

type ReportSignOffPatch = Database["public"]["Tables"]["reports"]["Update"];

/**
 * Update the sign-off columns of a report row. `reviewed_at` / `approved_at`
 * land with migration 20261130191500; if the update fails because those
 * columns don't exist yet, retry with only the columns that do — the status
 * and the named sign-off are what matters, and the audit log still carries
 * the exact time.
 */
async function updateReportSignOff(
  reportId: string,
  projectId: string,
  patch: ReportSignOffPatch,
): Promise<SimpleWriteResult> {
  const { db } = await getDbContext();
  let { error } = await db
    .from("reports")
    .update(patch)
    .eq("id", reportId)
    .eq("project_id", projectId);
  if (error && /reviewed_at|approved_at/.test(error.message)) {
    const known = Object.fromEntries(
      Object.entries(patch).filter(([k]) => k !== "reviewed_at" && k !== "approved_at"),
    ) as ReportSignOffPatch;
    ({ error } = await db
      .from("reports")
      .update(known)
      .eq("id", reportId)
      .eq("project_id", projectId));
  }
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

/**
 * A sealed report is locked: no edit of any kind may touch it server-side.
 * The detail page hides the edit controls for a sealed report, but the
 * guard lives here so a direct action call can never mutate one — rename,
 * template, section add/remove and bill edits all check it after the
 * editor check. Sharing a sealed report stays allowed (read-only).
 */
function sealedError(report: { status: string }): string | null {
  return report.status === "sealed"
    ? "This report is sealed and locked — it cannot be edited."
    : null;
}

/**
 * Review + approval gates (collaboration rules, docs/HANDOVER.md).
 *
 * A report's author never reviews or approves their own work while another
 * project member exists to do it. In a one-person project the author may do
 * both, or solo use would be impossible. Review and approval need the
 * editor role (or owner) — a viewer can see and comment, but never signs
 * off. Approval prefers an owner/editor: the reviewer cannot also approve
 * when another eligible owner/editor exists.
 */
type GateReport = {
  created_by: string | null;
  reviewed_by: string | null;
  /** ALL reviewers, earliest first — the separation-of-duties check must
   *  see every reviewer, not just the legacy single slot (R1). */
  reviewers: string[];
};

/** The people on a project: workspace owner as 'owner', then the project
 *  members with their viewer/editor role. Pre-migration the member list
 *  reads as empty, so a solo owner still gates correctly. */
async function projectPeople(
  db: Awaited<ReturnType<typeof import("@/lib/db/context").getDbContext>>["db"],
  projectId: string,
): Promise<{ user_id: string; role: string }[]> {
  const { data: project } = await db
    .from("projects")
    .select("workspace_id, created_by")
    .eq("id", projectId)
    .maybeSingle();
  if (!project) return [];
  const [ownerRes, membersRes] = await Promise.all([
    db
      .from("memberships")
      .select("user_id")
      .eq("workspace_id", project.workspace_id)
      .eq("role", "owner"),
    db.from("project_members").select("user_id, role").eq("project_id", projectId),
  ]);
  const people = new Map<string, string>();
  for (const m of ownerRes.data ?? []) people.set(m.user_id, "owner");
  if (project.created_by) people.set(project.created_by, "owner");
  for (const m of membersRes.data ?? []) {
    if (!people.has(m.user_id)) people.set(m.user_id, m.role ?? "viewer");
  }
  return [...people.entries()].map(([user_id, role]) => ({ user_id, role }));
}

async function reviewGate(
  db: Awaited<ReturnType<typeof import("@/lib/db/context").getDbContext>>["db"],
  projectId: string,
  userId: string,
  report: GateReport,
): Promise<SimpleWriteResult> {
  const people = await projectPeople(db, projectId);
  const me = people.find((m) => m.user_id === userId);
  if (!me || (me.role !== "owner" && me.role !== "editor")) {
    return {
      ok: false,
      error: "Only the project owner or an editor can review this report.",
    };
  }
  if (people.length > 1 && report.created_by === userId) {
    return {
      ok: false,
      error: "The report's author can't review it — ask another project member to review.",
    };
  }
  return { ok: true };
}

async function approveGate(
  db: Awaited<ReturnType<typeof import("@/lib/db/context").getDbContext>>["db"],
  projectId: string,
  userId: string,
  report: GateReport,
  verb: "approve" | "seal" = "approve",
): Promise<SimpleWriteResult> {
  const people = await projectPeople(db, projectId);
  const me = people.find((m) => m.user_id === userId);
  if (!me || (me.role !== "owner" && me.role !== "editor")) {
    return {
      ok: false,
      error: `Only the project owner or an editor can ${verb} this report.`,
    };
  }
  if (people.length > 1 && report.created_by === userId) {
    return {
      ok: false,
      error: `The report's author can't ${verb} it — ask another project member to ${verb}.`,
    };
  }
  // Separation of duties runs against EVERY reviewer: the approver must
  // differ from all of them whenever another eligible owner/editor exists
  // (R1 — with one reviewed_by slot, only the last reviewer was blocked).
  if (people.length > 1 && report.reviewers.includes(userId)) {
    const others = people.filter(
      (m) =>
        m.user_id !== userId &&
        m.user_id !== report.created_by &&
        !report.reviewers.includes(m.user_id) &&
        (m.role === "owner" || m.role === "editor"),
    );
    if (others.length > 0) {
      return {
        ok: false,
        error: `The reviewer can't also ${verb} — ask another project member to ${verb}.`,
      };
    }
  }
  return { ok: true };
}

export type SignOffPermissions = {
  canReview: boolean;
  canApprove: boolean;
  reviewHint: string | null;
  approveHint: string | null;
  /** Sealing uses the same role gate as approval, on an approved report. */
  canSeal: boolean;
  sealHint: string | null;
  memberCount: number;
  isCreator: boolean;
};

/** What the signed-in member may do on this report's sign-off, with the
 *  reason when a step is closed to them. The page disables the button and
 *  shows the hint; the server re-checks on every step. */
export async function fetchSignOffPermissions(input: {
  projectSlug: string;
  reportSlug: string;
}): Promise<SignOffPermissions | null> {
  const { db, userId, workspaceId } = await getDbContext();
  const project = await resolveProject(db, workspaceId, input.projectSlug);
  if (!project) return null;
  const report = await resolveReport(db, project.id, input.reportSlug);
  if (!report) return null;
  const people = await projectPeople(db, project.id);
  const review = await reviewGate(db, project.id, userId, report);
  let approveOk = false;
  let approveHint: string | null = null;
  if (report.status === "in_review") {
    if (report.reviewers.length === 0) {
      approveHint = "Mark the report as reviewed before approving it.";
    } else {
      const approve = await approveGate(db, project.id, userId, report);
      approveOk = approve.ok;
      approveHint = approve.ok ? null : approve.error;
    }
  }
  let sealOk = false;
  let sealHint: string | null = null;
  if (report.status === "approved") {
    const seal = await approveGate(db, project.id, userId, report, "seal");
    sealOk = seal.ok;
    sealHint = seal.ok ? null : seal.error;
  }
  return {
    canReview: report.status === "in_review" && review.ok,
    canApprove: report.status === "in_review" && report.reviewers.length > 0 && approveOk,
    reviewHint: report.status === "in_review" ? (review.ok ? null : review.error) : null,
    approveHint,
    canSeal: report.status === "approved" && sealOk,
    sealHint,
    memberCount: people.length,
    isCreator: report.created_by === userId,
  };
}

/**
 * Notify the right people about a sign-off step. Best-effort: a failed
 * notification is logged inside notifyMembers and never fails the step.
 * Recipients are always "everyone relevant except the actor" — the creator
 * hears about review/approval/send-back, the whole project hears when a
 * report is sent for review or shared.
 */
async function notifyReportEvent(input: {
  workspaceId: string;
  actorId: string;
  kind: "report_submitted" | "report_reviewed" | "report_approved" | "report_sent_back" | "shared";
  reportTitle: string;
  projectId: string;
  reportId: string;
  projectSlug: string;
  reportSlug: string;
  extraRecipients?: string[];
}): Promise<void> {
  const [actorName, members] = await Promise.all([
    fetchDisplayName(input.actorId),
    fetchProjectMemberList(input.projectId),
  ]);
  const others = members.map((m) => m.id).filter((id) => id !== input.actorId);
  // Sent for review / shared: the whole project hears. Review, approval
  // and send-back: only the people the step concerns (creator, reviewer) —
  // the rest of the project is not interrupted.
  const recipients =
    input.kind === "report_submitted" || input.kind === "shared"
      ? others
      : [...new Set(input.extraRecipients ?? [])];
  if (!recipients.length) return;
  await notifyMembers({
    workspaceId: input.workspaceId,
    actorId: input.actorId,
    actorName,
    recipientIds: recipients,
    kind: input.kind,
    targetTitle: input.reportTitle,
    targetType: "report",
    targetId: input.reportId,
    projectId: input.projectId,
    link: `/projects/${input.projectSlug}/reports/${input.reportSlug}`,
  });
}

/** Outbound webhook for a report status change — same best-effort contract
 *  as the notification above it: the actor's endpoints hear the transition.
 *  One helper so the five transitions (submit / approve / seal / send-back /
 *  reopen) emit identically. */
async function emitReportStatusChanged(input: {
  userId: string;
  projectSlug: string;
  reportSlug: string;
  title: string;
  fromStatus: string;
  toStatus: string;
}): Promise<void> {
  await emitWebhookEvent({
    userIds: [input.userId],
    event: "report.status_changed",
    data: {
      report_slug: input.reportSlug,
      project_slug: input.projectSlug,
      title: input.title,
      from_status: input.fromStatus,
      to_status: input.toStatus,
      url: reportUrl(input.projectSlug, input.reportSlug),
    },
  });
}

/** Draft → In review. Anyone who can edit the project can submit; review is the gate. */
export async function submitReportForReview(input: {
  projectSlug: string;
  reportSlug: string;
}): Promise<SimpleWriteResult> {
  const { db, userId, workspaceId } = await getDbContext();
  const project = await resolveProject(db, workspaceId, input.projectSlug);
  if (!project) return { ok: false, error: "Project not found." };
  const report = await resolveReport(db, project.id, input.reportSlug);
  if (!report) return { ok: false, error: "Report not found." };
  const editError = await requireProjectEditor(db, userId, project.id);
  if (editError) return { ok: false, error: editError };
  if (report.status !== "draft") return { ok: false, error: "Only a draft can be sent for review." };
  const res = await updateReportSignOff(report.id, project.id, { status: "in_review" });
  if (!res.ok) return res;
  await recordAudit({
    action: "report_submitted",
    targetType: "report",
    targetId: report.id,
    workspaceId: project.workspaceId,
    actorId: userId,
    before: { status: "draft" },
    after: { status: "in_review" },
  });
  await notifyReportEvent({
    workspaceId: project.workspaceId,
    actorId: userId,
    kind: "report_submitted",
    reportTitle: report.title,
    projectId: project.id,
    reportId: report.id,
    projectSlug: input.projectSlug,
    reportSlug: report.slug ?? input.reportSlug,
  });
  await emitReportStatusChanged({
    userId,
    projectSlug: input.projectSlug,
    reportSlug: report.slug ?? input.reportSlug,
    title: report.title,
    fromStatus: "draft",
    toStatus: "in_review",
  });
  return { ok: true };
}

/** In review → reviewed (stays In review until approved). Records who + when.
 *
 * Reviews ACCUMULATE (R1): the reviewer is appended to the report's
 * reviewer list — a second reviewer never erases the first. The same
 * person reviewing again adds no duplicate.
 *
 * The reviewer must not be the report's author — in a project with more
 * than one person, self-review is refused. A one-person project is the
 * exception: the author may review their own work, or solo use would be
 * impossible. */
export async function markReportReviewed(input: {
  projectSlug: string;
  reportSlug: string;
}): Promise<SimpleWriteResult> {
  const { db, userId, workspaceId } = await getDbContext();
  const project = await resolveProject(db, workspaceId, input.projectSlug);
  if (!project) return { ok: false, error: "Project not found." };
  const report = await resolveReport(db, project.id, input.reportSlug);
  if (!report) return { ok: false, error: "Report not found." };
  if (report.status !== "in_review")
    return { ok: false, error: "Only a report in review can be marked as reviewed." };
  const gate = await reviewGate(db, project.id, userId, report);
  if (!gate.ok) return gate;
  // Appends to the reviewer list — a second reviewer never erases the
  // first (R1). The same person reviewing again adds no duplicate row.
  const now = new Date().toISOString();
  const res = await addReportReviewer(
    db,
    report.id,
    project.id,
    userId,
    now,
    report.reviewed_by,
  );
  if (!res.ok) return res;
  const reviewers = await fetchReviewerIds(db, report.id, report.reviewed_by);
  await recordAudit({
    action: "report_reviewed",
    targetType: "report",
    targetId: report.id,
    workspaceId: project.workspaceId,
    actorId: userId,
    before: { status: "in_review", reviewers: report.reviewers },
    after: { status: "in_review", reviewed_by: userId, reviewers },
  });
  await notifyReportEvent({
    workspaceId: project.workspaceId,
    actorId: userId,
    kind: "report_reviewed",
    reportTitle: report.title,
    projectId: project.id,
    reportId: report.id,
    projectSlug: input.projectSlug,
    reportSlug: report.slug ?? input.reportSlug,
    extraRecipients: report.created_by ? [report.created_by] : [],
  });
  return { ok: true };
}

/** In review → Final (approved). Requires a recorded review first — approval
 *  without review is the one step the workflow refuses. The approver must
 *  not be the report's author, and must differ from the reviewer, whenever
 *  another eligible person exists; in a one-person project the author may
 *  approve their own work. Approval also prefers an owner/editor: a viewer
 *  can never approve. Approval is NOT sealing: the report stays editable
 *  and reopenable until it is sealed (`sealReport`), so no `sealed_at` is
 *  stamped here. */
export async function approveReport(input: {
  projectSlug: string;
  reportSlug: string;
}): Promise<SimpleWriteResult> {
  const { db, userId, workspaceId } = await getDbContext();
  const project = await resolveProject(db, workspaceId, input.projectSlug);
  if (!project) return { ok: false, error: "Project not found." };
  const report = await resolveReport(db, project.id, input.reportSlug);
  if (!report) return { ok: false, error: "Report not found." };
  if (report.status !== "in_review")
    return { ok: false, error: "Only a report in review can be approved." };
  if (report.reviewers.length === 0)
    return { ok: false, error: "Mark the report as reviewed before approving it." };
  const gate = await approveGate(db, project.id, userId, report);
  if (!gate.ok) return gate;
  const now = new Date().toISOString();
  const res = await updateReportSignOff(report.id, project.id, {
    status: "approved",
    approved_by: userId,
    approved_at: now,
  });
  if (!res.ok) return res;
  await recordAudit({
    action: "report_approved",
    targetType: "report",
    targetId: report.id,
    workspaceId: project.workspaceId,
    actorId: userId,
    before: { status: "in_review", reviewers: report.reviewers },
    after: { status: "approved", approved_by: userId },
  });
  await notifyReportEvent({
    workspaceId: project.workspaceId,
    actorId: userId,
    kind: "report_approved",
    reportTitle: report.title,
    projectId: project.id,
    reportId: report.id,
    projectSlug: input.projectSlug,
    reportSlug: report.slug ?? input.reportSlug,
    extraRecipients: [report.created_by, ...report.reviewers].filter(Boolean) as string[],
  });
  await emitReportStatusChanged({
    userId,
    projectSlug: input.projectSlug,
    reportSlug: report.slug ?? input.reportSlug,
    title: report.title,
    fromStatus: "in_review",
    toStatus: "approved",
  });
  return { ok: true };
}

/** Approved → Sealed (locked). The final lock: a sealed report cannot be
 *  edited, recompiled or reopened — its contents are frozen as the citable
 *  record. Same role gate as approval (owner/editor, with the author and
 *  reviewer separation-of-duties rules whenever another eligible member
 *  exists). Stamps `sealed_at`; the audit entry and the webhook carry
 *  to_status "sealed". There is no unseal — a sealed report stays sealed.
 *  (The DB CHECK already allows 'sealed' — 0001_init.sql — so no migration
 *  was needed for this state.) */
export async function sealReport(input: {
  projectSlug: string;
  reportSlug: string;
}): Promise<SimpleWriteResult> {
  const { db, userId, workspaceId } = await getDbContext();
  const project = await resolveProject(db, workspaceId, input.projectSlug);
  if (!project) return { ok: false, error: "Project not found." };
  const report = await resolveReport(db, project.id, input.reportSlug);
  if (!report) return { ok: false, error: "Report not found." };
  if (report.status !== "approved")
    return { ok: false, error: "Only an approved report can be sealed." };
  const gate = await approveGate(db, project.id, userId, report, "seal");
  if (!gate.ok) return gate;
  const now = new Date().toISOString();
  const res = await updateReportSignOff(report.id, project.id, {
    status: "sealed",
    sealed_at: now,
  });
  if (!res.ok) return res;
  await recordAudit({
    action: "report_sealed",
    targetType: "report",
    targetId: report.id,
    workspaceId: project.workspaceId,
    actorId: userId,
    before: { status: "approved", approved_by: report.approved_by },
    after: { status: "sealed", sealed_at: now },
  });
  await emitReportStatusChanged({
    userId,
    projectSlug: input.projectSlug,
    reportSlug: report.slug ?? input.reportSlug,
    title: report.title,
    fromStatus: "approved",
    toStatus: "sealed",
  });
  return { ok: true };
}

/** In review → Draft, review cleared. The report goes back for rework; the
 *  audit entry keeps the fact that it was sent back. */
export async function sendReportBack(input: {
  projectSlug: string;
  reportSlug: string;
}): Promise<SimpleWriteResult> {
  const { db, userId, workspaceId } = await getDbContext();
  const project = await resolveProject(db, workspaceId, input.projectSlug);
  if (!project) return { ok: false, error: "Project not found." };
  const report = await resolveReport(db, project.id, input.reportSlug);
  if (!report) return { ok: false, error: "Report not found." };
  const editError = await requireProjectEditor(db, userId, project.id);
  if (editError) return { ok: false, error: editError };
  if (report.status !== "in_review")
    return { ok: false, error: "Only a report in review can be sent back." };
  const res = await updateReportSignOff(report.id, project.id, {
    status: "draft",
    reviewed_by: null,
    reviewed_at: null,
  });
  if (!res.ok) return res;
  // A fresh review round starts from zero reviewers — the old list does
  // not carry over (R1: the list, not just the mirror, is cleared).
  await clearReportReviewers(db, report.id);
  await recordAudit({
    action: "report_sent_back",
    targetType: "report",
    targetId: report.id,
    workspaceId: project.workspaceId,
    actorId: userId,
    before: { status: "in_review", reviewers: report.reviewers },
    after: { status: "draft" },
  });
  await notifyReportEvent({
    workspaceId: project.workspaceId,
    actorId: userId,
    kind: "report_sent_back",
    reportTitle: report.title,
    projectId: project.id,
    reportId: report.id,
    projectSlug: input.projectSlug,
    reportSlug: report.slug ?? input.reportSlug,
    extraRecipients: report.created_by ? [report.created_by] : [],
  });
  await emitReportStatusChanged({
    userId,
    projectSlug: input.projectSlug,
    reportSlug: report.slug ?? input.reportSlug,
    title: report.title,
    fromStatus: "in_review",
    toStatus: "draft",
  });
  return { ok: true };
}

/** Approved → Draft, all sign-off cleared. A correction after approval starts a
 *  fresh review round — the old approval does not carry over. A sealed report
 *  is locked and can never be reopened; only an approved (unsealed) report
 *  comes back to draft. */
export async function reopenReport(input: {
  projectSlug: string;
  reportSlug: string;
}): Promise<SimpleWriteResult> {
  const { db, userId, workspaceId } = await getDbContext();
  const project = await resolveProject(db, workspaceId, input.projectSlug);
  if (!project) return { ok: false, error: "Project not found." };
  const report = await resolveReport(db, project.id, input.reportSlug);
  if (!report) return { ok: false, error: "Report not found." };
  const editError = await requireProjectEditor(db, userId, project.id);
  if (editError) return { ok: false, error: editError };
  if (report.status === "sealed")
    return { ok: false, error: "A sealed report is locked and cannot be reopened." };
  if (report.status !== "approved")
    return { ok: false, error: "Only a final report can be reopened." };
  const res = await updateReportSignOff(report.id, project.id, {
    status: "draft",
    reviewed_by: null,
    reviewed_at: null,
    approved_by: null,
    approved_at: null,
    sealed_at: null,
  });
  if (!res.ok) return res;
  // Same fresh-round rule as send-back: the reviewer list is cleared with
  // the mirror (R1).
  await clearReportReviewers(db, report.id);
  await recordAudit({
    action: "report_reopened",
    targetType: "report",
    targetId: report.id,
    workspaceId: project.workspaceId,
    actorId: userId,
    before: { status: report.status, approved_by: report.approved_by },
    after: { status: "draft" },
  });
  await emitReportStatusChanged({
    userId,
    projectSlug: input.projectSlug,
    reportSlug: report.slug ?? input.reportSlug,
    title: report.title,
    fromStatus: report.status,
    toStatus: "draft",
  });
  return { ok: true };
}

/** ── Public verification ─────────────────────────────────────────────── */

export type SectionVerification = {
  label: string;
  methodKey: string;
  outcome: "match" | "mismatch" | "no-inputs" | "engine-unavailable" | "error";
  /** The stored input hash vs the fresh run's hash, when both exist. */
  inputHashMatch: boolean | null;
  engineVersion: string | null;
  checks: ResultCheck[];
  message: string | null;
};

export type ReportVerification = {
  reportId: string;
  title: string;
  verifiedAtISO: string;
  engineVersion: string | null;
  engineAvailable: boolean;
  sections: SectionVerification[];
  /** True only when every verifiable section matched — a section the engine
   *  couldn't re-run (asleep, or no stored inputs) doesn't count as a pass. */
  allMatch: boolean;
};

/**
 * Verify a shared report against the engine: re-run every section's stored
 * inputs through `runComputeInputs` and compare the headline results with
 * what the report shows (±1e-6 relative — float noise only). The engine is
 * the authority; a section that can't be re-run is reported as such, never
 * as a pass. The audit entry is anonymous (a public visitor has no
 * identity) and records the outcome, not the visitor.
 */
export async function verifySharedReport(token: string): Promise<ReportVerification | null> {
  if (!SHARE_TOKEN_RE.test(token)) return null;
  const db = getAdminClient();

  const { data: report, error: rErr } = await db
    .from("reports")
    .select("id,title,project_id")
    .eq("share_token", token)
    .maybeSingle();
  if (rErr) throw new Error(`verifySharedReport: ${rErr.message}`);
  if (!report) return null;

  const [sectionRes, analysisRes] = await Promise.all([
    db
      .from("report_sections")
      .select("id,order,kind,content")
      .eq("report_id", report.id)
      .order("order", { ascending: true }),
    db
      .from("analyses")
      .select("id,slug,method_key,input_payload,result_payload")
      .eq("project_id", report.project_id)
      .not("result_payload", "is", null),
  ]);
  if (sectionRes.error) throw new Error(`verifySharedReport.sections: ${sectionRes.error.message}`);
  if (analysisRes.error) throw new Error(`verifySharedReport.analyses: ${analysisRes.error.message}`);

  const analysisIds = (analysisRes.data ?? []).map((a) => a.id);
  const inputHashByAnalysis = new Map<string, string>();
  if (analysisIds.length > 0) {
    const { data: prov } = await db
      .from("provenance_records")
      .select("analysis_id,input_hash")
      .in("analysis_id", analysisIds);
    for (const p of prov ?? []) {
      if (p.input_hash && p.analysis_id && !inputHashByAnalysis.has(p.analysis_id)) {
        inputHashByAnalysis.set(p.analysis_id, p.input_hash);
      }
    }
  }

  const { sections } = buildResolvedSections(sectionRes.data ?? [], analysisRes.data);
  const bySlug = new Map<string, { id: string; input_payload: Json | null }>();
  for (const a of analysisRes.data ?? []) if (a.slug) bySlug.set(a.slug, a);

  const verifiedAtISO = new Date().toISOString();
  const out: SectionVerification[] = [];
  let engineVersion: string | null = null;
  let engineAvailable = false;

  for (const section of sections) {
    // A BOQ section is not an engine re-run — its amounts are re-derived
    // from the live engine values at render, so there is nothing to verify
    // here. Skipped, not reported as a failure.
    if (section.kind === "boq") continue;
    const base = {
      label: section.label,
      methodKey: section.methodKey ?? "",
      inputHashMatch: null as boolean | null,
      engineVersion: null as string | null,
      checks: [] as ResultCheck[],
      message: null as string | null,
    };
    const stored = section.example;
    const analysis = section.analysisSlug ? bySlug.get(section.analysisSlug) : undefined;
    if (!stored || !analysis) {
      out.push({
        ...base,
        outcome: "no-inputs",
        message: "The saved analysis for this section is no longer available, so there is nothing to re-run.",
      });
      continue;
    }
    const inputs = analysis.input_payload;
    if (!inputs || typeof inputs !== "object" || Array.isArray(inputs)) {
      out.push({
        ...base,
        outcome: "no-inputs",
        message: "This section has no stored inputs to re-run.",
      });
      continue;
    }
    const outcome = await runComputeInputs({
      moduleKey: section.methodKey ?? "",
      inputs: inputs as Record<string, unknown>,
      standard: stored.provenance.standard || undefined,
      inputsSummary: summarizeInputs(inputs as Record<string, unknown>),
    });
    if (outcome.source !== "engine" || !outcome.example) {
      out.push({
        ...base,
        outcome: "engine-unavailable",
        message:
          outcome.unavailable?.message ?? "The compute engine could not be reached.",
      });
      continue;
    }
    engineAvailable = true;
    engineVersion = outcome.engineVersion ?? engineVersion;
    const storedHash = inputHashByAnalysis.get(analysis.id);
    const checks = compareResultSets(stored.results, outcome.example.results);
    const match = checks.length > 0 && checks.every((c) => c.match);
    out.push({
      ...base,
      outcome: match ? "match" : "mismatch",
      inputHashMatch: storedHash ? storedHash === outcome.inputHash : null,
      engineVersion: outcome.engineVersion ?? null,
      checks,
      message: match ? null : "The re-run produced different headline results — see the rows below.",
    });
  }

  const verifiable = out.filter((s) => s.outcome === "match" || s.outcome === "mismatch");
  const allMatch = verifiable.length > 0 && verifiable.every((s) => s.outcome === "match");
  await recordAudit({
    action: "report_verified",
    targetType: "report",
    targetId: report.id,
    workspaceId: null,
    actorId: null,
    after: {
      sections: out.length,
      matched: out.filter((s) => s.outcome === "match").length,
      mismatched: out.filter((s) => s.outcome === "mismatch").length,
      engineAvailable,
      engineVersion,
      verifiedAt: verifiedAtISO,
    },
  });
  return {
    reportId: report.id,
    title: report.title,
    verifiedAtISO,
    engineVersion,
    engineAvailable,
    sections: out,
    allMatch,
  };
}
