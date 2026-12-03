import "server-only";
import { getDbContext } from "@/lib/db/context";
import { emitWebhookEvent } from "@/lib/webhooks/deliver";
import { analysisUrl } from "@/lib/webhooks/events";
import {
  resolveAccessibleProjectId,
  requireProjectEditor,
} from "@/lib/db/project-access";
import { relativeTime } from "@/lib/db/relative-time";
import { guardNullResult } from "@/lib/db/null-guard";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Json, TablesInsert } from "@/lib/db/database.types";
import type { WorkedExample } from "@/lib/compute/types";
import type { ComputeOutcome } from "@/lib/compute/run";

/**
 * The analysis write path — the "live data, not hardcoded" goal for the wizard.
 *
 * `persistAnalysis` takes a server-computed `ComputeOutcome` and records it as a
 * real analysis: the parent `analyses` row (with a render-ready snapshot in
 * `result_payload`), plus its normalized, cross-checkable children —
 * `analysis_results`, `calculation_steps`, `provenance_records`, `plots`. This
 * is what makes "every number shows its work" durable: the steps, the input
 * hash and the citation are all persisted, not just a headline number.
 *
 * Idempotent by construction: the slug is deterministic from the project + the
 * input hash, so re-saving the same inputs REPLACES the prior row (delete
 * cascades to all children via FK) rather than duplicating it. That also lets
 * the seed dogfood this exact path.
 *
 * Writes go only through here / server actions — never the browser — and always
 * via the demo-scoped context, so the data stays coherent when auth returns.
 */

type DbClient = SupabaseClient<Database>;

/** Engine module key → short slug token used in the analysis slug. */
const SHORT: Record<string, string> = {
  "geotech.triaxial": "triaxial",
  "geotech.atterberg": "atterberg",
  "geotech.compaction": "compaction",
  "struct.beam_simply_supported": "beam",
};

export function analysisSlug(projectSlug: string, outcome: ComputeOutcome): string {
  const short = SHORT[outcome.moduleKey] ?? outcome.moduleKey.split(".").pop() ?? "analysis";
  const hashHex = outcome.slugBasis.replace(/^[^:]+:/, "").slice(0, 10);
  return `${projectSlug}-${short}-${hashHex}`;
}

/** analysis_results.classification CHECK allows only these. Anything else
 *  (the engine also uses "intermediate") is clamped to "result". */
const ALLOWED_CLASS = new Set(["result", "assumption", "limitation"]);

/**
 * The engine/example may label a formula with an id that differs from the
 * catalog's canonical id for the SAME formula (e.g. the beam module emits
 * "beam_statics" while the `formulas` row is "beam_ss_reactions"). This maps the
 * former to the latter so provenance links to the real formula row instead of
 * dropping to null — an honest normalization, not a fabricated citation.
 */
const FORMULA_ALIAS: Record<string, string> = {
  beam_statics: "beam_ss_reactions",
};

/** analyses.status CHECK is (queued|running|complete|failed). */
const statusFromExample = (s: WorkedExample["status"]): string => (s === "ok" ? "complete" : "failed");

/**
 * Copy a superseded analysis row into `analysis_versions` (version = max + 1
 * for the project+slug). Best-effort by design: any failure is logged and
 * the save continues — a missing versions table must never block saving a
 * result. The version keeps the prior row's own `created_at`, so the history
 * reads by when that version was actually computed, not when it was archived.
 */
