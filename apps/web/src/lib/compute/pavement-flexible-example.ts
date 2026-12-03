import type { WorkedExample } from "./types";

/**
 * Verifiable example: flexible pavement for the worked road (module
 * transport.pavement_flexible, AASHTO 1993 flexible-pavement equation).
 * Every value below is copied from the engine's golden test
 * (services/compute/tests/test_pavement_flexible.py) so the fallback shows
 * exactly what the live engine returns for the same road.
 *
 * Golden road (W18 = 2,353,845 ESALs from the traffic lesson, CBR 7.5%,
 * R = 90%, S0 = 0.45, p0 = 4.2, pt = 2.5):
 *   M_r = 10 × 7.5 = 75 MPa = 75 × 145.038 = 10,878 psi
 *   Z_R = −1.282 (R = 90%), ΔPSI = 4.2 − 2.5 = 1.7, log₁₀(W18) = 6.372
 *   AASHTO 1993 equation, solved by bisection: SN_req = 3.47
 *     (check: RHS at SN = 3.47 is 6.372 = log₁₀(W18))
 *   SN_prov = 0.44×(100/25.4) + 0.14×(175/25.4)×1.0 + 0.11×(200/25.4)×1.0
 *           = 1.73 + 0.96 + 0.87 = 3.56
 *   margin = 3.56 − 3.47 = 0.09, U = 3.47/3.56 = 0.974
 *
 * The hand example's SN_req = 3.40 was a nomograph reading — the equation
 * gives 3.47. Its section also used rounded inches (100 mm ≈ 4 in); the
 * engine converts exactly (100 mm = 3.94 in), so the hand example's 150 mm
 * base would provide only SN = 3.43 and FAIL against 3.47 — the engine
 * example thickens the base to 175 mm, which passes with 0.09 to spare.
 */
