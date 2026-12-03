import "server-only";
import { getDbContext } from "@/lib/db/context";
import { guardNullResult } from "@/lib/db/null-guard";
import {
  validateDefinition,
  type CustomDefinition,
} from "@/lib/compute/custom-formula";
import type { Json } from "@/lib/db/database.types";

/**
 * Custom calculations — the DB half. Definitions live in
 * `custom_calculations` (workspace-scoped, RLS: any workspace member reads
 * and writes). Nothing stored here is ever trusted as a result: running a
 * saved calculation re-sends the definition to the engine, which
 * re-validates names, units and dimensions before it runs.
 */

export type CustomCalcRow = {
  id: string;
  workspace_id: string;
  name: string;
  description: string;
  definition: CustomDefinition;
  created_by: string | null;
  created_at: string;
  updated_at: string;
};

const SELECT =
  "id, workspace_id, name, description, definition, created_by, created_at, updated_at";

function toRow(data: Record<string, unknown>): CustomCalcRow {
  return {
    id: String(data.id),
    workspace_id: String(data.workspace_id),
    name: String(data.name),
    description: String(data.description ?? ""),
    definition: data.definition as CustomDefinition,
    created_by: (data.created_by as string | null) ?? null,
    created_at: String(data.created_at),
    updated_at: String(data.updated_at),
  };
}

export async function listCustomCalcs(): Promise<CustomCalcRow[]> {
  const { db } = await getDbContext();
  const { data, error } = await db
    .from("custom_calculations")
    .select(SELECT)
    .order("updated_at", { ascending: false });
  // Pre-migration the table isn't there yet (42P01) — the list page must
  // still render; it shows an empty list and creation fails honestly with
  // the DB error instead of a 500.
  if (error?.code === "42P01") return [];
  if (error || !data) throw new Error(error?.message ?? "Could not list custom calculations.");
  return (data as Record<string, unknown>[]).map(toRow);
}

export async function getCustomCalc(id: string): Promise<CustomCalcRow | null> {
  const { db } = await getDbContext();
  const { data, error } = await db
    .from("custom_calculations")
    .select(SELECT)
    .eq("id", id)
    .single();
  if (error?.code === "42P01") return null;
  // PGRST116 is `.single()` reporting zero rows: 404 only under a valid
  // session — see the guard (lib/db/null-guard.ts). The 42P01 branch
  // above stays as-is: a missing table pre-migration is not a session
  // failure.
  if (error?.code === "PGRST116") return guardNullResult();
  if (error || !data) throw new Error(error?.message ?? "Could not load the calculation.");
  return toRow(data as Record<string, unknown>);
}

export async function createCustomCalc(input: {
  name: string;
  description?: string;
  definition: CustomDefinition;
}): Promise<{ ok: true; row: CustomCalcRow } | { ok: false; error: string }> {
  const name = input.name.trim();
  if (name.length < 1 || name.length > 120) {
    return { ok: false, error: "Give the calculation a name (1–120 characters)." };
  }
  const problems = validateDefinition(input.definition);
  if (problems.length > 0) {
    return { ok: false, error: problems[0] };
  }
  const { db, workspaceId, userId } = await getDbContext();
  const { data, error } = await db
    .from("custom_calculations")
    .insert({
      workspace_id: workspaceId,
      name,
      description: (input.description ?? "").trim(),
      definition: input.definition as unknown as Json,
      created_by: userId,
    })
    .select(SELECT)
    .single();
  if (error || !data) {
    if (error?.code === "23505") {
      return { ok: false, error: `A calculation called "${name}" already exists in this workspace.` };
    }
    return { ok: false, error: error?.message ?? "Could not save the calculation." };
  }
  return { ok: true, row: toRow(data as Record<string, unknown>) };
}

export async function updateCustomCalc(
  id: string,
  input: { name: string; description?: string; definition: CustomDefinition },
): Promise<{ ok: true; row: CustomCalcRow } | { ok: false; error: string }> {
  const name = input.name.trim();
  if (name.length < 1 || name.length > 120) {
    return { ok: false, error: "Give the calculation a name (1–120 characters)." };
  }
  const problems = validateDefinition(input.definition);
  if (problems.length > 0) {
    return { ok: false, error: problems[0] };
  }
  const { db } = await getDbContext();
  const { data, error } = await db
    .from("custom_calculations")
    .update({
      name,
      description: (input.description ?? "").trim(),
      definition: input.definition as unknown as Json,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .select(SELECT)
    .single();
  if (error || !data) {
    if (error?.code === "23505") {
      return { ok: false, error: `A calculation called "${name}" already exists in this workspace.` };
    }
    return { ok: false, error: error?.message ?? "Could not save the calculation." };
  }
  return { ok: true, row: toRow(data as Record<string, unknown>) };
}

export async function deleteCustomCalc(id: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const { db } = await getDbContext();
  const { error } = await db.from("custom_calculations").delete().eq("id", id);
  if (error) {
    return { ok: false, error: error.message ?? "Could not delete the calculation." };
  }
  return { ok: true };
}
