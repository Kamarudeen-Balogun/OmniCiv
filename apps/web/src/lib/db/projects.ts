import "server-only";
import { getDbContext } from "@/lib/db/context";
import {
  resolveAccessibleProjectId,
  requireProjectEditor,
  myProjectRole,
} from "@/lib/db/project-access";
import { relativeTime } from "@/lib/db/relative-time";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Json, Tables, TablesInsert } from "@/lib/db/database.types";
import { MODULE_NAMES, resultSummary } from "@/lib/compute/result-meta";
import { resolveDatasetMethod, resolveDatasetGrid, methodHasWizardImport, type DatasetGrid } from "@/lib/compute/dataset-prefill";
import { screenUploadText } from "@/lib/import/screen";
import { IMPORT_SCHEMAS } from "@/lib/import/resolver";
import { BLANK_TEMPLATE_KEY } from "@/lib/data/project-templates";
import { isSeededProject } from "@/lib/data/projects";
import type {
  Analysis,
  AnalysisStatus,
  Dataset,
  DatasetStatus,
  Project,
  ProjectStatus,
  Report,
  ReportStatus,
} from "@/lib/data/projects";

/**
 * Live reads for Projects and their datasets / analyses / reports. Returns the
 * exact shapes the UI already renders, so pages swap the static `PROJECTS`
 * selectors for these `fetch*` calls with no other change. All rows are scoped
 * to the current workspace; we route by `slug` (e.g. /projects/riverside), not
 * by the raw uuid.
 *
 * The DB stores canonical lowercase statuses (a CHECK constraint); the UI shows
 * title-case labels. These maps are the single translation point.
 */
type DbClient = SupabaseClient<Database>;

const PROJECT_STATUS: Record<string, ProjectStatus> = {
  active: "Active",
  draft: "Draft",
  archived: "Archived",
};
const DATASET_STATUS: Record<string, DatasetStatus> = {
  valid: "Validated",
  pending: "Pending",
  invalid: "Failed",
};
const REPORT_STATUS: Record<string, ReportStatus> = {
  approved: "Final",
  sealed: "Final",
  draft: "Draft",
  in_review: "In review",
};
const ANALYSIS_STATUS: Record<string, AnalysisStatus> = {
  complete: "Verified",
  running: "Review",
  failed: "Review",
  queued: "Draft",
};

function toProject(
  r: Tables<"projects">,
  counts: { datasets: number; analyses: number; reports: number },
  shared = false,
  lastActivityAt: string | null = null,
): Project {
  return {
    id: r.slug ?? r.id,
    name: r.name,
    client: r.client ?? "",
    location: r.location ?? "",
    domain: r.domain_tags?.[0] ?? "General",
    status: PROJECT_STATUS[r.status] ?? "Draft",
    // "Updated" is the last activity, not the creation date: a project
    // worked on today reads as updated today even if it was created
    // months ago.
    updated: relativeTime(lastActivityAt ?? r.created_at),
    order: r.sort_order,
    lastActivityAt: lastActivityAt ?? r.created_at ?? null,
    datasets: counts.datasets,
    analyses: counts.analyses,
    reports: counts.reports,
    standards: r.standards ?? [],
    description: r.description ?? "",
    templateKey: r.template_key ?? null,
    shared,
    // Seeded demo example, not the owner's own work — see isSeededProject
    // (demo-workspace copies + the per-user onboarding copy). No data is
    // changed — the flag is derived on read.
    seeded: isSeededProject(r),
  };
}

function toDataset(r: Tables<"datasets">): Dataset {
  const payload = (r.data_payload as unknown as DatasetGrid | null) ?? null;
  const hasData =
    !!payload &&
    Array.isArray(payload.columns) &&
    payload.columns.length > 0 &&
    Array.isArray(payload.rows) &&
    payload.rows.length > 0;
  const method = resolveDatasetMethod(r.schema_key);
  return {
    id: r.slug ?? r.id,
    name: r.name,
    kind: r.schema_key ?? "",
    rows: r.row_count ?? 0,
    status: DATASET_STATUS[r.validation_status] ?? "Pending",
    standard: r.standard ?? "",
    updated: relativeTime(r.created_at),
    order: r.sort_order,
    hasData,
    // The wizard button only appears for a dataset whose kind resolves to a
    // method the wizard can actually import AND whose rows are stored; the
    // wizard itself re-validates the columns before filling anything. A
    // validatable-but-not-loadable method (consolidation: the wizard takes
    // derived indices, not trial rows) validates but shows no button.
    loadMethod: hasData && methodHasWizardImport(method) ? method : null,
  };
}

function toReport(r: Tables<"reports">, pages: number): Report {
  return {
    id: r.slug ?? r.id,
    name: r.title,
    status: REPORT_STATUS[r.status] ?? "Draft",
    pages,
    updated: relativeTime(r.created_at),
    order: r.sort_order,
    archived: r.archived_at != null,
  };
}

function toAnalysis(
  r: Pick<
    Tables<"analyses">,
    | "slug"
    | "id"
    | "method_key"
    | "status"
    | "created_at"
    | "sort_order"
    | "baseline_analysis_id"
  >,
  summary: string,
): Analysis {
  const baseName = MODULE_NAMES[r.method_key] ?? r.method_key;
  return {
    id: r.slug ?? r.id,
    // A saved analysis has no free-text title; name it honestly from the module
    // that produced it (falling back to the raw key for unknown modules).
    // A what-if variation is prefixed so two rows never share an identical
    // name in the list (2026-12-01: baseline and variation both read
    // "Beam analysis — reactions, SFD & BMD"); the change itself is named
    // on the detail page's variations list.
    name: r.baseline_analysis_id ? `Variation — ${baseName}` : baseName,
    module: r.method_key,
    status: ANALYSIS_STATUS[r.status] ?? "Draft",
    result: summary,
    updated: relativeTime(r.created_at),
    order: r.sort_order,
  };
}

/**
 * Resolve a project slug to its id — own workspace first, then any project
 * with that slug the caller can see (per-project invite). The workspace
 * alone no longer decides access; RLS enforces it on the shared lookup.
 */
