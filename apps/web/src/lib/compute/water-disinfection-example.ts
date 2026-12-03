import type { WorkedExample } from "./types";

/**
 * Verifiable example: chlorination for the worked plant (module
 * env.water_disinfection, USEPA Surface Water Treatment Rules CT tables as
 * the source of the GIVEN required CT). Every value below is copied from
 * the engine's golden test
 * (services/compute/tests/test_water_disinfection.py) so the fallback shows
 * exactly what the live engine returns for the same plant.
 *
 * Golden plant (Q = 10,000 m³/day, demand 1.0 mg/L, residual 0.5 mg/L,
 * t = 30 min, CT_req = 45 mg·min/L given):
 *   D = 1.0 + 0.5 = 1.5 mg/L
 *   CT = 1.5 × 30 = 45 mg·min/L
 *   margin = 45 − 45 = 0 mg·min/L — met EXACTLY, zero margin
 *   utilisation = 45 ÷ 45 = 1.00
 *   M = 10,000 m³/day × 1.5 g/m³ = 15,000 g/day = 15 kg/day
 *
 * Against the hand example it replaces: identical numbers — the engine
 * reproduces the hand-verified chlorination exactly, and reports the zero
 * margin as a limitation rather than letting "45 = 45" read as
 * comfortable. CT is computed with the applied dose as C, as in the hand
 * example; the regulated C is the residual at the contact-tank outlet.
 */
