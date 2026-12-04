import "server-only";

import { getDbContext } from "@/lib/db/context";
import { guardNullResult } from "@/lib/db/null-guard";
import { myProjectRole } from "@/lib/db/project-access";
import { fetchDisplayName, resolveCommentTarget } from "@/lib/db/notifications";
import type { Json } from "@/lib/db/database.types";
import {
  adminReportsPageMath,
  escapeIlike,
  parseStoredRerunRow,
  rerunVerdictMessage,
  shouldPersistRerunOutcome,
  storedVerdictForOutcome,
  REPORT_REASONS,
  REPORT_STATUSES,
  type AdminReportsPage,
  type CalculationReport,
  type ReportReason,
  type ReportRerun,
  type ReportStatus,
  type StoredReportRerun,
} from "@/lib/calculation-reports";
import { fetchAnalysisBySlug } from "@/lib/db/analyses";
import { runComputeInputs } from "@/lib/compute/run";
import { compareAgainstStoredResult } from "@/lib/compute/verify";
import { getAdminClient } from "@/lib/supabase/admin";
import { summarizeInputs } from "@/lib/compute/what-if";
import type { ResultValue } from "@/lib/compute/types";

export type { AdminReportsPage, CalculationReport, ReportReason, ReportRerun, ReportRerunOutcome, ReportStatus } from "@/lib/calculation-reports";
export { REPORT_REASONS, REPORT_STATUSES, REPORT_REASON_LABELS, REPORT_STATUS_LABELS } from "@/lib/calculation-reports";

/**
 * Calculation reports — a user flags a saved calculation as wrong, a global
 * admin reviews it.
 *
 * A report snapshots the exact calculation for reproducibility: the analysis
 * id + title + slugs (so the admin link survives the analysis being
 * deleted), the module + engine version, the inputs snapshot, and the result
 * line the report is about (key + label, like comments). The reporter picks
 * one reason and may add a note (2000 chars). Reports are private: the
 * reporter sees their own, global admins see all — never public. Reports
 * are never deleted; an admin moves them open -> investigating -> resolved
 * with a resolution note the reporter can read.
 *
 * Access is enforced twice: the RLS policies on calculation_reports
 * (reporter-own read, member insert, admin update, no delete) and the
 * checks here (project membership for filing, global admin for the admin
 * list and for resolving) — the same double check comments.ts uses.
 */

const MAX_NOTE = 2000;

type ReportRow = {
  id: string;
  analysis_id: string;
  analysis_title: string;
  project_slug: string | null;
  analysis_slug: string | null;
  reporter_id: string;
  reason: string;
  note: string;
  status: string;
  result_key: string | null;
  result_label: string | null;
  result_value: number | null;
  result_unit: string | null;
  inputs_display?: Json | null;
  last_re_run_at?: string | null;
  last_re_run_verdict?: string | null;
  last_re_run_engine_version?: string | null;
  last_re_run_module_version?: string | null;
  last_re_run_values?: Json | null;
  module_key: string;
  module_version: string | null;
  engine_version: string | null;
  inputs_snapshot?: Json | null;
  resolution_note: string | null;
  resolved_at: string | null;
  resolved_by: string | null;
  created_at: string;
};

/** Global-admin check, mirroring the seed route / donations.ts. */
export async function isCallerGlobalAdmin(): Promise<boolean> {
  const { db, userId } = await getDbContext();
  const { data, error } = await db
    .from("profiles")
    .select("role_global")
    .eq("id", userId)
    .maybeSingle();
  return !error && data?.role_global === "admin";
}

/** The stored engine input rows ({label, value} with units) — only a real
 *  array of label/value string pairs counts; anything else reads as absent,
 *  never as invented rows. */
function parseInputsDisplay(v: Json | null | undefined): { label: string; value: string }[] | null {
  if (!Array.isArray(v)) return null;
  const rows: { label: string; value: string }[] = [];
  for (const row of v) {
    if (
      typeof row === "object" &&
      row !== null &&
      !Array.isArray(row) &&
      typeof (row as Record<string, unknown>).label === "string" &&
      typeof (row as Record<string, unknown>).value === "string"
    ) {
      rows.push({
        label: (row as Record<string, unknown>).label as string,
        value: (row as Record<string, unknown>).value as string,
      });
    }
  }
  return rows.length > 0 ? rows : null;
}

