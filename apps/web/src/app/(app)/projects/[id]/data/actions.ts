"use server";

import { revalidatePath } from "next/cache";
import {
  createDataset,
  validateDataset,
  type CreateDatasetInput,
  type CreateDatasetResult,
  type ValidateDatasetResult,
} from "@/lib/db/projects";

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
