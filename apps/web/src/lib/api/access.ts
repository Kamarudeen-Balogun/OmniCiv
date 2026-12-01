import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/db/database.types";

/**
 * Project access for the public API (v1). The v1 routes authenticate by
 * API key, not session, so they use the service-role client and must
 * compute access explicitly — the same rule the app's RLS enforces:
 * a project is accessible when its workspace is one of the user's, or
 * the user is a project member (per-project invite).
 */

type AdminClient = SupabaseClient<Database>;

export async function listAccessibleProjectIds(
  admin: AdminClient,
  userId: string,
): Promise<string[]> {
  const [membershipsRes, memberRes] = await Promise.all([
    admin.from("memberships").select("workspace_id").eq("user_id", userId),
    admin.from("project_members").select("project_id").eq("user_id", userId),
  ]);
  const workspaceIds = (membershipsRes.data ?? []).map((m) => m.workspace_id);
  const sharedIds = (memberRes.data ?? []).map((m) => m.project_id);
  let ownIds: string[] = [];
  if (workspaceIds.length > 0) {
    const { data } = await admin
      .from("projects")
      .select("id")
      .in("workspace_id", workspaceIds);
    ownIds = (data ?? []).map((p) => p.id);
  }
  return [...new Set([...ownIds, ...sharedIds])];
}

export async function canAccessProject(
  admin: AdminClient,
  userId: string,
  projectId: string,
): Promise<boolean> {
  const ids = await listAccessibleProjectIds(admin, userId);
  return ids.includes(projectId);
}
