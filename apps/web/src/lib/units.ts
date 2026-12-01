/**
 * Unit preferences — the user's preferred unit system (metric / imperial)
 * and per-quantity defaults.
 *
 * DISPLAY ONLY, never computation. The engine always computes in its own
 * canonical units and the worked calculation, parameters and stored records
 * keep those units, so a result stays checkable by hand against its
 * derivation. Only the headline results (and the report documents built from
 * them) are re-expressed in the user's units, through `displayQuantity`.
 *
 * The table is grounded in the units the engine actually emits (measured
 * 2026-12-01 against the 31 verified testing examples): m/mm/km, m²/mm²,
 * m³/cm³/mm³, N/kN, kN·m, kN/m, Pa/kPa/MPa/GPa, kN/m³, Mg/m³/kg/m³, m/s/mm/s/
 * km/h/m/d, m³/s/m³/d, g, m⁴/mm⁴, °C, mm²/mm, m²/m, kN·m/m, m²/s. A unit the
 * table does not know (%, °, Manning's n, mg/L, …) is shown unchanged —
 * never guessed.
 *
 * Scale is preserved by default: mm converts to in, m to ft, km to mi —
 * never mm to ft, which would read as 0.0026 ft. A per-kind override is the
 * user's explicit choice to force one unit for the whole kind (mm → ft
 * included); the Settings card labels it as such.
 *
 * Client-safe: pure data + functions, no `server-only`, no DB or Node imports.
 */

export type UnitSystem = "metric" | "imperial";

export type UnitKindId =
  | "length"
  | "area"
  | "volume"
  | "force"
  | "moment"
  | "line_load"
  | "pressure"
  | "unit_weight"
  | "density"
  | "velocity"
  | "discharge"
  | "mass"
  | "second_moment"
  | "temperature"
  | "area_per_length"
  | "moment_per_length"
  | "diffusivity";

export const UNIT_KIND_IDS: UnitKindId[] = [
  "length",
  "area",
  "volume",
  "force",
  "moment",
  "line_load",
  "pressure",
  "unit_weight",
  "density",
  "velocity",
  "discharge",
  "mass",
  "second_moment",
  "temperature",
  "area_per_length",
  "moment_per_length",
  "diffusivity",
];

/**
 * What is stored on the profile (`profiles.unit_preferences`, jsonb):
 * the system plus the kinds the user explicitly overrode. Everything else
 * resolves from the system default. Stored, never derived from the browser,
 * so the choice travels with the account.
 */
export type UnitPreferences = {
  system: UnitSystem;
  overrides: Partial<Record<UnitKindId, string>>;
};

export const DEFAULT_UNIT_PREFERENCES: UnitPreferences = { system: "metric", overrides: {} };

type UnitEntry = {
  /** SI units per one of this unit, e.g. 0.3048 for ft, 1000 for kN. */
  toBase: number;
  /**
   * Offset added BEFORE scaling, for affine units: SI = (value + offset) ×
   * toBase. Only temperature uses it (°C: 273.15, °F: 459.67 — both land on
   * kelvin). Everything else converts by a plain factor.
   */
  offset?: number;
};

export type UnitKindDef = {
  /** Short label for the Settings picker. */
  label: string;
  /** Metric units of this kind, smallest scale first. */
  metric: string[];
  /** Imperial units of this kind, smallest scale first. */
  imperial: string[];
  /** The unit a bare system choice resolves this kind to. */
  systemDefault: Record<UnitSystem, string>;
  /**
   * Same-scale partner in the other system, both directions (mm ↔ in,
   * m ↔ ft, kPa ↔ psi, …). MPa and GPa both read as ksi — ksi is the
   * US structural unit at either scale — so ksi's partner is MPa.
   */
  counterpart: Record<string, string>;
  /** Conversion factor to SI base, per unit of this kind. */
  units: Record<string, UnitEntry>;
};

