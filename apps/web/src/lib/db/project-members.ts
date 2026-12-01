import "server-only";

import { randomBytes } from "crypto";
import { getAdminClient } from "@/lib/supabase/admin";
import { getDbContext } from "@/lib/db/context";
import { emitWebhookEvent } from "@/lib/webhooks/deliver";
import { projectUrl } from "@/lib/webhooks/events";
import { publicAppUrl } from "@/lib/app-url";
import { sendMail } from "@/lib/mail/resend";
import { brandedMail, mailParagraph } from "@/lib/mail/templates";
import {
  notifyMembers,
  fetchProjectMemberList,
  fetchDisplayName,
} from "@/lib/db/notifications";
import {
  myProjectRole,
  resolveAccessibleProjectId,
  type ProjectRole,
} from "@/lib/db/project-access";

/**
 * Project members + invites — per-project sharing since the 2026-12-01
 * rework. The workspace is only the account container; each project has
 * its own people list.
 *
 * Roles:
 *   owner  — the workspace owner / project creator. Invites, removes,
 *            changes roles. (Not a project_members row — read from the
 *            workspace + project creator.)
 *   editor — edits inputs, runs analyses, creates/edits reports, reviews.
 *   viewer — sees the project and comments.
 *
 * An invite is an unguessable token link, valid 7 days; accepting it
 * creates the project membership with the invited role. The invite email
 * is best-effort via Resend and branded like the auth mail — when no
 * RESEND_API_KEY is configured the inviter gets the link to share instead,
 * and the invite still works.
 *
 * Graceful degradation: when the project_members / project_invites tables
 * do not exist yet (migration not applied), reads return empty lists with
 * sharingReady false and writes fail with the honest error — the rest of
 * the site is unaffected.
 */

export type ProjectMemberRole = "viewer" | "editor";

export type ProjectMember = {
  userId: string;
  name: string | null;
  email: string | null;
  role: ProjectRole;
  joinedAt: string;
  isYou: boolean;
};

export type ProjectInvite = {
  id: string;
  email: string;
  role: ProjectMemberRole;
  token: string;
  invitedByName: string | null;
  createdAt: string;
  expiresAt: string;
  acceptedAt: string | null;
  revokedAt: string | null;
};

export type SimpleWriteResult = { ok: true } | { ok: false; error: string };

const INVITE_TTL_DAYS = 7;

function titleCase(role: string): string {
  return role ? role[0].toUpperCase() + role.slice(1) : role;
}

type ProjectRow = { id: string; slug: string | null; name: string; workspace_id: string; created_by: string | null };

async function resolveProject(
  db: Awaited<ReturnType<typeof getDbContext>>["db"],
  workspaceId: string,
  projectSlug: string,
): Promise<ProjectRow | null> {
  const projectId = await resolveAccessibleProjectId(db, workspaceId, projectSlug);
  if (!projectId) return null;
  const { data, error } = await db
    .from("projects")
    .select("id, slug, name, workspace_id, created_by")
    .eq("id", projectId)
    .maybeSingle();
  if (error || !data) return null;
  return data;
}

async function memberEmails(userIds: string[]): Promise<Map<string, string>> {
  const emails = new Map<string, string>();
  if (!userIds.length) return emails;
  try {
    const admin = getAdminClient();
    const { data } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
    for (const u of data?.users ?? []) {
      if (u.email) emails.set(u.id, u.email);
    }
  } catch {
    // Best-effort: rows stay unnamed-but-listed.
  }
  return emails;
}