async function toReports(rows: ReportRow[], userId: string): Promise<CalculationReport[]> {
  const ids = [...new Set(rows.flatMap((r) => [r.reporter_id, r.resolved_by]).filter(Boolean))] as string[];
  const names = new Map<string, string>();
  if (ids.length) {
    const { db } = await getDbContext();
    const { data: profiles } = await db.from("profiles").select("id, full_name").in("id", ids);
    for (const p of profiles ?? []) names.set(p.id, p.full_name ?? "A member");
  }
  return rows.map((r) => ({
    id: r.id,
    analysisId: r.analysis_id,
    analysisTitle: r.analysis_title,
    projectSlug: r.project_slug,
    analysisSlug: r.analysis_slug,
    reporterId: r.reporter_id,
    reporterName: names.get(r.reporter_id) ?? null,
    reason: r.reason as ReportReason,
    note: r.note,
    status: r.status as ReportStatus,
    resultKey: r.result_key,
    resultLabel: r.result_label,
    resultValue: typeof r.result_value === "number" ? r.result_value : null,
    resultUnit: typeof r.result_unit === "string" && r.result_unit ? r.result_unit : null,
    inputsDisplay: parseInputsDisplay(r.inputs_display),
    moduleKey: r.module_key,
    moduleVersion: r.module_version,
    engineVersion: r.engine_version,
    inputsSnapshot: r.inputs_snapshot ?? null,
    resolutionNote: r.resolution_note,
    resolvedAt: r.resolved_at,
    resolvedByName: r.resolved_by ? (names.get(r.resolved_by) ?? null) : null,
    createdAt: r.created_at,
    isMine: r.reporter_id === userId,
  }));
}

const SELECT_COLS =
  "id, analysis_id, analysis_title, project_slug, analysis_slug, reporter_id, reason, note, status, result_key, result_label, result_value, result_unit, module_key, module_version, engine_version, resolution_note, resolved_at, resolved_by, created_at";

/** The detail select: the list columns plus the stored inputs snapshot and
 *  the engine's display rows. Lists stay light without them. */
const SELECT_COLS_DETAIL = `${SELECT_COLS}, inputs_snapshot, inputs_display`;

export type ReportDetailAdmin = {
  report: CalculationReport;
  liveAnalysis: { url: string; title: string; results: ResultValue[] } | null;
  /** Where the reported analysis actually stands. "elsewhere" means the
   *  row exists but lives in a workspace this admin cannot open — it is
   *  NOT deleted, and the page must never say it is. Only "deleted"
   *  (no row at all) earns the deleted wording. */
  analysisState: "live" | "elsewhere" | "deleted";
  nextOpenId: string | null;
  /** The last stored re-run verdict, when one exists — the page shows it
   *  on fresh load instead of only the button. Null when no re-run has
   *  ever been stored (or the columns are not there yet). */
  lastReRun: StoredReportRerun | null;
};

/** Read the stored re-run for one report. Best-effort by design: the
 *  columns may not exist yet (migration pending), and a report without
 *  them simply shows the re-run button, exactly as before. A stored
 *  verdict with malformed rows reads as absent — never shown with
 *  numbers nobody can trust. */
export async function fetchStoredRerun(reportId: string): Promise<StoredReportRerun | null> {
  try {
    const { db } = await getDbContext();
    const { data, error } = await db
      .from("calculation_reports")
      .select("last_re_run_at, last_re_run_verdict, last_re_run_engine_version, last_re_run_module_version, last_re_run_values")
      .eq("id", reportId)
      .maybeSingle();
    if (error || !data) return null;
    return parseStoredRerunRow(data);
  } catch {
    return null;
  }
}

/** One report, with its inputs snapshot and the live analysis it concerns —
 *  global admins only. The live analysis is null when it has been deleted
 *  OR when it lives in a workspace this admin cannot open — the two are
 *  told apart by analysisState, which is checked against the row itself,
 *  not through the workspace-scoped lookup (that lookup returning null
 *  is what wrongly called a live analysis "deleted"). nextOpenId is the
 *  next open report in newest-first order after this one, so the admin
 *  can work through the queue without going back to the list. */
