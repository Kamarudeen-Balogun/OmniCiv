"use server";

import { revalidatePath } from "next/cache";
import {
  createDataset,
  deleteDataset,
  fetchDatasets,
  fetchProject,
  validateDataset,
  type CreateDatasetInput,
  type CreateDatasetResult,
  type DeleteDatasetResult,
  type ValidateDatasetResult,
} from "@/lib/db/projects";
import { selectSamplesByIds, selectSamplesForTemplate } from "@/lib/data/sample-datasets";

/**
 * Register a dataset from the "New dataset" form. The server owns the write:
 * it resolves the project, derives a unique slug, counts pasted rows, and
 * revalidates the project's Data tab (and the surfaces that count datasets) so
 * the new record appears immediately.
 */
export async function createDatasetAction(input: CreateDatasetInput): Promise<CreateDatasetResult> {
  const res = await createDataset(input);
  if (res.ok) {
    revalidatePath(`/projects/${input.projectSlug}/data`);
    revalidatePath(`/projects/${input.projectSlug}`);
    revalidatePath("/dashboard");
  }
  return res;
}

/**
 * Validate a dataset against the calculation method its kind points to.
 * On a completed run (valid or failed) the Data tab and the dashboard are
 * revalidated, so the status chip moves and the dataset drops out of
 * Needs attention on next load.
 */
export async function validateDatasetAction(input: {
  projectSlug: string;
  datasetSlug: string;
}): Promise<ValidateDatasetResult> {
  const res = await validateDataset(input);
  if (res.ok) {
    revalidatePath(`/projects/${input.projectSlug}/data`);
    revalidatePath("/dashboard");
  }
  return res;
}

/**
 * Permanently delete one dataset from the project (its stored rows go with
 * it; analyses made from it keep their numbers and lose only the dataset
 * link). Editor-only, same gate as create/validate. The Data tab, project
 * page and dashboard are revalidated so the row disappears at once.
 */
export async function deleteDatasetAction(input: {
  projectSlug: string;
  datasetSlug: string;
}): Promise<DeleteDatasetResult> {
  const res = await deleteDataset(input);
  if (res.ok) {
    revalidatePath(`/projects/${input.projectSlug}/data`);
    revalidatePath(`/projects/${input.projectSlug}`);
    revalidatePath("/dashboard");
  }
  return res;
}

/**
 * Load the sample datasets into this project (empty-state button on the
 * Data tab, or the "Choose samples" picker). Without `sampleIds` the
 * samples respect the project's template: a geotechnical project gets
 * its own four lab samples, a structural project its beam sample; a
 * project whose department has no samples yet (Water & Hydraulics,
 * Transportation, blank) gets at most two generic ones, never four wrong
 * ones. With `sampleIds` exactly those bank samples load — any one, or
 * all of them ("Load all" in the picker) — regardless of the template.
 * Each sample is registered through the same createDataset path as a
 * paste, so slugs, row counts and stored grids behave exactly like a
 * real upload. Idempotent per sample: a sample whose name already exists
 * in the project is skipped, so tapping twice never duplicates. Samples
 * are ordinary datasets — delete them like any other.
 */
export async function loadSampleDatasetsAction(input: {
  projectSlug: string;
  sampleIds?: string[];
}): Promise<{ ok: boolean; loaded: string[]; skipped: string[]; error?: string }> {
  // Skip samples already in the project (by name) so tapping twice never
  // duplicates them — createDataset would otherwise just mint a -2 slug.
  const existing = await fetchDatasets(input.projectSlug).catch(() => []);
  const existingNames = new Set(existing.map((d) => d.name));
  const samples = input.sampleIds
    ? selectSamplesByIds(input.sampleIds)
    : selectSamplesForTemplate(
        (await fetchProject(input.projectSlug).catch(() => null))?.templateKey,
        input.projectSlug,
      ).samples;
  const loaded: string[] = [];
  const skipped: string[] = [];
  for (const sample of samples) {
    if (existingNames.has(sample.name)) {
      skipped.push(sample.name);
      continue;
    }
    const res = await createDataset({
      projectSlug: input.projectSlug,
      name: sample.name,
      kind: sample.kind,
      standard: sample.standard,
      data: sample.data,
    });
    if (!res.ok) {
      return { ok: false, loaded, skipped, error: res.error };
    }
    loaded.push(sample.name);
  }
  if (loaded.length > 0) {
    revalidatePath(`/projects/${input.projectSlug}/data`);
    revalidatePath(`/projects/${input.projectSlug}`);
    revalidatePath("/dashboard");
  }
  return { ok: true, loaded, skipped };
}
