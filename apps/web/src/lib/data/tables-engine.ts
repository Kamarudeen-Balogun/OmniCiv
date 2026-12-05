/**
 * GENERATED — do not hand-edit. Values read straight from the
 * compute engine (the same dicts/functions the calculations
 * use). Regenerate with:
 *   cd services/compute && ~/.venv-omni-pytest/bin/python \
 *     ~/workspace/omniciv-diagnosis/gen-phase2-tables.py
 * Hand-written tables (bar areas, nominal cover, fire
 * resistance) live in ./tables.ts.
 */

export type EngineTableGrid = {
  columns: string[];
  rows: (string | number | null)[][];
};

// BS 8110-1 Table 3.13 — alpha_sx / alpha_sy at ly/lx ratios.
export const TABLE_3_13_RATIOS: number[] = [1.0, 1.1, 1.2, 1.3, 1.4, 1.5, 1.75, 2.0];
export const TABLE_3_13_ALPHA_SX: number[] = [0.062, 0.074, 0.084, 0.093, 0.099, 0.104, 0.113, 0.118];
export const TABLE_3_13_ALPHA_SY: number[] = [0.062, 0.061, 0.059, 0.055, 0.051, 0.046, 0.037, 0.029];

// BS 8110-1 Table 3.14 — beta coefficients per edge condition.
// Each entry: [beta_sx_neg[8] | null, beta_sx_pos[8] | null,
//               beta_sy_neg | null, beta_sy_pos | null].
export const TABLE_3_14: Record<string, [(number[] | null), (number[] | null), (number | null), (number | null)]> = {
  "interior": [[0.031, 0.037, 0.042, 0.046, 0.05, 0.053, 0.059, 0.063], [0.024, 0.028, 0.032, 0.035, 0.037, 0.04, 0.044, 0.048], 0.032, 0.024],
  "one_short_edge_discontinuous": [[0.039, 0.044, 0.048, 0.052, 0.055, 0.058, 0.063, 0.067], [0.029, 0.033, 0.036, 0.039, 0.041, 0.043, 0.047, 0.05], 0.037, 0.028],
  "one_long_edge_discontinuous": [[0.039, 0.049, 0.056, 0.062, 0.068, 0.073, 0.082, 0.089], [0.03, 0.036, 0.042, 0.047, 0.051, 0.055, 0.062, 0.067], 0.037, 0.028],
  "two_adjacent_edges_discontinuous": [[0.047, 0.056, 0.063, 0.069, 0.074, 0.078, 0.087, 0.093], [0.036, 0.042, 0.047, 0.051, 0.055, 0.059, 0.065, 0.07], 0.045, 0.034],
  "two_short_edges_discontinuous": [[0.046, 0.05, 0.054, 0.057, 0.06, 0.062, 0.067, 0.07], [0.034, 0.038, 0.04, 0.043, 0.045, 0.047, 0.05, 0.053], null, 0.034],
  "two_long_edges_discontinuous": [null, [0.034, 0.046, 0.056, 0.065, 0.072, 0.078, 0.091, 0.1], 0.045, 0.034],
  "three_edges_discontinuous_one_long_continuous": [[0.057, 0.065, 0.071, 0.076, 0.081, 0.084, 0.092, 0.098], [0.043, 0.048, 0.053, 0.057, 0.06, 0.063, 0.069, 0.074], null, 0.044],
  "three_edges_discontinuous_one_short_continuous": [null, [0.042, 0.054, 0.063, 0.071, 0.078, 0.084, 0.096, 0.105], 0.058, 0.044],
  "four_edges_discontinuous": [null, [0.055, 0.065, 0.074, 0.081, 0.087, 0.092, 0.103, 0.111], null, 0.056],
};