export async function fetchReportDetailAdmin(reportId: string): Promise<ReportDetailAdmin | null> {
  if (!(await isCallerGlobalAdmin())) return null;
  const { db, userId } = await getDbContext();
  const { data: row, error } = await db
    .from("calculation_reports")
    .select(SELECT_COLS_DETAIL)
    .eq("id", reportId)
    .maybeSingle();
  // A query error is a load failure, not "no such report" — swallowing it
  // turned transient faults into settings-report 404s. The non-admin null
  // above stays: that is authorization, not a load failure.
  if (error) throw new Error(`fetchReportDetailAdmin(${reportId}): ${error.message}`);
  // Zero rows: 404 only under a valid session — see the guard
  // (lib/db/null-guard.ts).
  if (!row) await guardNullResult();
  if (!row) return null;
  const [report] = await toReports([row as ReportRow], userId);
  if (!report) return null;

  let liveAnalysis: ReportDetailAdmin["liveAnalysis"] = null;
  if (report.projectSlug && report.analysisSlug) {
    try {
      const detail = await fetchAnalysisBySlug(report.projectSlug, report.analysisSlug);
      if (detail) {
        liveAnalysis = {
          url: `/projects/${detail.projectSlug}/analyses/${detail.analysisSlug}`,
          title: detail.example.title,
          results: detail.example.results,
        };
      }
    } catch {
      // A deleted or unreachable analysis leaves the snapshot as the record.
      liveAnalysis = null;
    }
  }

  // Does the analysis row itself still exist? Asked of the service-role
  // client (this function is admin-gated already) so a workspace the
  // admin cannot open does not read as a deletion. One id column only —
  // the snapshot on the report is the record, not the analysis row.
  let analysisState: ReportDetailAdmin["analysisState"] = "deleted";
  if (liveAnalysis) {
    analysisState = "live";
  } else {
    try {
      const admin = getAdminClient();
      const { data: exists } = await admin
        .from("analyses")
        .select("id")
        .eq("id", report.analysisId)
        .maybeSingle();
      analysisState = exists ? "elsewhere" : "deleted";
    } catch {
      // An unreadable existence check is not a deletion — say elsewhere
      // rather than claim a row is gone on no evidence.
      analysisState = "elsewhere";
    }
  }

  // Next open report in newest-first order: the first open report older
  // than this one; if there is none, wrap to the first open report newer
  // than this one.
  let nextOpenId: string | null = null;
  const { data: older } = await db
    .from("calculation_reports")
    .select("id")
    .eq("status", "open")
    .neq("id", report.id)
    .lt("created_at", report.createdAt)
    .order("created_at", { ascending: false })
    .limit(1);
  if (older?.[0]?.id) {
    nextOpenId = older[0].id as string;
  } else {
    const { data: newer } = await db
      .from("calculation_reports")
      .select("id")
      .eq("status", "open")
      .neq("id", report.id)
      .gt("created_at", report.createdAt)
      .order("created_at", { ascending: true })
      .limit(1);
    nextOpenId = (newer?.[0]?.id as string | undefined) ?? null;
  }

  return { report, liveAnalysis, analysisState, nextOpenId, lastReRun: await fetchStoredRerun(reportId) };
}

/** One report, as its REPORTER sees it — the read side of the link on
 *  the analysis-page report card (user, 2026-12-04: a reporter could
 *  not click through to their own report).
 *
 *  Read-only by construction: the row comes through the caller's own
 *  session, so RLS (reporter-own read) only ever returns their own
 *  reports, and the reporter_id check below is the second gate —
 *  anything else reads as absent and the page sends the caller back
 *  to /settings. The shape is the admin detail's, so the same component
 *  renders it with its admin-only parts (re-run button, resolve form,
 *  next-open queue link) hidden. The stored re-run verdict IS shown:
 *  it is the admin's finding on the reporter's own report. The live
 *  analysis resolves through the reporter's own workspace access; when
 *  it does not, the state is "elsewhere" — the reporter cannot tell a
 *  deletion from a move, and the page must never claim a deletion on no
 *  evidence. */
