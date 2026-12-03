import "server-only";
import { getDbContext } from "@/lib/db/context";
import { guardNullResult } from "@/lib/db/null-guard";
import { relativeTime } from "@/lib/db/relative-time";
import type { Json, Tables, TablesInsert } from "@/lib/db/database.types";
import type { Material, MaterialCategory, MaterialParam, MaterialSource } from "@/lib/data/materials";
import { SEEDED_MATERIAL_SLUGS } from "@/lib/data/materials";
import { DEMO_WORKSPACE_ID } from "@/lib/demo";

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
    // Seeded demo example, not the owner's own definition. Two shapes, both
    // planted by `runSeed` (see lib/db/seed.ts): a shared Library row
    // (workspace_id null — the app never writes a null-workspace material,
    // so a null workspace IS the seed's mark) or a known seeded slug living
    // in the demo workspace (silt-soft, aggregate-type1). No data is
    // changed — derived on read. The earlier rule required the demo
    // workspace for every slug, so the shared Library canon every user
    // actually sees (Stiff clay, Dense sand) never carried the chip
    // (audit finding 14, 2026-12-02).
    seeded:
      r.workspace_id == null ||
      (SEEDED_MATERIAL_SLUGS.has(r.slug ?? r.id) && r.workspace_id === DEMO_WORKSPACE_ID),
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

// ── Single-material detail ───────────────────────────────────────────────────
// One material assembled for its detail page: the Material itself, whether the
// current workspace owns it (shared Library rows are read-only), and — when the
// material's source standard matches a catalogued reference — the slug of its
// Knowledge page, so the spec sheet links straight to the standard behind it.

export type MaterialDetail = {
  material: Material;
  owned: boolean;
  standardSlug: string | null;
};

// Mirrors the SQL slug convention used elsewhere, so a free-text standard name
// resolves to the same Knowledge slug the reference library assigns.
function slugify(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48)
    .replace(/-+$/g, "");
}

export async function fetchMaterialDetail(slug: string): Promise<MaterialDetail | null> {
  const { db, workspaceId } = await getDbContext();
  const { data: row, error } = await db
    .from("materials")
    .select("*")
    .eq("slug", slug)
    .or(`workspace_id.is.null,workspace_id.eq.${workspaceId}`)
    .maybeSingle();
  if (error) throw new Error(`fetchMaterialDetail(${slug}): ${error.message}`);
  // Zero rows: 404 only under a valid session — see the guard
  // (lib/db/null-guard.ts).
  if (!row) await guardNullResult();
  if (!row) return null;

  const material = toMaterial(row);
  const owned = row.workspace_id === workspaceId;

  // Cross-link the source standard to its Knowledge page only when it resolves
  // to a real catalogued reference — exact code first, then a slug match. Never
  // a fabricated link: an unresolved standard renders as a plain citation chip.
  let standardSlug: string | null = null;
  const std = (row.standard ?? "").trim();
  if (std) {
    const exact = await db.from("standards").select("slug,code").eq("code", std).limit(1).maybeSingle();
    if (exact.data?.slug) {
      standardSlug = exact.data.slug;
    } else {
      const target = slugify(std);
      const all = await db.from("standards").select("slug,code");
      const hit = (all.data ?? []).find((s) => (s.slug ?? slugify(s.code)) === target);
      standardSlug = hit ? hit.slug ?? slugify(hit.code) : null;
    }
  }

  return { material, owned, standardSlug };
}

// ── Writes ────────────────────────────────────────────────────────────────
// User materials are created in the current workspace (never as shared Library
// canon). Every write is scoped to workspaceId; updates refuse to touch a shared
// Library row. The UI shape round-trips exactly through MaterialParam.

export type MaterialInput = {
  name: string;
  key?: string;
  category: MaterialCategory;
  source?: MaterialSource;
  standard?: string;
  summary?: string;
  params: MaterialParam[];
};

export type MaterialWriteResult =
  | { ok: true; slug: string; name: string }
  | { ok: false; error: string };

export type MaterialDeleteResult = { ok: true } | { ok: false; error: string };

/** Keep only params the user actually filled in (a label or a value), trimmed. */
function cleanParams(params: MaterialParam[]): MaterialParam[] {
  return (params ?? [])
    .map((p) => ({ label: (p.label ?? "").trim(), value: (p.value ?? "").trim(), unit: (p.unit ?? "").trim() }))
    .filter((p) => p.label !== "" || p.value !== "");
}

/** A user-authored source only — coerce anything else (incl. "Library") away. */
function authorSource(source?: MaterialSource): "Custom" | "Project" {
  return source === "Project" ? "Project" : "Custom";
}

