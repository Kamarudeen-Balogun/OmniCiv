import "server-only";

import { randomBytes } from "crypto";
import { getAdminClient } from "@/lib/supabase/admin";
import { getDbContext } from "@/lib/db/context";
import { publicAppUrl } from "@/lib/app-url";
import { sendMail } from "@/lib/mail/resend";
import { notifyMembers, fetchWorkspaceMemberList, fetchDisplayName } from "@/lib/db/notifications";

/**
 * Workspace members + invites.
 *
 * Roles (documented in docs/HANDOVER.md):
 *   owner  — the workspace creator. Invites, changes roles, removes members,
 *            reviews and approves (except their own work, when others exist).
 *   admin  — invites members (member role only), removes members, reviews
 *            and approves (except their own work, when others exist).
 *   member — runs analyses, writes reports, comments, reviews others' work.
 *
 * The last owner cannot be removed or demoted. An invite is an unguessable
 * token link, valid 7 days; accepting it creates the membership with the
 * invited role. The invite email is best-effort via Resend — when no
 * RESEND_API_KEY is configured the inviter gets the link to share instead,
 * and the invite still works.
 */

export type MemberRole = "owner" | "admin" | "member";

export type WorkspaceMember = {
  userId: string;
  name: string | null;
  email: string | null;
  role: MemberRole;
  joinedAt: string;
  isYou: boolean;
};

export type WorkspaceInvite = {
  id: string;
  email: string;
  role: "admin" | "member";
  token: string;
  invitedByName: string | null;
  createdAt: string;
  expiresAt: string;
  acceptedAt: string | null;
  revokedAt: string | null;
};

export type SimpleWriteResult = { ok: true } | { ok: false; error: string };

const INVITE_TTL_DAYS = 7;

function isManager(role: string): boolean {
  return role === "owner" || role === "admin";
}

function titleCase(role: string): string {
  return role ? role[0].toUpperCase() + role.slice(1) : role;
}

async function myRoleAndCount(
  db: Awaited<ReturnType<typeof getDbContext>>["db"],
  workspaceId: string,
  userId: string,
): Promise<{ role: string; memberCount: number; ownerCount: number }> {
  const { data } = await db
    .from("memberships")
    .select("user_id, role")
    .eq("workspace_id", workspaceId);
  const rows = data ?? [];
  const mine = rows.find((m) => m.user_id === userId);
  return {
    role: mine?.role ?? "member",
    memberCount: rows.length,
    ownerCount: rows.filter((m) => m.role === "owner").length,
  };
}

export async function fetchMembers(): Promise<{
  members: WorkspaceMember[];
  myRole: MemberRole;
  invites: WorkspaceInvite[];
}> {
  const { db, userId, workspaceId } = await getDbContext();
  const [membersRes, invitesRes] = await Promise.all([
    db
      .from("memberships")
      .select("user_id, role, created_at, profiles(full_name)")
      .eq("workspace_id", workspaceId)
      .order("created_at", { ascending: true }),
    db
      .from("workspace_invites")
      .select("id, email, role, token, invited_by, created_at, expires_at, accepted_at, revoked_at")
      .eq("workspace_id", workspaceId)
      .is("accepted_at", null)
      .is("revoked_at", null)
      .order("created_at", { ascending: false }),
  ]);
  // Member emails live in Auth, not in profiles. Best-effort lookup via
  // the admin client; a missing email leaves the row unnamed-but-listed.
  let emails = new Map<string, string>();
  try {
    const admin = getAdminClient();
    const { data } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
    for (const u of data?.users ?? []) {
      if (u.email) emails.set(u.id, u.email);
    }
  } catch {
    emails = new Map();
  }
  const rows = membersRes.data ?? [];
  const myRole = (rows.find((m) => m.user_id === userId)?.role ?? "member") as MemberRole;
  const inviterIds = [...new Set((invitesRes.data ?? []).map((i) => i.invited_by).filter(Boolean))] as string[];
  const inviterNames = new Map<string, string>();
  if (inviterIds.length) {
    const { data } = await db.from("profiles").select("id, full_name").in("id", inviterIds);
    for (const p of data ?? []) inviterNames.set(p.id, p.full_name ?? "A workspace member");
  }
  return {
    members: rows.map((m) => ({
      userId: m.user_id,
      name: (m.profiles as { full_name?: string | null } | null)?.full_name ?? null,
      email: emails.get(m.user_id) ?? null,
      role: (m.role ?? "member") as MemberRole,
      joinedAt: m.created_at,
      isYou: m.user_id === userId,
    })),
    myRole,
    invites: (invitesRes.data ?? []).map((i) => ({
      id: i.id,
      email: i.email,
      role: (i.role ?? "member") as "admin" | "member",
      token: i.token,
      invitedByName: i.invited_by ? (inviterNames.get(i.invited_by) ?? null) : null,
      createdAt: i.created_at,
      expiresAt: i.expires_at,
      acceptedAt: i.accepted_at,
      revokedAt: i.revoked_at,
    })),
  };
}

