import type { WorkedExample } from "./types";

/**
 * Verifiable example: stopping, decision and passing sight distance
 * (module trn.sight_distance, AASHTO Green Book). Every value below is
 * copied from the engine's golden output
 * (services/compute/tests/test_sight_distance.py, plus the DSD/PSD cases)
 * so the fallback shows exactly what the live engine returns for the
 * same road.
 *
 * Golden road (metric, downhill): V = 100 km/h, t = 2.5 s, f = 0.35,
 * grade −4% (downhill), 210 m available:
 *   d_pr = 0.278·100·2.5 = 69.50 m
 *   d_br = 100²/(254·(0.35 − 0.04)) = 10 000/78.74 = 127.00 m
 *   SSD  = 69.50 + 127.00 = 196.50 m (210 m available → ADEQUATE)
 *   DSD (t_dec = 5.0 s) = 0.278·100·5.0 + 127.00 = 266.00 m
 *   PSD (t1 = 4.0 s, m = 15 km/h, a = 2.5 km/h/s, t2 = 10 s,
 *   V_opp = 80 km/h, d3 = 30 m):
 *   d1 = 0.278·4·(100 − 15 + 5) = 100.08 m; d2 = 0.278·100·10 = 278.00 m;
 *   d4 = 0.278·80·10 = 222.40 m; PSD = 100.08 + 278.00 + 30 + 222.40 = 630.48 m
 *
 * The assumed values are stated, not hidden: t = 2.5 s and f = 0.35 are
 * the AASHTO design / wet-pavement assumptions, changeable in the wizard.
 * The example carries the sight-distance plot (2D profile + 3D road strip),
 * generated from the same engine run as the numbers above.
 */
