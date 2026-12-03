import type { WorkedExample } from "./types";

/**
 * Verifiable example: rigid pavement for the worked road (module
 * transport.pavement_rigid, Westergaard load stresses — AASHTO 1993 rigid
 * design background). Every value below is copied from the engine's golden
 * test (services/compute/tests/test_pavement_rigid.py) so the fallback shows
 * exactly what the live engine returns for the same slab.
 *
 * Golden slab (E = 30,000 MPa, h = 200 mm, k = 0.05 MPa/mm, μ = 0.15,
 * P = 50 kN, a = 150 mm, f_r = 4.5 MPa) — l and b COMPUTED, not given:
 *   l = [E·h³ / (12·(1−μ²)·k)]^¼ = [30,000 × 200³ ÷ (12 × 0.9775 × 0.05)]^¼
 *     = 799.81 mm
 *   b = √(1.6a² + h²) − 0.675h = √(36,000 + 40,000) − 135 = 140.68 mm
 *     (a = 150 < 1.724h = 344.8)
 *   4·log₁₀(l/b) = 4·log₁₀(799.81 ÷ 140.68) = 3.019
 *   σ_i = 0.316 × 50,000 ÷ 200² × (3.019 + 1.069) = 1.615 MPa
 *   σ_e = 0.572 × 50,000 ÷ 200² × (3.019 + 0.359) = 2.415 MPa
 *   σ_c = 3 × 50,000 ÷ 200² × [1 − (150√2 ÷ 799.81)^0.6] = 2.059 MPa
 *   SR_i = 0.359, SR_e = 0.537, SR_c = 0.458 — edge governs, U = 0.537
 *
 * Against the hand example (l = 900, b = 150 given, σ_i = 1.65 MPa): the
 * engine's computed l = 799.81 mm and b = 140.68 mm land within 3% of the
 * hand σ_i. The edge stress (2.415 MPa) governs, and its ratio 0.537 is
 * above the 0.45 fatigue threshold — a finite fatigue life at the edge,
 * reported as a limitation, not a failure: the slab is not overstressed.
 */
