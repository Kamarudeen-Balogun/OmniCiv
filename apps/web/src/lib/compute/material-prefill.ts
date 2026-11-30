/**
 * Materials → wizard prefill.
 *
 * The materials library holds characteristic parameters (γ, φ′, c′, fck, fy,
 * E…) but nothing wired them into the analysis wizard: a user who wanted a
 * real soil under a footing, or C32/40 in an RC beam, had to retype the
 * numbers by hand. This module is the mapping — pure, no I/O, shared by the
 * material detail page ("Use in analysis"), the wizard's in-wizard picker and
 * the `?material=` prefill on /analyses/new.
 *
 * Field keys are the wizard's own state names (rcFck, bcGamma, …), so the
 * wizard applies a fill by calling the matching setters. A fill never
 * computes anything and never locks a value: it only sets the form's starting
 * values, which the user can edit before the engine runs. Anything the
 * material doesn't carry is listed as skipped, never guessed.
 */
import type { Material, MaterialCategory, MaterialParam } from "@/lib/data/materials";

/** Wizard method keys whose inputs include a material property. */
export type MaterialMethodKey =
  | "bearing-capacity"
  | "lateral-earth-pressure"
  | "slope-stability"
  | "rc-beam-flexure"
  | "rc-beam-shear"
  | "rc-column"
  | "column-buckling"
  | "beam"
  | "concrete-strength";

/** Display names, copied from the wizard's METHOD_CONFIGS — never invented. */
export const MATERIAL_METHOD_NAMES: Record<MaterialMethodKey, string> = {
  "bearing-capacity": "Bearing capacity (shallow foundation, Terzaghi / Meyerhof / EC7)",
  "lateral-earth-pressure": "Lateral earth pressure (retaining wall, Rankine / Coulomb)",
  "slope-stability": "Slope stability (infinite / Culmann planar / Bishop & Fellenius slices)",
  "rc-beam-flexure": "RC beam flexure (M_Rd, EC2)",
  "rc-beam-shear": "RC beam shear (any section, EC2 / ACI)",
  "rc-column": "RC column N–M interaction (any section, EC2 / ACI)",
  "column-buckling": "Column buckling (Euler critical load)",
  beam: "Beam analysis",
  "concrete-strength": "Concrete compressive strength (f_ck)",
};

export type MaterialFill = {
  /** Wizard state key → value (e.g. { rcFck: 32, rcFyk: 355 }). */
  values: Record<string, number>;
  /** Non-numeric switches the fill also sets (drainage, stiffness toggle). */
  flags: { drainage?: "drained" | "undrained"; beamStiffness?: boolean };
  /** One entry per value actually filled, for the "Filled from …" note. */
  filled: { label: string; value: number; unit: string; field: string }[];
  /** Needed parameters this material doesn't carry — shown, never guessed. */
  skipped: string[];
};

type Target = { param: string; field: string };

/**
 * Per-method: which material categories can feed it, and which parameter
 * label fills which wizard field. `cuAsCohesion` is the one engineering
 * judgement: bearing capacity's cohesion field is "c′ / undrained strength
 * c_u" and the wizard has a drainage switch, so a material with only c_u
 * fills the field AND flips the switch to undrained. The other geotech
 * methods take effective cohesion only.
 */
const MATERIAL_TARGETS: Record<
  MaterialMethodKey,
  { categories: MaterialCategory[]; targets: Target[]; cuAsCohesion?: boolean }
> = {
  "bearing-capacity": {
    categories: ["Soil", "Aggregate"],
    targets: [
      { param: "γ", field: "bcGamma" },
      { param: "φ′", field: "bcPhi" },
      { param: "c′", field: "bcC" },
    ],
    cuAsCohesion: true,
  },
  "lateral-earth-pressure": {
    categories: ["Soil", "Aggregate"],
    targets: [
      { param: "γ", field: "lepGamma" },
      { param: "φ′", field: "lepPhi" },
      { param: "c′", field: "lepC" },
    ],
  },
  "slope-stability": {
    categories: ["Soil", "Aggregate"],
    targets: [
      { param: "γ", field: "ssGamma" },
      { param: "φ′", field: "ssPhi" },
      { param: "c′", field: "ssC" },
    ],
  },
  "rc-beam-flexure": {
    categories: ["Concrete", "Steel"],
    targets: [
      { param: "fck", field: "rcFck" },
      { param: "fy", field: "rcFyk" },
    ],
  },
  "rc-beam-shear": {
    categories: ["Concrete", "Steel"],
    targets: [
      { param: "fck", field: "rsFck" },
      { param: "fy", field: "rsFywk" },
    ],
  },
  "rc-column": {
    categories: ["Concrete", "Steel"],
    targets: [
      { param: "fck", field: "rcolFck" },
      { param: "fy", field: "rcolFyk" },
    ],
  },
  "column-buckling": {
    categories: ["Steel"],
    targets: [
      { param: "E", field: "colE" },
      { param: "fy", field: "colYield" },
    ],
  },
  beam: {
    categories: ["Steel"],
    targets: [{ param: "E", field: "beamE" }],
  },
  "concrete-strength": {
    categories: ["Concrete"],
    targets: [{ param: "fck", field: "csSpecified" }],
  },
};

