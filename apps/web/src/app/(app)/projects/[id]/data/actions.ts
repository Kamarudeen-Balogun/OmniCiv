"use server";

import { revalidatePath } from "next/cache";
import { createDataset, type CreateDatasetInput, type CreateDatasetResult } from "@/lib/db/projects";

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