export const PAVEMENT_FLEXIBLE_EXAMPLE: WorkedExample = {
  title: "Flexible pavement — the AASHTO structural number",
  summary:
    "A 100 mm asphalt surface, 175 mm base and 200 mm subbase on a CBR 7.5% subgrade: the layers provide SN = 3.56 against a required 3.47 — the pavement passes, with 0.09 to spare. The required SN is solved from the AASHTO 1993 equation, not read off a nomograph (module transport.pavement_flexible).",
  status: "ok",
  inputs: [
    { label: "Design standard", value: "AASHTO 1993 Guide for Design of Pavement Structures" },
    { label: "Design traffic W₁₈", value: "2,353,845 ESALs (from the traffic lesson)" },
    { label: "Subgrade CBR", value: "7.5%" },
    { label: "Reliability R", value: "90%" },
    { label: "Overall standard deviation S₀", value: "0.45" },
    { label: "Serviceability p₀ / p_t", value: "4.2 / 2.5" },
    { label: "Layers", value: "Asphalt 100 mm (a₁ = 0.44); granular base 175 mm (a₂ = 0.14, m₂ = 1.0); granular subbase 200 mm (a₃ = 0.11, m₃ = 1.0)" },
  ],
  parameters: [
    { symbol: "code", name: "Design standard", value: "AASHTO 1993", unit: "", role: "given" },
    { symbol: "W_{18}", name: "Design ESALs", value: "2,353,845", unit: "ESALs", role: "given" },
    { symbol: "CBR", name: "Subgrade CBR", value: "7.5", unit: "%", role: "given" },
    { symbol: "R", name: "Design reliability", value: "90", unit: "%", role: "given" },
    { symbol: "Z_R", name: "Standard normal deviate", value: "-1.282", unit: "", role: "derived" },
    { symbol: "S_0", name: "Overall standard deviation", value: "0.45", unit: "", role: "given" },
    { symbol: "\\Delta PSI", name: "Serviceability loss", value: "1.7", unit: "", role: "derived" },
    { symbol: "M_r", name: "Subgrade resilient modulus", value: "75.0", unit: "MPa", role: "derived" },
    { symbol: "SN_{req}", name: "Required structural number", value: "3.47", unit: "", role: "derived" },
    { symbol: "SN", name: "Provided structural number", value: "3.56", unit: "", role: "derived" },
    { symbol: "SN - SN_{req}", name: "Margin over required SN", value: "+0.09", unit: "", role: "derived" },
    { symbol: "U", name: "Utilisation (SN_req / SN)", value: "0.974", unit: "", role: "derived" },
  ],
  results: [
    { key: "Mr", symbol: "M_r", label: "Subgrade resilient modulus", value: 75, unit: "MPa", classification: "intermediate" },
    { key: "Mr_psi", symbol: "M_r", label: "Subgrade resilient modulus (psi)", value: 10878, unit: "psi", classification: "intermediate" },
    { key: "SN_req", symbol: "SN_{req}", label: "Required structural number", value: 3.47, unit: "", classification: "result" },
    { key: "SN_prov", symbol: "SN", label: "Provided structural number", value: 3.56, unit: "", classification: "result" },
    { key: "margin", symbol: "SN - SN_{req}", label: "Margin over required SN", value: 0.09, unit: "", classification: "result" },
    { key: "utilisation", symbol: "U", label: "Utilisation (SN_req / SN)", value: 0.974, unit: "", classification: "result" },
  ],
  assumptions: [
    "AASHTO 1993 flexible-pavement design equation, solved for SN_req by bisection and verified by substitution",
    "subgrade modulus M_r = 10 × CBR (MPa), converted to psi for the equation",
    "drainage coefficients m₂ = m₃ = 1.0 (good drainage) unless supplied otherwise; layer coefficients are the standard AASHTO values for these materials",
    "the equation's serviceability term uses the published fixed reference (4.2 − 1.5), not the design's p0/pt",
  ],
  steps: [
    {
      label: "Subgrade resilient modulus from CBR",
      expression: "M_r = 10 \\times CBR",
      substituted: "M_r = 10 × 7.5 = 75.0 MPa = 75.0 × 145.038 = 10878 psi (the AASHTO equation works in psi)",
      value: 75,
      unit: "MPa",
      formulaId: "flexible-subgrade-modulus",
      citation: "AASHTO 1993 Guide for Design of Pavement Structures",
      note: "A rough but standard correlation for CBR below 10 — the subgrade's stiffness, and the weakest input in the design.",
    },
    {
      label: "Required structural number (AASHTO 1993 equation, solved)",
      expression: "\\log_{10}(W_{18}) = Z_R S_0 + 9.36\\log_{10}(SN+1) - 0.20 + \\frac{\\log_{10}(\\Delta PSI/2.7)}{0.40 + 1094/(SN+1)^{5.19}} + 2.32\\log_{10}(M_r) - 8.07",
      substituted: "Z_R = -1.282 (R = 90%), S₀ = 0.45, ΔPSI = 4.2 − 2.5 = 1.7, M_r = 10878 psi, log₁₀(W18) = 6.372 → SN_req = 3.47 by bisection; check: RHS at SN = 3.47 is 6.372 = log₁₀(W18)",
      value: 3.47,
      unit: "",
      formulaId: "flexible-required-sn",
      citation: "AASHTO 1993 Guide for Design of Pavement Structures",
      note: "SN appears inside logarithms on both sides, so there is no closed form — the equation is solved iteratively and the solve is verified by substitution.",
    },
    {
      label: "Structural number of the asphalt surface",
      expression: "SN_1 = a_1\\,D_1",
      substituted: "D₁ = 100 mm = 3.94 in → SN₁ = 0.44 × 3.94 = 1.73",
      value: 1.73,
      unit: "",
      formulaId: "flexible-sn-layer",
      citation: "AASHTO 1993 Guide for Design of Pavement Structures",
      note: "Thicknesses in inches for the AASHTO formula. The asphalt contributes the most per millimetre.",
    },
    {
      label: "Structural number of the base and subbase",
      expression: "SN = a_2\\,D_2\\,m_2 + a_3\\,D_3\\,m_3",
      substituted: "0.14 × 6.89 × 1 = 0.96 + 0.11 × 7.87 × 1 = 0.87 = 1.83",
      value: 1.83,
      unit: "",
      formulaId: "flexible-sn-layers",
      citation: "AASHTO 1993 Guide for Design of Pavement Structures",
      note: "The granular layers contribute less per millimetre than asphalt — they are cheaper, and the design trades the two.",
    },
    {
      label: "Provided structural number and margin",
      expression: "SN = SN_1 + SN_2 + SN_3",
      substituted: "0.44 × 3.94 = 1.73 + 0.14 × 6.89 × 1 = 0.96 + 0.11 × 7.87 × 1 = 0.87 = 3.56 against SN_req = 3.47 → margin +0.09, utilisation 0.974",
      value: 3.56,
      unit: "",
      formulaId: "flexible-structural-number",
      citation: "AASHTO 1993 Guide for Design of Pavement Structures",
      note: "Provide more than required and the pavement is adequate — here the section only just passes.",
    },
  ],
  plot: {
    "kind": "pavement_layers",
    "layers": [
      {
        "name": "Asphalt surface",
        "thicknessMm": 100,
        "sn": 1.73
      },
      {
        "name": "Granular base",
        "thicknessMm": 175,
        "sn": 0.96
      },
      {
        "name": "Granular subbase",
        "thicknessMm": 200,
        "sn": 0.87
      }
    ],
    "snReq": 3.47,
    "snProv": 3.56,
    "margin": 0.09,
    "utilisation": 0.974,
    "mrMpa": 75
  },
  checks: [
    { name: "provided_adequate", passed: true, detail: "provided SN = 3.56 must reach required SN_req = 3.47" },
  ],
  provenance: {
    moduleKey: "transport.pavement_flexible",
    moduleVersion: "0.1.0",
    formulaId: "flexible-required-sn",
    formulaLatex: "\\log_{10}(W_{18}) = Z_R S_0 + 9.36\\log_{10}(SN+1) - 0.20 + \\frac{\\log_{10}(\\Delta PSI/2.7)}{0.40 + 1094/(SN+1)^{5.19}} + 2.32\\log_{10}(M_r) - 8.07",
    standard: "AASHTO 1993 Guide for Design of Pavement Structures",
  },
};