export async function fetchReportDetailForReporter(
  reportId: string,
): Promise<ReportDetailAdmin | null> {
  const { db, userId } = await getDbContext();
  const { data: row, error } = await db
    .from("calculation_reports")
    .select(SELECT_COLS_DETAIL)
    .eq("id", reportId)
    .maybeSingle();
  if (error) throw new Error(`fetchReportDetailForReporter(${reportId}): ${error.message}`);
  if (!row) await guardNullResult();
  if (!row) return null;
  const [report] = await toReports([row as ReportRow], userId);
  if (!report || !report.isMine) return null;

  let liveAnalysis: ReportDetailAdmin["liveAnalysis"] = null;
  if (report.projectSlug && report.analysisSlug) {
    try {
      const detail = await fetchAnalysisBySlug(report.projectSlug, report.analysisSlug);
      if (detail) {
        liveAnalysis = {
          url: `/projects/${detail.projectSlug}/analyses/${detail.analysisSlug}`,
          title: detail.example.title,
          results: detail.example.results,
        };
      }
    } catch {
      liveAnalysis = null;
    }
  }

  return {
    report,
    liveAnalysis,
    analysisState: liveAnalysis ? "live" : "elsewhere",
    nextOpenId: null,
    lastReRun: await fetchStoredRerun(reportId),
  };
}

/**
 * Re-run the reported calculation through the sandboxed engine and compare
 * the fresh headline results against the report's OWN stored result — the
 * value the reporter saw at filing time. Admin only. Never the LLM — the
 * engine is the only thing that computes.
 *
 * A completed comparison is written back to the report row (last_re_run_*)
 * through the admin's own session, under the existing admin-update RLS
 * policy — no RLS change, no service role. The calculation itself is
 * never edited; only the record of the check is stored, so a fresh load
 * shows the verdict instead of only the button. A re-run that never ran
 * (engine unavailable, no stored inputs) stores nothing and never
 * overwrites a previous verdict; a persist failure never fails the
 * re-run — the fresh result is still returned in-session.
 *
 * The comparison deliberately never re-reads the live analysis: the
 * analysis may live in another workspace (invisible to this admin) or be
 * deleted, and neither changes what the reporter saw. When the report
 * carries no stored result (filed before values were captured, or filed
 * against the whole calculation), the verdict is "no-comparison" — the
 * fresh numbers are shown, nothing is judged, and no row is ever badged
 * "Differs" against a blank Reported column.
 */
