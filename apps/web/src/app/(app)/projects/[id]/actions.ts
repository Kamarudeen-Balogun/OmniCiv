"use server";

import { revalidatePath } from "next/cache";
import {
  changeProjectMemberRole,
  inviteToProject,
  removeProjectMember,
  revokeProjectInvite,
  type ProjectMemberRole,
} from "@/lib/db/project-members";

/**
 * Project People actions (project overview → People section). Only the
 * project owner can invite, remove or change roles — the server re-checks
 * on every call. Revalidating the project page refreshes the member list.
 */
export async function inviteProjectMemberAction(input: {
  projectSlug: string;
  email: string;
  role: ProjectMemberRole;
}) {
  const res = await inviteToProject(input);
  if (res.ok) revalidatePath(`/projects/${input.projectSlug}`);
  return res;
}

export async function revokeProjectInviteAction(input: {
  projectSlug: string;
  inviteId: string;
}) {
  const res = await revokeProjectInvite(input);
  if (res.ok) revalidatePath(`/projects/${input.projectSlug}`);
  return res;
}

export async function removeProjectMemberAction(input: {
  projectSlug: string;
  targetUserId: string;
}) {
  const res = await removeProjectMember(input);
  if (res.ok) revalidatePath(`/projects/${input.projectSlug}`);
  return res;
}

export async function changeProjectMemberRoleAction(input: {
  projectSlug: string;
  targetUserId: string;
  role: ProjectMemberRole;
}) {
  const res = await changeProjectMemberRole(input);
  if (res.ok) revalidatePath(`/projects/${input.projectSlug}`);
  return res;
}