export async function fetchProjectMembers(projectSlug: string): Promise<{
  members: ProjectMember[];
  myRole: ProjectRole | null;
  invites: ProjectInvite[];
  sharingReady: boolean;
}> {
  const empty = {
    members: [] as ProjectMember[],
    myRole: null as ProjectRole | null,
    invites: [] as ProjectInvite[],
    sharingReady: false,
  };
  let ctx;
  try {
    ctx = await getDbContext();
  } catch {
    return empty;
  }
  const { db, userId, workspaceId } = ctx;
  const project = await resolveProject(db, workspaceId, projectSlug);
  if (!project) return empty;
  const myRole = await myProjectRole(db, userId, project.id);
  if (!myRole) return { ...empty, sharingReady: true };
  let memberRows: { user_id: string; role: string; created_at: string }[] = [];
  let inviteRows: {
    id: string;
    email: string;
    role: string;
    token: string;
    invited_by: string | null;
    created_at: string;
    expires_at: string;
    accepted_at: string | null;
    revoked_at: string | null;
  }[] = [];
  let sharingReady = true;
  try {
    const [membersRes, invitesRes] = await Promise.all([
      db
        .from("project_members")
        .select("user_id, role, created_at")
        .eq("project_id", project.id)
        .order("created_at", { ascending: true }),
      db
        .from("project_invites")
        .select("id, email, role, token, invited_by, created_at, expires_at, accepted_at, revoked_at")
        .eq("project_id", project.id)
        .is("accepted_at", null)
        .is("revoked_at", null)
        .order("created_at", { ascending: false }),
    ]);
    if (membersRes.error || invitesRes.error) sharingReady = false;
    memberRows = membersRes.data ?? [];
    inviteRows = invitesRes.data ?? [];
  } catch {
    sharingReady = false;
  }
  if (!sharingReady) return { ...empty, myRole, sharingReady: false };
  // The project creator is the project's owner — listed first, not a
  // project_members row. The creator comes from the project row itself:
  // an invited project-only member cannot read the memberships table
  // (its select policy requires workspace membership), so looking the
  // owner up there returns nothing for them and the owner vanishes
  // from their People list. The memberships lookup stays only as a
  // fallback for old projects with no creator recorded.
  let ownerId: string | null = project.created_by ?? null;
  if (!ownerId) {
    const { data: ownerRow } = await db
      .from("memberships")
      .select("user_id")
      .eq("workspace_id", project.workspace_id)
      .eq("role", "owner")
      .maybeSingle();
    ownerId = ownerRow?.user_id ?? null;
  }
  const userIds = [...new Set([ownerId, ...memberRows.map((m) => m.user_id)].filter(Boolean))] as string[];
  const [emails, profiles] = await Promise.all([
    memberEmails(userIds),
    db.from("profiles").select("id, full_name").in("id", userIds),
  ]);
  const names = new Map<string, string>();
  for (const p of profiles.data ?? []) if (p.full_name) names.set(p.id, p.full_name);
  const inviterIds = [...new Set(inviteRows.map((i) => i.invited_by).filter(Boolean))] as string[];
  const inviterNames = new Map<string, string>();
  if (inviterIds.length) {
    const { data } = await db.from("profiles").select("id, full_name").in("id", inviterIds);
    for (const p of data ?? []) inviterNames.set(p.id, p.full_name ?? "The project owner");
  }
  const members: ProjectMember[] = [];
  if (ownerId) {
    members.push({
      userId: ownerId,
      name: names.get(ownerId) ?? null,
      email: emails.get(ownerId) ?? null,
      role: "owner",
      joinedAt: "",
      isYou: ownerId === userId,
    });
  }
  for (const m of memberRows) {
    if (m.user_id === ownerId) continue;
    members.push({
      userId: m.user_id,
      name: names.get(m.user_id) ?? null,
      email: emails.get(m.user_id) ?? null,
      role: (m.role ?? "viewer") as ProjectMemberRole,
      joinedAt: m.created_at,
      isYou: m.user_id === userId,
    });
  }
  return {
    members,
    myRole,
    invites: inviteRows.map((i) => ({
      id: i.id,
      email: i.email,
      role: (i.role ?? "viewer") as ProjectMemberRole,
      token: i.token,
      invitedByName: i.invited_by ? (inviterNames.get(i.invited_by) ?? null) : null,
      createdAt: i.created_at,
      expiresAt: i.expires_at,
      acceptedAt: i.accepted_at,
      revokedAt: i.revoked_at,
    })),
    sharingReady: true,
  };
}