async function resolveProjectId(
  db: DbClient,
  workspaceId: string,
  slug: string,
): Promise<string | null> {
  return resolveAccessibleProjectId(db, workspaceId, slug);
}

/** Projects the caller can see — own workspace plus projects shared with them
 *  (per-project invite) — as id/name/slug/standards rows. The shared query
 *  relies on RLS to return only accessible rows, exactly like fetchProjects
 *  (pre-migration it errors or returns nothing, and the own list still
 *  stands). Workspace-wide lists (reports, stats, export) must use this set,
 *  not the own workspace alone, or a shared project's reports vanish from
 *  /reports while its project page still lists them — fix 7, 2026-12-02:
 *  mide's /reports showed 1 (his Testing report) while the admin's shared
 *  Bamboo project held 2 more on its Reports tab and the dashboard rollup
 *  counted all 3. */
export async function fetchAccessibleProjectRows(
  db: SupabaseClient<Database>,
  workspaceId: string,
): Promise<{ id: string; name: string; slug: string | null; standards: string[] | null }[]> {
  const [ownRes, sharedRes] = await Promise.all([
    db.from("projects").select("id,name,slug,standards").eq("workspace_id", workspaceId),
    db.from("projects").select("id,name,slug,standards").neq("workspace_id", workspaceId),
  ]);
  if (ownRes.error) throw new Error(`fetchAccessibleProjectRows: ${ownRes.error.message}`);
  const own = ownRes.data ?? [];
  const shared = sharedRes.error ? [] : (sharedRes.data ?? []);
  return [...own, ...shared.filter((s) => !own.some((o) => o.id === s.id))];
}

/** All projects the caller can see — their own workspace plus projects
 *  shared with them — most-recent first, with child counts. */
export async function fetchProjects(): Promise<Project[]> {
  const { db, workspaceId } = await getDbContext();
  const [ownRes, sharedRes] = await Promise.all([
    db
      .from("projects")
      .select("*")
      .eq("workspace_id", workspaceId)
      .order("sort_order", { ascending: false })
      .order("created_at", { ascending: false })
      .order("id", { ascending: false }),
    db
      .from("projects")
      .select("*")
      .neq("workspace_id", workspaceId)
      .order("sort_order", { ascending: false })
      .order("created_at", { ascending: false })
      .order("id", { ascending: false }),
  ]);
  if (ownRes.error) throw new Error(`fetchProjects: ${ownRes.error.message}`);
  // Pre-migration the shared query errors (old RLS has no such path) or
  // returns nothing — either way the own list still stands.
  const own = ownRes.data ?? [];
  const shared = sharedRes.error ? [] : (sharedRes.data ?? []);
  const rows = [...own, ...shared.filter((s) => !own.some((o) => o.id === s.id))];
  if (rows.length === 0) return [];

  const ids = rows.map((p) => p.id);
  const [ds, ax, rp, rpLive] = await Promise.all([
    db.from("datasets").select("project_id,created_at").in("project_id", ids),
    db.from("analyses").select("project_id,created_at").in("project_id", ids),
    db.from("reports").select("project_id,created_at").in("project_id", ids),
    // Reports count excludes archived reports: the project tab's default view
    // hides them, and the dashboard rollup must agree with that tab (fix 7,
    // 2026-12-02). Pre-migration the archived_at column does not exist —
    // then the count falls back to all reports (nothing can be archived yet).
    db.from("reports").select("project_id").in("project_id", ids).is("archived_at", null),
  ]);
  const tally = (res: { data: { project_id: string }[] | null }) => {
    const m = new Map<string, number>();
    for (const row of res.data ?? []) m.set(row.project_id, (m.get(row.project_id) ?? 0) + 1);
    return m;
  };
  const dsBy = tally(ds);
  const axBy = tally(ax);
  let rpBy: Map<string, number>;
  if (!rpLive.error) {
    rpBy = tally(rpLive);
  } else if (/archived_at/i.test(rpLive.error.message)) {
    rpBy = tally(rp);
  } else {
    throw new Error(`fetchProjects.reports: ${rpLive.error.message}`);
  }
  // Last activity per project: the newest child created_at (dataset,
  // analysis or report) or the project's own creation when it has no
  // children yet. This is what "Most recent" sorts by.
  const lastActivity = new Map<string, string>();
  for (const row of rows) lastActivity.set(row.id, row.created_at);
  for (const res of [ds, ax, rp]) {
    for (const row of (res.data ?? []) as { project_id: string; created_at: string }[]) {
      const prev = lastActivity.get(row.project_id);
      if (!prev || (row.created_at && row.created_at > prev)) {
        lastActivity.set(row.project_id, row.created_at);
      }
    }
  }

  return rows.map((p) =>
    toProject(
      p,
      {
        datasets: dsBy.get(p.id) ?? 0,
        analyses: axBy.get(p.id) ?? 0,
        reports: rpBy.get(p.id) ?? 0,
      },
      p.workspace_id !== workspaceId,
      lastActivity.get(p.id) ?? null,
    ),
  );
}

/** One project by slug, with exact child counts. */
export async function fetchProject(slug: string): Promise<Project | null> {
  const { db, workspaceId } = await getDbContext();
  const projectId = await resolveProjectId(db, workspaceId, slug);
  if (!projectId) return null;
  const { data: row, error } = await db
    .from("projects")
    .select("*")
    .eq("id", projectId)
    .maybeSingle();
  if (error) throw new Error(`fetchProject(${slug}): ${error.message}`);
  if (!row) return null;

  const head = { count: "exact" as const, head: true };
  const [ds, ax, rp] = await Promise.all([
    db.from("datasets").select("*", head).eq("project_id", row.id),
    db.from("analyses").select("*", head).eq("project_id", row.id),
    db.from("reports").select("*", head).eq("project_id", row.id),
  ]);
  // Last activity, as in fetchProjects: the newest child created_at.
  const [dsAt, axAt, rpAt] = await Promise.all([
    db.from("datasets").select("created_at").eq("project_id", row.id).order("created_at", { ascending: false }).limit(1).maybeSingle(),
    db.from("analyses").select("created_at").eq("project_id", row.id).order("created_at", { ascending: false }).limit(1).maybeSingle(),
    db.from("reports").select("created_at").eq("project_id", row.id).order("created_at", { ascending: false }).limit(1).maybeSingle(),
  ]);
  const lastActivityAt = [row.created_at, dsAt.data?.created_at, axAt.data?.created_at, rpAt.data?.created_at]
    .filter((v): v is string => typeof v === "string" && v.length > 0)
    .sort()
    .pop() ?? null;
  return toProject(
    row,
    {
      datasets: ds.count ?? 0,
      analyses: ax.count ?? 0,
      reports: rp.count ?? 0,
    },
    row.workspace_id !== workspaceId,
    lastActivityAt,
  );
}