export async function rerunReportCalculation(
  reportId: string,
): Promise<ReportRerun | { ok: false; error: string }> {
  if (!(await isCallerGlobalAdmin())) {
    return { ok: false, error: "Only an admin can re-run a reported calculation." };
  }
  const { db, userId } = await getDbContext();
  const { data: row, error } = await db
    .from("calculation_reports")
    .select(SELECT_COLS_DETAIL)
    .eq("id", reportId)
    .maybeSingle();
  if (error || !row) return { ok: false, error: "That report no longer exists." };
  const [report] = await toReports([row as ReportRow], userId);
  if (!report) return { ok: false, error: "That report no longer exists." };

  const ranAt = new Date().toISOString();
  const base = {
    engineVersion: null as string | null,
    freshModuleVersion: null as string | null,
    moduleChanged: false,
    engineChanged: false,
    ranAt,
  };
  const inputs = report.inputsSnapshot;
  if (!inputs || typeof inputs !== "object" || Array.isArray(inputs)) {
    return {
      ...base,
      outcome: "no-inputs",
      checks: [],
      message:
        "This report has no stored inputs to re-run — it was filed before inputs were snapshotted.",
    };
  }

  const outcome = await runComputeInputs({
    moduleKey: report.moduleKey,
    inputs: inputs as Record<string, unknown>,
    inputsSummary: summarizeInputs(inputs as Record<string, unknown>),
  });
  if (outcome.source !== "engine" || !outcome.example) {
    return {
      ...base,
      outcome: "engine-unavailable",
      checks: [],
      message:
        outcome.unavailable?.message ?? "The compute engine could not be reached, so nothing was re-run.",
    };
  }

  const fresh = outcome.example;
  const freshModuleVersion = fresh.provenance.moduleVersion ?? null;
  const engineVersion = outcome.engineVersion ?? null;
  const moduleChanged =
    freshModuleVersion !== null && report.moduleVersion !== null
      ? freshModuleVersion !== report.moduleVersion
      : false;
  const engineChanged =
    engineVersion !== null && report.engineVersion !== null ? engineVersion !== report.engineVersion : false;

  // The stored flagged result is the comparison baseline. A null value
  // means the report never captured one — judge nothing, say so plainly.
  const stored =
    report.resultKey && report.resultValue !== null
      ? {
          key: report.resultKey,
          label: report.resultLabel ?? report.resultKey,
          unit: report.resultUnit ?? "",
          value: report.resultValue,
        }
      : null;
  const { outcome: verdict, checks } = compareAgainstStoredResult(stored, fresh.results);

  // Record the check on the report row so a fresh load shows the verdict.
  // Best-effort: a persist failure (e.g. the columns are not there yet)
  // never fails the re-run itself — the fresh result below is still
  // returned in-session.
  if (shouldPersistRerunOutcome(verdict)) {
    try {
      const storedVerdict = storedVerdictForOutcome(verdict);
      const { error: saveError } = await db
        .from("calculation_reports")
        .update({
          last_re_run_at: ranAt,
          last_re_run_verdict: storedVerdict,
          last_re_run_engine_version: engineVersion,
          last_re_run_module_version: freshModuleVersion,
          last_re_run_values: checks as unknown as Json,
          updated_at: new Date().toISOString(),
        })
        .eq("id", reportId);
      if (saveError) {
        console.error(`rerunReportCalculation(${reportId}): could not store verdict: ${saveError.message}`);
      }
    } catch (e) {
      console.error(
        `rerunReportCalculation(${reportId}): could not store verdict: ${e instanceof Error ? e.message : String(e)}`,
      );
    }
  }

  return {
    ...base,
    outcome: verdict,
    checks,
    engineVersion,
    freshModuleVersion,
    moduleChanged,
    engineChanged,
    message: rerunVerdictMessage(verdict),
  };
}

