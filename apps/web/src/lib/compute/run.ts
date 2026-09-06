import "server-only";
import { createHash } from "node:crypto";
import { TRIAXIAL_EXAMPLE } from "@/lib/compute/triaxial-example";
import { BEAM_EXAMPLE } from "@/lib/compute/beam-example";
import { ATTERBERG_EXAMPLE } from "@/lib/compute/atterberg-example";
import { COMPACTION_EXAMPLE } from "@/lib/compute/compaction-example";
import { PARTICLE_SIZE_EXAMPLE } from "@/lib/compute/particle-size-example";
import { DIRECT_SHEAR_EXAMPLE } from "@/lib/compute/direct-shear-example";
import { RC_BEAM_FLEXURE_EXAMPLE } from "@/lib/compute/rc-beam-flexure-example";
import { RC_BEAM_SHEAR_EXAMPLE } from "@/lib/compute/rc-beam-shear-example";
import { MANNING_EXAMPLE } from "@/lib/compute/manning-example";
import { CONCRETE_STRENGTH_EXAMPLE } from "@/lib/compute/concrete-strength-example";
import { FLEXURAL_STRENGTH_EXAMPLE } from "@/lib/compute/flexural-strength-example";
import { COLUMN_BUCKLING_EXAMPLE } from "@/lib/compute/column-buckling-example";
import { RC_COLUMN_EXAMPLE } from "@/lib/compute/rc-column-example";
import { TRAVERSE_BOWDITCH_EXAMPLE } from "@/lib/compute/traverse-bowditch-example";
import { VERTICAL_CURVE_EXAMPLE } from "@/lib/compute/vertical-curve-example";
import { DO_SAG_EXAMPLE } from "@/lib/compute/do-sag-example";
import { HYDRAULIC_JUMP_EXAMPLE } from "@/lib/compute/hydraulic-jump-example";
import { CIRCULAR_CURVE_EXAMPLE } from "@/lib/compute/circular-curve-example";
import { RESULT_META } from "@/lib/compute/result-meta";
import { engineBaseUrl } from "@/lib/compute/engine-url";
import type {
  CalcStep,
  ComputeCheck,
  Parameter,
  PlotSpec,
  ResultValue,
  WorkedExample,
} from "@/lib/compute/types";
import type { Json } from "@/lib/db/database.types";

/**
 * The one place the web tier talks to the deterministic Python compute engine
 * (services/compute, POST /compute/{module_key}) and maps its response into the
 * UI's WorkedExample. If the engine isn't reachable, it falls back to the
 * bundled, hand-verified golden example for that module so the flow always
 * demonstrates real, cross-checkable output.
 *
 * The web tier NEVER computes here — it only forwards inputs and renders/persists
 * what the engine returns (docs/GUARDRAILS.md §4). Adding a module is data, not
 * logic: give it an entry in MODULES below.
 *
 * `runCompute` returns the mapped WorkedExample PLUS the provenance the save
 * path needs — the input hash and engine version — which the render contract
 * (`{source, example}`) alone drops. This is why persistence re-runs compute
 * server-side instead of trusting a value posted from the browser: the server
 * owns the persisted truth.
 */

const FORMULA_LATEX: Record<string, string> = {
  mohr_coulomb_shear: "\\tau_f = c' + \\sigma'\\,\\tan\\varphi'",
  // triaxial CU raw-reduction chain (worked steps ahead of the envelope fit)
  specimen_initial_area: "A_0 = \\dfrac{\\pi D_0^2}{4}",
  axial_strain: "\\varepsilon_a = \\dfrac{\\Delta L}{L_0}",
  corrected_area: "A_c = \\dfrac{A_0}{1 - \\varepsilon_a}",
  deviator_force_proving_ring: "P = R\\,C",
  deviator_stress: "q = \\dfrac{P}{A_c}",
  major_principal_stress: "\\sigma_1 = \\sigma_3 + q",
  effective_stress: "\\sigma' = \\sigma - u",
  beam_statics: "M(x) = R_A x - \\tfrac{1}{2} w x^2 - \\sum P_i \\langle x - a_i\\rangle",
  atterberg_flow_line: "w_L = m\\,\\log_{10}(25) + b",
  plasticity_index: "I_P = w_L - w_P",
  casagrande_classification: "I_{P,A} = 0.73\\,(w_L - 20)",
  liquidity_index: "I_L = \\dfrac{w_n - w_P}{I_P}",
  compaction_dry_density: "\\rho_d = \\dfrac{\\rho}{1 + w/100}",
  bulk_density_mould: "\\rho = \\dfrac{m_2 - m_1}{V}",
  water_content_gravimetric: "w = \\dfrac{m_{tw} - m_{td}}{m_{td} - m_c}\\times 100",
  compaction_curve_fit: "\\rho_d = a\\,w^2 + b\\,w + c",
  optimum_moisture_content: "w_{opt} = -\\dfrac{b}{2a}",
  zero_air_voids: "\\rho_{d,zav} = \\dfrac{G_s\\,\\rho_w}{1 + G_s\\,w_{opt}/100}",
  degree_of_saturation: "S = \\dfrac{w_{opt}\\,G_s}{100\\,e},\\; e = \\dfrac{G_s\\,\\rho_w}{\\rho_{d,max}} - 1",
  psd_percent_passing: "P_j = 100\\,\\dfrac{M - \\sum_{i \\le j} m_i}{M}",
  psd_d_value:
    "\\log_{10} D_n = \\log_{10} s_{lo} + \\dfrac{n - P_{lo}}{P_{hi} - P_{lo}}\\,(\\log_{10} s_{hi} - \\log_{10} s_{lo})",
  uniformity_coefficient: "C_u = \\dfrac{D_{60}}{D_{10}}",
  coefficient_of_curvature: "C_c = \\dfrac{D_{30}^2}{D_{10}\\,D_{60}}",
  psd_fractions: "\\text{gravel}=100-P(2),\\; \\text{sand}=P(2)-P(0.063),\\; \\text{fines}=P(0.063)",
  shear_box_area: "A = L^2",
  normal_stress_from_load: "\\sigma_n = \\dfrac{N}{A}",
  shear_force_proving_ring: "F = R\\,C",
  shear_stress_from_force: "\\tau = \\dfrac{F}{A}",
  coulomb_envelope: "\\tau = c + \\sigma_n\\,\\tan\\varphi",
  friction_angle: "\\varphi = \\arctan(m)",
  cohesion_intercept: "c = b = \\tau\\big|_{\\sigma_n = 0}",
  rc_fcd: "f_{cd} = \\dfrac{\\alpha_{cc}\\,f_{ck}}{\\gamma_c}",
  rc_fyd: "f_{yd} = \\dfrac{f_{yk}}{\\gamma_s}",
  rc_neutral_axis: "x = \\dfrac{A_s\\,f_{yd}}{\\eta\\,f_{cd}\\,b\\,\\lambda}",
  rc_lever_arm: "z = \\min\\!\\left(d - \\tfrac{\\lambda x}{2},\\; 0.95\\,d\\right)",
  rc_moment_resistance: "M_{Rd} = A_s\\,f_{yd}\\,z",
  // rc beam shear (struct.rc_beam_shear) — EC2 variable-strut truss + ACI V_c+V_s
  rcs_lever_arm: "z \\approx 0.9\\,d",
  rcs_nu1: "\\nu_1 = 0.6\\left(1 - \\dfrac{f_{ck}}{250}\\right)",
  rcs_fywd: "f_{ywd} = \\dfrac{f_{ywk}}{\\gamma_s}",
  rcs_vrd_c:
    "V_{Rd,c} = \\left[C_{Rd,c}\\,k\\,(100\\,\\rho_l\\,f_{ck})^{1/3} + 0.15\\,\\sigma_{cp}\\right] b_w\\,d",
  rcs_vrd_s: "V_{Rd,s} = \\dfrac{A_{sw}}{s}\\,z\\,f_{ywd}\\,\\cot\\theta",
  rcs_vrd_max: "V_{Rd,max} = \\dfrac{\\alpha_{cw}\\,b_w\\,z\\,\\nu_1\\,f_{cd}}{\\cot\\theta + \\tan\\theta}",
  rcs_strut_angle: "\\cot\\theta + \\tan\\theta = \\dfrac{\\alpha_{cw}\\,b_w\\,z\\,\\nu_1\\,f_{cd}}{V_{Ed}}",
  rcs_asw_req: "\\dfrac{A_{sw}}{s} = \\dfrac{V_{Ed}}{z\\,f_{ywd}\\,\\cot\\theta}",
  rcs_min_links: "\\left(\\dfrac{A_{sw}}{s}\\right)_{min} = \\dfrac{0.08\\sqrt{f_{ck}}}{f_{ywk}}\\,b_w",
  aci_vc: "V_c = 0.17\\,\\lambda\\sqrt{f'_c}\\,b_w\\,d",
  aci_vs: "V_s = \\dfrac{A_v\\,f_{yt}\\,d}{s}",
  aci_vn: "\\phi V_n = \\phi\\,(V_c + V_s)",
  aci_vs_required: "V_n = \\dfrac{V_u}{\\phi},\\quad V_s = V_n - V_c",
  aci_av_required: "\\dfrac{A_v}{s} = \\dfrac{V_s}{f_{yt}\\,d}",
  aci_min_stirrups:
    "\\left(\\dfrac{A_v}{s}\\right)_{min} = \\max\\!\\left(\\dfrac{0.062\\sqrt{f'_c}}{f_{yt}},\\dfrac{0.35}{f_{yt}}\\right) b_w",
  manning_area: "A = (b + z\\,y)\\,y",
  manning_wetted_perimeter: "P = b + 2y\\sqrt{1 + z^2}",
  manning_hydraulic_radius: "R = \\dfrac{A}{P}",
  manning_velocity: "V = \\dfrac{1}{n}\\,R^{2/3}\\,S^{1/2}",
  manning_discharge: "Q = V\\,A",
  manning_froude: "Fr = \\dfrac{V}{\\sqrt{g\\,A/T}}",
  manning_specific_energy: "E = y + \\dfrac{V^2}{2g}",
  // concrete compressive strength (mat.concrete_strength)
  specimen_area: "A = d^2 \\;\\text{(cube)}\\quad A = \\dfrac{\\pi D^2}{4}\\;\\text{(cylinder)}",
  compressive_strength: "f_{c,i} = \\dfrac{P_i}{A}",
  mean_strength: "f_{cm} = \\dfrac{1}{n}\\sum_{i=1}^{n} f_{c,i}",
  std_dev_strength: "s = \\sqrt{\\dfrac{\\sum (f_{c,i} - f_{cm})^2}{n - 1}}",
  characteristic_strength: "f_{ck} = f_{cm} - k\\,s",
  en206_criterion_mean: "f_{cm} \\ge f_{ck} + \\Delta",
  en206_criterion_individual: "f_{ci,\\min} \\ge f_{ck} - 4",
  // closed-loop traverse adjustment (svy.traverse_bowditch)
  lat_dep: "\\Delta N = L\\cos\\theta,\\quad \\Delta E = L\\sin\\theta",
  misclosure: "e = \\sqrt{\\left(\\textstyle\\sum \\Delta N\\right)^2 + \\left(\\textstyle\\sum \\Delta E\\right)^2}",
  relative_precision: "\\text{precision} = 1 : \\dfrac{P}{e}",
  bowditch_correction:
    "\\delta\\Delta N_i = -e_N\\dfrac{L_i}{P},\\quad \\delta\\Delta E_i = -e_E\\dfrac{L_i}{P}",
  adjusted_coordinates: "E_i = E_{i-1} + \\Delta E_i',\\quad N_i = N_{i-1} + \\Delta N_i'",
  area_shoelace: "A = \\tfrac{1}{2}\\left|\\sum (E_i N_{i+1} - E_{i+1} N_i)\\right|",
  // equal-tangent parabolic vertical curve (trn.vertical_curve)
  grade_difference: "A = \\left| g_2 - g_1 \\right|",
  k_value: "K = \\dfrac{L}{A}",
  bvc_evc:
    "\\text{sta}_{BVC} = \\text{sta}_{PVI} - \\tfrac{L}{2},\\; \\text{sta}_{EVC} = \\text{sta}_{PVI} + \\tfrac{L}{2}",
  vertical_curve_elevation: "y(x) = y_{BVC} + g_1\\,x + \\dfrac{g_2 - g_1}{2L}\\,x^{2}",
  turning_point: "x_t = \\dfrac{-g_1\\,L}{g_2 - g_1}",
  // Streeter–Phelps dissolved-oxygen sag (env.do_sag)
  do_deficit:
    "D(t) = \\dfrac{k_d L_0}{k_r - k_d}\\left(e^{-k_d t} - e^{-k_r t}\\right) + D_0\\,e^{-k_r t}",
  critical_time:
    "t_c = \\dfrac{1}{k_r - k_d}\\,\\ln\\!\\left[\\dfrac{k_r}{k_d}\\left(1 - \\dfrac{D_0\\,(k_r - k_d)}{k_d\\,L_0}\\right)\\right]",
  critical_deficit: "D_c = \\dfrac{k_d}{k_r}\\,L_0\\,e^{-k_d t_c}",
  do_minimum: "DO_{min} = DO_{sat} - D_c",
  critical_distance: "x_c = u\\,t_c",
  // hydraulic jump in a rectangular channel (hyd.hydraulic_jump)
  jump_velocity: "V = \\dfrac{q}{y}",
  jump_froude: "Fr = \\dfrac{V}{\\sqrt{g\\,y}}",
  sequent_depth: "y_2 = \\dfrac{y_1}{2}\\left(\\sqrt{1 + 8\\,Fr_1^{2}} - 1\\right)",
  specific_energy: "E = y + \\dfrac{V^{2}}{2g}",
  energy_loss: "\\Delta E = \\dfrac{(y_2 - y_1)^{3}}{4\\,y_1\\,y_2}",
  critical_depth: "y_c = \\left(\\dfrac{q^{2}}{g}\\right)^{1/3},\\quad E_{\\min} = \\tfrac{3}{2}\\,y_c",
  jump_classification: "\\text{type}(Fr_1),\\quad h_j = y_2 - y_1,\\quad \\eta = \\dfrac{E_2}{E_1}",
  // simple circular horizontal curve, deflection-angle setting-out (svy.circular_curve)
  curve_tangent: "T = R\\,\\tan\\dfrac{\\Delta}{2}",
  curve_arc_length: "L = R\\,\\Delta_{\\text{rad}} = \\dfrac{\\pi R\\,\\Delta}{180}",
  curve_long_chord: "C = 2R\\,\\sin\\dfrac{\\Delta}{2}",
  curve_external: "E = R\\left(\\sec\\dfrac{\\Delta}{2} - 1\\right)",
  curve_mid_ordinate: "M = R\\left(1 - \\cos\\dfrac{\\Delta}{2}\\right)",
  curve_degree: "D = \\dfrac{5729.578}{R}",
  curve_chainages:
    "\\text{ch}_{PC} = \\text{ch}_{PI} - T,\\quad \\text{ch}_{PT} = \\text{ch}_{PC} + L",
  curve_deflection: "\\delta_i = \\dfrac{l_i}{L}\\cdot\\dfrac{\\Delta}{2}",
  // column buckling (struct.column_buckling) — Euler critical load + code resistance
  effective_length: "L_e = K\\,L",
  radius_of_gyration: "r = \\sqrt{I/A}",
  slenderness: "\\lambda = L_e/r",
  critical_load: "P_{cr} = \\dfrac{\\pi^2\\,E\\,I}{L_e^2}",
  critical_stress: "\\sigma_{cr} = \\dfrac{\\pi^2 E}{\\lambda^2}",
  ec3_lambda_bar: "\\bar{\\lambda} = \\sqrt{\\dfrac{A\\,f_y}{N_{cr}}}",
  ec3_nbrd: "N_{b,Rd} = \\dfrac{\\chi\\,A\\,f_y}{\\gamma_{M1}}",
  aisc_fcr: "F_{cr} = \\left[0.658^{\\,F_y/F_e}\\right]F_y",
  aisc_phi_pn: "\\phi_c P_n = 0.90\\,F_{cr}\\,A_g",
  // rc column N–M interaction (struct.rc_column) — strain-compatibility envelope
  rc_col_fcd: "f_{cd} = \\dfrac{\\alpha_{cc}\\,f_{ck}}{\\gamma_c},\\quad f_{yd} = \\dfrac{f_{yk}}{\\gamma_s}",
  aci_beta1: "\\beta_1 = 0.85 - 0.05\\,\\dfrac{f'_c - 28}{7}\\;(0.65 \\le \\beta_1 \\le 0.85)",
  rc_col_section:
    "N = F_c + \\sum A_{si}(f_{si} - \\sigma),\\quad M = F_c\\,z_c + \\sum A_{si}(f_{si}-\\sigma)\\,z_i",
  rc_col_squash: "N_0 = \\sigma\\,(A_g - A_{st}) + f_{yd}\\,A_{st}",
  rc_col_balanced:
    "c_{bal} = \\dfrac{\\varepsilon_{cu}}{\\varepsilon_{cu} + \\varepsilon_{yd}}\\,d",
  rc_col_pure_bending: "M_0 = M\\big|_{N = 0}",
  rc_col_capacity: "M_{Rd} = M(c)\\big|_{N(c) = N_{Ed}}",
  rc_col_utilization: "U = \\dfrac{M_{Ed}}{M_{Rd}\\;\\text{at}\\;N_{Ed}}",
  rc_col_interaction: "\\text{envelope } (N, M) \\text{ over neutral-axis depth } c",
};