export const UNIT_KINDS: Record<UnitKindId, UnitKindDef> = {
  length: {
    label: "Length",
    metric: ["mm", "m", "km"],
    imperial: ["in", "ft", "mi"],
    systemDefault: { metric: "m", imperial: "ft" },
    counterpart: { mm: "in", in: "mm", m: "ft", ft: "m", km: "mi", mi: "km" },
    units: {
      mm: { toBase: 0.001 },
      m: { toBase: 1 },
      km: { toBase: 1000 },
      in: { toBase: 0.0254 },
      ft: { toBase: 0.3048 },
      mi: { toBase: 1609.344 },
    },
  },
  area: {
    label: "Area",
    metric: ["mm²", "m²"],
    imperial: ["in²", "ft²"],
    systemDefault: { metric: "m²", imperial: "ft²" },
    counterpart: { "mm²": "in²", "in²": "mm²", "m²": "ft²", "ft²": "m²" },
    units: {
      "mm²": { toBase: 1e-6 },
      "m²": { toBase: 1 },
      "in²": { toBase: 0.00064516 },
      "ft²": { toBase: 0.09290304 },
    },
  },
  volume: {
    label: "Volume",
    metric: ["mm³", "cm³", "m³"],
    imperial: ["in³", "ft³"],
    systemDefault: { metric: "m³", imperial: "ft³" },
    counterpart: { "mm³": "in³", "in³": "mm³", "cm³": "in³", "m³": "ft³", "ft³": "m³" },
    units: {
      "mm³": { toBase: 1e-9 },
      "cm³": { toBase: 1e-6 },
      "m³": { toBase: 1 },
      "in³": { toBase: 1.6387064e-5 },
      "ft³": { toBase: 0.028316846592 },
    },
  },
  force: {
    label: "Force",
    metric: ["N", "kN"],
    imperial: ["lbf", "kip"],
    systemDefault: { metric: "kN", imperial: "kip" },
    counterpart: { N: "lbf", lbf: "N", kN: "kip", kip: "kN" },
    units: {
      N: { toBase: 1 },
      kN: { toBase: 1000 },
      lbf: { toBase: 4.4482216152605 },
      kip: { toBase: 4448.2216152605 },
    },
  },
  moment: {
    label: "Moment",
    metric: ["N·m", "kN·m"],
    imperial: ["lbf·ft", "kip·ft"],
    systemDefault: { metric: "kN·m", imperial: "kip·ft" },
    counterpart: { "N·m": "lbf·ft", "lbf·ft": "N·m", "kN·m": "kip·ft", "kip·ft": "kN·m" },
    units: {
      "N·m": { toBase: 1 },
      "kN·m": { toBase: 1000 },
      "lbf·ft": { toBase: 1.3558179483314004 },
      "kip·ft": { toBase: 1355.8179483314004 },
    },
  },
  line_load: {
    label: "Distributed load",
    metric: ["N/m", "kN/m"],
    imperial: ["lbf/ft", "kip/ft"],
    systemDefault: { metric: "kN/m", imperial: "kip/ft" },
    counterpart: { "N/m": "lbf/ft", "lbf/ft": "N/m", "kN/m": "kip/ft", "kip/ft": "kN/m" },
    units: {
      "N/m": { toBase: 1 },
      "kN/m": { toBase: 1000 },
      "lbf/ft": { toBase: 14.593902937206364 },
      "kip/ft": { toBase: 14593.902937206364 },
    },
  },
  pressure: {
    label: "Pressure / stress",
    metric: ["Pa", "kPa", "MPa", "GPa"],
    imperial: ["psf", "psi", "ksi"],
    systemDefault: { metric: "kPa", imperial: "psi" },
    counterpart: {
      Pa: "psf",
      psf: "Pa",
      kPa: "psi",
      psi: "kPa",
      MPa: "ksi",
      ksi: "MPa",
      GPa: "ksi",
    },
    units: {
      Pa: { toBase: 1 },
      kPa: { toBase: 1000 },
      MPa: { toBase: 1e6 },
      GPa: { toBase: 1e9 },
      psf: { toBase: 47.8802589804 },
      psi: { toBase: 6894.757293168 },
      ksi: { toBase: 6894757.293168 },
    },
  },
  unit_weight: {
    label: "Unit weight",
    metric: ["N/m³", "kN/m³"],
    imperial: ["pcf"],
    systemDefault: { metric: "kN/m³", imperial: "pcf" },
    counterpart: { "N/m³": "pcf", pcf: "kN/m³", "kN/m³": "pcf" },
    units: {
      "N/m³": { toBase: 1 },
      "kN/m³": { toBase: 1000 },
      // lb/ft³ as a FORCE per volume (1 lbf/ft³ = 157.087 N/m³). Density's
      // pcf is a different factor (16.0185 kg/m³) — same label, different
      // kind, so each kind carries its own pcf entry and conversion never
      // crosses kinds (see convertQuantity).
      pcf: { toBase: 157.087464 },
    },
  },
  density: {
    label: "Density",
    metric: ["kg/m³", "Mg/m³"],
    imperial: ["pcf"],
    systemDefault: { metric: "Mg/m³", imperial: "pcf" },
    counterpart: { "kg/m³": "pcf", pcf: "Mg/m³", "Mg/m³": "pcf" },
    units: {
      "kg/m³": { toBase: 1 },
      "Mg/m³": { toBase: 1000 },
      // lb/ft³ as a MASS per volume (1 lb/ft³ = 16.0185 kg/m³) — not the
      // unit-weight pcf above.
      pcf: { toBase: 16.01846337396 },
    },
  },
  velocity: {
    label: "Velocity",
    metric: ["mm/s", "m/s", "km/h", "m/d"],
    imperial: ["in/s", "ft/s", "mph", "ft/d"],
    systemDefault: { metric: "m/s", imperial: "ft/s" },
    counterpart: {
      "mm/s": "in/s",
      "in/s": "mm/s",
      "m/s": "ft/s",
      "ft/s": "m/s",
      "km/h": "mph",
      mph: "km/h",
      "m/d": "ft/d",
      "ft/d": "m/d",
    },
    units: {
      "mm/s": { toBase: 0.001 },
      "m/s": { toBase: 1 },
      "km/h": { toBase: 1 / 3.6 },
      "m/d": { toBase: 1 / 86400 },
      "in/s": { toBase: 0.0254 },
      "ft/s": { toBase: 0.3048 },
      mph: { toBase: 0.44704 },
      "ft/d": { toBase: 0.3048 / 86400 },
    },
  },
  discharge: {
    label: "Discharge",
    metric: ["m³/s", "m³/d"],
    imperial: ["ft³/s", "ft³/d"],
    systemDefault: { metric: "m³/s", imperial: "ft³/s" },
    counterpart: { "m³/s": "ft³/s", "ft³/s": "m³/s", "m³/d": "ft³/d", "ft³/d": "m³/d" },
    units: {
      "m³/s": { toBase: 1 },
      "m³/d": { toBase: 1 / 86400 },
      "ft³/s": { toBase: 0.028316846592 },
      "ft³/d": { toBase: 0.028316846592 / 86400 },
    },
  },
  mass: {
    label: "Mass",
    metric: ["g", "kg"],
    imperial: ["oz", "lb"],
    systemDefault: { metric: "kg", imperial: "lb" },
    counterpart: { g: "oz", oz: "g", kg: "lb", lb: "kg" },
    units: {
      g: { toBase: 0.001 },
      kg: { toBase: 1 },
      oz: { toBase: 0.028349523125 },
      lb: { toBase: 0.45359237 },
    },
  },
  second_moment: {
    label: "Second moment of area",
    metric: ["mm⁴", "m⁴"],
    imperial: ["in⁴", "ft⁴"],
    systemDefault: { metric: "m⁴", imperial: "ft⁴" },
    counterpart: { "mm⁴": "in⁴", "in⁴": "mm⁴", "m⁴": "ft⁴", "ft⁴": "m⁴" },
    units: {
      "mm⁴": { toBase: 1e-12 },
      "m⁴": { toBase: 1 },
      "in⁴": { toBase: 4.162314256e-7 },
      "ft⁴": { toBase: 0.008630974841241572 },
    },
  },
  temperature: {
    label: "Temperature",
    metric: ["°C"],
    imperial: ["°F"],
    systemDefault: { metric: "°C", imperial: "°F" },
    counterpart: { "°C": "°F", "°F": "°C" },
    units: {
      "°C": { toBase: 1, offset: 273.15 },
      "°F": { toBase: 5 / 9, offset: 459.67 },
    },
  },
  area_per_length: {
    label: "Steel per unit length",
    metric: ["mm²/mm", "m²/m"],
    imperial: ["in²/in", "ft²/ft"],
    systemDefault: { metric: "mm²/mm", imperial: "in²/in" },
    counterpart: {
      "mm²/mm": "in²/in",
      "in²/in": "mm²/mm",
      "m²/m": "ft²/ft",
      "ft²/ft": "m²/m",
    },
    units: {
      "mm²/mm": { toBase: 0.001 },
      "m²/m": { toBase: 1 },
      "in²/in": { toBase: 0.0254 },
      "ft²/ft": { toBase: 0.3048 },
    },
  },
  moment_per_length: {
    label: "Moment per unit length",
    metric: ["kN·m/m"],
    imperial: ["kip·ft/ft"],
    systemDefault: { metric: "kN·m/m", imperial: "kip·ft/ft" },
    counterpart: { "kN·m/m": "kip·ft/ft", "kip·ft/ft": "kN·m/m" },
    units: {
      "kN·m/m": { toBase: 1000 },
      "kip·ft/ft": { toBase: 4448.2216152605 },
    },
  },
  diffusivity: {
    label: "Coefficient of consolidation",
    metric: ["m²/s"],
    imperial: ["ft²/s"],
    systemDefault: { metric: "m²/s", imperial: "ft²/s" },
    counterpart: { "m²/s": "ft²/s", "ft²/s": "m²/s" },
    units: {
      "m²/s": { toBase: 1 },
      "ft²/s": { toBase: 0.09290304 },
    },
  },
};

