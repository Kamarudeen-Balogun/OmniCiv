import type { WorkedExample } from "./types";

/**
 * Verifiable example: wind load on a 20 m wide × 10 m high building face
 * (module struct.wind_load, ASCE 7-16 Ch. 27 — the default), evaluated at
 * the roof height. Every value below is copied from the engine's golden
 * test (services/compute/tests/test_wind_load.py) so the fallback shows
 * exactly what the live engine returns for the same face.
 *
 * Golden face (ASCE 7-16, V = 40 m/s, exposure C, K_zt = K_e = 1.0):
 *   K_z = 2.01·(10/274.32)^(2/9.5) = 1.001
 *   q_h = 0.613·1.001·1.0·0.85·1.0·40² = 834.5 N/m² = 0.834 kPa
 *   external: windward 0.567 kPa, leeward −0.355 kPa
 *   net (governing internal pressure): windward 0.718 kPa (GC_pi = −0.18),
 *   leeward −0.505 kPa (GC_pi = +0.18)
 *   F_w = (0.718 − (−0.505))·200 = 244.5 kN; external-only 184.4 kN
 *
 * Each face is checked with the internal pressure that governs that face,
 * because the pressure equation is applied surface by surface — so the
 * total force carries the worst internal pressure on both faces at once,
 * which is conservative against the single internal pressure a real
 * building has at any one instant.
 *
 * No wind diagram renderer exists in v0.1.0, so this example carries no plot.
 */
