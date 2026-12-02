import type { WorkedExample } from "./types";

/**
 * Hand-verified worked examples for the water-treatment course.
 *
 * There is no engine module for filtration or disinfection, so these
 * two are worked by hand. Every number below was checked by hand
 * against the stated inputs (and re-checked with a calculator before
 * authoring). Each example says so in its summary, its assumptions and
 * its provenance: they are teaching calculations, not engine runs. The
 * plant is the same one throughout (10,000 m³/day), so the lessons
 * build on each other. Sedimentation and the oxygen sag are engine
 * examples, reused from the sedimentation-settling course and the DO-sag
 * module respectively.
 */

export const WATER_FILTRATION_EXAMPLE: WorkedExample = {
  title: "Rapid sand filtration — sizing the filter beds",
  summary:
    "A 10,000 m³/day plant at a filtration rate of 5 m/h needs 83.33 m² of filter area: four beds of 21 m² each, running at 4.96 m/h, with backwash taking 4.2% of production. Hand-verified — checked by hand against the stated inputs; not an engine run.",
  status: "ok",
  inputs: [
    { label: "Design flow Q", value: "10,000 m³/day" },
    { label: "Filtration rate v", value: "5 m/h" },
    { label: "Number of filters", value: "4 (one out of service for backwash)" },
    { label: "Backwash rate", value: "30 m/h for 10 minutes" },
  ],
  parameters: [
    { symbol: "Q", name: "Design flow", value: "416.67", unit: "m³/h", role: "derived" },
    { symbol: "v", name: "Filtration rate", value: "5", unit: "m/h", role: "given" },
    { symbol: "A", name: "Total filter area", value: "83.33", unit: "m²", role: "derived" },
    { symbol: "A_f", name: "Area per filter", value: "21", unit: "m²", role: "derived" },
  ],
  results: [
    { key: "area", symbol: "A", label: "Total filter area", value: 83.33, unit: "m²", classification: "result" },
    { key: "per-filter", symbol: "A_f", label: "Area per filter", value: 21, unit: "m²", classification: "result" },
    { key: "backwash", symbol: "V_{bw}", label: "Backwash water per day", value: 420, unit: "m³/day", classification: "result" },
  ],
  assumptions: [
    "Hand-verified worked calculation — checked by hand against the stated inputs; not an engine run.",
    "Rapid sand filtration at 5 m/h — the standard design rate; slow sand filters run at 0.1–0.2 m/h and need far more area.",
    "One filter out of service at a time for backwash, so the running three must still carry the flow — sized with four beds of 21 m², the actual rate is 4.96 m/h, just under the design rate.",
  ],
  steps: [
    {
      label: "Design flow in m³ per hour",
      expression: "Q = 10{,}000 \\div 24",
      substituted: "10,000 ÷ 24 = 416.67 m³/h",
      value: 416.67,
      unit: "m³/h",
      formulaId: "filter-flow",
      note: "Filtration rates are per hour, so the daily flow has to come down to an hourly rate first.",
    },
    {
      label: "Total filter area",
      expression: "A = \\frac{Q}{v}",
      substituted: "416.67 ÷ 5 = 83.33 m²",
      value: 83.33,
      unit: "m²",
      formulaId: "filter-area",
      note: "The whole sizing: area is flow divided by rate. Slower filtration means a bigger plant.",
    },
    {
      label: "Area per filter",
      expression: "A_f = \\frac{A}{n}",
      substituted: "83.33 ÷ 4 = 20.83 m² — rounded to 21 m² each (4.6 m × 4.6 m)",
      value: 21,
      unit: "m²",
      formulaId: "filter-per-bed",
      note: "Four beds of 21 m² give 84 m² in total, so the actual rate is 416.67 ÷ 84 = 4.96 m/h — just under the design rate.",
    },
    {
      label: "Backwash water per day",
      expression: "V_{bw} = v_{bw}\\,t_{bw}\\,A_f \\times n",
      substituted: "30 × (10/60) × 21 × 4 = 420 m³/day — 4.2% of production",
      value: 420,
      unit: "m³/day",
      formulaId: "filter-backwash",
      note: "Backwash is not free water: 4.2% of everything the plant produces goes back through the filters. It is why the plant is sized on net, not gross, production.",
    },
  ],
  checks: [
    {
      name: "Actual rate under design rate",
      passed: true,
      detail: "4 × 21 m² = 84 m² gives 4.96 m/h < 5 m/h — the rounded-up beds keep the rate honest.",
    },
  ],
  provenance: {
    moduleKey: "hand.water-treatment",
    moduleVersion: "1.0",
    formulaId: "filter-area",
    formulaLatex: "A = \\frac{Q}{v}",
    standard: "Hand-verified worked calculation — checked by hand against the stated inputs; not an engine run.",
  },
};