// BS 8110-1 Table 3.15 — shear coefficients beta_v.
// Each entry: [beta_vx continuous[8] | null, beta_vx discontinuous[8] | null,
//               beta_vy continuous | null, beta_vy discontinuous | null].
export const TABLE_3_15: Record<string, [(number[] | null), (number[] | null), (number | null), (number | null)]> = {
  "interior": [[0.33, 0.36, 0.39, 0.41, 0.43, 0.45, 0.48, 0.5], null, 0.33, null],
  "one_short_edge_discontinuous": [[0.36, 0.39, 0.42, 0.44, 0.45, 0.47, 0.5, 0.52], null, 0.36, 0.24],
  "one_long_edge_discontinuous": [[0.36, 0.4, 0.44, 0.47, 0.49, 0.51, 0.55, 0.59], [0.24, 0.27, 0.29, 0.31, 0.32, 0.34, 0.36, 0.38], 0.36, null],
  "two_adjacent_edges_discontinuous": [[0.4, 0.44, 0.47, 0.5, 0.52, 0.54, 0.57, 0.6], [0.26, 0.29, 0.31, 0.33, 0.34, 0.35, 0.38, 0.4], 0.4, 0.26],
  "two_short_edges_discontinuous": [[0.4, 0.43, 0.45, 0.47, 0.48, 0.49, 0.52, 0.54], null, null, 0.26],
  "two_long_edges_discontinuous": [null, [0.26, 0.3, 0.33, 0.36, 0.38, 0.4, 0.44, 0.47], 0.4, null],
  "three_edges_discontinuous_one_long_continuous": [[0.45, 0.48, 0.51, 0.53, 0.55, 0.57, 0.6, 0.63], [0.3, 0.32, 0.34, 0.35, 0.36, 0.37, 0.39, 0.41], null, 0.29],
  "three_edges_discontinuous_one_short_continuous": [null, [0.29, 0.33, 0.36, 0.38, 0.4, 0.42, 0.45, 0.48], 0.45, 0.3],
  "four_edges_discontinuous": [null, [0.33, 0.36, 0.39, 0.41, 0.43, 0.45, 0.48, 0.5], null, 0.33],
};

// BS 8110-1 Table 3.22 — biaxial beta vs N/(b*h*f_cu).
export const TABLE_3_22_POINTS: [number, number][] = [[0.0, 1.0], [0.1, 0.88], [0.2, 0.77], [0.3, 0.65], [0.4, 0.53], [0.5, 0.42], [0.6, 0.3]];

// Deflection support-condition values.
export const DEFLECTION_BS_BASIC_3_9: Record<string, number> = {"simply_supported": 20.0, "one_end_continuous": 26.0, "both_ends_continuous": 26.0, "cantilever": 7.0};
export const DEFLECTION_EC2_K_7_4N: Record<string, number> = {"simply_supported": 1.0, "one_end_continuous": 1.3, "both_ends_continuous": 1.5, "cantilever": 0.4};
export const DEFLECTION_ACI_DIVISOR_7_3_1_1: Record<string, number> = {"simply_supported": 20.0, "one_end_continuous": 24.0, "both_ends_continuous": 28.0, "cantilever": 10.0};

// ACI DDM Tables 8.3.1.1 / 8.10.4.2.
export const DDM_THICK_DIV_8_3_1_1: Record<string, [number, number]> = {"280.0": [33.0, 36.0], "420.0": [30.0, 33.0], "520.0": [28.0, 31.0]};
export const DDM_DIST_END_8_10_4_2: Record<string, number> = {"ext_neg": 0.26, "pos_end": 0.52, "int_neg": 0.7};
export const DDM_DIST_INT_8_10_4_2: Record<string, number> = {"neg_int": 0.65, "pos_int": 0.35};
export const DDM_COL_SHARE_8_10_5_6: Record<string, number> = {"ext_neg": 1.0, "pos_end": 0.6, "int_neg": 0.75, "neg_int": 0.75, "pos_int": 0.6};

// BS 8110-1 Table 3.8 — v_c (N/mm2) at d = 400 mm, no links,
// from the engine's _bs8110_vc. Rows: 100As/(bv*d); columns: f_cu.
export const TABLE_3_8_RHOS: number[] = [0.15, 0.25, 0.5, 0.75, 1.0, 1.5, 2.0, 2.5, 3.0];
export const TABLE_3_8_FCUS: number[] = [25, 30, 35, 40];
export const TABLE_3_8_VC: number[][] = [
    [0.34, 0.36, 0.38, 0.39],
    [0.4, 0.42, 0.45, 0.47],
    [0.5, 0.53, 0.56, 0.59],
    [0.57, 0.61, 0.64, 0.67],
    [0.63, 0.67, 0.71, 0.74],
    [0.72, 0.77, 0.81, 0.85],
    [0.8, 0.85, 0.89, 0.93],
    [0.86, 0.91, 0.96, 1.0],
    [0.91, 0.97, 1.02, 1.07],
  ];

// BS 4449 Table 7 — bar areas (mm2) and mass (kg/m), computed as
// pi*d^2/4 and d^2/162 and checked against the published table.
export const BAR_AREAS: { d: number; area: number; mass: number }[] = [
  { d: 6, area: 28.3, mass: 0.222 },
  { d: 8, area: 50.3, mass: 0.395 },
  { d: 10, area: 78.5, mass: 0.617 },
  { d: 12, area: 113, mass: 0.888 },
  { d: 16, area: 201, mass: 1.58 },
  { d: 20, area: 314, mass: 2.47 },
  { d: 25, area: 491, mass: 3.85 },
  { d: 32, area: 804, mass: 6.31 },
  { d: 40, area: 1257, mass: 9.86 },
  { d: 50, area: 1963, mass: 15.4 },
];
