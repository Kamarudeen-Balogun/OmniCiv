/**
 * Smart column resolver: turn a raw spreadsheet grid into typed trial rows for
 * a specific compute method, by fuzzy-matching the sheet's column headers to
 * the fields that method expects.
 *
 * It is deliberately forgiving about how lab data is labelled — "σ₃", "sigma3",
 * "Cell pressure (kPa)", "confining" all resolve to the same field — but it
 * never silently invents data: unmatched required columns, skipped rows and
 * out-of-range values are all surfaced as warnings for the user to see before
 * anything is written into the form. Nothing here computes engineering results;
 * it only maps and coerces inputs, which the user then reviews and edits.
 */

export type ImportField = {
  key: string;
  label: string;
  unit?: string;
  /** Human-friendly synonyms shown to the user AND used for matching. */
  aliases: string[];
  /** Plausible range; values outside emit a (non-blocking) warning. */
  min?: number;
  max?: number;
  /** Representative values used to build the downloadable CSV template. */
  sample?: number[];
};

export type ImportSchema = {
  method: string;
  title: string;
  hint: string;
  fields: ImportField[];
  minRows: number;
};

export type ResolveResult = {
  ok: boolean;
  error?: string;
  /** Detected header labels, or null when the sheet had no header row. */
  headerRow: string[] | null;
  /** field key → source column index (null = unmatched). */
  mapping: Record<string, number | null>;
  /** Clean numeric rows, one record per usable data row. */
  rows: Array<Record<string, number>>;
  warnings: string[];
};

import { COMPRESSION } from "@/lib/compute/consolidation-example";

/* ------------------------------------------------------------------ */
/* Per-method schemas                                                  */
/* ------------------------------------------------------------------ */