export const WIND_LOAD_EXAMPLE: WorkedExample = {
  title: "Wind load on a building face (ASCE 7-16 Ch. 27)",
  summary:
    "Design wind pressure and total wind force on a 20 m × 10 m building face to ASCE 7-16: the velocity pressure at roof height from the exposure power law, the windward and leeward pressures with the gust factor and the governing internal pressure on each face, and the total force the frame must resist. The leeward suction pulls almost as hard as the windward pressure pushes — the two together make the 244.5 kN.",
  status: "ok",
  inputs: [
    { label: "Design code", value: "ASCE 7-16" },
    { label: "Basic wind speed V", value: "40 m/s" },
    { label: "Building height H", value: "10 m" },
    { label: "Face width B", value: "20 m" },
    { label: "Exposure category", value: "C (open terrain)" },
    { label: "Topographic factor K_zt", value: "1.0 (flat ground)" },
    { label: "Ground elevation factor K_e", value: "1.0 (sea level)" },
    { label: "Directionality factor K_d", value: "0.85 (buildings)" },
    { label: "Gust-effect factor G", value: "0.85 (rigid building)" },
    { label: "Pressure coefficient, windward C_p", value: "+0.8" },
    { label: "Pressure coefficient, leeward C_p", value: "−0.5" },
    { label: "Internal pressure |GC_pi|", value: "0.18 (enclosed)" },
  ],
  parameters: [
    { symbol: "code", name: "Design code", value: "ASCE 7-16", unit: "", role: "given" },
    { symbol: "V", name: "Basic wind speed / velocity", value: "40", unit: "m/s", role: "given" },
    { symbol: "H", name: "Building (roof) height", value: "10", unit: "m", role: "given" },
    { symbol: "B", name: "Face width across the wind", value: "20", unit: "m", role: "given" },
    { symbol: "exposure", name: "Exposure category", value: "C", unit: "", role: "given" },
    { symbol: "A", name: "Loaded face area", value: "200.0", unit: "m²", role: "derived" },
    { symbol: "q_h", name: "Reference pressure at roof height", value: "0.834", unit: "kPa", role: "derived" },
    { symbol: "K_z", name: "Exposure factor", value: "1.001", unit: "", role: "derived" },
    { symbol: "p_D", name: "Net windward pressure", value: "0.718", unit: "kPa", role: "derived" },
    { symbol: "p_E", name: "Net leeward pressure", value: "-0.505", unit: "kPa", role: "derived" },
    { symbol: "F_w", name: "Total wind force on the face", value: "244.50", unit: "kN", role: "derived" },
    { symbol: "K_d", name: "Wind directionality factor", value: "0.85", unit: "", role: "given" },
    { symbol: "G", name: "Gust-effect factor (rigid building)", value: "0.85", unit: "", role: "given" },
  ],
  results: [
    { key: "q_ref", symbol: "q_h", label: "Velocity pressure at roof height", value: 0.834, unit: "kPa", classification: "result" },
    { key: "exposure_factor", symbol: "K_z", label: "Exposure factor", value: 1.001, unit: "", classification: "result" },
    { key: "p_windward", symbol: "p_D", label: "Net windward pressure", value: 0.718, unit: "kPa", classification: "result" },
    { key: "p_leeward", symbol: "p_E", label: "Net leeward pressure", value: -0.505, unit: "kPa", classification: "result" },
    { key: "F_wind", symbol: "F_w", label: "Total wind force on the face", value: 244.5, unit: "kN", classification: "result" },
    { key: "F_external", symbol: "F_{w,ext}", label: "Wind force, external pressures only", value: 184.42, unit: "kN", classification: "intermediate" },
  ],
  assumptions: [
    "one rectangular building face, B wide by H high; the reference pressure is evaluated at the roof height and applied uniformly over the whole face",
    "walls only — windward (zone D) and leeward (zone E) faces; no roof, side-wall or local cladding pressures",
    "no dynamic response — no structural factor c_s c_d, no resonant gust factor beyond the rigid-building G",
    "each face is checked with the internal pressure that governs that face (worst case per surface, as the pressure equation is applied surface by surface) — conservative against the single internal pressure a real building has at any one instant",
    "ASCE 7-16 directional procedure for enclosed, rigid buildings (Ch. 27)",
  ],
  steps: [
    {
      label: "Loaded face area",
      expression: "A = B \\cdot H",
      substituted: "A = 20·10 = 200.0 m²",
      value: 200.0,
      unit: "m²",
      formulaId: "wind_face_area",
      citation: "ASCE 7-16, §26.10",
    },
    {
      label: "Velocity pressure exposure coefficient",
      expression: "K_z = 2.01\\left(\\dfrac{z}{z_g}\\right)^{2/\\alpha}",
      substituted: "exposure C: α = 9.5, z_g = 274.32 m, z_min = 4.57 m; z = max(H, z_min) = 10 m → K_z = 2.01·(10/274.32)^(2/9.5) = 1.001",
      value: 1.001,
      unit: null,
      formulaId: "asce_kz",
      citation: "ASCE 7-16, §26.10",
    },
    {
      label: "Velocity pressure at roof height",
      expression: "q_h = 0.613\\,K_z\\,K_{zt}\\,K_d\\,K_e\\,V^2",
      substituted: "q_h = 0.613·1.001·1·0.85·1·40² = 834.5 N/m² = 0.834 kPa  (ASCE 7-16 §26.10.2)",
      value: 0.834,
      unit: "kPa",
      formulaId: "asce_qz",
      citation: "ASCE 7-16, §26.10",
    },
    {
      label: "External pressures (before internal pressure)",
      expression: "p_{ext} = q_h\\,G\\,C_p",
      substituted: "windward: 0.834·0.85·0.8 = 0.567 kPa;  leeward: 0.834·0.85·(-0.5) = -0.355 kPa",
      value: 0.567,
      unit: "kPa",
      formulaId: "asce_pressure",
      citation: "ASCE 7-16, §26.10",
    },
    {
      label: "Net design pressures (governing internal pressure)",
      expression: "p = q_h\\,G\\,C_p - q_h\\,(GC_{pi})",
      substituted: "windward (GC_pi = −0.18): 0.567 + 0.834·0.18 = 0.718 kPa;  leeward (GC_pi = +0.18): -0.355 − 0.834·0.18 = -0.505 kPa",
      value: 0.718,
      unit: "kPa",
      formulaId: "asce_pressure",
      citation: "ASCE 7-16, §26.10",
    },
    {
      label: "Total wind force on the face",
      expression: "F_w = (p_{windward} - p_{leeward})\\,A",
      substituted: "F_w = (0.718 − (-0.505))·200.0 = 244.50 kN  (external pressures alone give 184.42 kN; each face uses the internal pressure that governs it)",
      value: 244.5,
      unit: "kN",
      formulaId: "wind_total_force",
      citation: "ASCE 7-16, §26.10",
    },
  ],
  plot: {
    kind: "wind_load",
    B: 20.0,
    H: 10.0,
    depth: 20.0,
    pWindward: 0.718,
    pLeeward: -0.505,
    fWind: 244.5,
    fExternal: 184.42,
    code: "ASCE7",
    lengthUnit: "m",
    pressureUnit: "kPa",
    forceUnit: "kN"
  },
  checks: [
    { name: "kz_positive", passed: true, detail: "K_z must be positive" },
    { name: "velocity_pressure_positive", passed: true, detail: "q_h must be ≥ 0 (got 0.83446)" },
    { name: "force_positive", passed: true, detail: "the total wind force must push the face (F > 0)" },
  ],
  provenance: {
    moduleKey: "struct.wind_load",
    moduleVersion: "0.1.0",
    formulaId: "wind_total_force",
    formulaLatex: "F_w = (p_{windward} - p_{leeward})\\,A",
    standard: "ASCE 7-16, §26.10",
  },
};

