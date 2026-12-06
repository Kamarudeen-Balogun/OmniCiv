import type { WorkedExample } from "./types";

/**
 * Verifiable example: immediate (elastic) settlement of a square footing
 * (module geotech.settlement, elastic method — Boussinesq / Steinbrenner).
 * Every value below is copied from the engine's golden test
 * (services/compute/tests/test_settlement.py) so the fallback shows exactly
 * what the live engine returns for the same footing.
 *
 * Golden square (elastic, centre): q = 100 kPa, B = L = 2 m, E_s = 20 MPa,
 * ν = 0.3, D_f = 0:
 *   R = √(2²+2²) = 2.828 m; I_corner = 0.5611 (textbook 0.56);
 *   I_centre = 2·I_corner(1×1) = 1.1222 (textbook 1.12)
 *   S_i = q·B·(1−ν²)/E_s·I = 100·2·0.91/20000·1.1222 = 10.21 mm
 *   no consolidation settlement supplied, so the total is the immediate
 *   settlement alone; utilisation 10.21/25 = 0.408 → within the allowable.
 *   The 25 mm allowable is the ASSUMED DEFAULT (commonly used for isolated
 *   footings), not a code clause — change it to the project's limit.
 *
 */
export const SETTLEMENT_EXAMPLE: WorkedExample = {
  title: "Immediate (elastic) settlement of a square footing",
  summary:
    "A 2 m square footing under a net contact pressure of 100 kPa on ground with E_s = 20 MPa settles 10.21 mm immediately (Boussinesq elastic theory, Steinbrenner closed-form influence factor I = 1.1222 at the centre) — well within the assumed 25 mm allowable, so the footing passes the settlement check. No consolidation settlement is supplied here, so the total is the immediate settlement alone.",
  status: "ok",
  inputs: [
    { label: "Method", value: "Elastic (Boussinesq)" },
    { label: "Footing shape", value: "Square 2 × 2 m" },
    { label: "Net applied contact pressure q (Δp)", value: "100 kPa" },
    { label: "Soil modulus E_s", value: "20 MPa" },
    { label: "Poisson's ratio ν", value: "0.3" },
    { label: "Founding depth D_f", value: "0 m" },
    { label: "Allowable total settlement S_allow", value: "25 mm (assumed default)" },
  ],
  parameters: [
    { symbol: "method", name: "Method", value: "Elastic (Boussinesq)", unit: "", role: "given" },
    { symbol: "shape", name: "Footing shape", value: "square", unit: "", role: "given" },
    { symbol: "q", name: "Net applied contact pressure Δp", value: "100", unit: "kPa", role: "given" },
    { symbol: "B", name: "Footing width/diameter", value: "2", unit: "m", role: "given" },
    { symbol: "L", name: "Footing length", value: "2", unit: "m", role: "given" },
    { symbol: "D_f", name: "Founding depth", value: "0", unit: "m", role: "given" },
    { symbol: "E_s", name: "Soil modulus", value: "20", unit: "MPa", role: "given" },
    { symbol: "\\nu", name: "Poisson's ratio", value: "0.3", unit: "", role: "given" },
    { symbol: "S_{allow}", name: "Allowable total settlement (assumed default — change it)", value: "25", unit: "mm", role: "given" },
    { symbol: "S_i", name: "Immediate settlement", value: "10.21", unit: "mm", role: "derived" },
    { symbol: "S", name: "Total settlement", value: "10.21", unit: "mm", role: "derived" },
    { symbol: "U", name: "Settlement utilisation", value: "0.408", unit: "", role: "derived" },
  ],
  results: [
    { key: "S_i_mm", symbol: "S_i", label: "Immediate settlement", value: 10.21, unit: "mm", classification: "result" },
    { key: "S_total_mm", symbol: "S", label: "Total settlement", value: 10.21, unit: "mm", classification: "result" },
    { key: "utilisation", symbol: "U", label: "Settlement utilisation (S / S_allow)", value: 0.408, unit: "", classification: "result" },
    { key: "I_factor", symbol: "I", label: "Elastic influence factor", value: 1.1222, unit: "", classification: "intermediate" },
  ],
  assumptions: [
    "elastic half-space, uniform contact pressure under a flexible footing; the soil modulus E_s is a single representative value for the stressed zone",
    "one footing, concentric vertical load only — no moment, no eccentricity, no inclined load",
    "the elastic method ignores embedment, so for D_f > 0 the result is conservative (an upper bound)",
  ],
  steps: [
    {
      label: "Influence factor I (Boussinesq, Steinbrenner closed form)",
      expression:
        "I_{corner}=\\dfrac{L\\ln\\!\\left(\\frac{B+R}{L}\\right)+B\\ln\\!\\left(\\frac{L+R}{B}\\right)}{\\pi B},\\quad R=\\sqrt{L^2+B^2}",
      substituted: "square 2.000×2.000 m → I = 1.1222 (centre of a flexible footing (four quarter-rectangles))",
      value: 1.1222,
      unit: "",
      formulaId: "set_elastic_factor",
      citation: "BS 8004:2015, Code of practice for foundations",
    },
    {
      label: "Immediate (elastic) settlement — centre",
      expression: "S_i = \\dfrac{q\\,B\\,(1-\\nu^2)}{E_s}\\,I",
      substituted: "S_i = 100·2.000·(1−0.3²)/20000·1.1222 = 0.01021 m = 10.21 mm",
      value: 10.21,
      unit: "mm",
      formulaId: "set_elastic",
      citation: "BS 8004:2015, Code of practice for foundations",
    },
    {
      label: "Total settlement (immediate only — no consolidation supplied)",
      expression: "S = S_i",
      substituted: "S = 10.21 mm (no S_c supplied: add the geotech.consolidation settlement for the total)",
      value: 10.21,
      unit: "mm",
      formulaId: "set_total",
      citation: "BS 8004:2015, Code of practice for foundations",
    },
    {
      label: "Check the total settlement against the allowable",
      expression: "U = \\dfrac{S}{S_{allow}} \\le 1",
      substituted: "U = 10.21/25 = 0.408 → OK (within the allowable)",
      value: 0.408,
      unit: "",
      formulaId: "set_allowable",
      citation: "BS 8004:2015, Code of practice for foundations",
      note: "the allowable is the assumed default of 25 mm unless the project sets its own limit",
    },
  ],
  checks: [
    { name: "settle_positive", passed: true, detail: "the immediate settlement must be ≥ 0" },
    { name: "nu_range", passed: true, detail: "Poisson's ratio must lie in [0, 0.5)" },
    { name: "settlement_within_allowable", passed: true, detail: "the total settlement 10.21 mm must not exceed the allowable 25 mm" },
  ],
  provenance: {
    moduleKey: "geotech.settlement",
    moduleVersion: "0.1.0",
    formulaId: "set_elastic",
    formulaLatex: "S_i = \\dfrac{q\\,B\\,(1-\\nu^2)}{E_s}\\,I",
    standard: "BS 8004:2015, Code of practice for foundations",
  },
  plot: {
    kind: "settlement_profile",
    method: "elastic",
    shape: "square",
    B: 2.0,
    L: 2.0,
    Df: 0.0,
    q: 100.0,
    position: "centre",
    IFactor: 1.1222,
    sIMm: 10.21,
    sCMm: null,
    sTotalMm: 10.21,
    sAllowMm: 25.0,
    utilisation: 0.408,
    layers: [
      {
        topM: 0.0,
        bottomM: 4.0,
        EMPa: 20.0
      }
    ],
    izPoints: null,
    izp: null,
    zpM: null,
    zinfM: null
  },
};