/** File a report on a saved analysis. The analysis must be one the reporter can see. */
export async function fileCalculationReport(input: {
  analysisId: string;
  projectSlug: string;
  analysisSlug: string;
  reason: string;
  note?: string | null;
  resultKey?: string | null;
  resultLabel?: string | null;
  /** Numeric value + unit of the flagged result line, exactly as shown on
   *  the analysis page — the admin's re-run compares against this. */
  resultValue?: number | null;
  resultUnit?: string | null;
  /** The engine's own input rows ({label, value} with units) as shown on
   *  the analysis page — display only, never a re-run input. */
  inputsDisplay?: { label: string; value: string }[] | null;
  moduleKey: string;
  moduleVersion?: string | null;
  engineVersion?: string | null;
  analysisTitle: string;
  inputPayload?: Json | null;
}): Promise<{ ok: true; report: CalculationReport } | { ok: false; error: string }> {
  const { db, userId, workspaceId } = await getDbContext();
  if (!REPORT_REASONS.includes(input.reason as ReportReason)) {
    return { ok: false, error: "Pick what is wrong with the calculation." };
  }
  const note = (input.note ?? "").trim();
  if (note.length > MAX_NOTE) {
    return { ok: false, error: `Notes are capped at ${MAX_NOTE} characters.` };
  }
  if (!input.moduleKey.trim() || !input.analysisTitle.trim()) {
    return { ok: false, error: "That calculation no longer exists." };
  }
  // The analysis must exist and be visible to the reporter — resolve it
  // first (also the access check: an unresolvable analysis is not one
  // you can see).
  const target = await resolveCommentTarget({ targetType: "analysis", targetId: input.analysisId });
  if (!target?.projectId) return { ok: false, error: "That calculation no longer exists." };
  const role = await myProjectRole(db, userId, target.projectId);
  if (!role) return { ok: false, error: "You do not have access to this project." };
  const { data, error } = await db
    .from("calculation_reports")
    .insert({
      workspace_id: target.workspaceId ?? workspaceId,
      project_id: target.projectId,
      analysis_id: input.analysisId,
      project_slug: input.projectSlug,
      analysis_slug: input.analysisSlug,
      reporter_id: userId,
      reason: input.reason,
      note,
      status: "open",
      result_key: input.resultKey ?? null,
      result_label: input.resultLabel ?? null,
      result_value: typeof input.resultValue === "number" && Number.isFinite(input.resultValue) ? input.resultValue : null,
      result_unit:
        typeof input.resultValue === "number" && Number.isFinite(input.resultValue) && input.resultUnit
          ? input.resultUnit
          : null,
      inputs_display:
        input.inputsDisplay && input.inputsDisplay.length > 0
          ? (input.inputsDisplay as unknown as Json)
          : null,
      module_key: input.moduleKey,
      module_version: input.moduleVersion ?? null,
      engine_version: input.engineVersion ?? null,
      analysis_title: input.analysisTitle,
      inputs_snapshot: input.inputPayload ?? null,
    })
    .select("id")
    .single();
  if (error) {
    // 42P01 = table missing (migration not applied yet): say so plainly.
    if ((error as { code?: string }).code === "42P01") {
      return { ok: false, error: "Reporting needs the pending database update first." };
    }
    return { ok: false, error: error.message ?? "Could not save the report." };
  }
  if (!data) return { ok: false, error: "Could not save the report." };
  return {
    ok: true,
    report: {
      id: data.id,
      analysisId: input.analysisId,
      analysisTitle: input.analysisTitle,
      projectSlug: input.projectSlug,
      analysisSlug: input.analysisSlug,
      reporterId: userId,
      reporterName: await fetchDisplayName(userId),
      reason: input.reason as ReportReason,
      note,
      status: "open",
      resultKey: input.resultKey ?? null,
      resultLabel: input.resultLabel ?? null,
      resultValue: typeof input.resultValue === "number" && Number.isFinite(input.resultValue) ? input.resultValue : null,
      resultUnit:
        typeof input.resultValue === "number" && Number.isFinite(input.resultValue) && input.resultUnit
          ? input.resultUnit
          : null,
      inputsDisplay: input.inputsDisplay && input.inputsDisplay.length > 0 ? input.inputsDisplay : null,
      moduleKey: input.moduleKey,
      moduleVersion: input.moduleVersion ?? null,
      engineVersion: input.engineVersion ?? null,
      inputsSnapshot: input.inputPayload ?? null,
      resolutionNote: null,
      resolvedAt: null,
      resolvedByName: null,
      createdAt: new Date().toISOString(),
      isMine: true,
    },
  };
}

/** Reports visible on one analysis (the reporter's own, plus all of them for an admin). */
export async function fetchReportsForAnalysis(analysisId: string): Promise<CalculationReport[]> {
  const { db, userId } = await getDbContext();
  const { data, error } = await db
    .from("calculation_reports")
    .select(SELECT_COLS)
    .eq("analysis_id", analysisId)
    .order("created_at", { ascending: true });
  if (error || !data) return [];
  return toReports(data as ReportRow[], userId);
}

/** The caller's own reports, newest first. */
export async function fetchMyReports(): Promise<CalculationReport[]> {
  const { db, userId } = await getDbContext();
  const { data, error } = await db
    .from("calculation_reports")
    .select(SELECT_COLS)
    .eq("reporter_id", userId)
    .order("created_at", { ascending: false })
    .limit(50);
  if (error || !data) return [];
  return toReports(data as ReportRow[], userId);
}

/** All reports, newest first — global admins only. */
export async function fetchReportsAdmin(status?: ReportStatus): Promise<CalculationReport[]> {
  if (!(await isCallerGlobalAdmin())) return [];
  const { db, userId } = await getDbContext();
  let query = db.from("calculation_reports").select(SELECT_COLS).order("created_at", { ascending: false }).limit(100);
  if (status && REPORT_STATUSES.includes(status)) query = query.eq("status", status);
  const { data, error } = await query;
  if (error || !data) return [];
  return toReports(data as ReportRow[], userId);
}