export async function fetchDatasets(projectSlug: string): Promise<Dataset[]> {
  const { db, workspaceId } = await getDbContext();
  const projectId = await resolveProjectId(db, workspaceId, projectSlug);
  if (!projectId) return [];
  const { data, error } = await db
    .from("datasets")
    .select("*")
    .eq("project_id", projectId)
    .order("sort_order", { ascending: false })
    .order("created_at", { ascending: false })
    .order("id", { ascending: false });
  if (error) throw new Error(`fetchDatasets(${projectSlug}): ${error.message}`);
  return (data ?? []).map(toDataset);
}

export type DatasetGridLoad = {
  id: string;
  name: string;
  schemaKey: string | null;
  /** Stored grid, or null when the dataset was registered without pasted rows
   *  (or before the data_payload migration). The wizard validates the columns
   *  against the method before filling anything. */
  grid: DatasetGrid | null;
};

/**
 * One dataset with its stored rows, for the wizard's "Load into wizard"
 * prefill. Reads the payload best-effort: a dataset from before the
 * data_payload migration simply has no grid, and the wizard says so.
 */
export async function fetchDatasetGrid(
  projectSlug: string,
  datasetSlug: string,
): Promise<DatasetGridLoad | null> {
  const { db, workspaceId } = await getDbContext();
  const projectId = await resolveProjectId(db, workspaceId, projectSlug);
  if (!projectId) return null;
  // select("*") expands over the columns that exist, so this read works
  // before the data_payload migration too — the payload is simply absent.
  const { data: row, error } = await db
    .from("datasets")
    .select("*")
    .eq("project_id", projectId)
    .eq("slug", datasetSlug)
    .maybeSingle();
  if (error) throw new Error(`fetchDatasetGrid(${datasetSlug}): ${error.message}`);
  if (!row) return null;
  const payload = (row.data_payload as unknown as DatasetGrid | null) ?? null;
  const grid =
    payload &&
    Array.isArray(payload.columns) &&
    Array.isArray(payload.rows) &&
    payload.rows.length > 0
      ? payload
      : null;
  return { id: row.id, name: row.name, schemaKey: row.schema_key ?? null, grid };
}

export async function fetchAnalyses(projectSlug: string): Promise<Analysis[]> {
  const { db, workspaceId } = await getDbContext();
  const projectId = await resolveProjectId(db, workspaceId, projectSlug);
  if (!projectId) return [];
  // Explicit columns only: `select("*")` used to drag every analysis's full
  // `result_payload` snapshot (the whole worked example JSON) over the wire
  // for a list that never renders it — the summary comes from the
  // `analysis_results` query below. On a throttled free tier that payload
  // dominated the list's cost.
  // `sort_order` alone is not a total order: two concurrent saves can
  // share a slot (see persistAnalysis), and Postgres orders tied rows
  // arbitrarily — the list could then order them differently on two loads.
  // created_at + id make the order deterministic on every load.
  const { data, error } = await db
    .from("analyses")
    .select("slug,id,method_key,status,created_at,sort_order,baseline_analysis_id")
    .eq("project_id", projectId)
    .order("sort_order", { ascending: false })
    .order("created_at", { ascending: false })
    .order("id", { ascending: false });
  if (error) throw new Error(`fetchAnalyses(${projectSlug}): ${error.message}`);
  const rows = data ?? [];
  if (rows.length === 0) return [];

  // One extra query for every result row across these analyses (no N+1), then a
  // compact per-analysis summary like "φ′ = 24.32°, c′ = 25.82 kPa" — the real
  // headline numbers, not a placeholder.
  const { data: resultRows } = await db
    .from("analysis_results")
    .select("analysis_id,key,value,unit,display_order")
    .in(
      "analysis_id",
      rows.map((r) => r.id),
    )
    .order("display_order", { ascending: true });
  type ResRow = NonNullable<typeof resultRows>[number];
  const byAnalysis = new Map<string, ResRow[]>();
  for (const rr of resultRows ?? []) {
    const list = byAnalysis.get(rr.analysis_id) ?? [];
    list.push(rr);
    byAnalysis.set(rr.analysis_id, list);
  }
  return rows.map((r) => toAnalysis(r, resultSummary(byAnalysis.get(r.id) ?? [])));
}

/** A report in the workspace-wide list: carries its parent project's name and
 *  standards, and a real section count. */
export type WorkspaceReport = {
  id: string;
  title: string;
  project: string;
  projectSlug: string;
  sections: number;
  standards: string[];
  status: ReportStatus;
  updated: string;
  order: number;
  /** Archived (hidden from the reports lists) — orthogonal to status. */
  archived: boolean;
};

/** Every report across the workspace, most-recent first, joined to its project
 *  (name + standards) with a real `report_sections` count. Four queries total,
 *  no N+1. Honestly returns [] for a workspace with no reports yet. Archived
 *  reports are hidden by default; pass includeArchived to list them too (the
 *  /reports Archived filter). Scoped to every project the caller can see —
 *  own workspace PLUS shared projects (fetchAccessibleProjectRows) — so the
 *  list agrees with the project tabs and the dashboard rollup (fix 7). */
