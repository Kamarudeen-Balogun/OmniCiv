"use server";

import { revalidatePath } from "next/cache";
import { createProject, type CreateProjectInput, type CreateProjectResult } from "@/lib/db/projects";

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
