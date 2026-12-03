"use server";

import { revalidatePath } from "next/cache";
import {
  updatePracticeCategory,
  updateProfile,
  updateUnitPreferences,
  type UpdatePracticeCategoryResult,
  type UpdateProfileInput,
  type UpdateProfileResult,
  type UpdateUnitPreferencesResult,
} from "@/lib/db/profile";
import type { PracticeCategoryId } from "@/lib/data/practice-categories";
import type { UnitPreferences } from "@/lib/units";
import { updateWorkspaceBranding } from "@/lib/db/branding";
import type { ReportBranding } from "@/components/compute/report-doc";
import {
  markDonationRefunded,
  recordDonation,
  type RecordDonationInput,
  type RecordDonationResult,
} from "@/lib/db/donations";
import {
  fetchReportsAdminPage,
  REPORT_STATUSES,
  rerunReportCalculation,
  resolveCalculationReport,
  type AdminReportsPage,
  type ReportRerun,
  type ReportStatus,
} from "@/lib/db/calculation-reports";

/**
 * Save the current user's display name from the Settings → Profile card. The
 * name is shown across the shell (top bar, sidebar, More), so we revalidate the
 * whole (app) layout to refresh those at once.
 */
export async function updateProfileAction(input: UpdateProfileInput): Promise<UpdateProfileResult> {
  const res = await updateProfile(input);
  if (res.ok) {
    revalidatePath("/", "layout");
  }
  return res;
}

/**
 * Save the practice category (region/standards pack) from the Settings →
 * Practice category card or the dashboard checklist. The choice only
 * highlights matching methods in the catalog, so revalidating the (app)
 * layout is enough for the catalog page to pick it up on its next visit.
 */
export async function updatePracticeCategoryAction(
  category: PracticeCategoryId | null,
): Promise<UpdatePracticeCategoryResult> {
  const res = await updatePracticeCategory(category);
  if (res.ok) {
    revalidatePath("/", "layout");
  }
  return res;
}

/**
 * Save the unit preferences (system + per-quantity defaults) from the
 * Settings → Units card. Display only — results and report documents are
 * re-expressed in these units; nothing recomputes. Revalidating the (app)
 * layout is enough for result and report pages to pick them up on next
 * visit.
 */
export async function updateUnitPreferencesAction(
  preferences: UnitPreferences,
): Promise<UpdateUnitPreferencesResult> {
  const res = await updateUnitPreferences(preferences);
  if (res.ok) {
    revalidatePath("/", "layout");
  }
  return res;
}

/**
 * Save workspace report branding from the Settings → Report branding card.
 * Presentation metadata only — it decorates report covers/exports and never
 * touches a computed value. Returns the sanitized branding actually stored so
 * the card can reflect exactly what reports will show. Report detail pages are
 * `force-dynamic`, so they pick up new branding on next view; we revalidate
 * Settings so a reload shows the saved state.
 */
export async function updateWorkspaceBrandingAction(
  input: ReportBranding,
): Promise<{ ok: true; branding: ReportBranding } | { ok: false; error: string }> {
  const res = await updateWorkspaceBranding(input);
  if (res.ok) revalidatePath("/settings");
  return res;
}

// --- Project members -----------------------------------------------------
// Sharing moved to the project page (People section, actions in
// app/(app)/projects/[slug]/actions.ts). The workspace is just the account
// container now — there are no workspace members or invites to manage here.

// --- Donations ------------------------------------------------------------
// Record a gift the owner has received, so /donate shows a real total and
// wall. Admin only (checked in the lib). Revalidates /donate too, so the
// public page picks the new row up on its next view.
export async function recordDonationAction(
  input: RecordDonationInput,
): Promise<RecordDonationResult> {
  const res = await recordDonation(input);
  if (res.ok) {
    revalidatePath("/settings");
    revalidatePath("/donate");
  }
  return res;
}

export async function markDonationRefundedAction(
  id: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const res = await markDonationRefunded(id);
  if (res.ok) {
    revalidatePath("/settings");
    revalidatePath("/donate");
  }
  return res;
}

/**
 * Move a calculation report between open / investigating / resolved, with
 * a resolution note the reporter can read. Admin only — the lib re-checks.
 */
export async function resolveCalculationReportAction(
  reportId: string,
  status: ReportStatus,
  resolutionNote?: string | null,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const res = await resolveCalculationReport(reportId, status, resolutionNote);
  if (res.ok) revalidatePath("/settings");
  return res;
}

/**
 * Re-run a reported calculation through the sandboxed engine and compare
 * it against the stored originals. Admin only — the lib re-checks. Nothing
 * is written, so there is nothing to revalidate.
 */
export async function rerunCalculationReportAction(
  reportId: string,
): Promise<ReportRerun | { ok: false; error: string }> {
  return rerunReportCalculation(reportId);
}

/**
 * One page of the admin reports list (status filter, search, pagination).
 * Admin only — the lib returns an empty page otherwise. Read-only, so no
 * revalidation. An invalid status falls back to "all".
 */
export async function listCalculationReportsAction(input: {
  status?: string;
  search?: string;
  page?: number;
}): Promise<AdminReportsPage> {
  const status =
    input.status && REPORT_STATUSES.includes(input.status as ReportStatus)
      ? (input.status as ReportStatus)
      : "all";
  return fetchReportsAdminPage({ status, search: input.search, page: input.page });
}
