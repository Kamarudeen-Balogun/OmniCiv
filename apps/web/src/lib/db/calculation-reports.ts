import "server-only";

import { getDbContext } from "@/lib/db/context";
import { myProjectRole } from "@/lib/db/project-access";
import { fetchDisplayName, resolveCommentTarget } from "@/lib/db/notifications";
import type { Json } from "@/lib/db/database.types";
import {
  REPORT_REASONS,
  REPORT_STATUSES,
  type CalculationReport,
  type ReportReason,
  type ReportStatus,
} from "@/lib/calculation-reports";

export type { CalculationReport, ReportReason, ReportStatus } from "@/lib/calculation-reports";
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
  module_key: string;
  module_version: string | null;
  engine_version: string | null;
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
    moduleKey: r.module_key,
    moduleVersion: r.module_version,
    engineVersion: r.engine_version,
    resolutionNote: r.resolution_note,
    resolvedAt: r.resolved_at,
    resolvedByName: r.resolved_by ? (names.get(r.resolved_by) ?? null) : null,
    createdAt: r.created_at,
    isMine: r.reporter_id === userId,
  }));
}

const SELECT_COLS =
  "id, analysis_id, analysis_title, project_slug, analysis_slug, reporter_id, reason, note, status, result_key, result_label, module_key, module_version, engine_version, resolution_note, resolved_at, resolved_by, created_at";

/** File a report on a saved analysis. The analysis must be one the reporter can see. */
export async function fileCalculationReport(input: {
  analysisId: string;
  projectSlug: string;
  analysisSlug: string;
  reason: string;
  note?: string | null;
  resultKey?: string | null;
  resultLabel?: string | null;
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
      moduleKey: input.moduleKey,
      moduleVersion: input.moduleVersion ?? null,
      engineVersion: input.engineVersion ?? null,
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