/**
 * Source unit → kind. A unit that appears in two kinds' tables is
 * deliberately absent here: "pcf" is a valid TARGET for both unit weight
 * (force per volume) and density (mass per volume) with different factors,
 * and it is never an engine SOURCE unit, so there is nothing to resolve it
 * from. Conversion always looks both units up inside the source's kind
 * (see convertQuantity), so the two pcfs can never be confused.
 */
export const UNIT_TO_KIND: Record<string, UnitKindId> = (() => {
  const seen = new Map<string, UnitKindId>();
  const collisions = new Set<string>();
  for (const kind of UNIT_KIND_IDS) {
    for (const unit of Object.keys(UNIT_KINDS[kind].units)) {
      if (seen.has(unit)) collisions.add(unit);
      else seen.set(unit, kind);
    }
  }
  for (const unit of collisions) seen.delete(unit);
  return Object.fromEntries(seen) as Record<string, UnitKindId>;
})();

/** Which system a unit belongs to (from its kind's lists), or null. */
function unitSystemOf(kind: UnitKindId, unit: string): UnitSystem | null {
  const def = UNIT_KINDS[kind];
  if (def.metric.includes(unit)) return "metric";
  if (def.imperial.includes(unit)) return "imperial";
  return null;
}

/**
 * Validate anything read from the profile (or sent by a client) into the
 * stored shape. Unknown system → metric; an override naming a unit that
 * isn't one of the kind's → dropped; unknown kinds → dropped. Never throws.
 */