export async function inviteMember(input: {
  email: string;
  role: "admin" | "member";
}): Promise<
  | { ok: true; link: string; emailed: boolean }
  | { ok: false; error: string }
> {
  const { db, userId, workspaceId } = await getDbContext();
  const { role } = await myRoleAndCount(db, workspaceId, userId);
  if (!isManager(role)) {
    return { ok: false, error: "Only the workspace owner or an admin can invite members." };
  }
  if (role === "admin" && input.role !== "member") {
    return { ok: false, error: "An admin can only invite members, not admins." };
  }
  const email = input.email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false, error: "That email address does not look valid." };
  }
  // Already a member? The email lookup runs through Auth (best-effort);
  // a duplicate invite for the same email is refused either way.
  const dup = await db
    .from("workspace_invites")
    .select("id")
    .eq("workspace_id", workspaceId)
    .eq("email", email)
    .is("accepted_at", null)
    .is("revoked_at", null)
    .maybeSingle();
  if (dup.data) {
    return { ok: false, error: "An invite for this email is already waiting." };
  }
  const token = randomBytes(24).toString("hex");
  const expiresAt = new Date(Date.now() + INVITE_TTL_DAYS * 24 * 60 * 60 * 1000).toISOString();
  const { error } = await db.from("workspace_invites").insert({
    workspace_id: workspaceId,
    email,
    role: input.role,
    token,
    invited_by: userId,
    expires_at: expiresAt,
  });
  if (error) return { ok: false, error: error.message };
  const link = `${publicAppUrl()}/invite/${token}`;
  const ws = await db.from("workspaces").select("name").eq("id", workspaceId).maybeSingle();
  const workspaceName = ws.data?.name ?? "OmniCiv";
  const emailed = await sendMail({
    to: email,
    subject: `You are invited to join ${workspaceName} on OmniCiv`,
    text: [
      `You have been invited to join the ${workspaceName} workspace on OmniCiv as ${titleCase(input.role)}.`,
      "",
      `Accept the invite (valid 7 days): ${link}`,
      "",
      "If you do not have an OmniCiv account yet, sign up with this email address first, then open the link again.",
    ].join("\n"),
  });
  return { ok: true, link, emailed };
}

