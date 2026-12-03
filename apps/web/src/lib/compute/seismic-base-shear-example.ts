import type { WorkedExample } from "./types";

/**
 * Verifiable example: seismic base shear of a 4-storey, 12 m building
 * (module struct.seismic_base_shear, ASCE 7-10 Ch. 12 — the default),
 * by the equivalent lateral force procedure. Every value below is
 * copied from the engine's golden test
 * (services/compute/tests/test_seismic_base_shear.py) so the fallback
 * shows exactly what the live engine returns for the same building.
 *
 * Golden building (ASCE 7-10, S_s = 1.0g, S_1 = 0.4g, site class D,
 * R = 8 special steel moment frame, I_e = 1.0, W = 5,000 kN):
 *   F_a = 1.10, F_v = 1.60 (Tables 11.4-1 / 11.4-2, ASCE 7-10 values)
 *   S_DS = (2/3)·1.10·1.0 = 0.7333 g;  S_D1 = (2/3)·1.60·0.4 = 0.4267 g
 *   T_a = 0.0724·12^0.8 = 0.5285 s (Table 12.8-2)
 *   C_s = 0.7333/8 = 0.0917 (upper 0.1009 and lower 0.0323 do not govern)
 *   V = 0.0917·5,000 = 458.3 kN
 *   distribution (k = 1.014), 1,250 kN at 3 / 6 / 9 / 12 m:
 *   F = 45.2 / 91.2 / 137.6 / 184.3 kN — the top storey takes 40% of it
 *
 * This is the equivalent-static method only — a static sideways push
 * standing in for the first vibration mode, not a full dynamic analysis.
 *
 * No seismic diagram renderer exists in v0.1.0, so this example carries no plot.
 */