/**
 * Verifiable example: the same 20 m × 10 m face to BS EN 1991-1-4:2005
 * (module struct.wind_load, code = "EC1") — the recommended procedure.
 * Every value is copied from the engine's golden output, so the two
 * codes can be compared side by side on the same face.
 *
 * Golden face (EN 1991-1-4, v_b = 25 m/s, terrain II, c_o = 1.0, h/d = 1):
 *   k_r = 0.1900;  c_r = 0.1900·ln(10/0.05) = 1.0067
 *   v_m = 25.167 m/s;  I_v = 0.1887
 *   q_b = 390.6 Pa;  q_p = (1 + 7·0.1887)·½·1.25·25.167² = 918.9 Pa = 0.919 kPa (c_e = 2.352)
 *   c_pe,D = +0.8, c_pe,E = −0.5 (Table 7.1, h/d = 1)
 *   external: windward 0.735 kPa, leeward −0.459 kPa
 *   net: windward 1.011 kPa (c_pi = −0.3), leeward −0.643 kPa (c_pi = +0.2)
 *   F_w = (1.011 − (−0.643))·200 = 330.79 kN; external-only 238.90 kN
 */
export const WIND_LOAD_EC1_EXAMPLE: WorkedExample = {
  title: "Wind load on a building face (BS EN 1991-1-4)",
  summary:
    "The same 20 m × 10 m face to Eurocode 1: the terrain roughness builds the mean wind up with height, the turbulence turns it into a peak gust pressure, and the Table 7.1 wall coefficients give the windward push and leeward pull. The Eurocode peak pressure (0.919 kPa) is higher than the ASCE velocity pressure (0.834 kPa) for the same face — the two codes start from different wind speeds, so compare the method, not just the number.",
  status: "ok",
  inputs: [
    { label: "Design code", value: "BS EN 1991-1-4:2005" },
    { label: "Basic wind velocity v_b", value: "25 m/s" },
    { label: "Building height H", value: "10 m" },
    { label: "Face width B", value: "20 m" },
    { label: "Terrain category", value: "II (low vegetation)" },
    { label: "Orography factor c_o", value: "1.0 (flat ground)" },
    { label: "Slenderness h/d", value: "1.0" },
  ],
  parameters: [
    { symbol: "code", name: "Design code", value: "BS EN 1991-1-4:2005", unit: "", role: "given" },
    { symbol: "v_b", name: "Basic wind speed / velocity", value: "25", unit: "m/s", role: "given" },
    { symbol: "H", name: "Building (roof) height", value: "10", unit: "m", role: "given" },
    { symbol: "B", name: "Face width across the wind", value: "20", unit: "m", role: "given" },
    { symbol: "terrain", name: "Terrain category", value: "II", unit: "", role: "given" },
    { symbol: "A", name: "Loaded face area", value: "200.0", unit: "m²", role: "derived" },
    { symbol: "q_p", name: "Reference pressure at roof height", value: "0.919", unit: "kPa", role: "derived" },
    { symbol: "c_e", name: "Exposure factor", value: "2.352", unit: "", role: "derived" },
    { symbol: "p_D", name: "Net windward pressure", value: "1.011", unit: "kPa", role: "derived" },
    { symbol: "p_E", name: "Net leeward pressure", value: "-0.643", unit: "kPa", role: "derived" },
    { symbol: "F_w", name: "Total wind force on the face", value: "330.79", unit: "kN", role: "derived" },
    { symbol: "h/d", name: "Building slenderness", value: "1", unit: "", role: "given" },
    { symbol: "c_{pe,D}", name: "Windward pressure coefficient", value: "0.8", unit: "", role: "derived" },
    { symbol: "c_{pe,E}", name: "Leeward pressure coefficient", value: "-0.5", unit: "", role: "derived" },
  ],
  results: [
    { key: "q_ref", symbol: "q_p", label: "Peak velocity pressure at roof height", value: 0.919, unit: "kPa", classification: "result" },
    { key: "exposure_factor", symbol: "c_e", label: "Exposure factor", value: 2.352, unit: "", classification: "result" },
    { key: "p_windward", symbol: "p_D", label: "Net windward pressure", value: 1.011, unit: "kPa", classification: "result" },
    { key: "p_leeward", symbol: "p_E", label: "Net leeward pressure", value: -0.643, unit: "kPa", classification: "result" },
    { key: "F_wind", symbol: "F_w", label: "Total wind force on the face", value: 330.79, unit: "kN", classification: "result" },
    { key: "F_external", symbol: "F_{w,ext}", label: "Wind force, external pressures only", value: 238.9, unit: "kN", classification: "intermediate" },
  ],
  assumptions: [
    "one rectangular building face, B wide by H high; the reference pressure is evaluated at the roof height and applied uniformly over the whole face",
    "walls only — windward (zone D) and leeward (zone E) faces; no roof, side-wall or local cladding pressures",
    "no dynamic response — no structural factor c_s c_d, no resonant gust factor beyond the rigid-building G",
    "each face is checked with the internal pressure that governs that face (worst case per surface, as the pressure equation is applied surface by surface) — conservative against the single internal pressure a real building has at any one instant",
    "EN 1991-1-4 recommended procedure on flat ground (c_o = 1.0 unless supplied otherwise); c_dir = c_season = 1.0, so v_b = v_b,0",
  ],
  steps: [
    {
      label: "Loaded face area",
      expression: "A = B \\cdot H",
      substituted: "A = 20·10 = 200.0 m²",
      value: 200.0,
      unit: "m²",
      formulaId: "wind_face_area",
      citation: "BS EN 1991-1-4:2005, §4.5",
    },
    {
      label: "Terrain and roughness factors",
      expression: "k_r = 0.19\\left(\\dfrac{z_0}{0.05}\\right)^{0.07},\\qquad c_r(z) = k_r\\,\\ln\\!\\left(\\dfrac{z}{z_0}\\right)",
      substituted: "terrain II: z_0 = 0.05 m, z_min = 2 m; k_r = 0.19·(0.05/0.05)^0.07 = 0.1900;  z = max(H, z_min) = 10 m → c_r = 0.1900·ln(10/0.05) = 1.0067",
      value: 1.0067,
      unit: null,
      formulaId: "ec_roughness",
      citation: "BS EN 1991-1-4:2005, §4.5",
    },
    {
      label: "Mean wind velocity at height z",
      expression: "v_m(z) = c_r(z)\\,c_o(z)\\,v_b",
      substituted: "v_m = 1.0067·1·25 = 25.167 m/s",
      value: 25.167,
      unit: "m/s",
      formulaId: "ec_mean_wind",
      citation: "BS EN 1991-1-4:2005, §4.5",
    },
    {
      label: "Turbulence intensity",
      expression: "I_v(z) = \\dfrac{k_I}{c_o(z)\\,\\ln(z/z_0)},\\quad k_I = 1.0",
      substituted: "I_v = 1.0/(1·ln(10/0.05)) = 0.1887",
      value: 0.1887,
      unit: null,
      formulaId: "ec_turbulence",
      citation: "BS EN 1991-1-4:2005, §4.5",
    },
    {
      label: "Peak velocity pressure",
      expression: "q_p(z) = \\left[1 + 7\\,I_v(z)\\right]\\tfrac{1}{2}\\rho\\,v_m(z)^2 = c_e(z)\\,q_b",
      substituted: "q_b = ½·1.25·25² = 390.6 Pa;  q_p = (1 + 7·0.1887)·½·1.25·25.167² = 918.9 Pa = 0.919 kPa  (c_e = 2.352)",
      value: 0.919,
      unit: "kPa",
      formulaId: "ec_qp",
      citation: "BS EN 1991-1-4:2005, §4.5",
    },
    {
      label: "External pressures (Table 7.1, c_pe,10)",
      expression: "w_e = q_p(z_e)\\,c_{pe}",
      substituted: "h/d = 1 → c_pe,D = 0.8 (windward), c_pe,E = -0.5 (leeward);  w_e,D = 0.919·0.8 = 0.735 kPa;  w_e,E = 0.919·(-0.5) = -0.459 kPa",
      value: 0.735,
      unit: "kPa",
      formulaId: "ec_pressure",
      citation: "BS EN 1991-1-4:2005, §4.5",
    },
    {
      label: "Net design pressures (governing internal pressure)",
      expression: "w = q_p\\,(c_{pe} - c_{pi})",
      substituted: "windward (c_pi = −0.3): 0.919·(0.8 + 0.3) = 1.011 kPa;  leeward (c_pi = +0.2): 0.919·(-0.5 − 0.2) = -0.643 kPa",
      value: 1.011,
      unit: "kPa",
      formulaId: "ec_pressure",
      citation: "BS EN 1991-1-4:2005, §4.5",
    },
    {
      label: "Total wind force on the face",
      expression: "F_w = (p_{windward} - p_{leeward})\\,A",
      substituted: "F_w = (1.011 − (-0.643))·200.0 = 330.79 kN  (external pressures alone give 238.90 kN; each face uses the internal pressure that governs it)",
      value: 330.79,
      unit: "kN",
      formulaId: "wind_total_force",
      citation: "BS EN 1991-1-4:2005, §4.5",
    },
  ],
  plot: {
    kind: "wind_load",
    B: 20.0,
    H: 10.0,
    depth: 10.0,
    pWindward: 1.011,
    pLeeward: -0.643,
    fWind: 330.79,
    fExternal: 238.9,
    code: "EC1",
    lengthUnit: "m",
    pressureUnit: "kPa",
    forceUnit: "kN"
  },
  checks: [
    { name: "peak_pressure_positive", passed: true, detail: "q_p must be ≥ 0 (got 0.91886)" },
    { name: "force_positive", passed: true, detail: "the total wind force must push the face (F > 0)" },
  ],
  provenance: {
    moduleKey: "struct.wind_load",
    moduleVersion: "0.1.0",
    formulaId: "wind_total_force",
    formulaLatex: "F_w = (p_{windward} - p_{leeward})\\,A",
    standard: "BS EN 1991-1-4:2005, §4.5",
  },
};