export async function revokeInvite(inviteId: string): Promise<SimpleWriteResult> {
  const { db, userId, workspaceId } = await getDbContext();
  const { role } = await myRoleAndCount(db, workspaceId, userId);
  if (!isManager(role)) {
    return { ok: false, error: "Only the workspace owner or an admin can revoke invites." };
  }
  const { error } = await db
    .from("workspace_invites")
    .update({ revoked_at: new Date().toISOString() })
    .eq("id", inviteId)
    .eq("workspace_id", workspaceId)
    .is("revoked_at", null);
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function removeMember(targetUserId: string): Promise<SimpleWriteResult> {
  const { db, userId, workspaceId } = await getDbContext();
  const { role, ownerCount } = await myRoleAndCount(db, workspaceId, userId);
  if (!isManager(role)) {
    return { ok: false, error: "Only the workspace owner or an admin can remove members." };
  }
  if (targetUserId === userId) {
    return { ok: false, error: "You cannot remove yourself from the workspace." };
  }
  const target = await db
    .from("memberships")
    .select("role")
    .eq("workspace_id", workspaceId)
    .eq("user_id", targetUserId)
    .maybeSingle();
  if (!target.data) return { ok: false, error: "That person is not a member." };
  if (target.data.role === "owner" && ownerCount <= 1) {
    return { ok: false, error: "The last owner cannot be removed." };
  }
  if (role === "admin" && target.data.role !== "member") {
    return { ok: false, error: "An admin can only remove members, not admins or owners." };
  }
  const { error } = await db
    .from("memberships")
    .delete()
    .eq("workspace_id", workspaceId)
    .eq("user_id", targetUserId);
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function changeMemberRole(input: {
  targetUserId: string;
  role: "admin" | "member";
}): Promise<SimpleWriteResult> {
  const { db, userId, workspaceId } = await getDbContext();
  const { role, ownerCount } = await myRoleAndCount(db, workspaceId, userId);
  if (role !== "owner") {
    return { ok: false, error: "Only the workspace owner can change roles." };
  }
  if (input.targetUserId === userId) {
    return { ok: false, error: "Use the owner transfer instead of changing your own role." };
  }
  const target = await db
    .from("memberships")
    .select("role")
    .eq("workspace_id", workspaceId)
    .eq("user_id", input.targetUserId)
    .maybeSingle();
  if (!target.data) return { ok: false, error: "That person is not a member." };
  if (target.data.role === "owner" && ownerCount <= 1) {
    return { ok: false, error: "The last owner cannot be demoted." };
  }
  const { error } = await db
    .from("memberships")
    .update({ role: input.role })
    .eq("workspace_id", workspaceId)
    .eq("user_id", input.targetUserId);
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export type InvitePreview = {
  ok: boolean;
  error?: string;
  workspaceName?: string;
  role?: "admin" | "member";
  email?: string;
  expiresAt?: string;
  alreadyMember?: boolean;
};

/** Public read of one invite token (no membership needed to view it). */
export async function previewInvite(token: string): Promise<InvitePreview> {
  const admin = getAdminClient();
  const { data: invite } = await admin
    .from("workspace_invites")
    .select("workspace_id, email, role, expires_at, accepted_at, revoked_at")
    .eq("token", token)
    .maybeSingle();
  if (!invite) return { ok: false, error: "This invite link is not valid." };
  if (invite.revoked_at) return { ok: false, error: "This invite was revoked." };
  if (invite.accepted_at) return { ok: false, error: "This invite has already been accepted." };
  if (new Date(invite.expires_at).getTime() < Date.now()) {
    return { ok: false, error: "This invite has expired. Ask for a new one." };
  }
  const ws = await admin.from("workspaces").select("name").eq("id", invite.workspace_id).maybeSingle();
  return {
    ok: true,
    workspaceName: ws.data?.name ?? "OmniCiv",
    role: (invite.role ?? "member") as "admin" | "member",
    email: invite.email,
    expiresAt: invite.expires_at,
  };
}

/** Join the workspace behind an invite token. Caller must be signed in. */
export async function acceptInvite(token: string): Promise<SimpleWriteResult> {
  const { userId } = await getDbContext();
  const admin = getAdminClient();
  const { data: invite } = await admin
    .from("workspace_invites")
    .select("id, workspace_id, email, role, expires_at, accepted_at, revoked_at")
    .eq("token", token)
    .maybeSingle();
  if (!invite) return { ok: false, error: "This invite link is not valid." };
  if (invite.revoked_at) return { ok: false, error: "This invite was revoked." };
  if (invite.accepted_at) return { ok: false, error: "This invite has already been accepted." };
  if (new Date(invite.expires_at).getTime() < Date.now()) {
    return { ok: false, error: "This invite has expired. Ask for a new one." };
  }
  const existing = await admin
    .from("memberships")
    .select("id")
    .eq("workspace_id", invite.workspace_id)
    .eq("user_id", userId)
    .maybeSingle();
  // Already a member — accepting again is harmless (idempotent): they stay
  // with their current role and the invite is still marked used.
  if (existing.data) {
    await admin
      .from("workspace_invites")
      .update({ accepted_at: new Date().toISOString() })
      .eq("id", invite.id);
    return { ok: true };
  }
  const { error: memberError } = await admin.from("memberships").insert({
    workspace_id: invite.workspace_id,
    user_id: userId,
    role: invite.role,
  });
  if (memberError) return { ok: false, error: memberError.message };
  await admin
    .from("workspace_invites")
    .update({ accepted_at: new Date().toISOString() })
    .eq("id", invite.id);
  // The workspace hears that someone joined. Best-effort: a failed
  // notification never fails the accept — membership already exists.
  const [actorName, members] = await Promise.all([
    fetchDisplayName(userId),
    fetchWorkspaceMemberList(invite.workspace_id),
  ]);
  await notifyMembers({
    workspaceId: invite.workspace_id,
    actorId: userId,
    actorName,
    recipientIds: members.filter((m) => m.role === "owner" || m.role === "admin").map((m) => m.id),
    kind: "invite_accepted",
    targetTitle: "the workspace",
    link: "/settings",
  });
  return { ok: true };
}
