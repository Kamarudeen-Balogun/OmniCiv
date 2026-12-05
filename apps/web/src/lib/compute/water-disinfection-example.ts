import type { WorkedExample } from "./types";

/**
 * Verifiable example: chlorination for the worked plant (module
 * env.water_disinfection, USEPA Table B-1 / Table D-3 as the source of the
 * required CT). Every value below is copied from the engine's golden test
 * (services/compute/tests/test_water_disinfection.py) so the fallback shows
 * exactly what the live engine returns for the same plant.
 *
 * Golden plant (Q = 10,000 m³/day, demand 1.0 mg/L, residual 0.5 mg/L,
 * t = 30 min, 10 °C, pH 7.0, 3-log Giardia):
 *   D = 1.0 + 0.5 = 1.5 mg/L
 *   CT_req = Table B-1 at 10 °C, pH 7.0, C = 0.5 mg/L — between the
 *     0.4 mg/L row (104) and the 0.6 mg/L row (107):
 *     104 + 0.50 × (107 − 104) = 105.5 ≈ 106 mg·min/L
 *   CT = C × t = 0.5 × 30 = 15 mg·min/L (C is the RESIDUAL, not the dose)
 *   margin = 15 − 106 = −91 mg·min/L — the plant FAILS, short by 91
 *   utilisation = 15 ÷ 106 = 0.142
 *   M = 10,000 m³/day × 1.5 g/m³ = 15,000 g/day = 15 kg/day
 *   t needed at this residual = 106 ÷ 0.5 = 212 min
 *
 * Against the hand example it replaces: the old hand calc said CT = 45
 * ("met exactly") — wrong twice over. It used the applied dose for C (45
 * instead of 15) and it took 45 as the 3-log Giardia requirement at 10 °C,
 * when Table B-1 says 112 at 1.0 mg/L residual. The plant the old numbers
 * called "met exactly" actually fails by ~7×. CT is computed with the
 * residual at the contact-tank outlet as C (the regulated definition,
 * 40 CFR 141.2), and CT_req is read from Table B-1 (audit S12/S13).
 */