export async function createMaterial(input: MaterialInput): Promise<MaterialWriteResult> {
  const name = input.name?.trim();
  if (!name) return { ok: false, error: "Give the material a name." };
  if (!input.category) return { ok: false, error: "Choose a category." };

  const { db, workspaceId } = await getDbContext();

  // Unique slug among rows this workspace can see (its own + shared Library) so
  // fetchMaterial's slug lookup can never resolve to two rows.
  const base = slugify(name) || "material";
  const { data: existing, error: exErr } = await db
    .from("materials")
    .select("slug")
    .or(`workspace_id.is.null,workspace_id.eq.${workspaceId}`)
    .like("slug", `${base}%`);
  if (exErr) return { ok: false, error: `Could not save material: ${exErr.message}` };
  const taken = new Set((existing ?? []).map((r) => r.slug));
  let slug = base;
  for (let n = 2; taken.has(slug); n++) slug = `${base}-${n}`;

  // Newest sorts first (fetchMaterials orders by sort_order desc), across every
  // visible row so a new material lands at the top of the library.
  const { data: maxRow } = await db
    .from("materials")
    .select("sort_order")
    .or(`workspace_id.is.null,workspace_id.eq.${workspaceId}`)
    .order("sort_order", { ascending: false })
    .limit(1)
    .maybeSingle();
  const sortOrder = (maxRow?.sort_order ?? 0) + 1;

  const row: TablesInsert<"materials"> = {
    slug,
    workspace_id: workspaceId,
    key: input.key?.trim() || `custom.${slug}`,
    name,
    category: input.category,
    source: authorSource(input.source),
    standard: input.standard?.trim() || null,
    summary: input.summary?.trim() || null,
    params: cleanParams(input.params) as unknown as Json,
    sort_order: sortOrder,
  };
  const { error } = await db.from("materials").insert(row);
  if (error) return { ok: false, error: `Could not save material: ${error.message}` };
  return { ok: true, slug, name };
}

export async function updateMaterial(slug: string, input: MaterialInput): Promise<MaterialWriteResult> {
  const name = input.name?.trim();
  if (!name) return { ok: false, error: "Give the material a name." };
  if (!input.category) return { ok: false, error: "Choose a category." };

  const { db, workspaceId } = await getDbContext();

  // Only a workspace-owned row is editable; shared Library canon is read-only.
  const { data: row, error: findErr } = await db
    .from("materials")
    .select("id,workspace_id")
    .eq("slug", slug)
    .or(`workspace_id.is.null,workspace_id.eq.${workspaceId}`)
    .maybeSingle();
  if (findErr) return { ok: false, error: `Could not update material: ${findErr.message}` };
  if (!row) return { ok: false, error: "Material not found." };
  if (row.workspace_id !== workspaceId) {
    return { ok: false, error: "This is a shared library material — duplicate it to make an editable copy." };
  }

  const { error } = await db
    .from("materials")
    .update({
      name,
      category: input.category,
      source: authorSource(input.source),
      standard: input.standard?.trim() || null,
      summary: input.summary?.trim() || null,
      params: cleanParams(input.params) as unknown as Json,
      key: input.key?.trim() || `custom.${slug}`,
      updated_at: new Date().toISOString(),
    })
    .eq("id", row.id);
  if (error) return { ok: false, error: `Could not update material: ${error.message}` };
  return { ok: true, slug, name };
}

/**
 * Delete a workspace-owned material. Same ownership guard as updateMaterial:
 * shared Library canon (workspace_id null) is never deletable. Materials are a
 * reference library — analyses snapshot their inputs rather than pointing at a
 * row — so removing a material never rewrites or breaks past analyses/reports.
 */
export async function deleteMaterial(slug: string): Promise<MaterialDeleteResult> {
  const { db, workspaceId } = await getDbContext();

  const { data: row, error: findErr } = await db
    .from("materials")
    .select("id,workspace_id")
    .eq("slug", slug)
    .or(`workspace_id.is.null,workspace_id.eq.${workspaceId}`)
    .maybeSingle();
  if (findErr) return { ok: false, error: `Could not delete material: ${findErr.message}` };
  if (!row) return { ok: false, error: "Material not found." };
  if (row.workspace_id !== workspaceId) {
    return { ok: false, error: "This is a shared library material — it can't be deleted." };
  }

  const { error } = await db.from("materials").delete().eq("id", row.id);
  if (error) return { ok: false, error: `Could not delete material: ${error.message}` };
  return { ok: true };
}