export async function fetchWorkspaceReports(opts?: {
  includeArchived?: boolean;
}): Promise<WorkspaceReport[]> {
  const { db, workspaceId } = await getDbContext();
  const projects = await fetchAccessibleProjectRows(db, workspaceId);
  if (projects.length === 0) return [];
  const projectById = new Map(projects.map((p) => [p.id, p]));

  const { data: reportRows, error: rErr } = await db
    .from("reports")
    .select("*")
    .in("project_id", projects.map((p) => p.id))
    .order("sort_order", { ascending: false })
    .order("created_at", { ascending: false })
    .order("id", { ascending: false });
  if (rErr) throw new Error(`fetchWorkspaceReports.reports: ${rErr.message}`);
  const reports = (reportRows ?? []).filter(
    (r) => opts?.includeArchived || r.archived_at == null,
  );
  if (reports.length === 0) return [];

  const { data: sections } = await db
    .from("report_sections")
    .select("report_id")
    .in("report_id", reports.map((r) => r.id));
  const sectionsBy = new Map<string, number>();
  for (const s of sections ?? []) sectionsBy.set(s.report_id, (sectionsBy.get(s.report_id) ?? 0) + 1);

  return reports.map((r) => {
    const project = projectById.get(r.project_id);
    return {
      id: r.slug ?? r.id,
      title: r.title,
      project: project?.name ?? "",
      projectSlug: project?.slug ?? project?.id ?? "",
      sections: sectionsBy.get(r.id) ?? 0,
      standards: project?.standards ?? [],
      status: REPORT_STATUS[r.status] ?? "Draft",
      updated: relativeTime(r.created_at),
      order: r.sort_order,
      archived: r.archived_at != null,
    };
  });
}

/** An analysis in the workspace-wide list: carries its parent project's name
 *  and slug so the ⌘K palette can jump straight to it. */
export type WorkspaceAnalysis = {
  id: string;
  projectSlug: string;
  projectName: string;
  name: string;
  module: string;
  status: AnalysisStatus;
  result: string;
  updated: string;
  order: number;
};

/** Every analysis across the workspace, most-recent first, joined to its
 *  project. Four queries total, no N+1 — the same shape as
 *  fetchWorkspaceReports. */
export async function fetchWorkspaceAnalyses(): Promise<WorkspaceAnalysis[]> {
  const { db, workspaceId } = await getDbContext();
  const { data: projectRows, error: pErr } = await db
    .from("projects")
    .select("id,name,slug")
    .eq("workspace_id", workspaceId);
  if (pErr) throw new Error(`fetchWorkspaceAnalyses.projects: ${pErr.message}`);
  const projects = projectRows ?? [];
  if (projects.length === 0) return [];
  const projectById = new Map(projects.map((p) => [p.id, p]));

  // Explicit columns only — never drag result_payload over the wire for a list.
  const { data, error } = await db
    .from("analyses")
    .select("slug,id,method_key,status,created_at,sort_order,project_id,baseline_analysis_id")
    .in(
      "project_id",
      projects.map((p) => p.id),
    )
    .order("sort_order", { ascending: false })
    .order("created_at", { ascending: false })
    .order("id", { ascending: false });
  if (error) throw new Error(`fetchWorkspaceAnalyses.analyses: ${error.message}`);
  const rows = data ?? [];
  if (rows.length === 0) return [];

  const { data: resultRows } = await db
    .from("analysis_results")
    .select("analysis_id,key,value,unit,display_order")
    .in(
      "analysis_id",
      rows.map((r) => r.id),
    )
    .order("display_order", { ascending: true });
  type ResRow = NonNullable<typeof resultRows>[number];
  const byAnalysis = new Map<string, ResRow[]>();
  for (const rr of resultRows ?? []) {
    const list = byAnalysis.get(rr.analysis_id) ?? [];
    list.push(rr);
    byAnalysis.set(rr.analysis_id, list);
  }

  return rows.map((r) => {
    const project = projectById.get(r.project_id);
    return {
      ...toAnalysis(r, resultSummary(byAnalysis.get(r.id) ?? [])),
      projectSlug: project?.slug ?? project?.id ?? "",
      projectName: project?.name ?? "",
    };
  });
}

/** A saved analysis with its structured headline results — the shape the
 * load-combination wizard needs to link a case value to a real solved
 * number (analysis + result key), instead of re-typing it. Values come
 * from `analysis_results`, so a linked value is always an engine result,
 * never a hand-typed copy. */
export type LinkableResult = { key: string; value: number; unit: string | null };
export type LinkableAnalysis = {
  id: string; // analysis slug
  projectSlug: string;
  projectName: string;
  name: string; // module name, e.g. "Beam analysis"
  module: string;
  results: LinkableResult[];
};

export async function fetchLinkableAnalyses(): Promise<LinkableAnalysis[]> {
  const { db, workspaceId } = await getDbContext();
  const { data: projectRows, error: pErr } = await db
    .from("projects")
    .select("id,name,slug")
    .eq("workspace_id", workspaceId);
  if (pErr) throw new Error(`fetchLinkableAnalyses.projects: ${pErr.message}`);
  const projects = projectRows ?? [];
  if (projects.length === 0) return [];
  const projectById = new Map(projects.map((p) => [p.id, p]));

  const { data, error } = await db
    .from("analyses")
    .select("slug,id,method_key,project_id")
    .in(
      "project_id",
      projects.map((p) => p.id),
    )
    .order("sort_order", { ascending: false })
    .order("created_at", { ascending: false })
    .order("id", { ascending: false });
  if (error) throw new Error(`fetchLinkableAnalyses.analyses: ${error.message}`);
  const rows = data ?? [];
  if (rows.length === 0) return [];

  const { data: resultRows } = await db
    .from("analysis_results")
    .select("analysis_id,key,value,unit,display_order")
    .in(
      "analysis_id",
      rows.map((r) => r.id),
    )
    .order("display_order", { ascending: true });
  const byAnalysis = new Map<string, LinkableResult[]>();
  for (const rr of resultRows ?? []) {
    const list = byAnalysis.get(rr.analysis_id) ?? [];
    if (typeof rr.value === "number" && Number.isFinite(rr.value)) {
      list.push({ key: rr.key, value: rr.value, unit: rr.unit });
    }
    byAnalysis.set(rr.analysis_id, list);
  }

  return rows
    .map((r) => {
      const project = projectById.get(r.project_id);
      return {
        id: r.slug ?? r.id,
        projectSlug: project?.slug ?? project?.id ?? "",
        projectName: project?.name ?? "",
        name: MODULE_NAMES[r.method_key] ?? r.method_key,
        module: r.method_key,
        results: byAnalysis.get(r.id) ?? [],
      };
    })
    .filter((a) => a.results.length > 0);
}