export const WATER_DISINFECTION_EXAMPLE: WorkedExample = {
  title: "Chlorination — dose, contact time and the CT rule",
  summary:
    "A 10,000 m³/day plant dosing 1.5 mg/L of chlorine with 30 minutes of contact gives CT = 45 mg·min/L — exactly the 3-log Giardia requirement at 10 °C — and uses 15 kg of chlorine a day. Exactly met is not comfortably met: the margin is zero, so colder water or higher demand would break it. USEPA Surface Water Treatment Rules (CT tables); WHO Guidelines for Drinking-water Quality (module env.water_disinfection).",
  status: "ok",
  inputs: [
    { label: "Design flow Q", value: "10,000 m³/day" },
    { label: "Chlorine demand", value: "1.0 mg/L" },
    { label: "Required residual", value: "0.5 mg/L at the tap" },
    { label: "Contact time t", value: "30 minutes" },
    { label: "Required CT", value: "45 mg·min/L (3-log Giardia at 10 °C — given)" },
  ],
  parameters: [
    { symbol: "Q", name: "Design flow", value: "10,000", unit: "m³/day", role: "given" },
    { symbol: "demand", name: "Chlorine demand", value: "1", unit: "mg/L", role: "given" },
    { symbol: "residual", name: "Required residual", value: "0.5", unit: "mg/L", role: "given" },
    { symbol: "t", name: "Contact time", value: "30", unit: "min", role: "given" },
    { symbol: "CT_{req}", name: "Required CT", value: "45", unit: "mg·min/L", role: "given" },
    { symbol: "D", name: "Chlorine dose", value: "1.5", unit: "mg/L", role: "derived" },
    { symbol: "CT", name: "Concentration × time", value: "45", unit: "mg·min/L", role: "derived" },
    { symbol: "CT - CT_{req}", name: "CT margin over the requirement", value: "0", unit: "mg·min/L", role: "derived" },
    { symbol: "U", name: "Utilisation (CT / CT_req)", value: "1.000", unit: "", role: "derived" },
    { symbol: "M_{Cl}", name: "Daily chlorine use", value: "15", unit: "kg/day", role: "derived" },
  ],
  results: [
    { key: "dose", symbol: "D", label: "Chlorine dose", value: 1.5, unit: "mg/L", classification: "result" },
    { key: "CT", symbol: "CT", label: "CT achieved", value: 45, unit: "mg·min/L", classification: "result" },
    { key: "ct_margin", symbol: "CT - CT_{req}", label: "CT margin over the requirement", value: 0, unit: "mg·min/L", classification: "result" },
    { key: "utilisation", symbol: "U", label: "Utilisation (CT / CT_req)", value: 1, unit: "", classification: "result" },
    { key: "daily_kg", symbol: "M_{Cl}", label: "Daily chlorine use", value: 15, unit: "kg/day", classification: "result" },
  ],
  assumptions: [
    "CT is computed with the applied dose D as the concentration C, as in the worked example — the regulated C is the residual at the contact-tank outlet, which would give a lower CT",
    "the required CT is a given regulatory value — this module does not reproduce the CT tables; the worked value 45 mg·min/L is the 3-log Giardia requirement at 10 °C, supplied as the example's given CT_req",
    "contact time is the time in the clear-water tank at peak flow; the tank must be baffled so the water actually spends that long in it (t₁₀, not the mean)",
  ],
  steps: [
    {
      label: "Chlorine dose",
      expression: "D = \\text{demand} + \\text{residual}",
      substituted: "1 + 0.5 = 1.5 mg/L",
      value: 1.5,
      unit: "mg/L",
      formulaId: "chlorine-dose",
      citation: "USEPA Surface Water Treatment Rules (CT tables); WHO Guidelines for Drinking-water Quality",
      note: "The dose is what the water consumes plus what must be left at the tap. Dose to the demand alone and the residual is zero.",
    },
    {
      label: "CT achieved",
      expression: "CT = C \\times t",
      substituted: "1.5 × 30 = 45 mg·min/L",
      value: 45,
      unit: "mg·min/L",
      formulaId: "chlorine-ct",
      citation: "USEPA Surface Water Treatment Rules (CT tables); WHO Guidelines for Drinking-water Quality",
      note: "Disinfection is concentration times time — the same kill from more chlorine for less time, or less chlorine for longer. C here is the applied dose (see assumptions).",
    },
    {
      label: "CT against the requirement",
      expression: "CT = C \\times t\\ \\text{ vs }\\ CT_{req}",
      substituted: "CT = 45 vs CT_req = 45 — met exactly, with no margin",
      value: 45,
      unit: "mg·min/L",
      formulaId: "chlorine-ct-check",
      citation: "USEPA Surface Water Treatment Rules (CT tables); WHO Guidelines for Drinking-water Quality",
      note: "Exactly met is not comfortably met: colder water or a higher demand would break it. A prudent design carries margin — a bigger contact tank or a higher residual.",
    },
    {
      label: "Daily chlorine use",
      expression: "M_{Cl} = Q \\times D",
      substituted: "10,000 m³/day × 1.5 g/m³ = 15,000 g/day = 15 kg/day",
      value: 15,
      unit: "kg/day",
      formulaId: "chlorine-daily",
      citation: "USEPA Surface Water Treatment Rules (CT tables); WHO Guidelines for Drinking-water Quality",
      note: "1.5 mg/L is 1.5 g per cubic metre. The daily kilos are the plant's chemical bill — and its storage and safety case.",
    },
  ],
  checks: [
    { name: "dose_positive", passed: true, detail: "chlorine dose D = 1.5 mg/L must be positive" },
    { name: "ct_meets_requirement", passed: true, detail: "CT achieved 45 mg·min/L must meet the required CT 45 mg·min/L" },
    { name: "daily_use_non_negative", passed: true, detail: "daily chlorine use 15 kg/day must be ≥ 0" },
  ],
  provenance: {
    moduleKey: "env.water_disinfection",
    moduleVersion: "0.1.0",
    formulaId: "chlorine-ct",
    formulaLatex: "CT = C \\times t",
    standard: "USEPA Surface Water Treatment Rules (CT tables); WHO Guidelines for Drinking-water Quality",
  },
  plot: {
    kind: "disinfection_ct",
    dose: 1.5,
    demand: 1.0,
    residual: 0.5,
    contactTimeMin: 30.0,
    ct: 45.0,
    ctRequired: 45.0,
    ctMargin: 0.0,
    utilisation: 1.0,
    dailyKg: 15.0,
    flowM3Day: 10000.0,
    tRequiredMin: 30.0,
    curve: [
      {
        tMin: 0.0,
        ct: 0.0,
      },
      {
        tMin: 7.5,
        ct: 11.25,
      },
      {
        tMin: 15.0,
        ct: 22.5,
      },
      {
        tMin: 22.5,
        ct: 33.75,
      },
      {
        tMin: 30.0,
        ct: 45.0,
      },
    ],
  },
};
