/**
 * Materials library — reusable soil/rock/concrete/steel definitions with
 * their characteristic parameters, each tied to a source standard. This is a
 * library that grows large, so it is a first-class searchable resource (not a
 * top-level tab that competes for nav slots). Sample data for now; shape
 * matches the eventual `materials` table.
 */

export type MaterialCategory = "Soil" | "Rock" | "Concrete" | "Steel" | "Aggregate";
export type MaterialSource = "Library" | "Project" | "Custom";

/** Every material category, in display order — drives the create/edit form. */
export const MATERIAL_CATEGORIES: MaterialCategory[] = [
  "Soil",
  "Rock",
  "Concrete",
  "Steel",
  "Aggregate",
];

/** Sources a user can author. "Library" is reserved for shared canon and is not
 *  offered in the form — user materials are Project- or workspace-Custom. */
export const AUTHORABLE_SOURCES: MaterialSource[] = ["Custom", "Project"];

export type MaterialParam = { label: string; value: string; unit: string };

export type Material = {
  id: string;
  key: string; // machine key, e.g. "soil.clay.stiff"
  name: string;
  category: MaterialCategory;
  source: MaterialSource;
  standard: string;
  summary: string;
  params: MaterialParam[];
  updated: string;
  order: number;
  /** True when the material is a seeded demo example, not the owner's own
   *  definition — rendered as a "Seeded example" chip in the explorer. */
  seeded?: boolean;
};

/** Slugs (fixture ids) of the demo materials `runSeed` copied into the live
 *  DB with a workspace — the Project/Custom pair (Soft silt, Type 1 fill).
 *  The Library rows are shared (workspace_id null) and are recognised as
 *  seeded by that alone in lib/db/materials.ts — a slug alone is not proof
 *  of seeding for the workspace rows: the DB layer also requires the row to
 *  live in the demo workspace. They are labelled, never deleted. */
export const SEEDED_MATERIAL_SLUGS: ReadonlySet<string> = new Set(["silt-soft", "aggregate-type1"]);

export const MATERIALS: Material[] = [
  {
    id: "clay-stiff",
    key: "soil.clay.stiff",
    name: "Stiff clay (CH)",
    category: "Soil",
    source: "Library",
    standard: "BS 1377-2",
    summary: "High-plasticity stiff clay typical of glacial till deposits.",
    params: [
      { label: "γ", value: "19.5", unit: "kN/m³" },
      { label: "φ′", value: "24", unit: "°" },
      { label: "c′", value: "25", unit: "kPa" },
      { label: "cu", value: "110", unit: "kPa" },
    ],
    updated: "2h ago",
    order: 100,
  },
  {
    id: "sand-dense",
    key: "soil.sand.dense",
    name: "Dense sand (SW)",
    category: "Soil",
    source: "Library",
    standard: "ASTM D2487",
    summary: "Well-graded dense sand, drained shear parameters.",
    params: [
      { label: "γ", value: "20.0", unit: "kN/m³" },
      { label: "φ′", value: "38", unit: "°" },
      { label: "c′", value: "0", unit: "kPa" },
      { label: "Dr", value: "80", unit: "%" },
    ],
    updated: "1d ago",
    order: 95,
  },
  {
    id: "silt-soft",
    key: "soil.silt.soft",
    name: "Soft silt (ML)",
    category: "Soil",
    source: "Project",
    standard: "BS 1377-2",
    summary: "Normally-consolidated low-plasticity silt from BH-05.",
    params: [
      { label: "γ", value: "17.2", unit: "kN/m³" },
      { label: "φ′", value: "28", unit: "°" },
      { label: "c′", value: "3", unit: "kPa" },
      { label: "cu", value: "22", unit: "kPa" },
    ],
    updated: "3d ago",
    order: 80,
    seeded: true,
  },
  {
    id: "rock-sandstone",
    key: "rock.sandstone.weak",
    name: "Weak sandstone",
    category: "Rock",
    source: "Library",
    standard: "ISRM 1981",
    summary: "Weak, weathered sandstone bedrock — UCS characterization.",
    params: [
      { label: "γ", value: "23.5", unit: "kN/m³" },
      { label: "UCS", value: "18", unit: "MPa" },
      { label: "GSI", value: "45", unit: "" },
    ],
    updated: "1w ago",
    order: 70,
  },
  {
    id: "concrete-c32",
    key: "concrete.c32-40",
    name: "Concrete C32/40",
    category: "Concrete",
    source: "Library",
    standard: "Eurocode 2",
    summary: "Structural concrete for foundations and piles.",
    params: [
      { label: "fck", value: "32", unit: "MPa" },
      { label: "Ecm", value: "33", unit: "GPa" },
      { label: "γ", value: "25", unit: "kN/m³" },
    ],
    updated: "2w ago",
    order: 50,
  },
  {
    id: "steel-s355",
    key: "steel.s355",
    name: "Structural steel S355",
    category: "Steel",
    source: "Library",
    standard: "Eurocode 3",
    summary: "Hot-rolled structural steel for sheet piles and frames.",
    params: [
      { label: "fy", value: "355", unit: "MPa" },
      { label: "E", value: "210", unit: "GPa" },
      { label: "γ", value: "78.5", unit: "kN/m³" },
    ],
    updated: "3w ago",
    order: 40,
  },
  {
    id: "aggregate-type1",
    key: "aggregate.type1",
    name: "Type 1 granular fill",
    category: "Aggregate",
    source: "Custom",
    standard: "SHW 803",
    summary: "Crushed granular sub-base fill, compacted.",
    params: [
      { label: "γ", value: "21.0", unit: "kN/m³" },
      { label: "φ′", value: "40", unit: "°" },
      { label: "CBR", value: "80", unit: "%" },
    ],
    updated: "1mo ago",
    order: 30,
    seeded: true,
  },
];

export const MATERIAL_CATEGORY_ICON: Record<MaterialCategory, "layers" | "cube" | "grid"> = {
  Soil: "layers",
  Rock: "cube",
  Concrete: "grid",
  Steel: "grid",
  Aggregate: "cube",
};

export const MATERIAL_SOURCE_VARIANT: Record<MaterialSource, "info" | "verified" | "assumption"> = {
  Library: "info",
  Project: "verified",
  Custom: "assumption",
};