const deg = (u?: string | null) => (u === "deg" ? "°" : (u ?? null));

type EngineResult = { key: string; symbol?: string; value: number; unit: string; classification?: string };
type EngineParam = { symbol: string; name: string; value?: string | number | null; unit?: string | null; role?: string; note?: string | null };
type EnginePlot = Record<string, unknown> & { kind?: string };

type EngineResponse = {
  status: string;
  results: EngineResult[];
  parameters?: EngineParam[];
  assumptions: string[];
  steps: {
    label: string;
    expression: string;
    substituted?: string;
    value?: number | null;
    unit?: string | null;
    formula_id?: string | null;
    citation?: string | null;
    note?: string | null;
  }[];
  plots?: EnginePlot[];
  checks: { name: string; passed: boolean; detail: string }[];
  provenance: {
    input_hash: string;
    module_key: string;
    module_version: string;
    engine_version: string;
    formula_id: string | null;
    standard_citation: string | null;
  };
};

/** Engine parameters carry the nomenclature straight through (unit normalised). */
function mapParameters(e: EngineResponse): Parameter[] | undefined {
  if (!Array.isArray(e.parameters)) return undefined;
  return e.parameters.map((p) => ({
    symbol: p.symbol,
    name: p.name,
    value: p.value ?? null,
    unit: deg(p.unit),
    role: p.role === "given" ? "given" : "derived",
    note: p.note ?? null,
  }));
}

/** The engine emits plots[] (snake_case); the UI renders one plot (camelCase). */
function mapPlot(e: EngineResponse): PlotSpec | null {
  const p = Array.isArray(e.plots) ? e.plots[0] : null;
  if (!p) return null;
  if (p.kind === "mohr_circles") {
    const hasTotal = Array.isArray(p.total_circles);
    return {
      kind: "mohr_circles",
      unit: p.unit as string,
      circles: p.circles as { sigma3: number; sigma1: number; label?: string }[],
      phi: p.phi as number,
      cohesion: p.cohesion as number,
      ...(hasTotal
        ? {
            totalCircles: p.total_circles as { sigma3: number; sigma1: number; label?: string }[],
            phiTotal: p.phi_total as number,
            cohesionTotal: p.cohesion_total as number,
          }
        : {}),
      primaryLabel: (p.primary_label as string) ?? undefined,
      secondaryLabel: (p.secondary_label as string) ?? undefined,
    };
  }
  if (p.kind === "beam_diagram") {
    return {
      kind: "beam_diagram",
      length: p.length as number,
      lengthUnit: p.length_unit as string,
      forceUnit: p.force_unit as string,
      momentUnit: p.moment_unit as string,
      supports: p.supports as { position: number; kind: "pin" | "roller" | "fixed" }[],
      pointLoads: p.point_loads as { position: number; magnitude: number }[],
      distributedLoads:
        (p.distributed_loads as
          | { start: number; end: number; w_start: number; w_end: number }[]
          | undefined)?.map((b) => ({
          start: b.start,
          end: b.end,
          wStart: b.w_start,
          wEnd: b.w_end,
        })) ?? [],
      udl: (p.udl as { w: number; from: number; to: number } | null) ?? null,
      appliedMoments:
        (p.applied_moments as { position: number; magnitude: number }[] | undefined) ?? [],
      reactions: p.reactions as {
        position: number;
        value: number;
        label: string;
        moment?: number | null;
      }[],
      shear: p.shear as { x: number; v: number }[],
      moment: p.moment as { x: number; m: number }[],
      maxMoment: p.max_moment as { x: number; m: number },
      maxHogging: (p.max_hogging as { x: number; m: number } | null) ?? null,
      contraflexure: (p.contraflexure as number[] | undefined) ?? [],
      deflection: (p.deflection as { x: number; y: number }[] | undefined) ?? [],
      maxDeflection: (p.max_deflection as { x: number; y: number } | null) ?? null,
      deflectionUnit: (p.deflection_unit as string) ?? "mm",
    };
  }
  if (p.kind === "plasticity_chart") {
    const aLine = p.a_line as { slope: number; ll0: number };
    const uLine = p.u_line as { slope: number; ll0: number };
    return {
      kind: "plasticity_chart",
      unit: p.unit as string,
      point: p.point as { ll: number; pi: number },
      classification: p.classification as string,
      description: (p.description as string) ?? "",
      aLine,
      uLine,
      flow: p.flow as {
        points: { blows: number; water: number }[];
        fit: { slope: number; intercept: number };
        ll: number;
      },
    };
  }
  if (p.kind === "compaction_curve") {
    const pts = (p.points as { water: number; dry_density: number }[]) ?? [];
    const zav = p.zav as { gs: number; water_density: number };
    return {
      kind: "compaction_curve",
      unit: p.unit as string,
      points: pts.map((q) => ({ water: q.water, dryDensity: q.dry_density })),
      fit: p.fit as { a: number; b: number; c: number },
      peak: p.peak as { omc: number; mdd: number },
      zav: { gs: zav.gs, waterDensity: zav.water_density },
    };
  }
  if (p.kind === "grading_curve") {
    const dv = (p.d_values as { d10: number | null; d30: number | null; d60: number | null }) ?? {
      d10: null,
      d30: null,
      d60: null,
    };
    const fr = (p.fractions as { gravel: number; sand: number; fines: number }) ?? {
      gravel: 0,
      sand: 0,
      fines: 0,
    };
    const bnd = (p.boundaries as { fines: number; sand_gravel: number }) ?? { fines: 0.063, sand_gravel: 2.0 };
    return {
      kind: "grading_curve",
      unit: p.unit as string,
      points: (p.points as { size: number; passing: number }[]) ?? [],
      dValues: { d10: dv.d10, d30: dv.d30, d60: dv.d60 },
      fractions: { gravel: fr.gravel, sand: fr.sand, fines: fr.fines },
      boundaries: { fines: bnd.fines, sandGravel: bnd.sand_gravel },
    };
  }
  if (p.kind === "shear_envelope") {
    const fit = (p.fit as { slope: number; intercept: number }) ?? { slope: 0, intercept: 0 };
    return {
      kind: "shear_envelope",
      unit: p.unit as string,
      points: (p.points as { sigma: number; tau: number }[]) ?? [],
      fit: { slope: fit.slope, intercept: fit.intercept },
    };
  }
  if (p.kind === "rc_section") {
    return {
      kind: "rc_section",
      shape: (p.shape as string) ?? "rectangular",
      code: (p.code as string) ?? "EC2",
      mode: (p.mode as string) ?? "moment",
      b: p.b as number,
      d: p.d as number,
      bf: (p.bf as number | null) ?? null,
      hf: (p.hf as number | null) ?? null,
      bw: (p.bw as number | null) ?? null,
      x: p.x as number,
      lambdaX: p.lambda_x as number,
      z: p.z as number,
      dPrime: (p.d_prime as number | null) ?? null,
      AsPrime: (p.As_prime as number | null) ?? null,
      fcd: p.fcd as number,
      etaFcd: p.eta_fcd as number,
      Fc: p.Fc as number,
      Fs: p.Fs as number,
      Fsc: (p.Fsc as number | null) ?? null,
      phi: (p.phi as number | null) ?? null,
      epsCu: p.eps_cu as number,
      epsS: p.eps_s as number,
      epsYd: p.eps_yd as number,
      lengthUnit: p.length_unit as string,
      stressUnit: p.stress_unit as string,
      forceUnit: p.force_unit as string,
    };
  }
  if (p.kind === "shear_truss") {
    return {
      kind: "shear_truss",
      code: (p.code as string) ?? "EC2",
      shape: (p.shape as string) ?? "rectangular",
      bw: p.bw as number,
      d: p.d as number,
      z: p.z as number,
      thetaDeg: (p.theta_deg as number | null) ?? null,
      VRd: (p.V_Rd as number | null) ?? null,
      VEd: (p.V_Ed as number | null) ?? null,
      aswS: (p.asw_s as number | null) ?? null,
      mode: (p.mode as string) ?? "capacity",
      lengthUnit: (p.length_unit as string) ?? "mm",
      forceUnit: (p.force_unit as string) ?? "kN",
    };
  }
  if (p.kind === "channel_section") {
    return {
      kind: "channel_section",
      shape: (p.shape as string) ?? "trapezoidal",
      b: p.b as number,
      y: p.y as number,
      sideSlope: p.side_slope as number,
      diameter: (p.diameter as number | null) ?? undefined,
      topWidth: p.top_width as number,
      area: p.area as number,
      wettedPerimeter: p.wetted_perimeter as number,
      hydraulicRadius: p.hydraulic_radius as number,
      froude: p.froude as number,
      regime: p.regime as string,
      lengthUnit: p.length_unit as string,
    };
  }
  if (p.kind === "concrete_strength") {
    return {
      kind: "concrete_strength",
      unit: p.unit as string,
      bars: (p.bars as { label: string; strength: number }[]) ?? [],
      mean: p.mean as number,
      characteristic: (p.characteristic as number | null) ?? null,
      target: (p.target as number | null) ?? null,
    };
  }
  if (p.kind === "traverse") {
    return {
      kind: "traverse",
      unit: p.unit as string,
      adjusted: (p.adjusted as { e: number; n: number; label: string }[]) ?? [],
      raw: (p.raw as { e: number; n: number }[]) ?? [],
      start: (p.start as { e: number; n: number }) ?? { e: 0, n: 0 },
      misclosure: p.misclosure as number,
    };
  }
  if (p.kind === "vertical_curve") {
    const pt = (o: unknown) => (o as { station: number; elevation: number }) ?? { station: 0, elevation: 0 };
    const turn = (p.turning as { station: number; elevation: number; interior: boolean }) ?? {
      station: 0,
      elevation: 0,
      interior: false,
    };
    return {
      kind: "vertical_curve",
      curveType: p.curve_type as string,
      stationUnit: p.station_unit as string,
      elevationUnit: p.elevation_unit as string,
      g1: p.g1 as number,
      g2: p.g2 as number,
      bvc: pt(p.bvc),
      pvi: pt(p.pvi),
      evc: pt(p.evc),
      turning: { station: turn.station, elevation: turn.elevation, interior: turn.interior },
      profile: (p.profile as { station: number; elevation: number }[]) ?? [],
    };
  }
  if (p.kind === "do_sag") {
    const zero = { t: 0, do: 0 };
    const init = (p.initial as { t: number; do: number }) ?? zero;
    const crit = (p.critical as { t: number; do: number; deficit: number }) ?? { ...zero, deficit: 0 };
    return {
      kind: "do_sag",
      timeUnit: (p.time_unit as string) ?? "day",
      doUnit: (p.do_unit as string) ?? "mg/L",
      doSat: p.do_sat as number,
      initial: { t: init.t, do: init.do },
      critical: { t: crit.t, do: crit.do, deficit: crit.deficit },
      velocity: (p.velocity as number | null) ?? null,
      distanceUnit: (p.distance_unit as string) ?? "km",
      criticalDistance: (p.critical_distance as number | null) ?? null,
      profile: (p.profile as { t: number; do: number }[]) ?? [],
    };
  }
  if (p.kind === "hydraulic_jump") {
    const side = (o: unknown) =>
      (o as { depth: number; energy: number; froude: number; label: string }) ?? {
        depth: 0,
        energy: 0,
        froude: 0,
        label: "",
      };
    const crit = (p.critical as { depth: number; energy: number }) ?? { depth: 0, energy: 0 };
    return {
      kind: "hydraulic_jump",
      depthUnit: (p.depth_unit as string) ?? "m",
      energyUnit: (p.energy_unit as string) ?? "m",
      discharge: p.discharge as number,
      critical: { depth: crit.depth, energy: crit.energy },
      upstream: side(p.upstream),
      downstream: side(p.downstream),
      energyLoss: p.energy_loss as number,
      jumpType: (p.jump_type as string) ?? "",
      curve: (p.curve as { depth: number; energy: number }[]) ?? [],
    };
  }
  if (p.kind === "circular_curve") {
    const pt3 = (o: unknown) => (o as { x: number; y: number; station?: number }) ?? { x: 0, y: 0 };
    return {
      kind: "circular_curve",
      lengthUnit: (p.length_unit as string) ?? "m",
      radius: p.radius as number,
      deflectionAngle: p.deflection_angle as number,
      center: (p.center as { x: number; y: number }) ?? { x: 0, y: 0 },
      pc: pt3(p.pc) as { x: number; y: number; station: number },
      pt: pt3(p.pt) as { x: number; y: number; station: number },
      pi: pt3(p.pi) as { x: number; y: number; station: number },
      mc: pt3(p.mc) as { x: number; y: number; station: number },
      chordMid: (p.chord_mid as { x: number; y: number }) ?? { x: 0, y: 0 },
      arc: (p.arc as { x: number; y: number }[]) ?? [],
      pegs: ((p.pegs as Record<string, unknown>[]) ?? []).map((g) => ({
        station: g.station as number,
        arc: g.arc as number,
        deflection: g.deflection as number,
        deflectionDms: g.deflection_dms as string,
        chord: g.chord as number,
        x: g.x as number,
        y: g.y as number,
        kind: g.kind as string,
      })),
      external: p.external as number,
      midOrdinate: p.mid_ordinate as number,
    };
  }
  if (p.kind === "column_curve") {
    // The engine already emits this plot in camelCase (eulerCurve/codeCurve/…).
    return {
      kind: "column_curve",
      title: (p.title as string) ?? "",
      curve: (p.curve as "euler" | "ec3" | "aisc") ?? "euler",
      normalized: Boolean(p.normalized),
      xLabel: (p.xLabel as string) ?? "",
      yLabel: (p.yLabel as string) ?? "",
      eulerCurve: (p.eulerCurve as { x: number; y: number }[]) ?? [],
      codeCurve: (p.codeCurve as { x: number; y: number }[] | null) ?? null,
      yieldCut: (p.yieldCut as number | null) ?? null,
      marker: p.marker as { x: number; y: number; label: string },
      shape: (p.shape as string) ?? undefined,
      diameter: (p.diameter as number | null) ?? undefined,
    };
  }
  if (p.kind === "rc_interaction") {
    const anc = (p.anchors as Record<string, { M: number; N: number }>) ?? {};
    return {
      kind: "rc_interaction",
      code: (p.code as string) ?? "EC2",
      shape: (p.shape as string) ?? "rectangular",
      mode: (p.mode as string) ?? "moment",
      b: (p.b as number | null) ?? null,
      h: (p.h as number | null) ?? null,
      D: (p.D as number | null) ?? null,
      curve: (p.curve as { M: number; N: number }[]) ?? [],
      anchors: {
        squash: anc.squash ?? { M: 0, N: 0 },
        squashNominal: anc.squash_nominal ?? anc.squash ?? { M: 0, N: 0 },
        balanced: anc.balanced ?? { M: 0, N: 0 },
        pureBending: anc.pure_bending ?? { M: 0, N: 0 },
        pureTension: anc.pure_tension ?? { M: 0, N: 0 },
      },
      marker: p.marker as { M: number; N: number; label: string },
      momentUnit: (p.moment_unit as string) ?? "kN·m",
      axialUnit: (p.axial_unit as string) ?? "kN",
    };
  }
  return null;
}

