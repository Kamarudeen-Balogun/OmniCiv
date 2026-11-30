import "server-only";
import { getDbContext } from "@/lib/db/context";

/**
 * Live dashboard counters. Every number here is a real COUNT against the DB for
 * the current workspace — no hardcoded totals. Child tables (datasets /
 * analyses / reports) are counted only within this workspace's projects, so a
 * fresh workspace honestly reads zero rather than showing sample figures.
 */
export type DashboardStats = {
  projects: number;
  /** Open projects (draft + active). New projects start as drafts and only
   *  become "active" when the owner moves them, so counting "active" alone
   *  read 0 for a workspace whose only project is a fresh draft. Archived
   *  projects are set aside and don't count. */
  openProjects: number;
  datasets: number;
  analyses: number;
  reports: number;
  materials: number;
  methodsTotal: number;
  methodsLive: number;
  domains: number;
  courses: number;
  coursesAvailable: number;
};

export async function fetchDashboardStats(): Promise<DashboardStats> {
  const { db, workspaceId } = await getDbContext();
  const head = { count: "exact" as const, head: true };

  // Projects first — we need their ids to scope the child counts.
  const { data: projectRows, error } = await db
    .from("projects")
    .select("id,status")
    .eq("workspace_id", workspaceId);
  if (error) throw new Error(`fetchDashboardStats.projects: ${error.message}`);
  const projects = projectRows ?? [];
  const projectIds = projects.map((p) => p.id);
  const openProjects = projects.filter((p) => p.status !== "archived").length;

  // Child counts are scoped to this workspace's projects; guard the empty case
  // so we never issue an `.in(…, [])` that would match everything.
  const childCount = async (
    table: "datasets" | "analyses" | "reports",
  ): Promise<number> => {
    if (projectIds.length === 0) return 0;
    const { count, error: e } = await db.from(table).select("*", head).in("project_id", projectIds);
    if (e) throw new Error(`fetchDashboardStats.${table}: ${e.message}`);
    return count ?? 0;
  };

  const [
    datasets,
    analyses,
    reports,
    materials,
    methodsTotal,
    methodsLive,
    domains,
    courses,
    coursesAvailable,
  ] = await Promise.all([
    childCount("datasets"),
    childCount("analyses"),
    childCount("reports"),
    db
      .from("materials")
      .select("*", head)
      .or(`workspace_id.is.null,workspace_id.eq.${workspaceId}`)
      .then((r) => r.count ?? 0),
    db.from("method_catalog").select("*", head).then((r) => r.count ?? 0),
    db.from("method_catalog").select("*", head).eq("status", "live").then((r) => r.count ?? 0),
    db.from("method_domains").select("*", head).then((r) => r.count ?? 0),
    db
      .from("learning_paths")
      .select("*", head)
      .or(`workspace_id.is.null,workspace_id.eq.${workspaceId}`)
      .then((r) => r.count ?? 0),
    db
      .from("learning_paths")
      .select("*", head)
      .eq("status", "available")
      .or(`workspace_id.is.null,workspace_id.eq.${workspaceId}`)
      .then((r) => r.count ?? 0),
  ]);

  return {
    projects: projects.length,
    openProjects,
    datasets,
    analyses,
    reports,
    materials,
    methodsTotal,
    methodsLive,
    domains,
    courses,
    coursesAvailable,
  };
}
