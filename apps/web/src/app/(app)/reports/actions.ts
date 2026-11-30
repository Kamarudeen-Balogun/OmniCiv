"use server";

import { revalidatePath } from "next/cache";
import {
  createReport,
  createReportFromAnalysis,
  createCombinedReport,
  addAnalysisSection,
  addAnalysisSections,
  renameReport,
  setReportTemplate,
  removeReportSection,
  deleteReport,
  listProjectReports,
  createShareLink,
  revokeShareLink,
  submitReportForReview,
  markReportReviewed,
  approveReport,
  sendReportBack,
  reopenReport,
  type ReportWriteResult,
  type SectionWriteResult,
  type BatchSectionWriteResult,
  type SimpleWriteResult,
  type ShareLinkResult,
} from "@/lib/db/reports";
import type { ReportTemplateKey } from "@/components/compute/report-doc";

/**
 * Server-action wrappers for the Reports layer — the client entry points behind
 * "Add to report", "Compile report", the report picker and the detail-page
 * controls. Each write revalidates every surface that reads reports so a new
 * report or section appears immediately (workspace reports list, the project
 * overview + its reports tab, and the report detail route itself).
 *
 * Same contract as the analyses actions: the browser sends only slugs + names;
 * all resolution, scoping and truth live server-side in `lib/db/reports.ts`.
 */

/** Revalidate the surfaces affected by creating/deleting a whole report. */
function revalidateReportLists(projectSlug: string): void {
  revalidatePath("/reports");
  revalidatePath("/projects");
  revalidatePath(`/projects/${projectSlug}`);
  revalidatePath(`/projects/${projectSlug}/reports`);
}

export async function createReportAction(input: {
  projectSlug: string;
  title: string;
}): Promise<ReportWriteResult> {
  const res = await createReport(input);
  if (res.ok) revalidateReportLists(res.projectSlug);
  return res;
}

export async function createReportFromAnalysisAction(input: {
  projectSlug: string;
  analysisSlug: string;
  title?: string;
}): Promise<ReportWriteResult> {
  const res = await createReportFromAnalysis(input);
  if (res.ok) {
    revalidateReportLists(res.projectSlug);
    revalidatePath(`/projects/${res.projectSlug}/reports/${res.reportSlug}`);
  }
  return res;
}

export async function createCombinedReportAction(input: {
  projectSlug: string;
  title?: string;
}): Promise<ReportWriteResult> {
  const res = await createCombinedReport(input);
  if (res.ok) {
    revalidateReportLists(res.projectSlug);
    revalidatePath(`/projects/${res.projectSlug}/reports/${res.reportSlug}`);
  }
  return res;
}

export async function addAnalysisSectionAction(input: {
  projectSlug: string;
  reportSlug: string;
  analysisSlug: string;
  label?: string;
}): Promise<SectionWriteResult> {
  const res = await addAnalysisSection(input);
  if (res.ok) {
    revalidatePath(`/projects/${input.projectSlug}/reports`);
    revalidatePath(`/projects/${input.projectSlug}/reports/${input.reportSlug}`);
  }
  return res;
}

/** Batch-add several analyses to a report in one write (the "select all / add
 *  selected" path). Same revalidation as the single add; returns added/skipped
 *  counts so the client can show an honest confirmation. */
export async function addAnalysisSectionsAction(input: {
  projectSlug: string;
  reportSlug: string;
  analysisSlugs: string[];
}): Promise<BatchSectionWriteResult> {
  const res = await addAnalysisSections(input);
  if (res.ok) {
    revalidatePath(`/projects/${input.projectSlug}/reports`);
    revalidatePath(`/projects/${input.projectSlug}/reports/${input.reportSlug}`);
  }
  return res;
}

export async function renameReportAction(input: {
  projectSlug: string;
  reportSlug: string;
  title: string;
}): Promise<SimpleWriteResult> {
  const res = await renameReport(input);
  if (res.ok) {
    revalidateReportLists(input.projectSlug);
    revalidatePath(`/projects/${input.projectSlug}/reports/${input.reportSlug}`);
  }
  return res;
}

