import type { WorkedExample } from "./types";

/**
 * Verifiable example: a Streeter–Phelps dissolved-oxygen sag (module env.do_sag).
 * Every value below is copied from the engine's golden test
 * (services/compute/tests/test_do_sag.py) so the fallback shows exactly what the
 * live engine returns for the same reach.
 *
 * Golden reach (a discharge to a river, chosen so the sag is exact by hand):
 *   L₀ = 20 mg/L, D₀ = 2 mg/L, k_d = 0.30/day, k_r = 0.60/day, DO_sat = 9.0 mg/L,
 *   stream velocity u = 0.4 m/s.
 *     k_r − k_d = 0.30,  k_r/k_d = 2.0
 *     bracket = 1 − D₀·(k_r−k_d)/(k_d·L₀) = 1 − 2·0.30/(0.30·20) = 0.9
 *     t_c = ln(2.0·0.9)/0.30 = ln(1.8)/0.30 = 1.9593 day
 *     since k_d/(k_r−k_d) = 1, e^(−k_d·t_c) = 1/1.8, so
 *     D_c = (k_d/k_r)·L₀·e^(−k_d·t_c) = 0.5·20/1.8 = 5.5556 mg/L
 *     DO_min = 9 − 5.5556 = 3.4444 mg/L,   DO₀ = 9 − 2 = 7.0 mg/L
 *     u = 0.4 m/s = 34.56 km/day → x_c = 34.56·1.9593 = 67.713 km
 */