function mapEngine(
  e: EngineResponse,
  title: string,
  summary: string,
  inputs: { label: string; value: string }[],
): WorkedExample {
  const results: ResultValue[] = e.results.map((r) => ({
    key: r.key,
    symbol: r.symbol ?? RESULT_META[r.key]?.symbol ?? r.key,
    label: RESULT_META[r.key]?.label ?? r.symbol ?? r.key,
    value: r.value,
    unit: r.unit === "deg" ? "°" : r.unit,
    classification: (r.classification as ResultValue["classification"]) ?? "result",
  }));
  const steps: CalcStep[] = e.steps.map((s) => ({
    label: s.label,
    expression: s.expression,
    substituted: s.substituted ?? undefined,
    value: s.value ?? null,
    unit: s.unit ?? null,
    citation: s.citation ?? null,
    formulaId: s.formula_id ?? null,
    note: s.note ?? null,
  }));
  const checks: ComputeCheck[] = e.checks.map((c) => ({
    name: c.name,
    passed: c.passed,
    detail: c.detail,
  }));
  return {
    title,
    summary,
    status: (e.status as WorkedExample["status"]) ?? "ok",
    inputs,
    parameters: mapParameters(e),
    results,
    assumptions: e.assumptions,
    steps,
    plot: mapPlot(e),
    checks,
    provenance: {
      moduleKey: e.provenance.module_key,
      moduleVersion: e.provenance.module_version,
      formulaId: e.provenance.formula_id ?? "",
      formulaLatex: FORMULA_LATEX[e.provenance.formula_id ?? ""] ?? "",
      standard: e.provenance.standard_citation ?? "",
    },
  };
}

// ── Module registry (data, not logic) ───────────────────────────────────────

/** Human-readable echo of any flexural rigidity the user gave the beam (for the
 * result's Inputs header). Empty when none is supplied — the beam then reports
 * statics only, no deflection. */
function beamStiffnessSummary(b: ComputeBody): { label: string; value: string }[] {
  const rows: { label: string; value: string }[] = [];
  if (b.beamEI != null && Number(b.beamEI) > 0) {
    rows.push({ label: "Flexural rigidity EI", value: `${b.beamEI} kN·m²` });
  }
  if (b.beamE != null && Number(b.beamE) > 0) {
    rows.push({ label: "Young's modulus E", value: `${b.beamE} GPa` });
  }
  if (b.beamSecondMoment != null && Number(b.beamSecondMoment) > 0) {
    rows.push({ label: "Second moment of area I", value: `${b.beamSecondMoment} m⁴` });
  }
  const sec = b.beamSection ?? null;
  if (sec != null) {
    const shape = sec.shape === "circular" ? "circular" : "rectangular";
    const dims =
      sec.shape === "circular"
        ? `d = ${sec.d ?? "?"} m`
        : `b = ${sec.b ?? "?"} m × h = ${sec.h ?? "?"} m`;
    rows.push({ label: `Section (${shape})`, value: dims });
  }
  return rows;
}

