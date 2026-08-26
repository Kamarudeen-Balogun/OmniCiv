"use server";

import { revalidatePath } from "next/cache";
import {
  createMaterial,
  updateMaterial,
  type MaterialInput,
  type MaterialWriteResult,
} from "@/lib/db/materials";

/**
 * Create / edit a material. The server owns the write: it derives a unique slug,
 * scopes the row to the current workspace, and revalidates the surfaces that
 * list materials so the change shows up immediately. Shared Library canon is
 * read-only — updateMaterial refuses it and returns a clear message.
 */
export async function createMaterialAction(input: MaterialInput): Promise<MaterialWriteResult> {
  const res = await createMaterial(input);
  if (res.ok) {
    revalidatePath("/materials");
    revalidatePath(`/materials/${res.slug}`);
  }
  return res;
}

export async function updateMaterialAction(
  slug: string,
  input: MaterialInput,
): Promise<MaterialWriteResult> {
  const res = await updateMaterial(slug, input);
  if (res.ok) {
    revalidatePath("/materials");
    revalidatePath(`/materials/${slug}`);
  }
  return res;
}