export const IMPORT_SCHEMAS: Record<string, ImportSchema> = {
  triaxial: {
    method: "triaxial",
    title: "Triaxial specimens (CU)",
    hint: "One row per specimen, as raw bench readings: cell pressure σ₃, the peak proving-ring reading R, the axial deformation ΔL at failure and the pore pressure u at failure. Specimen diameter, length and ring calibration are entered once on the form; the engine derives the area correction and the deviator, principal and effective stresses.",
    minRows: 2,
    fields: [
      {
        key: "cellPressure",
        label: "Cell pressure σ₃",
        unit: "kPa",
        aliases: ["sigma3", "s3", "confining", "cell pressure", "minor principal", "cell", "sigma 3", "σ3", "confining pressure", "cell stress"],
        min: 0,
        max: 100000,
        sample: [160, 300],
      },
      {
        key: "ringReading",
        label: "Proving-ring reading R",
        unit: "div",
        aliases: ["ring reading", "proving ring", "proving-ring reading", "dial", "dial reading", "r", "gauge", "reading", "load ring", "force ring"],
        min: 0,
        max: 1000000,
        sample: [180, 305],
      },
      {
        key: "axialDeformation",
        label: "Axial deformation ΔL",
        unit: "mm",
        aliases: ["axial deformation", "deformation", "dl", "delta l", "axial", "compression", "shortening", "displacement", "vertical deformation"],
        min: 0,
        max: 100000,
        sample: [5, 8],
      },
      {
        key: "porePressure",
        label: "Pore pressure u",
        unit: "kPa",
        aliases: ["pore pressure", "pore water pressure", "u", "pwp", "pore", "back pressure", "excess pore pressure", "pore-water pressure"],
        max: 100000,
        sample: [60, 100],
      },
    ],
  },
  beam: {
    method: "beam",
    title: "Point loads",
    hint: "One row per point load: its magnitude and position measured from the left support.",
    minRows: 1,
    fields: [
      {
        key: "magnitude",
        label: "Load magnitude",
        unit: "kN",
        aliases: ["load", "p", "force", "magnitude", "point load", "kn", "value"],
        min: 0,
        max: 1000000,
        sample: [40, 25],
      },
      {
        key: "position",
        label: "Position from left support",
        unit: "m",
        aliases: ["position", "x", "location", "distance", "a", "from left", "offset"],
        min: 0,
        max: 100000,
        sample: [4, 6],
      },
    ],
  },
  atterberg: {
    method: "atterberg",
    title: "Liquid-limit trials (Casagrande cup)",
    hint: "One row per Casagrande-cup trial: number of blows N and the raw moisture-tin masses (empty, tin + wet, tin + dry). The engine derives each water content. Plastic-limit trials are entered below.",
    minRows: 2,
    fields: [
      {
        key: "blows",
        label: "Blows N",
        aliases: ["blows", "n", "number of blows", "count", "taps", "no of blows", "no. of blows"],
        min: 1,
        max: 200,
        sample: [15, 20, 28, 33],
      },
      {
        key: "tinMass",
        label: "Empty tin m_c",
        unit: "g",
        aliases: ["tin", "empty tin", "tin mass", "tare", "container", "can", "mc", "tin tare", "cup"],
        min: 0,
        max: 10000,
        sample: [12, 12, 12, 12],
      },
      {
        key: "tinWetMass",
        label: "Tin + wet soil m_tw",
        unit: "g",
        aliases: ["tin+wet", "tin + wet", "wet+tin", "tin wet", "mtw", "tin and wet soil", "wet mass", "tin plus wet"],
        min: 0,
        max: 10000,
        sample: [40.4, 39.8, 39.2, 38.8],
      },
      {
        key: "tinDryMass",
        label: "Tin + dry soil m_td",
        unit: "g",
        aliases: ["tin+dry", "tin + dry", "dry+tin", "tin dry", "mtd", "tin and dry soil", "dry mass", "oven dry", "tin plus dry"],
        min: 0,
        max: 10000,
        sample: [32, 32, 32, 32],
      },
    ],
  },
  compaction: {
    method: "compaction",
    title: "Compaction trials (Proctor)",
    hint: "One row per compaction point, as raw bench weighings: mould + wet soil, and the moisture-tin masses (empty, tin + wet, tin + dry). The engine derives water content and density.",
    minRows: 3,
    fields: [
      {
        key: "mouldSoilMass",
        label: "Mould + wet soil m₂",
        unit: "g",
        aliases: ["mould+soil", "mould + soil", "mold+soil", "mould soil", "m2", "mould+wet", "wet+mould", "mass of mould and soil", "mould plus soil"],
        min: 1,
        max: 100000,
        sample: [3845, 3961, 4025, 4036, 3991],
      },
      {
        key: "tinMass",
        label: "Empty tin m_c",
        unit: "g",
        aliases: ["tin", "empty tin", "tin mass", "tare", "container", "can", "mc", "tin tare", "cup"],
        min: 0,
        max: 10000,
        sample: [20, 20, 20, 20, 20],
      },
      {
        key: "tinWetMass",
        label: "Tin + wet soil m_tw",
        unit: "g",
        aliases: ["tin+wet", "tin + wet", "wet+tin", "tin wet", "mtw", "tin and wet soil", "wet mass", "tin plus wet"],
        min: 0,
        max: 10000,
        sample: [74, 75, 76, 77, 78],
      },
      {
        key: "tinDryMass",
        label: "Tin + dry soil m_td",
        unit: "g",
        aliases: ["tin+dry", "tin + dry", "dry+tin", "tin dry", "mtd", "tin and dry soil", "dry mass", "oven dry", "tin plus dry"],
        min: 0,
        max: 10000,
        sample: [70, 70, 70, 70, 70],
      },
    ],
  },
  "particle-size": {
    method: "particle-size",
    title: "Sieve stack",
    hint: "One row per sieve, coarsest first: aperture size and the mass retained on it. The pan mass is entered below.",
    minRows: 2,
    fields: [
      {
        key: "size",
        label: "Sieve aperture",
        unit: "mm",
        aliases: ["sieve size", "aperture", "size", "opening", "sieve", "mesh", "diameter", "mm"],
        min: 0.0001,
        max: 1000,
        sample: [10, 6.3, 3.35, 2, 1.18, 0.6, 0.3, 0.15, 0.063],
      },
      {
        key: "retained",
        label: "Mass retained",
        unit: "g",
        aliases: ["mass retained", "retained", "mass", "weight retained", "weight", "retained mass", "g"],
        min: 0,
        max: 1000000,
        sample: [40, 35, 75, 50, 60, 90, 60, 40, 30],
      },
    ],
  },
  "direct-shear": {
    method: "direct-shear",
    title: "Direct-shear specimens",
    hint: "One row per specimen: the applied normal load N and the peak proving-ring reading R at failure. The box side and ring calibration are entered once on the form; the engine reduces these to σₙ and τ.",
    minRows: 2,
    fields: [
      {
        key: "normalLoad",
        label: "Normal load N",
        unit: "N",
        aliases: ["normal load", "normal force", "vertical load", "n", "load", "applied load", "yoke load"],
        min: 0,
        max: 1000000,
        sample: [360, 720, 1080, 1440],
      },
      {
        key: "shearRingReading",
        label: "Proving-ring reading R",
        unit: "div",
        aliases: ["ring reading", "proving ring", "proving-ring reading", "dial", "dial reading", "r", "gauge", "shear ring", "reading"],
        min: 0,
        max: 1000000,
        sample: [130, 230, 330, 430],
      },
    ],
  },
  "concrete-strength": {
    method: "concrete-strength",
    title: "Concrete specimens",
    hint: "One row per cube or cylinder: the peak failure load P recorded on the compression machine. The specimen geometry, specified class and fractile factor are entered once on the form; the engine derives the loaded area, each strength f_c = P/A, the mean, the standard deviation and the characteristic strength.",
    minRows: 1,
    fields: [
      {
        key: "failureLoad",
        label: "Failure load P",
        unit: "kN",
        aliases: ["failure load", "peak load", "max load", "maximum load", "crushing load", "ultimate load", "breaking load", "load", "p", "force", "compressive load", "failure"],
        min: 0,
        max: 1000000,
        sample: [675, 742.5, 810],
      },
    ],
  },
  "flexural-strength": {
    method: "flexural-strength",
    title: "Concrete prisms (flexure)",
    hint: "One row per prism: the peak failure load F recorded in the flexure rig. The span, specimen width and depth, loading configuration and fractile factor are entered once on the form; the engine reduces each load to a modulus of rupture f_r, then forms the mean, standard deviation and characteristic value.",
    minRows: 1,
    fields: [
      {
        key: "failureLoad",
        label: "Failure load F",
        unit: "kN",
        aliases: ["failure load", "peak load", "max load", "maximum load", "breaking load", "rupture load", "ultimate load", "load", "f", "p", "force", "failure"],
        min: 0,
        max: 1000000,
        sample: [15, 16.5, 18],
      },
    ],
  },
  "traverse-bowditch": {
    method: "traverse-bowditch",
    title: "Traverse legs",
    hint: "One row per leg, in survey order around the loop: the whole-circle bearing (azimuth, clockwise from north, in degrees) and the horizontal length of the leg. The start-station coordinates are entered once on the form; the engine reduces each leg to its latitude/departure, finds the misclosure, applies the Bowditch adjustment and returns the closed coordinates and area.",
    minRows: 3,
    fields: [
      {
        key: "bearing",
        label: "Bearing (azimuth)",
        unit: "°",
        aliases: ["bearing", "azimuth", "whole circle bearing", "wcb", "direction", "az", "angle", "heading", "brg"],
        min: 0,
        max: 360,
        sample: [90, 180, 270, 0],
      },
      {
        key: "length",
        label: "Leg length",
        unit: "m",
        aliases: ["length", "distance", "horizontal distance", "leg length", "l", "dist", "d", "chainage", "measured length"],
        min: 0,
        max: 1000000,
        sample: [200, 100, 200, 99],
      },
    ],
  },
  consolidation: {
    method: "consolidation",
    title: "Oedometer curve (e–log σ′)",
    hint: "One row per oedometer load increment: the applied effective stress σ′ and the void ratio e measured at the end of the increment. The points form the e–log σ′ compression curve the consolidation indices (Cc/Cr) are read from. The consolidation wizard takes those derived indices as scalars, so this dataset validates the curve record — it does not load into the wizard.",
    minRows: 2,
    fields: [
      {
        key: "pressure",
        label: "Effective stress σ′",
        unit: "kPa",
        aliases: ["effective stress", "pressure", "stress", "sigma", "σ′", "vertical stress", "applied pressure", "load", "consolidation pressure", "oedometer pressure", "sigma prime"],
        min: 0,
        max: 100000,
        sample: COMPRESSION.map((p) => p.sigma),
      },
      {
        key: "voidRatio",
        label: "Void ratio e",
        aliases: ["void ratio", "e", "void-ratio", "voids ratio", "voids"],
        min: 0,
        max: 10,
        sample: COMPRESSION.map((p) => p.e),
      },
    ],
  },
};