export type BeamLoad = { magnitude: number; position: number };
/** A beam support: pin/roller carry a vertical reaction, fixed also a moment. */
export type BeamSupport = { position: number; kind: "pin" | "roller" | "fixed" };
/** A distributed-load band: uniform when wEnd is null/omitted, else trapezoidal. */
export type BeamBand = { start: number; end: number; wStart: number; wEnd?: number | null };
/** A concentrated applied couple (CCW +). */
export type BeamMoment = { magnitude: number; position: number };
/** One moisture determination as the three masses a bench records. */
export type MoistureSpecimen = { tinMass: number; tinWetMass: number; tinDryMass: number };
/** A Casagrande-cup point: blow count plus its raw tin weighings. */
export type LiquidLimitTrial = { blows: number; tinMass: number; tinWetMass: number; tinDryMass: number };
export type CompactionTrial = {
  mouldSoilMass: number;
  tinMass: number;
  tinWetMass: number;
  tinDryMass: number;
};
export type SieveReading = { size: number; retained: number };
export type ShearSpecimen = { normalLoad: number; shearRingReading: number };
/** One traverse leg as surveyed: whole-circle bearing (deg) + horizontal length. */
export type TraverseLegInput = { bearing: number; length: number };
/** One CU triaxial specimen as raw bench readings (σ₃, R, ΔL, u). */
export type TriaxialSpecimen = {
  cellPressure: number;
  ringReading: number;
  axialDeformation: number;
  porePressure: number;
};
export type ComputeBody = {
  module?: string;
  // triaxial (CU with pore pressure) — RAW readings; the engine derives the area
  // correction, deviator/principal/effective stresses and BOTH failure envelopes.
  // (proving-ring calibration C is the shared `provingRing` field below.)
  initialDiameter?: number;
  initialLength?: number;
  specimens?: TriaxialSpecimen[];
  // beam (general determinate: any supports + partial/trapezoidal loads + couples)
  span?: number;
  udl?: number | null;
  pointLoads?: BeamLoad[];
  supports?: BeamSupport[];
  distributedLoads?: BeamBand[];
  appliedMoments?: BeamMoment[];
  // beam flexural rigidity EI (optional; enables the deflected shape δ(x)). Give
  // it any one way: EI directly, E + I, or E + a section shape (I is derived and
  // shown as a worked step). Units: E in GPa, I in m⁴, EI in kN·m².
  beamE?: number | null;
  beamSecondMoment?: number | null;
  beamEI?: number | null;
  beamSection?: {
    shape: "rectangular" | "circular";
    b?: number | null;
    h?: number | null;
    d?: number | null;
  } | null;
  // atterberg (raw tin weighings; the engine derives every water content)
  llTrials?: LiquidLimitTrial[];
  plTrials?: MoistureSpecimen[];
  naturalSpecimen?: MoistureSpecimen | null;
  // compaction (raw bench weighings; the engine derives ρ, w, ρd)
  mouldMass?: number;
  mouldVolume?: number;
  compTrials?: CompactionTrial[];
  specificGravity?: number;
  waterDensity?: number;
  // particle size
  sieves?: SieveReading[];
  panMass?: number | null;
  finesBoundary?: number;
  sandGravelBoundary?: number;
  // direct shear — raw bench readings; the engine reduces them to (σₙ, τ)
  boxSide?: number;
  provingRing?: number;
  shearSpecimens?: ShearSpecimen[];
  // rc beam flexure — any section (rect / T / L), either code (EC2 / ACI),
  // solving for capacity (moment) or required steel (steel = design)
  b?: number;
  d?: number;
  As?: number;
  fck?: number;
  fyk?: number;
  alphaCc?: number;
  gammaC?: number;
  gammaS?: number;
  rcCode?: string; // "EC2" | "ACI"
  rcShape?: string; // "rectangular" | "T" | "L"
  rcSolveFor?: string; // "moment" (analysis) | "steel" (design)
  rcBf?: number; // effective flange width (T/L)
  rcHf?: number; // flange thickness (T/L)
  rcBw?: number; // web width (T/L)
  rcAsPrime?: number; // compression steel A_s' (doubly-reinforced)
  rcDPrime?: number; // depth to compression steel d'
  rcMEd?: number; // design moment M_Ed (design mode)
  // rc beam shear — any section (rect / T / L web-governed), either code
  // (EC2 variable-strut / ACI V_c+V_s), solving for capacity (links → V_Rd)
  // or required links (V_Ed → A_sw/s).
  rsCode?: string; // "EC2" | "ACI"
  rsShape?: string; // "rectangular" | "T" | "L"
  rsSolveFor?: string; // "capacity" (analysis) | "links" (design)
  rsD?: number; // effective depth d (shear-specific; falls back to shared d)
  rsBw?: number; // web width b_w (T/L)
  rsAsw?: number; // link area per set A_sw (capacity)
  rsS?: number; // link spacing s (capacity)
  rsTheta?: number | null; // strut inclination θ (EC2 capacity; optional)
  rsVEd?: number; // design shear demand V_Ed (design)
  rsAsl?: number | null; // longitudinal tension steel A_sl (optional V_Rd,c)
  rsNEd?: number | null; // axial force N_Ed (optional σ_cp)
  rsGammaC?: number; // EC2 partial factor γ_c
  rsGammaS?: number; // EC2 partial factor γ_s
  rsAlphaCc?: number; // EC2 α_cc
  rsAlphaCw?: number; // EC2 α_cw
  // manning open channel — any section, solve for any single unknown
  channelShape?: string; // "trapezoidal" | "rectangular" | "triangular" | "circular"
  channelDiameter?: number; // pipe diameter D (circular only)
  solveFor?: string; // "Q" | "normal_depth" | "slope" | "roughness"
  targetQ?: number; // target discharge (when not solving for Q)
  channelWidth?: number;
  flowDepth?: number;
  sideSlope?: number;
  roughness?: number;
  bedSlope?: number;
  // concrete compressive strength (mat.concrete_strength) — raw failure loads;
  // the engine reduces them to strengths, forms the statistics and checks EN 206.
  specimenType?: string;
  concreteSpecimens?: { failureLoad: number }[];
  specifiedStrength?: number | null;
  fractileK?: number;
  // concrete flexural strength (mat.flexural_strength) — raw prism failure loads;
  // the engine reduces them to a modulus of rupture, forms the statistics and
  // the characteristic value, and checks any specified minimum.
  flexLoading?: string;
  flexSpan?: number;
  flexWidth?: number;
  flexDepth?: number;
  flexSpecimens?: { failureLoad: number }[];
  flexSpecifiedStrength?: number | null;
  flexFractileK?: number;
  // column buckling (struct.column_buckling) — generalised: any section (custom
  // I/A or a real rectangle/solid/hollow circle), Euler | EC3 | AISC resistance,
  // and solving for the capacity at a length OR the longest length for a target.
  colE?: number;
  colI?: number;
  colA?: number;
  colL?: number;
  colEndCondition?: string;
  colYieldStrength?: number | null;
  colMethod?: string; // "euler" | "ec3" | "aisc"
  colShape?: string; // "custom" | "rectangular" | "solid_circular" | "hollow_circular"
  colSolveFor?: string; // "capacity" | "max_length"
  colBucklingCurve?: string; // EC3 curve "a0" | "a" | "b" | "c" | "d"
  colGammaM1?: number; // EC3 partial factor γ_M1
  colB?: number; // rectangle width b
  colH?: number; // rectangle depth h
  colD?: number; // outer diameter D (circular)
  colT?: number; // wall thickness t (hollow circular)
  colAxialLoad?: number | null; // applied N_Ed / P_u (kN) — optional utilisation check
  colTargetLoad?: number | null; // target load (kN) — required for max_length
  // RC column N–M interaction (struct.rc_column) — any section, EC2/ACI, solve
  // for moment capacity at a given axial load or check a demand pair. The engine
  // builds the interaction diagram from strain compatibility and reports anchors.
  rcolCode?: string; // "EC2" | "ACI"
  rcolShape?: string; // "rectangular" | "circular"
  rcolSolveFor?: string; // "moment" | "check"
  rcolB?: number; // rectangular width b (mm)
  rcolH?: number; // rectangular depth h (mm)
  rcolD?: number; // circular diameter D (mm)
  rcolCover?: number; // cover to bar centroid (mm)
  rcolAs1?: number; // tension-face steel A_s1 (mm²) — rectangular
  rcolAs2?: number | null; // compression-face steel A_s2 (mm²) — rectangular, defaults to As1
  rcolNBars?: number; // number of bars on the ring — circular
  rcolAsTotal?: number; // total longitudinal steel A_s,tot (mm²) — circular
  rcolNEd?: number | null; // factored axial load N_Ed / P_u (kN, + compression)
  rcolMEd?: number | null; // factored moment M_Ed / M_u (kN·m) — required for check
  // closed-loop traverse (svy.traverse_bowditch) — legs as surveyed; the engine
  // derives latitudes/departures, misclosure, Bowditch corrections, adjusted
  // coordinates and the enclosed area.
  legs?: TraverseLegInput[];
  startEasting?: number;
  startNorthing?: number;
  lengthUnit?: string;
  // vertical curve (trn.vertical_curve) — scalar geometry of an equal-tangent
  // parabola; the engine derives A, K, BVC/EVC, the profile and the turning point.
  g1?: number;
  g2?: number;
  curveLength?: number;
  pviStation?: number;
  pviElevation?: number;
  // dissolved-oxygen sag (env.do_sag) — scalar reach parameters; the engine
  // derives the deficit profile, critical time/deficit, minimum DO and distance.
  l0?: number;
  d0?: number;
  kd?: number;
  kr?: number;
  doSat?: number;
  velocity?: number | null;
  // hydraulic jump (hyd.hydraulic_jump) — scalar approach flow; the engine
  // derives the sequent depth, energy loss, Froude numbers and critical depth.
  y1?: number;
  q?: number;
  g?: number;
  // circular curve setting-out (svy.circular_curve) — scalar curve geometry; the
  // engine derives T, L, C, E, M, D, the tangent-point chainages and the full
  // deflection-angle setting-out schedule.
  deflectionAngle?: number;
  radius?: number;
  piStation?: number;
  pegInterval?: number;
  standard?: string;
};

type ModuleSpec = {
  engineKey: string;
  /** analyses.domain (NOT NULL) — the discipline this module belongs to. */
  domain: string;
  fallback: WorkedExample;
  defaultStandard: string;
  /** Build the engine `inputs` payload; return null if inputs are insufficient. */
  buildInputs: (b: ComputeBody) => Record<string, unknown> | null;
  /** Human-readable echo of the inputs for the result header. */
  inputsSummary: (b: ComputeBody) => { label: string; value: string }[];
};

