"use server";

import { revalidatePath } from "next/cache";
import { updateProfile, type UpdateProfileInput, type UpdateProfileResult } from "@/lib/db/profile";
import { updateWorkspaceBranding } from "@/lib/db/branding";
import type { ReportBranding } from "@/components/compute/report-doc";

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