export async function inviteToProject(input: {
  projectSlug: string;
  email: string;
  role: ProjectMemberRole;
}): Promise<{ ok: true; link: string; emailed: boolean } | { ok: false; error: string }> {
  const { db, userId, workspaceId } = await getDbContext();
  const project = await resolveProject(db, workspaceId, input.projectSlug);
  if (!project) return { ok: false, error: "Project not found." };
  const role = await myProjectRole(db, userId, project.id);
  if (role !== "owner") {
    return { ok: false, error: "Only the project owner can invite people to this project." };
  }
  const email = input.email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false, error: "That email address does not look valid." };
  }
  // Already has access? The email lookup runs through Auth (best-effort);
  // a duplicate invite for the same email is refused either way.
  let invitedUserId: string | null = null;
  try {
    const admin = getAdminClient();
    const { data } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
    invitedUserId = data?.users.find((u) => u.email?.toLowerCase() === email)?.id ?? null;
  } catch {
    invitedUserId = null;
  }
  if (invitedUserId) {
    const existingRole = await myProjectRole(db, invitedUserId, project.id);
    if (existingRole) return { ok: false, error: "That person already has access to this project." };
  }
  const dup = await db
    .from("project_invites")
    .select("id")
    .eq("project_id", project.id)
    .eq("email", email)
    .is("accepted_at", null)
    .is("revoked_at", null)
    .maybeSingle();
  if (dup.data) {
    return { ok: false, error: "An invite for this email is already waiting." };
  }
  const token = randomBytes(24).toString("hex");
  const expiresAt = new Date(Date.now() + INVITE_TTL_DAYS * 24 * 60 * 60 * 1000).toISOString();
  const { error } = await db.from("project_invites").insert({
    project_id: project.id,
    email,
    role: input.role,
    token,
    invited_by: userId,
    expires_at: expiresAt,
  });
  if (error) {
    if (/project_invites/i.test(error.message)) {
      return { ok: false, error: "Project sharing needs the pending database update — ask the owner to apply the migration first." };
    }
    return { ok: false, error: error.message };
  }
  const link = `${publicAppUrl()}/invite/${token}`;
  const inviterName = await fetchDisplayName(userId);
  const roleLine =
    input.role === "editor"
      ? "As an editor you can run analyses, edit inputs, compile reports and review others' work."
      : "As a viewer you can see the project's analyses and reports, and comment on them.";
  const text = [
    `${inviterName} invited you to join the ${project.name} project on OmniCiv as ${titleCase(input.role)}.`,
    "",
    roleLine,
    "",
    `Accept the invite (valid 7 days): ${link}`,
    "",
    "If you do not have an OmniCiv account yet, sign up with this email address first, then open the link again.",
  ].join("\n");
  const mail = brandedMail({
    preheader: `You are invited to join ${project.name} on OmniCiv.`,
    heading: `You're invited to ${project.name}`,
    bodyHtml: [
      mailParagraph(`${inviterName} invited you to join the ${project.name} project on OmniCiv as ${titleCase(input.role)}.`),
      mailParagraph(roleLine),
      mailParagraph("The invite link is valid for 7 days. If you do not have an OmniCiv account yet, sign up with this email address first, then open the link again."),
    ].join(""),
    buttonLabel: "Accept the invite",
    buttonUrl: link,
    text,
  });
  const emailed = await sendMail({
    to: email,
    subject: `You are invited to join ${project.name} on OmniCiv`,
    text: mail.text,
    html: mail.html,
  });
  return { ok: true, link, emailed };
}