export const SEISMIC_BASE_SHEAR_EXAMPLE: WorkedExample = {
  title: "Seismic base shear (ASCE 7-10 Ch. 12)",
  summary:
    "Equivalent lateral force for a 4-storey steel moment-frame building to ASCE 7-10: the mapped accelerations become design spectrum values through the site coefficients, the period comes from the frame type, the response coefficient is checked against all its bounds, and the 458.3 kN base shear is distributed up the height — the top floor takes the largest push, 184.3 kN.",
  status: "ok",
  inputs: [
    { label: "Design code", value: "ASCE 7-10" },
    { label: "Mapped acceleration S_s", value: "1.0 g" },
    { label: "Mapped acceleration S_1", value: "0.4 g" },
    { label: "Site class", value: "D (stiff soil)" },
    { label: "Response modification factor R", value: "8 (special steel moment frame)" },
    { label: "Importance factor I_e", value: "1.0" },
    { label: "Effective seismic weight W", value: "5,000 kN" },
    { label: "Structural height h_n", value: "12 m" },
    { label: "Structural system", value: "Steel moment frame" },
    { label: "Storey weights", value: "1,250 kN at 3, 6, 9 and 12 m" },
  ],
  parameters: [
    { symbol: "code", name: "Design code", value: "ASCE 7-10", unit: "", role: "given" },
    { symbol: "S_s", name: "Mapped spectral acceleration (short period)", value: "1", unit: "g", role: "given" },
    { symbol: "S_1", name: "Mapped spectral acceleration (1 s)", value: "0.4", unit: "g", role: "given" },
    { symbol: "site", name: "Site class", value: "D", unit: "", role: "given" },
    { symbol: "F_a", name: "Short-period site coefficient", value: "1.10", unit: "", role: "derived" },
    { symbol: "F_v", name: "1-second site coefficient", value: "1.60", unit: "", role: "derived" },
    { symbol: "S_{DS}", name: "Design spectral acceleration (short period)", value: "0.7333", unit: "g", role: "derived" },
    { symbol: "S_{D1}", name: "Design spectral acceleration (1 s)", value: "0.4267", unit: "g", role: "derived" },
    { symbol: "R", name: "Response modification factor", value: "8", unit: "", role: "given" },
    { symbol: "I_e", name: "Seismic importance factor", value: "1", unit: "", role: "given" },
    { symbol: "T", name: "Fundamental period", value: "0.5285", unit: "s", role: "derived" },
    { symbol: "C_s", name: "Seismic response coefficient", value: "0.0917", unit: "", role: "derived" },
    { symbol: "W", name: "Effective seismic weight", value: "5000", unit: "kN", role: "given" },
    { symbol: "V", name: "Seismic base shear", value: "458.3", unit: "kN", role: "derived" },
    { symbol: "F_i", name: "Storey lateral forces (lowest to highest storey)", value: "45.2, 91.2, 137.6, 184.3", unit: "kN", role: "derived" },
  ],
  results: [
    { key: "SDS", symbol: "S_{DS}", label: "Design spectral acceleration (short period)", value: 0.7333, unit: "g", classification: "result" },
    { key: "SD1", symbol: "S_{D1}", label: "Design spectral acceleration (1 s)", value: 0.4267, unit: "g", classification: "result" },
    { key: "T", symbol: "T", label: "Fundamental period", value: 0.5285, unit: "s", classification: "result" },
    { key: "Cs", symbol: "C_s", label: "Seismic response coefficient", value: 0.0917, unit: "", classification: "result" },
    { key: "V_base", symbol: "V", label: "Seismic base shear", value: 458.3, unit: "kN", classification: "result" },
  ],
  assumptions: [
    "equivalent-static (lateral force) method only — a static sideways push standing in for the first vibration mode, not a full dynamic analysis",
    "regular building in elevation; one horizontal direction at a time",
    "no torsion beyond the accidental eccentricity the codes add elsewhere, no vertical component, no soil-structure interaction",
    "ASCE 7-10 equivalent lateral force procedure (§12.8); the site coefficients are the ASCE 7-10 table values",
  ],
  steps: [
    {
      label: "Site coefficients (Tables 11.4-1 / 11.4-2, ASCE 7-10 values)",
      expression: "F_a(S_s),\\qquad F_v(S_1)\\ \\text{(straight-line interpolation)}",
      substituted: "site class D: S_s = 1 → F_a = 1.10;  S_1 = 0.4 → F_v = 1.60",
      value: 1.1,
      unit: null,
      formulaId: "asce_site_coeff",
      citation: "ASCE 7-10, §12.8",
    },
    {
      label: "Design spectral accelerations",
      expression: "S_{DS} = \\tfrac{2}{3}F_a S_s,\\qquad S_{D1} = \\tfrac{2}{3}F_v S_1",
      substituted: "S_DS = (2/3)·1.10·1 = 0.7333 g;  S_D1 = (2/3)·1.60·0.4 = 0.4267 g",
      value: 0.7333,
      unit: "g",
      formulaId: "asce_design_spectrum",
      citation: "ASCE 7-10, §12.8",
    },
    {
      label: "Fundamental period",
      expression: "T_a = C_t\\,h_n^x",
      substituted: "T = 0.5285 s (estimated (Table 12.8-2, steel_moment: C_t = 0.0724, x = 0.8))",
      value: 0.5285,
      unit: "s",
      formulaId: "asce_period",
      citation: "ASCE 7-10, §12.8",
    },
    {
      label: "Seismic response coefficient (Eqs. 12.8-2…12.8-6)",
      expression: "C_s = \\dfrac{S_{DS}}{R/I_e} \\le \\dfrac{S_{D1}}{T\\,(R/I_e)},\\quad C_s \\ge \\max(0.044\\,S_{DS}I_e,\\ 0.01)",
      substituted: "S_DS/(R/I_e) = 0.7333/8.000 = 0.0917;  upper S_D1/(T·(R/I_e)) = 0.1009;  lower max(0.044·0.7333·1, 0.01) = 0.0323  → C_s = 0.0917 (governed by S_DS/(R/I_e))",
      value: 0.0917,
      unit: null,
      formulaId: "asce_cs",
      citation: "ASCE 7-10, §12.8",
    },
    {
      label: "Seismic base shear",
      expression: "V = C_s\\,W",
      substituted: "V = 0.0917·5000 = 458.3 kN",
      value: 458.3,
      unit: "kN",
      formulaId: "seismic_base_shear",
      citation: "ASCE 7-10, §12.8",
    },
    {
      label: "Vertical distribution of the base shear (§12.8.3)",
      expression: "F_x = V\\,\\dfrac{w_x\\,h_x^k}{\\sum w_i\\,h_i^k}",
      substituted: "k = 1.014 (T = 0.5285 s);  Σ w_i·h_i^k = 38654 kN·m^k  →  storey at 3 m: F = 458.3·1250·3^1.014/38654 = 45.2 kN;  storey at 6 m: F = 458.3·1250·6^1.014/38654 = 91.2 kN;  storey at 9 m: F = 458.3·1250·9^1.014/38654 = 137.6 kN;  storey at 12 m: F = 458.3·1250·12^1.014/38654 = 184.3 kN",
      value: 458.3,
      unit: "kN",
      formulaId: "seismic_distribution",
      citation: "ASCE 7-10, §12.8",
    },
  ],
  plot: {
    kind: "seismic_load",
    H: 12.0,
    V: 458.3,
    T: 0.5285,
    code: "ASCE7",
    storeys: [
      {
        height: 3.0,
        force: 45.2
      },
      {
        height: 6.0,
        force: 91.2
      },
      {
        height: 9.0,
        force: 137.6
      },
      {
        height: 12.0,
        force: 184.3
      }
    ],
    lengthUnit: "m",
    forceUnit: "kN"
  },
  checks: [
    { name: "period_positive", passed: true, detail: "the period must be positive" },
    { name: "cs_positive", passed: true, detail: "C_s must be positive" },
    { name: "base_shear_positive", passed: true, detail: "V must be ≥ 0 (got 458.33)" },
    { name: "distribution_sums_to_base_shear", passed: true, detail: "the storey forces must sum to the base shear" },
  ],
  provenance: {
    moduleKey: "struct.seismic_base_shear",
    moduleVersion: "0.1.0",
    formulaId: "seismic_base_shear",
    formulaLatex: "V = C_s\\,W",
    standard: "ASCE 7-10, §12.8",
  },
};