/**
 * Verifiable example: Schmertmann (1970, as modified 1978) settlement of the
 * same square footing on layered sand (module geotech.settlement, schmertmann
 * method). Every value is copied from the engine's golden test.
 *
 * Golden square (Schmertmann): q = 100 kPa, B = 2 m, D_f = 1 m, γ = 18 kN/m³,
 * layers 0–2 m E_s = 10 MPa, 2–4 m E_s = 20 MPa, t = 0.1 yr (C2 = 1):
 *   z_p = B/2 = 1.0 m, z_inf = 2B = 4.0 m
 *   σ′_v0 = 18 kPa; σ′_vp = 18·2 = 36 kPa; I_zp = 0.5 + 0.1·√(100/36) = 0.6667
 *   C1 = 1 − 0.5·18/100 = 0.91; C2 = 1.000
 *   I_z (1978 profile): 0.1 at the base → 0.6667 at z=1 → 0 at z=4
 *   layer 1: ∫I_z dz = 0.9389 m → 0.000094 m/kPa; layer 2: ∫I_z dz = 0.4444 m
 *   → 0.000022 m/kPa; Σ = 0.000116 m/kPa
 *   S_i = 0.91·1·100·0.000116 = 10.57 mm; utilisation 10.57/25 = 0.423 → OK.
 *   The two methods agree within 0.4 mm on this footing — the elastic
 *   10.21 mm and the Schmertmann 10.57 mm — which is the cross-check the
 *   lesson uses.
 */