export async function revokeProjectInvite(input: {
  projectSlug: string;
  inviteId: string;
}): Promise<SimpleWriteResult> {
  const { db, userId, workspaceId } = await getDbContext();
  const project = await resolveProject(db, workspaceId, input.projectSlug);
  if (!project) return { ok: false, error: "Project not found." };
  const role = await myProjectRole(db, userId, project.id);
  if (role !== "owner") {
    return { ok: false, error: "Only the project owner can revoke invites." };
  }
  const { error } = await db
    .from("project_invites")
    .update({ revoked_at: new Date().toISOString() })
    .eq("id", input.inviteId)
    .eq("project_id", project.id)
    .is("revoked_at", null);
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function removeProjectMember(input: {
  projectSlug: string;
  targetUserId: string;
}): Promise<SimpleWriteResult> {
  const { db, userId, workspaceId } = await getDbContext();
  const project = await resolveProject(db, workspaceId, input.projectSlug);
  if (!project) return { ok: false, error: "Project not found." };
  const role = await myProjectRole(db, userId, project.id);
  if (role !== "owner") {
    return { ok: false, error: "Only the project owner can remove people from this project." };
  }
  if (input.targetUserId === userId) {
    return { ok: false, error: "You cannot remove yourself from the project." };
  }
  const targetRole = await myProjectRole(db, input.targetUserId, project.id);
  if (!targetRole) return { ok: false, error: "That person is not on this project." };
  if (targetRole === "owner") {
    return { ok: false, error: "The project owner cannot be removed." };
  }
  const { error } = await db
    .from("project_members")
    .delete()
    .eq("project_id", project.id)
    .eq("user_id", input.targetUserId);
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function changeProjectMemberRole(input: {
  projectSlug: string;
  targetUserId: string;
  role: ProjectMemberRole;
}): Promise<SimpleWriteResult> {
  const { db, userId, workspaceId } = await getDbContext();
  const project = await resolveProject(db, workspaceId, input.projectSlug);
  if (!project) return { ok: false, error: "Project not found." };
  const role = await myProjectRole(db, userId, project.id);
  if (role !== "owner") {
    return { ok: false, error: "Only the project owner can change roles." };
  }
  if (input.targetUserId === userId) {
    return { ok: false, error: "Your own role is the project owner — it cannot be changed here." };
  }
  const targetRole = await myProjectRole(db, input.targetUserId, project.id);
  if (!targetRole) return { ok: false, error: "That person is not on this project." };
  if (targetRole === "owner") {
    return { ok: false, error: "The project owner's role cannot be changed." };
  }
  const { error } = await db
    .from("project_members")
    .update({ role: input.role })
    .eq("project_id", project.id)
    .eq("user_id", input.targetUserId);
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export type ProjectInvitePreview = {
  ok: boolean;
  error?: string;
  projectName?: string;
  projectSlug?: string;
  role?: ProjectMemberRole;
  email?: string;
  expiresAt?: string;
};

/** Public read of one invite token (no membership needed to view it). */
export async function previewProjectInvite(token: string): Promise<ProjectInvitePreview> {
  const admin = getAdminClient();
  const { data: invite } = await admin
    .from("project_invites")
    .select("project_id, email, role, expires_at, accepted_at, revoked_at")
    .eq("token", token)
    .maybeSingle();
  if (!invite) return { ok: false, error: "This invite link is not valid." };
  if (invite.revoked_at) return { ok: false, error: "This invite was revoked." };
  if (invite.accepted_at) return { ok: false, error: "This invite has already been accepted." };
  if (new Date(invite.expires_at).getTime() < Date.now()) {
    return { ok: false, error: "This invite has expired. Ask for a new one." };
  }
  const { data: project } = await admin
    .from("projects")
    .select("name, slug")
    .eq("id", invite.project_id)
    .maybeSingle();
  return {
    ok: true,
    projectName: project?.name ?? "An OmniCiv project",
    projectSlug: project?.slug ?? undefined,
    role: (invite.role ?? "viewer") as ProjectMemberRole,
    email: invite.email,
    expiresAt: invite.expires_at,
  };
}

/** Join the project behind an invite token. Caller must be signed in.
 *  Returns the project slug so the accept action can land on the project. */
export async function acceptProjectInvite(
  token: string,
): Promise<{ ok: true; projectSlug: string } | { ok: false; error: string }> {
  const { userId } = await getDbContext();
  const admin = getAdminClient();
  const { data: invite } = await admin
    .from("project_invites")
    .select("id, project_id, email, role, invited_by, expires_at, accepted_at, revoked_at")
    .eq("token", token)
    .maybeSingle();
  if (!invite) return { ok: false, error: "This invite link is not valid." };
  if (invite.revoked_at) return { ok: false, error: "This invite was revoked." };
  if (invite.accepted_at) return { ok: false, error: "This invite has already been accepted." };
  if (new Date(invite.expires_at).getTime() < Date.now()) {
    return { ok: false, error: "This invite has expired. Ask for a new one." };
  }
  const { data: project } = await admin
    .from("projects")
    .select("id, slug, name, workspace_id")
    .eq("id", invite.project_id)
    .maybeSingle();
  if (!project) return { ok: false, error: "This project no longer exists." };
  const projectSlug = project.slug ?? project.id;
  const existing = await admin
    .from("project_members")
    .select("id")
    .eq("project_id", invite.project_id)
    .eq("user_id", userId)
    .maybeSingle();
  // Already a member — accepting again is harmless (idempotent): they stay
  // with their current role and the invite is still marked used.
  if (existing.data) {
    await admin
      .from("project_invites")
      .update({ accepted_at: new Date().toISOString() })
      .eq("id", invite.id);
    return { ok: true, projectSlug };
  }
  const { error: memberError } = await admin.from("project_members").insert({
    project_id: invite.project_id,
    user_id: userId,
    role: invite.role,
    invited_by: invite.invited_by ?? null,
  });
  if (memberError) return { ok: false, error: memberError.message };
  await admin
    .from("project_invites")
    .update({ accepted_at: new Date().toISOString() })
    .eq("id", invite.id);
  // The project owner hears that someone joined. Best-effort: a failed
  // notification never fails the accept — membership already exists.
  const [actorName, members] = await Promise.all([
    fetchDisplayName(userId),
    fetchProjectMemberList(invite.project_id),
  ]);
  await notifyMembers({
    workspaceId: project.workspace_id,
    actorId: userId,
    actorName,
    recipientIds: members.filter((m) => m.role === "owner").map((m) => m.id),
    kind: "invite_accepted",
    targetTitle: project.name,
    projectId: invite.project_id,
    link: `/projects/${projectSlug}`,
  });
  // Webhooks — the project owners' endpoints hear that someone joined.
  // Best-effort, like the notification above: membership already exists.
  await emitWebhookEvent({
    userIds: members.filter((m) => m.role === "owner").map((m) => m.id),
    event: "project.member_added",
    data: {
      project_slug: projectSlug,
      user_id: userId,
      role: invite.role,
      url: projectUrl(projectSlug),
    },
  });
  return { ok: true, projectSlug };
}