const MODULES: Record<string, ModuleSpec> = {
  "geotech.triaxial": {
    engineKey: "geotech.triaxial",
    domain: "geotechnical",
    fallback: TRIAXIAL_EXAMPLE,
    defaultStandard: TRIAXIAL_EXAMPLE.provenance.standard,
    buildInputs: (b) => {
      const diameter = Number(b.initialDiameter);
      const length = Number(b.initialLength);
      const ring = Number(b.provingRing);
      // Specimen geometry + ring calibration are required to reduce the readings.
      if (!(diameter > 0 && length > 0 && ring > 0)) return null;
      const specimens = (Array.isArray(b.specimens) ? b.specimens : []).filter(
        (s) => Number(s.cellPressure) > 0,
      );
      if (specimens.length < 2) return null; // need ≥2 specimens to fit an envelope
      return {
        initial_diameter: diameter,
        initial_length: length,
        proving_ring: ring,
        specimens: specimens.map((s) => ({
          cell_pressure: Number(s.cellPressure),
          ring_reading: Number(s.ringReading) || 0,
          axial_deformation: Number(s.axialDeformation) || 0,
          pore_pressure: Number(s.porePressure) || 0,
        })),
      };
    },
    inputsSummary: (b) => {
      const specimens = Array.isArray(b.specimens) ? b.specimens : [];
      return [
        {
          label: "Specimen — initial Ø / length",
          value: `D₀ = ${b.initialDiameter ?? "?"} mm · L₀ = ${b.initialLength ?? "?"} mm`,
        },
        { label: "Proving-ring calibration C", value: `${b.provingRing ?? "?"} N/div` },
        ...specimens.map((s, i) => ({
          label: `Specimen ${i + 1} — σ₃ / R / ΔL / u`,
          value: `σ₃ ${s.cellPressure} kPa · R ${s.ringReading} div · ΔL ${s.axialDeformation} mm · u ${s.porePressure} kPa`,
        })),
      ];
    },
  },
  "struct.beam_simply_supported": {
    engineKey: "struct.beam_simply_supported",
    domain: "structural",
    fallback: BEAM_EXAMPLE,
    defaultStandard: BEAM_EXAMPLE.provenance.standard,
    buildInputs: (b) => {
      const span = Number(b.span);
      const loads = Array.isArray(b.pointLoads) ? b.pointLoads : [];
      const bands = Array.isArray(b.distributedLoads) ? b.distributedLoads : [];
      const moments = Array.isArray(b.appliedMoments) ? b.appliedMoments : [];
      const supports = Array.isArray(b.supports) ? b.supports : [];
      const hasUdl = b.udl != null && Number(b.udl) > 0;
      if (!(span > 0)) return null;
      // Schema needs ≥1 load of any kind (point, UDL, band, or applied couple).
      if (loads.length === 0 && !hasUdl && bands.length === 0 && moments.length === 0) return null;
      const inputs: Record<string, unknown> = {
        span: { value: span, unit: "m" },
        point_loads: loads.map((p) => ({
          magnitude: { value: p.magnitude, unit: "kN" },
          position: { value: p.position, unit: "m" },
        })),
        udl: hasUdl ? { value: Number(b.udl), unit: "kN/m" } : null,
        // Omit `supports` when none given → engine defaults to pin @ 0 + roller @ L.
        ...(supports.length > 0
          ? {
              supports: supports.map((s) => ({
                position: { value: s.position, unit: "m" },
                kind: s.kind,
              })),
            }
          : {}),
        distributed_loads: bands.map((band) => ({
          start: { value: band.start, unit: "m" },
          end: { value: band.end, unit: "m" },
          w_start: { value: band.wStart, unit: "kN/m" },
          w_end:
            band.wEnd != null && band.wEnd !== band.wStart
              ? { value: band.wEnd, unit: "kN/m" }
              : null,
        })),
        applied_moments: moments.map((mo) => ({
          magnitude: { value: mo.magnitude, unit: "kN·m" },
          position: { value: mo.position, unit: "m" },
        })),
      };
      // Optional flexural rigidity EI (for the deflected shape). Forward whatever
      // the user supplied — EI directly, E, I, and/or a section — and let the
      // engine resolve/validate (a section alone without E or EI is rejected
      // there). Units mirror the engine schema: E in GPa, I in m⁴, EI in kN·m².
      const beamEI = b.beamEI != null && Number(b.beamEI) > 0 ? Number(b.beamEI) : null;
      const beamE = b.beamE != null && Number(b.beamE) > 0 ? Number(b.beamE) : null;
      const beamI = b.beamSecondMoment != null && Number(b.beamSecondMoment) > 0 ? Number(b.beamSecondMoment) : null;
      const sec = b.beamSection ?? null;
      const secComplete =
        sec != null &&
        (sec.shape === "rectangular"
          ? sec.b != null && Number(sec.b) > 0 && sec.h != null && Number(sec.h) > 0
          : sec.d != null && Number(sec.d) > 0);
      if (beamEI != null) inputs.ei = { value: beamEI, unit: "kN*m**2" };
      if (beamE != null) inputs.E = { value: beamE, unit: "GPa" };
      if (beamI != null) inputs.second_moment = { value: beamI, unit: "m**4" };
      // Only attach a section when EI can actually use it (E or EI present), so a
      // half-filled section never trips the engine's "pair it with E" rejection.
      if (secComplete && (beamE != null || beamEI != null)) {
        inputs.section = {
          shape: sec!.shape,
          ...(sec!.b != null ? { b: { value: Number(sec!.b), unit: "m" } } : {}),
          ...(sec!.h != null ? { h: { value: Number(sec!.h), unit: "m" } } : {}),
          ...(sec!.d != null ? { d: { value: Number(sec!.d), unit: "m" } } : {}),
        };
      }
      return inputs;
    },
    inputsSummary: (b) => {
      const loads = Array.isArray(b.pointLoads) ? b.pointLoads : [];
      const bands = Array.isArray(b.distributedLoads) ? b.distributedLoads : [];
      const moments = Array.isArray(b.appliedMoments) ? b.appliedMoments : [];
      const supports = Array.isArray(b.supports) ? b.supports : [];
      const hasUdl = b.udl != null && Number(b.udl) > 0;
      const supportText =
        supports.length > 0
          ? supports
              .slice()
              .sort((s1, s2) => s1.position - s2.position)
              .map((s, i) => `${String.fromCharCode(65 + i)} ${s.kind} @ ${s.position} m`)
              .join(", ")
          : "Pin (A) @ 0 + roller (B) @ L (default)";
      return [
        { label: "Span L", value: `${b.span ?? "?"} m` },
        ...(hasUdl ? [{ label: "Uniform load w", value: `${b.udl} kN/m (full span)` }] : []),
        ...bands.map((band, i) => ({
          label: `Distributed load ${i + 1}`,
          value:
            band.wEnd != null && band.wEnd !== band.wStart
              ? `${band.wStart}→${band.wEnd} kN/m over ${band.start}–${band.end} m`
              : `${band.wStart} kN/m over ${band.start}–${band.end} m`,
        })),
        ...loads.map((p, i) => ({
          label: `Point load P${i + 1}`,
          value: `${p.magnitude} kN at x = ${p.position} m`,
        })),
        ...moments.map((mo, i) => ({
          label: `Applied moment M${i + 1}`,
          value: `${mo.magnitude} kN·m (CCW +) at x = ${mo.position} m`,
        })),
        { label: "Supports", value: supportText },
        ...beamStiffnessSummary(b),
      ];
    },
  },
  "geotech.atterberg": {
    engineKey: "geotech.atterberg",
    domain: "geotechnical",
    fallback: ATTERBERG_EXAMPLE,
    defaultStandard: ATTERBERG_EXAMPLE.provenance.standard,
    buildInputs: (b) => {
      const ll = Array.isArray(b.llTrials) ? b.llTrials : [];
      const pl = Array.isArray(b.plTrials) ? b.plTrials : [];
      if (ll.length < 2) return null; // ≥2 points to fit the flow line
      if (pl.length < 1) return null; // ≥1 plastic-limit trial
      const ns = b.naturalSpecimen ?? null;
      return {
        liquid_limit_trials: ll.map((t) => ({
          blows: t.blows,
          tin_mass: t.tinMass,
          tin_wet_mass: t.tinWetMass,
          tin_dry_mass: t.tinDryMass,
        })),
        plastic_limit_trials: pl.map((s) => ({
          tin_mass: s.tinMass,
          tin_wet_mass: s.tinWetMass,
          tin_dry_mass: s.tinDryMass,
        })),
        natural_water_specimen: ns
          ? { tin_mass: ns.tinMass, tin_wet_mass: ns.tinWetMass, tin_dry_mass: ns.tinDryMass }
          : null,
      };
    },
    inputsSummary: (b) => {
      const ll = Array.isArray(b.llTrials) ? b.llTrials : [];
      const pl = Array.isArray(b.plTrials) ? b.plTrials : [];
      const ns = b.naturalSpecimen ?? null;
      return [
        ...ll.map((t, i) => ({
          label: `LL trial ${i + 1} — N = ${t.blows}`,
          value: `tin ${t.tinMass} g · +wet ${t.tinWetMass} g · +dry ${t.tinDryMass} g`,
        })),
        ...pl.map((s, i) => ({
          label: `PL trial ${i + 1}`,
          value: `tin ${s.tinMass} g · +wet ${s.tinWetMass} g · +dry ${s.tinDryMass} g`,
        })),
        ...(ns
          ? [{ label: "In-situ (natural) tin", value: `tin ${ns.tinMass} g · +wet ${ns.tinWetMass} g · +dry ${ns.tinDryMass} g` }]
          : []),
      ];
    },
  },
  "geotech.compaction": {
    engineKey: "geotech.compaction",
    domain: "geotechnical",
    fallback: COMPACTION_EXAMPLE,
    defaultStandard: COMPACTION_EXAMPLE.provenance.standard,
    buildInputs: (b) => {
      const trials = Array.isArray(b.compTrials) ? b.compTrials : [];
      if (trials.length < 3) return null; // need ≥3 points to fit the curve
      return {
        mould_mass: b.mouldMass != null && b.mouldMass >= 0 ? Number(b.mouldMass) : 0,
        mould_volume: b.mouldVolume != null && b.mouldVolume > 0 ? Number(b.mouldVolume) : 1000,
        trials: trials.map((t) => ({
          mould_soil_mass: t.mouldSoilMass,
          tin_mass: t.tinMass,
          tin_wet_mass: t.tinWetMass,
          tin_dry_mass: t.tinDryMass,
        })),
        specific_gravity: b.specificGravity != null && b.specificGravity > 0 ? Number(b.specificGravity) : 2.65,
        water_density: b.waterDensity != null && b.waterDensity > 0 ? Number(b.waterDensity) : 1.0,
      };
    },
    inputsSummary: (b) => {
      const trials = Array.isArray(b.compTrials) ? b.compTrials : [];
      const gs = b.specificGravity != null && b.specificGravity > 0 ? Number(b.specificGravity) : 2.65;
      const rhoW = b.waterDensity != null && b.waterDensity > 0 ? Number(b.waterDensity) : 1.0;
      const mould = b.mouldMass != null && b.mouldMass >= 0 ? Number(b.mouldMass) : 0;
      const vol = b.mouldVolume != null && b.mouldVolume > 0 ? Number(b.mouldVolume) : 1000;
      return [
        { label: "Mould — empty mass m₁", value: `${mould} g` },
        { label: "Mould volume V", value: `${vol} cm³` },
        ...trials.map((t, i) => ({
          label: `Trial ${i + 1} — raw weighings`,
          value: `mould+soil ${t.mouldSoilMass} g · tin ${t.tinMass}/${t.tinWetMass}/${t.tinDryMass} g`,
        })),
        { label: "Particle specific gravity Gₛ", value: `${gs}` },
        { label: "Density of water ρ_w", value: `${rhoW} Mg/m³` },
      ];
    },
  },
  "geotech.particle_size": {
    engineKey: "geotech.particle_size",
    domain: "geotechnical",
    fallback: PARTICLE_SIZE_EXAMPLE,
    defaultStandard: PARTICLE_SIZE_EXAMPLE.provenance.standard,
    buildInputs: (b) => {
      const sieves = (Array.isArray(b.sieves) ? b.sieves : []).filter(
        (s) => Number(s.size) > 0 && Number(s.retained) >= 0,
      );
      if (sieves.length < 3) return null; // schema needs ≥3 sieves
      const pan = b.panMass != null && Number(b.panMass) > 0 ? Number(b.panMass) : 0;
      const fb = b.finesBoundary != null && Number(b.finesBoundary) > 0 ? Number(b.finesBoundary) : 0.063;
      const sgb =
        b.sandGravelBoundary != null && Number(b.sandGravelBoundary) > 0 ? Number(b.sandGravelBoundary) : 2.0;
      return {
        sieves: sieves.map((s) => ({ size_mm: Number(s.size), mass_retained_g: Number(s.retained) })),
        pan_mass_g: pan,
        fines_boundary_mm: fb,
        sand_gravel_boundary_mm: sgb,
      };
    },
    inputsSummary: (b) => {
      const sieves = Array.isArray(b.sieves) ? b.sieves : [];
      const pan = b.panMass != null && Number(b.panMass) > 0 ? Number(b.panMass) : 0;
      return [
        ...sieves.map((s) => ({ label: `Sieve ${s.size} mm — retained`, value: `${s.retained} g` })),
        { label: "Pan (finer than finest sieve)", value: `${pan} g` },
      ];
    },
  },
  "geotech.direct_shear": {
    engineKey: "geotech.direct_shear",
    domain: "geotechnical",
    fallback: DIRECT_SHEAR_EXAMPLE,
    defaultStandard: DIRECT_SHEAR_EXAMPLE.provenance.standard,
    buildInputs: (b) => {
      const boxSide = Number(b.boxSide);
      const provingRing = Number(b.provingRing);
      if (!(boxSide > 0) || !(provingRing > 0)) return null; // box size + ring calibration required
      const specimens = (Array.isArray(b.shearSpecimens) ? b.shearSpecimens : []).filter(
        (s) => Number(s.normalLoad) > 0 && Number(s.shearRingReading) > 0,
      );
      if (specimens.length < 2) return null; // need ≥2 specimens to fit the envelope
      return {
        box_side: boxSide,
        proving_ring: provingRing,
        specimens: specimens.map((s) => ({
          normal_load: Number(s.normalLoad),
          shear_ring_reading: Number(s.shearRingReading),
        })),
      };
    },
    inputsSummary: (b) => {
      const specimens = Array.isArray(b.shearSpecimens) ? b.shearSpecimens : [];
      return specimens.map((s, i) => ({
        label: `Specimen ${i + 1} — normal load / ring`,
        value: `${s.normalLoad} N · R = ${s.shearRingReading} div`,
      }));
    },
  },
  "struct.rc_beam_flexure": {
    engineKey: "struct.rc_beam_flexure",
    domain: "structural",
    fallback: RC_BEAM_FLEXURE_EXAMPLE,
    defaultStandard: RC_BEAM_FLEXURE_EXAMPLE.provenance.standard,
    buildInputs: (b) => {
      const width = Number(b.b);
      const depth = Number(b.d);
      const fck = Number(b.fck);
      const fyk = Number(b.fyk);
      // Geometry + materials are always required and must be positive.
      if (!(width > 0 && depth > 0 && fck > 0 && fyk > 0)) return null;
      const code = b.rcCode === "ACI" ? "ACI" : "EC2";
      const shape = b.rcShape === "T" || b.rcShape === "L" ? b.rcShape : "rectangular";
      const solveFor = b.rcSolveFor === "steel" ? "steel" : "moment";
      const inputs: Record<string, unknown> = { code, shape, solve_for: solveFor, b: width, d: depth, fck, fyk };

      // Flanged sections need the full flange/web geometry.
      if (shape === "T" || shape === "L") {
        const bf = Number(b.rcBf);
        const hf = Number(b.rcHf);
        const bw = Number(b.rcBw);
        if (!(bf > 0 && hf > 0 && bw > 0)) return null;
        inputs.bf = bf;
        inputs.hf = hf;
        inputs.bw = bw;
      }

      // Analysis needs the tension steel; design needs the demand (and forbids A_s).
      if (solveFor === "moment") {
        const as = Number(b.As);
        if (!(as > 0)) return null;
        inputs.As = as;
        // Optional compression steel (doubly-reinforced analysis).
        if (b.rcAsPrime != null && Number(b.rcAsPrime) > 0) {
          const dp = Number(b.rcDPrime);
          if (!(dp > 0)) return null;
          inputs.As_prime = Number(b.rcAsPrime);
          inputs.d_prime = dp;
        }
      } else {
        const med = Number(b.rcMEd);
        if (!(med > 0)) return null;
        inputs.M_Ed = med;
        // Optional d' for doubly-reinforced design (engine assumes 0.1d otherwise).
        if (b.rcDPrime != null && Number(b.rcDPrime) > 0) inputs.d_prime = Number(b.rcDPrime);
      }

      // Only override EC2 defaults (α_cc = 0.85, γ_c = 1.5, γ_s = 1.15) when given.
      if (code === "EC2") {
        if (b.alphaCc != null && Number(b.alphaCc) > 0) inputs.alpha_cc = Number(b.alphaCc);
        if (b.gammaC != null && Number(b.gammaC) > 0) inputs.gamma_c = Number(b.gammaC);
        if (b.gammaS != null && Number(b.gammaS) > 0) inputs.gamma_s = Number(b.gammaS);
      }
      return inputs;
    },
    inputsSummary: (b) => {
      const code = b.rcCode === "ACI" ? "ACI 318" : "EC2";
      const shape = b.rcShape === "T" || b.rcShape === "L" ? b.rcShape : "rectangular";
      const solveFor = b.rcSolveFor === "steel" ? "steel" : "moment";
      const rows: { label: string; value: string }[] = [
        { label: "Design code", value: code },
        { label: "Section / solve for", value: `${shape} · ${solveFor === "steel" ? "required steel (design)" : "moment capacity"}` },
      ];
      if (shape === "T" || shape === "L") {
        rows.push({ label: "Flange b_f × h_f", value: `${b.rcBf ?? "?"} × ${b.rcHf ?? "?"} mm` });
        rows.push({ label: "Web width b_w", value: `${b.rcBw ?? "?"} mm` });
      } else {
        rows.push({ label: "Section width b", value: `${b.b ?? "?"} mm` });
      }
      rows.push({ label: "Effective depth d", value: `${b.d ?? "?"} mm` });
      if (solveFor === "steel") {
        rows.push({ label: "Design moment M_Ed", value: `${b.rcMEd ?? "?"} kN·m` });
      } else {
        rows.push({ label: "Tension steel A_s", value: `${b.As ?? "?"} mm²` });
        if (b.rcAsPrime != null && Number(b.rcAsPrime) > 0) {
          rows.push({ label: "Compression steel A_s'", value: `${b.rcAsPrime} mm² @ d' = ${b.rcDPrime ?? "?"} mm` });
        }
      }
      rows.push({ label: b.rcCode === "ACI" ? "Concrete strength f′_c" : "Concrete strength f_ck", value: `${b.fck ?? "?"} MPa` });
      rows.push({ label: b.rcCode === "ACI" ? "Steel strength f_y" : "Steel strength f_yk", value: `${b.fyk ?? "?"} MPa` });
      return rows;
    },
  },
  "struct.rc_beam_shear": {
    engineKey: "struct.rc_beam_shear",
    domain: "structural",
    fallback: RC_BEAM_SHEAR_EXAMPLE,
    defaultStandard: RC_BEAM_SHEAR_EXAMPLE.provenance.standard,
    buildInputs: (b) => {
      const depth = Number(b.rsD ?? b.d);
      const fck = Number(b.fck);
      const fyk = Number(b.fyk);
      // Effective depth + materials are always required and must be positive.
      if (!(depth > 0 && fck > 0 && fyk > 0)) return null;
      const code = b.rsCode === "ACI" ? "ACI" : "EC2";
      const shape = b.rsShape === "T" || b.rsShape === "L" ? b.rsShape : "rectangular";
      const solveFor = b.rsSolveFor === "links" ? "links" : "capacity";
      const inputs: Record<string, unknown> = { code, shape, solve_for: solveFor, d: depth, fck, fyk };

      // Rectangular: b is the web width. Flanged: the web b_w carries the shear.
      if (shape === "T" || shape === "L") {
        const bw = Number(b.rsBw);
        if (!(bw > 0)) return null;
        inputs.bw = bw;
        // b (overall flange width) is informational for a shear check; pass if given.
        if (b.b != null && Number(b.b) > 0) inputs.b = Number(b.b);
      } else {
        const width = Number(b.b);
        if (!(width > 0)) return null;
        inputs.b = width;
      }

      // Analysis (capacity) needs the links; design (links) needs the demand and
      // must NOT supply links.
      if (solveFor === "capacity") {
        const asw = Number(b.rsAsw);
        const s = Number(b.rsS);
        if (!(asw > 0 && s > 0)) return null;
        inputs.Asw = asw;
        inputs.s = s;
        if (code === "EC2" && b.rsTheta != null && Number(b.rsTheta) > 0) inputs.theta_deg = Number(b.rsTheta);
      } else {
        const ved = Number(b.rsVEd);
        if (!(ved > 0)) return null;
        inputs.V_Ed = ved;
      }

      // Optional EC2 concrete-alone check (needs longitudinal steel) + axial force.
      if (code === "EC2") {
        if (b.rsAsl != null && Number(b.rsAsl) > 0) inputs.Asl = Number(b.rsAsl);
        if (b.rsNEd != null && Number(b.rsNEd) !== 0) inputs.N_Ed = Number(b.rsNEd);
        // Only override EC2 defaults when explicitly supplied.
        if (b.rsGammaC != null && Number(b.rsGammaC) > 0) inputs.gamma_c = Number(b.rsGammaC);
        if (b.rsGammaS != null && Number(b.rsGammaS) > 0) inputs.gamma_s = Number(b.rsGammaS);
        if (b.rsAlphaCc != null && Number(b.rsAlphaCc) > 0) inputs.alpha_cc = Number(b.rsAlphaCc);
        if (b.rsAlphaCw != null && Number(b.rsAlphaCw) > 0) inputs.alpha_cw = Number(b.rsAlphaCw);
      }
      return inputs;
    },
    inputsSummary: (b) => {
      const code = b.rsCode === "ACI" ? "ACI 318" : "EC2";
      const shape = b.rsShape === "T" || b.rsShape === "L" ? b.rsShape : "rectangular";
      const solveFor = b.rsSolveFor === "links" ? "links" : "capacity";
      const rows: { label: string; value: string }[] = [
        { label: "Design code", value: code },
        {
          label: "Section / solve for",
          value: `${shape} · ${solveFor === "links" ? "required links (design)" : "shear capacity"}`,
        },
      ];
      if (shape === "T" || shape === "L") {
        rows.push({ label: "Web width b_w", value: `${b.rsBw ?? "?"} mm` });
      } else {
        rows.push({ label: "Section width b", value: `${b.b ?? "?"} mm` });
      }
      rows.push({ label: "Effective depth d", value: `${b.rsD ?? b.d ?? "?"} mm` });
      if (solveFor === "links") {
        rows.push({ label: "Design shear V_Ed", value: `${b.rsVEd ?? "?"} kN` });
      } else {
        rows.push({ label: "Links A_sw @ s", value: `${b.rsAsw ?? "?"} mm² @ ${b.rsS ?? "?"} mm` });
        if (code === "EC2" && b.rsTheta != null && Number(b.rsTheta) > 0) {
          rows.push({ label: "Strut angle θ", value: `${b.rsTheta}°` });
        }
      }
      rows.push({ label: b.rsCode === "ACI" ? "Concrete strength f′_c" : "Concrete strength f_ck", value: `${b.fck ?? "?"} MPa` });
      rows.push({ label: b.rsCode === "ACI" ? "Stirrup yield f_yt" : "Link yield f_ywk", value: `${b.fyk ?? "?"} MPa` });
      if (code === "EC2" && b.rsAsl != null && Number(b.rsAsl) > 0) {
        rows.push({ label: "Longitudinal steel A_sl", value: `${b.rsAsl} mm²` });
      }
      return rows;
    },
  },
  "struct.rc_column": {
    engineKey: "struct.rc_column",
    domain: "structural",
    fallback: RC_COLUMN_EXAMPLE,
    defaultStandard: RC_COLUMN_EXAMPLE.provenance.standard,
    buildInputs: (b) => {
      const fck = Number(b.fck);
      const fyk = Number(b.fyk);
      if (!(fck > 0 && fyk > 0)) return null;
      const code = b.rcolCode === "ACI" ? "ACI" : "EC2";
      const shape = b.rcolShape === "circular" ? "circular" : "rectangular";
      const solveFor = b.rcolSolveFor === "check" ? "check" : "moment";
      if (b.rcolNEd == null || !Number.isFinite(Number(b.rcolNEd))) return null;
      const inputs: Record<string, unknown> = {
        code,
        shape,
        solve_for: solveFor,
        N_Ed: Number(b.rcolNEd),
        fck,
        fyk,
      };
      if (b.rcolCover != null && Number(b.rcolCover) > 0) inputs.cover = Number(b.rcolCover);

      // Section geometry + reinforcement per shape.
      if (shape === "rectangular") {
        const width = Number(b.rcolB);
        const depth = Number(b.rcolH);
        const as1 = Number(b.rcolAs1);
        if (!(width > 0 && depth > 0 && as1 > 0)) return null;
        inputs.b = width;
        inputs.h = depth;
        inputs.As1 = as1;
        // Compression-face steel — defaults to As1 (symmetric) when omitted.
        if (b.rcolAs2 != null && Number(b.rcolAs2) >= 0) inputs.As2 = Number(b.rcolAs2);
      } else {
        const D = Number(b.rcolD);
        const n = Number(b.rcolNBars);
        const asTot = Number(b.rcolAsTotal);
        if (!(D > 0 && n >= 4 && asTot > 0)) return null;
        inputs.D = D;
        inputs.n_bars = Math.round(n);
        inputs.As_total = asTot;
      }

      // Check mode needs the moment demand.
      if (solveFor === "check") {
        const med = Number(b.rcolMEd);
        if (!(med >= 0)) return null;
        inputs.M_Ed = med;
      }

      // Only override EC2 defaults when explicitly supplied.
      if (code === "EC2") {
        if (b.alphaCc != null && Number(b.alphaCc) > 0) inputs.alpha_cc = Number(b.alphaCc);
        if (b.gammaC != null && Number(b.gammaC) > 0) inputs.gamma_c = Number(b.gammaC);
        if (b.gammaS != null && Number(b.gammaS) > 0) inputs.gamma_s = Number(b.gammaS);
      }
      return inputs;
    },
    inputsSummary: (b) => {
      const code = b.rcolCode === "ACI" ? "ACI 318" : "EC2";
      const shape = b.rcolShape === "circular" ? "circular" : "rectangular";
      const solveFor = b.rcolSolveFor === "check" ? "check" : "moment";
      const rows: { label: string; value: string }[] = [
        { label: "Design code", value: code },
        {
          label: "Section / solve for",
          value: `${shape} · ${solveFor === "check" ? "utilisation check" : "moment capacity at N_Ed"}`,
        },
      ];
      if (shape === "rectangular") {
        rows.push({ label: "Section b × h", value: `${b.rcolB ?? "?"} × ${b.rcolH ?? "?"} mm` });
        rows.push({ label: "Steel per face A_s", value: `${b.rcolAs1 ?? "?"} mm²${b.rcolAs2 != null ? ` / ${b.rcolAs2} mm²` : ""}` });
      } else {
        rows.push({ label: "Diameter D", value: `${b.rcolD ?? "?"} mm` });
        rows.push({ label: "Bars", value: `${b.rcolNBars ?? "?"} × total ${b.rcolAsTotal ?? "?"} mm²` });
      }
      rows.push({ label: "Cover to bar centre", value: `${b.rcolCover ?? 40} mm` });
      rows.push({ label: "Axial demand N_Ed", value: `${b.rcolNEd ?? "?"} kN` });
      if (solveFor === "check") {
        rows.push({ label: "Moment demand M_Ed", value: `${b.rcolMEd ?? "?"} kN·m` });
      }
      rows.push({ label: b.rcolCode === "ACI" ? "Concrete strength f′_c" : "Concrete strength f_ck", value: `${b.fck ?? "?"} MPa` });
      rows.push({ label: b.rcolCode === "ACI" ? "Steel yield f_y" : "Steel yield f_yk", value: `${b.fyk ?? "?"} MPa` });
      return rows;
    },
  },
  "struct.column_buckling": {
    engineKey: "struct.column_buckling",
    domain: "structural",
    fallback: COLUMN_BUCKLING_EXAMPLE,
    defaultStandard: COLUMN_BUCKLING_EXAMPLE.provenance.standard,
    buildInputs: (b) => {
      const E = Number(b.colE);
      if (!(E > 0)) return null;
      const method = b.colMethod === "ec3" || b.colMethod === "aisc" ? b.colMethod : "euler";
      const shape =
        b.colShape === "rectangular" || b.colShape === "solid_circular" || b.colShape === "hollow_circular"
          ? b.colShape
          : "custom";
      const solveFor = b.colSolveFor === "max_length" ? "max_length" : "capacity";
      const inputs: Record<string, unknown> = { E, method, shape, solve_for: solveFor };

      // Cross-section — either I & A directly, or the dimensions of a real section.
      if (shape === "custom") {
        const I = Number(b.colI);
        const A = Number(b.colA);
        if (!(I > 0 && A > 0)) return null;
        inputs.I = I;
        inputs.A = A;
      } else if (shape === "rectangular") {
        const bb = Number(b.colB);
        const hh = Number(b.colH);
        if (!(bb > 0 && hh > 0)) return null;
        inputs.width_b = bb;
        inputs.height_h = hh;
      } else if (shape === "solid_circular") {
        const D = Number(b.colD);
        if (!(D > 0)) return null;
        inputs.D = D;
      } else {
        const D = Number(b.colD);
        const t = Number(b.colT);
        if (!(D > 0 && t > 0 && t < D / 2)) return null; // positive bore required
        inputs.D = D;
        inputs.t = t;
      }

      if (b.colEndCondition) inputs.end_condition = b.colEndCondition;

      // The code curves need a yield strength; for Euler it is optional (drives the
      // short-column check). EC3 also takes a buckling curve and partial factor.
      const fy = Number(b.colYieldStrength);
      if (method === "ec3" || method === "aisc") {
        if (!(fy > 0)) return null;
        inputs.yield_strength = fy;
      } else if (b.colYieldStrength != null && fy > 0) {
        inputs.yield_strength = fy;
      }
      if (method === "ec3") {
        if (b.colBucklingCurve) inputs.buckling_curve = b.colBucklingCurve;
        if (b.colGammaM1 != null && Number(b.colGammaM1) > 0) inputs.gamma_m1 = Number(b.colGammaM1);
      }

      // The unknown depends on solve_for: a length for capacity, a target load for
      // the max-length inverse.
      if (solveFor === "capacity") {
        const L = Number(b.colL);
        if (!(L > 0)) return null;
        inputs.L = L;
        if (b.colAxialLoad != null && Number(b.colAxialLoad) > 0) inputs.axial_load = Number(b.colAxialLoad);
      } else {
        const target = Number(b.colTargetLoad);
        if (!(target > 0)) return null;
        inputs.target_load = target;
      }
      return inputs;
    },
    inputsSummary: (b) => {
      const method = b.colMethod === "ec3" || b.colMethod === "aisc" ? b.colMethod : "euler";
      const shape =
        b.colShape === "rectangular" || b.colShape === "solid_circular" || b.colShape === "hollow_circular"
          ? b.colShape
          : "custom";
      const solveFor = b.colSolveFor === "max_length" ? "max_length" : "capacity";
      const methodLabel = method === "ec3" ? "EC3 (BS EN 1993-1-1)" : method === "aisc" ? "AISC 360" : "Euler (elastic critical)";
      const shapeLabel =
        shape === "rectangular"
          ? "Rectangular"
          : shape === "solid_circular"
            ? "Solid circular"
            : shape === "hollow_circular"
              ? "Hollow circular (tube)"
              : "Custom (I & A)";
      const rows: { label: string; value: string }[] = [
        { label: "Method", value: methodLabel },
        { label: "Section / solve for", value: `${shapeLabel} · ${solveFor === "max_length" ? "maximum length" : "capacity"}` },
        { label: "Modulus of elasticity E", value: `${b.colE ?? "?"} GPa` },
      ];
      if (shape === "custom") {
        rows.push({ label: "Second moment of area I", value: `${b.colI ?? "?"} mm⁴` });
        rows.push({ label: "Cross-sectional area A", value: `${b.colA ?? "?"} mm²` });
      } else if (shape === "rectangular") {
        rows.push({ label: "Rectangle b × h", value: `${b.colB ?? "?"} × ${b.colH ?? "?"} mm` });
      } else if (shape === "solid_circular") {
        rows.push({ label: "Diameter D", value: `${b.colD ?? "?"} mm` });
      } else {
        rows.push({ label: "Tube D × t", value: `${b.colD ?? "?"} × ${b.colT ?? "?"} mm` });
      }
      if (solveFor === "max_length") {
        rows.push({ label: "Target axial load", value: `${b.colTargetLoad ?? "?"} kN` });
      } else {
        rows.push({ label: "Unbraced length L", value: `${b.colL ?? "?"} mm` });
      }
      rows.push({ label: "End restraint", value: `${COLUMN_END_LABELS[b.colEndCondition ?? "pinned_pinned"] ?? b.colEndCondition}` });
      if (method === "ec3" || method === "aisc") {
        rows.push({ label: method === "aisc" ? "Yield strength F_y" : "Yield strength f_y", value: `${b.colYieldStrength ?? "?"} MPa` });
      } else if (b.colYieldStrength != null && Number(b.colYieldStrength) > 0) {
        rows.push({ label: "Yield strength f_y", value: `${b.colYieldStrength} MPa` });
      }
      if (method === "ec3") {
        rows.push({ label: "Buckling curve", value: `${(b.colBucklingCurve ?? "c").toUpperCase()}` });
      }
      if (solveFor === "capacity" && b.colAxialLoad != null && Number(b.colAxialLoad) > 0) {
        rows.push({ label: "Applied load N_Ed", value: `${b.colAxialLoad} kN` });
      }
      return rows;
    },
  },
  "hyd.manning": {
    engineKey: "hyd.manning",
    domain: "hydraulics",
    fallback: MANNING_EXAMPLE,
    defaultStandard: MANNING_EXAMPLE.provenance.standard,
    buildInputs: (b) => {
      const shape = (b.channelShape as string) ?? "trapezoidal";
      const solveFor = (b.solveFor as string) ?? "Q";
      const width = Number(b.channelWidth);
      const depth = Number(b.flowDepth);
      const z = b.sideSlope != null ? Number(b.sideSlope) : 0;
      const n = Number(b.roughness);
      const slope = Number(b.bedSlope);
      const diameter = Number(b.channelDiameter);
      const targetQ = Number(b.targetQ);

      const input: Record<string, unknown> = { shape, solve_for: solveFor };

      // Section geometry per shape — mirror the engine's per-shape guards so we
      // never post a degenerate section (which the engine would reject anyway).
      if (shape === "circular") {
        if (!(diameter > 0)) return null;
        input.diameter = diameter;
      } else if (shape === "rectangular") {
        if (!(width > 0)) return null;
        input.b = width;
        input.side_slope = 0;
      } else if (shape === "triangular") {
        if (!(z > 0)) return null;
        input.b = 0;
        input.side_slope = z;
      } else {
        // trapezoidal: needs a positive bottom width or a positive side slope
        if (!(width > 0 || z > 0)) return null;
        input.b = width >= 0 ? width : 0;
        input.side_slope = z >= 0 ? z : 0;
      }

      // Flow parameters — the quantity being solved for is omitted; the rest are
      // required and must be positive (a part-full pipe also needs y ≤ D).
      const depthOk = depth > 0 && (shape !== "circular" || depth <= diameter);
      if (solveFor === "Q") {
        if (!(depthOk && n > 0 && slope > 0)) return null;
        input.y = depth;
        input.n = n;
        input.bed_slope = slope;
      } else {
        if (!(targetQ > 0)) return null;
        input.target_Q = targetQ;
        if (solveFor === "normal_depth") {
          if (!(n > 0 && slope > 0)) return null;
          input.n = n;
          input.bed_slope = slope;
        } else if (solveFor === "slope") {
          if (!(depthOk && n > 0)) return null;
          input.y = depth;
          input.n = n;
        } else if (solveFor === "roughness") {
          if (!(depthOk && slope > 0)) return null;
          input.y = depth;
          input.bed_slope = slope;
        } else {
          return null;
        }
      }
      return input;
    },
    inputsSummary: (b) => {
      const shape = (b.channelShape as string) ?? "trapezoidal";
      const solveFor = (b.solveFor as string) ?? "Q";
      const solveLabel: Record<string, string> = {
        Q: "Discharge Q",
        normal_depth: "Normal depth y",
        slope: "Bed slope S",
        roughness: "Manning roughness n",
      };
      const rows: { label: string; value: string }[] = [
        { label: "Section", value: shape },
      ];
      if (shape === "circular") {
        rows.push({ label: "Diameter D", value: `${b.channelDiameter ?? "?"} m` });
      } else {
        if (shape !== "triangular") rows.push({ label: "Bottom width b", value: `${b.channelWidth ?? "?"} m` });
        if (shape !== "rectangular") rows.push({ label: "Side slope z (H:V)", value: `${b.sideSlope ?? 0}` });
      }
      rows.push({ label: "Solve for", value: solveLabel[solveFor] ?? solveFor });
      if (solveFor !== "normal_depth") rows.push({ label: "Flow depth y", value: `${b.flowDepth ?? "?"} m` });
      if (solveFor !== "roughness") rows.push({ label: "Manning roughness n", value: `${b.roughness ?? "?"}` });
      if (solveFor !== "slope") rows.push({ label: "Bed slope S", value: `${b.bedSlope ?? "?"} m/m` });
      if (solveFor !== "Q") rows.push({ label: "Target discharge Q", value: `${b.targetQ ?? "?"} m³/s` });
      return rows;
    },
  },
  "mat.concrete_strength": {
    engineKey: "mat.concrete_strength",
    domain: "materials",
    fallback: CONCRETE_STRENGTH_EXAMPLE,
    defaultStandard: CONCRETE_STRENGTH_EXAMPLE.provenance.standard,
    buildInputs: (b) => {
      const specimens = (Array.isArray(b.concreteSpecimens) ? b.concreteSpecimens : []).filter(
        (s) => Number(s.failureLoad) > 0,
      );
      if (specimens.length < 1) return null; // schema needs ≥1 specimen
      const inputs: Record<string, unknown> = {
        specimen: b.specimenType ?? "cube_150",
        specimens: specimens.map((s) => ({ failure_load: Number(s.failureLoad) })),
        fractile_k: b.fractileK != null && Number(b.fractileK) > 0 ? Number(b.fractileK) : 1.64,
      };
      // Only run the EN 206 conformity check when a class is specified.
      if (b.specifiedStrength != null && Number(b.specifiedStrength) > 0) {
        inputs.specified_strength = Number(b.specifiedStrength);
      }
      return inputs;
    },
    inputsSummary: (b) => {
      const specimens = Array.isArray(b.concreteSpecimens) ? b.concreteSpecimens : [];
      const spec = b.specimenType ?? "cube_150";
      const label = SPECIMEN_LABELS[spec] ?? spec;
      return [
        { label: "Specimen type", value: label },
        { label: "Lower-fractile factor k", value: `${b.fractileK ?? 1.64}` },
        ...(b.specifiedStrength != null && Number(b.specifiedStrength) > 0
          ? [{ label: "Specified strength f_ck", value: `${b.specifiedStrength} MPa` }]
          : []),
        ...specimens.map((s, i) => ({
          label: `Specimen ${i + 1} — failure load`,
          value: `${s.failureLoad} kN`,
        })),
      ];
    },
  },
  "mat.flexural_strength": {
    engineKey: "mat.flexural_strength",
    domain: "materials",
    fallback: FLEXURAL_STRENGTH_EXAMPLE,
    defaultStandard: FLEXURAL_STRENGTH_EXAMPLE.provenance.standard,
    buildInputs: (b) => {
      const specimens = (Array.isArray(b.flexSpecimens) ? b.flexSpecimens : []).filter(
        (s) => Number(s.failureLoad) > 0,
      );
      if (specimens.length < 1) return null; // schema needs ≥1 specimen
      const span = Number(b.flexSpan);
      const width = Number(b.flexWidth);
      const depth = Number(b.flexDepth);
      // Span and both section dimensions must be positive to define Z = b·d²/6
      // and the bending moment.
      if (!(span > 0 && width > 0 && depth > 0)) return null;
      const inputs: Record<string, unknown> = {
        loading: b.flexLoading ?? "third_point",
        span,
        width,
        depth,
        specimens: specimens.map((s) => ({ failure_load: Number(s.failureLoad) })),
        fractile_k:
          b.flexFractileK != null && Number(b.flexFractileK) > 0 ? Number(b.flexFractileK) : 1.64,
      };
      // Only run the specified-minimum check when a value is supplied.
      if (b.flexSpecifiedStrength != null && Number(b.flexSpecifiedStrength) > 0) {
        inputs.specified_strength = Number(b.flexSpecifiedStrength);
      }
      return inputs;
    },
    inputsSummary: (b) => {
      const specimens = Array.isArray(b.flexSpecimens) ? b.flexSpecimens : [];
      const loading = b.flexLoading ?? "third_point";
      return [
        { label: "Loading configuration", value: FLEX_LOADING_LABELS[loading] ?? loading },
        { label: "Span L", value: `${b.flexSpan ?? "?"} mm` },
        { label: "Prism width b", value: `${b.flexWidth ?? "?"} mm` },
        { label: "Prism depth d", value: `${b.flexDepth ?? "?"} mm` },
        { label: "Lower-fractile factor k", value: `${b.flexFractileK ?? 1.64}` },
        ...(b.flexSpecifiedStrength != null && Number(b.flexSpecifiedStrength) > 0
          ? [{ label: "Specified minimum f_r", value: `${b.flexSpecifiedStrength} MPa` }]
          : []),
        ...specimens.map((s, i) => ({
          label: `Specimen ${i + 1} — failure load`,
          value: `${s.failureLoad} kN`,
        })),
      ];
    },
  },
  "svy.traverse_bowditch": {
    engineKey: "svy.traverse_bowditch",
    domain: "surveying",
    fallback: TRAVERSE_BOWDITCH_EXAMPLE,
    defaultStandard: TRAVERSE_BOWDITCH_EXAMPLE.provenance.standard,
    buildInputs: (b) => {
      // A leg is complete when it has a finite bearing (0° = due north is valid)
      // and a positive length; a closed polygon needs at least three of them.
      const legs = (Array.isArray(b.legs) ? b.legs : []).filter(
        (l) => Number.isFinite(Number(l.bearing)) && Number(l.length) > 0,
      );
      if (legs.length < 3) return null;
      const inputs: Record<string, unknown> = {
        legs: legs.map((l) => ({ bearing: Number(l.bearing), length: Number(l.length) })),
        start_e: b.startEasting != null ? Number(b.startEasting) : 0,
        start_n: b.startNorthing != null ? Number(b.startNorthing) : 0,
      };
      if (b.lengthUnit) inputs.length_unit = b.lengthUnit;
      return inputs;
    },
    inputsSummary: (b) => {
      const legs = Array.isArray(b.legs) ? b.legs : [];
      const u = b.lengthUnit ?? "m";
      return [
        {
          label: "Start station (E, N)",
          value: `${b.startEasting ?? 0}, ${b.startNorthing ?? 0} ${u}`,
        },
        ...legs.map((l, i) => ({
          label: `Leg ${i + 1} — bearing / length`,
          value: `${l.bearing}° · ${l.length} ${u}`,
        })),
      ];
    },
  },
  "trn.vertical_curve": {
    engineKey: "trn.vertical_curve",
    domain: "transportation",
    fallback: VERTICAL_CURVE_EXAMPLE,
    defaultStandard: VERTICAL_CURVE_EXAMPLE.provenance.standard,
    buildInputs: (b) => {
      const g1 = Number(b.g1);
      const g2 = Number(b.g2);
      const length = Number(b.curveLength);
      // Both grades and a positive length are required; equal grades need no
      // curve (the engine's validator rejects A = 0, so screen it here too).
      if (!Number.isFinite(g1) || !Number.isFinite(g2)) return null;
      if (!(length > 0)) return null;
      if (Math.abs(g2 - g1) < 1e-9) return null;
      const inputs: Record<string, unknown> = {
        g1,
        g2,
        length,
        pvi_station: b.pviStation != null ? Number(b.pviStation) : 0,
        pvi_elevation: b.pviElevation != null ? Number(b.pviElevation) : 0,
      };
      if (b.lengthUnit) inputs.length_unit = b.lengthUnit;
      return inputs;
    },
    inputsSummary: (b) => {
      const u = b.lengthUnit ?? "m";
      return [
        { label: "Incoming grade g₁", value: `${b.g1 ?? "?"} %` },
        { label: "Outgoing grade g₂", value: `${b.g2 ?? "?"} %` },
        { label: "Curve length L", value: `${b.curveLength ?? "?"} ${u}` },
        { label: "PVI station", value: `${b.pviStation ?? 0} ${u}` },
        { label: "PVI elevation", value: `${b.pviElevation ?? 0} ${u}` },
      ];
    },
  },
  "svy.circular_curve": {
    engineKey: "svy.circular_curve",
    domain: "surveying",
    fallback: CIRCULAR_CURVE_EXAMPLE,
    defaultStandard: CIRCULAR_CURVE_EXAMPLE.provenance.standard,
    buildInputs: (b) => {
      const delta = Number(b.deflectionAngle);
      const radius = Number(b.radius);
      const piStation = Number(b.piStation);
      const interval = Number(b.pegInterval);
      // A deflection angle strictly between 0° and 180°, a positive radius and a
      // positive peg interval are required; the PI chainage must be finite. The
      // engine validator owns the deeper constraint (ch_PI ≥ T so PC ≥ 0), so a
      // complete-but-invalid run gets its own specific error rather than a silent
      // insufficient-inputs fallback.
      if (!(delta > 0 && delta < 180)) return null;
      if (!(radius > 0)) return null;
      if (!(interval > 0)) return null;
      if (!Number.isFinite(piStation)) return null;
      const inputs: Record<string, unknown> = {
        deflection_angle: delta,
        radius,
        pi_station: piStation,
        peg_interval: interval,
      };
      if (b.lengthUnit) inputs.length_unit = b.lengthUnit;
      return inputs;
    },
    inputsSummary: (b) => {
      const u = b.lengthUnit ?? "m";
      return [
        { label: "Deflection angle Δ", value: `${b.deflectionAngle ?? "?"}°` },
        { label: "Radius R", value: `${b.radius ?? "?"} ${u}` },
        { label: "PI chainage", value: `${b.piStation ?? "?"} ${u}` },
        { label: "Peg interval", value: `${b.pegInterval ?? "?"} ${u}` },
      ];
    },
  },
  "env.do_sag": {
    engineKey: "env.do_sag",
    domain: "environmental",
    fallback: DO_SAG_EXAMPLE,
    defaultStandard: DO_SAG_EXAMPLE.provenance.standard,
    buildInputs: (b) => {
      const l0 = Number(b.l0);
      const kd = Number(b.kd);
      const kr = Number(b.kr);
      const doSat = Number(b.doSat);
      // The BOD load, both rate constants and the saturation DO must be positive
      // to define a sag; the initial deficit defaults to 0 and velocity is
      // optional. Validity constraints (kr > kd, D0 ≤ DO_sat) are the engine
      // validator's to enforce, so a bad-but-complete run gets its specific error.
      if (!(l0 > 0 && kd > 0 && kr > 0 && doSat > 0)) return null;
      const d0 = b.d0 != null && Number(b.d0) >= 0 ? Number(b.d0) : 0;
      const inputs: Record<string, unknown> = { l0, d0, kd, kr, do_sat: doSat };
      if (b.velocity != null && Number(b.velocity) > 0) inputs.velocity = Number(b.velocity);
      return inputs;
    },
    inputsSummary: (b) => [
      { label: "Ultimate BOD at mix L₀", value: `${b.l0 ?? "?"} mg/L` },
      { label: "Initial DO deficit D₀", value: `${b.d0 ?? 0} mg/L` },
      { label: "Deoxygenation rate k_d", value: `${b.kd ?? "?"} 1/day` },
      { label: "Reaeration rate k_r", value: `${b.kr ?? "?"} 1/day` },
      { label: "Saturation DO", value: `${b.doSat ?? "?"} mg/L` },
      ...(b.velocity != null && Number(b.velocity) > 0
        ? [{ label: "Stream velocity u", value: `${b.velocity} m/s` }]
        : []),
    ],
  },
  "hyd.hydraulic_jump": {
    engineKey: "hyd.hydraulic_jump",
    domain: "hydraulics",
    fallback: HYDRAULIC_JUMP_EXAMPLE,
    defaultStandard: HYDRAULIC_JUMP_EXAMPLE.provenance.standard,
    buildInputs: (b) => {
      const y1 = Number(b.y1);
      const q = Number(b.q);
      // The approach depth and unit discharge define the jump; g defaults to
      // 9.81. Physical validity (a supercritical approach) is the engine's to
      // judge — a subcritical-but-complete run returns its own "anomaly" state.
      if (!(y1 > 0 && q > 0)) return null;
      const inputs: Record<string, unknown> = { y1, q };
      if (b.g != null && Number(b.g) > 0) inputs.g = Number(b.g);
      return inputs;
    },
    inputsSummary: (b) => [
      { label: "Upstream depth y₁", value: `${b.y1 ?? "?"} m` },
      { label: "Unit discharge q", value: `${b.q ?? "?"} m²/s` },
      { label: "Gravity g", value: `${b.g ?? 9.81} m/s²` },
    ],
  },
};