/**
 * One page of the admin reports list, with per-status counts for the filter
 * chips — global admins only. List rows stay light (SELECT_COLS only, no
 * inputs_snapshot). The search matches the analysis title or module key,
 * or a reporter by name; the counts apply the same search filter, so the
 * chips never lie about a filtered view.
 */
export async function fetchReportsAdminPage(input: {
  status?: ReportStatus | "all";
  search?: string;
  page?: number;
  pageSize?: number;
}): Promise<AdminReportsPage> {
  const pageSize = Math.min(50, Math.max(1, input.pageSize ?? 20));
  const page = Math.max(1, input.page ?? 1);
  const empty: AdminReportsPage = {
    reports: [],
    total: 0,
    counts: { all: 0, open: 0, investigating: 0, resolved: 0 },
    page,
    pageSize,
    totalPages: 1,
  };
  if (!(await isCallerGlobalAdmin())) return empty;
  const status =
    input.status && REPORT_STATUSES.includes(input.status as ReportStatus)
      ? (input.status as ReportStatus)
      : "all";
  const search = (input.search ?? "").trim();
  const { db, userId } = await getDbContext();

  // Shared search filter, built once and applied to the page query and to
  // every count query alike: title or module match, or a reporter whose
  // name matches (profiles looked up first, capped at 50).
  let orFilter: string | null = null;
  if (search) {
    const escaped = escapeIlike(search);
    const parts = [`analysis_title.ilike.%${escaped}%`, `module_key.ilike.%${escaped}%`];
    const { data: profiles } = await db
      .from("profiles")
      .select("id")
      .ilike("full_name", `%${escaped}%`)
      .limit(50);
    const ids = (profiles ?? []).map((p) => p.id as string).filter(Boolean);
    if (ids.length) parts.push(`reporter_id.in.(${ids.join(",")})`);
    orFilter = parts.join(",");
  }

  const countFor = async (s: ReportStatus | "all"): Promise<number> => {
    let q = db.from("calculation_reports").select("id", { count: "exact", head: true });
    if (s !== "all") q = q.eq("status", s);
    if (orFilter) q = q.or(orFilter);
    const { count } = await q;
    return count ?? 0;
  };
  const [open, investigating, resolved] = await Promise.all([
    countFor("open"),
    countFor("investigating"),
    countFor("resolved"),
  ]);
  const counts = { all: open + investigating + resolved, open, investigating, resolved };

  let pageQuery = db
    .from("calculation_reports")
    .select(SELECT_COLS, { count: "exact" })
    .order("created_at", { ascending: false })
    .range((page - 1) * pageSize, page * pageSize - 1);
  if (status !== "all") pageQuery = pageQuery.eq("status", status);
  if (orFilter) pageQuery = pageQuery.or(orFilter);
  const { data, count, error } = await pageQuery;
  const total = count ?? 0;
  if (error || !data) {
    return { ...empty, counts, total, totalPages: adminReportsPageMath(total, pageSize).totalPages };
  }
  return {
    reports: await toReports(data as ReportRow[], userId),
    total,
    counts,
    page,
    pageSize,
    totalPages: adminReportsPageMath(total, pageSize).totalPages,
  };
}

/** Move a report between open / investigating / resolved, with a resolution note. Admin only. */
export async function resolveCalculationReport(
  reportId: string,
  status: ReportStatus,
  resolutionNote?: string | null,
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!REPORT_STATUSES.includes(status)) return { ok: false, error: "Pick a valid status." };
  const note = (resolutionNote ?? "").trim();
  if (note.length > MAX_NOTE) {
    return { ok: false, error: `Resolution notes are capped at ${MAX_NOTE} characters.` };
  }
  if (!(await isCallerGlobalAdmin())) {
    return { ok: false, error: "Only an admin can review calculation reports." };
  }
  const { db, userId } = await getDbContext();
  const { data: row, error: readError } = await db
    .from("calculation_reports")
    .select("id")
    .eq("id", reportId)
    .maybeSingle();
  if (readError || !row) return { ok: false, error: "That report no longer exists." };
  const resolved = status === "resolved";
  const { error } = await db
    .from("calculation_reports")
    .update({
      status,
      resolution_note: note || null,
      resolved_at: resolved ? new Date().toISOString() : null,
      resolved_by: resolved ? userId : null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", reportId);
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}
