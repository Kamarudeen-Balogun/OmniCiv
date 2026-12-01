"use server";

import { revalidatePath } from "next/cache";
import { runCompute, type ComputeBody } from "@/lib/compute/run";
import { persistAnalysis, type SaveResult } from "@/lib/db/analyses";
import { createProject } from "@/lib/db/projects";
import {
  fetchInputTemplates,
  deleteInputTemplate,
  type InputTemplate,
} from "@/lib/db/input-templates";

/**
 * Save a wizard computation to a project as a real, cross-checkable analysis.
 *
 * The browser sends only the INPUTS (the same `ComputeBody` it computed with),
 * never the result. The server re-runs `runCompute` here — deterministic, so it
 * reproduces the exact numbers — and persists them with full provenance (input
 * hash, citation, every worked step). This keeps the server the owner of stored
 * truth: nothing the client asserts about a result is trusted or written.
 *
 * After a successful save we revalidate the surfaces that read analyses so the
 * new row shows up immediately (dashboard counts, project overview, lists).
 */
export async function saveAnalysisAction(input: {
  projectSlug: string;
  body: ComputeBody;
  /** Material the wizard filled from, if any — recorded as a snapshot. */
  material?: { slug: string; name: string } | null;
  /** Dataset the wizard loaded its rows from, if any. */
  datasetId?: string | null;
}): Promise<SaveResult> {
  if (!input?.projectSlug) return { ok: false, error: "Pick a project to save into." };

  const outcome = await runCompute(input.body);
  // Never persist a bundled example as if it were a real computation. If the
  // engine couldn't compute these inputs, refuse the save with the honest reason
  // (the wizard shows the same failed state and offers a rerun). When the reason
  // is a cold-started (unreachable) engine, flag it so the wizard can offer a
  // one-tap wake + auto-retry instead of a dead error line.
  if (outcome.source !== "engine") {
    return {
      ok: false,
      error:
        outcome.unavailable?.message ??
        "The compute engine isn't available, so this analysis can't be saved with real results.",
      reason: outcome.unavailable?.reason === "unreachable" ? "engine-unavailable" : undefined,
    };
  }
  const res = await persistAnalysis({
    projectSlug: input.projectSlug,
    outcome,
    material: input.material,
    datasetId: input.datasetId,
  });

  if (res.ok) {
    revalidatePath("/dashboard");
    revalidatePath("/projects");
    revalidatePath(`/projects/${res.projectSlug}`);
    revalidatePath(`/projects/${res.projectSlug}/analyses`);
  }
  return res;
}

/**
 * Create a project and save this analysis into it in one step — the inline
 * "＋ New project" path in the wizard, so a user who hasn't set up a project yet
 * can still name one and keep their result. Same server-owns-truth contract:
 * only the name + inputs cross the wire; the result is recomputed here.
 */
export async function saveAnalysisToNewProjectAction(input: {
  name: string;
  body: ComputeBody;
  /** Material the wizard filled from, if any — recorded as a snapshot. */
  material?: { slug: string; name: string } | null;
  /** Dataset the wizard loaded its rows from, if any. */
  datasetId?: string | null;
}): Promise<SaveResult> {
  // Compute BEFORE creating the project so a failed run never leaves an orphan
  // empty project behind — and never persists a bundled example as a real result.
  const outcome = await runCompute(input.body);
  if (outcome.source !== "engine") {
    return {
      ok: false,
      error:
        outcome.unavailable?.message ??
        "The compute engine isn't available, so this analysis can't be saved with real results.",
      reason: outcome.unavailable?.reason === "unreachable" ? "engine-unavailable" : undefined,
    };
  }

  const created = await createProject({ name: input.name });
  if (!created.ok) return { ok: false, error: created.error };

  const res = await persistAnalysis({
    projectSlug: created.slug,
    outcome,
    material: input.material,
    datasetId: input.datasetId,
  });

  if (res.ok) {
    revalidatePath("/dashboard");
    revalidatePath("/projects");
    revalidatePath(`/projects/${created.slug}`);
    revalidatePath(`/projects/${created.slug}/analyses`);
  }
  return res;
}

/**
 * Saved input templates for the wizard picker — the templates of one project
 * for one method, newest first. Read-only; the list is empty pre-migration
 * (the table arrives with 20261201120003) or when nothing is saved yet.
 */
export async function listInputTemplatesAction(input: {
  projectSlug: string;
  methodKey: string;
}): Promise<InputTemplate[]> {
  if (!input?.projectSlug || !input?.methodKey) return [];
  return fetchInputTemplates(input.projectSlug, input.methodKey);
}

/** Delete a saved input template from the wizard picker. Editors only. */
export async function deleteInputTemplateAction(input: {
  projectSlug: string;
  id: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const res = await deleteInputTemplate(input);
  if (res.ok) {
    revalidatePath("/analyses/new");
    revalidatePath(`/projects/${input.projectSlug}`);
    revalidatePath(`/projects/${input.projectSlug}/analyses`);
  }
  return res;
}