export const WATER_DISINFECTION_EXAMPLE: WorkedExample = {
  title: "Chlorination — dose, contact time and the CT rule",
  summary:
    "A 10,000 m³/day plant dosing 1.5 mg/L of chlorine with 30 minutes of contact gives CT = 45 mg·min/L — exactly the 3-log Giardia requirement at 10 °C — and uses 15 kg of chlorine a day. Hand-verified — checked by hand against the stated inputs; not an engine run.",
  status: "ok",
  inputs: [
    { label: "Design flow Q", value: "10,000 m³/day" },
    { label: "Chlorine demand", value: "1.0 mg/L" },
    { label: "Required residual", value: "0.5 mg/L at the tap" },
    { label: "Contact time t", value: "30 minutes" },
    { label: "Required CT", value: "45 mg·min/L (3-log Giardia at 10 °C — given)" },
  ],
  parameters: [
    { symbol: "D", name: "Chlorine dose", value: "1.5", unit: "mg/L", role: "derived" },
    { symbol: "CT", name: "Concentration × time", value: "45", unit: "mg·min/L", role: "derived" },
    { symbol: "M_{Cl}", name: "Daily chlorine use", value: "15", unit: "kg/day", role: "derived" },
  ],
  results: [
    { key: "dose", symbol: "D", label: "Chlorine dose", value: 1.5, unit: "mg/L", classification: "result" },
    { key: "CT", symbol: "CT", label: "CT achieved", value: 45, unit: "mg·min/L", classification: "result" },
    { key: "daily", symbol: "M_{Cl}", label: "Daily chlorine use", value: 15, unit: "kg/day", classification: "result" },
  ],
  assumptions: [
    "Hand-verified worked calculation — checked by hand against the stated inputs; not an engine run.",
    "The required CT = 45 mg·min/L for 3-log (99.9%) Giardia inactivation at 10 °C is a regulatory value, given here — it rises as the water gets colder.",
    "Contact time is the time in the clear-water tank at peak flow; the tank must be baffled so the water actually spends that long in it (t₁₀, not the mean).",
  ],
  steps: [
    {
      label: "Chlorine dose",
      expression: "D = \\text{demand} + \\text{residual}",
      substituted: "1.0 + 0.5 = 1.5 mg/L",
      value: 1.5,
      unit: "mg/L",
      formulaId: "chlorine-dose",
      note: "The dose is what the water consumes plus what must be left at the tap. Dose to the demand alone and the residual is zero.",
    },
    {
      label: "CT achieved",
      expression: "CT = C \\times t",
      substituted: "1.5 × 30 = 45 mg·min/L",
      value: 45,
      unit: "mg·min/L",
      formulaId: "chlorine-ct",
      note: "Disinfection is concentration times time — the same kill from more chlorine for less time, or less chlorine for longer.",
    },
    {
      label: "CT against the requirement",
      expression: "CT = 45 \\text{ vs } CT_{req} = 45",
      substituted: "45 = 45 — the requirement is met exactly, with no margin",
      value: 45,
      unit: "mg·min/L",
      formulaId: "chlorine-ct-check",
      note: "Exactly met is not comfortably met: colder water or a higher demand would break it. A prudent design carries margin — a bigger contact tank or a higher residual.",
    },
    {
      label: "Daily chlorine use",
      expression: "M_{Cl} = Q \\times D",
      substituted: "10,000 m³/day × 1.5 g/m³ = 15,000 g/day = 15 kg/day",
      value: 15,
      unit: "kg/day",
      formulaId: "chlorine-daily",
      note: "1.5 mg/L is 1.5 g per cubic metre. Fifteen kilos a day is the plant's chemical bill — and its storage and safety case.",
    },
  ],
  checks: [
    {
      name: "CT meets the requirement",
      passed: true,
      detail: "CT = 45 mg·min/L equals the required 45 — met, but with zero margin.",
    },
  ],
  provenance: {
    moduleKey: "hand.water-treatment",
    moduleVersion: "1.0",
    formulaId: "chlorine-ct",
    formulaLatex: "CT = C \\times t",
    standard: "Hand-verified worked calculation — checked by hand against the stated inputs; not an engine run.",
  },
};