/** A dataset in the workspace-wide list: carries its parent project's name and
 *  slug so the ⌘K palette can jump straight to the project's data page. */
export type WorkspaceDataset = {
  id: string;
  projectSlug: string;
  projectName: string;
  name: string;
  kind: string;
  rows: number;
  status: DatasetStatus;
  standard: string;
  updated: string;
  order: number;
};

/** Every dataset across the workspace, most-recent first, joined to its
 *  project. Two queries total, no N+1. */
export async function fetchWorkspaceDatasets(): Promise<WorkspaceDataset[]> {
  const { db, workspaceId } = await getDbContext();
  const { data: projectRows, error: pErr } = await db
    .from("projects")
    .select("id,name,slug")
    .eq("workspace_id", workspaceId);
  if (pErr) throw new Error(`fetchWorkspaceDatasets.projects: ${pErr.message}`);
  const projects = projectRows ?? [];
  if (projects.length === 0) return [];
  const projectById = new Map(projects.map((p) => [p.id, p]));

  const { data, error } = await db
    .from("datasets")
    .select("*")
    .in(
      "project_id",
      projects.map((p) => p.id),
    )
    .order("sort_order", { ascending: false })
    .order("created_at", { ascending: false })
    .order("id", { ascending: false });
  if (error) throw new Error(`fetchWorkspaceDatasets.datasets: ${error.message}`);
  return (data ?? []).map((r) => {
    const project = projectById.get(r.project_id);
    return {
      ...toDataset(r),
      projectSlug: project?.slug ?? project?.id ?? "",
      projectName: project?.name ?? "",
    };
  });
}

/** Reports for a project. "pages" is derived honestly from the number of
 *  report_sections (0 until sections are authored) — never a fabricated count.
 *  Archived reports are hidden by default; pass includeArchived to list them
 *  too (the Reports tab's Archived filter). select("*") expands over the
 *  columns that exist, so before the archived_at migration the rows simply
 *  carry no archived_at and read as not archived. */
export async function fetchReports(
  projectSlug: string,
  opts?: { includeArchived?: boolean },
): Promise<Report[]> {
  const { db, workspaceId } = await getDbContext();
  const projectId = await resolveProjectId(db, workspaceId, projectSlug);
  if (!projectId) return [];
  const { data: reports, error } = await db
    .from("reports")
    .select("*")
    .eq("project_id", projectId)
    .order("sort_order", { ascending: false })
    .order("created_at", { ascending: false })
    .order("id", { ascending: false });
  if (error) throw new Error(`fetchReports(${projectSlug}): ${error.message}`);
  const rows = (reports ?? []).filter((r) => opts?.includeArchived || r.archived_at == null);
  if (rows.length === 0) return [];

  const ids = rows.map((r) => r.id);
  const { data: sections } = await db
    .from("report_sections")
    .select("report_id")
    .in("report_id", ids);
  const pagesBy = new Map<string, number>();
  for (const s of sections ?? []) pagesBy.set(s.report_id, (pagesBy.get(s.report_id) ?? 0) + 1);

  return rows.map((r) => toReport(r, pagesBy.get(r.id) ?? 0));
}

// ── Writes ────────────────────────────────────────────────────────────────

export type SimpleWriteResult = { ok: true } | { ok: false; error: string };

/** UI status label → the canonical lowercase value the DB CHECK constraint
 *  accepts. The inverse of PROJECT_STATUS above. */
const PROJECT_STATUS_DB: Record<ProjectStatus, string> = {
  Active: "active",
  Draft: "draft",
  Archived: "archived",
};

export type CreateProjectInput = {
  name: string;
  client?: string;
  location?: string;
  domain?: string; // department display name, e.g. "Geotechnical"
  description?: string;
  /** Template key from lib/data/project-templates.ts; blank/absent → null. */
  templateKey?: string;
};

export type CreateProjectResult =
  | { ok: true; slug: string; name: string }
  | { ok: false; error: string };

/** URL-safe slug from a free-text name: lowercase, non-alphanumerics → single
 *  dashes, trimmed, capped so a very long name can't make an unwieldy path. */
function slugify(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48)
    .replace(/-+$/g, "");
}

/**
 * Create a project in the current workspace and return its slug. This is the
 * write half of the Projects layer — the "name your project" path the user asked
 * for. The slug is derived from the name and made unique across ALL projects
 * (append -2, -3, …); the DB index projects_slug_uniq is global on slug, so a
 * per-workspace check would still collide on the second same-named project
 * (same bug as datasets, fixed 2026-12-06). sort_order is max+1 so the new
 * project sorts newest-first exactly like `fetchProjects` expects. New projects
 * start as drafts with no standards attached yet.
 *
 * The pre-check below only sees rows the caller can read (RLS), but the
 * unique index is global — a slug can already be taken by a project in a
 * workspace the caller cannot see. So the insert itself is the authority:
 * on a unique violation we bump the suffix and retry (at most 10 tries).
 */
