/**
 * Datasets → wizard prefill.
 *
 * A dataset is registered with a free-text kind (its `schema_key`, e.g.
 * "triaxial-cu", "sieve", "atterberg") and — since the wizard wiring — its
 * pasted rows stored in `data_payload`. This module is the bridge: resolve
 * the kind to a wizard method, then run the stored grid through the same
 * column resolver the spreadsheet importer uses (`resolveGrid`), so a dataset
 * and a file import behave identically and a dataset whose columns don't fit
 * the method fails honestly instead of filling garbage.
 *
 * Pure, no I/O: the page fetches the dataset and calls these helpers.
 */
import { IMPORT_SCHEMAS, resolveGrid, type ResolveResult } from "@/lib/import/resolver";

/** Normalise a kind the way a human would type it: lower, no separators. */
function normaliseKind(kind: string): string {
  return kind.toLowerCase().replace(/[\s_\-]+/g, "");
}

/**
 * Wizard method keys a dataset kind can load into, in match order. The
 * IMPORT_SCHEMAS keys match directly; the aliases cover how the kind field
 * is actually filled in ("triaxial-cu", "sieve", "proctor", "cubes"…).
 */
const KIND_ALIASES: Record<string, string[]> = {
  triaxial: ["triaxial", "triaxialcu", "cu", "triaxialtest", "triaxialseries"],
  beam: ["beam", "pointloads", "loads"],
  atterberg: ["atterberg", "limits", "llpl", "liquidlimit", "atterberglimits"],
  compaction: ["compaction", "proctor", "proctorcompaction"],
  "particle-size": ["particlesize", "sieve", "sieves", "psd", "grading", "gradation", "sieveanalysis"],
  "direct-shear": ["directshear", "shearbox", "shear", "directshearbox"],
  "concrete-strength": ["concretestrength", "cube", "cubes", "compressive", "compressivestrength"],
  "flexural-strength": ["flexuralstrength", "flexural", "prism", "prisms", "modulusofrupture"],
  "traverse-bowditch": ["traverse", "traversebowditch", "bowditch", "traverselegs"],
  consolidation: ["oedometer", "oedometertest", "oedometerconsolidation"],
};

/** Resolve a dataset's kind to the wizard method it loads into, or null. */
export function resolveDatasetMethod(schemaKey: string | null | undefined): string | null {
  if (!schemaKey) return null;
  const norm = normaliseKind(schemaKey);
  if (!norm) return null;
  if (IMPORT_SCHEMAS[norm]) return norm;
  for (const [method, aliases] of Object.entries(KIND_ALIASES)) {
    if (aliases.includes(norm)) return method;
  }
  return null;
}

/** Whether a method has an import schema (i.e. can take trial rows at all). */
export function methodHasImportSchema(method: string): boolean {
  return Boolean(IMPORT_SCHEMAS[method]);
}

/**
 * Methods whose trial rows the wizard can actually import — must match the
 * importTrials branches in NewAnalysisWizard. A method can be validatable
 * without being loadable: consolidation's oedometer curve is a lab record
 * whose derived indices (Cc, e₀, σ'₀) the wizard takes as scalars, so it
 * validates but offers no "Load into wizard" button. Keep this list in step
 * with importTrials: a new schema without a wizard branch must NOT be added
 * here, or the button would promise rows the form cannot take.
 */
const WIZARD_IMPORT_METHODS: ReadonlySet<string> = new Set([
  "triaxial",
  "beam",
  "atterberg",
  "compaction",
  "particle-size",
  "direct-shear",
  "concrete-strength",
  "flexural-strength",
  "traverse-bowditch",
]);

/** True when the wizard has an import branch for this method's trial rows. */
export function methodHasWizardImport(method: string | null | undefined): boolean {
  return !!method && WIZARD_IMPORT_METHODS.has(method);
}

export type DatasetGrid = { columns: string[]; rows: string[][] };

/**
 * Resolve a stored dataset grid into typed trial rows for a method, using
 * the same resolver as the spreadsheet importer. Returns the resolver's
 * result unchanged — `ok: false` carries the human-readable reason, and
 * `warnings` (e.g. skipped rows) travel with the success case.
 */
export function resolveDatasetGrid(grid: DatasetGrid | null, method: string): ResolveResult {
  const schema = IMPORT_SCHEMAS[method];
  if (!schema) {
    return {
      ok: false,
      headerRow: null,
      mapping: {},
      rows: [],
      warnings: [],
      error: `No import schema for method "${method}" — this method takes scalar inputs, not trial rows.`,
    };
  }
  if (!grid || grid.rows.length === 0) {
    return {
      ok: false,
      headerRow: null,
      mapping: Object.fromEntries(schema.fields.map((f) => [f.key, null])),
      rows: [],
      warnings: [],
      error: "This dataset has no stored rows to load.",
    };
  }
  return resolveGrid([grid.columns, ...grid.rows], schema);
}