export const PAVEMENT_RIGID_EXAMPLE: WorkedExample = {
  title: "Rigid pavement — Westergaard load stresses",
  summary:
    "A 200 mm concrete slab under a 50 kN wheel load: the radius of relative stiffness is computed as l = 799.81 mm (not given), the interior stress is 1.615 MPa, but the edge stress of 2.415 MPa governs — a stress ratio of 0.537, above the 0.45 fatigue threshold, so the edge has a finite fatigue life even though the slab is not overstressed. Westergaard's equations, AASHTO 1993 rigid-design background (module transport.pavement_rigid).",
  status: "ok",
  inputs: [
    { label: "Design standard", value: "AASHTO 1993 Guide for Design of Pavement Structures" },
    { label: "Concrete elastic modulus E", value: "30,000 MPa" },
    { label: "Slab thickness h", value: "200 mm" },
    { label: "Modulus of subgrade reaction k", value: "0.05 MPa/mm" },
    { label: "Poisson's ratio μ", value: "0.15" },
    { label: "Wheel load P", value: "50 kN" },
    { label: "Contact radius a", value: "150 mm" },
    { label: "Concrete flexural strength f_r", value: "4.5 MPa" },
  ],
  parameters: [
    { symbol: "code", name: "Design standard", value: "AASHTO 1993", unit: "", role: "given" },
    { symbol: "E", name: "Concrete elastic modulus", value: "30000", unit: "MPa", role: "given" },
    { symbol: "h", name: "Slab thickness", value: "200", unit: "mm", role: "given" },
    { symbol: "k", name: "Modulus of subgrade reaction", value: "0.05", unit: "MPa/mm", role: "given" },
    { symbol: "\\mu", name: "Poisson's ratio of the concrete", value: "0.15", unit: "", role: "given" },
    { symbol: "P", name: "Wheel load", value: "50", unit: "kN", role: "given" },
    { symbol: "a", name: "Contact radius of the wheel load", value: "150", unit: "mm", role: "given" },
    { symbol: "f_r", name: "Concrete flexural strength", value: "4.5", unit: "MPa", role: "given" },
    { symbol: "l", name: "Radius of relative stiffness", value: "799.81", unit: "mm", role: "derived" },
    { symbol: "b", name: "Equivalent radius of resisting section", value: "140.68", unit: "mm", role: "derived" },
    { symbol: "\\sigma_i", name: "Interior load stress", value: "1.615", unit: "MPa", role: "derived" },
    { symbol: "\\sigma_e", name: "Edge load stress", value: "2.415", unit: "MPa", role: "derived" },
    { symbol: "\\sigma_c", name: "Corner load stress", value: "2.059", unit: "MPa", role: "derived" },
    { symbol: "SR", name: "Governing stress ratio", value: "0.537", unit: "", role: "derived" },
    { symbol: "U", name: "Utilisation (governing stress / strength)", value: "0.537", unit: "", role: "derived" },
  ],
  results: [
    { key: "l", symbol: "l", label: "Radius of relative stiffness", value: 799.81, unit: "mm", classification: "intermediate" },
    { key: "b", symbol: "b", label: "Equivalent radius of resisting section", value: 140.68, unit: "mm", classification: "intermediate" },
    { key: "sigma_i", symbol: "\\sigma_i", label: "Interior load stress", value: 1.615, unit: "MPa", classification: "result" },
    { key: "sigma_e", symbol: "\\sigma_e", label: "Edge load stress", value: 2.415, unit: "MPa", classification: "result" },
    { key: "sigma_c", symbol: "\\sigma_c", label: "Corner load stress", value: 2.059, unit: "MPa", classification: "result" },
    { key: "sigma_max", symbol: "\\sigma_{max}", label: "Governing load stress", value: 2.415, unit: "MPa", classification: "result" },
    { key: "SR_i", symbol: "SR_i", label: "Interior stress ratio", value: 0.359, unit: "", classification: "result" },
    { key: "SR_e", symbol: "SR_e", label: "Edge stress ratio", value: 0.537, unit: "", classification: "result" },
    { key: "SR_c", symbol: "SR_c", label: "Corner stress ratio", value: 0.458, unit: "", classification: "result" },
    { key: "utilisation", symbol: "U", label: "Governing utilisation", value: 0.537, unit: "", classification: "result" },
  ],
  assumptions: [
    "Westergaard load stresses on a Winkler (spring) subgrade — homogeneous, isotropic slab, subgrade reaction proportional to deflection",
    "the radius of relative stiffness l is computed from E, h, μ and k — it is never taken as a given",
    "a stress ratio above 0.45 means a finite fatigue life, not an overstress — the module fails only when a stress exceeds the flexural strength",
    "temperature (warping/curling) and frictional stresses are not included — load stress only",
  ],
  steps: [
    {
      label: "Radius of relative stiffness",
      expression: "l = \\left[\\frac{E\\,h^3}{12\\,(1-\\mu^2)\\,k}\\right]^{1/4}",
      substituted: "l = [30000 × 200³ ÷ (12 × (1 − 0.15²) × 0.05)]^¼ = [30000 × 8,000,000 ÷ (12 × 0.9775 × 0.05)]^¼ = 799.81 mm",
      value: 799.81,
      unit: "mm",
      formulaId: "rigid-relative-stiffness",
      citation: "AASHTO 1993 Guide for Design of Pavement Structures",
      note: "How far the slab spreads the wheel load before the subgrade takes it — a stiff slab on a soft subgrade spreads it furthest.",
    },
    {
      label: "Equivalent radius of resisting section",
      expression: "b = \\sqrt{1.6a^2 + h^2} - 0.675h\\ \\text{when } a < 1.724h,\\ \\text{else } b = a",
      substituted: "b = √(1.6 × 150² + 200²) − 0.675 × 200 = √76,000 − 135.0 = 140.68 mm",
      value: 140.68,
      unit: "mm",
      formulaId: "rigid-resisting-radius",
      citation: "AASHTO 1993 Guide for Design of Pavement Structures",
      note: "a = 150 mm < 1.724h = 344.8 mm, so b = √(1.6a² + h²) − 0.675h",
    },
    {
      label: "Interior load stress (Westergaard)",
      expression: "\\sigma_i = \\frac{0.316\\,P}{h^2}\\left[4\\,\\log_{10}\\!\\left(\\frac{l}{b}\\right) + 1.069\\right]",
      substituted: "0.316 × 50,000 ÷ 200² = 0.395 MPa;  4·log₁₀(799.81 ÷ 140.68) = 3.019 → σ_i = 0.395 × (3.019 + 1.069) = 1.615 MPa",
      value: 1.615,
      unit: "MPa",
      formulaId: "rigid-interior-stress",
      citation: "AASHTO 1993 Guide for Design of Pavement Structures",
      note: "The stress under the wheel, mid-slab — tension at the bottom, the lowest of the three load positions.",
    },
    {
      label: "Edge load stress (Westergaard)",
      expression: "\\sigma_e = \\frac{0.572\\,P}{h^2}\\left[4\\,\\log_{10}\\!\\left(\\frac{l}{b}\\right) + 0.359\\right]",
      substituted: "0.572 × 50,000 ÷ 200² = 0.715 MPa → σ_e = 0.715 × (3.019 + 0.359) = 2.415 MPa",
      value: 2.415,
      unit: "MPa",
      formulaId: "rigid-edge-stress",
      citation: "AASHTO 1993 Guide for Design of Pavement Structures",
      note: "The wheel at the slab edge — one side of the slab is missing, so the same load bends it harder. Tension at the bottom.",
    },
    {
      label: "Corner load stress (Westergaard)",
      expression: "\\sigma_c = \\frac{3\\,P}{h^2}\\left[1 - \\left(\\frac{a\\sqrt{2}}{l}\\right)^{0.6}\\right]",
      substituted: "3 × 50,000 ÷ 200² = 3.750 MPa;  (a√2/l)^0.6 = (150 × 1.414 ÷ 799.81)^0.6 = 0.451 → σ_c = 3.750 × (1 − 0.451) = 2.059 MPa",
      value: 2.059,
      unit: "MPa",
      formulaId: "rigid-corner-stress",
      citation: "AASHTO 1993 Guide for Design of Pavement Structures",
      note: "The wheel at the corner — two sides missing, tension at the TOP of the slab, not the bottom.",
    },
    {
      label: "Stress ratios against flexural strength",
      expression: "SR = \\frac{\\sigma}{f_r}",
      substituted: "SR_i = 1.615 ÷ 4.5 = 0.359;  SR_e = 2.415 ÷ 4.5 = 0.537;  SR_c = 2.059 ÷ 4.5 = 0.458 → governing: edge stress 2.415 MPa, utilisation 0.537",
      value: 0.537,
      unit: "",
      formulaId: "rigid-stress-ratio",
      citation: "AASHTO 1993 Guide for Design of Pavement Structures",
      note: "Below 0.45 the concrete effectively never fatigues at that position — above it, the slab has a finite fatigue life, not an overstress.",
    },
  ],
  plot: {
    "kind": "rigid_slab",
    "hMm": 200,
    "lMm": 799.81,
    "bMm": 140.68,
    "aMm": 150,
    "loadKn": 50,
    "sigmaI": 1.615,
    "sigmaE": 2.415,
    "sigmaC": 2.059,
    "sigmaMax": 2.415,
    "srI": 0.359,
    "srE": 0.537,
    "srC": 0.458,
    "fR": 4.5,
    "governing": "edge",
    "utilisation": 0.537
  },
  checks: [
    { name: "stiffness_spreads_load", passed: true, detail: "radius of relative stiffness l = 799.81 mm must be positive" },
    { name: "geometry_valid", passed: true, detail: "radius of relative stiffness l = 799.81 mm must exceed the resisting radius b = 140.68 mm, or the Westergaard geometry term goes negative" },
    { name: "stress_below_strength", passed: true, detail: "governing stress 2.415 MPa must not exceed flexural strength f_r = 4.5 MPa" },
  ],
  provenance: {
    moduleKey: "transport.pavement_rigid",
    moduleVersion: "0.1.0",
    formulaId: "rigid-interior-stress",
    formulaLatex: "\\sigma_i = \\frac{0.316\\,P}{h^2}\\left[4\\,\\log_{10}\\!\\left(\\frac{l}{b}\\right) + 1.069\\right]",
    standard: "AASHTO 1993 Guide for Design of Pavement Structures",
  },
};