/* ------------------------------------------------------------------ */
/* Template CSV                                                        */
/* ------------------------------------------------------------------ */

/**
 * Build the downloadable template for a schema: the canonical column
 * headers (field labels) plus one row per sample set, zipped by index.
 * The template is the published file structure — what the upload form
 * shows and what a user can fill in and upload back.
 */
export function buildTemplateCsv(schema: ImportSchema): string {
  const header = schema.fields.map((f) => csvCell(f.label)).join(",");
  const rows: string[] = [];
  const n = Math.max(1, ...schema.fields.map((f) => f.sample?.length ?? 0));
  for (let i = 0; i < n; i++) {
    rows.push(
      schema.fields
        .map((f) => {
          const s = f.sample ?? [];
          const v = s.length ? s[Math.min(i, s.length - 1)] : "";
          return csvCell(String(v));
        })
        .join(","),
    );
  }
  return [header, ...rows].join("\n") + "\n";
}

function csvCell(v: string): string {
  return /[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
}

/* ------------------------------------------------------------------ */
/* Resolver                                                            */
/* ------------------------------------------------------------------ */

export function resolveGrid(
  grid: string[][],
  schema: ImportSchema,
): ResolveResult {
  const warnings: string[] = [];
  const empty: ResolveResult = {
    ok: false,
    headerRow: null,
    mapping: Object.fromEntries(schema.fields.map((f) => [f.key, null])),
    rows: [],
    warnings,
  };

  const nonEmpty = grid.filter((r) => r.some((c) => c.trim() !== ""));
  if (nonEmpty.length === 0) return { ...empty, error: "The file has no data." };

  // Detect a header row: row 0 is a header if it has a non-numeric label cell.
  const first = nonEmpty[0];
  const hasHeader = first.some((c) => c.trim() !== "" && !isNumeric(c));
  const headerRow = hasHeader ? first : null;
  const dataRows = hasHeader ? nonEmpty.slice(1) : nonEmpty;

  // Map fields to columns.
  const mapping: Record<string, number | null> = {};
  if (headerRow) {
    assignByHeader(headerRow, schema, mapping, warnings);
  } else {
    // No header — assume columns are in the schema's declared order.
    schema.fields.forEach((f, i) => {
      mapping[f.key] = i < first.length ? i : null;
    });
    warnings.push(
      `No header row detected — assumed columns in order: ${schema.fields
        .map((f) => f.label)
        .join(", ")}. Check the preview.`,
    );
  }

  const unmatched = schema.fields.filter((f) => mapping[f.key] == null);
  if (unmatched.length) {
    return {
      ...empty,
      mapping,
      headerRow,
      error: `Couldn't find a column for: ${unmatched
        .map((f) => `${f.label}${f.aliases.length ? ` (try a header like “${f.aliases[0]}”)` : ""}`)
        .join("; ")}.`,
    };
  }

  // Extract numeric rows.
  const rows: Array<Record<string, number>> = [];
  let skipped = 0;
  const outOfRange = new Set<string>();

  for (const raw of dataRows) {
    if (raw.every((c) => c.trim() === "")) continue;
    const rec: Record<string, number> = {};
    let bad = false;
    for (const f of schema.fields) {
      const col = mapping[f.key]!;
      const n = parseNumber(raw[col] ?? "");
      if (n == null) {
        bad = true;
        break;
      }
      if ((f.min != null && n < f.min) || (f.max != null && n > f.max)) {
        outOfRange.add(f.key);
      }
      rec[f.key] = n;
    }
    if (bad) {
      skipped++;
      continue;
    }
    rows.push(rec);
  }

  if (skipped) {
    warnings.push(`Skipped ${skipped} row${skipped === 1 ? "" : "s"} that weren't fully numeric.`);
  }
  for (const key of outOfRange) {
    const f = schema.fields.find((x) => x.key === key)!;
    warnings.push(
      `Some “${f.label}” values look outside the usual range${
        f.min != null && f.max != null ? ` (${f.min}–${f.max}${f.unit ? ` ${f.unit}` : ""})` : ""
      } — double-check units.`,
    );
  }

  if (rows.length < schema.minRows) {
    return {
      ...empty,
      mapping,
      headerRow,
      rows,
      error: `Need at least ${schema.minRows} usable row${schema.minRows === 1 ? "" : "s"} — found ${rows.length}.`,
    };
  }

  return { ok: true, headerRow, mapping, rows, warnings };
}

/** Greedy best-score assignment of schema fields to header columns. */
function assignByHeader(
  header: string[],
  schema: ImportSchema,
  mapping: Record<string, number | null>,
  warnings: string[],
): void {
  for (const f of schema.fields) mapping[f.key] = null;

  const normHeaders = header.map((h) => normalize(h));
  const candidates: Array<{ field: string; col: number; score: number }> = [];

  for (const f of schema.fields) {
    for (let c = 0; c < header.length; c++) {
      const s = scoreHeader(normHeaders[c], f);
      if (s > 0.49) candidates.push({ field: f.key, col: c, score: s });
    }
  }
  candidates.sort((a, b) => b.score - a.score);

  const usedCols = new Set<number>();
  const usedFields = new Set<string>();
  for (const cand of candidates) {
    if (usedFields.has(cand.field) || usedCols.has(cand.col)) continue;
    mapping[cand.field] = cand.col;
    usedFields.add(cand.field);
    usedCols.add(cand.col);
  }

  for (const f of schema.fields) {
    const col = mapping[f.key];
    if (col != null && header[col] && normalize(header[col]) !== normalize(f.label)) {
      // Note non-obvious matches so the user can sanity-check.
      const exactAlias = f.aliases.some((a) => normalize(a) === normalize(header[col]));
      if (!exactAlias) {
        warnings.push(`Matched “${header[col].trim()}” → ${f.label}.`);
      }
    }
  }
}

/** Best alias score for one header cell against one field. */
function scoreHeader(headerNorm: string, field: ImportField): number {
  if (!headerNorm) return 0;
  const headerTokens = new Set(headerNorm.split(" ").filter(Boolean));
  let best = 0;

  const targets = [field.key, field.label, ...field.aliases];
  for (const t of targets) {
    const a = normalize(t);
    if (!a) continue;
    if (a === headerNorm) return 1;

    // Single-character aliases (n, p, w, x, a) must match a whole token exactly.
    if (a.length === 1) {
      if (headerTokens.has(a)) best = Math.max(best, 0.9);
      continue;
    }

    if (headerNorm.includes(a) || a.includes(headerNorm)) {
      best = Math.max(best, 0.85);
      continue;
    }
    // Token overlap (Jaccard).
    const aTokens = new Set(a.split(" ").filter(Boolean));
    const overlap = [...aTokens].filter((x) => headerTokens.has(x)).length;
    if (overlap > 0) {
      const jac = overlap / new Set([...aTokens, ...headerTokens]).size;
      best = Math.max(best, 0.5 + 0.4 * jac);
    }
  }
  return best;
}

/* ------------------------------------------------------------------ */
/* Text helpers                                                        */
/* ------------------------------------------------------------------ */

const UNICODE_MAP: Record<string, string> = {
  σ: "sigma",
  ρ: "rho",
  φ: "phi",
  ø: "phi",
  µ: "u",
  "₀": "0", "₁": "1", "₂": "2", "₃": "3", "₄": "4",
  "₅": "5", "₆": "6", "₇": "7", "₈": "8", "₉": "9",
  "⁰": "0", "¹": "1", "²": "2", "³": "3", "⁴": "4",
};

/** lower-case, transliterate greek/subscripts, drop punctuation, collapse spaces. */
function normalize(s: string): string {
  let out = "";
  for (const ch of s) out += UNICODE_MAP[ch] ?? ch;
  return out
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** True if the trimmed cell parses as a lone number (allows %, thousands, units). */
function isNumeric(s: string): boolean {
  return parseNumber(s) != null && /\d/.test(s);
}

/**
 * Pull the first numeric value out of a cell: strips thousands separators and
 * ignores trailing units/symbols ("1,969.92", "12%", "2.15 Mg/m³" all parse).
 */
export function parseNumber(s: string): number | null {
  if (s == null) return null;
  const cleaned = s.replace(/,/g, "").trim();
  const m = cleaned.match(/-?\d+(?:\.\d+)?/);
  if (!m) return null;
  const n = Number(m[0]);
  return Number.isFinite(n) ? n : null;
}
