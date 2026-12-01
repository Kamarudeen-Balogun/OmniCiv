import "server-only";
import { getDbContext } from "@/lib/db/context";
import {
  resolveAccessibleProjectId,
  requireProjectEditor,
} from "@/lib/db/project-access";
import { fetchAnalysisBySlug } from "@/lib/db/analyses";
import { validateTemplateName } from "@/lib/input-templates";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Json } from "@/lib/db/database.types";

/**
 * Saved input templates — named, reusable input sets per project + method.
 *
 * A template is a verbatim copy of an analysis's stored `input_payload`
 * (the engine inputs, never a result). Applying one refills the wizard;
 * the engine always re-runs when the new analysis is saved. Templates are
 * immutable: save new / delete, no edit.
 *
 * Duplicate is the same mechanism one-off: an analysis's inputs refilled
 * into the wizard via `?duplicate=<analysisId>` on /analyses/new, resolved
 * server-side like the material/dataset prefill — never trusted from the URL.
 *
 * Graceful pre-migration: the table arrives with 20261201120003. Until it
 * lands, listing returns [] (the picker simply shows nothing) and saving
 * reports the pending update honestly instead of a raw PostgREST error —
 * the same best-effort pattern as the baseline link in persistAnalysis.
 */

type DbClient = SupabaseClient<Database>;

export type InputTemplate = {
  id: string;
  name: string;
  methodKey: string;
  inputPayload: Json;
  createdAt: string;
  createdBy: string | null;
};

export type TemplateWriteResult =
  | { ok: true; id: string }
  | { ok: false; error: string };

const MIGRATION_NOTE =
  "Input templates need the pending database update (migration 20261201120003).";

function isMissingTable(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  return (
    error.code === "42P01" ||
    error.code === "PGRST205" ||
    /does not exist|Could not find the table/i.test(error.message ?? "")
  );
}

function toTemplate(row: {
  id: string;
  name: string;
  method_key: string;
  input_payload: Json;
  created_at: string;
  created_by: string | null;
}): InputTemplate {
  return {
    id: row.id,
    name: row.name,
    methodKey: row.method_key,
    inputPayload: row.input_payload,
    createdAt: row.created_at,
    createdBy: row.created_by,
  };
}

/** Templates for one project, newest first; optionally filtered to a method. */
export async function fetchInputTemplates(
  projectSlug: string,
  methodKey?: string,
): Promise<InputTemplate[]> {
  try {
    const { db, workspaceId } = await getDbContext();
    const projectId = await resolveAccessibleProjectId(db, workspaceId, projectSlug);
    if (!projectId) return [];
    let q = db
      .from("analysis_input_templates")
      .select("id,name,method_key,input_payload,created_at,created_by")
      .eq("workspace_id", workspaceId)
      .eq("project_id", projectId)
      .order("created_at", { ascending: false });
    if (methodKey) q = q.eq("method_key", methodKey);
    const { data, error } = await q;
    if (error || !data) return [];
    return data.map(toTemplate);
  } catch {
    // Table missing pre-migration, or no session — the picker shows nothing.
    return [];
  }
}

/** One template by id, workspace-scoped (RLS enforces project access). */
export async function fetchInputTemplateById(id: string): Promise<InputTemplate | null> {
  try {
    const { db, workspaceId } = await getDbContext();
    const { data, error } = await db
      .from("analysis_input_templates")
      .select("id,name,method_key,input_payload,created_at,created_by")
      .eq("workspace_id", workspaceId)
      .eq("id", id)
      .maybeSingle();
    if (error || !data) return null;
    return toTemplate(data);
  } catch {
    return null;
  }
}

/**
 * Save the inputs of a computed analysis as a named template in its project.
 * Only project editors can save; the name must be unique per (project, method).
 */
export async function saveInputTemplate(input: {
  projectSlug: string;
  analysisSlug: string;
  name: string;
}): Promise<TemplateWriteResult> {
  const name = input.name.trim();
  if (!input.projectSlug || !input.analysisSlug) {
    return { ok: false, error: "Pick an analysis to save as a template." };
  }
  const nameError = validateTemplateName(input.name);
  if (nameError) return { ok: false, error: nameError };
  const analysis = await fetchAnalysisBySlug(input.projectSlug, input.analysisSlug);
  if (!analysis) return { ok: false, error: "Analysis not found." };
  const payload = analysis.inputPayload;
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return { ok: false, error: "This analysis has no stored inputs to save." };
  }

  const { db, workspaceId, userId } = await getDbContext();
  const projectId = await resolveAccessibleProjectId(db, workspaceId, input.projectSlug);
  if (!projectId) return { ok: false, error: `Project "${input.projectSlug}" not found` };
  const editError = await requireProjectEditor(db, userId, projectId);
  if (editError) return { ok: false, error: editError };

  const { data, error } = await db
    .from("analysis_input_templates")
    .insert({
      workspace_id: workspaceId,
      project_id: projectId,
      name,
      method_key: analysis.methodKey,
      input_payload: payload,
      created_by: userId,
    })
    .select("id")
    .single();
  if (error) {
    if (isMissingTable(error)) return { ok: false, error: MIGRATION_NOTE };
    if (error.code === "23505") {
      return {
        ok: false,
        error: `A template named "${name}" already exists for this method in this project.`,
      };
    }
    return { ok: false, error: "Could not save the template — try again." };
  }
  return { ok: true, id: data.id };
}

/** Delete a template. Only project editors can delete. */
export async function deleteInputTemplate(input: {
  projectSlug: string;
  id: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!input.projectSlug || !input.id) {
    return { ok: false, error: "Pick a template to delete." };
  }
  const { db, workspaceId, userId } = await getDbContext();
  const projectId = await resolveAccessibleProjectId(db, workspaceId, input.projectSlug);
  if (!projectId) return { ok: false, error: `Project "${input.projectSlug}" not found` };
  const editError = await requireProjectEditor(db, userId, projectId);
  if (editError) return { ok: false, error: editError };

  const { error } = await db
    .from("analysis_input_templates")
    .delete()
    .eq("workspace_id", workspaceId)
    .eq("project_id", projectId)
    .eq("id", input.id);
  if (error) {
    if (isMissingTable(error)) return { ok: false, error: MIGRATION_NOTE };
    return { ok: false, error: "Could not delete the template — try again." };
  }
  return { ok: true };
}