export async function createProject(input: CreateProjectInput): Promise<CreateProjectResult> {
  const name = input.name?.trim();
  if (!name) return { ok: false, error: "Give the project a name." };

  const { db, workspaceId, userId } = await getDbContext();

  // Unique slug across all projects (the DB index is global on slug).
  const base = slugify(name) || "project";
  const { data: existing, error: exErr } = await db
    .from("projects")
    .select("slug")
    .like("slug", `${base}%`);
  if (exErr) return { ok: false, error: `Could not create project: ${exErr.message}` };
  const taken = new Set((existing ?? []).map((r) => r.slug));
  let slug = base;
  let suffix = 2;
  for (; taken.has(slug); suffix++) slug = `${base}-${suffix}`;

  // Newest sorts first (fetchProjects orders by sort_order desc).
  const { data: maxRow } = await db
    .from("projects")
    .select("sort_order")
    .eq("workspace_id", workspaceId)
    .order("sort_order", { ascending: false })
    .limit(1)
    .maybeSingle();
  const sortOrder = (maxRow?.sort_order ?? 0) + 1;

  const templateKey =
    input.templateKey && input.templateKey !== BLANK_TEMPLATE_KEY ? input.templateKey : null;

  for (let attempt = 0; attempt < 10; attempt++) {
    const row: TablesInsert<"projects"> = {
      slug,
      workspace_id: workspaceId,
      created_by: userId,
      name,
      client: input.client?.trim() || null,
      location: input.location?.trim() || null,
      domain_tags: input.domain ? [input.domain] : [],
      status: "draft",
      standards: [],
      description: input.description?.trim() || null,
      template_key: templateKey,
      sort_order: sortOrder,
    };
    const { error } = await db.from("projects").insert(row);
    if (!error) return { ok: true, slug, name };
    if (isUniqueViolation(error)) {
      slug = `${base}-${suffix++}`;
      continue;
    }
    return { ok: false, error: `Could not create project: ${error.message}` };
  }
  return { ok: false, error: "Could not find a free name for this project — try a different name." };
}

/** True when a DB error is a unique-constraint violation on a slug. */
function isUniqueViolation(error: { message?: string }): boolean {
  return /duplicate key value violates unique constraint/i.test(error.message ?? "");
}

export type CreateDatasetInput = {
  projectSlug: string;
  name: string;
  kind?: string; // schema_key, free text (e.g. "triaxial-cu", "atterberg")
  standard?: string; // source standard label (e.g. "BS 1377-2")
  data?: string; // optional pasted CSV/TSV — used to count rows and detect columns
  /** True when the data came from a picked file rather than a paste. */
  upload?: boolean;
};
export type CreateDatasetResult =
  | { ok: true; slug: string; name: string; corrections?: string[]; storedAs?: string | null }
  | { ok: false; error: string };

/** Pasted rows are stored so "Load into wizard" has real data to load. A
 *  pasted table is small lab data, not a warehouse dump — cap what we keep. */
const DATASET_STORED_ROWS_MAX = 500;

/**
 * Parse pasted delimited text into an honest row count + detected columns,
 * plus the grid itself (header + data rows) for wizard loading. The split is
 * deliberately the same naive delimiter split the preview uses, so what the
 * user saw counted is what gets stored; the wizard's column resolver — not
 * this parser — decides whether the columns fit a method. The first
 * non-empty line is treated as the header.
 */
function parsePastedData(text: string): {
  rowCount: number;
  columns: string[];
  grid: DatasetGrid | null;
} | null {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  if (lines.length === 0) return null;
  const first = lines[0];
  const delim = first.includes("\t") ? "\t" : first.includes(",") ? "," : first.includes(";") ? ";" : ",";
  const columns = first
    .split(delim)
    .map((c) => c.trim())
    .filter(Boolean);
  const rows = lines
    .slice(1, 1 + DATASET_STORED_ROWS_MAX)
    .map((l) => l.split(delim).map((c) => c.trim()));
  const rowCount = Math.max(0, lines.length - 1); // first line is the header
  const grid: DatasetGrid | null =
    columns.length > 0 && rows.length > 0 ? { columns, rows } : null;
  return { rowCount, columns, grid };
}

/**
 * Register a dataset in a project. This is the write half behind the "Upload"
 * action on the project Data tab. Every upload is screened BEFORE anything
 * is stored (size/binary/markup/formula checks in lib/import/screen — the
 * file is treated as plain text and never executed), and it is stored under
 * a random name, never the user's filename. When the kind matches a known
 * import schema, the grid is run through that schema's resolver at
 * registration: near-miss headers are corrected to the canonical columns
 * (the corrections are reported, never silent), and a grid that doesn't fit
 * the declared kind is refused outright instead of registering as a pending
 * record that can only fail later. A kind with no schema keeps the old
 * lenient path (screened, stored as pasted). The slug is unique across ALL
 * projects — the DB index datasets_slug_uniq is global on slug, so the
 * collision check must not filter by project (loading the same samples
 * into a second project used to fail with a duplicate-key error) — and
 * sort_order is max+1 so it sorts newest-first exactly like `fetchDatasets`.
 */
