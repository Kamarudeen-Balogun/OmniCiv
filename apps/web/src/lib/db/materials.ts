import "server-only";
import { getDbContext } from "@/lib/db/context";
import { relativeTime } from "@/lib/db/relative-time";
import type { Tables } from "@/lib/db/database.types";
import type { Material, MaterialCategory, MaterialParam, MaterialSource } from "@/lib/data/materials";

/**
 * Live reads for the Materials library. Returns the exact `Material` shape the
 * UI already renders, so pages swap `MATERIALS` (static) for `fetchMaterials()`
 * (DB) with no other change. Library rows are shared (workspace_id null);
 * Project/Custom rows belong to the current workspace.
 */

type Row = Tables<"materials">;

function toMaterial(r: Row): Material {
  return {
    id: r.slug ?? r.id,
    key: r.key,
    name: r.name,
    category: r.category as MaterialCategory,
    source: r.source as MaterialSource,
    standard: r.standard ?? "",
    summary: r.summary ?? "",
    params: Array.isArray(r.params) ? (r.params as unknown as MaterialParam[]) : [],
    updated: relativeTime(r.updated_at ?? r.created_at),
    order: r.sort_order,
  };
}

export async function fetchMaterials(): Promise<Material[]> {
  const { db, workspaceId } = await getDbContext();
  const { data, error } = await db
    .from("materials")
    .select("*")
    .or(`workspace_id.is.null,workspace_id.eq.${workspaceId}`)
    .order("sort_order", { ascending: false });
  if (error) throw new Error(`fetchMaterials: ${error.message}`);
  return (data ?? []).map(toMaterial);
}

export async function fetchMaterial(slug: string): Promise<Material | null> {
  const { db, workspaceId } = await getDbContext();
  const { data, error } = await db
    .from("materials")
    .select("*")
    .eq("slug", slug)
    .or(`workspace_id.is.null,workspace_id.eq.${workspaceId}`)
    .maybeSingle();
  if (error) throw new Error(`fetchMaterial(${slug}): ${error.message}`);
  return data ? toMaterial(data) : null;
}