/** Human-readable labels for the concrete specimen geometry keys. */
const SPECIMEN_LABELS: Record<string, string> = {
  cube_150: "150 mm cube",
  cube_100: "100 mm cube",
  cylinder_150x300: "150 × 300 mm cylinder",
};

/** Human-readable labels for the flexural loading configuration. */
const FLEX_LOADING_LABELS: Record<string, string> = {
  third_point: "Third-point (four-point) — BS EN 12390-5 / ASTM C78",
  centre_point: "Centre-point (three-point) — ASTM C293",
};

/** Human-readable labels for the column end-restraint keys (K factor). */
const COLUMN_END_LABELS: Record<string, string> = {
  pinned_pinned: "Pinned–pinned (K = 1.0)",
  fixed_fixed: "Fixed–fixed (K = 0.5)",
  fixed_pinned: "Fixed–pinned (K = 0.7)",
  fixed_free: "Fixed–free / cantilever (K = 2.0)",
};

// Accept both the engine key and the wizard's short alias.
const ALIASES: Record<string, string> = {
  triaxial: "geotech.triaxial",
  beam: "struct.beam_simply_supported",
  atterberg: "geotech.atterberg",
  compaction: "geotech.compaction",
  "particle-size": "geotech.particle_size",
  sieve: "geotech.particle_size",
  psd: "geotech.particle_size",
  "direct-shear": "geotech.direct_shear",
  shearbox: "geotech.direct_shear",
  "rc-beam-flexure": "struct.rc_beam_flexure",
  "rc-beam": "struct.rc_beam_flexure",
  flexure: "struct.rc_beam_flexure",
  "rc-beam-shear": "struct.rc_beam_shear",
  shear: "struct.rc_beam_shear",
  "beam-shear": "struct.rc_beam_shear",
  "shear-links": "struct.rc_beam_shear",
  manning: "hyd.manning",
  "manning-open-channel": "hyd.manning",
  "open-channel": "hyd.manning",
  "concrete-strength": "mat.concrete_strength",
  concrete: "mat.concrete_strength",
  "concrete-cube": "mat.concrete_strength",
  "compressive-strength": "mat.concrete_strength",
  "flexural-strength": "mat.flexural_strength",
  "modulus-of-rupture": "mat.flexural_strength",
  "flexural-strength-concrete": "mat.flexural_strength",
  "concrete-flexural": "mat.flexural_strength",
  "column-buckling": "struct.column_buckling",
  "euler-buckling": "struct.column_buckling",
  buckling: "struct.column_buckling",
  "column-stability": "struct.column_buckling",
  "rc-column": "struct.rc_column",
  "rc-column-interaction": "struct.rc_column",
  "column-interaction": "struct.rc_column",
  "n-m-interaction": "struct.rc_column",
  "concrete-column": "struct.rc_column",
  "traverse-bowditch": "svy.traverse_bowditch",
  traverse: "svy.traverse_bowditch",
  bowditch: "svy.traverse_bowditch",
  "traverse-adjustment": "svy.traverse_bowditch",
  "circular-curve": "svy.circular_curve",
  "curve-setting-out": "svy.circular_curve",
  "circular-curve-setting-out": "svy.circular_curve",
  "simple-curve": "svy.circular_curve",
  "deflection-angles": "svy.circular_curve",
  "vertical-curve": "trn.vertical_curve",
  "vertical-curve-parabolic": "trn.vertical_curve",
  "crest-curve": "trn.vertical_curve",
  "sag-curve": "trn.vertical_curve",
  "do-sag": "env.do_sag",
  "oxygen-sag": "env.do_sag",
  "streeter-phelps": "env.do_sag",
  "dissolved-oxygen": "env.do_sag",
  "hydraulic-jump": "hyd.hydraulic_jump",
  jump: "hyd.hydraulic_jump",
  "sequent-depth": "hyd.hydraulic_jump",
  belanger: "hyd.hydraulic_jump",
};