export function resolveUnitPreferences(raw: unknown): UnitPreferences {
  const obj = raw !== null && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const system: UnitSystem = obj.system === "imperial" ? "imperial" : "metric";
  const overrides: Partial<Record<UnitKindId, string>> = {};
  const rawOverrides =
    obj.overrides !== null && typeof obj.overrides === "object"
      ? (obj.overrides as Record<string, unknown>)
      : {};
  for (const kind of UNIT_KIND_IDS) {
    const v = rawOverrides[kind];
    if (typeof v === "string" && UNIT_KINDS[kind].units[v]) overrides[kind] = v;
  }
  return { system, overrides };
}

/** Every kind resolved to one display unit: system default, then override. */
export function resolvedUnits(prefs: UnitPreferences | null): Record<UnitKindId, string> {
  const system = prefs?.system ?? "metric";
  const out = {} as Record<UnitKindId, string>;
  for (const kind of UNIT_KIND_IDS) {
    const def = UNIT_KINDS[kind];
    const override = prefs?.overrides?.[kind];
    out[kind] = override && def.units[override] ? override : def.systemDefault[system];
  }
  return out;
}

/**
 * The unit a value written in `sourceUnit` should display in under these
 * preferences — or null when it stays as it is (same system, or a unit the
 * table does not know). An explicit per-kind override wins over the system;
 * otherwise a value crosses to the other system only at the same scale
 * (mm → in, never mm → ft).
 */