/** Material categories a method accepts — drives the in-wizard picker. */
export function materialCategoriesForMethod(method: string): MaterialCategory[] {
  return MATERIAL_TARGETS[method as MaterialMethodKey]?.categories ?? [];
}

/** Methods a material can feed, in wizard order — drives "Use in analysis". */
export function methodsForMaterial(material: Material): MaterialMethodKey[] {
  const params = new Set(material.params.map((p) => canonicalParam(p.label)));
  const keys = (Object.keys(MATERIAL_TARGETS) as MaterialMethodKey[]).filter((key) => {
    const spec = MATERIAL_TARGETS[key];
    if (!spec.categories.includes(material.category)) return false;
    // At least one of the method's parameters must be present on the material.
    return spec.targets.some((t) => params.has(t.param));
  });
  // A bearing-capacity fill from c_u alone also counts (undrained clay).
  if (
    material.category === "Soil" &&
    params.has("cu") &&
    !keys.includes("bearing-capacity")
  ) {
    keys.unshift("bearing-capacity");
  }
  return keys;
}

/** Normalise a param label for matching: lowercase, no primes/spaces/units. */
function normaliseLabel(label: string): string {
  return label
    .toLowerCase()
    .replace(/[′'’\s_\-()]/g, "")
    .replace(/\(.*\)$/, "");
}

/**
 * Canonical parameter key for a label. Aliases are matched longest-first so
 * "cu" wins over "c" and "fck" over "fc". Unknown labels return null — they
 * simply don't fill anything.
 */
const PARAM_ALIASES: Record<string, string[]> = {
  "γ": ["γ", "gamma", "unitweight", "bulkunitweight", "density"],
  "φ′": ["φ′", "phi", "φ", "frictionangle", "angleofinternalfriction"],
  "c′": ["c′", "c", "cohesion", "effectivecohesion"],
  cu: ["cu", "undrainedstrength", "undrainedcohesion", "undrainedshearstrength"],
  fck: ["fck", "fc", "f'c", "concretestrength", "characteristicstrength", "specifiedstrength"],
  fy: ["fy", "fyk", "fywk", "yield", "yieldstrength", "steelyield"],
  E: ["e", "ecm", "youngsmodulus", "modulus", "elasticmodulus"],
};

export function canonicalParam(label: string): string | null {
  const norm = normaliseLabel(label);
  if (!norm) return null;
  // Longest alias first, so "cu" beats "c" and "fck" beats "fc".
  const entries = Object.entries(PARAM_ALIASES).flatMap(([key, aliases]) =>
    aliases.map((a) => ({ key, alias: a })),
  );
  entries.sort((a, b) => b.alias.length - a.alias.length);
  for (const { key, alias } of entries) {
    if (norm === alias) return key;
  }
  return null;
}

/** Numeric value of a param, or null when it isn't a plain number. */
function paramValue(p: MaterialParam): number | null {
  const v = Number.parseFloat(String(p.value).replace(",", "."));
  return Number.isFinite(v) ? v : null;
}

/**
 * The fill a material gives a method: values keyed by wizard state name, the
 * flags it also sets, and what was filled vs skipped. An empty `filled` list
 * means the material carries nothing this method uses.
 */
export function prefillForMethod(material: Material, method: string): MaterialFill {
  const spec = MATERIAL_TARGETS[method as MaterialMethodKey];
  const fill: MaterialFill = { values: {}, flags: {}, filled: [], skipped: [] };
  if (!spec) return fill;
  // The category gate lives here, not just in the picker: a rock's γ is a
  // real unit weight, but this material isn't a soil for this method — the
  // UI never offers it, and a hand-built URL gets an empty fill, not a
  // half-applicable one.
  if (!spec.categories.includes(material.category)) return fill;

  const byParam = new Map<string, MaterialParam>();
  for (const p of material.params) {
    const key = canonicalParam(p.label);
    if (key && !byParam.has(key)) byParam.set(key, p);
  }

  for (const t of spec.targets) {
    const p = byParam.get(t.param);
    const v = p ? paramValue(p) : null;
    if (p && v !== null) {
      fill.values[t.field] = v;
      fill.filled.push({ label: p.label, value: v, unit: p.unit ?? "", field: t.field });
    } else {
      fill.skipped.push(t.param);
    }
  }

  // Undrained clay under a footing: c_u fills the cohesion field and the
  // drainage switch goes to undrained (the field's own definition is
  // "c′ / undrained strength c_u").
  if (
    spec.cuAsCohesion &&
    !("bcC" in fill.values) &&
    byParam.has("cu")
  ) {
    const p = byParam.get("cu")!;
    const v = paramValue(p);
    if (v !== null) {
      fill.values.bcC = v;
      fill.flags.drainage = "undrained";
      fill.filled.push({ label: p.label, value: v, unit: p.unit ?? "", field: "bcC" });
      fill.skipped = fill.skipped.filter((s) => s !== "c′");
    }
  }

  // A steel E in a beam only matters with the stiffness section on.
  if (method === "beam" && "beamE" in fill.values) {
    fill.flags.beamStiffness = true;
  }

  return fill;
}
