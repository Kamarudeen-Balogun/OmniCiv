"use server";

import { revalidatePath } from "next/cache";
import {
  updatePracticeCategory,
  updateProfile,
  type UpdatePracticeCategoryResult,
  type UpdateProfileInput,
  type UpdateProfileResult,
} from "@/lib/db/profile";
import type { PracticeCategoryId } from "@/lib/data/practice-categories";
import { updateWorkspaceBranding } from "@/lib/db/branding";
import type { ReportBranding } from "@/components/compute/report-doc";
import {
  inviteMember,
  revokeInvite,
  removeMember,
  changeMemberRole,
} from "@/lib/db/members";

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

// --- Workspace members ---------------------------------------------------

/**
 * Invite a person to this workspace by email. Owner/admin only (the server
 * re-checks). The invite link is returned so it can be copied when mail
 * cannot be delivered — mail is best-effort and never blocks the invite.
 */
export async function inviteMemberAction(input: { email: string; role: "member" | "admin" }) {
  const res = await inviteMember(input);
  if (res.ok) revalidatePath("/settings");
  return res;
}

/** Revoke a pending invite (owner/admin only). */
export async function revokeInviteAction(inviteId: string) {
  const res = await revokeInvite(inviteId);
  if (res.ok) revalidatePath("/settings");
  return res;
}

/** Remove a member from the workspace (owner/admin only; never yourself, never the last owner). */
export async function removeMemberAction(userId: string) {
  const res = await removeMember(userId);
  if (res.ok) revalidatePath("/settings");
  return res;
}

/** Change a member's role between member and admin (owner only; never yourself, never the last owner demoted). Owner transfer is not a role change — there is no self-service path for it yet. */
export async function changeMemberRoleAction(userId: string, role: "member" | "admin") {
  const res = await changeMemberRole({ targetUserId: userId, role });
  if (res.ok) revalidatePath("/settings");
  return res;
}