export function preferredUnit(sourceUnit: string, prefs: UnitPreferences | null): string | null {
  if (!prefs || !sourceUnit) return null;
  const kind = UNIT_TO_KIND[sourceUnit];
  if (!kind) return null;
  const def = UNIT_KINDS[kind];
  const override = prefs.overrides[kind];
  if (override && def.units[override]) return override === sourceUnit ? null : override;
  const sourceSystem = unitSystemOf(kind, sourceUnit);
  if (sourceSystem === null || sourceSystem === prefs.system) return null;
  const target = def.counterpart[sourceUnit];
  return target && target !== sourceUnit ? target : null;
}

/**
 * Convert a value between two units of the SAME kind (both looked up inside
 * that kind's table, so the two "pcf" factors can never cross). Returns null
 * when either unit is unknown or the pair is not one kind. Temperature is
 * affine (offset before scaling); everything else is a plain factor.
 */
export function convertQuantity(
  value: number,
  fromUnit: string,
  toUnit: string,
): number | null {
  if (!Number.isFinite(value) || !fromUnit || !toUnit || fromUnit === toUnit) {
    return fromUnit === toUnit && Number.isFinite(value) ? value : null;
  }
  const kind = UNIT_TO_KIND[fromUnit];
  if (!kind) return null;
  const def = UNIT_KINDS[kind];
  const from = def.units[fromUnit];
  const to = def.units[toUnit];
  if (!from || !to) return null;
  const base = (value + (from.offset ?? 0)) * from.toBase;
  return base / to.toBase - (to.offset ?? 0);
}

/** Round a converted value to 4 significant figures — the engine rounds its
 *  own values to 3 decimals, so a converted number must not print longer. */
export function roundConverted(v: number): number {
  if (v === 0 || !Number.isFinite(v)) return v;
  return Number(v.toPrecision(4));
}

/**
 * Re-express one engine result for display. Returns the original value and
 * unit untouched when no conversion applies (metric with no override, or an
 * unknown unit) — `converted` says whether anything changed, so callers can
 * note it once per panel instead of per value.
 */
export function displayQuantity(
  value: number,
  unit: string,
  prefs: UnitPreferences | null,
): { value: number; unit: string; converted: boolean } {
  if (!prefs || !unit) return { value, unit, converted: false };
  const target = preferredUnit(unit, prefs);
  if (!target) return { value, unit, converted: false };
  const converted = convertQuantity(value, unit, target);
  if (converted === null || !Number.isFinite(converted)) return { value, unit, converted: false };
  return { value: roundConverted(converted), unit: target, converted: true };
}

/**
 * Clamp a preferred unit to what a control actually offers (a wizard unit
 * select, or a method the engine only supports in some units). The
 * preference names the intent; the control names what is possible — the
 * fallback is the system default for that control, never a unit the engine
 * would misread (the frame module, for instance, only knows kN/N: a kip
 * preference must fall back to kN, not be sent as "kip").
 */
export function pickUnit(
  preferred: string | undefined,
  options: readonly string[],
  fallback: string,
): string {
  return preferred && options.includes(preferred) ? preferred : fallback;
}