function resolveModuleKey(module?: string): string {
  return ALIASES[module ?? ""] ?? module ?? "geotech.triaxial";
}

/**
 * Why a live engine result is unavailable — populated ONLY on the
 * `verified-example` fallback path. The UI uses this to show an honest
 * "didn't run" state (with a Rerun action) instead of silently presenting the
 * bundled example as if it were a calculation of the user's inputs.
 */
export type ComputeUnavailable = {
  reason: "not-configured" | "insufficient-inputs" | "unreachable" | "engine-error";
  /** One-line, user-facing explanation of why no live result is available. */
  message: string;
  /** HTTP status when the engine responded but rejected the request. */
  status?: number;
  /** Trimmed engine error body / exception text, for a details disclosure. */
  detail?: string;
};

/** Everything a caller needs to render AND to persist a computed analysis. */
export type ComputeOutcome = {
  /** "engine" = live Python result; "verified-example" = bundled golden fallback. */
  source: "engine" | "verified-example";
  /**
   * Set only when `source === "verified-example"`: WHY the engine couldn't
   * produce a result for these inputs. Null/absent on the engine path.
   */
  unavailable?: ComputeUnavailable | null;
  example: WorkedExample;
  /** Canonical engine module key (e.g. "geotech.triaxial"). */
  moduleKey: string;
  /** analyses.domain (NOT NULL). */
  domain: string;
  /** The exact inputs sent to the engine — stored as analyses.input_payload. */
  inputPayload: Json;
  /** Engine-reported input hash, or a deterministic local hash on the fallback. */
  inputHash: string;
  /**
   * Stable, run.ts-computed hash of the canonical inputs — always present and
   * identical whether or not the engine answered (unlike `inputHash`, which is
   * the engine's own hash when live and a differently-based local hash on the
   * fallback). Use this, not `inputHash`, to derive an idempotent analysis slug
   * so the slug never flips when the engine goes up or down. Bare hex.
   */
  slugBasis: string;
  /** Engine version when live; null on the fallback path. */
  engineVersion: string | null;
};