export const SIGHT_DISTANCE_EXAMPLE: WorkedExample = {
  title: "Stopping sight distance (AASHTO Green Book)",
  summary:
    "Required stopping sight distance on a 100 km/h road on a 4% downgrade: 69.50 m of perception–reaction distance plus 127.00 m of braking distance gives SSD = 196.50 m, inside the 210 m available. The same run gives the decision sight distance (266.00 m with a 5.0 s decision time) and the passing sight distance (630.48 m for the supplied overtaking manoeuvre). The reaction time (2.5 s) and braking friction (0.35) are stated assumptions, changeable before the run.",
  status: "ok",
  inputs: [
    { label: "Unit system", value: "Metric (km/h, m)" },
    { label: "Design speed V", value: "100 km/h" },
    { label: "Perception–reaction time t", value: "2.5 s (AASHTO design value)" },
    { label: "Braking friction f", value: "0.35 (assumed wet pavement)" },
    { label: "Grade", value: "−4% (downhill)" },
    { label: "Sight distance available", value: "210 m" },
    { label: "Decision time t_dec", value: "5.0 s" },
    { label: "Passing: t1 / speed differential / acceleration", value: "4.0 s / 15 km/h / 2.5 km/h/s" },
    { label: "Passing: t2 / opposing speed / clearance", value: "10 s / 80 km/h / 30 m" },
  ],
  parameters: [
    { symbol: "V", name: "Design speed", value: "100", unit: "km/h", role: "given" },
    { symbol: "t", name: "Perception–reaction time", value: "2.5", unit: "s", role: "given" },
    { symbol: "f", name: "Coefficient of braking friction", value: "0.35", unit: "", role: "given" },
    { symbol: "G", name: "Grade (signed, + uphill)", value: "-4", unit: "%", role: "given" },
    { symbol: "d_{pr}", name: "Perception–reaction distance", value: "69.50", unit: "m", role: "derived" },
    { symbol: "d_{br}", name: "Braking distance", value: "127.00", unit: "m", role: "derived" },
    { symbol: "SSD", name: "Stopping sight distance", value: "196.50", unit: "m", role: "derived" },
    { symbol: "S_{provided}", name: "Sight distance available", value: "210", unit: "m", role: "given" },
    { symbol: "t_{dec}", name: "Decision perception–reaction time", value: "5", unit: "s", role: "given" },
    { symbol: "DSD", name: "Decision sight distance", value: "266.00", unit: "m", role: "derived" },
    { symbol: "PSD", name: "Passing sight distance", value: "630.48", unit: "m", role: "derived" },
  ],
  results: [
    { key: "d_reaction", symbol: "d_{pr}", label: "Perception–reaction distance", value: 69.5, unit: "m", classification: "result" },
    { key: "d_braking", symbol: "d_{br}", label: "Braking distance", value: 127.0, unit: "m", classification: "result" },
    { key: "SSD", symbol: "SSD", label: "Stopping sight distance", value: 196.5, unit: "m", classification: "result" },
    { key: "DSD", symbol: "DSD", label: "Decision sight distance", value: 266.0, unit: "m", classification: "result" },
    { key: "PSD", symbol: "PSD", label: "Passing sight distance", value: 630.48, unit: "m", classification: "result" },
  ],
  assumptions: [
    "perception–reaction time t = 2.5 s (AASHTO design value 2.5 s unless changed) — an assumption, not a measurement",
    "braking friction f = 0.35 (assumed wet-pavement value unless changed)",
    "the driver brakes at a constant deceleration on a uniform grade; the grade is signed, positive uphill",
    "SSD is for a level-eyed driver stopping for an object on the carriageway — no curve, no obstruction and no headlight limit is modelled here",
    "decision sight distance uses the same braking distance as SSD — only the reaction time is longer",
    "passing sight distance is the AASHTO four-part overtaking manoeuvre with the supplied phase times, speed differential, acceleration and clearance — none of them assumed",
  ],
  steps: [
    {
      label: "Perception–reaction distance",
      expression: "d_{pr} = 0.278\\,V\\,t",
      substituted: "d_pr = 0.278·100·2.5 = 69.50 m",
      value: 69.5,
      unit: "m",
      formulaId: "sd_reaction",
      citation: "AASHTO Green Book",
      note: "reaction time t = 2.5 s (AASHTO design value 2.5 s unless changed)",
    },
    {
      label: "Braking distance",
      expression: "d_{br} = \\dfrac{V^2}{254\\,(f + G)}",
      substituted: "d_br = 100² / (254·(0.35 − 0.04 (downhill))) = 127.00 m",
      value: 127.0,
      unit: "m",
      formulaId: "sd_braking",
      citation: "AASHTO Green Book",
      note: "braking friction f = 0.35 (assumed wet-pavement value unless changed); grade -4% hurts braking",
    },
    {
      label: "Stopping sight distance",
      expression: "SSD = d_{pr} + d_{br}",
      substituted: "SSD = 69.50 + 127.00 = 196.50 m",
      value: 196.5,
      unit: "m",
      formulaId: "sd_ssd",
      citation: "AASHTO Green Book",
    },
    {
      label: "Check the sight distance available",
      expression: "S_{provided} \\ge SSD?",
      substituted: "210 m available vs SSD = 196.50 m → ADEQUATE",
      value: 13.5,
      unit: "m",
      formulaId: "sd_ssd",
      citation: "AASHTO Green Book",
    },
    {
      label: "Decision sight distance",
      expression: "DSD = 0.278\\,V\\,t_{dec} + d_{br}",
      substituted: "DSD = 0.278·100·5 + 127.00 = 139.00 + 127.00 = 266.00 m",
      value: 266.0,
      unit: "m",
      formulaId: "sd_dsd",
      citation: "AASHTO Green Book",
      note: "same braking distance as SSD — only the perception–reaction time is longer, for the decision manoeuvre",
    },
    {
      label: "Passing sight distance — initial manoeuvre",
      expression: "d_1 = 0.278\\,t_1\\left(V - m + \\dfrac{a\\,t_1}{2}\\right)",
      substituted: "d1 = 0.278·4·(100 − 15 + 2.5·4/2) = 100.08 m",
      value: 100.08,
      unit: "m",
      formulaId: "sd_psd_d1",
      citation: "AASHTO Green Book",
    },
    {
      label: "Passing sight distance — in the opposing lane",
      expression: "d_2 = 0.278\\,V\\,t_2",
      substituted: "d2 = 0.278·100·10 = 278.00 m",
      value: 278.0,
      unit: "m",
      formulaId: "sd_psd_d2",
      citation: "AASHTO Green Book",
    },
    {
      label: "Passing sight distance — opposing vehicle",
      expression: "d_4 = 0.278\\,V_{opp}\\,t_2",
      substituted: "d3 (clearance, given) = 30 m;  d4 = 0.278·80·10 = 222.40 m",
      value: 222.4,
      unit: "m",
      formulaId: "sd_psd_d4",
      citation: "AASHTO Green Book",
    },
    {
      label: "Passing sight distance",
      expression: "PSD = d_1 + d_2 + d_3 + d_4",
      substituted: "PSD = 100.08 + 278.00 + 30 + 222.40 = 630.48 m",
      value: 630.48,
      unit: "m",
      formulaId: "sd_psd",
      citation: "AASHTO Green Book",
    },
  ],
  plot: {
    "kind": "sight_distance",
    "speed": 100,
    "speedUnit": "km/h",
    "lengthUnit": "m",
    "gradePercent": -4,
    "dReaction": 69.5,
    "dBraking": 127,
    "ssd": 196.5,
    "dsd": 266,
    "psd": 630.48,
    "psdParts": {
      "d1": 100.08,
      "d2": 278,
      "d3": 30,
      "d4": 222.4
    },
    "provided": 210
  },
  checks: [
    { name: "ssd_positive", passed: true, detail: "the stopping sight distance must be positive" },
    { name: "provided_adequate", passed: true, detail: "the available sight distance (210 m) must reach the required SSD (196.50 m)" },
    { name: "dsd_exceeds_ssd", passed: true, detail: "decision sight distance must be at least the stopping sight distance" },
    { name: "psd_exceeds_ssd", passed: true, detail: "passing sight distance must be at least the stopping sight distance" },
  ],
  provenance: {
    moduleKey: "trn.sight_distance",
    moduleVersion: "0.1.0",
    formulaId: "sd_ssd",
    formulaLatex: "SSD = d_{pr} + d_{br}",
    standard: "AASHTO Green Book",
  },
};