export async function createDataset(input: CreateDatasetInput): Promise<CreateDatasetResult> {
  const name = input.name?.trim();
  if (!name) return { ok: false, error: "Give the dataset a name." };

  const { db, workspaceId, userId } = await getDbContext();
  const projectId = await resolveProjectId(db, workspaceId, input.projectSlug);
  if (!projectId) return { ok: false, error: "Project not found." };
  const editError = await requireProjectEditor(db, userId, projectId);
  if (editError) return { ok: false, error: editError };

  // Screen the upload first: nothing is stored until it passes.
  let storedAs: string | null = null;
  if (input.data) {
    const screened = screenUploadText(input.data);
    if (!screened.ok) return { ok: false, error: screened.error };
    storedAs = screened.storedAs;
  }

  // Unique slug across all projects — the DB index is global on slug
  // (append -2, -3, … on collision).
  const base = slugify(name) || "dataset";
  const { data: existing, error: exErr } = await db
    .from("datasets")
    .select("slug")
    .like("slug", `${base}%`);
  if (exErr) return { ok: false, error: `Could not create dataset: ${exErr.message}` };
  const taken = new Set((existing ?? []).map((r) => r.slug));
  let slug = base;
  let suffix = 2;
  for (; taken.has(slug); suffix++) slug = `${base}-${suffix}`;

  const { data: maxRow } = await db
    .from("datasets")
    .select("sort_order")
    .eq("project_id", projectId)
    .order("sort_order", { ascending: false })
    .limit(1)
    .maybeSingle();
  const sortOrder = (maxRow?.sort_order ?? 0) + 1;

  const summary = input.data ? parsePastedData(input.data) : null;

  // When the kind matches a known schema, resolve the grid now: correct
  // near-miss headers to the canonical columns and refuse a grid that
  // doesn't fit the declared kind. The stored grid is the RESOLVED one —
  // canonical headers, clean numbers — so what was accepted is exactly
  // what the wizard will load.
  let storedGrid: DatasetGrid | null = summary?.grid ?? null;
  let corrections: string[] = [];
  let method: string | null = null;
  if (summary?.grid) {
    method = input.kind ? resolveDatasetMethod(input.kind) : null;
    if (method) {
      const resolved = resolveDatasetGrid(summary.grid, method);
      if (!resolved.ok) {
        return {
          ok: false,
          error: `Doesn't fit the “${IMPORT_SCHEMAS[method].title}” structure: ${resolved.error ?? "the columns don't match."}`,
        };
      }
      const schema = IMPORT_SCHEMAS[method];
      storedGrid = {
        columns: schema.fields.map((f) => f.label),
        rows: resolved.rows.map((r) => schema.fields.map((f) => String(r[f.key]))),
      };
      corrections = resolved.warnings ?? [];
    }
  }

  // The validation report says how many rows were actually stored — the
  // count is only honest once the payload write succeeds (see below).
  const buildReport = (stored: number): Json => ({
    mode: "manual",
    source: input.upload ? "upload" : "paste",
    stored_as: storedAs,
    method,
    columns: storedGrid?.columns ?? [],
    rows_counted: summary?.rowCount ?? 0,
    rows_stored: stored,
    corrections,
    note:
      stored > 0
        ? method
          ? `Screened on upload and matched to the “${IMPORT_SCHEMAS[method].title}” structure — headers corrected where needed (see corrections). Run Validate to confirm the validated state.`
          : `Screened on upload and stored. No schema matches this kind — run Validate to check it against a method.`
        : "Registered without data.",
  });
  const validationReport: Json | null = summary ? buildReport(storedGrid?.rows.length ?? 0) : null;

  // Insert with retry on a slug collision: the pre-check above only sees
  // rows the caller can read (RLS), but datasets_slug_uniq is global — a
  // slug can already be taken by a dataset in another workspace the caller
  // cannot see (a non-admin loading a sample whose slug another workspace
  // already holds hits exactly this). The insert is the authority.
  for (let attempt = 0; attempt < 10; attempt++) {
    const row: TablesInsert<"datasets"> = {
      project_id: projectId,
      created_by: userId,
      name,
      slug,
      schema_key: input.kind?.trim() || null,
      standard: input.standard?.trim() || null,
      source: input.upload ? "upload" : "manual",
      validation_status: "pending",
      row_count: summary?.rowCount ?? 0,
      storage_path: storedAs,
      validation_report: validationReport,
      data_payload: (storedGrid ?? null) as unknown as Json | null,
      sort_order: sortOrder,
    };
    let { error } = await db.from("datasets").insert(row);
    if (error && /data_payload/i.test(error.message)) {
      // Migration 20261130193000 not applied yet: the column doesn't exist, so
      // register without stored rows (the dataset simply offers no "Load into
      // wizard" until then) instead of failing the registration.
      const fallback: TablesInsert<"datasets"> = {
        ...row,
        data_payload: undefined,
        validation_report: summary ? buildReport(0) : null,
      };
      ({ error } = await db.from("datasets").insert(fallback));
    }
    if (!error) return { ok: true, slug, name, corrections, storedAs };
    if (isUniqueViolation(error)) {
      slug = `${base}-${suffix++}`;
      continue;
    }
    return { ok: false, error: `Could not create dataset: ${error.message}` };
  }
  return { ok: false, error: "Could not find a free name for this dataset — try a different name." };
}

export type ValidateDatasetResult =
  | {
      ok: true;
      /** The status the row now carries. */
      status: "Validated" | "Failed";
      /** Wizard method the kind resolved to, or null when it matched none. */
      method: string | null;
      rowsChecked: number;
      rowsValid: number;
      rowsSkipped: number;
      warnings: string[];
      /** Honest reason when the verdict is Failed, null when Validated. */
      reason: string | null;
    }
  | { ok: false; error: string };

/**
 * Validate a dataset against the calculation method its kind points to.
 *
 * This is the write half that was missing: datasets were created "pending"
 * and nothing ever moved them. Validation runs the stored grid through the
 * same column resolver the wizard's "Load into wizard" uses, so a dataset
 * and a file import are judged identically. The verdict is written to the
 * row (validation_status + validation_report) — never valid unless the
 * resolver actually passed: a kind that matches no method, a dataset with
 * no stored rows, and columns that don't fit all land in "invalid" with
 * the reason in the report. Editor-only (same gate as createDataset);
 * the RLS "datasets: update edit" policy allows owner/editor updates.
 */