/**
 * Verifiable example: the same 4-storey, 12 m building to BS EN 1998-1:2004
 * (module struct.seismic_base_shear, code = "EC8") — the lateral force
 * method with the Type 1 design spectrum. Every value is copied from the
 * engine's golden output, so the two codes can be compared side by side
 * on the same building.
 *
 * Golden building (EN 1998-1, a_g = 0.2g, ground type C Type 1, q = 4.0,
 * m = 500 t, concrete moment frame, 4 storeys):
 *   Type 1, C: S = 1.15, T_B = 0.20 s, T_C = 0.60 s, T_D = 2.0 s
 *   T_1 = 0.075·12^(3/4) = 0.4836 s (≤ min(4·T_C, 2.0) = 2.0 s — method applies)
 *   S_d = 0.2·1.15·2.5/4 = 0.1437 g (lower bound 0.04 g does not govern)
 *   λ = 0.85 (T_1 ≤ 2·T_C and 4 storeys > 2)
 *   F_b = 0.1437·9.81·500·0.85 = 599.3 kN
 *   distribution (Eq. 4.11), 125 t at 3 / 6 / 9 / 12 m:
 *   F = 59.9 / 119.9 / 179.8 / 239.7 kN
 */
export const SEISMIC_BASE_SHEAR_EC8_EXAMPLE: WorkedExample = {
  title: "Seismic base shear (BS EN 1998-1)",
  summary:
    "The same 4-storey building to Eurocode 8: the ground type sets the spectrum shape, the period lands on the flat top of the spectrum, the behaviour factor divides the elastic demand by four, and the 0.85 correction for a multi-storey building brings the base shear to 599.3 kN — larger than the ASCE value (458.3 kN) because the two codes start from different ground motions and different ductility assumptions.",
  status: "ok",
  inputs: [
    { label: "Design code", value: "BS EN 1998-1:2004" },
    { label: "Design ground acceleration a_g", value: "0.2 g" },
    { label: "Ground type", value: "C (Type 1 spectrum)" },
    { label: "Behaviour factor q", value: "4.0" },
    { label: "Total mass m", value: "500 t" },
    { label: "Building height H", value: "12 m" },
    { label: "Structural system", value: "Concrete moment frame" },
    { label: "Storeys", value: "4" },
    { label: "Storey masses", value: "125 t at 3, 6, 9 and 12 m" },
  ],
  parameters: [
    { symbol: "code", name: "Design code", value: "BS EN 1998-1:2004", unit: "", role: "given" },
    { symbol: "a_g", name: "Design ground acceleration (incl. γ_I)", value: "0.2", unit: "g", role: "given" },
    { symbol: "ground", name: "Ground type (Type 1)", value: "C", unit: "", role: "given" },
    { symbol: "S", name: "Soil factor", value: "1.15", unit: "", role: "derived" },
    { symbol: "T_C", name: "Upper limit of the constant-acceleration branch", value: "0.6", unit: "s", role: "derived" },
    { symbol: "q", name: "Behaviour factor", value: "4", unit: "", role: "given" },
    { symbol: "T_1", name: "Fundamental period", value: "0.4836", unit: "s", role: "derived" },
    { symbol: "S_d", name: "Design spectral acceleration", value: "0.1437", unit: "g", role: "derived" },
    { symbol: "\\lambda", name: "Correction factor", value: "0.85", unit: "", role: "derived" },
    { symbol: "m", name: "Total mass", value: "500", unit: "t", role: "given" },
    { symbol: "F_b", name: "Seismic base shear", value: "599.3", unit: "kN", role: "derived" },
    { symbol: "F_i", name: "Storey lateral forces (lowest to highest storey)", value: "59.9, 119.9, 179.8, 239.7", unit: "kN", role: "derived" },
  ],
  results: [
    { key: "T", symbol: "T_1", label: "Fundamental period", value: 0.4836, unit: "s", classification: "result" },
    { key: "Sd", symbol: "S_d(T_1)", label: "Design spectral acceleration", value: 0.1437, unit: "g", classification: "result" },
    { key: "lambda", symbol: "\\lambda", label: "Correction factor", value: 0.85, unit: "", classification: "result" },
    { key: "F_b", symbol: "F_b", label: "Seismic base shear", value: 599.3, unit: "kN", classification: "result" },
  ],
  assumptions: [
    "equivalent-static (lateral force) method only — a static sideways push standing in for the first vibration mode, not a full dynamic analysis",
    "regular building in elevation; one horizontal direction at a time",
    "no torsion beyond the accidental eccentricity the codes add elsewhere, no vertical component, no soil-structure interaction",
    "EN 1998-1 Type 1 design spectrum, 5% damping, recommended values; a_g already includes the importance factor γ_I",
  ],
  steps: [
    {
      label: "Ground-type parameters (Table 3.2, Type 1)",
      expression: "S,\\ T_B,\\ T_C,\\ T_D",
      substituted: "ground type C (Type 1): S = 1.15, T_B = 0.2 s, T_C = 0.6 s, T_D = 2 s",
      value: 1.15,
      unit: null,
      formulaId: "ec8_ground",
      citation: "BS EN 1998-1:2004, §4.3.3.2",
    },
    {
      label: "Fundamental period",
      expression: "T_1 = C_t\\,H^{3/4}",
      substituted: "T_1 = 0.4836 s (estimated (§4.3.3.2.2, concrete_moment: C_t = 0.075))",
      value: 0.4836,
      unit: "s",
      formulaId: "ec8_period",
      citation: "BS EN 1998-1:2004, §4.3.3.2",
    },
    {
      label: "Design spectral acceleration S_d(T_1) (§3.2.2.5)",
      expression: "S_d(T)\\ \\text{(Type 1 design spectrum, 5\\% damping)}",
      substituted: "T_B ≤ T_1 ≤ T_C: S_d = a_g·S·2.5/q = 0.2·1.15·2.5/4 = 0.1437 g;  lower bound β·a_g = 0.2·0.2 = 0.0400 g → S_d = 0.1437 g",
      value: 0.1437,
      unit: "g",
      formulaId: "ec8_spectrum",
      citation: "BS EN 1998-1:2004, §4.3.3.2",
    },
    {
      label: "Correction factor λ (§4.3.3.2.2(1)P)",
      expression: "\\lambda = 0.85\\ \\text{if } T_1 \\le 2T_C \\text{ and more than two storeys, else } 1.0",
      substituted: "T_1 = 0.4836 s ≤ 2·T_C = 1.2 s; storeys = 4 → λ = 0.85",
      value: 0.85,
      unit: null,
      formulaId: "ec8_lambda",
      citation: "BS EN 1998-1:2004, §4.3.3.2",
    },
    {
      label: "Seismic base shear",
      expression: "F_b = S_d(T_1)\\,m\\,\\lambda",
      substituted: "F_b = 0.1437·9.81·500·0.85 = 599.3 kN",
      value: 599.3,
      unit: "kN",
      formulaId: "seismic_base_shear",
      citation: "BS EN 1998-1:2004, §4.3.3.2",
    },
    {
      label: "Vertical distribution of the base shear (Eq. 4.11)",
      expression: "F_i = F_b\\,\\dfrac{z_i\\,m_i}{\\sum z_j\\,m_j}",
      substituted: "Σ z_j·m_j = 3750 t·m  →  storey at 3 m: F = 599.3·125·3/3750 = 59.9 kN;  storey at 6 m: F = 599.3·125·6/3750 = 119.9 kN;  storey at 9 m: F = 599.3·125·9/3750 = 179.8 kN;  storey at 12 m: F = 599.3·125·12/3750 = 239.7 kN",
      value: 599.3,
      unit: "kN",
      formulaId: "seismic_distribution",
      citation: "BS EN 1998-1:2004, §4.3.3.2",
    },
  ],
  plot: {
    kind: "seismic_load",
    H: 12.0,
    V: 599.3,
    T: 0.4836,
    code: "EC8",
    storeys: [
      {
        height: 3.0,
        force: 59.9
      },
      {
        height: 6.0,
        force: 119.9
      },
      {
        height: 9.0,
        force: 179.8
      },
      {
        height: 12.0,
        force: 239.7
      }
    ],
    lengthUnit: "m",
    forceUnit: "kN"
  },
  checks: [
    { name: "period_within_lfm", passed: true, detail: "T_1 = 0.4836 s ≤ min(4·T_C, 2.0 s) = 2.000 s" },
    { name: "sd_positive", passed: true, detail: "S_d must be positive" },
    { name: "base_shear_positive", passed: true, detail: "F_b must be ≥ 0 (got 599.33)" },
    { name: "distribution_sums_to_base_shear", passed: true, detail: "the storey forces must sum to the base shear" },
  ],
  provenance: {
    moduleKey: "struct.seismic_base_shear",
    moduleVersion: "0.1.0",
    formulaId: "seismic_base_shear",
    formulaLatex: "F_b = S_d(T_1)\\,m\\,\\lambda",
    standard: "BS EN 1998-1:2004, §4.3.3.2",
  },
};