export const DO_SAG_EXAMPLE: WorkedExample = {
  title: "River dissolved-oxygen sag (Streeter–Phelps)",
  summary:
    "Tracks the dissolved-oxygen deficit downstream of a waste discharge: microbial breakdown of the organic load draws oxygen down faster than the surface can reaerate it, so DO falls to a minimum (the “sag”) then recovers. The critical time locates the bottom of the sag, the critical deficit sets the lowest DO the reach experiences, and — with a stream velocity — that time maps to a distance below the outfall where the most sensitive reach is assessed.",
  status: "ok",
  inputs: [
    { label: "Ultimate BOD at mix L₀", value: "20 mg/L" },
    { label: "Initial DO deficit D₀", value: "2 mg/L" },
    { label: "Deoxygenation rate k_d", value: "0.3 1/day" },
    { label: "Reaeration rate k_r", value: "0.6 1/day" },
    { label: "Saturation DO", value: "9 mg/L" },
    { label: "Stream velocity u", value: "0.4 m/s" },
  ],
  parameters: [
    { symbol: "L_0", name: "Ultimate BOD at mix", value: "20", unit: "mg/L", role: "given" },
    { symbol: "D_0", name: "Initial DO deficit", value: "2", unit: "mg/L", role: "given" },
    { symbol: "k_d", name: "Deoxygenation rate", value: "0.3", unit: "1/day", role: "given" },
    { symbol: "k_r", name: "Reaeration rate", value: "0.6", unit: "1/day", role: "given" },
    { symbol: "DO_{sat}", name: "Saturation DO", value: "9", unit: "mg/L", role: "given" },
    { symbol: "f", name: "Self-purification ratio", value: "2.000", unit: "—", role: "derived" },
    { symbol: "DO_0", name: "Initial dissolved oxygen", value: "7.000", unit: "mg/L", role: "derived" },
    { symbol: "u", name: "Stream velocity", value: "0.4", unit: "m/s", role: "given" },
  ],
  results: [
    { key: "do_min", symbol: "DO_min", label: "Minimum dissolved oxygen", value: 3.444, unit: "mg/L", classification: "result" },
    { key: "critical_deficit", symbol: "D_c", label: "Critical (maximum) deficit", value: 5.556, unit: "mg/L", classification: "result" },
    { key: "critical_time", symbol: "t_c", label: "Critical time", value: 1.959, unit: "day", classification: "result" },
    { key: "critical_distance", symbol: "x_c", label: "Critical distance downstream", value: 67.713, unit: "km", classification: "result" },
    { key: "initial_do", symbol: "DO_0", label: "Initial dissolved oxygen", value: 7.0, unit: "mg/L", classification: "intermediate" },
  ],
  assumptions: [
    "Steady-state, one-dimensional plug flow: the discharge and stream are fully mixed at the outfall and move downstream without dispersion.",
    "First-order deoxygenation and reaeration with constant rate constants kd, kr along the reach.",
    "Only carbonaceous BOD is exerted; nitrification and benthic/algal oxygen demand are neglected.",
    "Rate constants are base-e (natural-log) per day; concentrations in mg/L.",
  ],
  steps: [
    {
      label: "Initial dissolved oxygen and self-purification ratio",
      expression: "DO_0 = DO_{sat} - D_0,\\quad f = \\dfrac{k_r}{k_d}",
      substituted: "DO_0 = 9 − 2 = 7.000 mg/L;  f = 0.6/0.3 = 2.000",
      value: 7.0,
      unit: "mg/L",
      formulaId: "do_deficit",
      citation: "Davis — Environmental Engineering",
    },
    {
      label: "Critical time (bottom of the sag)",
      expression:
        "t_c = \\dfrac{1}{k_r - k_d}\\,\\ln\\!\\left[\\dfrac{k_r}{k_d}\\left(1 - \\dfrac{D_0\\,(k_r - k_d)}{k_d\\,L_0}\\right)\\right]",
      substituted: "t_c = 1/0.3·ln[2.000·(1 − 2·0.3/(0.3·20))] = 1/0.3·ln(1.8000) = 1.9593 day",
      value: 1.9593,
      unit: "day",
      formulaId: "critical_time",
      citation: "Davis — Environmental Engineering",
    },
    {
      label: "Critical (maximum) deficit",
      expression: "D_c = \\dfrac{k_d}{k_r}\\,L_0\\,e^{-k_d t_c}",
      substituted: "D_c = (0.3/0.6)·20·e^(−0.3·1.9593) = 5.5556 mg/L",
      value: 5.5556,
      unit: "mg/L",
      formulaId: "critical_deficit",
      citation: "Davis — Environmental Engineering",
    },
    {
      label: "Cross-check against the oxygen-sag equation",
      expression:
        "D(t) = \\dfrac{k_d L_0}{k_r - k_d}\\left(e^{-k_d t} - e^{-k_r t}\\right) + D_0\\,e^{-k_r t}",
      substituted: "D(1.9593) = 5.5556 mg/L  ≈  D_c = 5.5556 mg/L ✓",
      value: 5.5556,
      unit: "mg/L",
      formulaId: "do_deficit",
      citation: "Davis — Environmental Engineering",
    },
    {
      label: "Minimum dissolved oxygen",
      expression: "DO_{min} = DO_{sat} - D_c",
      substituted: "DO_min = 9 − 5.5556 = 3.4444 mg/L",
      value: 3.4444,
      unit: "mg/L",
      formulaId: "do_minimum",
      citation: "Davis — Environmental Engineering",
    },
    {
      label: "Location of the sag (critical distance downstream)",
      expression: "x_c = u\\,t_c",
      substituted: "u = 0.4 m/s = 34.560 km/day;  x_c = 34.560·1.9593 = 67.713 km",
      value: 67.713,
      unit: "km",
      formulaId: "critical_distance",
      citation: "Davis — Environmental Engineering",
    },
  ],
  plot: {
    kind: "do_sag",
    timeUnit: "day",
    doUnit: "mg/L",
    doSat: 9.0,
    initial: { t: 0.0, do: 7.0 },
    critical: { t: 1.9593, do: 3.4444, deficit: 5.5556 },
    velocity: 34.56,
    distanceUnit: "km",
    criticalDistance: 67.713,
    profile: [
      { t: 0.0, do: 7.0 },
      { t: 0.1225, do: 6.4463 },
      { t: 0.2449, do: 5.9569 },
      { t: 0.3674, do: 5.5264 },
      { t: 0.4898, do: 5.1496 },
      { t: 0.6123, do: 4.822 },
      { t: 0.7347, do: 4.5393 },
      { t: 0.8572, do: 4.2975 },
      { t: 0.9796, do: 4.0929 },
      { t: 1.1021, do: 3.9222 },
      { t: 1.2246, do: 3.7823 },
      { t: 1.347, do: 3.6703 },
      { t: 1.4695, do: 3.5836 },
      { t: 1.5919, do: 3.5199 },
      { t: 1.7144, do: 3.4767 },
      { t: 1.8368, do: 3.4522 },
      { t: 1.9593, do: 3.4444 },
      { t: 2.0817, do: 3.4517 },
      { t: 2.2042, do: 3.4723 },
      { t: 2.3267, do: 3.5049 },
      { t: 2.4491, do: 3.5482 },
      { t: 2.5716, do: 3.6009 },
      { t: 2.694, do: 3.6618 },
      { t: 2.8165, do: 3.7301 },
      { t: 2.9389, do: 3.8047 },
      { t: 3.0614, do: 3.8848 },
      { t: 3.1838, do: 3.9696 },
      { t: 3.3063, do: 4.0584 },
      { t: 3.4288, do: 4.1505 },
      { t: 3.5512, do: 4.2455 },
      { t: 3.6737, do: 4.3426 },
      { t: 3.7961, do: 4.4416 },
      { t: 3.9186, do: 4.5418 },
      { t: 4.041, do: 4.643 },
      { t: 4.1635, do: 4.7448 },
      { t: 4.2859, do: 4.8468 },
      { t: 4.4084, do: 4.9488 },
      { t: 4.5309, do: 5.0505 },
      { t: 4.6533, do: 5.1516 },
      { t: 4.7758, do: 5.2521 },
      { t: 4.8982, do: 5.3516 },
    ],
  },
  checks: [
    { name: "rates_differ", passed: true, detail: "reaeration must exceed deoxygenation (kr > kd)" },
    {
      name: "deficit_self_consistent",
      passed: true,
      detail: "the critical deficit D_c = (kd/kr)·L0·e^(−kd·t_c) must match D(t_c) from the sag equation",
    },
    { name: "do_min_in_range", passed: true, detail: "the minimum DO must lie between 0 and saturation" },
  ],
  provenance: {
    moduleKey: "env.do_sag",
    moduleVersion: "0.1.0",
    formulaId: "do_deficit",
    formulaLatex: "D(t) = \\dfrac{k_d L_0}{k_r - k_d}\\left(e^{-k_d t} - e^{-k_r t}\\right) + D_0\\,e^{-k_r t}",
    standard: "Davis — Environmental Engineering",
  },
};
