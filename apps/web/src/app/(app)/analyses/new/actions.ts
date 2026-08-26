"use server";

import { revalidatePath } from "next/cache";
import { runCompute, type ComputeBody } from "@/lib/compute/run";
import { persistAnalysis, type SaveResult } from "@/lib/db/analyses";
import { createProject } from "@/lib/db/projects";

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
}): Promise<SaveResult> {
  if (!input?.projectSlug) return { ok: false, error: "Pick a project to save into." };

  const outcome = await runCompute(input.body);
  const res = await persistAnalysis({ projectSlug: input.projectSlug, outcome });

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
}): Promise<SaveResult> {
  const created = await createProject({ name: input.name });
  if (!created.ok) return { ok: false, error: created.error };

  const outcome = await runCompute(input.body);
  const res = await persistAnalysis({ projectSlug: created.slug, outcome });

  if (res.ok) {
    revalidatePath("/dashboard");
    revalidatePath("/projects");
    revalidatePath(`/projects/${created.slug}`);
    revalidatePath(`/projects/${created.slug}/analyses`);
  }
  return res;
}