export async function removeReportSectionAction(input: {
  projectSlug: string;
  reportSlug: string;
  sectionId: string;
}): Promise<SimpleWriteResult> {
  const res = await removeReportSection(input);
  if (res.ok) {
    revalidatePath(`/projects/${input.projectSlug}/reports`);
    revalidatePath(`/projects/${input.projectSlug}/reports/${input.reportSlug}`);
  }
  return res;
}

/** Switch a report's presentation template (Standard / Formal / Compact). Layout
 *  only — the detail route re-reads with the new template applied to the cover. */
export async function setReportTemplateAction(input: {
  projectSlug: string;
  reportSlug: string;
  templateKey: ReportTemplateKey;
}): Promise<SimpleWriteResult> {
  const res = await setReportTemplate(input);
  if (res.ok) revalidatePath(`/projects/${input.projectSlug}/reports/${input.reportSlug}`);
  return res;
}

/** Reports in a project — for the "add to existing report" picker. */
export async function listProjectReportsAction(
  projectSlug: string,
): Promise<{ slug: string; title: string; sections: number }[]> {
  return listProjectReports(projectSlug);
}

/** Publish a report to an unguessable read-only link (or return the existing one).
 *  Revalidates the detail route so the share panel reflects the live token. */
export async function createShareLinkAction(input: {
  projectSlug: string;
  reportSlug: string;
}): Promise<ShareLinkResult> {
  const res = await createShareLink(input);
  if (res.ok) revalidatePath(`/projects/${input.projectSlug}/reports/${input.reportSlug}`);
  return res;
}

/** Revoke a report's share link — the public URL 404s immediately after. */
export async function revokeShareLinkAction(input: {
  projectSlug: string;
  reportSlug: string;
}): Promise<SimpleWriteResult> {
  const res = await revokeShareLink(input);
  if (res.ok) revalidatePath(`/projects/${input.projectSlug}/reports/${input.reportSlug}`);
  return res;
}

/** Delete a whole report. The detail page navigates back to the project's
 *  reports list on success; revalidate every surface that counts reports. */
export async function deleteReportAction(input: {
  projectSlug: string;
  reportSlug: string;
}): Promise<SimpleWriteResult> {
  const res = await deleteReport(input);
  if (res.ok) revalidateReportLists(input.projectSlug);
  return res;
}

/** ── Sign-off workflow ───────────────────────────────────────────────
 *  Each step revalidates the detail route so the sign-off card reflects the
 *  new state immediately. The audit entry is written inside the layer
 *  function, next to the status change it records. */

/** Draft → In review. */
export async function submitReportForReviewAction(input: {
  projectSlug: string;
  reportSlug: string;
}): Promise<SimpleWriteResult> {
  const res = await submitReportForReview(input);
  if (res.ok) revalidatePath(`/projects/${input.projectSlug}/reports/${input.reportSlug}`);
  return res;
}

/** In review → reviewed (stays In review until approved). */
export async function markReportReviewedAction(input: {
  projectSlug: string;
  reportSlug: string;
}): Promise<SimpleWriteResult> {
  const res = await markReportReviewed(input);
  if (res.ok) revalidatePath(`/projects/${input.projectSlug}/reports/${input.reportSlug}`);
  return res;
}

/** In review → Final (approved). Requires a recorded review first. */
export async function approveReportAction(input: {
  projectSlug: string;
  reportSlug: string;
}): Promise<SimpleWriteResult> {
  const res = await approveReport(input);
  if (res.ok) revalidatePath(`/projects/${input.projectSlug}/reports/${input.reportSlug}`);
  return res;
}

/** In review → Draft, review cleared. */
export async function sendReportBackAction(input: {
  projectSlug: string;
  reportSlug: string;
}): Promise<SimpleWriteResult> {
  const res = await sendReportBack(input);
  if (res.ok) revalidatePath(`/projects/${input.projectSlug}/reports/${input.reportSlug}`);
  return res;
}

/** Final → Draft, all sign-off cleared — a fresh review round. */
export async function reopenReportAction(input: {
  projectSlug: string;
  reportSlug: string;
}): Promise<SimpleWriteResult> {
  const res = await reopenReport(input);
  if (res.ok) revalidatePath(`/projects/${input.projectSlug}/reports/${input.reportSlug}`);
  return res;
}