/**
 * Run a compute request against the engine (or fall back), returning the mapped
 * WorkedExample together with the provenance the write path records. Safe to
 * call from route handlers, server actions, and the seed.
 */
export async function runCompute(body: ComputeBody): Promise<ComputeOutcome> {
  const moduleKey = resolveModuleKey(body.module);
  const spec = MODULES[moduleKey] ?? MODULES["geotech.triaxial"];

  const standard = body.standard ?? spec.defaultStandard;
  const inputsSummary = spec.inputsSummary(body);
  const engineInputs = spec.buildInputs(body);

  // Stored input payload + a deterministic local hash (used when the engine
  // isn't reachable and can't supply its own). Never Date/random — pure of input.
  const inputPayload = (engineInputs ?? { raw: body as unknown }) as Json;
  const localHash = createHash("sha256")
    .update(JSON.stringify({ moduleKey: spec.engineKey, inputs: engineInputs ?? body, standard }))
    .digest("hex");

  // Resolved via the shared helper so the SAME base — trailing-slash- and
  // "/health"-tolerant — drives the real compute call, the health probe and the
  // wake trigger. A mistyped COMPUTE_URL that would otherwise 404 every run is
  // normalized here too.
  const computeUrl = engineBaseUrl();

  // Determine the fallback reason as we go: we only reach a fallback return if
  // the engine wasn't configured, the inputs were incomplete, or the request
  // failed. Each branch records WHY so the UI can be honest about it rather than
  // presenting the bundled example as the user's computed result.
  let unavailable: ComputeUnavailable;
  if (!engineInputs) {
    unavailable = {
      reason: "insufficient-inputs",
      message:
        "These inputs don't yet define a complete run for this method, so nothing was computed. Check the values and try again.",
    };
  } else if (!computeUrl) {
    unavailable = {
      reason: "not-configured",
      message:
        "No compute engine is configured in this environment, so your inputs weren't calculated.",
    };
  } else {
    try {
      const res = await fetch(`${computeUrl}/compute/${spec.engineKey}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ inputs: engineInputs, standard_citation: standard }),
        signal: AbortSignal.timeout(3000),
      });
      if (res.ok) {
        const data = (await res.json()) as EngineResponse;
        return {
          source: "engine",
          unavailable: null,
          example: mapEngine(data, spec.fallback.title, spec.fallback.summary, inputsSummary),
          moduleKey: spec.engineKey,
          domain: spec.domain,
          inputPayload,
          inputHash: data.provenance?.input_hash || localHash,
          slugBasis: localHash,
          engineVersion: data.provenance?.engine_version ?? null,
        };
      }
      // The engine answered but rejected the request (bad inputs, module error…).
      const body = await res.text().catch(() => "");
      unavailable = {
        reason: "engine-error",
        message: `The compute engine couldn't process these inputs (error ${res.status}). Review the values and rerun.`,
        status: res.status,
        detail: body.trim().slice(0, 600) || undefined,
      };
    } catch (err) {
      // Couldn't reach the engine at all (offline, still starting, timed out).
      unavailable = {
        reason: "unreachable",
        message:
          "The compute engine couldn't be reached — it may be offline or still starting. Rerun once it's available.",
        detail: err instanceof Error ? err.message : undefined,
      };
    }
  }

  // Fallback: we could NOT compute the user's inputs. We still return the
  // bundled, hand-verified golden example so callers can offer it as an explicit
  // "view a worked example" — but `unavailable` is set so it is NEVER shown as
  // the user's own result.
  return {
    source: "verified-example",
    unavailable,
    example: spec.fallback,
    moduleKey: spec.engineKey,
    domain: spec.domain,
    inputPayload,
    inputHash: localHash,
    slugBasis: localHash,
    engineVersion: null,
  };
}