async function archiveAnalysisVersion(
  db: DbClient,
  args: {
    projectId: string;
    slug: string;
    prior: {
      input_payload: Json | null;
      result_payload: Json | null;
      method_key: string;
      domain: string;
      status: string;
      engine_version: string | null;
      created_by: string | null;
      created_at: string;
    };
  },
): Promise<void> {
  try {
    const { data: latest, error: latestErr } = await db
      .from("analysis_versions")
      .select("version")
      .eq("project_id", args.projectId)
      .eq("slug", args.slug)
      .order("version", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (latestErr) {
      console.error(`archiveAnalysisVersion: ${latestErr.message}`);
      return;
    }
    const version = (latest?.version ?? 0) + 1;
    const { error } = await db.from("analysis_versions").insert({
      project_id: args.projectId,
      slug: args.slug,
      version,
      method_key: args.prior.method_key,
      domain: args.prior.domain,
      status: args.prior.status,
      input_payload: args.prior.input_payload ?? {},
      result_payload: args.prior.result_payload,
      engine_version: args.prior.engine_version,
      created_by: args.prior.created_by,
      note: null,
      created_at: args.prior.created_at,
    });
    if (error) console.error(`archiveAnalysisVersion: ${error.message}`);
  } catch (e) {
    console.error(
      `archiveAnalysisVersion: ${e instanceof Error ? e.message : "unknown error"}`,
    );
  }
}

/** "°" is a display unit; the DB stores the canonical "deg". */
const storeUnit = (u?: string | null): string | null => (u === "°" ? "deg" : (u ?? null));

/** Resolve a citation like "BS 1377-8, cl. 4.2" to a standards.id, or null.
 *  The leading token before the first comma is the standard code. */
async function resolveStandardId(db: DbClient, citation: string): Promise<string | null> {
  const code = citation.split(",")[0]?.trim();
  if (!code) return null;
  const { data } = await db.from("standards").select("id").eq("code", code).maybeSingle();
  return data?.id ?? null;
}

/** Given candidate formula ids (raw or aliased), return a resolver that maps an
 *  id to an existing formulas.id or null — so FK inserts never fail. */
async function makeFormulaResolver(db: DbClient, rawIds: string[]) {
  const candidates = new Set<string>();
  for (const id of rawIds) {
    if (!id) continue;
    candidates.add(id);
    if (FORMULA_ALIAS[id]) candidates.add(FORMULA_ALIAS[id]);
  }
  let exists = new Set<string>();
  if (candidates.size > 0) {
    const { data } = await db.from("formulas").select("id").in("id", [...candidates]);
    exists = new Set((data ?? []).map((r) => r.id));
  }
  return (id?: string | null): string | null => {
    if (!id) return null;
    if (exists.has(id)) return id;
    const alias = FORMULA_ALIAS[id];
    if (alias && exists.has(alias)) return alias;
    return null;
  };
}

export type SaveResult =
  | { ok: true; slug: string; projectSlug: string; baselineLinked?: boolean }
  | { ok: false; error: string; reason?: "engine-unavailable" };

/**
 * Persist a computed analysis under a project. Replaces any prior analysis with
 * the same deterministic slug (idempotent). Returns the analysis slug on success.
 *
 * `ctx` lets a caller inject an explicit identity + client instead of resolving
 * one from the request session. The signup/onboarding seed uses this to write an
 * example analysis into a brand-new user's workspace with the service-role admin
 * client, before any session cookie exists. Normal callers omit it and get the
 * request-scoped context (demo admin client, or the signed-in user under RLS).
 *
 * `baselineAnalysisId` pins the saved analysis this run varies (what-if): the
 * link is written best-effort after the insert, so a missing
 * `baseline_analysis_id` column (migration not yet applied) never fails the
 * save — the variant still saves, and `baselineLinked` reports false so the
 * caller can say so honestly.
 *
 * `material` / `datasetId` record where the inputs came from (the wizard's
 * material picker or a "Load into wizard" dataset). The material is a
 * snapshot — slug + name at save time, written best-effort like the baseline
 * link — so deleting or renaming a material never breaks a past analysis.
 * `dataset_id` is a real column, written with the row. When the caller
 * doesn't pass either (a what-if vary, a version restore), the prior row's
 * values carry over, so a re-save never silently drops the source.
 */
export async function persistAnalysis(params: {
  projectSlug: string;
  outcome: ComputeOutcome;
  ctx?: { db: DbClient; workspaceId: string; userId: string };
  baselineAnalysisId?: string;
  material?: { slug: string; name: string } | null;
  datasetId?: string | null;
}): Promise<SaveResult> {
  const { db, workspaceId, userId } = params.ctx ?? (await getDbContext());
  const { projectSlug, outcome } = params;
  const ex = outcome.example;

  // 1) Independent reads together: project resolve + the standard/formula FK
  // resolution. These used to run one at a time (five sequential awaits
  // before any write happened); none depends on another. The project
  // resolves own-workspace first, then any project the caller can see
  // through a per-project invite (RLS enforces the shared lookup).
  const [projectId, standardId, resolveFormula] = await Promise.all([
    resolveAccessibleProjectId(db, workspaceId, projectSlug),
    resolveStandardId(db, ex.provenance.standard),
    makeFormulaResolver(db, [
      ex.provenance.formulaId ?? "",
      ...ex.steps.map((s) => s.formulaId ?? ""),
    ]),
  ]);
  if (!projectId) return { ok: false, error: `Project "${projectSlug}" not found` };
  const editError = await requireProjectEditor(db, userId, projectId);
  if (editError) return { ok: false, error: editError };

  // 2) Deterministic slug → idempotent replace. Slug off `slugBasis` (run.ts's
  //    own hash of the canonical inputs), NOT `inputHash`: the latter is the
  //    engine's own, differently-formatted hash when live, so slugging off it
  //    would flip the slug — and orphan the prior row — whenever the engine goes
  //    up or down. Strip any "algo:" prefix and keep 10 hex chars for entropy.
  const slug = analysisSlug(projectSlug, outcome);

  // 2b) Archive the outgoing version BEFORE replacing it. A re-save of the
  //     same slug used to delete the prior row outright — its computed result
  //     was lost. Now the prior row's snapshots are copied into
  //     `analysis_versions` (best-effort: a missing table — migration
  //     20261130191500 not applied — logs and lets the save continue, exactly
  //     like the baseline link below).
  const priorRes = await db
    .from("analyses")
    .select("input_payload,result_payload,method_key,domain,status,engine_version,created_by,created_at")
    .eq("project_id", projectId)
    .eq("slug", slug)
    .maybeSingle();
  if (!priorRes.error && priorRes.data?.result_payload) {
    await archiveAnalysisVersion(db, { projectId, slug, prior: priorRes.data });
  }

  // 2c) Source carry-over: a re-save (what-if vary, version restore) doesn't
  //     pass a material/dataset, but the analysis still came from one. Read
  //     the outgoing row's source best-effort — a missing column (migration
  //     not yet applied) just means "no source known", never a failed save.
  //     Explicit null clears the link (the wizard passes null when the user
  //     cleared the picker); an omitted field carries the prior value over.
  let priorSource: { material_slug: string | null; material_name: string | null; dataset_id: string | null } | null =
    null;
  try {
    const { data: src, error: srcErr } = await db
      .from("analyses")
      .select("material_slug,material_name,dataset_id")
      .eq("project_id", projectId)
      .eq("slug", slug)
      .maybeSingle();
    if (!srcErr && src) priorSource = src;
  } catch {
    // Columns absent pre-migration — no source to carry over.
  }
  const materialSlug =
    params.material === undefined
      ? (priorSource?.material_slug ?? null)
      : (params.material?.slug ?? null);
  const materialName =
    params.material === undefined
      ? (priorSource?.material_name ?? null)
      : (params.material?.name ?? null);
  const datasetId =
    params.datasetId === undefined ? (priorSource?.dataset_id ?? null) : (params.datasetId ?? null);

  // 3) Replace, then take the next sort order — SEQUENTIALLY, not in
  // parallel. These two used to run in one Promise.all: the max-read could
  // run before the delete landed, so a re-save of the top row read its own
  // (about-to-be-deleted) slot and the new row took max + 1, while a
  // concurrent save of a different analysis read the same max and took the
  // SAME sort_order — and `ORDER BY sort_order DESC` with tied rows is
  // nondeterministic, so the list could order the tied rows differently on
  // two loads. The delete first makes a re-save deterministically reuse its
  // own slot (sort_order is a sort key, not a unique sequence); the list
  // queries now also carry created_at/id tiebreaks, so even a residual
  // concurrent-save tie orders the same way every load.
  const delRes = await db.from("analyses").delete().eq("project_id", projectId).eq("slug", slug);
  if (delRes.error) return { ok: false, error: `clear prior analysis: ${delRes.error.message}` };
  const topRes = await db
    .from("analyses")
    .select("sort_order")
    .eq("project_id", projectId)
    .order("sort_order", { ascending: false })
    .limit(1)
    .maybeSingle();
  const sortOrder = (topRes.data?.sort_order ?? 0) + 1;

  // 6) Parent analyses row (+ the render-ready snapshot).
  const analysisRow: TablesInsert<"analyses"> = {
    slug,
    project_id: projectId,
    created_by: userId,
    domain: outcome.domain,
    method_key: outcome.moduleKey,
    standard_id: standardId,
    dataset_id: datasetId,
    input_payload: outcome.inputPayload,
    engine_version: outcome.engineVersion,
    status: statusFromExample(ex.status),
    sort_order: sortOrder,
    completed_at: new Date().toISOString(),
    result_payload: ex as unknown as Json,
  };
  const { data: aRow, error: aErr } = await db.from("analyses").insert(analysisRow).select("id").single();
  if (aErr) return { ok: false, error: `insert analysis: ${aErr.message}` };
  const analysisId = aRow.id;

  // 7) analysis_results — the headline numbers, ordered.
  const resultRows: TablesInsert<"analysis_results">[] = ex.results.map((r, i) => ({
    analysis_id: analysisId,
    key: r.key,
    value: r.value,
    unit: storeUnit(r.unit),
    computed: outcome.source === "engine",
    classification: ALLOWED_CLASS.has(r.classification) ? r.classification : "result",
    display_order: i,
  }));
  const { data: insertedResults, error: rErr } = await db
    .from("analysis_results")
    .insert(resultRows)
    .select("id,display_order");
  if (rErr) return { ok: false, error: `insert results: ${rErr.message}` };

  // The worked steps hang off a RESULT (schema), so attach them all to the
  // primary result (lowest display_order).
  const primary = [...(insertedResults ?? [])].sort(
    (a, b) => (a.display_order ?? 0) - (b.display_order ?? 0),
  )[0];
  const primaryId: string | null = primary?.id ?? null;

  // 8–10) Steps, provenance and plot together: once the results exist, all
  // three are independent (steps + provenance hang off the primary result;
  // the plot needs only the analysis id), so they used to cost three
  // sequential round trips. A failure still reports the same error; the
  // idempotent re-save (delete by slug, above) clears any partial children
  // left behind, exactly as a retry did before.
  const tailWrites: Promise<string | null>[] = [];
  if (primaryId && ex.steps.length > 0) {
    const stepRows: TablesInsert<"calculation_steps">[] = ex.steps.map((s, i) => ({
      result_id: primaryId,
      order: i,
      label: s.label,
      expression: s.expression ?? null,
      substituted: s.substituted ?? null,
      value: s.value ?? null,
      unit: storeUnit(s.unit),
      formula_id: resolveFormula(s.formulaId),
      // No citation column on steps; fold the citation into the note.
      note: [s.citation, s.note].filter(Boolean).join(" · ") || null,
    }));
    tailWrites.push(
      (async () => {
        const { error } = await db.from("calculation_steps").insert(stepRows);
        return error ? `insert steps: ${error.message}` : null;
      })(),
    );
  }

  // 9) provenance_records — input hash + citation + engine/module version.
  const provRow: TablesInsert<"provenance_records"> = {
    analysis_id: analysisId,
    result_id: primaryId,
    input_hash: outcome.inputHash,
    module_key: ex.provenance.moduleKey,
    module_version: ex.provenance.moduleVersion,
    engine_version: outcome.engineVersion,
    standard_citation: ex.provenance.standard,
    formula_id: resolveFormula(ex.provenance.formulaId),
  };
  tailWrites.push(
    (async () => {
      const { error } = await db.from("provenance_records").insert(provRow);
      return error ? `insert provenance: ${error.message}` : null;
    })(),
  );

  // 10) plots — the figure spec, if any (Mohr circles / beam diagram).
  const plot = ex.plot;
  if (plot) {
    tailWrites.push(
      (async () => {
        const { error } = await db
          .from("plots")
          .insert({ analysis_id: analysisId, kind: plot.kind, spec: plot as unknown as Json });
        return error ? `insert plot: ${error.message}` : null;
      })(),
    );
  }
  const tailErrors = (await Promise.all(tailWrites)).filter((e): e is string => e !== null);
  if (tailErrors.length > 0) return { ok: false, error: tailErrors[0] };

  // What-if baseline link — best-effort: a missing column (migration not yet
  // applied) reports false instead of failing a save that already succeeded.
  let baselineLinked = false;
  if (params.baselineAnalysisId) {
    const { error: linkErr } = await db
      .from("analyses")
      .update({ baseline_analysis_id: params.baselineAnalysisId })
      .eq("id", analysisId);
    baselineLinked = !linkErr;
  }

  // Material link — same best-effort contract as the baseline link: the
  // columns arrive with migration 20261130193000, and until then the save
  // still succeeds, just without the recorded source.
  if (materialSlug) {
    const { error: matErr } = await db
      .from("analyses")
      .update({ material_slug: materialSlug, material_name: materialName })
      .eq("id", analysisId);
    if (matErr) console.error(`persistAnalysis.material: ${matErr.message}`);
  }

  // Webhooks — best-effort, never fails the save: the owner's endpoints
  // subscribed to analysis.completed hear that this analysis landed.
  // (The emit swallows its own failures; a missing webhook migration
  // pre-deploy is a no-op, not a broken save.)
  await emitWebhookEvent({
    userIds: [userId],
    event: "analysis.completed",
    data: {
      analysis_slug: slug,
      project_slug: projectSlug,
      module_key: outcome.moduleKey,
      title: ex.title,
      input_hash: outcome.inputHash,
      engine_version: outcome.engineVersion,
      url: analysisUrl(projectSlug, slug),
    },
  });

  return { ok: true, slug, projectSlug, baselineLinked };
}

export type LatestResult = {
  example: WorkedExample;
  projectSlug: string;
  projectName: string;
  analysisSlug: string;
  when: string;
};

/** A single saved analysis, ready to render: the render-ready `WorkedExample`
 *  snapshot plus the metadata the detail page's header needs. */
export type AnalysisDetail = {
  id: string;
  example: WorkedExample;
  projectSlug: string;
  projectName: string;
  analysisSlug: string;
  methodKey: string;
  status: string; // canonical DB status (complete | failed | running | queued)
  when: string;
  createdAtISO: string | null;
  /** The exact engine inputs — what the what-if panel varies. Null when absent. */
  inputPayload: Json | null;
  /** Engine that produced the stored result (e.g. "0.1.0") — snapshotted on
   *  the calculation report so an admin can reproduce it. Null when the
   *  row predates the column. */
  engineVersion: string | null;
  /** Id of the pinned baseline this analysis varies, if any. Null when this is
   *  not a variant, or when the baseline column is absent pre-migration. */
  baselineId: string | null;
  baselineSlug: string | null;
  /** Material this analysis was run with (snapshot name at save time), or
   *  null when none was used / the columns are absent pre-migration. */
  materialSlug: string | null;
  materialName: string | null;
  /** Dataset the inputs were loaded from, or null when typed by hand. */
  datasetId: string | null;
  datasetName: string | null;
};

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * One saved analysis by its slug (as the list links to it), scoped to a project
 * within the current workspace. Reads the render-ready snapshot from
 * `result_payload` — the same source `fetchLatestVerifiedResult` uses — so the
 * detail view shows the engine's real numbers, worked steps, plot and
 * provenance with no re-computation. Returns null when the analysis or its
 * snapshot is missing, so the route can 404 honestly.
 */
export async function fetchAnalysisBySlug(
  projectSlug: string,
  analysisSlug: string,
): Promise<AnalysisDetail | null> {
  const { db, workspaceId } = await getDbContext();

  // Shared-aware lookup: the project may live in another workspace, shared
  // with the caller by per-project invite (the Bamboo project belongs to the
  // admin's workspace; an invited member's own workspace does not contain
  // it, so the old workspace-only lookup returned null and the detail page
  // 404'd even though the analyses list — which already resolves this way
  // — rendered the row and linked here). RLS still enforces access on both
  // queries; an unshared project stays invisible.
  const projectId = await resolveAccessibleProjectId(db, workspaceId, projectSlug);
  if (!projectId) return null;
  const { data: proj, error: pErr } = await db
    .from("projects")
    .select("id,name,slug")
    .eq("id", projectId)
    .maybeSingle();
  if (pErr) throw new Error(`fetchAnalysisBySlug.project(${projectSlug}): ${pErr.message}`);
  // The project id just resolved, so a clean zero-row re-read here is a
  // load failure (transient session/DB fault), not a missing project —
  // the layout already proved the project exists. Under a stale session
  // the guard throws (retryable load error); under a valid session this
  // null is genuine and the page 404s honestly.
  if (!proj) await guardNullResult();
  if (!proj) return null;

  const cols = "slug,id,method_key,status,created_at,result_payload,input_payload,engine_version";
  let { data: row, error } = await db
    .from("analyses")
    .select(cols)
    .eq("project_id", proj.id)
    .eq("slug", analysisSlug)
    .maybeSingle();
  if (error) throw new Error(`fetchAnalysisBySlug(${analysisSlug}): ${error.message}`);

  // Fall back to the raw uuid for any (legacy) row that never got a slug.
  if (!row && UUID_RE.test(analysisSlug)) {
    const byId = await db
      .from("analyses")
      .select(cols)
      .eq("project_id", proj.id)
      .eq("id", analysisSlug)
      .maybeSingle();
    if (byId.error) throw new Error(`fetchAnalysisBySlug.byId(${analysisSlug}): ${byId.error.message}`);
    row = byId.data;
  }

  // Zero rows after both lookups: 404 only under a valid session — see
  // the guard (lib/db/null-guard.ts).
  if (!row || !row.result_payload) await guardNullResult();
  if (!row || !row.result_payload) return null;

  // What-if baseline link — best-effort: the column is absent until the
  // baseline migration is applied, and a missing column must not fail a
  // detail read. A failed lookup just means "no baseline known".
  let baselineId: string | null = null;
  let baselineSlug: string | null = null;
  try {
    const { data: link, error: linkErr } = await db
      .from("analyses")
      .select("baseline_analysis_id")
      .eq("id", row.id)
      .maybeSingle();
    if (!linkErr && link?.baseline_analysis_id) {
      baselineId = link.baseline_analysis_id as string;
      const { data: base } = await db
        .from("analyses")
        .select("slug")
        .eq("id", baselineId)
        .maybeSingle();
      baselineSlug = (base?.slug as string | null) ?? baselineId;
    }
  } catch {
    // Column absent pre-migration — variant link unavailable.
  }

  const source = await fetchAnalysisSource(db, row.id);

  return {
    id: row.id,
    example: row.result_payload as unknown as WorkedExample,
    projectSlug: proj.slug ?? proj.id,
    projectName: proj.name,
    analysisSlug: row.slug ?? row.id,
    methodKey: row.method_key,
    status: row.status,
    when: relativeTime(row.created_at),
    createdAtISO: row.created_at,
    inputPayload: (row.input_payload as Json | null) ?? null,
    engineVersion: (row.engine_version as string | null) ?? null,
    baselineId,
    baselineSlug,
    ...source,
  };
}

/**
 * Where an analysis's inputs came from — the material snapshot and the
 * dataset it was loaded from. Best-effort, like the baseline link: the
 * material columns arrive with migration 20261130193000, and a missing
 * column must not fail a detail read. The dataset name is resolved for the
 * link label; a deleted dataset leaves the id with no name.
 */
async function fetchAnalysisSource(
  db: DbClient,
  analysisId: string,
): Promise<{
  materialSlug: string | null;
  materialName: string | null;
  datasetId: string | null;
  datasetName: string | null;
}> {
  const none = { materialSlug: null, materialName: null, datasetId: null, datasetName: null };
  try {
    const { data: src, error } = await db
      .from("analyses")
      .select("material_slug,material_name,dataset_id")
      .eq("id", analysisId)
      .maybeSingle();
    if (error || !src) return none;
    const datasetId = (src.dataset_id as string | null) ?? null;
    let datasetName: string | null = null;
    if (datasetId) {
      const { data: ds } = await db.from("datasets").select("name").eq("id", datasetId).maybeSingle();
      datasetName = (ds?.name as string | null) ?? null;
    }
    return {
      materialSlug: (src.material_slug as string | null) ?? null,
      materialName: (src.material_name as string | null) ?? null,
      datasetId,
      datasetName,
    };
  } catch {
    return none;
  }
}

/**
 * One saved analysis by its id, in any project the caller can access —
 * including one shared from another workspace. Same shape as
 * `fetchAnalysisBySlug` — the what-if compare panel loads the baseline
 * this way. The baseline's own baseline link is not resolved (the
 * comparison is always variant vs its immediate baseline).
 */
export async function fetchAnalysisById(analysisId: string): Promise<AnalysisDetail | null> {
  if (!UUID_RE.test(analysisId)) return null;
  const { db } = await getDbContext();

  // No workspace scoping here: the baseline may live in a project shared
  // with the caller from another workspace (same member-blindness as
  // fetchAnalysisBySlug had). The analysis read is RLS-enforced
  // (`can_access_analysis`), and the project row is re-read by id under the
  // same policy, so an analysis the caller cannot access still resolves to
  // nothing.
  const { data: row, error } = await db
    .from("analyses")
    .select("slug,id,method_key,status,created_at,result_payload,input_payload,project_id,engine_version")
    .eq("id", analysisId)
    .maybeSingle();
  if (error) throw new Error(`fetchAnalysisById(${analysisId}): ${error.message}`);
  // Zero rows: 404 only under a valid session — see the guard
  // (lib/db/null-guard.ts).
  if (!row || !row.result_payload) await guardNullResult();
  if (!row || !row.result_payload) return null;
  const { data: p, error: pErr } = await db
    .from("projects")
    .select("id,name,slug")
    .eq("id", row.project_id)
    .maybeSingle();
  // A query error is a load failure, not "no such project" — the analysis
  // row just proved the project id exists, so swallowing this into null
  // turned transient faults into detail-page 404s.
  if (pErr) throw new Error(`fetchAnalysisById.project(${analysisId}): ${pErr.message}`);
  if (!p) await guardNullResult();
  if (!p) return null;
  const source = await fetchAnalysisSource(db, row.id);
  return {
    id: row.id,
    example: row.result_payload as unknown as WorkedExample,
    projectSlug: p.slug ?? p.id,
    projectName: p.name,
    analysisSlug: row.slug ?? row.id,
    methodKey: row.method_key,
    status: row.status,
    when: relativeTime(row.created_at),
    createdAtISO: row.created_at,
    inputPayload: (row.input_payload as Json | null) ?? null,
    engineVersion: (row.engine_version as string | null) ?? null,
    baselineId: null,
    baselineSlug: null,
    ...source,
  };
}

/** Every variant saved against a baseline, newest first — for the "Variants"
 *  list on the baseline's detail page. Best-effort: [] when the baseline
 *  column is absent pre-migration, or when there are no variants. */
export async function fetchAnalysisVariants(
  baselineId: string,
): Promise<
  {
    id: string;
    slug: string;
    when: string;
    methodKey: string;
    projectSlug: string;
    /** Stored inputs, so the caller can name the change vs the baseline. */
    inputPayload: Json | null;
  }[]
> {
  const { db } = await getDbContext();
  try {
    // No workspace scoping: variants may live in a project shared with the
    // caller from another workspace. The variants read is RLS-enforced
    // (`can_access_analysis` via the project), and project slugs are
    // resolved only for the project ids the query actually returned.
    const { data: rows, error } = await db
      .from("analyses")
      .select("id,slug,created_at,method_key,project_id,input_payload")
      .eq("baseline_analysis_id", baselineId)
      .order("created_at", { ascending: false });
    if (error || !rows) return [];
    const projectIds = [...new Set(rows.map((r) => r.project_id))];
    const { data: projectRows } = await db
      .from("projects")
      .select("id,slug")
      .in("id", projectIds);
    const projectById = new Map((projectRows ?? []).map((p) => [p.id, p.slug ?? p.id]));
    return rows.map((r) => ({
      id: r.id,
      slug: r.slug ?? r.id,
      when: relativeTime(r.created_at),
      methodKey: r.method_key,
      projectSlug: projectById.get(r.project_id) ?? "",
      inputPayload: (r.input_payload as Json | null) ?? null,
    }));
  } catch {
    return [];
  }
}

/**
 * Delete one analysis and everything that belongs to it — added 2026-12-01
 * (mobile chunk-1: there was no delete control for an analysis anywhere).
 *
 * What goes with it: `analysis_results`, `plots` and `provenance_records`
 * cascade via FK (`calculation_steps` cascade through their result row);
 * variants of this analysis survive — their `baseline_analysis_id` is
 * ON DELETE SET NULL, so they keep their numbers and lose only the link.
 * The append-only `analysis_versions` archive is keyed by (project_id,
 * slug), not by the row, so it is deleted explicitly — otherwise a later
 * re-save reusing the slug would resurrect another analysis's history.
 * Report sections are snapshots that embed their own copy, so reports are
 * untouched. Comments on the analysis are polymorphic (no FK): the delete
 * below removes the ones this user may remove; comments by other authors
 * can stay orphaned-but-invisible (nothing lists comments except by the
 * target of a live analysis) — the same residue a project delete leaves.
 * Only a project editor may delete; the server re-checks the role.
 */
export async function deleteAnalysis(input: {
  projectSlug: string;
  analysisSlug: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const { db, workspaceId, userId } = await getDbContext();
  const projectId = await resolveAccessibleProjectId(db, workspaceId, input.projectSlug);
  if (!projectId) return { ok: false, error: "Project not found." };
  const editError = await requireProjectEditor(db, userId, projectId);
  if (editError) return { ok: false, error: editError };

  const { data: row, error: findErr } = await db
    .from("analyses")
    .select("id,slug")
    .eq("project_id", projectId)
    .eq("slug", input.analysisSlug)
    .maybeSingle();
  if (findErr) return { ok: false, error: `Could not delete analysis: ${findErr.message}` };
  if (!row) return { ok: false, error: "Analysis not found." };

  const { error: verErr } = await db
    .from("analysis_versions")
    .delete()
    .eq("project_id", projectId)
    .eq("slug", row.slug ?? input.analysisSlug);
  if (verErr) return { ok: false, error: `Could not delete analysis: ${verErr.message}` };

  // Best-effort: RLS lets only the author (or a workspace owner/admin)
  // delete a comment, so another member's comment can survive this —
  // invisible once the analysis is gone (see the doc comment above).
  await db
    .from("comments")
    .delete()
    .eq("target_type", "analysis")
    .eq("target_id", row.id);

  const { error } = await db.from("analyses").delete().eq("id", row.id);
  if (error) return { ok: false, error: `Could not delete analysis: ${error.message}` };
  return { ok: true };
}

/**
 * The most recent completed analysis that carries a render-ready snapshot —
 * for a single project (pass its slug) or across the whole workspace (omit it).
 * Returns null when there is none, so callers can show an honest empty/example
 * state instead of a fabricated result.
 */
export async function fetchLatestVerifiedResult(projectSlug?: string): Promise<LatestResult | null> {
  const { db, workspaceId } = await getDbContext();

  const { data: projectRows } = await db
    .from("projects")
    .select("id,name,slug")
    .eq("workspace_id", workspaceId);
  const projectById = new Map(
    (projectRows ?? []).map((p) => [p.id, { name: p.name, slug: p.slug ?? p.id }]),
  );

  let projectIds: string[];
  if (projectSlug) {
    // Shared-aware: the named project may live in another workspace,
    // shared with the caller by invite (the Bamboo project is the admin's).
    // The old workspace-only list returned null for an invited member, so
    // the overview showed no latest result even though the Analyses tab
    // listed five — a mixed render on the same project page.
    const projectId = await resolveAccessibleProjectId(db, workspaceId, projectSlug);
    if (!projectId) return null;
    const { data: proj } = await db
      .from("projects")
      .select("id,name,slug")
      .eq("id", projectId)
      .maybeSingle();
    if (!proj) return null;
    projectById.set(proj.id, { name: proj.name, slug: proj.slug ?? proj.id });
    projectIds = [proj.id];
  } else {
    projectIds = [...projectById.keys()];
  }
  if (projectIds.length === 0) return null;

  const { data: rows, error } = await db
    .from("analyses")
    .select("project_id,slug,id,created_at,result_payload")
    .in("project_id", projectIds)
    .eq("status", "complete")
    .not("result_payload", "is", null)
    .order("created_at", { ascending: false })
    .limit(1);
  if (error) throw new Error(`fetchLatestVerifiedResult: ${error.message}`);

  const row = rows?.[0];
  if (!row || !row.result_payload) return null;
  const p = projectById.get(row.project_id);
  return {
    example: row.result_payload as unknown as WorkedExample,
    projectSlug: p?.slug ?? "",
    projectName: p?.name ?? "",
    analysisSlug: row.slug ?? row.id,
    when: relativeTime(row.created_at),
  };
}

/** ── Version history ─────────────────────────────────────────────────── */

/** One archived version of an analysis: the superseded snapshots + when it
 *  was computed. `example` is null when the stored snapshot is not a
 *  render-ready WorkedExample (shouldn't happen — persistAnalysis only
 *  archives rows that have one). */
export type AnalysisVersion = {
  version: number;
  methodKey: string;
  domain: string;
  status: string;
  example: WorkedExample | null;
  inputPayload: Json | null;
  engineVersion: string | null;
  when: string;
  createdAtISO: string | null;
  note: string | null;
};

/** Every archived version of one analysis (same project + slug), newest
 *  first. Best-effort: [] when the versions table is absent pre-migration,
 *  or when the analysis was never re-saved. */
export async function fetchAnalysisVersions(
  projectSlug: string,
  analysisSlug: string,
): Promise<AnalysisVersion[]> {
  const { db, workspaceId } = await getDbContext();
  try {
    // Shared-aware lookup (same member-blindness as fetchAnalysisBySlug
    // had): the project may live in another workspace, shared by invite.
    const projectId = await resolveAccessibleProjectId(db, workspaceId, projectSlug);
    if (!projectId) return [];
    const { data, error } = await db
      .from("analysis_versions")
      .select("version,method_key,domain,status,input_payload,result_payload,engine_version,created_at,note")
      .eq("project_id", projectId)
      .eq("slug", analysisSlug)
      .order("version", { ascending: false });
    if (error || !data) return [];
    return data.map((r) => ({
      version: r.version,
      methodKey: r.method_key,
      domain: r.domain,
      status: r.status,
      example: r.result_payload ? (r.result_payload as unknown as WorkedExample) : null,
      inputPayload: r.input_payload,
      engineVersion: r.engine_version,
      when: relativeTime(r.created_at),
      createdAtISO: r.created_at,
      note: r.note,
    }));
  } catch {
    return [];
  }
}

/** One archived version by number — for the ?version=N view and for restore.
 *  Loads the list (histories are short) and picks the match. */
export async function fetchAnalysisVersion(
  projectSlug: string,
  analysisSlug: string,
  version: number,
): Promise<AnalysisVersion | null> {
  const versions = await fetchAnalysisVersions(projectSlug, analysisSlug);
  return versions.find((v) => v.version === version) ?? null;
}