export const SETTLEMENT_SCHMERTMANN_EXAMPLE: WorkedExample = {
  title: "Schmertmann settlement of a square footing on layered sand",
  summary:
    "The same 2 m square footing under 100 kPa, now by Schmertmann (1970, as modified 1978) on layered sand (0–2 m at E_s = 10 MPa, 2–4 m at 20 MPa, founded 1 m deep): the strain-influence profile (0.1 at the base) peaks at I_zp = 0.6667, the embedment correction is C1 = 0.91, and the layered sum gives S_i = 10.57 mm — within 0.4 mm of the elastic 10.21 mm, a genuine cross-check between the two methods. Utilisation 0.423 against the assumed 25 mm allowable.",
  status: "ok",
  inputs: [
    { label: "Method", value: "Schmertmann (1970, as modified 1978)" },
    { label: "Footing shape", value: "Square 2 × 2 m" },
    { label: "Net applied contact pressure q (Δp)", value: "100 kPa" },
    { label: "Founding depth D_f", value: "1 m" },
    { label: "Unit weight γ", value: "18 kN/m³" },
    { label: "Layers below the base", value: "2 m @ 10 MPa; 2 m @ 20 MPa" },
    { label: "Time since loading t", value: "0.1 yr (C2 = 1.0)" },
    { label: "Allowable total settlement S_allow", value: "25 mm (assumed default)" },
  ],
  parameters: [
    { symbol: "method", name: "Method", value: "Schmertmann (1970, as modified 1978)", unit: "", role: "given" },
    { symbol: "shape", name: "Footing shape", value: "square", unit: "", role: "given" },
    { symbol: "q", name: "Net applied contact pressure Δp", value: "100", unit: "kPa", role: "given" },
    { symbol: "B", name: "Footing width/diameter", value: "2", unit: "m", role: "given" },
    { symbol: "L", name: "Footing length", value: "2", unit: "m", role: "given" },
    { symbol: "D_f", name: "Founding depth", value: "1", unit: "m", role: "given" },
    { symbol: "\\gamma", name: "Unit weight", value: "18", unit: "kN/m³", role: "given" },
    { symbol: "layers", name: "Soil layers below the base", value: "2 m @ 10 MPa; 2 m @ 20 MPa", unit: "", role: "given" },
    { symbol: "t", name: "Time since loading", value: "0.1", unit: "yr", role: "given" },
    { symbol: "S_{allow}", name: "Allowable total settlement (assumed default — change it)", value: "25", unit: "mm", role: "given" },
    { symbol: "S_i", name: "Immediate settlement", value: "10.57", unit: "mm", role: "derived" },
    { symbol: "S", name: "Total settlement", value: "10.57", unit: "mm", role: "derived" },
    { symbol: "U", name: "Settlement utilisation", value: "0.423", unit: "", role: "derived" },
  ],
  results: [
    { key: "S_i_mm", symbol: "S_i", label: "Immediate settlement", value: 10.57, unit: "mm", classification: "result" },
    { key: "S_total_mm", symbol: "S", label: "Total settlement", value: 10.57, unit: "mm", classification: "result" },
    { key: "utilisation", symbol: "U", label: "Settlement utilisation (S / S_allow)", value: 0.423, unit: "", classification: "result" },
    { key: "I_zp", symbol: "I_{zp}", label: "Peak strain-influence factor", value: 0.6667, unit: "", classification: "intermediate" },
    { key: "C1", symbol: "C_1", label: "Embedment correction", value: 0.91, unit: "", classification: "intermediate" },
    { key: "C2", symbol: "C_2", label: "Creep factor", value: 1.0, unit: "", classification: "intermediate" },
    { key: "z_inf_m", symbol: "z_{inf}", label: "Depth of the strain-influence zone", value: 4.0, unit: "m", classification: "intermediate" },
    { key: "sum_Iz_E_dz", symbol: "\\sum I_z/E_s\\,\\Delta z", label: "Strain-influence sum over the layers", value: 0.000116, unit: "m/kPa", classification: "intermediate" },
  ],
  assumptions: [
    "Schmertmann (1970, as modified 1978) strain-influence method for sands: the I_z profile (0.1 at the base for a square footing, 0.2 for a strip), C1 embedment and C2 creep corrections",
    "one footing, concentric vertical load only — no moment, no eccentricity, no inclined load",
    "the water table is not modelled — γ is the effective unit weight where the water table matters",
  ],
  steps: [
    {
      label: "Effective overburden at the base and at the I_z peak",
      expression: "\\sigma'_{v0}=\\gamma D_f,\\quad \\sigma'_{vp}=\\gamma\\,(D_f+z_p)",
      substituted: "σ′_v0 = 18·1 = 18.00 kPa;  z_p = 1.000 m → σ′_vp = 18·2.000 = 36.00 kPa",
      value: 36.0,
      unit: "kPa",
      formulaId: "set_schmertmann",
      citation: "BS 8004:2015, Code of practice for foundations",
      note: "square/circular I_z profile (peak at B/2, zero at 2B)",
    },
    {
      label: "Peak strain-influence factor (Schmertmann 1970, as modified 1978)",
      expression: "I_{zp} = 0.5 + 0.1\\sqrt{\\dfrac{\\Delta p}{\\sigma'_{vp}}}",
      substituted: "I_zp = 0.5 + 0.1·√(100/36.00) = 0.6667",
      value: 0.6667,
      unit: "",
      formulaId: "set_schmertmann",
      citation: "BS 8004:2015, Code of practice for foundations",
      note: "1978 profile: I_z starts at 0.10 at the base (0.1, square/circular), rises to I_zp at z_p = 1.000 m, then falls to zero at 4.000 m — the original 1970 profile started at zero at the base and is superseded",
    },
    {
      label: "Embedment correction C1 (Schmertmann)",
      expression: "C_1 = 1 - 0.5\\,\\dfrac{\\sigma'_{v0}}{\\Delta p} \\ge 0.5",
      substituted: "C1 = 1 − 0.5·18.00/100 = 0.910",
      value: 0.91,
      unit: "",
      formulaId: "set_schmertmann_C1",
      citation: "BS 8004:2015, Code of practice for foundations",
    },
    {
      label: "Creep factor C2 (Schmertmann, modified 1978)",
      expression: "C_2 = 1 + 0.2\\log_{10}\\!\\left(\\dfrac{t}{0.1}\\right)",
      substituted: "t = 0.1 yr → C2 = 1.000 (t ≤ 0.1 yr: no creep allowance)",
      value: 1.0,
      unit: "",
      formulaId: "set_schmertmann_C2",
      citation: "BS 8004:2015, Code of practice for foundations",
    },
    {
      label: "Strain-influence integral, layer 0.00–2.00 m (E_s = 10 MPa)",
      expression: "\\int I_z\\,dz\\ /\\ E_s",
      substituted: "∫I_z dz = 0.9389 m → 0.9389/10000 = 0.000094 m/kPa",
      value: 0.000094,
      unit: "m/kPa",
      formulaId: "set_schmertmann_layers",
      citation: "BS 8004:2015, Code of practice for foundations",
    },
    {
      label: "Strain-influence integral, layer 2.00–4.00 m (E_s = 20 MPa)",
      expression: "\\int I_z\\,dz\\ /\\ E_s",
      substituted: "∫I_z dz = 0.4444 m → 0.4444/20000 = 0.000022 m/kPa",
      value: 0.000022,
      unit: "m/kPa",
      formulaId: "set_schmertmann_layers",
      citation: "BS 8004:2015, Code of practice for foundations",
    },
    {
      label: "Immediate settlement (Schmertmann)",
      expression: "S_i = C_1\\,C_2\\,\\Delta p\\,\\sum\\dfrac{I_z}{E_s}\\,\\Delta z",
      substituted: "S_i = 0.910·1.000·100·0.000116 = 0.01057 m = 10.57 mm",
      value: 10.57,
      unit: "mm",
      formulaId: "set_schmertmann",
      citation: "BS 8004:2015, Code of practice for foundations",
    },
    {
      label: "Total settlement (immediate only — no consolidation supplied)",
      expression: "S = S_i",
      substituted: "S = 10.57 mm (no S_c supplied: add the geotech.consolidation settlement for the total)",
      value: 10.57,
      unit: "mm",
      formulaId: "set_total",
      citation: "BS 8004:2015, Code of practice for foundations",
    },
    {
      label: "Check the total settlement against the allowable",
      expression: "U = \\dfrac{S}{S_{allow}} \\le 1",
      substituted: "U = 10.57/25 = 0.423 → OK (within the allowable)",
      value: 0.423,
      unit: "",
      formulaId: "set_allowable",
      citation: "BS 8004:2015, Code of practice for foundations",
      note: "the allowable is the assumed default of 25 mm unless the project sets its own limit",
    },
  ],
  checks: [
    { name: "settle_positive", passed: true, detail: "the immediate settlement must be ≥ 0" },
    { name: "settlement_within_allowable", passed: true, detail: "the total settlement 10.57 mm must not exceed the allowable 25 mm" },
  ],
  provenance: {
    moduleKey: "geotech.settlement",
    moduleVersion: "0.1.0",
    formulaId: "set_schmertmann",
    formulaLatex: "S_i = C_1\\,C_2\\,\\Delta p\\,\\sum\\dfrac{I_z}{E_s}\\,\\Delta z",
    standard: "BS 8004:2015, Code of practice for foundations",
  },
  plot: {
    kind: "settlement_profile",
    method: "schmertmann",
    shape: "square",
    B: 2.0,
    L: 2.0,
    Df: 1.0,
    q: 100.0,
    position: null,
    IFactor: null,
    sIMm: 10.57,
    sCMm: null,
    sTotalMm: 10.57,
    sAllowMm: 25.0,
    utilisation: 0.423,
    layers: [
      {
        topM: 0.0,
        bottomM: 2.0,
        EMPa: 10.0
      },
      {
        topM: 2.0,
        bottomM: 4.0,
        EMPa: 20.0
      }
    ],
    izPoints: [
      {
        zM: 0.0,
        iz: 0.1
      },
      {
        zM: 0.333,
        iz: 0.2889
      },
      {
        zM: 0.667,
        iz: 0.4778
      },
      {
        zM: 1.0,
        iz: 0.6667
      },
      {
        zM: 1.333,
        iz: 0.5926
      },
      {
        zM: 1.667,
        iz: 0.5185
      },
      {
        zM: 2.0,
        iz: 0.4444
      },
      {
        zM: 2.333,
        iz: 0.3704
      },
      {
        zM: 2.667,
        iz: 0.2963
      },
      {
        zM: 3.0,
        iz: 0.2222
      },
      {
        zM: 3.333,
        iz: 0.1481
      },
      {
        zM: 3.667,
        iz: 0.0741
      },
      {
        zM: 4.0,
        iz: 0.0
      }
    ],
    izp: 0.6667,
    zpM: 1.0,
    zinfM: 4.0
  },
};

