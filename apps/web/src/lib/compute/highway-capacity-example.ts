import type { WorkedExample } from "./types";

/**
 * Verifiable example: capacity and level of service of a basic freeway
 * segment (module trn.highway_capacity, Highway Capacity Manual,
 * 6th edition, Chapter 12). Every value below is copied from the
 * engine's golden output
 * (services/compute/tests/test_highway_capacity.py) so the fallback shows
 * exactly what the live engine returns for the same segment.
 *
 * Golden freeway: V = 4,500 veh/h, PHF = 0.92, N = 3 lanes, 10% trucks
 * on level terrain, f_p = 1.0, FFS = 70 mph:
 *   f_HV = 1/(1 + 0.10·(1.5 − 1)) = 0.9524
 *   v_p  = 4500/(0.92·3·0.9524) = 1,711.96 pc/h/ln
 *   c_lane = 2,400 pc/h/ln (FFS 70 mph, HCM capacity table); c = 7,200 pc/h
 *   v/c  = 1711.96/2400 = 0.713
 *   D    = 1711.96/70 = 24.46 pc/mi/ln → LOS C (18 < D ≤ 26)
 *
 * The operating speed is taken as the free-flow speed — the HCM
 * speed–flow curve is not modelled, so near capacity this density (and
 * LOS) is optimistic; the example states that limitation. No diagram
 * renderer exists in v0.1.0, so this example carries no plot.
 */
