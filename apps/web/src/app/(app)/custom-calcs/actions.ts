"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  createCustomCalc,
  updateCustomCalc,
  deleteCustomCalc,
} from "@/lib/db/custom-calcs";
import type { CustomDefinition } from "@/lib/compute/custom-formula";

/**
 * Server actions for Custom calculations. The definition is validated
 * client-side first (validateDefinition) and re-validated in the DB layer;
 * the engine re-validates it again when the calculation runs. Nothing
 * stored here is ever trusted as a result.
 */

export async function saveCustomCalcAction(input: {
  id?: string;
  name: string;
  description?: string;
  definition: CustomDefinition;
}): Promise<
  | { ok: true; id: string }
  | { ok: false; error: string }
> {
  const res = input.id
    ? await updateCustomCalc(input.id, {
        name: input.name,
        description: input.description,
        definition: input.definition,
      })
    : await createCustomCalc({
        name: input.name,
        description: input.description,
        definition: input.definition,
      });
  if (!res.ok) return res;
  revalidatePath("/custom-calcs");
  revalidatePath(`/custom-calcs/${res.row.id}`);
  return { ok: true, id: res.row.id };
}

export async function deleteCustomCalcAction(id: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const res = await deleteCustomCalc(id);
  if (res.ok) {
    revalidatePath("/custom-calcs");
    redirect("/custom-calcs");
  }
  return res;
}
