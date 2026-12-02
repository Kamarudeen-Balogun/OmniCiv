/**
 * Small unit conversion for pasted values — /verify's "Paste your result"
 * accepts values with units (re-run improvement, Funke: "60 kN", not just
 * "60"). A pasted "60000 N" for a 60 kN result is the same answer, so the
 * paste parser converts the pasted unit into the result's unit before
 * comparing. This is display-side unit conversion only — it never computes
 * an engineering result, and it never guesses a dimension: a unit it does
 * not recognise, or one from another dimension, is left as-is (assumed
 * already in the result's unit) rather than converted wrongly.
 *
 * Scope is the units the engine actually emits in headline results: force,
 * length, moment, pressure/stress, area, volume, distributed load and
 * weight density, plus mass and time. Superscripts (m², m³), "·", "*" and
 * "kNm"-style joins are all normalised to one canonical form.
 */

type UnitTable = Record<string, number>; // unit → factor to the SI base of its dimension

const DIMENSIONS: UnitTable[] = [
  // Force — base N
  { N: 1, kN: 1e3, MN: 1e6, mN: 1e-3 },
  // Length — base m
  { m: 1, mm: 1e-3, cm: 1e-2, km: 1e3 },
  // Moment — base N·m
  { "N·m": 1, "kN·m": 1e3, "MN·m": 1e6, "N·mm": 1e-3, "kN·mm": 1, "N·cm": 1e-2 },
  // Pressure / stress — base Pa
  { Pa: 1, kPa: 1e3, MPa: 1e6, GPa: 1e9 },
  // Area — base m²
  { "m²": 1, "mm²": 1e-6, "cm²": 1e-4 },
  // Volume — base m³
  { "m³": 1, "mm³": 1e-9, "cm³": 1e-6, "l": 1e-3, L: 1e-3 },
  // Distributed load — base N/m
  { "N/m": 1, "kN/m": 1e3, "MN/m": 1e6, "N/mm": 1e3, "kN/mm": 1e6 },
  // Weight density — base N/m³
  { "N/m³": 1, "kN/m³": 1e3, "MN/m³": 1e6 },
  // Mass — base kg
  { kg: 1, g: 1e-3, t: 1e3 },
  // Time — base s
  { s: 1, min: 60, h: 3600 },
];

/** Canonical form: "kN·m", "kN*m", "kNm" and "kN m" all become "kN·m";
 *  "m2"/"m^2"/"m²" all become "m²". Returns null for empty input. */
export function normalizeUnit(raw: string): string | null {
  let u = raw.trim().replace(/[\s]+/g, "");
  if (!u) return null;
  u = u
    .replace(/²/g, "^2")
    .replace(/³/g, "^3")
    .replace(/\^2/g, "²")
    .replace(/\^3/g, "³")
    .replace(/\*/g, "·");
  // Joined forms without a separator: kNm → kN·m, Nm → N·m, kNmm → kN·mm.
  u = u
    .replace(/^(kN|MN|N)(m|mm|cm)$/, "$1·$2")
    .replace(/^(kN|MN|N)(m²|m³)$/, "$1·$2");
  return u || null;
}

/**
 * Convert a value from one unit to another in the same dimension.
 * Returns null when either unit is unknown or the two are in different
 * dimensions — the caller then keeps the value as-is.
 */
export function convertUnit(value: number, fromUnit: string, toUnit: string): number | null {
  const from = normalizeUnit(fromUnit);
  const to = normalizeUnit(toUnit);
  if (!from || !to) return null;
  if (from === to) return value;
  for (const table of DIMENSIONS) {
    const f = table[from];
    const t = table[to];
    if (f !== undefined && t !== undefined) return (value * f) / t;
  }
  return null;
}