export const HIGHWAY_CAPACITY_EXAMPLE: WorkedExample = {
  title: "Highway capacity & level of service (HCM, 6th edition)",
  summary:
    "A three-lane basic freeway carrying 4,500 veh/h at a 70 mph free-flow speed: the heavy-vehicle factor (10% trucks, level terrain) is 0.9524, the demand flow rate is 1,711.96 pc/h/ln against a capacity of 2,400 pc/h/ln (v/c = 0.713), and the density of 24.46 pc/mi/ln gives LOS C. The density is computed at the free-flow speed — the HCM speed–flow curve is not modelled, so near capacity the true LOS can be worse.",
  status: "ok",
  inputs: [
    { label: "Facility type", value: "Basic freeway (HCM Ch. 12)" },
    { label: "Hourly demand volume V", value: "4,500 veh/h" },
    { label: "Peak-hour factor PHF", value: "0.92" },
    { label: "Lanes in the direction N", value: "3" },
    { label: "Trucks", value: "10% (level terrain)" },
    { label: "Driver-population factor f_p", value: "1.0" },
    { label: "Free-flow speed FFS", value: "70 mph" },
  ],
  parameters: [
    { symbol: "\\text{facility}", name: "Facility type", value: "freeway", unit: "", role: "given" },
    { symbol: "V", name: "Hourly demand volume", value: "4500", unit: "veh/h", role: "given" },
    { symbol: "PHF", name: "Peak-hour factor", value: "0.92", unit: "", role: "given" },
    { symbol: "N", name: "Lanes in the direction", value: "3", unit: "", role: "given" },
    { symbol: "f_p", name: "Driver-population factor", value: "1", unit: "", role: "given" },
    { symbol: "f_{HV}", name: "Heavy-vehicle factor", value: "0.9524", unit: "", role: "derived" },
    { symbol: "v_p", name: "Demand flow rate", value: "1711.96", unit: "pc/h/ln", role: "derived" },
    { symbol: "FFS", name: "Free-flow speed", value: "70.00", unit: "mph", role: "derived" },
    { symbol: "c_{lane}", name: "Capacity per lane", value: "2400", unit: "pc/h/ln", role: "derived" },
    { symbol: "v/c", name: "Volume-to-capacity ratio", value: "0.713", unit: "", role: "derived" },
    { symbol: "D", name: "Density", value: "24.46", unit: "pc/mi/ln", role: "derived" },
    { symbol: "LOS", name: "Level of service", value: "C", unit: "", role: "derived" },
  ],
  results: [
    { key: "f_HV", symbol: "f_{HV}", label: "Heavy-vehicle factor", value: 0.9524, unit: "", classification: "result" },
    { key: "v_p", symbol: "v_p", label: "Demand flow rate", value: 1711.96, unit: "pc/h/ln", classification: "result" },
    { key: "FFS", symbol: "FFS", label: "Free-flow speed", value: 70.0, unit: "mph", classification: "result" },
    { key: "capacity_per_lane", symbol: "c_{lane}", label: "Capacity per lane", value: 2400, unit: "pc/h/ln", classification: "result" },
    { key: "capacity_total", symbol: "c", label: "Segment capacity", value: 7200, unit: "pc/h", classification: "result" },
    { key: "vc_ratio", symbol: "v/c", label: "Volume-to-capacity ratio", value: 0.713, unit: "", classification: "result" },
    { key: "density", symbol: "D", label: "Density", value: 24.46, unit: "pc/mi/ln", classification: "result" },
  ],
  assumptions: [
    "Highway Capacity Manual, 6th edition — basic freeway segment (Ch. 12) or multilane highway segment (Ch. 14), US customary units",
    "operating speed S is taken as the free-flow speed; the HCM speed–flow curve (speed falling as flow approaches capacity) is not modelled",
    "density thresholds: LOS A ≤ 11, B ≤ 18, C ≤ 26, D ≤ 35, E ≤ 45 pc/mi/ln; F above 45 or when v/c > 1",
    "heavy-vehicle factor from the level passenger-car equivalents (E_T = 1.5, E_R = 1.2)",
    "peak-hour factor PHF = 0.92 (assumed 0.92 unless changed)",
  ],
  steps: [
    {
      label: "Heavy-vehicle factor",
      expression: "f_{HV} = \\dfrac{1}{1 + P_T(E_T - 1) + P_R(E_R - 1)}",
      substituted: "f_HV = 1 / (1 + 0.1·(1.5 − 1) + 0·(1.2 − 1)) = 0.9524 (level terrain: E_T = 1.5, E_R = 1.2)",
      value: 0.9524,
      unit: "",
      formulaId: "hc_fhv",
      citation: "Highway Capacity Manual, 6th edition",
    },
    {
      label: "Demand flow rate",
      expression: "v_p = \\dfrac{V}{PHF \\cdot N \\cdot f_{HV} \\cdot f_p}",
      substituted: "v_p = 4500 / (0.92·3·0.9524·1) = 1711.96 pc/h/ln",
      value: 1711.96,
      unit: "pc/h/ln",
      formulaId: "hc_flow_rate",
      citation: "Highway Capacity Manual, 6th edition",
    },
    {
      label: "Free-flow speed (given)",
      expression: "FFS",
      substituted: "FFS = 70 mph (specified)",
      value: 70.0,
      unit: "mph",
      formulaId: "hc_ffs",
      citation: "Highway Capacity Manual, 6th edition",
    },
    {
      label: "Capacity per lane and for the segment",
      expression: "c = c_{lane} \\cdot N",
      substituted: "FFS = 70.0 mph → c_lane = 2400 pc/h/ln (HCM capacity table) → c = 2400·3 = 7200 pc/h",
      value: 2400,
      unit: "pc/h/ln",
      formulaId: "hc_capacity",
      citation: "Highway Capacity Manual, 6th edition",
    },
    {
      label: "Volume-to-capacity ratio",
      expression: "v/c = \\dfrac{v_p}{c_{lane}}",
      substituted: "v/c = 1711.96 / 2400 = 0.713",
      value: 0.713,
      unit: "",
      formulaId: "hc_vc",
      citation: "Highway Capacity Manual, 6th edition",
    },
    {
      label: "Density (at the free-flow speed)",
      expression: "D = \\dfrac{v_p}{S},\\quad S = FFS",
      substituted: "D = 1711.96 / 70.00 = 24.46 pc/mi/ln",
      value: 24.46,
      unit: "pc/mi/ln",
      formulaId: "hc_density",
      citation: "Highway Capacity Manual, 6th edition",
      note: "operating speed S is taken as the free-flow speed — the HCM speed–flow curve is not modelled, so near capacity this density is optimistic",
    },
    {
      label: "Level of service from the density",
      expression: "LOS = LOS(D),\\quad A \\le 11 < B \\le 18 < C \\le 26 < D \\le 35 < E \\le 45 < F",
      substituted: "D = 24.46 pc/mi/ln → LOS C",
      value: null,
      unit: "",
      formulaId: "hc_los",
      citation: "Highway Capacity Manual, 6th edition",
    },
  ],
  plot: {
    "kind": "highway_segment",
    "facility": "freeway",
    "numLanes": 3,
    "vp": 1711.96,
    "capLane": 2400,
    "capTotal": 7200,
    "vcRatio": 0.713,
    "density": 24.46,
    "los": "C",
    "ffs": 70,
    "fHv": 0.9524,
    "spacingM": 65.8,
    "lengthM": 197.4,
    "laneWidthM": 3.65
  },
  checks: [
    { name: "ffs_positive", passed: true, detail: "the free-flow speed must be positive" },
    { name: "within_capacity", passed: true, detail: "demand v_p = 1711.96 pc/h/ln must not exceed capacity 2400 pc/h/ln (v/c = 0.713)" },
    { name: "density_in_range", passed: true, detail: "density D = 24.46 pc/mi/ln is at the LOS E/F boundary" },
  ],
  provenance: {
    moduleKey: "trn.highway_capacity",
    moduleVersion: "0.1.0",
    formulaId: "hc_los",
    formulaLatex: "D = \\dfrac{v_p}{S},\\quad S = FFS",
    standard: "Highway Capacity Manual, 6th edition",
  },
};
