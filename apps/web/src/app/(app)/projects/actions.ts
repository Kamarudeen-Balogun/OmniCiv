"use server";

import { revalidatePath } from "next/cache";
import {
  createProject,
  setProjectStatus,
  deleteProject,
  type CreateProjectInput,
  type CreateProjectResult,
  type SimpleWriteResult,
} from "@/lib/db/projects";
import type { ProjectStatus } from "@/lib/data/projects";

/**
 * Create a project from the "New project" form. The server owns the write:
 * it derives a unique slug, scopes the row to the current workspace/user, and
 * revalidates the surfaces that list projects so the new one appears at once.
 */
export async function createProjectAction(input: CreateProjectInput): Promise<CreateProjectResult> {
  const res = await createProject(input);
  if (res.ok) {
    revalidatePath("/projects");
    revalidatePath("/dashboard");
  }
  return res;
}

/** Move a project between stages (Active / Draft / Archived). Revalidates every
 *  surface that shows a project's status: the list, the dashboard, and the hub. */
export async function setProjectStatusAction(input: {
  slug: string;
  status: ProjectStatus;
}): Promise<SimpleWriteResult> {
  const res = await setProjectStatus(input);
  if (res.ok) {
    revalidatePath("/projects");
    revalidatePath("/dashboard");
    revalidatePath(`/projects/${input.slug}`);
  }
  return res;
}

/** Permanently delete a project and its whole tree (analyses, datasets,
 *  reports — cascaded in the DB). The client navigates to /projects on success;
 *  revalidate the list + dashboard so the removed project is gone immediately. */
export async function deleteProjectAction(input: { slug: string }): Promise<SimpleWriteResult> {
  const res = await deleteProject(input);
  if (res.ok) {
    revalidatePath("/projects");
    revalidatePath("/dashboard");
    revalidatePath("/reports");
  }
  return res;
}