/**
 * Verifiable example: the total settlement that FAILS the allowable
 * (module geotech.settlement, elastic method + a supplied consolidation
 * settlement). Every value is copied from the engine's golden test.
 *
 * The same square footing (S_i = 10.21 mm immediate) over a compressible
 * layer that consolidates S_c = 45 mm (take it from geotech.consolidation):
 *   S = 10.21 + 45 = 55.21 mm; utilisation = 55.21/25 = 2.208 → ANOMALY.
 * The engine reports the numbers and refuses to pass the check — the lesson
 * is that bearing can pass while settlement fails, and that the immediate
 * settlement is the small part of the total on clay. The fix is stated in
 * the check step: widen the footing, deepen it, improve the ground or
 * pre-load it.
 */
export const SETTLEMENT_TOTAL_EXAMPLE: WorkedExample = {
  title: "Total settlement that exceeds the allowable (anomaly)",
  summary:
    "The same 2 m square footing (10.21 mm immediate) over a compressible layer that consolidates 45 mm: the total is 55.21 mm against the assumed 25 mm allowable — utilisation 2.208, so the engine reports an anomaly instead of passing the check. Bearing can pass while settlement fails, and on clay the immediate settlement is the small part of the total.",
  status: "anomaly",
  inputs: [
    { label: "Method", value: "Elastic (Boussinesq)" },
    { label: "Footing shape", value: "Square 2 × 2 m" },
    { label: "Net applied contact pressure q (Δp)", value: "100 kPa" },
    { label: "Soil modulus E_s", value: "20 MPa" },
    { label: "Poisson's ratio ν", value: "0.3" },
    { label: "Primary consolidation settlement S_c (supplied, from geotech.consolidation)", value: "45 mm" },
    { label: "Allowable total settlement S_allow", value: "25 mm (assumed default)" },
  ],
  parameters: [
    { symbol: "method", name: "Method", value: "Elastic (Boussinesq)", unit: "", role: "given" },
    { symbol: "shape", name: "Footing shape", value: "square", unit: "", role: "given" },
    { symbol: "q", name: "Net applied contact pressure Δp", value: "100", unit: "kPa", role: "given" },
    { symbol: "B", name: "Footing width/diameter", value: "2", unit: "m", role: "given" },
    { symbol: "L", name: "Footing length", value: "2", unit: "m", role: "given" },
    { symbol: "D_f", name: "Founding depth", value: "0", unit: "m", role: "given" },
    { symbol: "E_s", name: "Soil modulus", value: "20", unit: "MPa", role: "given" },
    { symbol: "\\nu", name: "Poisson's ratio", value: "0.3", unit: "", role: "given" },
    { symbol: "S_c", name: "Primary consolidation settlement (supplied)", value: "45", unit: "mm", role: "given" },
    { symbol: "S_{allow}", name: "Allowable total settlement (assumed default — change it)", value: "25", unit: "mm", role: "given" },
    { symbol: "S_i", name: "Immediate settlement", value: "10.21", unit: "mm", role: "derived" },
    { symbol: "S", name: "Total settlement", value: "55.21", unit: "mm", role: "derived" },
    { symbol: "U", name: "Settlement utilisation", value: "2.208", unit: "", role: "derived" },
  ],
  results: [
    { key: "S_i_mm", symbol: "S_i", label: "Immediate settlement", value: 10.21, unit: "mm", classification: "result" },
    { key: "S_c_mm", symbol: "S_c", label: "Primary consolidation settlement (supplied)", value: 45.0, unit: "mm", classification: "result" },
    { key: "S_total_mm", symbol: "S", label: "Total settlement", value: 55.21, unit: "mm", classification: "result" },
    { key: "utilisation", symbol: "U", label: "Settlement utilisation (S / S_allow)", value: 2.208, unit: "", classification: "result" },
    { key: "I_factor", symbol: "I", label: "Elastic influence factor", value: 1.1222, unit: "", classification: "intermediate" },
  ],
  assumptions: [
    "elastic half-space, uniform contact pressure under a flexible footing; the soil modulus E_s is a single representative value for the stressed zone",
    "one footing, concentric vertical load only — no moment, no eccentricity, no inclined load",
    "the elastic method ignores embedment, so for D_f > 0 the result is conservative (an upper bound)",
  ],
  steps: [
    {
      label: "Influence factor I (Boussinesq, Steinbrenner closed form)",
      expression:
        "I_{corner}=\\dfrac{L\\ln\\!\\left(\\frac{B+R}{L}\\right)+B\\ln\\!\\left(\\frac{L+R}{B}\\right)}{\\pi B},\\quad R=\\sqrt{L^2+B^2}",
      substituted: "square 2.000×2.000 m → I = 1.1222 (centre of a flexible footing (four quarter-rectangles))",
      value: 1.1222,
      unit: "",
      formulaId: "set_elastic_factor",
      citation: "BS 8004:2015, Code of practice for foundations",
    },
    {
      label: "Immediate (elastic) settlement — centre",
      expression: "S_i = \\dfrac{q\\,B\\,(1-\\nu^2)}{E_s}\\,I",
      substituted: "S_i = 100·2.000·(1−0.3²)/20000·1.1222 = 0.01021 m = 10.21 mm",
      value: 10.21,
      unit: "mm",
      formulaId: "set_elastic",
      citation: "BS 8004:2015, Code of practice for foundations",
    },
    {
      label: "Total settlement (immediate + primary consolidation)",
      expression: "S = S_i + S_c",
      substituted: "S = 10.21 + 45.00 = 55.21 mm  (S_c from geotech.consolidation)",
      value: 55.21,
      unit: "mm",
      formulaId: "set_total",
      citation: "BS 8004:2015, Code of practice for foundations",
    },
    {
      label: "Check the total settlement against the allowable",
      expression: "U = \\dfrac{S}{S_{allow}} \\le 1",
      substituted: "U = 55.21/25 = 2.208 → EXCEEDS the allowable — widen the footing, deepen it, improve the ground or pre-load it",
      value: 2.208,
      unit: "",
      formulaId: "set_allowable",
      citation: "BS 8004:2015, Code of practice for foundations",
      note: "the allowable is the assumed default of 25 mm unless the project sets its own limit",
    },
  ],
  checks: [
    { name: "settle_positive", passed: true, detail: "the immediate settlement must be ≥ 0" },
    { name: "nu_range", passed: true, detail: "Poisson's ratio must lie in [0, 0.5)" },
    { name: "settlement_within_allowable", passed: false, detail: "the total settlement 55.21 mm must not exceed the allowable 25 mm" },
  ],
  provenance: {
    moduleKey: "geotech.settlement",
    moduleVersion: "0.1.0",
    formulaId: "set_elastic",
    formulaLatex: "S_i = \\dfrac{q\\,B\\,(1-\\nu^2)}{E_s}\\,I",
    standard: "BS 8004:2015, Code of practice for foundations",
  },
  plot: {
    kind: "settlement_profile",
    method: "elastic",
    shape: "square",
    B: 2.0,
    L: 2.0,
    Df: 0.0,
    q: 100.0,
    position: "centre",
    IFactor: 1.1222,
    sIMm: 10.21,
    sCMm: 45.0,
    sTotalMm: 55.21,
    sAllowMm: 25.0,
    utilisation: 2.208,
    layers: [
      {
        topM: 0.0,
        bottomM: 4.0,
        EMPa: 20.0
      }
    ],
    izPoints: null,
    izp: null,
    zpM: null,
    zinfM: null
  },
};