export async function validateDataset(input: {
  projectSlug: string;
  datasetSlug: string;
}): Promise<ValidateDatasetResult> {
  const { db, workspaceId, userId } = await getDbContext();
  const projectId = await resolveProjectId(db, workspaceId, input.projectSlug);
  if (!projectId) return { ok: false, error: "Project not found." };
  const editError = await requireProjectEditor(db, userId, projectId);
  if (editError) return { ok: false, error: editError };

  const { data: row, error: fetchError } = await db
    .from("datasets")
    .select("id, schema_key, data_payload")
    .eq("project_id", projectId)
    .eq("slug", input.datasetSlug)
    .maybeSingle();
  if (fetchError) return { ok: false, error: `Could not load dataset: ${fetchError.message}` };
  if (!row) return { ok: false, error: "Dataset not found." };

  const kind = row.schema_key?.trim() || "";
  const method = kind ? resolveDatasetMethod(kind) : null;
  const payload = (row.data_payload as unknown as DatasetGrid | null) ?? null;
  const columns = payload && Array.isArray(payload.columns) ? payload.columns : [];
  const storedRows = payload && Array.isArray(payload.rows) ? payload.rows.length : 0;

  let status: "valid" | "invalid";
  let reason: string | null = null;
  let rowsValid = 0;
  let rowsSkipped = 0;
  let warnings: string[] = [];

  if (!kind) {
    status = "invalid";
    reason =
      "No kind set — give the dataset a kind (e.g. triaxial-cu, sieve) so it can be matched to a calculation method.";
  } else if (!method) {
    status = "invalid";
    reason = `Kind "${kind}" doesn't match any calculation method — check the spelling against a method the wizard supports.`;
  } else if (storedRows === 0) {
    status = "invalid";
    reason = "No stored rows to validate — this dataset was registered without pasted rows.";
  } else {
    const result = resolveDatasetGrid(payload, method);
    if (!result.ok) {
      status = "invalid";
      reason = result.error ?? "The stored columns don't fit this method.";
      warnings = result.warnings ?? [];
    } else {
      status = "valid";
      rowsValid = result.rows.length;
      rowsSkipped = Math.max(0, storedRows - result.rows.length);
      warnings = result.warnings ?? [];
    }
  }

  const report: Json = {
    mode: "schema-check",
    method,
    kind: kind || null,
    columns,
    rows_checked: storedRows,
    rows_valid: rowsValid,
    rows_skipped: rowsSkipped,
    warnings,
    reason,
    validated_at: new Date().toISOString(),
  };
  const { error: updateError } = await db
    .from("datasets")
    .update({ validation_status: status, validation_report: report })
    .eq("id", row.id);
  if (updateError) {
    return { ok: false, error: `Could not save the validation result: ${updateError.message}` };
  }

  return {
    ok: true,
    status: status === "valid" ? "Validated" : "Failed",
    method,
    rowsChecked: storedRows,
    rowsValid,
    rowsSkipped,
    warnings,
    reason,
  };
}

export type DeleteDatasetResult =
  | {
      ok: true;
      /** Name of the deleted dataset, for the toast. */
      name: string;
      /** Analyses that referenced the dataset — they keep their numbers and
       * lose only the dataset link. */
      unlinked: number;
    }
  | { ok: false; error: string };

/**
 * Permanently delete one dataset from a project. Editor-only (same gate as
 * createDataset/validateDataset). Analyses made from the dataset keep their
 * numbers: their dataset_id is cleared first — the dataset link is display
 * provenance only (see fetchAnalysisSource) — so the foreign key never
 * blocks the delete and no analysis is lost with it. The stored rows go
 * with the dataset.
 */
export async function deleteDataset(input: {
  projectSlug: string;
  datasetSlug: string;
}): Promise<DeleteDatasetResult> {
  const { db, workspaceId, userId } = await getDbContext();
  const projectId = await resolveProjectId(db, workspaceId, input.projectSlug);
  if (!projectId) return { ok: false, error: "Project not found." };
  const editError = await requireProjectEditor(db, userId, projectId);
  if (editError) return { ok: false, error: editError };

  const { data: row, error: fetchError } = await db
    .from("datasets")
    .select("id, name")
    .eq("project_id", projectId)
    .eq("slug", input.datasetSlug)
    .maybeSingle();
  if (fetchError) return { ok: false, error: `Could not load dataset: ${fetchError.message}` };
  if (!row) return { ok: false, error: "Dataset not found." };

  // Unlink analyses first: dataset_id is display provenance only, and the
  // foreign key would otherwise block the delete. Count them so the caller
  // can say so honestly.
  const { data: linked, error: linkError } = await db
    .from("analyses")
    .select("id")
    .eq("project_id", projectId)
    .eq("dataset_id", row.id);
  if (linkError) return { ok: false, error: `Could not check linked analyses: ${linkError.message}` };
  const unlinked = (linked ?? []).length;
  if (unlinked > 0) {
    const { error: unlinkError } = await db
      .from("analyses")
      .update({ dataset_id: null })
      .eq("project_id", projectId)
      .eq("dataset_id", row.id);
    if (unlinkError) return { ok: false, error: `Could not unlink analyses: ${unlinkError.message}` };
  }

  const { error: deleteError } = await db.from("datasets").delete().eq("id", row.id);
  if (deleteError) return { ok: false, error: `Could not delete dataset: ${deleteError.message}` };
  return { ok: true, name: row.name, unlinked };
}

/**
 * Move a project between lifecycle stages (Active / Draft / Archived). This is
 * the write behind the project's status control. Owner only — a viewer or
 * editor does not move the project's stage.
 */
export async function setProjectStatus(input: {
  slug: string;
  status: ProjectStatus;
}): Promise<SimpleWriteResult> {
  const { db, workspaceId, userId } = await getDbContext();
  const projectId = await resolveProjectId(db, workspaceId, input.slug);
  if (!projectId) return { ok: false, error: "Project not found." };
  const role = await myProjectRole(db, userId, projectId);
  if (role !== "owner") {
    return { ok: false, error: "Only the project owner can change the project's stage." };
  }
  const dbStatus = PROJECT_STATUS_DB[input.status];
  if (!dbStatus) return { ok: false, error: `Unknown status "${input.status}".` };

  const { error } = await db.from("projects").update({ status: dbStatus }).eq("id", projectId);
  if (error) return { ok: false, error: `Could not update status: ${error.message}` };
  return { ok: true };
}

/**
 * Permanently delete a project and everything under it. The database cascades
 * the delete to the project's analyses (and their results, plots and
 * provenance), datasets, and reports (and their sections) — one scoped delete
 * removes the whole tree. This is irreversible; the UI guards it behind a
 * type-the-name confirmation that shows the blast radius first.
 *
 * Scoped to the project the caller can manage: only the project owner can
 * delete it, so a shared project can never be deleted by a viewer or editor.
 */
export async function deleteProject(input: { slug: string }): Promise<SimpleWriteResult> {
  const { db, workspaceId, userId } = await getDbContext();
  const projectId = await resolveProjectId(db, workspaceId, input.slug);
  if (!projectId) return { ok: false, error: "Project not found." };
  const role = await myProjectRole(db, userId, projectId);
  if (role !== "owner") {
    return { ok: false, error: "Only the project owner can delete the project." };
  }

  const { error } = await db.from("projects").delete().eq("id", projectId);
  if (error) return { ok: false, error: `Could not delete project: ${error.message}` };
  return { ok: true };
}
