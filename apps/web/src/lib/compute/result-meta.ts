/**
 * Display metadata for engine result keys — shared by the compute runner, the
 * persistence-summary helper, and any UI that shows a result by its raw key.
 *
 * Client-safe: pure data + formatters, no `server-only`, no DB or Node imports.
 * The engine supplies a symbol on each result and we prefer it; this table is
 * the human label (and a fallback symbol) so nothing renders as a bare key.
 */

export const RESULT_META: Record<string, { symbol?: string; label: string }> = {
  // geotech.triaxial (CU with pore pressure → effective + total envelopes)
  phi_prime: { symbol: "φ′", label: "Effective friction angle" },
  c_prime: { symbol: "c′", label: "Effective cohesion" },
  phi_cu: { symbol: "φ_cu", label: "Total (CU) friction angle" },
  c_cu: { symbol: "c_cu", label: "Total (CU) cohesion" },
  // struct.beam_simply_supported (any beam — determinate or indeterminate;
  // reactions, SFD, BMD, and the deflected shape when EI is given)
  R_A: { symbol: "R_A", label: "Left reaction" },
  R_B: { symbol: "R_B", label: "Right reaction" },
  R_C: { symbol: "R_C", label: "Reaction at C" },
  R_D: { symbol: "R_D", label: "Reaction at D" },
  R_E: { symbol: "R_E", label: "Reaction at E" },
  R_F: { symbol: "R_F", label: "Reaction at F" },
  M_fix: { symbol: "M_fix", label: "Fixing moment (at the wall)" },
  M_max: { symbol: "M_max", label: "Max bending moment" },
  M_hog: { symbol: "M_hog", label: "Max hogging moment" },
  M_sag: { symbol: "M_sag", label: "Max sagging moment" },
  V_max: { symbol: "V_max", label: "Max shear force" },
  delta_max: { symbol: "δ_max", label: "Maximum deflection" },
  // geotech.atterberg
  LL: { symbol: "w_L", label: "Liquid limit" },
  PL: { symbol: "w_P", label: "Plastic limit" },
  PI: { symbol: "I_P", label: "Plasticity index" },
  LI: { symbol: "I_L", label: "Liquidity index" },
  // geotech.compaction
  MDD: { symbol: "ρ_d,max", label: "Maximum dry density" },
  OMC: { symbol: "w_opt", label: "Optimum moisture content" },
  S_opt: { symbol: "S_opt", label: "Degree of saturation at OMC" },
  // geotech.particle_size
  D10: { symbol: "D₁₀", label: "Effective size" },
  D30: { symbol: "D₃₀", label: "Thirty-percent size" },
  D60: { symbol: "D₆₀", label: "Sixty-percent size" },
  Cu: { symbol: "Cᵤ", label: "Uniformity coefficient" },
  Cc: { symbol: "C𝒸", label: "Coefficient of curvature" },
  // geotech.direct_shear
  phi: { symbol: "φ", label: "Angle of shearing resistance" },
  c: { symbol: "c", label: "Cohesion intercept" },
  R2: { symbol: "R²", label: "Envelope goodness of fit" },
  // struct.rc_beam_flexure
  M_Rd: { symbol: "M_Rd", label: "Design moment of resistance" },
  x: { symbol: "x", label: "Neutral-axis depth" },
  z: { symbol: "z", label: "Lever arm" },
  x_over_d: { symbol: "x/d", label: "Neutral-axis depth ratio" },
  rho: { symbol: "ρ", label: "Tension reinforcement ratio" },
  // struct.rc_beam_flexure — solved unknown (design mode)
  A_s_req: { symbol: "A_s", label: "Required tension steel" },
  A_s_prime: { symbol: "A'_s", label: "Required compression steel" },
  // struct.rc_column (N–M interaction — any section, EC2 / ACI)
  N_Ed: { symbol: "N_Ed", label: "Factored axial load" },
  N_0: { symbol: "N_0", label: "Squash load (pure axial)" },
  N_bal: { symbol: "N_bal", label: "Balanced-point axial load" },
  M_bal: { symbol: "M_bal", label: "Balanced-point moment" },
  M_0: { symbol: "M_0", label: "Pure-bending moment capacity" },
  N_t: { symbol: "N_t", label: "Pure tension capacity" },
  e: { symbol: "e", label: "Load eccentricity (M/N)" },
  utilization: { symbol: "U", label: "Utilisation ratio (demand ÷ capacity)" },
  // struct.rc_beam_shear (EC2 variable-strut truss + ACI V_c + V_s)
  asw_s: { symbol: "A_sw/s", label: "Link intensity (area per unit length)" },
  V_Rd: { symbol: "V_Rd", label: "Shear resistance" },
  V_Rd_max: { symbol: "V_Rd,max", label: "Web-crushing (strut) limit" },
  theta: { symbol: "θ", label: "Strut inclination" },
  V_Rd_c: { symbol: "V_Rd,c", label: "Concrete-alone shear resistance" },
  V_c: { symbol: "V_c", label: "Concrete shear contribution" },
  V_s: { symbol: "V_s", label: "Stirrup shear contribution" },
  // hyd.manning
  Q: { symbol: "Q", label: "Discharge" },
  V: { symbol: "V", label: "Mean velocity" },
  R: { symbol: "R", label: "Hydraulic radius" },
  Fr: { symbol: "Fr", label: "Froude number" },
  A: { symbol: "A", label: "Flow area" },
  // hyd.manning — solved unknown (when solving for something other than Q)
  y_n: { symbol: "y_n", label: "Normal depth" },
  S: { symbol: "S", label: "Bed slope" },
  n: { symbol: "n", label: "Manning roughness" },
  // mat.concrete_strength
  f_cm: { symbol: "f_cm", label: "Mean compressive strength" },
  f_ck_est: { symbol: "f_ck", label: "Characteristic strength (est.)" },
  s: { symbol: "s", label: "Standard deviation" },
  f_ci_min: { symbol: "f_ci,min", label: "Minimum specimen strength" },
  // mat.flexural_strength (modulus of rupture)
  f_rm: { symbol: "f_rm", label: "Mean modulus of rupture" },
  f_rk_est: { symbol: "f_rk", label: "Characteristic modulus of rupture (est.)" },
  f_r_min: { symbol: "f_r,min", label: "Minimum specimen modulus of rupture" },
  // struct.column_buckling (Euler critical load + EC3/AISC design resistance)
  P_cr: { symbol: "P_cr", label: "Euler critical buckling load" },
  sigma_cr: { symbol: "σ_cr", label: "Critical (Euler) stress" },
  lambda: { symbol: "λ", label: "Slenderness ratio" },
  L_e: { symbol: "L_e", label: "Effective length" },
  r: { symbol: "r", label: "Radius of gyration" },
  N_b_Rd: { symbol: "N_b,Rd", label: "Design buckling resistance (EC3)" },
  chi: { symbol: "χ", label: "Buckling reduction factor" },
  lambda_bar: { symbol: "λ̄", label: "Non-dimensional slenderness" },
  phi_Pn: { symbol: "φc·Pn", label: "Design compressive strength (AISC LRFD)" },
  P_n: { symbol: "P_n", label: "Nominal compressive strength (AISC)" },
  F_cr: { symbol: "F_cr", label: "Critical stress (AISC)" },
  L_max: { symbol: "L_max", label: "Maximum column length" },
  // svy.traverse_bowditch
  misclosure: { symbol: "e", label: "Linear misclosure" },
  precision: { symbol: "1:x", label: "Relative precision (1 : x)" },
  area: { symbol: "A", label: "Enclosed area" },
  perimeter: { symbol: "P", label: "Perimeter (ΣL)" },
  sum_lat: { symbol: "e_N", label: "Closing error in latitude" },
  sum_dep: { symbol: "e_E", label: "Closing error in departure" },
  // svy.circular_curve (simple circular curve setting-out)
  tangent: { symbol: "T", label: "Tangent length" },
  curve_length: { symbol: "L", label: "Arc (curve) length" },
  long_chord: { symbol: "C", label: "Long chord" },
  external: { symbol: "E", label: "External distance" },
  mid_ordinate: { symbol: "M", label: "Mid-ordinate" },
  degree_of_curve: { symbol: "D", label: "Degree of curve" },
  pc_station: { symbol: "ch_PC", label: "PC chainage (point of curvature)" },
  pt_station: { symbol: "ch_PT", label: "PT chainage (point of tangency)" },
  // trn.vertical_curve
  grade_diff: { symbol: "A", label: "Algebraic grade difference" },
  K: { symbol: "K", label: "Rate of vertical curvature" },
  turning_station: { symbol: "sta_t", label: "Turning-point station" },
  turning_elevation: { symbol: "y_t", label: "Turning-point elevation" },
  bvc_elevation: { symbol: "y_BVC", label: "BVC elevation" },
  evc_elevation: { symbol: "y_EVC", label: "EVC elevation" },
  // env.do_sag
  do_min: { symbol: "DO_min", label: "Minimum dissolved oxygen" },
  critical_deficit: { symbol: "D_c", label: "Critical (maximum) deficit" },
  critical_time: { symbol: "t_c", label: "Critical time" },
  critical_distance: { symbol: "x_c", label: "Critical distance downstream" },
  initial_do: { symbol: "DO_0", label: "Initial dissolved oxygen" },
  // hyd.hydraulic_jump
  y2: { symbol: "y_2", label: "Sequent depth" },
  energy_loss: { symbol: "ΔE", label: "Energy dissipated" },
  Fr1: { symbol: "Fr_1", label: "Upstream Froude number" },
  V1: { symbol: "V_1", label: "Upstream velocity" },
  Fr2: { symbol: "Fr_2", label: "Downstream Froude number" },
  critical_depth: { symbol: "y_c", label: "Critical depth" },
};

