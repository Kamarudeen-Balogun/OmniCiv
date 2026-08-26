import "server-only";
import { getDbContext } from "@/lib/db/context";

/** Live workspace summary for the settings page: the workspace's name, the
 *  current user's role in it, and the member count. All real reads — a fresh
 *  workspace honestly shows its own name and a single member. */
export type WorkspaceInfo = {
  name: string;
  role: string;
  members: number;
};

export async function fetchWorkspaceInfo(): Promise<WorkspaceInfo> {
  const { db, workspaceId, userId } = await getDbContext();
  const head = { count: "exact" as const, head: true };
  const [ws, memberCount, mine] = await Promise.all([
    db.from("workspaces").select("name").eq("id", workspaceId).maybeSingle(),
    db.from("memberships").select("*", head).eq("workspace_id", workspaceId),
    db
      .from("memberships")
      .select("role")
      .eq("workspace_id", workspaceId)
      .eq("user_id", userId)
      .maybeSingle(),
  ]);
  return {
    name: ws.data?.name ?? "Workspace",
    role: mine.data?.role ?? "member",
    members: memberCount.count ?? 0,
  };
}
