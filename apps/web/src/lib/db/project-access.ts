import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/db/database.types";
import { getDbContext } from "@/lib/db/context";
import { guardNullLookup } from "@/lib/db/null-guard";

/**
 * Per-project access — the sharing boundary since the 2026-12-01 rework.
 *
 * The workspace is only the account container now. A project is visible
 * to its workspace owner (or creator) and to its project members; the
 * roles are:
 *   owner  — workspace owner / project creator. Manages the project
 *            (invite, remove, change roles), edits, reviews, approves.
 *   editor — edits inputs, runs analyses, creates/edits reports, reviews.
 *   viewer — sees the project and comments. Cannot edit, invite, review
 *            or approve.
 *
 * Every function degrades gracefully when the project_members table does
 * not exist yet (migration not applied): project members simply read as
 * absent, so only the workspace owner has access — exactly the old
 * behaviour. Nothing here throws for a missing table.
 */

export type ProjectRole = "owner" | "editor" | "viewer";

type DbClient = SupabaseClient<Database>;

async function projectWorkspace(
  db: DbClient,
  projectId: string,
): Promise<{ workspaceId: string; createdBy: string | null } | null> {
  const { data, error } = await db
    .from("projects")
    .select("workspace_id, created_by")
    .eq("id", projectId)
    .maybeSingle();
  // A query error is a load failure, not "no such project" — swallowing it
  // here turned every transient DB/auth failure into a layout 404 for
  // every project tab (2026-12-03 intermittent-404 fix). Only a clean
  // zero-row result reads as absent.
  if (error) throw new Error(`projectWorkspace(${projectId}): ${error.message}`);
  if (!data) return null;
  return { workspaceId: data.workspace_id, createdBy: data.created_by ?? null };
}

/** The caller's role on one project, or null when they cannot see it. */
export async function myProjectRole(
  db: DbClient,
  userId: string,
  projectId: string,
): Promise<ProjectRole | null> {
  const proj = await projectWorkspace(db, projectId);
  if (!proj) return null;
  // Workspace owner (or the project creator) manages the project.
  const { data: mine } = await db
    .from("memberships")
    .select("role")
    .eq("workspace_id", proj.workspaceId)
    .eq("user_id", userId)
    .maybeSingle();
  if (mine?.role === "owner" || proj.createdBy === userId) return "owner";
  // Project member, when the table exists.
  try {
    const { data: pm, error } = await db
      .from("project_members")
      .select("role")
      .eq("project_id", projectId)
      .eq("user_id", userId)
      .maybeSingle();
    if (!error && pm?.role) return pm.role as ProjectRole;
  } catch {
    // Table absent pre-migration — no project members yet.
  }
  return null;
}

/** True when the caller may edit this project (owner or editor). */
export async function canEditProject(
  db: DbClient,
  userId: string,
  projectId: string,
): Promise<boolean> {
  const role = await myProjectRole(db, userId, projectId);
  return role === "owner" || role === "editor";
}

/** True when the caller manages this project (owner only). */
export async function canManageProject(
  db: DbClient,
  userId: string,
  projectId: string,
): Promise<boolean> {
  return (await myProjectRole(db, userId, projectId)) === "owner";
}

/** Error string when the caller may not edit, null when they may. */
export async function requireProjectEditor(
  db: DbClient,
  userId: string,
  projectId: string,
): Promise<string | null> {
  const role = await myProjectRole(db, userId, projectId);
  if (role === "owner" || role === "editor") return null;
  if (role === "viewer") {
    return "Viewers can see and comment on this project, but not edit it — ask the project owner for the editor role.";
  }
  return "You do not have access to this project.";
}

/**
 * Resolve a project slug to its id. Own workspace first (the common path),
 * then any project with that slug the caller can see through RLS — that is
 * how an invited viewer opens a project that lives in someone else's
 * workspace. Returns null when nothing accessible matches — but only after
 * the null guard: a zero-row result under a stale session is a load
 * failure, not a missing project (see lib/db/null-guard.ts).
 */
export async function resolveAccessibleProjectId(
  db: DbClient,
  workspaceId: string,
  slug: string,
): Promise<string | null> {
  return guardNullLookup(async () => {
    const { data: own, error: ownErr } = await db
      .from("projects")
      .select("id")
      .eq("workspace_id", workspaceId)
      .eq("slug", slug)
      .maybeSingle();
    // A query error is not "not found" — it must surface as a load error
    // (the error boundary offers a retry) rather than a layout 404.
    if (ownErr) throw new Error(`resolveAccessibleProjectId(${slug}): ${ownErr.message}`);
    if (own) return own.id;
    const { data: shared, error: sharedErr } = await db
      .from("projects")
      .select("id")
      .neq("workspace_id", workspaceId)
      .eq("slug", slug)
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle();
    if (sharedErr) throw new Error(`resolveAccessibleProjectId(${slug}): ${sharedErr.message}`);
    if (shared) return shared.id;
    return null;
  });
}

/** Role + capabilities for the current user on one project (by slug). */
export async function fetchProjectAccess(projectSlug: string): Promise<{
  projectId: string;
  role: ProjectRole | null;
  canEdit: boolean;
  canManage: boolean;
} | null> {
  const { db, userId, workspaceId } = await getDbContext();
  const projectId = await resolveAccessibleProjectId(db, workspaceId, projectSlug);
  if (!projectId) return null;
  const role = await myProjectRole(db, userId, projectId);
  return {
    projectId,
    role,
    canEdit: role === "owner" || role === "editor",
    canManage: role === "owner",
  };
}