/**
 * Friendly names for engine module keys. `analyses` has no free-text title
 * column, so a saved analysis is named honestly from the module that produced
 * it rather than an invented label.
 */
export const MODULE_NAMES: Record<string, string> = {
  "geotech.triaxial": "Triaxial shear strength (CU)",
  "struct.beam_simply_supported": "Beam analysis — reactions, SFD & BMD",
  "geotech.atterberg": "Atterberg limits (LL, PL, PI)",
  "geotech.compaction": "Proctor compaction (OMC, MDD)",
  "geotech.particle_size": "Particle-size distribution (sieve analysis)",
  "geotech.direct_shear": "Direct shear box (φ, c envelope)",
  "struct.rc_beam_flexure": "RC beam flexure (any section, EC2 / ACI, analysis or design)",
  "struct.rc_beam_shear": "RC beam shear (any section, EC2 / ACI, capacity or required links)",
  "struct.rc_column": "RC column N–M interaction (any section, EC2 / ACI, capacity or check)",
  "hyd.manning": "Manning open-channel flow (any section, any unknown)",
  "mat.concrete_strength": "Concrete compressive strength",
  "mat.flexural_strength": "Concrete flexural strength (modulus of rupture)",
  "struct.column_buckling": "Column buckling (any section, Euler / EC3 / AISC, capacity or max length)",
  "svy.traverse_bowditch": "Traverse adjustment (Bowditch rule)",
  "svy.circular_curve": "Circular curve setting-out (deflection angles)",
  "trn.vertical_curve": "Vertical curve (crest / sag)",
  "env.do_sag": "River DO sag (Streeter–Phelps)",
  "hyd.hydraulic_jump": "Hydraulic jump (sequent depth, energy loss)",
};

/** "deg" is stored canonically in the DB but shown as the degree sign. */
function displayUnit(unit?: string | null): string {
  if (!unit) return "";
  return unit === "deg" ? "°" : unit;
}

type ResultRow = {
  key: string;
  value: number | string | null;
  unit: string | null;
  display_order?: number | null;
};

/**
 * Compact one-line summary of an analysis's results, e.g.
 * "φ′ = 24.32°, c′ = 25.82 kPa" or "R_A = 60 kN, R_B = 60 kN, M_max = 160 kN·m".
 * Built from the stored `analysis_results` rows (ordered by display_order); the
 * known symbol is preferred over the raw key. The degree sign hugs its number;
 * every other unit gets a leading space.
 */
export function resultSummary(rows: ResultRow[]): string {
  return [...rows]
    .sort((a, b) => (a.display_order ?? 0) - (b.display_order ?? 0))
    .map((r) => {
      const sym = RESULT_META[r.key]?.symbol ?? r.key;
      const unit = displayUnit(r.unit);
      const value = r.value ?? "";
      const tail = unit ? (unit === "°" ? unit : ` ${unit}`) : "";
      return `${sym} = ${value}${tail}`;
    })
    .join(", ");
}