export const WATER_DISINFECTION_EXAMPLE: WorkedExample = {
  title: "Chlorination — dose, contact time and the CT rule",
  summary:
    "A 10,000 m³/day plant dosing 1.5 mg/L of chlorine with 30 minutes of contact gives CT = 15 mg·min/L — against a requirement of 106 mg·min/L from the USEPA CT table for 3-log Giardia at 10 °C and pH 7.0 — and uses 15 kg of chlorine a day. The plant FAILS the CT check, short by 91: at this residual it needs 212 minutes of contact. USEPA Surface Water Treatment Rules (CT tables); WHO Guidelines for Drinking-water Quality (module env.water_disinfection).",
  status: "anomaly",
  inputs: [
    { label: "Design flow Q", value: "10,000 m³/day" },
    { label: "Chlorine demand", value: "1.0 mg/L" },
    { label: "Required residual", value: "0.5 mg/L at the tap" },
    { label: "Contact time t", value: "30 minutes" },
    { label: "Water temperature", value: "10 °C" },
    { label: "Water pH", value: "7.0" },
    { label: "Required CT", value: "106 mg·min/L (Table B-1, 3-log Giardia at 10 °C, pH 7.0 — lookup)" },
  ],
  parameters: [
    { symbol: "Q", name: "Design flow", value: "10,000", unit: "m³/day", role: "given" },
    { symbol: "demand", name: "Chlorine demand", value: "1", unit: "mg/L", role: "given" },
    { symbol: "residual", name: "Required residual", value: "0.5", unit: "mg/L", role: "given" },
    { symbol: "t", name: "Contact time", value: "30", unit: "min", role: "given" },
    { symbol: "T", name: "Water temperature", value: "10", unit: "°C", role: "given" },
    { symbol: "pH", name: "Water pH", value: "7", unit: "", role: "given" },
    { symbol: "\\log", name: "Log inactivation required", value: "3", unit: "", role: "given" },
    { symbol: "CT_{req}", name: "Required CT", value: "106", unit: "mg·min/L", role: "derived" },
    { symbol: "D", name: "Chlorine dose", value: "1.5", unit: "mg/L", role: "derived" },
    { symbol: "CT", name: "Concentration × time", value: "15", unit: "mg·min/L", role: "derived" },
    { symbol: "CT - CT_{req}", name: "CT margin over the requirement", value: "-91", unit: "mg·min/L", role: "derived" },
    { symbol: "U", name: "Utilisation (CT / CT_req)", value: "0.142", unit: "", role: "derived" },
    { symbol: "M_{Cl}", name: "Daily chlorine use", value: "15", unit: "kg/day", role: "derived" },
  ],
  results: [
    { key: "dose", symbol: "D", label: "Chlorine dose", value: 1.5, unit: "mg/L", classification: "result" },
    { key: "CT", symbol: "CT", label: "CT achieved", value: 15, unit: "mg·min/L", classification: "result" },
    { key: "ct_margin", symbol: "CT - CT_{req}", label: "CT margin over the requirement", value: -91, unit: "mg·min/L", classification: "result" },
    { key: "utilisation", symbol: "U", label: "Utilisation (CT / CT_req)", value: 0.142, unit: "", classification: "result" },
    { key: "daily_kg", symbol: "M_{Cl}", label: "Daily chlorine use", value: 15, unit: "kg/day", classification: "result" },
  ],
  assumptions: [
    "CT is computed with the residual at the contact-tank outlet as the concentration C — the regulated definition (40 CFR 141.2) — not the applied dose D; using the dose would overstate the worked plant's CT threefold (45 instead of 15)",
    "the required CT is read from USEPA Table B-1 for 3-log Giardia by free chlorine at the stated temperature, pH and residual, with linear interpolation between the table's rows, columns and temperature tables; other log removals scale the 3-log value by log/3, as the table's own log columns are built",
    "contact time is the time in the clear-water tank at peak flow; the tank must be baffled so the water actually spends that long in it (t₁₀, not the mean)",
  ],
  limitations: [
    "the lookup covers 3-log Giardia by free chlorine only (Table B-1, 0.5–25 °C, pH 6.0–9.0, residual ≤ 3.0 mg/L) — other organisms or disinfectants need CT_req supplied directly",
    "the residual used for CT is the required tap residual — the outlet residual is higher in a real plant, so the computed CT understates the true outlet CT (conservative)",
    "chlorine decay along the distribution system is outside this module — the residual at the tap is what the dose must protect, and it falls with distance and time",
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
      note: "the residual carried is 0.5 mg/L — the dose is what the water consumes plus what must be left at the tap. Dose to the demand alone and the residual is zero.",
    },
    {
      label: "Required CT",
      expression: "CT_{req} = \\text{Table B-1}(T, pH, C, \\log)",
      substituted:
        "Table B-1 at 10 °C, pH 7, interpolated on residual between the 0.4 mg/L row (104) and the 0.6 mg/L row (107): 104 + 0.50 × (107 − 104) = 105.5 ≈ 106 mg·min/L",
      value: 106,
      unit: "mg·min/L",
      formulaId: "chlorine-ct-req",
      citation: "USEPA Surface Water Treatment Rules (CT tables); WHO Guidelines for Drinking-water Quality",
      note: "read from USEPA Table B-1 (3-log Giardia by free chlorine) for the stated conditions — 10 °C, pH 7, 3-log — with linear interpolation between the table's rows, columns and temperature tables",
    },
    {
      label: "CT achieved",
      expression: "CT = C \\times t",
      substituted: "C = residual = 0.5 mg/L;  CT = 0.5 × 30 = 15 mg·min/L",
      value: 15,
      unit: "mg·min/L",
      formulaId: "chlorine-ct",
      citation: "USEPA Surface Water Treatment Rules (CT tables); WHO Guidelines for Drinking-water Quality",
      note: "C here is the residual at the contact-tank outlet (0.5 mg/L), NOT the applied dose D (1.5 mg/L) — the dose would give CT = 45 mg·min/L, 3× the regulated CT. The regulated C is the residual (40 CFR 141.2); this is the audit S12 correction.",
    },
    {
      label: "CT against the requirement",
      expression: "CT = C \\times t\\ \\text{ vs }\\ CT_{req}",
      substituted: "CT = 15 vs CT_req = 106 — NOT met — short by 91 mg·min/L",
      value: 15,
      unit: "mg·min/L",
      formulaId: "chlorine-ct-check",
      citation: "USEPA Surface Water Treatment Rules (CT tables); WHO Guidelines for Drinking-water Quality",
      note: "CT falls short of the requirement by 91 mg·min/L — the requirement is NOT met. At this residual the contact time would need to be 212 min; at this contact time the residual would need to be 3.53 mg/L — above the 3.0 mg/L maximum Table B-1 covers, so time, not dose, is the fix.",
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
    { name: "ct_meets_requirement", passed: false, detail: "CT achieved 15 mg·min/L must meet the required CT 106 mg·min/L" },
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
    ct: 15.0,
    ctRequired: 106.0,
    ctMargin: -91.0,
    utilisation: 0.142,
    dailyKg: 15.0,
    flowM3Day: 10000.0,
    tRequiredMin: 212.0,
    curve: [
      {
        tMin: 0.0,
        ct: 0.0,
      },
      {
        tMin: 7.5,
        ct: 3.75,
      },
      {
        tMin: 15.0,
        ct: 7.5,
      },
      {
        tMin: 22.5,
        ct: 11.25,
      },
      {
        tMin: 30.0,
        ct: 15.0,
      },
    ],
  },
};
