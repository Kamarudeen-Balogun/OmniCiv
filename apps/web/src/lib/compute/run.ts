import "server-only";
import { createHash } from "node:crypto";
import { TRIAXIAL_EXAMPLE } from "@/lib/compute/triaxial-example";
import { BEAM_EXAMPLE } from "@/lib/compute/beam-example";
import { ATTERBERG_EXAMPLE } from "@/lib/compute/atterberg-example";
import { COMPACTION_EXAMPLE } from "@/lib/compute/compaction-example";
import { PARTICLE_SIZE_EXAMPLE } from "@/lib/compute/particle-size-example";
import { DIRECT_SHEAR_EXAMPLE } from "@/lib/compute/direct-shear-example";
import {
  PAD_FOOTING_ACI_EXAMPLE,
  PAD_FOOTING_EC2_EXAMPLE,
  PAD_FOOTING_EXAMPLE,
} from "@/lib/compute/pad-footing-example";
import {
  STRIP_FOOTING_ACI_EXAMPLE,
  STRIP_FOOTING_EC2_EXAMPLE,
  STRIP_FOOTING_EXAMPLE,
} from "@/lib/compute/strip-footing-example";
import {
  SPT_CORRELATION_EXAMPLE,
  CPT_SAND_EXAMPLE,
  CPT_CLAY_EXAMPLE,
} from "@/lib/compute/spt-cpt-correlation-example";
import {
  PERMEABILITY_CONSTANT_HEAD_EXAMPLE,
  PERMEABILITY_FALLING_HEAD_EXAMPLE,
  PERMEABILITY_HAZEN_EXAMPLE,
} from "@/lib/compute/permeability-example";
import {
  CBR_EXAMPLE,
  CBR_REPEAT_EXAMPLE,
} from "@/lib/compute/cbr-example";
import { WIND_LOAD_EXAMPLE, WIND_LOAD_EC1_EXAMPLE } from "@/lib/compute/wind-load-example";
import { SEISMIC_BASE_SHEAR_EXAMPLE, SEISMIC_BASE_SHEAR_EC8_EXAMPLE } from "@/lib/compute/seismic-base-shear-example";
import { STEEL_COLUMN_EXAMPLE } from "@/lib/compute/steel-column-example";
import { BAR_BENDING_SCHEDULE_EXAMPLE } from "@/lib/compute/bar-bending-schedule-example";
import { CONCRETE_MIX_DESIGN_EXAMPLE } from "@/lib/compute/concrete-mix-design-example";
import { EARTHWORK_VOLUMES_EXAMPLE } from "@/lib/compute/earthwork-volumes-example";
import { BEAM_DEFLECTION_EXAMPLE } from "@/lib/compute/beam-deflection-example";
import {
  RAFT_FOUNDATION_ACI_EXAMPLE,
  RAFT_FOUNDATION_EC2_EXAMPLE,
  RAFT_FOUNDATION_EXAMPLE,
} from "@/lib/compute/raft-foundation-example";
import {
  COMBINED_FOOTING_ACI_EXAMPLE,
  COMBINED_FOOTING_EC2_EXAMPLE,
  COMBINED_FOOTING_EXAMPLE,
} from "@/lib/compute/combined-footing-example";
import {
  RC_SLAB_ACI_EXAMPLE,
  RC_SLAB_EC2_EXAMPLE,
  RC_SLAB_EXAMPLE,
} from "@/lib/compute/rc-slab-example";
import { RC_SLAB_TWO_WAY_EXAMPLE } from "@/lib/compute/rc-slab-two-way-example";
import { RC_SLAB_DDM_EXAMPLE } from "@/lib/compute/rc-slab-ddm-example";
import {
  STEEL_BEAM_AISC_EXAMPLE,
  STEEL_BEAM_EC3_EXAMPLE,
  STEEL_BEAM_EXAMPLE,
} from "@/lib/compute/steel-beam-example";
import {
  STEEL_TENSION_AISC_EXAMPLE,
  STEEL_TENSION_BS5950_EXAMPLE,
  STEEL_TENSION_EXAMPLE,
} from "@/lib/compute/steel-tension-example";
import {
  STEEL_CONNECTION_AISC_EXAMPLE,
  STEEL_CONNECTION_BS5950_EXAMPLE,
  STEEL_CONNECTION_EXAMPLE,
} from "@/lib/compute/steel-connection-example";
import {
  RC_BEAM_FLEXURE_ACI_DESIGN_EXAMPLE,
  RC_BEAM_FLEXURE_ACI_EXAMPLE,
  RC_BEAM_FLEXURE_BS8110_EXAMPLE,
  RC_BEAM_FLEXURE_DESIGN_EXAMPLE,
  RC_BEAM_FLEXURE_EXAMPLE,
} from "@/lib/compute/rc-beam-flexure-example";
import {
  RC_BEAM_SHEAR_ACI_CAPACITY_EXAMPLE,
  RC_BEAM_SHEAR_ACI_EXAMPLE,
  RC_BEAM_SHEAR_BS8110_CAPACITY_EXAMPLE,
  RC_BEAM_SHEAR_BS8110_EXAMPLE,
  RC_BEAM_SHEAR_CAPACITY_EXAMPLE,
  RC_BEAM_SHEAR_EXAMPLE,
} from "@/lib/compute/rc-beam-shear-example";
import { MANNING_EXAMPLE } from "@/lib/compute/manning-example";
import { stripForeignSummarySentences } from "@/lib/compute/summary-sentences";
import { PUMP_SIZING_EXAMPLE } from "@/lib/compute/pump-sizing-example";
import { WATER_DEMAND_EXAMPLE } from "@/lib/compute/water-demand-example";
import { SEWER_DESIGN_EXAMPLE } from "@/lib/compute/sewer-design-example";
import { CONCRETE_STRENGTH_EXAMPLE } from "@/lib/compute/concrete-strength-example";
import { AGGREGATE_GRADING_EXAMPLE } from "@/lib/compute/aggregate-grading-example";
import { STEEL_TENSILE_EXAMPLE } from "@/lib/compute/steel-tensile-example";
import { SLUMP_EXAMPLE } from "@/lib/compute/slump-example";
import { FLEXURAL_STRENGTH_EXAMPLE } from "@/lib/compute/flexural-strength-example";
import { COLUMN_BUCKLING_EXAMPLE } from "@/lib/compute/column-buckling-example";
import { LOAD_COMBINATIONS_BS8110_EXAMPLE, LOAD_COMBINATIONS_EXAMPLE } from "@/lib/compute/load-combinations-example";
import { RC_SECTION_BS8110_EXAMPLE, RC_SECTION_EXAMPLE } from "@/lib/compute/rc-section-example";
import { RC_COLUMN_BS8110_CHECK_EXAMPLE, RC_COLUMN_BS8110_EXAMPLE, RC_COLUMN_BS8110_BIAXIAL_EXAMPLE, RC_COLUMN_CHECK_EXAMPLE, RC_COLUMN_EXAMPLE } from "@/lib/compute/rc-column-example";
import { BEARING_CAPACITY_EXAMPLE } from "@/lib/compute/bearing-capacity-example";
import {
  SETTLEMENT_EXAMPLE,
  SETTLEMENT_SCHMERTMANN_EXAMPLE,
  SETTLEMENT_TOTAL_EXAMPLE,
} from "@/lib/compute/settlement-example";
import {
  PILE_CAPACITY_ACI_EXAMPLE,
  PILE_CAPACITY_EC7_EXAMPLE,
  PILE_CAPACITY_EXAMPLE,
} from "@/lib/compute/pile-capacity-example";
import { SOIL_PHASE_ENGINE_EXAMPLE } from "@/lib/compute/soil-phase-example";
import { PILE_GROUP_ENGINE_EXAMPLE } from "@/lib/compute/pile-group-example";
import { PAVEMENT_TRAFFIC_EXAMPLE } from "@/lib/compute/pavement-traffic-example";
import { PAVEMENT_FLEXIBLE_EXAMPLE } from "@/lib/compute/pavement-flexible-example";
import { PAVEMENT_RIGID_EXAMPLE } from "@/lib/compute/pavement-rigid-example";
import { LATERAL_EARTH_PRESSURE_EXAMPLE } from "@/lib/compute/lateral-earth-pressure-example";
import { SLOPE_STABILITY_EXAMPLE } from "@/lib/compute/slope-stability-example";
import { TRAVERSE_BOWDITCH_EXAMPLE } from "@/lib/compute/traverse-bowditch-example";
import { VERTICAL_CURVE_EXAMPLE } from "@/lib/compute/vertical-curve-example";
import { DO_SAG_EXAMPLE } from "@/lib/compute/do-sag-example";
import { HYDRAULIC_JUMP_EXAMPLE } from "@/lib/compute/hydraulic-jump-example";
import { CIRCULAR_CURVE_EXAMPLE } from "@/lib/compute/circular-curve-example";
import { HORIZONTAL_CURVE_EXAMPLE } from "@/lib/compute/horizontal-curve-example";
import { SIGHT_DISTANCE_EXAMPLE } from "@/lib/compute/sight-distance-example";
import { HIGHWAY_CAPACITY_EXAMPLE } from "@/lib/compute/highway-capacity-example";
import { SIGNAL_TIMING_EXAMPLE } from "@/lib/compute/signal-timing-example";
import { CONSOLIDATION_EXAMPLE } from "@/lib/compute/consolidation-example";
import { PIPE_FLOW_EXAMPLE } from "@/lib/compute/pipe-flow-example";
import { SEDIMENTATION_EXAMPLE } from "@/lib/compute/sedimentation-example";
import { WATER_FILTRATION_EXAMPLE } from "@/lib/compute/water-filtration-example";
import { WATER_DISINFECTION_EXAMPLE } from "@/lib/compute/water-disinfection-example";
import { HYDRO_RATIONAL_EXAMPLE } from "@/lib/compute/hydrology-rational-example";
import { HYDRO_HYDROGRAPH_EXAMPLE } from "@/lib/compute/hydrology-hydrograph-example";
import { HYDRO_FLOOD_EXAMPLE } from "@/lib/compute/hydrology-flood-example";
import { HYDRO_INFILTRATION_EXAMPLE } from "@/lib/compute/hydrology-infiltration-example";
import { FLUID_HYDROSTATIC_EXAMPLE } from "@/lib/compute/fluid-hydrostatic-example";
import { FLUID_VENTURI_EXAMPLE } from "@/lib/compute/fluid-venturi-example";
import { SOM_AXIAL_ENGINE_EXAMPLE } from "@/lib/compute/strength-axial-example";
import { SOM_BENDING_ENGINE_EXAMPLE } from "@/lib/compute/strength-bending-example";
import { SOM_SHEAR_ENGINE_EXAMPLE } from "@/lib/compute/strength-shear-example";
import { SOM_TORSION_ENGINE_EXAMPLE } from "@/lib/compute/strength-torsion-example";
import { MATHS_BEAM_CALCULUS_ENGINE_EXAMPLE } from "@/lib/compute/maths-beam-calculus-example";
import { MATHS_MATRIX_ENGINE_EXAMPLE } from "@/lib/compute/maths-linear-system-example";
import { MATHS_BEAM_ODE_ENGINE_EXAMPLE } from "@/lib/compute/maths-beam-ode-example";
import { LEVELLING_EXAMPLE } from "@/lib/compute/levelling-example";
import { CUSTOM_FORMULA_EXAMPLE } from "@/lib/compute/custom-example";
import {
  validateDefinition,
  type CustomDefinition,
} from "@/lib/compute/custom-formula";
import { TRUSS_EXAMPLE } from "@/lib/compute/truss-example";
import { FRAME_EXAMPLE } from "@/lib/compute/frame-example";
import VERIFIED_TESTING_EXAMPLES from "@/lib/compute/verified-testing-examples.json";
import { RESULT_META, RESULT_META_BY_MODULE } from "@/lib/compute/result-meta";
import { engineBaseUrl } from "@/lib/compute/engine-url";
import { attachCitationHrefs } from "@/lib/orchestrator/citation-links";
import { applyAdvisoryDesignTargetSteps } from "@/lib/compute/types";
import type {
  AssumptionImpact,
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
  // rc slab two-way (struct.rc_slab_two_way) — BS 8110-1 Table 3.14/3.13
  slab_twoway_moments: "m_{sx} = \\beta_{sx}\\,n\\,l_x^{2},\\quad m_{sy} = \\beta_{sy}\\,n\\,l_x^{2}",
  // rc slab DDM (struct.rc_slab_ddm) — ACI 318-19 Direct Design Method §8.10
  slab_ddm_limits:
    "\\text{spans} \\ge 3,\\quad \\dfrac{l_{long}}{l_{short}} \\le 2.0,\\quad \\dfrac{L}{D} \\le 2.0",
  slab_ddm_m0: "M_o = \\dfrac{q_u\\,l_2\\,l_n^{2}}{8}",
  slab_ddm_longitudinal:
    "M_{neg,int} = 0.65\\,M_o,\\quad M_{pos,int} = 0.35\\,M_o",
  slab_ddm_lateral: "M_{col} = f\\,M,\\quad M_{mid} = (1 - f)\\,M",
  slab_ddm_steel:
    "R_n = \\dfrac{M_u}{\\phi\\,b\\,d^{2}},\\quad \\rho = \\dfrac{0.85 f'_c}{f_y}\\left(1-\\sqrt{1-\\dfrac{2 R_n}{0.85 f'_c}}\\right),\\quad A_s = \\rho\\,b\\,d",
  slab_ddm_min_steel: "A_{s,min} = \\rho_{min}\\,A_g,\\quad \\rho_{min} = \\max(0.0018\\cdot 420/f_y,\\,0.0014)\\ (f_y \\ge 420\\ \\mathrm{MPa}),\\quad 0.0020\\ (f_y < 420)",
  slab_ddm_beam_shear:
    "\\phi V_c = \\phi\\cdot 0.66\\,\\lambda_s\\,\\lambda\\,\\rho_w^{1/3}\\,\\sqrt{f'_c}\\,b_w\\,d \\le \\phi\\cdot 0.42\\,\\sqrt{f'_c}\\,b_w\\,d,\\quad \\phi = 0.75",
  slab_ddm_punching:
    "\\phi V_c = \\phi\\cdot\\min\\!\\left(0.33,\\ 0.17(1+\\tfrac{2}{\\beta}),\\ 0.083(2+\\tfrac{\\alpha_s d}{b_0})\\right)\\lambda_s\\,\\lambda\\,\\sqrt{f'_c}\\,b_0\\,d,\\quad \\phi = 0.75",
  slab_ddm_thickness:
    "h \\ge h_{min} = \\max\\!\\left(\\dfrac{l_{n,long}}{\\text{divisor}},\\, 125\\,\\text{mm}\\right)",
  slab_ddm_utilisation:
    "U = \\max\\!\\left(\\dfrac{V_u}{\\phi V_c},\\ \\dfrac{V_{u,p}}{\\phi V_{c,p}},\\ \\dfrac{h_{min}}{h}\\right)",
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
  manning_normal_depth: "Q(y) = \\dfrac{1}{n}\\,A(y)\\,R(y)^{2/3}\\,S^{1/2}",
  // pump sizing (hyd.pump_sizing)
  pump_area: "A = \\dfrac{\\pi}{4}\\,D^{2}",
  pump_velocity: "V = \\dfrac{Q}{A}",
  pump_reynolds: "Re = \\dfrac{V\\,D}{\\nu}",
  pump_friction_laminar: "f = \\dfrac{64}{Re}",
  pump_friction_colebrook:
    "\\dfrac{1}{\\sqrt f} = -2\\log_{10}\\!\\left(\\dfrac{\\varepsilon}{3.7 D} + \\dfrac{2.51}{Re\\sqrt f}\\right)",
  pump_friction_swamee_jain:
    "f = \\dfrac{0.25}{\\left[\\log_{10}\\!\\left(\\dfrac{\\varepsilon}{3.7 D} + \\dfrac{5.74}{Re^{0.9}}\\right)\\right]^{2}}",
  pump_darcy_weisbach: "h_f = f\\,\\dfrac{L}{D}\\,\\dfrac{V^{2}}{2g}",
  pump_hazen_williams: "h_f = \\dfrac{10.67\\,L\\,Q^{1.852}}{C^{1.852}\\,D^{4.87}}",
  pump_minor_losses: "h_{minor} = \\textstyle\\sum K\\,\\dfrac{V^{2}}{2g}",
  pump_total_dynamic_head: "H = H_{static} + h_f + h_{minor} + H_{residual}",
  pump_water_power: "P_w = \\rho\\,g\\,Q\\,H",
  pump_shaft_power: "P = \\dfrac{P_w}{\\eta}",
  pump_npsh_available: "NPSH_a = H_{atm} - H_{vap} + z_{suction} - h_{f,suction}",
  // water demand (hyd.water_demand)
  demand_average: "ADD = P \\cdot q",
  demand_peak_day: "Q_{peak,day} = ADD_{gross} \\cdot f_{day}",
  demand_peak_hour: "Q_{peak,hour} = ADD_{gross} \\cdot f_{hour}",
  demand_storage: "V = Q_{peak,day} \\cdot t_{storage} + V_{fire}",
  // sewer design (hyd.sewer_design)
  sewer_circular_angle: "\\theta = 2\\arccos\\!\\left(1 - \\dfrac{2y}{D}\\right)",
  sewer_circular_area: "A = \\dfrac{D^{2}}{8}\\,(\\theta - \\sin\\theta)",
  sewer_circular_perimeter: "P = \\dfrac{D\\,\\theta}{2}",
  sewer_hydraulic_radius: "R = \\dfrac{A}{P}",
  sewer_manning_velocity: "V = \\dfrac{1}{n}\\,R^{2/3}\\,S^{1/2}",
  sewer_discharge: "Q = V\\,A",
  sewer_full_capacity: "Q_{full} = V_{full}\\,A_{full},\\quad A_{full} = \\dfrac{\\pi D^{2}}{4}",
  sewer_design_diameter: "Q_{full}(D) \\ge Q_{design}",
  sewer_required_slope: "S = \\left(\\dfrac{Q\\,n}{A\\,R^{2/3}}\\right)^{2}",
  // concrete compressive strength (mat.concrete_strength)
  specimen_area: "A = d^2 \\;\\text{(cube)}\\quad A = \\dfrac{\\pi D^2}{4}\\;\\text{(cylinder)}",
  // bar bending schedule (general.bar_bending_schedule)
  bbs_mark_weight: "L_c = \\sum s_i + h,\\quad w = \\frac{d^2}{162},\\quad W = w\\,L_c\\,n",
  bbs_total_weight: "W_{tot} = \\sum W,\\quad W_{waste} = W_{tot}\\left(1 + \\frac{p}{100}\\right)",
  // concrete mix design (mat.concrete_mix_design)
  mix_target_strength: "f_{cr} = \\max\\left(f'_c + 1.34s,\\ f'_c + 2.33s - 3.45\\right)",
  mix_cement_content: "C = \\dfrac{W}{w/c}",
  mix_absolute_volumes: "V = \\dfrac{M}{SG \\cdot 1000}",
  mix_aggregates: "V_{agg} = 1 - V_{cement} - V_{water} - V_{air},\\quad M = V \\cdot SG \\cdot 1000",
  mix_yield: "\\sum V = 1.000\\ \\mathrm{m^3},\\quad \\text{ratio} = 1 : \\frac{M_{fine}}{C} : \\frac{M_{coarse}}{C}",
  // earthwork volumes (general.earthwork_volumes)
  earthwork_end_area: "V = L\\,\\frac{A_1 + A_2}{2}",
  earthwork_prismoidal: "V = \\frac{L}{6}\\left(A_1 + 4A_m + A_2\\right)",
  earthwork_net: "V_{net} = V_{cut} - V_{fill}",
  // beam deflection (struct.beam_deflection)
  beam_defl_ei: "EI = E \\cdot I",
  beam_defl_value: "\\delta_{max} = \\frac{5wL^4}{384EI}",
  beam_defl_limit: "\\frac{L}{\\delta},\\quad \\delta_{allow} = \\frac{L}{\\mathrm{limit}}",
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
  // load combinations (struct.load_combinations) — EN 1990 Eq. 6.10 / SLS and ASCE 7 LRFD/ASD
  ec0_uls_610: "E_d = \\gamma_G\\,G_k + \\gamma_Q\\,Q_{k,1} + \\sum \\gamma_Q\\,\\psi_{0,i}\\,Q_{k,i}",
  ec0_sls_characteristic: "E_d = G_k + Q_{k,1} + \\sum \\psi_{0,i}\\,Q_{k,i}",
  ec0_sls_frequent: "E_d = G_k + \\psi_{1,1}\\,Q_{k,1} + \\sum \\psi_{2,i}\\,Q_{k,i}",
  ec0_sls_quasi_permanent: "E_d = G_k + \\sum \\psi_{2,i}\\,Q_{k,i}",
  ec0_psi_factors: "\\psi_0,\\ \\psi_1,\\ \\psi_2\\ \\text{per imposed-load category (EN 1990 Table A1.1)}",
  asce_lrfd: "\\text{ASCE 7-16 §2.3 (LRFD): } 1.4D;\\ 1.2D+1.6L+0.5(L_r,S,R);\\ 1.2D+1.0W+L+0.5(L_r,S,R);\\ 1.2D+1.0E+L+0.2S;\\ 0.9D+1.0W;\\ 0.9D+1.0E",
  asce_asd: "\\text{ASCE 7-16 §2.4 (ASD): } D;\\ D+L;\\ D+(L_r,S,R);\\ D+0.75L+0.75(L_r,S,R);\\ D+(0.6W,0.7E);\\ 0.6D+0.6W;\\ 0.6D+0.7E",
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
  // rc column biaxial bending (struct.rc_column, BS 8110-1 §3.8.4.5) — eq 40/41.
  // The Table 3.22 lookup lives in the step label + substituted text
  // (both linkified); it must not sit inside this KaTeX, where no link
  // can reach it.
  rc_col_biaxial_beta:
    "\\beta = \\beta\\left(\\dfrac{N}{b\\,h\\,f_{cu}}\\right)",
  rc_col_biaxial_mry: "M_{Ry} = M(c_y)\\big|_{N(c_y) = N_{Ed}}",
  rc_col_biaxial_equiv:
    "M_x' = M_x + \\beta\\,\\dfrac{h'}{b'}\\,M_y \\;\\; \\text{or} \\;\\; M_y' = M_y + \\beta\\,\\dfrac{b'}{h'}\\,M_x",
  rc_col_biaxial:
    "M_x' = M_x + \\beta\\,\\dfrac{h'}{b'}\\,M_y \\;\\; \\text{or} \\;\\; M_y' = M_y + \\beta\\,\\dfrac{b'}{h'}\\,M_x",
  rc_col_biaxial_utilization: "U = \\dfrac{M'}{M_{R,gov}}",
  // bearing capacity (geotech.bearing_capacity) — three-term superposition
  bc_factors:
    "N_q = e^{\\pi\\tan\\varphi}\\tan^2\\!\\left(45+\\tfrac{\\varphi}{2}\\right),\\; N_c = (N_q-1)\\cot\\varphi,\\; N_\\gamma",
  bc_meyerhof_general:
    "q_{ult} = c\\,N_c s_c d_c i_c + q\\,N_q s_q d_q i_q + \\tfrac12\\,\\gamma B\\,N_\\gamma s_\\gamma d_\\gamma i_\\gamma",
  bc_terzaghi_general:
    "q_{ult} = c\\,N_c s_c + q\\,N_q s_q + \\tfrac12\\,\\gamma B\\,N_\\gamma s_\\gamma",
  bc_ec7_general:
    "q_{Rd} = c_d\\,N_c s_c i_c + q\\,N_q s_q i_q + \\tfrac12\\,\\gamma B\\,N_\\gamma s_\\gamma i_\\gamma",
  // highway horizontal curve & superelevation (trn.horizontal_curve) — point-mass closure
  hc_superelevation_eq:
    "e + f = \\dfrac{V^{2}}{K\\,R},\\quad K = 127\\;(\\text{metric}),\\;15\\;(\\text{US})",
  hc_min_radius: "R_{\\min} = \\dfrac{V^{2}}{K\\,(e_{\\max} + f_{\\max})}",
  hc_no_superelevation_radius: "R_{nc} = \\dfrac{V^{2}}{K\\,f_{\\max}}",
  hc_superelevation: "e = \\dfrac{V^{2}}{K\\,R} - f",
  hc_safe_speed: "V = \\sqrt{K\\,R\\,(e + f_{\\max})}",
  hc_side_friction: "f = \\dfrac{V^{2}}{K\\,R} - e",
  hc_sight_clearance: "M = R\\left[1 - \\cos\\dfrac{S}{2R}\\right]",
  hc_runoff_length: "L_r = \\dfrac{w\\,n\\,e}{\\Delta}",
  // one-dimensional primary consolidation (geotech.consolidation) — Terzaghi
  cons_settlement_nc: "S_c = \\dfrac{H_0}{1+e_0}\\,C_c\\,\\log_{10}\\dfrac{\\sigma'_f}{\\sigma'_0}",
  cons_settlement_oc: "S_c = \\dfrac{H_0}{1+e_0}\\,C_r\\,\\log_{10}\\dfrac{\\sigma'_f}{\\sigma'_0}\\quad(\\sigma'_f \\le \\sigma'_p)",
  cons_settlement_oc_crossing:
    "S_c = \\dfrac{H_0}{1+e_0}\\left[C_r\\,\\log_{10}\\dfrac{\\sigma'_p}{\\sigma'_0} + C_c\\,\\log_{10}\\dfrac{\\sigma'_f}{\\sigma'_p}\\right]",
  cons_settlement_mv: "S_c = m_v\\,\\Delta\\sigma'\\,H_0",
  cons_ocr: "OCR = \\dfrac{\\sigma'_p}{\\sigma'_0}",
  cons_time_factor: "T_v = \\dfrac{c_v\\,t}{H_{dr}^{2}},\\quad H_{dr} = H_0/2\\;(\\text{double}),\\;H_0\\;(\\text{single})",
  cons_degree_terzaghi:
    "T_v = \\tfrac{\\pi}{4}U^{2}\\;(U\\le 60\\%),\\quad U\\% = 100 - 10^{(1.781 - T_v)/0.933}\\;(U>60\\%)",
  cons_cv_oedometer: "c_v = \\dfrac{T_v\\,H_{dr}^{2}}{t}",
  // discrete (Type I) particle settling (env.sedimentation) — Stokes / Newton drag
  sed_fluid_props: "\\rho,\\ \\mu = f(T);\\qquad \\nu = \\dfrac{\\mu}{\\rho}",
  sed_stokes: "v_s = \\dfrac{g\\,(\\rho_p - \\rho)\\,d^{2}}{18\\,\\mu}",
  sed_reynolds: "Re_p = \\dfrac{v_s\\,d}{\\nu} = \\dfrac{\\rho\\,v_s\\,d}{\\mu}",
  sed_drag_cd: "C_D = \\dfrac{24}{Re_p} + \\dfrac{3}{\\sqrt{Re_p}} + 0.34",
  sed_settling_velocity: "v_s = \\sqrt{\\dfrac{4\\,g\\,(\\rho_p - \\rho)\\,d}{3\\,C_D\\,\\rho}}",
  sed_overflow_rate: "v_o = \\dfrac{Q}{A}",
  sed_removal_efficiency: "E = \\min\\!\\left(\\dfrac{v_s}{v_o},\\,1\\right)\\times 100\\%",
  sed_required_area: "v_o = v_s \\;\\Rightarrow\\; A = \\dfrac{Q}{v_s}",
  sed_critical_diameter: "d^{*} = \\sqrt{\\dfrac{18\\,\\mu\\,v_o}{g\\,(\\rho_p - \\rho)}}",
  sed_detention_time: "t_d = \\dfrac{V}{Q} = \\dfrac{A\\,H}{Q}",
  // rapid sand filtration (env.water_filtration) + chlorination (env.water_disinfection)
  "filter-area": "A = \\frac{Q_h}{v}",
  "chlorine-ct": "CT = C \\times t",
  // hydrology (hyd.rational_runoff / hyd.unit_hydrograph / hyd.flood_frequency /
  // hyd.infiltration — Chow, Applied Hydrology)
  "kirpich-tc": "T_c = 0.01947\\,L^{0.77}\\,S^{-0.385}",
  "idf-intensity": "i = i_{IDF}(T_c)",
  "rational-method": "Q_p = \\frac{C\\,i\\,A}{3.6}",
  "specific-discharge": "q = \\frac{Q_p}{A}",
  "rainfall-excess": "P_e = P - L",
  "runoff-volume": "V = P_e\\,A",
  "triangular-peak": "Q_p = \\frac{2V}{T_b}",
  "hydrograph-average": "Q_{avg} = \\frac{V}{T_b}",
  "gumbel-scale": "\\beta = s\\,\\frac{\\sqrt{6}}{\\pi}",
  "gumbel-location": "u = \\bar{Q} - 0.5772\\,\\beta",
  "gumbel-variate": "y_T = -\\ln\\left(-\\ln\\left(1 - \\tfrac{1}{T}\\right)\\right)",
  "gumbel-quantile": "Q_T = u + \\beta\\,y_T",
  "storm-total": "P\\ \\text{(given)}",
  "runoff-depth": "R\\ \\text{(given)}",
  "infiltration-losses": "L = P - R",
  "phi-index": "\\Phi = \\frac{L}{t}",
  // fluid mechanics (hyd.hydrostatic_pressure / hyd.venturi_meter —
  // White, Fluid Mechanics; first principles, no code paths)
  "hydrostatic-pressure": "p = \\rho g h",
  "pressure-force": "F = p_c A",
  "absolute-pressure": "p_{abs} = p_{gauge} + p_{atm}",
  "pressure-head": "h = \\frac{p}{\\rho g}",
  "venturi-area": "A = \\frac{\\pi}{4}D^2",
  "venturi-velocity": "V = \\frac{Q}{A}",
  "venturi-pressure": "\\Delta p = \\tfrac12\\rho\\left(V_2^2 - V_1^2\\right)",
  "venturi-head": "\\Delta h = \\frac{\\Delta p}{\\rho g}",
  // soil phase relationships (geotech.phase_relationships) + pile group
  // (geotech.pile_group) — Das, Geotechnical Engineering; first
  // principles, no code paths.
  "porosity": "n = \\frac{e}{1+e}",
  "degree-of-saturation": "S_r = \\frac{w\\,G_s}{e}",
  "dry-unit-weight": "\\gamma_d = \\frac{G_s\\,\\gamma_w}{1+e}",
  "bulk-unit-weight": "\\gamma = \\gamma_d\\,(1 + w)",
  "group-individual": "Q_{u,ind} = n\\,Q_u",
  "group-block-shaft": "Q_{s,block} = P\\,L\\,f_s",
  "group-block-base": "Q_{b,block} = B_x\\,B_y\\,q_b",
  "group-block-total": "Q_{u,block} = Q_{s,block} + Q_{b,block}",
  "group-governs": "Q_{u,group} = \\min(Q_{u,ind},\\,Q_{u,block})",
  // strength of materials (struct.axial_stress / struct.bending_stress /
  // struct.shear_stress / struct.torsion — Gere & Goodno, Mechanics of
  // Materials; first-principles mechanics, no code paths)
  "axial-stress": "\\sigma = \\frac{P}{A}",
  "hookes-law": "\\epsilon = \\frac{\\sigma}{E}",
  "axial-deformation": "\\delta = \\epsilon L",
  "axial-deformation-check": "\\delta = \\frac{PL}{AE}",
  "second-moment": "I = \\frac{bd^3}{12}",
  "section-modulus": "Z = \\frac{I}{y_{max}} = \\frac{bd^2}{6}",
  "bending-stress": "\\sigma_{max} = \\frac{M}{Z}",
  "flexure-formula": "\\sigma = \\frac{My}{I}",
  "shear-stress-average": "\\tau_{avg} = \\frac{V}{A}",
  "shear-stress-rect": "\\tau_{max} = 1.5\\,\\frac{V}{A}",
  "shear-stress-profile": "\\tau = 0 \\text{ at } y = \\pm d/2",
  "shear-stress-vqib": "\\tau = \\frac{VQ}{Ib}",
  "polar-moment": "J = \\frac{\\pi d^4}{32}",
  "torsion-stress": "\\tau = \\frac{Tr}{J}",
  "torsion-stress-mid": "\\tau_{mid} = \\frac{Tr_{mid}}{J}",
  "angle-of-twist": "\\phi = \\frac{TL}{GJ}",
  // engineering mathematics (math.beam_calculus / math.linear_system_2x2 /
  // math.beam_ode — Stewart, Calculus; Kreyszig, Advanced Engineering
  // Mathematics; first-principles maths, no code paths)
  "beam-reactions": "R_A = \\frac{wL}{2}",
  "shear-function": "V(x) = R_A - wx",
  "max-moment-location": "x = \\frac{L}{2}",
  "max-moment": "M_{max} = \\frac{wL^2}{8}",
  "shear-area": "\\int_0^L V\\,dx = \\left[R_A x - \\frac{w}{2}x^2\\right]_0^L",
  trapezoidal: "A \\approx h\\left(\\tfrac12 M_0 + M_1 + \\cdots + M_{n-1} + \\tfrac12 M_n\\right)",
  simpson: "A \\approx \\frac{h}{3}\\left(M_0 + 4M_1 + 2M_2 + 4M_3 + \\cdots + M_n\\right)",
  "matrix-determinant": "\\det A = a_1 b_2 - b_1 a_2",
  "cramer-rule": "x = \\frac{\\det\\begin{pmatrix}c_1 & b_1\\\\ c_2 & b_2\\end{pmatrix}}{\\det A}",
  "matrix-substitute": "y = \\frac{c_2 - a_2 x}{b_2}",
  "beam-ode-setup": "EI\\,y'' = M(x)",
  "beam-ode-slope": "EI\\,y' = \\frac{R_A}{2}x^2 - \\frac{w}{6}x^3 + C_1",
  "beam-ode-deflection": "EI\\,y = \\frac{R_A}{6}x^3 - \\frac{w}{24}x^4 + C_1 x + C_2",
  "beam-ode-constants": "y(0) = 0,\\quad y(L) = 0",
  "beam-ode-value": "\\delta_{mid} = \\frac{|EI\\,y|_{mid}}{EI}",
  // differential (spirit) levelling reduction (svy.levelling)
  lvl_rf: "RL_i = RL_{i-1} + \\text{rise} - \\text{fall},\\quad \\text{diff} = r_{i-1} - r_i",
  lvl_hpc: "HPC = RL + BS\\quad(\\text{one per instrument set-up})",
  lvl_col: "RL_i = HPC - (\\text{IS or FS})_i",
  lvl_arith_check: "\\sum BS - \\sum FS = RL_{\\text{last}} - RL_{\\text{first}}",
  lvl_rf_check: "\\sum \\text{Rise} - \\sum \\text{Fall} = RL_{\\text{last}} - RL_{\\text{first}}",
  lvl_col_check: "\\sum RL_{\\text{reduced}} = \\sum HPC\\cdot n_i - \\sum (IS + FS)",
  lvl_misclosure: "e = RL_{\\text{computed}} - RL_{\\text{known}}",
  lvl_permissible: "|e| \\le e_{\\text{allow}}",
  lvl_adjustment: "RL_i' = RL_i - e\\cdot w_i,\\quad w_0=0,\\ w_n=1",
  // planar pin-jointed truss — method of joints & method of sections (struct.truss)
  truss_determinacy: "m + r = 2j\\quad(\\text{determinate};\\ r\\ge 3)",
  truss_member_length:
    "L=\\sqrt{\\Delta x^{2}+\\Delta y^{2}},\\quad (\\cos\\theta,\\ \\sin\\theta)=\\left(\\tfrac{\\Delta x}{L},\\ \\tfrac{\\Delta y}{L}\\right)",
  truss_reactions: "\\sum F_x = 0,\\qquad \\sum F_y = 0,\\qquad \\sum M_{O} = 0",
  truss_joint_equilibrium:
    "\\sum F_x = \\sum_i F_i\\cos\\theta_i = 0,\\qquad \\sum F_y = \\sum_i F_i\\sin\\theta_i = 0",
  truss_member_projection:
    "F_{x,i} = F_i\\cos\\theta_i,\\qquad F_{y,i} = F_i\\sin\\theta_i",
  truss_method_joints:
    "\\sum F_x = 0,\\ \\sum F_y = 0 \\text{ at every joint};\\quad \\text{tension } +ve;\\quad m + r = 2j",
  truss_method_sections:
    "\\text{one cut through 3 members},\\ \\sum M_{O}=0 \\text{ about where the other two meet}",
  truss_zero_force:
    "\\text{unloaded 2-member joint} \\Rightarrow \\text{both zero};\\ \\text{unloaded joint, 2 collinear} \\Rightarrow \\text{3rd zero}",
  truss_sign_convention:
    "F_i > 0 \\Rightarrow \\text{tension (member pulls joints)};\\quad F_i < 0 \\Rightarrow \\text{compression}",
  // planar rigid-jointed frame — direct stiffness method (struct.frame_2d)
  frame_determinacy: "3m + r - 3j\\quad(\\text{indeterminacy; stiffness method solves it})",
  frame_section: "I = \\tfrac{bh^{3}}{12}\\quad\\text{or Blueprints steel profile}",
  frame_equilibrium: "\\sum F_x = 0,\\qquad \\sum F_y = 0,\\qquad \\sum M_{O} = 0",
  frame_reactions: "\\mathbf{K\\,u = F}\\quad\\text{(global stiffness, joint displacements, applied loads)}",
  frame_member_forces:
    "N,\\ V,\\ M\\ \\text{at each member end; axial tension } +ve,\\ \\text{moment sagging } +ve",
  frame_max_moment: "M_{\\max} = \\max |M(x)|,\\qquad \\delta_{\\max} = \\max |\\delta(x)|",
  frame_deflection: "\\delta(x) = \\int\\!\\int \\tfrac{M(x)}{EI}\\,dx\\,dx",
  frame_stiffness:
    "\\mathbf{K\\,u = F};\\quad \\text{reactions from equilibrium at restrained joints}",
  // steel tension member (struct.steel_tension) — EC3 §6.2.3 / BS 5950-1
  // §4.6 / AISC 360 Ch. D
  "tension-gross-area": "A = b\\,t",
  "tension-net-area": "A_{net} = A - n\\,d_0\\,t",
  "tension-effective-area": "A_e = K_e\\,A_{net}",
  "tension-plastic": "N_{pl,Rd} = \\dfrac{A\\,f_y}{\\gamma_{M0}}",
  "tension-ultimate": "N_{u,Rd} = \\dfrac{0.9\\,A_{net}\\,f_u}{\\gamma_{M2}}",
  "tension-governs": "N_{t,Rd} = \\min(N_{pl,Rd},\\,N_{u,Rd})",
  "tension-bs5950-gross": "P_t = p_y\\,A",
  "tension-bs5950-net": "P_t = p_y\\,A_e,\\quad A_e = K_e\\,A_{net}",
  "tension-aisc-yield": "\\phi_t P_n = 0.90\\,F_y\\,A_g",
  "tension-aisc-rupture": "\\phi_t P_n = 0.75\\,F_u\\,A_e",
  // bolted connection (struct.steel_bolted_connection) — EC3 §3.6 /
  // BS 5950-1 §6.3 / AISC 360 Ch. J
  "bolt-shear": "F_{v,Rd} = \\dfrac{\\alpha_v\\,f_{ub}\\,A_s}{\\gamma_{M2}}",
  "bolt-bearing": "F_{b,Rd} = \\dfrac{k_1\\,\\alpha_b\\,f_u\\,d\\,t}{\\gamma_{M2}}",
  "bolt-group": "F_{Rd} = n\\,\\min(F_{v,Rd},\\,F_{b,Rd})",
  "connection-governs": "F_{Rd} < N_{t,Rd}\\ \\text{(connection governs)}",
  "bolt-shear-bs5950": "P_s = p_s\\,A_s",
  "bolt-bearing-bs5950": "P_{bs} = k_{bs}\\,d\\,t\\,p_{bs} \\le 0.5\\,k_{bs}\\,e\\,t\\,p_{bs}",
  "bolt-shear-aisc": "\\phi R_n = 0.75\\,F_{nv}\\,A_b",
  "bolt-bearing-aisc": "R_n = \\min(1.2\\,L_c\\,t\\,F_u,\\ 2.4\\,d\\,t\\,F_u)",
};

const deg = (u?: string | null) => (u === "deg" ? "°" : (u ?? null));

type EngineResult = { key: string; symbol?: string; label?: string; value: number; unit: string; classification?: string };
type EngineParam = { symbol: string; name: string; value?: string | number | null; unit?: string | null; role?: string; note?: string | null };
type EnginePlot = Record<string, unknown> & { kind?: string };

type EngineResponse = {
  status: string;
  errors?: { msg?: string }[];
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
    advisory?: boolean;
  }[];
  plots?: EnginePlot[];
  checks: { name: string; passed: boolean; detail: string; level?: string }[];
  limitations?: string[];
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

/** The engine emits plots[] (snake_case); the UI renders one plot (camelCase). Exported so example files and smoke scripts can map a raw engine plot through exactly the mapping the UI uses. */
export function mapPlot(e: EngineResponse): PlotSpec | null {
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
  if (p.kind === "axial_bar") {
    return {
      kind: "axial_bar",
      P: p.P as number,
      A: p.A as number,
      E: p.E as number,
      L: p.L as number,
      sigma: p.sigma as number,
      epsilon: p.epsilon as number,
      delta: p.delta as number,
      sideMm: p.side_mm as number,
      tension: p.tension as boolean,
      lengthUnit: p.length_unit as string,
      forceUnit: p.force_unit as string,
      stressUnit: p.stress_unit as string,
    };
  }
  if (p.kind === "stress_profile") {
    const raw = (p.profile as { y?: number; r?: number; sigma?: number; tau?: number }[]) ?? [];
    return {
      kind: "stress_profile",
      distribution: p.distribution as "linear" | "parabolic" | "radial",
      shape: p.shape as "rectangular" | "circular",
      b: (p.b as number | null) ?? null,
      d: p.d as number,
      moment: (p.moment as number | null) ?? null,
      sigmaMax: (p.sigma_max as number | null) ?? null,
      V: (p.V as number | null) ?? null,
      tauAvg: (p.tau_avg as number | null) ?? null,
      tauMax: (p.tau_max as number | null) ?? null,
      T: (p.T as number | null) ?? null,
      L: (p.L as number | null) ?? null,
      phiDeg: (p.phi_deg as number | null) ?? null,
      profile: raw.map((q) => ({ x: q.y ?? q.r ?? 0, value: q.sigma ?? q.tau ?? 0 })),
      lengthUnit: p.length_unit as string,
      stressUnit: p.stress_unit as string,
      momentUnit: (p.moment_unit as string) ?? "kN·m",
      forceUnit: (p.force_unit as string) ?? "kN",
    };
  }
  if (p.kind === "tension_bar") {
    return {
      kind: "tension_bar",
      b: p.b as number,
      t: p.t as number,
      nHoles: p.n_holes as number,
      d0: p.d0 as number,
      A: p.A as number,
      ANet: p.A_net as number,
      ntRd: p.N_t_Rd as number,
      governing: p.governing as string,
      lengthMm: p.length_mm as number,
      lengthUnit: p.length_unit as string,
      forceUnit: p.force_unit as string,
    };
  }
  if (p.kind === "steel_column") {
    return {
      kind: "steel_column",
      heightMm: p.height_mm as number,
      lEx: p.L_ex as number,
      lEy: p.L_ey as number,
      lambdaX: p.lambda_x as number,
      lambdaY: p.lambda_y as number,
      governingAxis: p.governing_axis as string,
      pC: p.P_c as number,
      axialLoad: (p.axial_load as number | null) ?? null,
      utilisation: (p.utilisation as number | null) ?? null,
      bf: (p.bf as number | null) ?? null,
      D: (p.D as number | null) ?? null,
      tf: (p.tf as number | null) ?? null,
      tw: (p.tw as number | null) ?? null,
      lengthUnit: p.length_unit as string,
      forceUnit: p.force_unit as string,
    };
  }
  if (p.kind === "bolted_connection") {
    return {
      kind: "bolted_connection",
      nBolts: p.n_bolts as number,
      rows: p.rows as number,
      cols: p.cols as number,
      d: p.d as number,
      d0: p.d0 as number,
      t: p.t as number,
      b: p.b as number,
      e1: p.e1 as number,
      e2: p.e2 as number,
      p1: p.p1 as number,
      p2: p.p2 as number,
      lengthMm: p.length_mm as number,
      fVRd: p.F_v_Rd as number,
      fBRd: p.F_b_Rd as number,
      fRd: p.F_Rd as number,
      governing: p.governing as string,
      memberResistance: (p.member_resistance as number | null) ?? null,
      lengthUnit: p.length_unit as string,
      forceUnit: p.force_unit as string,
    };
  }
  if (p.kind === "wind_load") {
    return {
      kind: "wind_load",
      B: p.B as number,
      H: p.H as number,
      depth: p.depth as number,
      pWindward: p.p_windward as number,
      pLeeward: p.p_leeward as number,
      fWind: p.F_wind as number,
      fExternal: p.F_external as number,
      code: p.code as string,
      lengthUnit: p.length_unit as string,
      pressureUnit: p.pressure_unit as string,
      forceUnit: p.force_unit as string,
    };
  }
  if (p.kind === "seismic_load") {
    return {
      kind: "seismic_load",
      H: p.H as number,
      V: p.V as number,
      T: p.T as number,
      code: p.code as string,
      storeys: (p.storeys as { height: number; force: number }[] | null) ?? null,
      lengthUnit: p.length_unit as string,
      forceUnit: p.force_unit as string,
    };
  }
  if (p.kind === "load_combinations") {
    return {
      kind: "load_combinations",
      code: p.code as string,
      effectLabel: p.effect_label as string,
      effectUnit: p.effect_unit as string,
      groups: p.groups as {
        label: string;
        bars: { label: string; value: number; governing: boolean }[];
      }[],
    };
  }
  if (p.kind === "permeability_test") {
    return {
      kind: "permeability_test",
      mode: p.mode as "constant_head" | "falling_head" | "hazen",
      kMs: p.k_ms as number,
      kCmS: p.k_cm_s as number,
      band: p.band as string,
      lengthMm: (p.length_mm as number | null) ?? null,
      areaMm2: (p.area_mm2 as number | null) ?? null,
      diameterMm: (p.diameter_mm as number | null) ?? null,
      timeS: (p.time_s as number | null) ?? null,
      volumeCm3: (p.volume_cm3 as number | null) ?? null,
      headMm: (p.head_mm as number | null) ?? null,
      standpipeAreaMm2: (p.standpipe_area_mm2 as number | null) ?? null,
      standpipeDiameterMm: (p.standpipe_diameter_mm as number | null) ?? null,
      h1Mm: (p.h1_mm as number | null) ?? null,
      h2Mm: (p.h2_mm as number | null) ?? null,
      d10Mm: (p.d10_mm as number | null) ?? null,
      hazenC: (p.hazen_c as number | null) ?? null,
    };
  }
  if (p.kind === "cbr_curve") {
    const pts = (arr: unknown) =>
      ((arr as { penetration_mm: number; load_kN: number }[] | undefined) ?? []).map((q) => ({
        penetrationMm: q.penetration_mm,
        loadKN: q.load_kN,
      }));
    return {
      kind: "cbr_curve",
      testPoints: pts(p.test_points),
      standardPoints: pts(p.standard_points),
      cbr25: p.cbr_2_5 as number,
      cbr50: p.cbr_5_0 as number,
      governing: p.governing as number,
      governingAt: p.governing_at as string,
      mr: (p.mr as number | null) ?? null,
      description: p.description as string,
    };
  }
  if (p.kind === "settlement_profile") {
    return {
      kind: "settlement_profile",
      method: p.method as "elastic" | "schmertmann",
      shape: p.shape as string,
      B: p.B as number,
      L: p.L as number,
      Df: p.Df as number,
      q: p.q as number,
      position: (p.position as string | null) ?? null,
      IFactor: (p.I_factor as number | null) ?? null,
      sIMm: p.S_i_mm as number,
      sCMm: (p.S_c_mm as number | null) ?? null,
      sTotalMm: p.S_total_mm as number,
      sAllowMm: p.S_allow_mm as number,
      utilisation: p.utilisation as number,
      layers: ((p.layers as { top_m: number; bottom_m: number; E_MPa: number }[] | undefined) ?? []).map(
        (l) => ({ topM: l.top_m, bottomM: l.bottom_m, EMPa: l.E_MPa }),
      ),
      izPoints: ((p.iz_points as { z_m: number; iz: number }[] | null) ?? null)?.map((q) => ({
        zM: q.z_m,
        iz: q.iz,
      })) ?? null,
      izp: (p.izp as number | null) ?? null,
      zpM: (p.zp_m as number | null) ?? null,
      zinfM: (p.zinf_m as number | null) ?? null,
    };
  }
  if (p.kind === "phase_diagram") {
    return {
      kind: "phase_diagram",
      e: p.e as number,
      wPct: p.w_pct as number,
      Gs: p.Gs as number,
      gammaW: p.gamma_w as number,
      nPct: p.n_pct as number,
      srPct: p.Sr_pct as number,
      gammaD: p.gamma_d as number,
      gamma: p.gamma as number,
      Vs: p.Vs as number,
      Vw: p.Vw as number,
      Va: p.Va as number,
      Vv: p.Vv as number,
      Vt: p.Vt as number,
      Ms: p.Ms as number,
      Mw: p.Mw as number,
    };
  }
  if (p.kind === "spt_cpt") {
    return {
      kind: "spt_cpt",
      mode: p.mode as "spt" | "cpt",
      N: (p.N as number | null) ?? null,
      N60: (p.N60 as number | null) ?? null,
      N1_60: (p.N1_60 as number | null) ?? null,
      CE: (p.CE as number | null) ?? null,
      CR: (p.CR as number | null) ?? null,
      CS: (p.CS as number | null) ?? null,
      CB: (p.CB as number | null) ?? null,
      Cn: (p.Cn as number | null) ?? null,
      soil: (p.soil as string | null) ?? null,
      qt: (p.qt as number | null) ?? null,
      sigmaV: (p.sigma_v as number | null) ?? null,
      sigmaVEff: (p.sigma_v_eff as number | null) ?? null,
      fs: (p.fs as number | null) ?? null,
      phi: (p.phi as number | null) ?? null,
      Dr: (p.Dr as number | null) ?? null,
      su: (p.su as number | null) ?? null,
      Ic: (p.Ic as number | null) ?? null,
      Fr: (p.Fr as number | null) ?? null,
      Qt: (p.Qt as number | null) ?? null,
      zone: (p.zone as string | null) ?? null,
    };
  }
  if (p.kind === "pile_capacity") {
    const cap = p.cap as
      | {
          B_m: number;
          L_m: number;
          bc_m: number;
          hc_m: number;
          d_m: number;
          h_m: number | null;
          n_piles: number;
          spacing_m: number;
          M_face: number;
          As_req: number;
          V_Ed: number;
          V_Rd: number | null;
          v_Ed: number;
          v_Rd: number;
          U_cap: number;
        }
      | null
      | undefined;
    return {
      kind: "pile_capacity",
      D: p.D as number,
      L: p.L as number,
      soil: p.soil as string,
      code: p.code as string,
      Q: (p.Q as number | null) ?? null,
      Qs: p.Qs as number,
      Qb: p.Qb as number,
      Qult: p.Qult as number,
      allowable: (p.allowable as number | null) ?? null,
      allowableLabel: p.allowable_label as string,
      fs: p.fs as number,
      qb: p.qb as number,
      utilisation: (p.utilisation as number | null) ?? null,
      curve: ((p.curve as { z_m: number; Qs_kN: number; Qb_kN: number; Qult_kN: number }[] | undefined) ?? []).map(
        (q) => ({ zM: q.z_m, QsKN: q.Qs_kN, QbKN: q.Qb_kN, QultKN: q.Qult_kN }),
      ),
      cap: cap
        ? {
            Bm: cap.B_m,
            Lm: cap.L_m,
            bcM: cap.bc_m,
            hcM: cap.hc_m,
            dM: cap.d_m,
            hM: cap.h_m ?? null,
            nPiles: cap.n_piles,
            spacingM: cap.spacing_m,
            MFace: cap.M_face,
            AsReq: cap.As_req,
            VEd: cap.V_Ed,
            VRd: cap.V_Rd ?? null,
            vEd: cap.v_Ed,
            vRd: cap.v_Rd,
            UCap: cap.U_cap,
          }
        : null,
    };
  }
  if (p.kind === "pile_group") {
    return {
      kind: "pile_group",
      rows: p.rows as number,
      cols: p.cols as number,
      n: p.n as number,
      spacing: p.spacing as number,
      D: p.D as number,
      L: p.L as number,
      Bx: p.Bx as number,
      By: p.By as number,
      QuSingle: p.Qu_single as number,
      QuInd: p.Qu_ind as number,
      QsBlock: p.Qs_block as number,
      QbBlock: p.Qb_block as number,
      QuBlock: p.Qu_block as number,
      QuGroup: p.Qu_group as number,
      governs: p.governs as string,
      fs: p.fs as number,
      qb: p.qb as number,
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
  if (p.kind === "shear_stirrups") {
    return {
      kind: "shear_stirrups",
      code: (p.code as string) ?? "BS8110",
      shape: (p.shape as string) ?? "rectangular",
      bw: p.bw as number,
      d: p.d as number,
      VRd: (p.V_Rd as number | null) ?? null,
      VEd: (p.V_Ed as number | null) ?? null,
      aswS: (p.asw_s as number | null) ?? null,
      vc: (p.vc as number | null) ?? null,
      Vc: (p.V_c as number | null) ?? null,
      Vs: (p.V_s as number | null) ?? null,
      VRdMax: (p.V_Rd_max as number | null) ?? null,
      s: (p.s as number | null) ?? null,
      sSource: (p.s_source as string) ?? "display",
      asw: (p.asw as number | null) ?? null,
      sMax: p.s_max as number,
      sExceedsMax: p.s_exceeds_max === true,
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
      adjusted: (p.adjusted as { e: number; n: number; label: string }[] | null) ?? null,
      raw: (p.raw as { e: number; n: number }[]) ?? [],
      start: (p.start as { e: number; n: number }) ?? { e: 0, n: 0 },
      misclosure: p.misclosure as number,
      withheld: (p.withheld as boolean) ?? false,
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
  if (p.kind === "bearing_capacity") {
    const rawCurve = (p.curve as { B: number; q_ult: number }[]) ?? [];
    const m = (p.marker as { B: number; q_ult: number; label: string }) ?? {
      B: 0,
      q_ult: 0,
      label: "",
    };
    const t = (p.terms as { cohesion: number; surcharge: number; self_weight: number }) ?? {
      cohesion: 0,
      surcharge: 0,
      self_weight: 0,
    };
    return {
      kind: "bearing_capacity",
      method: (p.method as string) ?? "meyerhof",
      shape: (p.shape as string) ?? "strip",
      mode: (p.mode as string) ?? "capacity",
      B: (p.B as number) ?? m.B,
      // Df/L arrived in the engine plot dict in Dec 2026; older stored runs
      // and fallbacks have neither — the footing figures are omitted then.
      Df: (p.Df as number | null) ?? null,
      L: (p.L as number | null) ?? null,
      curve: rawCurve.map((pt) => ({ b: pt.B, qUlt: pt.q_ult })),
      marker: { b: m.B, qUlt: m.q_ult, label: m.label },
      terms: {
        cohesion: t.cohesion,
        surcharge: t.surcharge,
        selfWeight: t.self_weight,
      },
      qUnit: (p.q_unit as string) ?? "kPa",
      bUnit: (p.B_unit as string) ?? "m",
    };
  }
  if (p.kind === "footing_plan") {
    return {
      kind: "footing_plan",
      code: (p.code as string) ?? "BS8110",
      mode: (p.mode as string) ?? "design",
      B: (p.B as number) ?? 0,
      L: (p.L as number) ?? 0,
      bc: (p.bc as number) ?? 0,
      hc: (p.hc as number) ?? 0,
      d: (p.d as number) ?? 0,
      // h arrived in the engine plot dict in Dec 2026; older stored runs
      // and fallbacks have none — the 3D view falls back to d then.
      h: (p.h as number | null) ?? null,
      unit: (p.unit as string) ?? "mm",
      cantileverB: (p.cantilever_B as number) ?? 0,
      cantileverL: (p.cantilever_L as number) ?? 0,
      onewayOffset: (p.oneway_offset as number) ?? 0,
      onewayInsideB: (p.oneway_inside_B as boolean) ?? true,
      onewayInsideL: (p.oneway_inside_L as boolean) ?? true,
      punchOffset: (p.punch_offset as number) ?? 0,
      punchPerimeter: (p.punch_perimeter as number) ?? 0,
      punchCornerRadius: (p.punch_corner_radius as number) ?? 0,
      punchWidth: (p.punch_width as number) ?? 0,
      punchLength: (p.punch_length as number) ?? 0,
      qApplied: (p.q_applied as number) ?? 0,
      mFace: (p.M_face as number) ?? 0,
      asReq: (p.A_s_req as number) ?? 0,
      utilisation: (p.utilisation as number) ?? 0,
    };
  }
  if (p.kind === "strip_footing") {
    return {
      kind: "strip_footing",
      code: (p.code as string) ?? "BS8110",
      mode: (p.mode as string) ?? "design",
      B: (p.B as number) ?? 0,
      t: (p.t as number) ?? 0,
      d: (p.d as number) ?? 0,
      h: (p.h as number | null) ?? null,
      unit: (p.unit as string) ?? "mm",
      cantilever: (p.cantilever as number) ?? 0,
      onewayOffset: (p.oneway_offset as number) ?? 0,
      onewayInside: (p.oneway_inside as boolean) ?? true,
      qApplied: (p.q_applied as number) ?? 0,
      mFace: (p.M_face as number) ?? 0,
      asReq: (p.A_s_req as number) ?? 0,
      vEd: (p.V_Ed as number) ?? 0,
      vRd: (p.V_Rd as number) ?? 0,
      utilisation: (p.utilisation as number) ?? 0,
    };
  }
  if (p.kind === "raft_plan") {
    return {
      kind: "raft_plan",
      code: (p.code as string) ?? "BS8110",
      mode: (p.mode as string) ?? "design",
      B: (p.B as number) ?? 0,
      L: (p.L as number) ?? 0,
      bc: (p.bc as number) ?? 0,
      hc: (p.hc as number) ?? 0,
      d: (p.d as number) ?? 0,
      h: (p.h as number | null) ?? null,
      unit: (p.unit as string) ?? "mm",
      edgeB: (p.edge_B as number) ?? 0,
      edgeL: (p.edge_L as number) ?? 0,
      onewayOffset: (p.oneway_offset as number) ?? 0,
      onewayInsideB: (p.oneway_inside_B as boolean) ?? true,
      onewayInsideL: (p.oneway_inside_L as boolean) ?? true,
      punchOffset: (p.punch_offset as number) ?? 0,
      punchPerimeter: (p.punch_perimeter as number) ?? 0,
      punchCornerRadius: (p.punch_corner_radius as number) ?? 0,
      punchWidth: (p.punch_width as number) ?? 0,
      punchLength: (p.punch_length as number) ?? 0,
      qAvg: (p.q_avg as number) ?? 0,
      qMax: (p.q_max as number) ?? 0,
      qMin: (p.q_min as number) ?? 0,
      mB: (p.M_B as number) ?? 0,
      mL: (p.M_L as number) ?? 0,
      asReq: (p.A_s_req as number) ?? 0,
      utilisation: (p.utilisation as number) ?? 0,
    };
  }
  if (p.kind === "combined_footing") {
    const cols = (p.columns as {
      cx: number; bc: number; hc: number; N: number;
      punch_offset: number; punch_perimeter: number; punch_corner_radius: number;
      punch_width: number; punch_length: number;
      punch_x0: number; punch_x1: number; punch_clipped: boolean;
    }[] | undefined) ?? [];
    return {
      kind: "combined_footing",
      code: (p.code as string) ?? "BS8110",
      shape: (p.shape as string) ?? "rectangular",
      mode: (p.mode as string) ?? "design",
      B: (p.B as number) ?? 0,
      L: (p.L as number) ?? 0,
      B1: (p.B1 as number) ?? 0,
      B2: (p.B2 as number) ?? 0,
      d: (p.d as number) ?? 0,
      h: (p.h as number | null) ?? null,
      unit: (p.unit as string) ?? "mm",
      a1: (p.a1 as number) ?? 0,
      a2: (p.a2 as number) ?? 0,
      xResultant: (p.x_resultant as number) ?? 0,
      columns: cols.map((c) => ({
        cx: c.cx, bc: c.bc, hc: c.hc, N: c.N,
        punchOffset: c.punch_offset, punchPerimeter: c.punch_perimeter,
        punchCornerRadius: c.punch_corner_radius,
        punchWidth: c.punch_width, punchLength: c.punch_length,
        punchX0: c.punch_x0, punchX1: c.punch_x1,
        punchClipped: c.punch_clipped,
      })),
      xPos: (p.x_pos as number) ?? 0,
      mPos: (p.M_pos as number) ?? 0,
      xNeg: (p.x_neg as number) ?? 0,
      mNeg: (p.M_neg as number) ?? 0,
      moment: ((p.moment as { x: number; m: number }[] | undefined) ?? []),
      qApplied: (p.q_applied as number) ?? 0,
      asLongReq: (p.A_s_long_req as number) ?? 0,
      asTransReq: (p.A_s_trans_req as number) ?? 0,
      utilisation: (p.utilisation as number) ?? 0,
    };
  }
  if (p.kind === "slab_oneway") {
    const col = p.column as { N: number; bc: number; hc: number } | null | undefined;
    return {
      kind: "slab_oneway",
      code: (p.code as string) ?? "BS8110",
      mode: (p.mode as string) ?? "design",
      support: (p.support as string) ?? "simply_supported",
      L: (p.L as number) ?? 0,
      w: (p.w as number) ?? 0,
      d: (p.d as number) ?? 0,
      h: (p.h as number | null) ?? null,
      unit: (p.unit as string) ?? "mm",
      mSpan: (p.M_span as number) ?? 0,
      mSup: (p.M_sup as number) ?? 0,
      asReq: (p.A_s_req as number) ?? 0,
      asDist: (p.A_s_dist as number | null) ?? null,
      vEd: (p.V_Ed as number) ?? 0,
      vRd: (p.V_Rd as number) ?? 0,
      dReq: (p.d_req as number) ?? 0,
      column: col ? { N: col.N, bc: col.bc, hc: col.hc } : null,
      utilisation: (p.utilisation as number) ?? 0,
    };
  }
  if (p.kind === "slab_twoway") {
    return {
      kind: "slab_twoway",
      code: (p.code as string) ?? "BS8110",
      edge: (p.edge as string) ?? "interior",
      lx: (p.lx as number) ?? 0,
      ly: (p.ly as number) ?? 0,
      d: (p.d as number) ?? 0,
      dy: (p.dy as number) ?? 0,
      h: (p.h as number | null) ?? null,
      unit: (p.unit as string) ?? "mm",
      mSxSup: (p.M_sx_sup as number) ?? 0,
      mSxSpan: (p.M_sx_span as number) ?? 0,
      mSySup: (p.M_sy_sup as number) ?? 0,
      mSySpan: (p.M_sy_span as number) ?? 0,
      asxReq: (p.A_sx_req as number) ?? 0,
      asyReq: (p.A_sy_req as number) ?? 0,
      vEd: (p.V_Ed as number) ?? 0,
      vRd: (p.V_Rd as number) ?? 0,
      dReq: (p.d_req as number) ?? 0,
      utilisation: (p.utilisation as number) ?? 0,
    };
  }
  if (p.kind === "slab_ddm") {
    return {
      kind: "slab_ddm",
      code: (p.code as string) ?? "ACI",
      l1: (p.l1 as number) ?? 0,
      l2: (p.l2 as number) ?? 0,
      ln: (p.ln as number) ?? 0,
      c1: (p.c1 as number) ?? 0,
      c2: (p.c2 as number) ?? 0,
      spans1: (p.spans_1 as number) ?? 0,
      spans2: (p.spans_2 as number) ?? 0,
      bCol: (p.b_col as number) ?? 0,
      bMid: (p.b_mid as number) ?? 0,
      h: (p.h as number) ?? 0,
      d: (p.d as number) ?? 0,
      unit: (p.unit as string) ?? "mm",
      M0: (p.M0 as number) ?? 0,
      moments: (p.moments as Record<string, number>) ?? {},
      colMoments: (p.col_moments as Record<string, number>) ?? {},
      midMoments: (p.mid_moments as Record<string, number>) ?? {},
      asReq: (p.A_s_req as number) ?? 0,
      utilisation: (p.utilisation as number) ?? 0,
    };
  }
  if (p.kind === "bbs_schedule") {
    const rows = (p.rows as {
      mark: string; diameter_mm: number; shape_code: string | null;
      segments_mm: number[]; hook_allowance_mm: number; cutting_length_mm: number;
      unit_weight_kg_m: number; weight_per_bar_kg: number; count: number; weight_kg: number;
    }[] | undefined) ?? [];
    return {
      kind: "bbs_schedule",
      rows: rows.map((r) => ({
        mark: r.mark, diameterMm: r.diameter_mm, shapeCode: r.shape_code,
        segmentsMm: r.segments_mm ?? [], hookAllowanceMm: r.hook_allowance_mm,
        cuttingLengthMm: r.cutting_length_mm, unitWeightKgM: r.unit_weight_kg_m,
        weightPerBarKg: r.weight_per_bar_kg, count: r.count, weightKg: r.weight_kg,
      })),
      totalWeightKg: (p.total_weight_kg as number) ?? 0,
      totalWeightWithWasteKg: (p.total_weight_with_waste_kg as number) ?? 0,
      totalLengthM: (p.total_length_m as number) ?? 0,
      totalBars: (p.total_bars as number) ?? 0,
      wastePct: (p.waste_pct as number) ?? 0,
    };
  }
  if (p.kind === "earth_pressure") {
    const profile =
      (p.profile as { z: number; earth: number; water: number; total: number }[]) ?? [];
    const r = (p.resultant as {
      P: number;
      P_h: number;
      P_v: number;
      y_bar: number;
      incl_deg: number;
    }) ?? { P: 0, P_h: 0, P_v: 0, y_bar: 0, incl_deg: 0 };
    const comp = (p.components as { soil: number; water: number }) ?? { soil: 0, water: 0 };
    const w = p.wall as
      | {
          B: number;
          H: number;
          W: number;
          FS_overturning: number | null;
          FS_sliding: number | null;
          e: number;
          q_toe: number;
          q_heel: number;
        }
      | undefined;
    return {
      kind: "earth_pressure",
      method: (p.method as string) ?? "rankine",
      condition: (p.condition as string) ?? "active",
      mode: (p.mode as string) ?? "thrust",
      H: (p.H as number) ?? 0,
      profile,
      resultant: {
        P: r.P,
        Ph: r.P_h,
        Pv: r.P_v,
        yBar: r.y_bar,
        inclDeg: r.incl_deg,
      },
      zCrack: (p.z_crack as number | null) ?? null,
      components: { soil: comp.soil, water: comp.water },
      wall: w
        ? {
            B: w.B,
            H: w.H,
            W: w.W,
            fsOverturning: w.FS_overturning,
            fsSliding: w.FS_sliding,
            e: w.e,
            qToe: w.q_toe,
            qHeel: w.q_heel,
          }
        : null,
      pressureUnit: (p.pressure_unit as string) ?? "kPa",
      depthUnit: (p.depth_unit as string) ?? "m",
      thrustUnit: (p.thrust_unit as string) ?? "kN/m",
    };
  }
  if (p.kind === "slope_stability") {
    const op = p.operating as { angle_deg?: number | null; FS: number | null } | undefined;
    const geom = p.geom as
      | { cx: number; cy: number; R: number; x_entry: number; x_exit: number; H: number; run: number }
      | undefined;
    return {
      kind: "slope_stability",
      method: (p.method as "infinite" | "planar" | "slices") ?? "infinite",
      mode: (p.mode as string) ?? "fos",
      slopeAngleDeg: (p.slope_angle_deg as number) ?? 0,
      // infinite: FS vs slope angle with the operating point marked
      fsVsAngle:
        (p.fs_vs_angle as { angle_deg: number; FS: number }[] | undefined)?.map((d) => ({
          angleDeg: d.angle_deg,
          FS: d.FS,
        })) ?? undefined,
      z: (p.z as number | null | undefined) ?? null,
      operating: op ? { angleDeg: op.angle_deg ?? null, FS: op.FS } : undefined,
      // planar: FS vs trial-plane angle θ with the critical plane
      fsVsTheta:
        (p.fs_vs_theta as { theta_deg: number; FS: number }[] | undefined)?.map((d) => ({
          thetaDeg: d.theta_deg,
          FS: d.FS,
        })) ?? undefined,
      thetaCritDeg: (p.theta_crit_deg as number | null | undefined) ?? null,
      // slices: slope polyline, trial circle, and per-slice bars
      ground: (p.ground as { x: number; y: number }[] | undefined) ?? undefined,
      circle: (p.circle as { cx: number; cy: number; R: number } | undefined) ?? undefined,
      slices:
        (
          p.slices as
            | { x: number; alpha_deg: number; h: number; W: number; u: number }[]
            | undefined
        )?.map((s) => ({ x: s.x, alphaDeg: s.alpha_deg, h: s.h, W: s.W, u: s.u })) ?? undefined,
      geom: geom
        ? {
            cx: geom.cx,
            cy: geom.cy,
            R: geom.R,
            xEntry: geom.x_entry,
            xExit: geom.x_exit,
            H: geom.H,
            run: geom.run,
          }
        : undefined,
      fsFellenius: (p.fs_fellenius as number | null | undefined) ?? null,
      fsBishop: (p.fs_bishop as number | null | undefined) ?? null,
      H: (p.H as number | null | undefined) ?? null,
      run: (p.run as number | null | undefined) ?? null,
      // critical-height run
      targetFs: (p.target_fs as number | null | undefined) ?? null,
      Hc: (p.H_c as number | null | undefined) ?? null,
      given: (p.given as number | null | undefined) ?? null,
      lengthUnit: "m",
    };
  }
  if (p.kind === "horizontal_curve") {
    const op = p.operating as { R: number; e: number; label: string } | undefined;
    return {
      kind: "horizontal_curve",
      unitSystem: (p.unit_system as string) ?? "metric",
      mode: (p.mode as string) ?? "min_radius",
      speed: (p.speed as number) ?? 0,
      speedUnit: (p.speed_unit as string) ?? "km/h",
      lengthUnit: (p.length_unit as string) ?? "m",
      eMax: (p.e_max as number) ?? 0,
      fMax: (p.f_max as number) ?? 0,
      rMin: (p.r_min as number | null | undefined) ?? null,
      rNc: (p.r_nc as number | null | undefined) ?? null,
      curve:
        (p.curve as { R: number; e_req: number; ef: number }[] | undefined)?.map((d) => ({
          R: d.R,
          eReq: d.e_req,
          ef: d.ef,
        })) ?? [],
      operating: op ? { R: op.R, e: op.e, label: op.label } : { R: 0, e: 0, label: "" },
    };
  }
  if (p.kind === "consolidation") {
    const mode = (p.mode as string) ?? "settlement";
    const isRate = mode === "time" || mode === "degree" || mode === "cv";
    const op = p.operating as { Tv: number; U: number; t: number } | undefined;
    return {
      kind: "consolidation",
      mode,
      // settlement (index): the e–log σ′ compression path with σ′₀ / σ′p / σ′f marked
      compression:
        mode === "settlement"
          ? ((p.curve as { sigma: number; e: number }[] | undefined) ?? [])
          : undefined,
      markers:
        (p.markers as { label: string; sigma: number; e: number }[] | undefined) ?? undefined,
      Cc: (p.Cc as number | null | undefined) ?? null,
      Cr: (p.Cr as number | null | undefined) ?? null,
      e0: (p.e0 as number | null | undefined) ?? null,
      case: (p.case as string | null | undefined) ?? null,
      // layer (mv): the settlement schematic
      H0: (p.H0 as number | null | undefined) ?? null,
      strain: (p.strain as number | null | undefined) ?? null,
      sigma0: (p.sigma0 as number | null | undefined) ?? null,
      sigmaF: (p.sigma_f as number | null | undefined) ?? null,
      deltaSigma: (p.delta_sigma as number | null | undefined) ?? null,
      // time / degree / cv: Terzaghi U–Tv curve with the operating point
      rate: isRate ? ((p.curve as { Tv: number; U: number }[] | undefined) ?? []) : undefined,
      operating: op ? { Tv: op.Tv, U: op.U, t: op.t } : undefined,
      Hdr: (p.H_dr as number | null | undefined) ?? null,
      cv: (p.cv as number | null | undefined) ?? null,
      fitU: (p.fit_U as number | null | undefined) ?? null,
      // shared
      Sc: (p.Sc as number | null | undefined) ?? null,
      stressUnit: "kPa",
      lengthUnit: "m",
    };
  }
  if (p.kind === "pipe_flow") {
    const mode = (p.mode as string) ?? "moody";
    const op = p.operating as { Re?: number; f?: number; Q?: number; hf?: number } | undefined;
    return {
      kind: "pipe_flow",
      mode,
      method: (p.method as string) ?? "darcy",
      regime: (p.regime as string) ?? "turbulent",
      lengthUnit: (p.length_unit as string) ?? "m",
      // moody (Darcy): the friction-factor / Reynolds-number curves
      laminar: (p.laminar as { Re: number; f: number }[] | undefined) ?? undefined,
      turbulent: (p.turbulent as { Re: number; f: number }[] | undefined) ?? undefined,
      relRough: (p.rel_rough as number | null | undefined) ?? null,
      // system (Hazen–Williams): head loss vs discharge
      curve: (p.curve as { Q: number; hf: number }[] | undefined) ?? undefined,
      operating: op ?? {},
    };
  }
  if (p.kind === "sedimentation") {
    const op = p.operating as { d?: number; vs?: number; regime?: string } | undefined;
    return {
      kind: "sedimentation",
      mode: (p.mode as string) ?? "basin",
      solveFor: (p.solve_for as string) ?? "efficiency",
      curve: (p.curve as { d: number; vs: number }[] | undefined) ?? [],
      operating: op ? { d: op.d, vs: op.vs, regime: op.regime } : {},
      reStokesD: (p.re_stokes_d as number | null | undefined) ?? null,
      reNewtonD: (p.re_newton_d as number | null | undefined) ?? null,
      vo: (p.vo as number | null | undefined) ?? null,
      voMmS: (p.vo_mm_s as number | null | undefined) ?? null,
      dCrit: (p.d_crit as number | null | undefined) ?? null,
      lengthUnit: (p.length_unit as string) ?? "mm",
      velocityUnit: (p.velocity_unit as string) ?? "mm/s",
    };
  }
  if (p.kind === "level_profile") {
    const pts = (p.points as Record<string, unknown>[] | undefined) ?? [];
    return {
      kind: "level_profile",
      unit: (p.unit as string) ?? "m",
      xLabel: (p.x_label as string) ?? "Station",
      xUnit: (p.x_unit as string) ?? "",
      points: pts.map((q) => ({
        x: q.x as number,
        label: (q.label as string) ?? "",
        rl: q.rl as number,
        adjustedRl: (q.adjusted_rl as number | null | undefined) ?? null,
        kind: (q.kind as string) ?? "IS",
      })),
      datumRl: (p.datum_rl as number) ?? 0,
      closingRl: (p.closing_rl as number | null | undefined) ?? null,
      adjusted: Boolean(p.adjusted),
    };
  }
  if (p.kind === "truss_diagram") {
    const joints = (p.joints as Record<string, unknown>[] | undefined) ?? [];
    const members = (p.members as Record<string, unknown>[] | undefined) ?? [];
    const loads = (p.loads as Record<string, unknown>[] | undefined) ?? [];
    const reactions = (p.reactions as Record<string, unknown>[] | undefined) ?? [];
    const sec = (p.section as Record<string, unknown> | null | undefined) ?? null;
    return {
      kind: "truss_diagram",
      lengthUnit: (p.length_unit as string) ?? "m",
      forceUnit: (p.force_unit as string) ?? "kN",
      joints: joints.map((q) => ({
        name: q.name as string,
        x: q.x as number,
        y: q.y as number,
        support: (q.support as "free" | "pin" | "roller") ?? "free",
        rollerNormalDeg: (q.roller_normal_deg as number | null | undefined) ?? 90,
      })),
      members: members.map((q) => ({
        start: q.start as string,
        end: q.end as string,
        force: q.force as number,
        state: (q.state as "tension" | "compression" | "zero") ?? "zero",
        length: q.length as number,
      })),
      loads: loads.map((q) => ({
        joint: q.joint as string,
        fx: (q.fx as number) ?? 0,
        fy: (q.fy as number) ?? 0,
      })),
      reactions: reactions.map((q) => ({
        joint: q.joint as string,
        fx: (q.fx as number) ?? 0,
        fy: (q.fy as number) ?? 0,
      })),
      maxForce: (p.max_force as number) ?? 0,
      section: sec
        ? {
            cut: ((sec.cut as [string, string][] | undefined) ?? []).map(
              (c) => [c[0], c[1]] as [string, string],
            ),
            side: (sec.side as string[] | undefined) ?? [],
            line: sec.line as { x: number; y: number }[] | undefined,
          }
        : null,
    };
  }
  if (p.kind === "frame_diagram") {
    const joints = (p.joints as Record<string, unknown>[] | undefined) ?? [];
    const members = (p.members as Record<string, unknown>[] | undefined) ?? [];
    const loads = (p.loads as Record<string, unknown>[] | undefined) ?? [];
    const memberLoads = (p.member_loads as Record<string, unknown>[] | undefined) ?? [];
    const reactions = (p.reactions as Record<string, unknown>[] | undefined) ?? [];
    const rawDisplacements = (p.displacements as Record<string, Record<string, number>> | undefined) ?? {};
    const displacements: Record<string, { dx: number; dy: number; rz: number }> = Object.fromEntries(
      Object.entries(rawDisplacements).map(([k, d]) => [
        k,
        { dx: Number(d.dx) || 0, dy: Number(d.dy) || 0, rz: Number(d.rz) || 0 },
      ]),
    );
    return {
      kind: "frame_diagram",
      lengthUnit: (p.length_unit as string) ?? "m",
      forceUnit: (p.force_unit as string) ?? "kN",
      joints: joints.map((q) => ({
        name: q.name as string,
        x: q.x as number,
        y: q.y as number,
        support: (q.support as "free" | "pin" | "roller" | "fixed") ?? "free",
        rollerNormalDeg: (q.roller_normal_deg as number | null | undefined) ?? 90,
      })),
      members: members.map((q) => ({
        start: q.start as string,
        end: q.end as string,
        length: q.length as number,
        ny: ((q.ny as [number, number] | undefined) ?? [0, 1]) as [number, number],
        x: (q.x as number[]) ?? [],
        N: (q.N as number[]) ?? [],
        V: (q.V as number[]) ?? [],
        M: (q.M as number[]) ?? [],
        d: (q.d as number[]) ?? [],
        N_i: (q.N_i as number) ?? 0,
        N_j: (q.N_j as number) ?? 0,
        V_i: (q.V_i as number) ?? 0,
        V_j: (q.V_j as number) ?? 0,
        M_i: (q.M_i as number) ?? 0,
        M_j: (q.M_j as number) ?? 0,
        M_max: (q.M_max as number) ?? 0,
        M_min: (q.M_min as number) ?? 0,
        V_max: (q.V_max as number) ?? 0,
        delta_max: (q.delta_max as number) ?? 0,
      })),
      loads: loads.map((q) => ({
        joint: q.joint as string,
        fx: (q.fx as number) ?? 0,
        fy: (q.fy as number) ?? 0,
        mz: (q.mz as number) ?? 0,
      })),
      memberLoads: memberLoads.map((q) => {
        const member = (q.member as [string, string] | undefined) ?? ["", ""];
        if (q.magnitude != null) {
          return {
            member,
            magnitude: q.magnitude as number,
            position: (q.position as number) ?? 0,
            direction: (q.direction as "Fy" | "Fx") ?? "Fy",
          };
        }
        return {
          member,
          w_start: (q.w_start as number) ?? 0,
          w_end: (q.w_end as number) ?? (q.w_start as number) ?? 0,
          direction: (q.direction as "Fy" | "Fx") ?? "Fy",
          x_start: (q.x_start as number) ?? 0,
          x_end: (q.x_end as number | null | undefined) ?? null,
        };
      }),
      reactions: reactions.map((q) => ({
        joint: q.joint as string,
        fx: (q.fx as number) ?? 0,
        fy: (q.fy as number) ?? 0,
        mz: (q.mz as number) ?? 0,
      })),
      displacements,
      maxMoment: (p.max_moment as number) ?? 0,
      maxShear: (p.max_shear as number) ?? 0,
      maxDeflection: (p.max_deflection as number) ?? 0,
    };
  }
  if (p.kind === "hydrostatic_pressure") {
    return {
      kind: "hydrostatic_pressure",
      rho: p.rho as number,
      g: p.g as number,
      depth: p.depth as number,
      topDepth: p.top_depth as number,
      gateHeight: p.gate_height as number,
      gateWidth: p.gate_width as number,
      area: p.area as number,
      pTop: p.p_top as number,
      pBottom: p.p_bottom as number,
      pCentroid: p.p_centroid as number,
      centroidDepth: p.centroid_depth as number,
      force: p.force as number,
      pGauge: p.p_gauge as number,
      pAbs: p.p_abs as number,
      head: p.head as number,
      lengthUnit: (p.length_unit as string) ?? "m",
      pressureUnit: (p.pressure_unit as string) ?? "kPa",
      forceUnit: (p.force_unit as string) ?? "kN",
    };
  }
  if (p.kind === "venturi_meter") {
    return {
      kind: "venturi_meter",
      D1: p.D1 as number,
      D2: p.D2 as number,
      Q: p.Q as number,
      A1: p.A1 as number,
      A2: p.A2 as number,
      V1: p.V1 as number,
      V2: p.V2 as number,
      dp: p.dp as number,
      dh: p.dh as number,
      lengthUnit: (p.length_unit as string) ?? "m",
      velocityUnit: (p.velocity_unit as string) ?? "m/s",
      pressureUnit: (p.pressure_unit as string) ?? "kPa",
    };
  }
  if (p.kind === "rational_profile") {
    return {
      kind: "rational_profile",
      areaKm2: p.area_km2 as number,
      runoffCoefficient: p.runoff_coefficient as number,
      flowPathM: p.flow_path_m as number,
      slope: p.slope as number,
      dropM: p.drop_m as number,
      TcMin: p.Tc_min as number,
      intensityMmHr: p.intensity_mm_hr as number,
      Qp: p.Qp as number,
      q: p.q as number,
      lengthUnit: (p.length_unit as string) ?? "m",
      dischargeUnit: (p.discharge_unit as string) ?? "m³/s",
    };
  }
  if (p.kind === "pump_system") {
    return {
      kind: "pump_system",
      Q: p.Q as number,
      HStatic: p.H_static as number,
      HResidual: p.H_residual as number,
      hf: p.hf as number,
      hMinor: p.h_minor as number,
      H: p.H as number,
      V: p.V as number,
      D: p.D as number,
      L: p.L as number,
      suctionStatic: p.suction_static as number,
      hFSuction: p.h_f_suction as number,
      NPSHa: p.NPSHa as number,
      NPSHr: (p.NPSHr as number | null) ?? null,
      NPSHMargin: (p.NPSH_margin as number | null) ?? null,
      PWater: p.P_water as number,
      PShaft: p.P_shaft as number,
      efficiency: p.efficiency as number,
      lengthUnit: (p.length_unit as string) ?? "m",
      powerUnit: (p.power_unit as string) ?? "kW",
    };
  }
  if (p.kind === "unit_hydrograph") {
    return {
      kind: "unit_hydrograph",
      rainfallMm: p.rainfall_mm as number,
      lossesMm: p.losses_mm as number,
      rainfallExcessMm: p.rainfall_excess_mm as number,
      areaKm2: p.area_km2 as number,
      baseTimeHr: p.base_time_hr as number,
      peakTimeHr: p.peak_time_hr as number,
      runoffVolumeM3: p.runoff_volume_m3 as number,
      Qp: p.Qp as number,
      Qavg: p.Qavg as number,
      dischargeUnit: (p.discharge_unit as string) ?? "m³/s",
    };
  }
  if (p.kind === "flood_frequency") {
    return {
      kind: "flood_frequency",
      mean: p.mean as number,
      stdDev: p.std_dev as number,
      nYears: p.n_years as number,
      returnPeriod: p.return_period as number,
      beta: p.beta as number,
      location: p.location as number,
      yT: p.y_T as number,
      QT: p.Q_T as number,
      curve: ((p.curve as { T: number; Q: number }[] | undefined) ?? []).map((q) => ({
        T: q.T,
        Q: q.Q,
      })),
      dischargeUnit: (p.discharge_unit as string) ?? "m³/s",
    };
  }
  if (p.kind === "infiltration_balance") {
    return {
      kind: "infiltration_balance",
      rainfallMm: p.rainfall_mm as number,
      runoffMm: p.runoff_mm as number,
      lossesMm: p.losses_mm as number,
      phiMmHr: p.phi_mm_hr as number,
      durationHr: p.duration_hr as number,
    };
  }
  if (p.kind === "water_demand") {
    return {
      kind: "water_demand",
      ADDm3d: p.ADD_m3d as number,
      ADDGrossM3d: p.ADD_gross_m3d as number,
      peakDayM3d: p.peak_day_m3d as number,
      peakHourM3d: p.peak_hour_m3d as number,
      storageBalanceM3: p.storage_balance_m3 as number,
      fireM3: p.fire_m3 as number,
      storageM3: p.storage_m3 as number,
      storageDays: p.storage_days as number,
      demandUnit: (p.demand_unit as string) ?? "m³/day",
      volumeUnit: (p.volume_unit as string) ?? "m³",
    };
  }
  if (p.kind === "filter_beds") {
    return {
      kind: "filter_beds",
      nBeds: p.n_beds as number,
      bedArea: p.bed_area as number,
      bedSideM: p.bed_side_m as number,
      totalArea: p.total_area as number,
      areaProvided: p.area_provided as number,
      filtrationRate: p.filtration_rate as number,
      vActual: p.v_actual as number,
      vOneOut: (p.v_one_out as number | null) ?? null,
      Qm3h: p.Q_m3_h as number,
      backwashM3Day: p.backwash_m3_day as number,
      backwashPct: p.backwash_pct as number,
      lengthUnit: (p.length_unit as string) ?? "m",
    };
  }
  if (p.kind === "disinfection_ct") {
    return {
      kind: "disinfection_ct",
      dose: p.dose as number,
      demand: p.demand as number,
      residual: p.residual as number,
      contactTimeMin: p.contact_time_min as number,
      ct: p.ct as number,
      ctRequired: p.ct_required as number,
      ctMargin: p.ct_margin as number,
      utilisation: p.utilisation as number,
      dailyKg: p.daily_kg as number,
      flowM3Day: p.flow_m3_day as number,
      tRequiredMin: (p.t_required_min as number | null) ?? null,
      curve: ((p.curve as { t_min: number; ct: number }[] | undefined) ?? []).map((q) => ({
        tMin: q.t_min,
        ct: q.ct,
      })),
    };
  }
  if (p.kind === "sight_distance") {
    return {
      kind: "sight_distance",
      speed: p.speed as number,
      speedUnit: (p.speed_unit as string) ?? "",
      lengthUnit: (p.length_unit as string) ?? "m",
      gradePercent: p.grade_percent as number,
      dReaction: p.d_reaction as number,
      dBraking: p.d_braking as number,
      ssd: p.ssd as number,
      dsd: (p.dsd as number | null) ?? null,
      psd: (p.psd as number | null) ?? null,
      psdParts: (p.psd_parts as { d1: number; d2: number; d3: number; d4: number } | null) ?? null,
      provided: (p.provided as number | null) ?? null,
    };
  }
  if (p.kind === "traffic_waterfall") {
    return {
      kind: "traffic_waterfall",
      funnel: ((p.funnel as { label: string; value: number }[] | undefined) ?? []).map((f) => ({
        label: f.label,
        value: f.value,
      })),
      growthCurve: ((p.growth_curve as { year: number; cum_millions: number }[] | undefined) ?? []).map((g) => ({
        year: g.year,
        cumMillions: g.cum_millions,
      })),
      esalDay: p.esal_day as number,
      growthFactor: p.growth_factor as number,
      w18: p.w18 as number,
      w18Millions: p.w18_millions as number,
      designLife: p.design_life as number,
      growthRatePct: p.growth_rate_pct as number,
    };
  }
  if (p.kind === "pavement_layers") {
    return {
      kind: "pavement_layers",
      layers: ((p.layers as { name: string; thickness_mm: number; sn: number }[] | undefined) ?? []).map((l) => ({
        name: l.name,
        thicknessMm: l.thickness_mm,
        sn: l.sn,
      })),
      snReq: p.sn_req as number,
      snProv: p.sn_prov as number,
      margin: p.margin as number,
      utilisation: (p.utilisation as number | null) ?? null,
      mrMpa: p.mr_mpa as number,
    };
  }
  if (p.kind === "rigid_slab") {
    return {
      kind: "rigid_slab",
      hMm: p.h_mm as number,
      lMm: p.l_mm as number,
      bMm: p.b_mm as number,
      aMm: p.a_mm as number,
      loadKn: p.load_kn as number,
      sigmaI: p.sigma_i as number,
      sigmaE: p.sigma_e as number,
      sigmaC: p.sigma_c as number,
      sigmaMax: p.sigma_max as number,
      srI: p.sr_i as number,
      srE: p.sr_e as number,
      srC: p.sr_c as number,
      fR: p.f_r as number,
      governing: p.governing as string,
      utilisation: p.utilisation as number,
    };
  }
  if (p.kind === "highway_segment") {
    return {
      kind: "highway_segment",
      facility: p.facility as string,
      numLanes: p.num_lanes as number,
      vp: p.v_p as number,
      capLane: p.cap_lane as number,
      capTotal: p.cap_total as number,
      vcRatio: p.vc_ratio as number,
      density: p.density as number,
      los: p.los as string,
      ffs: p.ffs as number,
      fHv: p.f_hv as number,
      spacingM: (p.spacing_m as number | null) ?? null,
      lengthM: (p.length_m as number | null) ?? null,
      laneWidthM: p.lane_width_m as number,
    };
  }
  if (p.kind === "signal_timing") {
    return {
      kind: "signal_timing",
      cycle: p.cycle as number,
      optimumCycle: p.optimum_cycle as number,
      lostTime: p.lost_time as number,
      phases: ((p.phases as { name: string; y: number; green: number; delay: number | null }[] | undefined) ?? []).map((ph) => ({
        name: ph.name,
        y: ph.y,
        green: ph.green,
        delay: ph.delay ?? null,
      })),
      ped: (p.ped as { phase: string; min_green: number } | null)
        ? { phase: (p.ped as { phase: string; min_green: number }).phase, minGreen: (p.ped as { phase: string; min_green: number }).min_green }
        : null,
    };
  }
  if (p.kind === "mix_proportions") {
    const masses = p.masses as { cement: number; water: number; fine: number; coarse: number };
    const volumes = p.volumes as { cement: number; water: number; air: number; fine: number; coarse: number };
    return {
      kind: "mix_proportions",
      masses: { cement: masses.cement, water: masses.water, fine: masses.fine, coarse: masses.coarse },
      volumes: { cement: volumes.cement, water: volumes.water, air: volumes.air, fine: volumes.fine, coarse: volumes.coarse },
      totalMass: p.total_mass as number,
      fCr: p.f_cr as number,
      wcRatio: p.wc_ratio as number,
      ratioFine: p.ratio_fine as number,
      ratioCoarse: p.ratio_coarse as number,
    };
  }
  if (p.kind === "slump_test") {
    return {
      kind: "slump_test",
      measured: p.measured as number,
      reported: p.reported as number,
      classLabel: p.class_label as string,
      classNo: p.class_no as number,
      specified: (p.specified as string | null) ?? null,
      classes: ((p.classes as { label: string; lo: number; hi: number | null; desc: string }[] | undefined) ?? []).map((c) => ({
        label: c.label,
        lo: c.lo,
        hi: c.hi ?? null,
        desc: c.desc,
      })),
    };
  }
  if (p.kind === "tensile_test") {
    return {
      kind: "tensile_test",
      shape: p.shape as string,
      diameterMm: (p.diameter_mm as number | null) ?? null,
      widthMm: (p.width_mm as number | null) ?? null,
      thicknessMm: (p.thickness_mm as number | null) ?? null,
      gaugeLengthMm: p.gauge_length_mm as number,
      finalLengthMm: p.final_length_mm as number,
      areaMm2: p.area_mm2 as number,
      fY: p.f_y as number,
      fU: p.f_u as number,
      E: (p.E as number | null) ?? null,
      elongationPct: p.elongation_pct as number,
      fuFyRatio: p.fu_fy_ratio as number,
      elasticPoints: ((p.elastic_points as { sigma: number; eps: number }[] | undefined) ?? []).map((q) => ({
        sigma: q.sigma,
        eps: q.eps,
      })),
    };
  }
  if (p.kind === "flexural_prism") {
    return {
      kind: "flexural_prism",
      loading: p.loading as string,
      spanMm: p.span_mm as number,
      widthMm: p.width_mm as number,
      depthMm: p.depth_mm as number,
      specimens: ((p.specimens as { load_kn: number; f_r: number }[] | undefined) ?? []).map((s) => ({
        loadKn: s.load_kn,
        fR: s.f_r,
      })),
      fRm: p.f_rm as number,
      fRk: (p.f_rk as number | null) ?? null,
      s: (p.s as number | null) ?? null,
      fRMin: p.f_r_min as number,
      specified: (p.specified as number | null) ?? null,
    };
  }
  if (p.kind === "earthwork_volumes") {
    return {
      kind: "earthwork_volumes",
      segments: ((p.segments as { index: number; length_m: number; cut_ea: number; fill_ea: number; cut_pr: number | null; fill_pr: number | null }[] | undefined) ?? []).map((s) => ({
        index: s.index,
        lengthM: s.length_m,
        cutEa: s.cut_ea,
        fillEa: s.fill_ea,
        cutPr: s.cut_pr ?? null,
        fillPr: s.fill_pr ?? null,
      })),
      cutEa: p.cut_ea as number,
      fillEa: p.fill_ea as number,
      netEa: p.net_ea as number,
      cutPr: p.cut_pr as number,
      fillPr: p.fill_pr as number,
      netPr: p.net_pr as number,
      prismoidalPartial: p.prismoidal_partial as boolean,
    };
  }
  if (p.kind === "linear_system") {
    return {
      kind: "linear_system",
      lines: ((p.lines as { eq: number; x0: number; y0: number; x1: number; y1: number }[] | undefined) ?? []).map((l) => ({
        eq: l.eq,
        x0: l.x0,
        y0: l.y0,
        x1: l.x1,
        y1: l.y1,
      })),
      xSol: p.x_sol as number,
      ySol: p.y_sol as number,
      det: p.det as number,
      xMin: p.x_min as number,
      xMax: p.x_max as number,
      yMin: p.y_min as number,
      yMax: p.y_max as number,
    };
  }
  return null;
}

/** Map a raw EngineResponse into the UI's WorkedExample — results, steps,
 *  checks, parameters and plot — stamped with the fallback title/summary and
 *  the input rows shown alongside the computed answer. */
function mapEngine(
  e: EngineResponse,
  title: string,
  summary: string,
  inputs: { label: string; value: string }[],
  moduleKey: string,
): WorkedExample {
  const results: ResultValue[] = e.results.map((r) => ({
    key: r.key,
    symbol:
      r.symbol ??
      RESULT_META_BY_MODULE[moduleKey]?.[r.key]?.symbol ??
      RESULT_META[r.key]?.symbol ??
      r.key,
    // RESULT_META is the label table for every module; an engine-supplied label
    // is a targeted override, used where a bare key collides across modules
    // (e.g. "K" and "e" mean different things in different domains).
    // RESULT_META_BY_MODULE is checked first: a key that means different
    // things in different modules (e.g. "P_water": hydrostatic thrust for
    // geo.lateral_earth_pressure, water power for hyd.pump_sizing) gets the
    // meaning of the module that produced it.
    label:
      r.label ??
      RESULT_META_BY_MODULE[moduleKey]?.[r.key]?.label ??
      RESULT_META[r.key]?.label ??
      r.symbol ??
      r.key,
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
    // Preserve the advisory flag through the mapping — without it the UI
    // would render a design-target step with the same amber note as every
    // other step, and the advisory would not stand out (polish P2).
    ...(s.advisory ? { advisory: true as const } : {}),
  }));
  const checks: ComputeCheck[] = e.checks.map((c) => ({
    name: c.name,
    passed: c.passed,
    detail: c.detail,
    // Preserve the advisory level through the mapping — without it the UI
    // would render a below-target design note as a red failure.
    ...(c.level === "advisory" ? { level: "advisory" as const } : {}),
  }));
  return applyAdvisoryDesignTargetSteps({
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
    limitations: Array.isArray(e.limitations)
      ? e.limitations.filter((l): l is string => typeof l === "string")
      : [],
    provenance: {
      moduleKey: e.provenance.module_key,
      moduleVersion: e.provenance.module_version,
      formulaId: e.provenance.formula_id ?? "",
      formulaLatex: FORMULA_LATEX[e.provenance.formula_id ?? ""] ?? "",
      standard: e.provenance.standard_citation ?? "",
    },
  });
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
/** One row of a level book: a station with its staff readings (BS/IS/FS) and
 *  optional chainage. Each row carries only the columns it fills. */
export type LevelStationInput = {
  station: string;
  bs?: number | null;
  intermediate?: number | null;
  fs?: number | null;
  distance?: number | null;
};
/** One joint of a planar truss: a name, its (x, y) position and its support. */
export type TrussJointInput = {
  name: string;
  x: number;
  y: number;
  support?: "free" | "pin" | "roller" | null;
  rollerNormalDeg?: number | null;
};
/** One member connecting two named joints (a two-force axial member). */
export type TrussMemberInput = { start: string; end: string };
/** A joint load, as horizontal (fx) and vertical (fy) components. */
export type TrussLoadInput = { joint: string; fx?: number | null; fy?: number | null };
/** One joint of a planar frame: a name, its (x, y) position and its support.
 *  x / y are `number | null` so a cleared coordinate stays empty in the form
 *  (NumberField) instead of collapsing to 0 — null is missing/invalid, never
 *  a silent 0; the frame validator rejects it and buildInputs drops the run. */
export type FrameJointInput = {
  name: string;
  x: number | null;
  y: number | null;
  support?: "free" | "pin" | "roller" | "fixed" | null;
  rollerNormalDeg?: number | null;
};
/** One member of a planar frame: end joints plus a section given explicitly
 *  (E in GPa, A in m², I in m⁴) or as a steel profile from the Blueprints
 *  database (profileFamily + profileName, e.g. IPE 300). */
export type FrameMemberInput = {
  start: string;
  end: string;
  E?: number | null;
  A?: number | null;
  I?: number | null;
  G?: number | null;
  profileFamily?: string | null;
  profileName?: string | null;
};
/** A joint load on a frame: force components plus an applied couple. */
export type FrameJointLoadInput = { joint: string; fx?: number | null; fy?: number | null; mz?: number | null };
/** A distributed load on a frame member: uniform or trapezoidal, full or
 *  partial length, transverse (Fy) or axial (Fx). w_start is `number | null`
 *  so a cleared intensity stays empty in the form instead of collapsing to
 *  0 — null is missing/invalid; the validator rejects it and buildInputs
 *  drops the run. */
export type FrameMemberUDLInput = {
  member: [string, string];
  w_start: number | null;
  w_end?: number | null;
  direction?: "Fy" | "Fx" | null;
  x_start?: number | null;
  x_end?: number | null;
};
/** A concentrated load on a frame member, at a distance from its start.
 *  magnitude / position are `number | null` for the same empty-field reason
 *  as w_start above. */
export type FrameMemberPointLoadInput = {
  member: [string, string];
  magnitude: number | null;
  position: number | null;
  direction?: "Fy" | "Fx" | null;
};
/** One CU triaxial specimen as raw bench readings (σ₃, R, ΔL, u). */
export type TriaxialSpecimen = {
  cellPressure: number;
  ringReading: number;
  axialDeformation: number;
  porePressure: number;
};
/** One BBS bar mark as the wizard holds it — segment lengths comma-separated. */
export type BbsBarRow = {
  mark: string;
  diameterMm: number;
  shapeCode?: string; // label only — never drives geometry
  segmentsMm: string; // comma-separated segment lengths, e.g. "300,500,300,500"
  hookAllowanceMm?: number;
  count: number;
};
/** One earthwork segment — end areas always, mid-section areas optional. */
export type EarthworkSegmentRow = {
  lengthM: number;
  area1Cut: number;
  area2Cut: number;
  areaMidCut?: number | null; // null = not supplied → no prismoidal volume for the segment
  area1Fill?: number;
  area2Fill?: number;
  areaMidFill?: number | null;
};
export type ComputeBody = {
  module?: string;
  // Expected failed checks for a worked example that honestly fails its
  // own check (e.g. the disinfection plant that falls short of its CT
  // requirement). The testing harness requires the failure to be exactly
  // these checks, never arbitrary ones — the same rule as the levelling /
  // traverse scenario cases. Never set on wizard bodies.
  expectedFailures?: string[];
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
  // rc beam flexure — any section (rect / T / L), any code (EC2 / ACI / BS 8110),
  // solving for capacity (moment) or required steel (steel = design)
  b?: number;
  d?: number;
  As?: number;
  // H1–H5 derivations (shared — a body carries one module at a time, so one
  // set of fields serves every wired module; run.ts maps them into the
  // engine's load_buildup / d_from / bars / section inputs).
  lbComponents?: { label: string; kind: string; value: number }[]; // component loads: {label, kind: dead|imposed|wind|snow|roof_live, value}
  lbSelfWeight?: number; // explicit self-weight override (same unit as the components); omit to derive it from the section
  lbSelfWeightLabel?: string;
  lbImposedCategory?: string; // EN 1990 Table A1.1 category ("A".."H") — the ψ₀ factor; default "A"
  lbSpanMm?: number; // span for the load→effect conversion (mm) — moment/shear only
  lbSupport?: string; // "simply_supported" | "one_end_continuous" | "both_ends_continuous" | "cantilever"
  lbEffect?: string; // "none" | "moment" | "shear"
  dfH?: number; // overall depth h (mm) — derive d from this
  dfCover?: number; // cover (mm)
  dfBarDia?: number; // bar diameter Ø (mm)
  dfLayers?: number; // 1 | 2 layers of main steel
  barsText?: string; // steel as bars, e.g. "4T20" or "T12 @ 150"
  barsTextAsl?: string; // shear: longitudinal steel as bars, e.g. "4T20" (separate from the links notation)
  barsTextLong?: string; // combined footing: longitudinal bars, e.g. "6T20"
  barsTextTrans?: string; // combined footing: transverse bars, e.g. "T12 @ 150"
  sectionDesignation?: string; // steel section, e.g. "UB 457×191×67" or "IPE 300"
  // H6–H13 derivations (shared — same one-module-at-a-time rule as H1–H5;
  // run.ts maps them into the engine's overburden / span_load / section /
  // upstream inputs). Every field is optional and every module that accepts
  // one also accepts the direct value.
  upstream?: UpstreamResultBody | null; // H6 — one carried-forward result {module_key, output_key, value, unit, label?}
  upstreamList?: UpstreamResultBody[]; // H6 — pile_group: several carried results (Qult / fs / qb)
  obLayers?: { thickness_m: number; gamma_kn_m3: number; gamma_sat_kn_m3?: number | null }[]; // H7 — soil layers, top-down
  obDepthM?: number; // H7 — depth of interest (m)
  obWaterTableM?: number | null; // H7 — water-table depth (m); null = dry profile
  spW?: number; // H8 — uniform line load w (kN/m)
  spSpanM?: number; // H8 — span L (m)
  spSupport?: string; // H8 — "simply_supported" | "one_end_continuous" | "both_ends_continuous" | "cantilever"
  dsTempC?: number; // H9 — do_sag stream temperature (°C, 0–40) instead of do_sat
  hrIdfA?: number; // H9 — rational_runoff IDF coefficient a
  hrIdfB?: number; // H9 — rational_runoff IDF coefficient b (minutes)
  hrIdfC?: number; // H9 — rational_runoff IDF coefficient c
  hrIdfDuration?: number; // H9 — rational_runoff storm duration t = Tc (minutes)
  capGeometry?: { lane_width_ft: number; lateral_clearance_ft: number; num_lanes: number; interchange_density: number }; // H9 — highway_capacity HCM geometry
  ptAxles?: { kind: string; load_kn: number }[]; // H9 — pavement_traffic axle loads ({kind: single|tandem|tridem, load_kn})
  eqDuctility?: string; // H9 — seismic_base_shear ductility ("special" | "intermediate" | "ordinary") instead of R
  trussDistributed?: { chord: string[]; w_kn_m: number; start_m?: number | null; end_m?: number | null }; // H10 — truss UDL along one chord
  rfColumns?: { N_kN: number; x_mm: number; y_mm: number }[]; // H10 — raft_foundation column loads with plan positions
  rcolTributary?: { area_m2: number; g_k: number; q_k: number; storeys: number; code: string; imposed_category?: string }; // H10 — rc_column tributary area
  slMSpan?: number | null; // H11 — rc_slab design span moment M_span (kN·m/m; 0 allowed)
  slMSup?: number | null; // H11 — rc_slab design support moment M_sup (kN·m/m; 0 allowed)
  twMSxSup?: number | null; // H11 — rc_slab_two_way M_sx,sup (kN·m/m; 0 allowed)
  twMSxSpan?: number | null; // H11 — rc_slab_two_way M_sx,span (kN·m/m; 0 allowed)
  twMSySup?: number | null; // H11 — rc_slab_two_way M_sy,sup (kN·m/m; 0 allowed)
  twMSySpan?: number | null; // H11 — rc_slab_two_way M_sy,span (kN·m/m; 0 allowed)
  sbMEd?: number | null; // H11 — steel_beam design moment M_Ed (kN·m; design mode only)
  secShape?: string; // H12 — section shape ("rectangle" | "circle") instead of I / area
  secB?: number; // H12 — rectangle breadth b (mm)
  secH?: number; // H12 — rectangle depth h (mm)
  secD?: number; // H12 — circle diameter d (mm)
  dfSpanUnit?: string; // H13 — beam_deflection span unit ("m" | "mm"; governs span_m and a_m)
  dfIUnit?: string; // H13 — beam_deflection I unit ("mm4" | "cm4"; direct I only)
  pcDUnit?: string; // H13 — pile_capacity D unit ("m" | "mm")
  swQUnit?: string; // H13 — sewer_design Q unit ("m3/s" | "L/s" | "m3/day")
  bcDfUnit?: string; // H13 — bearing_capacity Df unit ("m" | "mm")
  seDfUnit?: string; // H13 — settlement Df unit ("m" | "mm")
  // H13 — unit fields, one per module (the body carries one module at a time).
  // Each field is only sent to the engine when it differs from the default,
  // so a run that never touches a unit selector is byte-identical to before.
  // geotech.triaxial
  txSpecimenSizeUnit?: string; // H13 — geotech.triaxial specimen_size_unit ("mm" | "m"; default "mm")
  txStressUnit?: string; // H13 — geotech.triaxial stress_unit ("kPa" | "MPa"; default "kPa")
  // geotech.particle_size
  psApertureUnit?: string; // H13 — geotech.particle_size aperture_unit ("mm" | "m"; default "mm")
  // geotech.direct_shear
  dsBoxSideUnit?: string; // H13 — geotech.direct_shear box_side_unit ("mm" | "m"; default "mm")
  dsNormalLoadUnit?: string; // H13 — geotech.direct_shear normal_load_unit ("N" | "kN"; default "N")
  // geotech.lateral_earth_pressure
  lepLengthUnit?: string; // H13 — geotech.lateral_earth_pressure length_unit ("m" | "mm"; default "m")
  lepStressUnit?: string; // H13 — geotech.lateral_earth_pressure stress_unit ("kPa" | "MPa"; default "kPa")
  // geotech.slope_stability
  ssLengthUnit?: string; // H13 — geotech.slope_stability length_unit ("m" | "mm"; default "m")
  ssStressUnit?: string; // H13 — geotech.slope_stability stress_unit ("kPa" | "MPa"; default "kPa")
  // geotech.consolidation
  consH0Unit?: string; // H13 — geotech.consolidation H0_unit ("m" | "mm"; default "m")
  consStressUnit?: string; // H13 — geotech.consolidation stress_unit ("kPa" | "MPa"; default "kPa")
  consSpecHeightUnit?: string; // H13 — geotech.consolidation spec_height_unit ("mm" | "m"; default "mm")
  // geotech.pile_group
  pgLengthUnit?: string; // H13 — geotech.pile_group length_unit ("m" | "mm"; default "m")
  pgSingleCapacityUnit?: string; // H13 — geotech.pile_group single_capacity_unit ("kN" | "N"; default "kN")
  pgStressUnit?: string; // H13 — geotech.pile_group stress_unit ("kPa" | "MPa"; default "kPa")
  // geotech.spt_cpt_correlation
  spRodLengthUnit?: string; // H13 — geotech.spt_cpt_correlation rod_length_unit ("m" | "mm"; default "m")
  spBoreholeDiameterUnit?: string; // H13 — geotech.spt_cpt_correlation borehole_diameter_unit ("mm" | "m"; default "mm")
  spStressUnit?: string; // H13 — geotech.spt_cpt_correlation stress_unit ("kPa" | "MPa"; default "kPa")
  // geotech.permeability
  pmLengthUnit?: string; // H13 — geotech.permeability length_unit ("mm" | "m"; default "mm")
  // geotech.cbr
  cbrLoadUnit?: string; // H13 — geotech.cbr load_unit ("kN" | "N"; default "kN")
  // struct.axial_stress
  axForceUnit?: string; // H13 — struct.axial_stress force_unit ("kN" | "N"; default "kN")
  axLengthUnit?: string; // H13 — struct.axial_stress length_unit ("m" | "mm"; default "m")
  axStressUnit?: string; // H13 — struct.axial_stress stress_unit ("MPa" | "kPa"; default "MPa")
  // struct.bending_stress
  bnMomentUnit?: string; // H13 — struct.bending_stress moment_unit ("kN·m" | "N·m"; default "kN·m")
  bnLengthUnit?: string; // H13 — struct.bending_stress length_unit ("mm" | "m"; default "mm")
  // struct.shear_stress
  shrForceUnit?: string; // H13 — struct.shear_stress force_unit ("kN" | "N"; default "kN")
  shrLengthUnit?: string; // H13 — struct.shear_stress length_unit ("mm" | "m"; default "mm")
  // struct.torsion
  toMomentUnit?: string; // H13 — struct.torsion moment_unit ("kN·m" | "N·m"; default "kN·m")
  toDiameterUnit?: string; // H13 — struct.torsion diameter_unit ("mm" | "m"; default "mm")
  toLengthUnit?: string; // H13 — struct.torsion length_unit ("m" | "mm"; default "m")
  // struct.rc_beam_flexure
  rcBUnit?: string; // H13 — struct.rc_beam_flexure b_unit ("mm" | "m"; default "mm")
  rcDUnit?: string; // H13 — struct.rc_beam_flexure d_unit ("mm" | "m"; default "mm")
  rcHUnit?: string; // H13 — struct.rc_beam_flexure h_unit ("mm" | "m"; default "mm")
  rcBfUnit?: string; // H13 — struct.rc_beam_flexure bf_unit ("mm" | "m"; default "mm")
  rcHfUnit?: string; // H13 — struct.rc_beam_flexure hf_unit ("mm" | "m"; default "mm")
  rcBwUnit?: string; // H13 — struct.rc_beam_flexure bw_unit ("mm" | "m"; default "mm")
  rcDPrimeUnit?: string; // H13 — struct.rc_beam_flexure d_prime_unit ("mm" | "m"; default "mm")
  rcMEdUnit?: string; // H13 — struct.rc_beam_flexure M_Ed_unit ("kN·m" | "N·m"; default "kN·m")
  rcFckUnit?: string; // H13 — struct.rc_beam_flexure fck_unit ("MPa" | "kPa"; default "MPa")
  rcFykUnit?: string; // H13 — struct.rc_beam_flexure fyk_unit ("MPa" | "kPa"; default "MPa")
  // struct.rc_beam_shear
  rsBUnit?: string; // H13 — struct.rc_beam_shear b_unit ("mm" | "m"; default "mm")
  rsDUnit?: string; // H13 — struct.rc_beam_shear d_unit ("mm" | "m"; default "mm")
  rsBwUnit?: string; // H13 — struct.rc_beam_shear bw_unit ("mm" | "m"; default "mm")
  rsSUnit?: string; // H13 — struct.rc_beam_shear s_unit ("mm" | "m"; default "mm")
  rsVEdUnit?: string; // H13 — struct.rc_beam_shear V_Ed_unit ("kN" | "N"; default "kN")
  rsNEdUnit?: string; // H13 — struct.rc_beam_shear N_Ed_unit ("kN" | "N"; default "kN")
  rsFckUnit?: string; // H13 — struct.rc_beam_shear fck_unit ("MPa" | "kPa"; default "MPa")
  rsFykUnit?: string; // H13 — struct.rc_beam_shear fyk_unit ("MPa" | "kPa"; default "MPa")
  // struct.rc_column
  rcolBUnit?: string; // H13 — struct.rc_column b_unit ("mm" | "m"; default "mm")
  rcolHUnit?: string; // H13 — struct.rc_column h_unit ("mm" | "m"; default "mm")
  rcolDUnit?: string; // H13 — struct.rc_column D_unit ("mm" | "m"; default "mm")
  rcolCoverUnit?: string; // H13 — struct.rc_column cover_unit ("mm" | "m"; default "mm")
  rcolNEdUnit?: string; // H13 — struct.rc_column N_Ed_unit ("kN" | "N"; default "kN")
  rcolMEdUnit?: string; // H13 — struct.rc_column M_Ed_unit ("kN·m" | "N·m"; default "kN·m")
  rcolMEdxUnit?: string; // H13 — struct.rc_column M_Edx_unit ("kN·m" | "N·m"; default "kN·m")
  rcolMEdyUnit?: string; // H13 — struct.rc_column M_Edy_unit ("kN·m" | "N·m"; default "kN·m")
  rcolFckUnit?: string; // H13 — struct.rc_column fck_unit ("MPa" | "kPa"; default "MPa")
  rcolFykUnit?: string; // H13 — struct.rc_column fyk_unit ("MPa" | "kPa"; default "MPa")
  // struct.rc_section
  rcSecBUnit?: string; // H13 — struct.rc_section b_unit ("mm" | "m"; default "mm")
  rcSecHUnit?: string; // H13 — struct.rc_section h_unit ("mm" | "m"; default "mm")
  rcSecDUnit?: string; // H13 — struct.rc_section d_unit ("mm" | "m"; default "mm")
  rcSecCoverUnit?: string; // H13 — struct.rc_section cover_unit ("mm" | "m"; default "mm")
  rcSecSUnit?: string; // H13 — struct.rc_section s_unit ("mm" | "m"; default "mm")
  rcSecFckUnit?: string; // H13 — struct.rc_section fck_unit ("MPa" | "kPa"; default "MPa")
  rcSecFykUnit?: string; // H13 — struct.rc_section fyk_unit ("MPa" | "kPa"; default "MPa")
  rcSecNEdUnit?: string; // H13 — struct.rc_section N_Ed_unit ("kN" | "N"; default "kN")
  rcSecMEdUnit?: string; // H13 — struct.rc_section M_Ed_unit ("kN·m" | "N·m"; default "kN·m")
  rcSecVEdUnit?: string; // H13 — struct.rc_section V_Ed_unit ("kN" | "N"; default "kN")
  // struct.column_buckling
  colLengthUnit?: string; // H13 — struct.column_buckling length_unit ("mm" | "m"; default "mm")
  colStressUnit?: string; // H13 — struct.column_buckling stress_unit ("MPa" | "kPa"; default "MPa")
  colForceUnit?: string; // H13 — struct.column_buckling force_unit ("kN" | "N"; default "kN")
  // struct.pad_footing
  pdNEdUnit?: string; // H13 — struct.pad_footing N_Ed_unit ("kN" | "N"; default "kN")
  pdQAllowUnit?: string; // H13 — struct.pad_footing q_allow_unit ("kPa" | "MPa"; default "kPa")
  pdBUnit?: string; // H13 — struct.pad_footing B_unit ("mm" | "m"; default "mm")
  pdLUnit?: string; // H13 — struct.pad_footing L_unit ("mm" | "m"; default "mm")
  pdBcUnit?: string; // H13 — struct.pad_footing bc_unit ("mm" | "m"; default "mm")
  pdHcUnit?: string; // H13 — struct.pad_footing hc_unit ("mm" | "m"; default "mm")
  pdDUnit?: string; // H13 — struct.pad_footing d_unit ("mm" | "m"; default "mm")
  pdHUnit?: string; // H13 — struct.pad_footing h_unit ("mm" | "m"; default "mm")
  pdFckUnit?: string; // H13 — struct.pad_footing fck_unit ("MPa" | "kPa"; default "MPa")
  pdFykUnit?: string; // H13 — struct.pad_footing fyk_unit ("MPa" | "kPa"; default "MPa")
  // struct.strip_footing
  stNEdUnit?: string; // H13 — struct.strip_footing N_Ed_unit ("kN/m" | "N/m"; default "kN/m")
  stQAllowUnit?: string; // H13 — struct.strip_footing q_allow_unit ("kPa" | "MPa"; default "kPa")
  stBUnit?: string; // H13 — struct.strip_footing B_unit ("mm" | "m"; default "mm")
  stTUnit?: string; // H13 — struct.strip_footing t_unit ("mm" | "m"; default "mm")
  stDUnit?: string; // H13 — struct.strip_footing d_unit ("mm" | "m"; default "mm")
  stHUnit?: string; // H13 — struct.strip_footing h_unit ("mm" | "m"; default "mm")
  stFckUnit?: string; // H13 — struct.strip_footing fck_unit ("MPa" | "kPa"; default "MPa")
  stFykUnit?: string; // H13 — struct.strip_footing fyk_unit ("MPa" | "kPa"; default "MPa")
  // struct.raft_foundation
  rfNTotalUnit?: string; // H13 — struct.raft_foundation N_total_unit ("kN" | "N"; default "kN")
  rfMXUnit?: string; // H13 — struct.raft_foundation M_x_unit ("kN·m" | "N·m"; default "kN·m")
  rfMYUnit?: string; // H13 — struct.raft_foundation M_y_unit ("kN·m" | "N·m"; default "kN·m")
  rfQAllowUnit?: string; // H13 — struct.raft_foundation q_allow_unit ("kPa" | "MPa"; default "kPa")
  rfBUnit?: string; // H13 — struct.raft_foundation B_unit ("mm" | "m"; default "mm")
  rfLUnit?: string; // H13 — struct.raft_foundation L_unit ("mm" | "m"; default "mm")
  rfNColUnit?: string; // H13 — struct.raft_foundation N_col_unit ("kN" | "N"; default "kN")
  rfBcUnit?: string; // H13 — struct.raft_foundation bc_unit ("mm" | "m"; default "mm")
  rfHcUnit?: string; // H13 — struct.raft_foundation hc_unit ("mm" | "m"; default "mm")
  rfEdgeBUnit?: string; // H13 — struct.raft_foundation edge_B_unit ("mm" | "m"; default "mm")
  rfEdgeLUnit?: string; // H13 — struct.raft_foundation edge_L_unit ("mm" | "m"; default "mm")
  rfDUnit?: string; // H13 — struct.raft_foundation d_unit ("mm" | "m"; default "mm")
  rfHUnit?: string; // H13 — struct.raft_foundation h_unit ("mm" | "m"; default "mm")
  rfFckUnit?: string; // H13 — struct.raft_foundation fck_unit ("MPa" | "kPa"; default "MPa")
  rfFykUnit?: string; // H13 — struct.raft_foundation fyk_unit ("MPa" | "kPa"; default "MPa")
  // struct.combined_footing
  cbN1Unit?: string; // H13 — struct.combined_footing N1_unit ("kN" | "N"; default "kN")
  cbN2Unit?: string; // H13 — struct.combined_footing N2_unit ("kN" | "N"; default "kN")
  cbSUnit?: string; // H13 — struct.combined_footing s_unit ("mm" | "m"; default "mm")
  cbQAllowUnit?: string; // H13 — struct.combined_footing q_allow_unit ("kPa" | "MPa"; default "kPa")
  cbBUnit?: string; // H13 — struct.combined_footing B_unit ("mm" | "m"; default "mm")
  cbLUnit?: string; // H13 — struct.combined_footing L_unit ("mm" | "m"; default "mm")
  cbB1Unit?: string; // H13 — struct.combined_footing B1_unit ("mm" | "m"; default "mm")
  cbB2Unit?: string; // H13 — struct.combined_footing B2_unit ("mm" | "m"; default "mm")
  cbBc1Unit?: string; // H13 — struct.combined_footing bc1_unit ("mm" | "m"; default "mm")
  cbHc1Unit?: string; // H13 — struct.combined_footing hc1_unit ("mm" | "m"; default "mm")
  cbBc2Unit?: string; // H13 — struct.combined_footing bc2_unit ("mm" | "m"; default "mm")
  cbHc2Unit?: string; // H13 — struct.combined_footing hc2_unit ("mm" | "m"; default "mm")
  cbDUnit?: string; // H13 — struct.combined_footing d_unit ("mm" | "m"; default "mm")
  cbHUnit?: string; // H13 — struct.combined_footing h_unit ("mm" | "m"; default "mm")
  cbFckUnit?: string; // H13 — struct.combined_footing fck_unit ("MPa" | "kPa"; default "MPa")
  cbFykUnit?: string; // H13 — struct.combined_footing fyk_unit ("MPa" | "kPa"; default "MPa")
  // struct.rc_slab
  slLUnit?: string; // H13 — struct.rc_slab L_unit ("mm" | "m"; default "mm")
  slWEdUnit?: string; // H13 — struct.rc_slab w_Ed_unit ("kN/m²" | "N/m²"; default "kN/m²")
  slMSpanUnit?: string; // H13 — struct.rc_slab M_span_unit ("kN·m/m" | "N·m/m"; default "kN·m/m")
  slMSupUnit?: string; // H13 — struct.rc_slab M_sup_unit ("kN·m/m" | "N·m/m"; default "kN·m/m")
  slDUnit?: string; // H13 — struct.rc_slab d_unit ("mm" | "m"; default "mm")
  slHUnit?: string; // H13 — struct.rc_slab h_unit ("mm" | "m"; default "mm")
  slNEdUnit?: string; // H13 — struct.rc_slab N_Ed_unit ("kN" | "N"; default "kN")
  slBcUnit?: string; // H13 — struct.rc_slab bc_unit ("mm" | "m"; default "mm")
  slHcUnit?: string; // H13 — struct.rc_slab hc_unit ("mm" | "m"; default "mm")
  slFckUnit?: string; // H13 — struct.rc_slab fck_unit ("MPa" | "kPa"; default "MPa")
  slFykUnit?: string; // H13 — struct.rc_slab fyk_unit ("MPa" | "kPa"; default "MPa")
  // struct.rc_slab_two_way
  twLxUnit?: string; // H13 — struct.rc_slab_two_way lx_unit ("mm" | "m"; default "mm")
  twLyUnit?: string; // H13 — struct.rc_slab_two_way ly_unit ("mm" | "m"; default "mm")
  twWEdUnit?: string; // H13 — struct.rc_slab_two_way w_Ed_unit ("kN/m²" | "N/m²"; default "kN/m²")
  twMSxSupUnit?: string; // H13 — struct.rc_slab_two_way M_sx_sup_unit ("kN·m/m" | "N·m/m"; default "kN·m/m")
  twMSxSpanUnit?: string; // H13 — struct.rc_slab_two_way M_sx_span_unit ("kN·m/m" | "N·m/m"; default "kN·m/m")
  twMSySupUnit?: string; // H13 — struct.rc_slab_two_way M_sy_sup_unit ("kN·m/m" | "N·m/m"; default "kN·m/m")
  twMSySpanUnit?: string; // H13 — struct.rc_slab_two_way M_sy_span_unit ("kN·m/m" | "N·m/m"; default "kN·m/m")
  twDUnit?: string; // H13 — struct.rc_slab_two_way d_unit ("mm" | "m"; default "mm")
  twDyUnit?: string; // H13 — struct.rc_slab_two_way dy_unit ("mm" | "m"; default "mm")
  twHUnit?: string; // H13 — struct.rc_slab_two_way h_unit ("mm" | "m"; default "mm")
  twFcuUnit?: string; // H13 — struct.rc_slab_two_way fcu_unit ("MPa" | "kPa"; default "MPa")
  twFyUnit?: string; // H13 — struct.rc_slab_two_way fy_unit ("MPa" | "kPa"; default "MPa")
  // struct.rc_slab_ddm
  ddmL1Unit?: string; // H13 — struct.rc_slab_ddm l1_unit ("mm" | "m"; default "mm")
  ddmL2Unit?: string; // H13 — struct.rc_slab_ddm l2_unit ("mm" | "m"; default "mm")
  ddmC1Unit?: string; // H13 — struct.rc_slab_ddm c1_unit ("mm" | "m"; default "mm")
  ddmC2Unit?: string; // H13 — struct.rc_slab_ddm c2_unit ("mm" | "m"; default "mm")
  ddmQuUnit?: string; // H13 — struct.rc_slab_ddm qu_unit ("kN/m²" | "N/m²"; default "kN/m²")
  ddmDeadUnit?: string; // H13 — struct.rc_slab_ddm D_unit ("kN/m²" | "N/m²"; default "kN/m²")
  ddmLiveUnit?: string; // H13 — struct.rc_slab_ddm L_unit ("kN/m²" | "N/m²"; default "kN/m²")
  ddmHUnit?: string; // H13 — struct.rc_slab_ddm h_unit ("mm" | "m"; default "mm")
  ddmDUnit?: string; // H13 — struct.rc_slab_ddm d_unit ("mm" | "m"; default "mm")
  ddmFcUnit?: string; // H13 — struct.rc_slab_ddm fc_unit ("MPa" | "kPa"; default "MPa")
  ddmFyUnit?: string; // H13 — struct.rc_slab_ddm fy_unit ("MPa" | "kPa"; default "MPa")
  // struct.steel_beam
  sbLengthUnit?: string; // H13 — struct.steel_beam length_unit ("mm" | "m"; default "mm")
  sbMomentUnit?: string; // H13 — struct.steel_beam moment_unit ("kN·m" | "N·m"; default "kN·m")
  sbUdlUnit?: string; // H13 — struct.steel_beam udl_unit ("kN/m" | "N/m"; default "kN/m")
  sbStressUnit?: string; // H13 — struct.steel_beam stress_unit ("MPa" | "kPa"; default "MPa")
  // struct.steel_tension
  tnLengthUnit?: string; // H13 — struct.steel_tension length_unit ("mm" | "m"; default "mm")
  tnStressUnit?: string; // H13 — struct.steel_tension stress_unit ("MPa" | "kPa"; default "MPa")
  // struct.steel_bolted_connection
  cnLengthUnit?: string; // H13 — struct.steel_bolted_connection length_unit ("mm" | "m"; default "mm")
  cnStressUnit?: string; // H13 — struct.steel_bolted_connection stress_unit ("MPa" | "kPa"; default "MPa")
  cnForceUnit?: string; // H13 — struct.steel_bolted_connection force_unit ("kN" | "N"; default "kN")
  // struct.wind_load
  wlLengthUnit?: string; // H13 — struct.wind_load length_unit ("m" | "mm"; default "m")
  // struct.seismic_base_shear
  eqForceUnit?: string; // H13 — struct.seismic_base_shear force_unit ("kN" | "N"; default "kN")
  eqLengthUnit?: string; // H13 — struct.seismic_base_shear length_unit ("m" | "mm"; default "m")
  // struct.steel_column
  scLengthUnit?: string; // H13 — struct.steel_column length_unit ("mm" | "m"; default "mm")
  scStressUnit?: string; // H13 — struct.steel_column stress_unit ("MPa" | "kPa"; default "MPa")
  scForceUnit?: string; // H13 — struct.steel_column force_unit ("kN" | "N"; default "kN")
  // hyd.manning
  mnBUnit?: string; // H13 — hyd.manning b_unit ("m" | "mm"; default "m")
  mnDiameterUnit?: string; // H13 — hyd.manning diameter_unit ("m" | "mm"; default "m")
  mnYUnit?: string; // H13 — hyd.manning y_unit ("m" | "mm"; default "m")
  mnTargetQUnit?: string; // H13 — hyd.manning target_Q_unit ("m3/s" | "L/s"; default "m3/s")
  // hyd.hydraulic_jump
  hjY1Unit?: string; // H13 — hyd.hydraulic_jump y1_unit ("m" | "mm"; default "m")
  // hyd.pipe_flow
  pfLUnit?: string; // H13 — hyd.pipe_flow L_unit ("m" | "mm"; default "m")
  pfDUnit?: string; // H13 — hyd.pipe_flow D_unit ("m" | "mm"; default "m")
  pfQUnit?: string; // H13 — hyd.pipe_flow Q_unit ("m3/s" | "L/s"; default "m3/s")
  pfHfAvailableUnit?: string; // H13 — hyd.pipe_flow hf_available_unit ("m" | "mm"; default "m")
  // hyd.flood_frequency
  hfMeanUnit?: string; // H13 — hyd.flood_frequency mean_unit ("m3/s" | "L/s"; default "m3/s")
  hfStdDevUnit?: string; // H13 — hyd.flood_frequency std_dev_unit ("m3/s" | "L/s"; default "m3/s")
  // hyd.hydrostatic_pressure
  hpDepthUnit?: string; // H13 — hyd.hydrostatic_pressure depth_unit ("m" | "mm"; default "m")
  hpTopDepthUnit?: string; // H13 — hyd.hydrostatic_pressure top_depth_unit ("m" | "mm"; default "m")
  hpGateHeightUnit?: string; // H13 — hyd.hydrostatic_pressure gate_height_unit ("m" | "mm"; default "m")
  hpGateWidthUnit?: string; // H13 — hyd.hydrostatic_pressure gate_width_unit ("m" | "mm"; default "m")
  hpPAtmUnit?: string; // H13 — hyd.hydrostatic_pressure p_atm_unit ("kPa" | "MPa"; default "kPa")
  // hyd.venturi_meter
  vnD1Unit?: string; // H13 — hyd.venturi_meter D1_unit ("m" | "mm"; default "m")
  vnD2Unit?: string; // H13 — hyd.venturi_meter D2_unit ("m" | "mm"; default "m")
  vnQUnit?: string; // H13 — hyd.venturi_meter Q_unit ("m3/s" | "L/s"; default "m3/s")
  // hyd.pump_sizing
  puQUnit?: string; // H13 — hyd.pump_sizing Q_unit ("m3/s" | "L/s"; default "m3/s")
  puLUnit?: string; // H13 — hyd.pump_sizing L_unit ("m" | "mm"; default "m")
  puDUnit?: string; // H13 — hyd.pump_sizing D_unit ("m" | "mm"; default "m")
  // mat.concrete_strength
  csLoadUnit?: string; // H13 — mat.concrete_strength load_unit ("kN" | "N"; default "kN")
  csSpecifiedStrengthUnit?: string; // H13 — mat.concrete_strength specified_strength_unit ("MPa" | "kPa"; default "MPa")
  // mat.flexural_strength
  flexSpanUnit?: string; // H13 — mat.flexural_strength span_unit ("mm" | "m"; default "mm")
  flexWidthUnit?: string; // H13 — mat.flexural_strength width_unit ("mm" | "m"; default "mm")
  flexDepthUnit?: string; // H13 — mat.flexural_strength depth_unit ("mm" | "m"; default "mm")
  flexLoadUnit?: string; // H13 — mat.flexural_strength load_unit ("kN" | "N"; default "kN")
  flexSpecifiedStrengthUnit?: string; // H13 — mat.flexural_strength specified_strength_unit ("MPa" | "kPa"; default "MPa")
  // mat.concrete_mix_design
  cmFckUnit?: string; // H13 — mat.concrete_mix_design fck_unit ("MPa" | "kPa"; default "MPa")
  cmStdDevUnit?: string; // H13 — mat.concrete_mix_design std_dev_unit ("MPa" | "kPa"; default "MPa")
  // mat.aggregate_grading
  agSieveUnit?: string; // H13 — mat.aggregate_grading sieve_unit ("mm" | "m"; default "mm")
  // mat.steel_tensile
  tsDiameterUnit?: string; // H13 — mat.steel_tensile diameter_unit ("mm" | "m"; default "mm")
  tsWidthUnit?: string; // H13 — mat.steel_tensile width_unit ("mm" | "m"; default "mm")
  tsThicknessUnit?: string; // H13 — mat.steel_tensile thickness_unit ("mm" | "m"; default "mm")
  tsGaugeLengthUnit?: string; // H13 — mat.steel_tensile gauge_length_unit ("mm" | "m"; default "mm")
  tsYieldLoadUnit?: string; // H13 — mat.steel_tensile yield_load_unit ("kN" | "N"; default "kN")
  tsMaxLoadUnit?: string; // H13 — mat.steel_tensile max_load_unit ("kN" | "N"; default "kN")
  tsFinalLengthUnit?: string; // H13 — mat.steel_tensile final_length_unit ("mm" | "m"; default "mm")
  tsMinYieldUnit?: string; // H13 — mat.steel_tensile min_yield_unit ("MPa" | "kPa"; default "MPa")
  tsMinUltimateUnit?: string; // H13 — mat.steel_tensile min_ultimate_unit ("MPa" | "kPa"; default "MPa")
  // mat.slump
  smSlumpUnit?: string; // H13 — mat.slump slump_unit ("mm" | "m"; default "mm")
  // svy.traverse_bowditch — lengthsUnit is shared with circular_curve + vertical_curve
  lengthsUnit?: string; // H13 — traverse / circular / vertical lengths_unit ("m" | "mm"; default "m")
  // transport.pavement_traffic
  ptAxleLoadUnit?: string; // H13 — transport.pavement_traffic axle_load_unit ("kN" | "N"; default "kN")
  // transport.pavement_flexible
  pvD1Unit?: string; // H13 — transport.pavement_flexible D1_unit ("mm" | "m"; default "mm")
  pvD2Unit?: string; // H13 — transport.pavement_flexible D2_unit ("mm" | "m"; default "mm")
  pvD3Unit?: string; // H13 — transport.pavement_flexible D3_unit ("mm" | "m"; default "mm")
  // transport.pavement_rigid
  prEUnit?: string; // H13 — transport.pavement_rigid E_unit ("MPa" | "kPa"; default "MPa")
  prHUnit?: string; // H13 — transport.pavement_rigid h_unit ("mm" | "m"; default "mm")
  prPUnit?: string; // H13 — transport.pavement_rigid P_unit ("kN" | "N"; default "kN")
  prAUnit?: string; // H13 — transport.pavement_rigid a_unit ("mm" | "m"; default "mm")
  prFRUnit?: string; // H13 — transport.pavement_rigid f_r_unit ("MPa" | "kPa"; default "MPa")
  // trn.signal_timing
  sigCrossingUnit?: string; // H13 — trn.signal_timing crossing_unit ("m" | "mm"; default "m")
  // env.sedimentation
  sedDiameterUnit?: string; // H13 — env.sedimentation diameter_unit ("mm" | "m"; default "mm")
  sedFlowUnit?: string; // H13 — env.sedimentation flow_unit ("m3/day" | "L/s" | "m3/s"; default "m3/day")
  // env.water_disinfection
  wdFlowUnit?: string; // H13 — env.water_disinfection flow_unit ("m3/day" | "L/s" | "m3/s"; default "m3/day")
  // env.water_filtration
  wfFlowUnit?: string; // H13 — env.water_filtration flow_unit ("m3/day" | "L/s" | "m3/s"; default "m3/day")
  // general.bar_bending_schedule
  bbSegmentUnit?: string; // H13 — general.bar_bending_schedule segment_unit ("mm" | "m"; default "mm")
  // general.earthwork_volumes
  ewLengthUnit?: string; // H13 — general.earthwork_volumes length_unit ("m" | "mm"; default "m")
  seQGross?: number | null; // H7 — settlement gross contact pressure q_gross (kPa) instead of net q
  fck?: number;
  fyk?: number;
  alphaCc?: number;
  gammaC?: number;
  gammaS?: number;
  rcCode?: string; // "EC2" | "ACI" | "BS8110"
  rcShape?: string; // "rectangular" | "T" | "L"
  rcSolveFor?: string; // "moment" (analysis) | "steel" (design)
  rcBf?: number; // effective flange width (T/L)
  rcHf?: number; // flange thickness (T/L)
  rcBw?: number; // web width (T/L)
  rcAsPrime?: number; // compression steel A_s' (doubly-reinforced)
  rcDPrime?: number; // depth to compression steel d'
  rcMEd?: number; // design moment M_Ed (design mode)
  // pad footing (struct.pad_footing) — concentric square/rectangular pad
  // under a square/rectangular column, any code (BS 8110 / EC2 / ACI),
  // solving for the plan + steel (design) or the utilisations (check).
  pdCode?: string; // "EC2" | "ACI" | "BS8110"
  pdSolveFor?: string; // "design" (size plan + steel) | "check" (verify given footing)
  pdNEd?: number; // design column load N_Ed (kN)
  pdQAllow?: number; // design / allowable bearing pressure q_allow (kPa)
  pdB?: number; // footing width B (mm) — check mode
  pdL?: number; // footing length L (mm) — check mode; defaults to B
  pdBc?: number; // column width b_c (mm)
  pdHc?: number; // column depth h_c (mm) — defaults to b_c
  pdD?: number; // effective depth d (mm; falls back to shared d)
  pdH?: number; // overall depth h (mm) — enables the gross-area minima
  pdAsProv?: number; // provided bottom steel, B-direction total (mm²) — check mode
  pdAsProvL?: number; // provided bottom steel, L-direction total (mm²) — check mode; defaults to pdAsProv
  // strip footing (struct.strip_footing) — continuous wall footing per 1 m run,
  // any code (BS 8110 / EC2 / ACI), solving for the width + steel (design) or
  // the utilisations (check). No punching: a continuous strip has no two-way action.
  stCode?: string; // "EC2" | "ACI" | "BS8110"
  stSolveFor?: string; // "design" (size width + steel) | "check" (verify given footing)
  stNEd?: number; // wall line load N_Ed (kN/m)
  stQAllow?: number; // design / allowable bearing pressure q_allow (kPa)
  stT?: number; // wall thickness t (mm)
  stB?: number; // strip width B (mm) — check mode
  stD?: number; // effective depth d (mm; falls back to shared d)
  stH?: number; // overall depth h (mm) — enables the gross-area minima
  stAsProv?: number; // provided bottom steel (mm²/m) — check mode
  stAsProvLong?: number; // provided longitudinal steel (mm²/m) — check mode, optional
  // SPT/CPT correlation (geotech.spt_cpt_correlation) — one module, two
  // modes. spt: N + overburden + corrections; cpt: qc + stresses + soil.
  spMode?: string; // "spt" | "cpt"
  spStandard?: string; // "BS" | "ASTM"
  spN?: number; // raw SPT blow count N (blows/300 mm) — spt mode
  spSigmaEff?: number; // effective vertical stress σ′_v (kPa)
  spER?: number; // hammer energy ratio ER (%) — spt mode
  spRod?: number; // rod length (m) — spt mode
  spLiners?: boolean; // sampler with liners — spt mode
  spBorehole?: number; // borehole diameter (mm) — spt mode
  spQc?: number; // cone resistance qc (kPa) — cpt mode
  spSigmaV?: number; // total vertical stress σv (kPa) — cpt mode
  spSoil?: string; // "sand" | "clay" — cpt mode
  spNk?: number; // cone factor Nk — cpt mode, clay
  spFs?: number; // sleeve friction fs (kPa) — cpt mode, optional
  spU2?: number; // pore pressure u2 (kPa) — cpt mode, optional
  spAreaRatio?: number; // cone area ratio a — cpt mode, with u2
  // permeability (geotech.permeability) — constant-head / falling-head /
  // Hazen estimate.
  pmMode?: string; // "constant_head" | "falling_head" | "hazen"
  pmStandard?: string; // "BS" | "ASTM"
  pmVolume?: number; // volume collected V (cm³) — constant-head
  pmTime?: number; // elapsed time t (s) — head tests
  pmLength?: number; // specimen length L (mm) — head tests
  pmArea?: number; // specimen area A (mm²) — head tests
  pmHead?: number; // constant head difference h (mm) — constant-head
  pmStandpipeArea?: number; // standpipe area a (mm²) — falling-head
  pmH1?: number; // standpipe head at start h1 (mm) — falling-head
  pmH2?: number; // standpipe head at end h2 (mm) — falling-head
  pmD10?: number; // effective grain size D10 (mm) — hazen
  pmHazenC?: number; // Hazen coefficient C — hazen
  // CBR (geotech.cbr) — load–penetration test.
  cbrStandard?: string; // "BS" | "ASTM"
  cbrLoad25?: number; // plunger load at 2.5 mm (kN)
  cbrLoad50?: number; // plunger load at 5.0 mm (kN)
  cbrRepeat?: boolean; // repeat confirmed — 5.0 mm value may govern
  cbrDryDensity?: number; // specimen dry density (Mg/m³) — optional
  cbrMoisture?: number; // specimen moisture content (%) — optional
  // wind load (struct.wind_load) — design wind pressure + total force on
  // a building face, ASCE 7-16 or BS EN 1991-1-4. One code path only.
  wlCode?: string; // "ASCE7" | "EC1"
  wlWindSpeed?: number; // basic wind speed (m/s): ASCE V, EC1 v_b
  wlHeight?: number; // building height H (m)
  wlWidth?: number; // building width B — face width (m)
  wlExposure?: string; // ASCE only: "B" | "C" | "D"
  wlKzt?: number; // ASCE topographic factor (default 1.0)
  wlKe?: number; // ASCE ground-elevation factor (default 1.0)
  wlKd?: number; // ASCE wind directionality factor (default 0.85)
  wlG?: number; // ASCE gust-effect factor (default 0.85, rigid)
  wlCpW?: number; // ASCE windward pressure coefficient (default +0.8)
  wlCpL?: number; // ASCE leeward pressure coefficient (default -0.5)
  wlGCpi?: number; // ASCE internal pressure coefficient magnitude (default 0.18)
  wlTerrain?: string; // EC1 only: "0" | "I" | "II" | "III" | "IV"
  wlC0?: number; // EC1 orography factor (default 1.0)
  wlHOverD?: number; // EC1 h/d for Table 7.1 c_pe interpolation (default 1.0)
  // seismic base shear (struct.seismic_base_shear) — equivalent lateral
  // force, ASCE 7-10 or EN 1998-1. One code path only. Prefix is `eq*`
  // (earthquake): `sb*` is already the steel beam's prefix.
  eqCode?: string; // "ASCE7" | "EC8"
  eqRegular?: boolean; // regular in elevation (EC8 LFM + ASCE ELF scope)
  eqSs?: number; // ASCE: mapped MCE spectral response, short period S_s (g)
  eqS1?: number; // ASCE: mapped MCE spectral response, 1 s period S_1 (g)
  eqSiteClass?: string; // ASCE: "A" | "B" | "C" | "D" | "E" | "F"
  eqR?: number; // ASCE: response modification coefficient R
  eqIe?: number; // ASCE: importance factor I_e
  eqW?: number; // ASCE: effective seismic weight W (kN)
  eqHn?: number; // ASCE: structural height h_n (m)
  eqT?: number; // ASCE: fundamental period T (s) — optional, derived from system if omitted
  eqTL?: number; // ASCE: long-period transition period T_L (s)
  eqSystem?: string; // ASCE period system: "steel_moment" | "concrete_moment" | "steel_braced" | "other"
  eqAg?: number; // EC8: design ground acceleration a_g (g)
  eqGroundType?: string; // EC8: "A" | "B" | "C" | "D" | "E" | "S1" | "S2"
  eqQ?: number; // EC8: behaviour factor q
  eqMass?: number; // EC8: total mass m (t)
  eqHeight?: number; // EC8: building height H (m)
  eqT1?: number; // EC8: fundamental period T_1 (s) — optional, derived if omitted
  eqNStoreys?: number; // EC8: number of storeys (λ = 0.85 needs > 2)
  eqStoreys?: { height: number; load: number }[]; // optional per-storey {height m, load kN or t}; must sum to the total within 1%
  // steel column (struct.steel_column) — axial compression resistance to
  // BS 5950-1:2000 §4.7 (Perry–Robertson strut formula, Table 11 classes).
  scAg?: number; // gross area A_g (mm²)
  scRx?: number; // radius of gyration about x–x r_x (mm)
  scRy?: number; // radius of gyration about y–y r_y (mm)
  scLex?: number; // effective length about x–x L_ex (mm)
  scLey?: number; // effective length about y–y L_ey (mm)
  scPy?: number; // design strength p_y (N/mm², default 275)
  scE?: number; // Young's modulus E (N/mm², default 205000)
  scCurveX?: string; // strut curve about x–x: "a" | "b" | "c" | "d" (default "b")
  scCurveY?: string; // strut curve about y–y: "a" | "b" | "c" | "d" (default "c")
  scAxialLoad?: number; // applied axial load F_c (kN) — enables utilisation
  scSectionType?: string; // "rolled" | "welded" (classification limits)
  scBOutstand?: number; // flange outstand b (mm) — hint: (B − t_w)/2
  scT?: number; // flange thickness T (mm)
  scWebD?: number; // web depth d (mm)
  scWebT?: number; // web thickness t (mm)
  // bar bending schedule (general.bar_bending_schedule) — a bar list, not scalars
  bbBars?: BbsBarRow[]; // one row per mark; segmentsMm is comma-separated
  bbWastePct?: number; // wastage / laps allowance (%), default 0
  // concrete mix design (mat.concrete_mix_design) — ACI 211.1 absolute-volume
  cmFck?: number; // specified characteristic strength f'_c (MPa)
  cmStdDev?: number; // standard deviation s of past results (MPa)
  cmWcRatio?: number; // water–cement ratio w/c (engineer-supplied)
  cmWater?: number; // mixing water (kg/m³, engineer-supplied)
  cmAirPct?: number; // air content (%)
  cmSgCement?: number; // specific gravity of cement (default 3.15)
  cmSgFine?: number; // specific gravity of the fine aggregate (SSD)
  cmSgCoarse?: number; // specific gravity of the coarse aggregate (SSD)
  cmFineFraction?: number; // fine aggregate as a fraction of total aggregate volume (0–1)
  // earthwork volumes (general.earthwork_volumes) — one row per segment
  ewSegments?: EarthworkSegmentRow[];
  // beam deflection (struct.beam_deflection) — one closed-form load case
  dfCase?: string; // "ss_udl" | "ss_point_mid" | "ss_point" | "cant_udl" | "cant_point_end" | "cant_point" | "fixed_udl" | "fixed_point_mid"
  dfSpan?: number; // span L (m)
  dfE?: number; // Young's modulus E (MPa)
  dfI?: number; // second moment of area I (mm⁴)
  dfW?: number; // UDL w (kN/m) — UDL cases only
  dfP?: number; // point load P (kN) — point-load cases only
  dfA?: number; // load position a (m) — ss_point / cant_point only
  dfLimitRatio?: number; // deflection limit as span/limitRatio (default 250, supplied not code)
  // raft foundation (struct.raft_foundation) — rigid rectangular raft, linear
  // bearing-pressure distribution, any code (BS 8110 / EC2 / ACI); design sizes
  // the plan from N_total/q_allow + aspect ratio, check verifies a given raft.
  rfCode?: string; // "EC2" | "ACI" | "BS8110"
  rfSolveFor?: string; // "design" (size plan + steel) | "check" (verify given raft)
  rfNTotal?: number; // total vertical load N_total (kN)
  rfMx?: number; // total moment about the x-axis M_x (kN·m) — enlarges the plan in design mode
  rfMy?: number; // total moment about the y-axis M_y (kN·m) — enlarges the plan in design mode
  rfQAllow?: number; // design / allowable bearing pressure q_allow (kPa)
  rfAspectRatio?: number; // aspect ratio r = L/B — design mode
  rfB?: number; // raft width B (mm) — check mode
  rfL?: number; // raft length L (mm) — check mode
  rfNCol?: number; // governing column load N_col (kN)
  rfBc?: number; // governing column width b_c (mm)
  rfHc?: number; // governing column depth h_c (mm) — defaults to b_c
  rfEdgeB?: number; // edge distance, B-direction (mm)
  rfEdgeL?: number; // edge distance, L-direction (mm)
  rfD?: number; // effective depth d (mm; falls back to shared d)
  rfH?: number; // overall depth h (mm) — enables the gross-area minima
  rfAsProv?: number; // provided bottom steel (mm²/m) — check mode
  // combined footing (struct.combined_footing) — one rectangular/trapezoidal
  // footing for two columns, any code (BS 8110 / EC2 / ACI); design sizes the
  // plan so the resultant sits at mid-length, check verifies a given footing.
  cbCode?: string; // "EC2" | "ACI" | "BS8110"
  cbSolveFor?: string; // "design" (size plan + steel) | "check" (verify given footing)
  cbShape?: string; // "rectangular" | "trapezoidal"
  cbN1?: number; // column 1 load N_1 (kN, left)
  cbN2?: number; // column 2 load N_2 (kN, right)
  cbS?: number; // column centre-to-centre spacing s (mm)
  cbQAllow?: number; // design / allowable bearing pressure q_allow (kPa)
  cbB?: number; // footing width B (mm) — check mode, rectangular
  cbL?: number; // footing length L (mm) — check mode
  cbB1?: number; // end width under column 1 (mm) — check mode, trapezoidal
  cbB2?: number; // end width under column 2 (mm) — check mode, trapezoidal
  cbBc1?: number; // column 1 width b_c1 (mm)
  cbHc1?: number; // column 1 depth h_c1 (mm) — defaults to b_c1
  cbBc2?: number; // column 2 width b_c2 (mm) — defaults to b_c1
  cbHc2?: number; // column 2 depth h_c2 (mm) — defaults to b_c2
  cbD?: number; // effective depth d (mm; falls back to shared d)
  cbH?: number; // overall depth h (mm) — enables the gross-area minima
  cbAsProvLong?: number; // provided longitudinal steel total (mm²) — check mode
  cbAsProvTrans?: number; // provided transverse steel per metre (mm²/m) — check mode
  // rc slab (struct.rc_slab) — one-way solid slab as a 1 m wide strip, any
  // code (BS 8110 / EC2 / ACI), solving for the depth + steel (design) or
  // the utilisations (check); optional internal punching check.
  slCode?: string; // "EC2" | "ACI" | "BS8110"
  slSolveFor?: string; // "design" (size depth + steel) | "check" (verify given slab)
  slSupport?: string; // "simply_supported" | "one_end_continuous" | "both_ends_continuous" | "cantilever"
  slL?: number; // effective span L (mm)
  slWEd?: number; // total design load w_Ed, incl. self-weight (kN/m²)
  slD?: number; // effective depth d (mm; falls back to shared d)
  slH?: number; // overall depth h (mm) — enables the gross-area minima + ACI deflection check
  slAsProv?: number; // provided main steel (mm²/m) — check mode
  slAsProvTrans?: number; // provided transverse steel (mm²/m) — check mode; defaults to the distribution requirement
  slNEd?: number; // design column load N_Ed (kN) — punching check; needs slBc
  slBc?: number; // column width b_c (mm) — punching check; needs slNEd
  slHc?: number; // column depth h_c (mm) — punching check; defaults to b_c
  // rc slab two-way (struct.rc_slab_two_way) — two-way solid slab by the
  // BS 8110-1:1997 coefficient tables (Tables 3.13/3.14 moments,
  // Table 3.15 shear); BS 8110 only, EC2/ACI do not codify two-way
  // moments the same way.
  twEdge?: string; // edge condition — one of the Table 3.14 panel types
  // ("interior", "one_short_edge_discontinuous", ...) or
  // "simply_supported" (Table 3.13)
  twLx?: number; // short span l_x (mm) — must be the shorter span
  twLy?: number; // long span l_y (mm); ly/lx must not exceed 2.0
  twWEd?: number; // total design load w_Ed, incl. self-weight (kN/m²)
  twD?: number; // effective depth d (mm; falls back to shared d)
  twDy?: number; // effective depth of the long-span (inner-layer) steel d_y (mm) — defaults to d
  twH?: number; // overall depth h (mm) — enables the Table 3.25 minimum
  // rc slab DDM (struct.rc_slab_ddm) — two-way flat plate by the ACI 318
  // Direct Design Method (§8.10); ACI 318 only, flat plate without beams,
  // exterior edge without edge beam, one direction per run.
  ddmL1?: number; // span in the direction of the moments l_1, centre-to-centre (mm)
  ddmL2?: number; // transverse span l_2 — width of the design strip (mm)
  ddmC1?: number; // column dimension in the l_1 direction c_1 (mm)
  ddmC2?: number; // column dimension in the l_2 direction c_2 (mm)
  ddmQu?: number; // total factored uniformly distributed load q_u (kN/m²)
  ddmD?: number; // unfactored dead load D (kN/m²) — L/D ≤ 2 limit only
  ddmL?: number; // unfactored live load L (kN/m²) — L/D ≤ 2 limit only
  ddmSpans1?: number; // continuous spans in the l_1 direction (≥ 3)
  ddmSpans2?: number; // continuous spans in the l_2 direction (≥ 3)
  ddmH?: number; // overall slab thickness h (mm)
  ddmDepth?: number; // effective depth d (mm; falls back to shared d)
  // steel beam (struct.steel_beam) — hot-rolled I-section under a uniform
  // vertical load, any code (BS 5950-1 / EC3 / AISC 360), solving for the
  // capacities + utilisations (check) or the required section (design).
  sbCode?: string; // "BS5950" | "EC3" | "AISC"
  sbSolveFor?: string; // "check" (verify given section) | "design" (required section)
  sbSupport?: string; // "simply_supported" | "one_end_continuous" | "both_ends_continuous" | "cantilever"
  sbL?: number; // span L (mm)
  sbLb?: number; // unrestrained length L_b (mm) — defaults to L
  sbWEd?: number; // total design load w_Ed, incl. self-weight (kN/m)
  sbWSLS?: number; // serviceability load w_SLS (kN/m) — omit to skip deflection
  sbD?: number; // overall depth D (mm) — check mode
  sbBf?: number; // flange width b_f (mm) — check mode
  sbTf?: number; // flange thickness t_f (mm) — check mode
  sbTw?: number; // web thickness t_w (mm) — check mode
  sbR?: number; // root radius r (mm) — check mode; omit for the no-fillet web depth
  sbA?: number; // cross-sectional area A (mm²) — check mode
  sbIx?: number; // second moment of area, major axis I_x (mm⁴) — check mode
  sbIy?: number; // second moment of area, minor axis I_y (mm⁴) — check mode
  sbZx?: number; // elastic section modulus Z_x (mm³) — check mode
  sbSx?: number; // plastic section modulus S_x (mm³) — check mode
  sbRy?: number; // radius of gyration, minor axis r_y (mm) — check mode
  sbJ?: number; // torsion constant J (mm⁴) — check mode; estimated when omitted
  sbCw?: number; // warping constant C_w (mm⁶) — check mode; estimated when omitted
  sbFy?: number; // steel strength p_y / f_y / F_y (MPa)
  sbSectionType?: string; // "rolled" | "welded" (BS 5950 shear-buckling gate, §4.2.3)
  sbE?: number; // modulus of elasticity E (MPa) — per-code default when omitted
  sbGammaM0?: number; // EC3 partial factor γ_M0
  sbGammaM1?: number; // EC3 partial factor γ_M1
  sbDeflLimit?: number; // deflection limit as span/deflection (360 = L/360)
  sbRestrained?: boolean; // compression flange fully restrained — skip LTB
  sbLEFactor?: number; // effective-length factor for LTB (L_E = factor × L_b)
  // steel tension member (struct.steel_tension) — flat bar with bolt
  // holes, any code (EC3 / BS 5950-1 / AISC 360).
  tnCode?: string; // "EC3" | "BS5950" | "AISC"
  tnB?: number; // bar width b (mm)
  tnT?: number; // bar thickness t (mm)
  tnFy?: number; // yield strength f_y / p_y / F_y (MPa)
  tnFu?: number; // ultimate strength f_u / F_u (MPa)
  tnHoles?: number; // number of holes across the section
  tnD0?: number; // hole diameter d_0 (mm)
  tnGammaM0?: number; // EC3 partial factor γ_M0
  tnGammaM2?: number; // EC3 partial factor γ_M2
  tnU?: number; // AISC shear-lag factor U — omit for the plate default 1.0
  // steel bolted connection (struct.steel_bolted_connection) — one bolt
  // group, any code (EC3 / BS 5950-1 / AISC 360).
  cnCode?: string; // "EC3" | "BS5950" | "AISC"
  cnBolts?: number; // number of bolts n
  cnPlanes?: number; // shear planes per bolt (1 | 2)
  cnD?: number; // bolt diameter d (mm)
  cnD0?: number; // hole diameter d_0 (mm)
  cnAs?: number; // tensile stress area A_s (mm²) — omit with threads excluded
  cnGrade?: string; // bolt grade, e.g. "8.8"
  cnFub?: number; // bolt ultimate strength f_ub (MPa) — omit for AISC
  cnBoltType?: string; // AISC bolt type: "A325" | "A490"
  cnThreadsInPlane?: boolean; // threads in the shear plane (default true)
  cnFu?: number; // plate ultimate strength f_u / F_u (MPa)
  cnPlateFy?: number; // plate yield strength (MPa) — BS 5950 bearing grade
  cnT?: number; // plate thickness t (mm)
  cnB?: number; // plate width b (mm)
  cnE1?: number; // end distance e_1 (mm)
  cnE2?: number; // edge distance e_2 (mm)
  cnP1?: number; // pitch along the load p_1 (mm)
  cnGammaM2?: number; // EC3 partial factor γ_M2
  cnPs?: number; // BS 5950 shear strength p_s (N/mm²) — omit for the 8.8 default
  cnMemberKn?: number; // connected member's design tension resistance (kN) — omit to skip the member check
  // rc beam shear — any section (rect / T / L web-governed), any code
  // (EC2 variable-strut / ACI V_c+V_s / BS 8110 v_c+links), solving for
  // capacity (links → V_Rd) or required links (V_Ed → A_sw/s).
  rsCode?: string; // "EC2" | "ACI" | "BS8110"
  rsShape?: string; // "rectangular" | "T" | "L"
  rsSolveFor?: string; // "capacity" (analysis) | "links" (design)
  rsD?: number; // effective depth d (shear-specific; falls back to shared d)
  rsBw?: number; // web width b_w (T/L)
  rsAsw?: number; // link area per set A_sw (capacity)
  rsS?: number; // link spacing s (capacity)
  rsTheta?: number | null; // strut inclination θ (EC2 capacity; optional)
  rsVEd?: number; // design shear demand V_Ed (design)
  rsAsl?: number | null; // longitudinal tension steel A_sl (optional V_Rd,c; required for BS 8110)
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
  // aggregate grading (mat.aggregate_grading) — ASTM C136 sieve analysis;
  // the envelope is the job specification quoted by the user.
  agType?: string; // "fine" | "coarse"
  agSieves?: { size: number; retained: number }[];
  agPan?: number; // pan mass (g)
  agEnvelope?: { size: number; minPassing: number; maxPassing: number }[];
  agFmMin?: number | null; // specified FM minimum (coarse aggregate)
  agFmMax?: number | null; // specified FM maximum (coarse aggregate)
  // steel tensile test (mat.steel_tensile) — BS EN ISO 6892-1 lab reduction.
  // NOTE (G7): the spec's st* prefix collides with strip footing, which
  // already owns st* in this file (stCode, stB, stD, …); the tensile fields
  // are ts* throughout (run.ts, testing-inputs.ts, wizard).
  tsShape?: string; // "round" | "rectangular"
  tsDiameter?: number; // bar diameter d (mm) — round only
  tsWidth?: number; // flat width b (mm) — rectangular only
  tsThickness?: number; // flat thickness t (mm) — rectangular only
  tsGaugeLength?: number; // original gauge length L_0 (mm)
  tsYieldLoad?: number; // yield load P_y (kN)
  tsMaxLoad?: number; // maximum load P_max (kN)
  tsFinalLength?: number; // gauge length after fracture L_u (mm)
  tsElastic?: { load: number; extension: number }[]; // elastic readings (kN, mm)
  tsMinYield?: number | null; // specified minimum f_y (MPa)
  tsMinUltimate?: number | null; // specified minimum f_u (MPa)
  tsMinElongation?: number | null; // specified minimum elongation (%)
  // slump (mat.slump) — BS EN 12350-2 test, BS EN 206 classes.
  // NOTE (G7): the spec's sl* prefix collides with the RC slab, which
  // already owns sl* in this file (slCode, slL, slD, …); the slump fields
  // are sm* throughout (run.ts, testing-inputs.ts, wizard).
  smSlump?: number; // measured slump (mm)
  smType?: string; // "true" | "shear" | "collapse"
  smSpecifiedClass?: string | null; // "S1" | "S2" | "S3" | "S4" | "S5"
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
  // Load combinations (struct.load_combinations) — combine characteristic
  // load-case effects into code design combinations. Each case is one effect
  // (same effect+unit for all cases), typed in or linked from a saved
  // analysis result (linkLabel names the source when linked).
  lcCode?: string; // "EC0" | "ASCE7" | "BS8110"
  lcEffectLabel?: string;
  lcEffectUnit?: string;
  lcCategory?: string; // EC0 imposed category "A" | "B" | "C" | "D" | "E" | "H"
  lcCases?: { name: string; type: string; value: number; linkLabel?: string }[];
  // RC section analysis (struct.rc_section) — one rectangular section for
  // flexure + shear + N–M together. Links (Asw + s) are required: the shear
  // part cannot run in capacity mode without them. Uses the shared `rcCode`
  // field above for the design code ("EC2" | "ACI" | "BS8110").
  rcSecB?: number;
  rcSecH?: number;
  rcSecD?: number;
  rcSecCover?: number;
  rcSecAs?: number;
  rcSecAs2?: number;
  rcSecAsw?: number;
  rcSecS?: number;
  rcSecNEd?: number;
  rcSecMEd?: number;
  rcSecVEd?: number;
  // RC column N–M interaction (struct.rc_column) — any section, EC2/ACI/BS 8110, solve
  // for moment capacity at a given axial load or check a demand pair. The engine
  // builds the interaction diagram from strain compatibility and reports anchors.
  rcolCode?: string; // "EC2" | "ACI" | "BS8110"
  rcolShape?: string; // "rectangular" | "circular"
  rcolSolveFor?: string; // "moment" | "check" | "biaxial" (biaxial = BS 8110 §3.8.4.5 only)
  rcolCastDirection?: string; // "vertical" | "horizontal" — BS 8110 §3.12.6.2 max steel (6% / 8%)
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
  rcolMx?: number | null; // factored moment about the x-axis M_Edx (kN·m) — required for biaxial
  rcolMy?: number | null; // factored moment about the y-axis M_Edy (kN·m) — required for biaxial
  // closed-loop traverse (svy.traverse_bowditch) — legs as surveyed; the engine
  // derives latitudes/departures, misclosure, Bowditch corrections, adjusted
  // coordinates and the enclosed area.
  legs?: TraverseLegInput[];
  startEasting?: number;
  startNorthing?: number;
  lengthUnit?: string;
  travMinPrecision?: number | null; // project-specified minimum relative precision 1:X (null = not supplied)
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
  // shallow-foundation bearing capacity (geotech.bearing_capacity) — any footing
  // shape under Terzaghi / Meyerhof / EC7, drained or undrained, solving for the
  // bearing capacity of a given footing or the least width that carries a load.
  bcMethod?: string; // "terzaghi" | "meyerhof" | "ec7"
  bcShape?: string; // "strip" | "square" | "circular" | "rectangular"
  bcDrainage?: string; // "drained" | "undrained"
  bcSolveFor?: string; // "capacity" | "footing_size"
  bcB?: number | null; // footing width / diameter B (m) — capacity mode
  bcL?: number | null; // footing length L (m) — rectangular
  bcDf?: number | null; // founding depth D_f (m)
  bcQ?: number | null; // required / applied vertical load Q (kN, or kN/m for strip)
  bcLBRatio?: number | null; // L/B held constant while sizing a rectangular footing
  bcGamma?: number; // bulk unit weight γ (kN/m³)
  bcC?: number | null; // cohesion c′ or undrained strength c_u (kPa)
  bcPhi?: number | null; // friction angle φ′ (deg) — drained
  bcWaterTableDepth?: number | null; // water-table depth d_w below ground (m)
  bcGammaSat?: number | null; // saturated unit weight γ_sat below the water table (kN/m³)
  bcFS?: number | null; // global factor of safety (Terzaghi / Meyerhof)
  bcGammaPhi?: number | null; // EC7 partial factor on tanφ′
  bcGammaC?: number | null; // EC7 partial factor on c′
  bcGammaCu?: number | null; // EC7 partial factor on c_u
  bcGammaRv?: number | null; // EC7 partial resistance factor γ_R;v
  bcAlpha?: number | null; // load inclination from vertical α (deg)
  // foundation settlement (geotech.settlement) — immediate elastic / Schmertmann,
  // plus a supplied consolidation settlement for the total, checked vs allowable.
  seMethod?: string; // "elastic" | "schmertmann"
  seShape?: string; // "strip" | "square" | "circular" | "rectangular"
  sePosition?: string; // "centre" | "corner" | "average" | "rigid" (elastic only)
  seQ?: number | null; // net applied contact pressure Δp (kPa)
  seB?: number | null; // footing width / diameter B (m)
  seL?: number | null; // footing length L (m) — rectangular; strip defaults 10B
  seDf?: number | null; // founding depth D_f (m)
  seGamma?: number | null; // unit weight γ (kN/m³) — Schmertmann
  seEs?: number | null; // soil modulus E_s (MPa)
  seNu?: number | null; // Poisson's ratio ν (elastic)
  seLayers?: { thickness_m: number; E_MPa: number }[] | null; // Schmertmann layers, top-down
  seTYears?: number | null; // time since loading (yr) — Schmertmann C2
  seScMm?: number | null; // supplied primary consolidation settlement S_c (mm)
  seSAllowMm?: number | null; // allowable total settlement (mm), default 25
  // axial pile capacity (geotech.pile_capacity) — single pile, shaft +
  // end bearing under BS 8004 / EC7 / ACI, solving for the capacity of a
  // given pile or the least length that carries a load; optional pile-cap
  // check (cap as a pad on piles, BS 8110 / EC2 / ACI 318 Ch. 13).
  pcCode?: string; // "BS8004" | "EC7" | "ACI"
  pcSolveFor?: string; // "capacity" | "pile_length"
  pcSoil?: string; // "clay" (undrained, α-method) | "sand" (drained, β-method)
  pcD?: number; // pile diameter D (m)
  pcL?: number | null; // pile length L (m) — capacity mode; pile_length solves for it
  pcQ?: number | null; // applied axial load Q (kN) — required for pile_length, optional in capacity
  pcCu?: number | null; // undrained strength c_u, shaft average (kPa) — clay
  pcCuBase?: number | null; // undrained strength c_u at the base (kPa) — clay; defaults to pcCu
  pcAlpha?: number | null; // adhesion factor α — clay; defaults to 0.7 (bored pile)
  pcNc?: number | null; // end-bearing factor N_c — clay; defaults to 9
  pcPhi?: number | null; // friction angle φ′ (deg) — sand
  pcGammaEff?: number | null; // effective unit weight γ′ (kN/m³) — sand
  pcBeta?: number | null; // shaft friction coefficient β — sand; Burland default when omitted
  pcFS?: number | null; // global factor of safety (BS 8004 / ACI)
  pcGammaCu?: number | null; // EC7 partial factor on c_u
  pcGammaPhi?: number | null; // EC7 partial factor on tanφ′
  pcPileType?: string; // EC7 pile type: "bored" | "driven" | "cfa" — sets the γ_t default (UK NA Tables A.NA.6–8: bored 2.0, driven 1.7, CFA 2.0)
  pcXi?: number | null; // EC7 correlation factor ξ — defaults to 1.55 (UK NA Table A.NA.10, one ground-test profile)
  pcGammaT?: number | null; // EC7 total resistance factor γ_t — defaults by pile type (see pcPileType)
  pcGammaRd?: number | null; // EC7 model factor γ_Rd — defaults to 1.4 (UK NA A.3.3.2); 1.2 only with a maintained load test
  pcAlphaCc?: number | null; // EC2 cap α_cc
  pcGammaC?: number | null; // EC2 cap γ_c
  pcGammaS?: number | null; // EC2 cap γ_s
  pcCapB?: number | null; // pile-cap width B (mm) — cap check
  pcCapL?: number | null; // pile-cap length L (mm) — cap check; defaults to pcCapB
  pcCapBc?: number | null; // column width b_c (mm) — cap check
  pcCapHc?: number | null; // column depth h_c (mm) — cap check; defaults to pcCapBc
  pcCapD?: number | null; // cap effective depth d (mm) — cap check
  pcCapH?: number | null; // cap overall depth h (mm) — cap check; enables the gross-area minima
  pcCapAsProv?: number | null; // cap provided bottom steel, B-direction total (mm²) — cap check
  pcCapAsProvL?: number | null; // cap provided bottom steel, L-direction total (mm²) — cap check; defaults to pcCapAsProv
  pcCapNPiles?: number | null; // piles under the cap — square grid: 1, 4, 9, 16 or 25
  pcCapSpacing?: number | null; // pile centre-to-centre spacing s (mm) — cap check
  // soil phase relationships (geotech.phase_relationships) — porosity,
  // degree of saturation and unit weights from the phase diagram
  // (Das — Geotechnical Engineering; first principles, no code paths).
  phE?: number; // void ratio e (volume of voids / volume of solids)
  phW?: number; // water content w (%) — mass of water / mass of solids × 100
  phGs?: number; // specific gravity of the solids G_s
  phGammaW?: number; // unit weight of water γ_w (kN/m³) — omit for 9.81
  // pile group (geotech.pile_group) — individual piles versus block
  // failure (Das — Geotechnical Engineering; first principles, no code
  // paths). The single-pile capacity and the unit resistances are GIVEN
  // from the single-pile calculation, never re-derived from c_u here.
  pgRows?: number; // piles along one side of the grid
  pgCols?: number; // piles along the other side of the grid
  pgSpacing?: number; // centre-to-centre pile spacing s (m)
  pgDiameter?: number; // pile diameter D (m)
  pgLength?: number; // pile length L (m)
  pgSingleQu?: number; // ultimate capacity Q_u of one pile (kN) — given
  pgFs?: number; // unit shaft friction f_s (kPa) — given
  pgQb?: number; // end-bearing pressure q_b (kPa) — given
  // pavement design traffic (transport.pavement_traffic) — AASHTO 1993
  // ESAL method: AADT, % heavy, directional + lane distribution, truck
  // factor, growth rate and design life → daily ESALs, growth factor G
  // and design ESALs W18.
  ptAADT?: number; // annual average daily traffic, both directions (veh/day)
  ptPctHeavy?: number | null; // heavy vehicles as % of AADT (0–100); 0 is meaningful — the engine flags it
  ptDD?: number | null; // directional distribution (0–1; 0.5 = half each way)
  ptLDF?: number | null; // lane distribution factor (0–1; 0.8 = two lanes each way)
  ptTF?: number | null; // truck factor (ESALs per heavy vehicle)
  ptGrowth?: number | null; // traffic growth rate r (%/year)
  ptLife?: number | null; // design life n (years)
  // flexible pavement (transport.pavement_flexible) — AASHTO 1993
  // equation: the required structural number is SOLVED, never given;
  // the provided SN comes from the layer coefficients, thicknesses
  // (mm) and drainage coefficients.
  pvW18?: number; // design ESALs W18 over the design life (from pavement traffic)
  pvCBR?: number; // subgrade California bearing ratio (%)
  pvReliability?: number | null; // design reliability R (%); default 90
  pvS0?: number | null; // overall standard deviation S0; default 0.45
  pvP0?: number | null; // initial serviceability p0; default 4.2
  pvPt?: number | null; // terminal serviceability pt; default 2.5 (must be below p0)
  pvA1?: number; // surface layer coefficient a1 (asphalt ≈ 0.44)
  pvD1?: number; // surface thickness D1 (mm)
  pvA2?: number | null; // base layer coefficient a2 (granular ≈ 0.14)
  pvD2?: number | null; // base thickness D2 (mm) — omit for no base
  pvM2?: number | null; // base drainage coefficient m2 (1.0 = good drainage)
  pvA3?: number | null; // subbase layer coefficient a3 (granular ≈ 0.11)
  pvD3?: number | null; // subbase thickness D3 (mm) — omit for no subbase
  pvM3?: number | null; // subbase drainage coefficient m3 (1.0 = good drainage)
  // rigid pavement (transport.pavement_rigid) — Westergaard load
  // stresses (AASHTO 1993 rigid background): the radius of relative
  // stiffness l is COMPUTED from E, h, μ and k, never taken as a given.
  prE?: number | null; // concrete elastic modulus E (MPa); default 30,000
  prH?: number | null; // slab thickness h (mm)
  prK?: number | null; // modulus of subgrade reaction k (MPa/mm)
  prMu?: number | null; // Poisson's ratio of the concrete μ; default 0.15
  prP?: number | null; // wheel load P (kN)
  prA?: number | null; // contact radius of the wheel load a (mm); default 150
  prFr?: number | null; // concrete flexural strength f_r, modulus of rupture (MPa)
  // lateral earth pressure on a retaining wall (geotech.lateral_earth_pressure) —
  // Rankine / Coulomb, active / passive / at-rest, solving for the resultant
  // thrust & line of action or a gravity wall's factors of safety.
  lepMethod?: string; // "rankine" | "coulomb"
  lepCondition?: string; // "active" | "passive" | "at_rest"
  lepSolveFor?: string; // "thrust" | "wall_stability"
  lepH?: number; // retained height H (m)
  lepGamma?: number; // backfill unit weight γ (kN/m³)
  lepPhi?: number | null; // friction angle φ (deg)
  lepC?: number | null; // cohesion c (kPa)
  lepBeta?: number | null; // backfill slope β (deg)
  lepDelta?: number | null; // wall friction δ (deg) — Coulomb
  lepWallBatter?: number | null; // wall back-face batter θ from vertical (deg) — Coulomb
  lepSurcharge?: number | null; // uniform surface surcharge q (kPa)
  lepWaterTableDepth?: number | null; // water-table depth d_w below the crest (m)
  lepGammaSat?: number | null; // saturated unit weight γ_sat below the water table (kN/m³)
  lepOCR?: number | null; // over-consolidation ratio (at-rest K_0)
  lepK0?: number | null; // explicit at-rest coefficient K_0 (override)
  lepBaseWidth?: number | null; // gravity-wall base width B (m) — wall_stability
  lepWallUnitWeight?: number | null; // wall material unit weight γ_wall (kN/m³)
  lepBaseFriction?: number | null; // base friction angle δ_b (deg) for sliding
  lepBaseAdhesion?: number | null; // base adhesion c_b (kPa) for sliding
  lepPassiveToeDepth?: number | null; // toe embedment D_p (m) giving passive resistance
  lepFoundationPhi?: number | null; // foundation soil φ_f (deg) — bearing check (all four or none)
  lepFoundationC?: number | null; // foundation soil c_f (kPa) — bearing check
  lepFoundationGamma?: number | null; // foundation soil γ_f (kN/m³) — bearing check
  lepFoundationDepth?: number | null; // foundation depth D_f (m) — bearing check
  // slope stability (geotech.slope_stability) — infinite slope / Culmann planar
  // wedge / circular method of slices (Fellenius & Bishop), solving for the
  // factor of safety of any slope or its critical height / slip depth.
  ssMethod?: string; // "infinite" | "planar" | "slices"
  ssSolveFor?: string; // "fos" | "critical_height"
  ssGamma?: number; // bulk (or moist) unit weight γ (kN/m³)
  ssC?: number | null; // effective cohesion c′ (kPa)
  ssPhi?: number | null; // effective friction angle φ′ (deg)
  ssGammaSat?: number | null; // saturated unit weight γ_sat (kN/m³) — parallel seepage
  ssSlopeAngleDeg?: number; // slope face angle β (deg)
  ssH?: number | null; // slope height H (m) — planar / slices
  ssZ?: number | null; // slip-plane depth z (m) — infinite
  ssRu?: number | null; // pore-pressure ratio r_u = u / (γ z)
  ssSeepageParallel?: boolean; // steady seepage parallel to the slope surface
  ssSurcharge?: number | null; // uniform crest surcharge q (kPa)
  ssCircleX?: number | null; // trial-circle centre x (m) — slices
  ssCircleY?: number | null; // trial-circle centre y (m) — slices
  ssCircleR?: number | null; // trial-circle radius R (m) — slices
  ssNSlices?: number | null; // number of vertical slices — slices
  ssTargetFs?: number | null; // target FS at the critical height (critical_height)
  ssSlopeClass?: string; // "permanent" (design target FS ≥ 1.5) | "temporary" (≥ 1.3) — BS 6031:2009
  ssDesignTargetFs?: number | null; // explicit design-target FS — overrides the slope-class target
  // highway horizontal curve & superelevation (trn.horizontal_curve) — point-mass
  // closure e + f = V²/(K·R), solving for the minimum radius, the required
  // superelevation, the safe speed of a built curve, or its side-friction demand.
  hcUnitSystem?: string; // "metric" (km/h, m) | "us_customary" (mph, ft)
  hcSolveFor?: string; // "min_radius" | "superelevation" | "safe_speed" | "side_friction"
  hcDesignSpeed?: number | null; // design speed V (km/h or mph)
  hcRadius?: number | null; // curve radius R (m or ft) — built/target curve
  hcSuperelevation?: number | null; // built superelevation rate e (fraction, e.g. 0.07)
  hcEMax?: number | null; // maximum superelevation e_max (fraction, default 0.07)
  hcSideFrictionMax?: number | null; // side-friction factor f_max (omit ⇒ AASHTO table)
  hcSightDistance?: number | null; // sight distance S (m or ft) → middle-ordinate clearance
  hcLaneWidth?: number | null; // rotated pavement width w (m or ft) → runoff length
  hcNumLanesRotated?: number | null; // lanes rotated about the axis n (default 1)
  hcRelativeGradient?: number | null; // max relative gradient Δ for the runoff length
  // sight distance (trn.sight_distance) — AASHTO Green Book
  sdUnitSystem?: string; // "metric" | "us_customary"
  sdDesignSpeed?: number; // V (km/h metric, mph US)
  sdReactionTime?: number; // t (s), default 2.5
  sdFriction?: number; // f, default 0.35
  sdGradePercent?: number; // grade %, signed (+ uphill)
  sdProvided?: number | null; // sight distance available (m/ft)
  sdDecisionTime?: number | null; // t_dec (s) — DSD only when given
  sdPassT1?: number | null;
  sdPassDiff?: number | null;
  sdPassAccel?: number | null;
  sdPassT2?: number | null;
  sdPassOpp?: number | null;
  sdPassClear?: number | null;
  // highway capacity (trn.highway_capacity) — HCM 6th ed., Ch. 12/14.
  // Prefix is "cap", not "hc": "hc" is already the horizontal-curve
  // prefix in this file (hcUnitSystem, hcDesignSpeed, …).
  capFacility?: string; // "freeway" | "multilane"
  capVolume?: number; // V (veh/h)
  capPhf?: number; // PHF, default 0.92
  capNumLanes?: number; // N
  capFp?: number; // f_p, default 1.0
  capFHV?: number | null; // f_HV directly (wins over truck/RV shares)
  capPctTrucks?: number; // P_T (%)
  capPctRvs?: number; // P_R (%)
  capTerrain?: string; // "level" | "rolling" | "mountainous"
  capFFS?: number | null; // FFS (mph) directly
  capBFFS?: number | null; // BFFS (mph) before adjustments
  capAdjLW?: number; // f_LW (mph)
  capAdjLC?: number; // f_LC (mph)
  capAdjN?: number; // f_N (mph)
  capAdjID?: number; // f_ID (mph)
  // signal timing (trn.signal_timing) — Webster 1958
  sigPhases?: { name: string; demandFlow: number; saturationFlow: number }[];
  sigLostTime?: number; // L (s)
  sigPedPhase?: string | null; // phase name serving pedestrians
  sigPedCrossing?: number | null; // crossing distance (m)
  sigPedWalkSpeed?: number; // m/s, default 1.2
  // one-dimensional primary consolidation (geotech.consolidation) — Terzaghi;
  // solves for the settlement magnitude, the time to reach a degree, the degree
  // reached at a time, or cv back-calculated from an oedometer fitting point.
  consSolveFor?: string; // "settlement" | "time" | "degree" | "cv"
  consMethod?: string; // "index" (Cc/Cr) | "mv"
  consH0?: number | null; // compressible layer thickness H₀ (m)
  consE0?: number | null; // initial void ratio e₀ (index method)
  consSigma0?: number | null; // initial effective stress σ′₀ (kPa)
  consDeltaSigma?: number | null; // stress increment Δσ′ (kPa) — give this or σ′f
  consSigmaF?: number | null; // final effective stress σ′f (kPa) — alt to Δσ′
  consSigmaP?: number | null; // preconsolidation pressure σ′p (kPa) — over-consolidated
  consCc?: number | null; // compression index Cc (virgin e–log σ′ slope)
  consCr?: number | null; // recompression index Cr (below σ′p; default Cc/10)
  consMv?: number | null; // coefficient of volume compressibility mv (m²/MN)
  consCv?: number | null; // coefficient of consolidation cv (m²/yr) — time / degree
  consDrainage?: string; // "double" (H_dr = H₀/2) | "single" (H_dr = H₀)
  consTimeT?: number | null; // elapsed time t (yr) — solve_for = degree
  consTargetU?: number | null; // target degree of consolidation U (%) — solve_for = time
  consSpecHeight?: number | null; // oedometer specimen height (mm) — solve_for = cv
  consSpecDrainage?: string; // specimen drainage "double" | "single"
  consFitU?: number | null; // fitting degree 50 (log-t₅₀) or 90 (root-t₉₀)
  consFitTime?: number | null; // time to reach fit_U in the oedometer test (min)
  // pressurised full-bore pipe flow (hyd.pipe_flow) — Darcy–Weisbach (Colebrook /
  // Swamee–Jain) or Hazen–Williams, solving for the friction/total head loss, the
  // flow a known available head will drive, or the diameter that holds a loss
  // budget. Minor (local) fitting losses ΣK·V²/2g add on; the Reynolds number
  // sorts the regime (laminar / transitional / turbulent).
  pfMethod?: string; // "darcy" | "hazen_williams"
  pfSolveFor?: string; // "head_loss" | "flow" | "diameter"
  pfFrictionModel?: string; // "colebrook" | "swamee_jain" (Darcy turbulent factor)
  pfFlowInput?: string; // "Q" | "V" — which known drives a head_loss solve (wizard)
  pfLength?: number | null; // pipe length L (m)
  pfDiameter?: number | null; // internal diameter D (m) — the unknown when sizing
  pfDischarge?: number | null; // discharge Q (m³/s)
  pfVelocity?: number | null; // mean velocity V (m/s) — alternative to Q for head_loss
  pfRoughness?: number | null; // absolute wall roughness ε (mm; 0 = hydraulically smooth)
  pfNu?: number | null; // kinematic viscosity ν (m²/s) — Darcy
  pfHwC?: number | null; // Hazen–Williams roughness coefficient C
  pfMinorK?: number | null; // sum of minor-loss coefficients ΣK
  pfHfAvailable?: number | null; // available head hf (m) — flow / diameter solves
  // pump sizing (hyd.pump_sizing) — TDH + power + NPSH for a stated duty flow
  puMethod?: string; // "darcy" | "hazen_williams"
  puFrictionModel?: string; // "colebrook" | "swamee_jain"
  puDischarge?: number; // duty discharge Q (m³/s)
  puStaticLift?: number; // static lift H_static (m)
  puResidualHead?: number; // residual head at delivery (m)
  puLength?: number; // delivery-pipe length L (m)
  puDiameter?: number; // delivery-pipe diameter D (m)
  puRoughness?: number; // absolute roughness ε (mm)
  puNu?: number; // kinematic viscosity ν (m²/s)
  puHwC?: number; // Hazen–Williams C (hazen_williams only)
  puMinorK?: number; // ΣK for fittings on the delivery line
  puEfficiency?: number; // pump efficiency η as a fraction (default 0.70, assumed)
  puNpshRequired?: number; // NPSHr (m) — omit for no NPSH check
  puSuctionStatic?: number; // static suction head (m): + flooded, − lift
  puHfSuction?: number; // friction + minor loss in the suction line (m)
  // water demand (hyd.water_demand) — population × per-capita + peaks + storage
  dmPopulation?: number; // design population (persons)
  dmPerCapita?: number; // per-capita use q (L/person/day; design assumption)
  dmPeakDay?: number; // peak-day factor f_day
  dmPeakHour?: number; // peak-hour factor f_hour
  dmLosses?: number; // losses / unaccounted-for water (%)
  dmStorageDays?: number; // service storage (days of peak-day demand)
  dmFireStorage?: number; // fire reserve (m³)
  // sewer design (hyd.sewer_design) — circular gravity sewer, Manning
  swSolveFor?: string; // "check" | "diameter" | "slope"
  swQDesign?: number; // design flow Q (m³/s)
  swDiameter?: number; // pipe diameter D (m)
  swN?: number; // Manning roughness n
  swSlope?: number; // bed slope S (m/m)
  swDepthRatio?: number; // flow depth y/D (check depth / design fill)
  swSewerType?: string; // "foul" | "surface_water" — sets the self-cleansing default (0.75 / 1.0 m/s)
  swVMin?: number; // self-cleansing minimum velocity (m/s) — explicit override; blank = type default
  swVMax?: number; // maximum velocity (m/s)
  // discrete (Type I) particle settling (env.sedimentation) — the terminal settling
  // velocity of a particle by Stokes' law or the iterated general drag law, and the
  // basin overflow rate / removal efficiency / required area / smallest fully-removed
  // particle that follow, for any particle / fluid / basin and whichever is unknown.
  sedSolveFor?: string; // "efficiency" | "velocity" | "area" | "diameter"
  sedDragLaw?: string; // "auto" (regime-classified) | "stokes" (forced laminar)
  sedDiameter?: number | null; // particle diameter d (mm) — the unknown when solving for diameter
  sedParticleDensity?: number | null; // particle density ρp (kg/m³) — always required
  sedTemperature?: number | null; // water temperature T (°C) — sets ρ, μ unless overridden
  sedFluidDensity?: number | null; // fluid density ρ (kg/m³) — override for a non-water fluid
  sedFluidViscosity?: number | null; // dynamic viscosity μ (Pa·s) — override for a non-water fluid
  sedFlow?: number | null; // design flow Q (m³/d) — efficiency / area / diameter
  sedSurfaceArea?: number | null; // basin plan area A (m²); the unknown when solving for area
  sedLength?: number | null; // basin length (m) — with width, an alternative to surface area
  sedWidth?: number | null; // basin width (m) — with length, an alternative to surface area
  sedDepth?: number | null; // basin side water depth H (m) — for the detention time (optional)
  // rapid sand filtration (env.water_filtration) — design flow and filtration
  // rate → total filter area, area per bed (rounded up to whole m²), actual
  // rate, one-out rate and backwash water; design mode sizes the beds,
  // check mode verifies beds already sized.
  wfSolveFor?: string; // "design" | "check"
  wfFlow?: number; // design flow Q (m³/day)
  wfRate?: number; // design filtration rate v (m/h)
  wfNBeds?: number; // number of filter beds n
  wfBedArea?: number | null; // area per bed A_f (m²) — check mode only
  wfBackwashRate?: number | null; // backwash rate v_bw (m/h); default 30
  wfBackwashMin?: number | null; // backwash duration t_bw (min); default 10
  wfBackwashesPerDay?: number | null; // backwashes per bed per day; default 1
  // chlorination (env.water_disinfection) — demand + residual → dose; contact
  // time → CT against a required CT read from USEPA Table B-1 for the
  // temperature and pH, or a GIVEN regulatory value; daily chlorine use M = Q × D.
  wdFlow?: number; // design flow Q (m³/day)
  wdDemand?: number; // chlorine demand (mg/L)
  wdResidual?: number; // required free chlorine residual at the tap (mg/L)
  wdContactMin?: number; // contact time t (min)
  wdCtReq?: number; // required CT (mg·min/L) — a given regulatory value; blank = Table B-1 lookup
  wdTemperature?: number; // water temperature (°C) for the Table B-1 lookup
  wdPh?: number; // water pH for the Table B-1 lookup
  // rational method + Kirpich Tc (hyd.rational_runoff) — peak runoff from
  // a small catchment; the intensity is a GIVEN IDF input, never calculated.
  hrArea?: number; // catchment area A (km²)
  hrCoeff?: number; // runoff coefficient C (0, 1]
  hrFlowPath?: number; // longest flow path L (m)
  hrSlope?: number; // catchment slope S as a fraction (m/m)
  hrIntensity?: number; // design rainfall intensity i (mm/hr) — given, from the IDF curves at duration Tc
  // triangular hydrograph (hyd.unit_hydrograph) — rainfall excess to a
  // hydrograph peak; losses as a single lump.
  hhRainfall?: number; // storm rainfall P (mm)
  hhLosses?: number; // losses L (mm)
  hhArea?: number; // catchment area A (km²)
  hhBaseTime?: number; // hydrograph base time T_b (hr)
  // Gumbel flood frequency (hyd.flood_frequency) — design flood from a
  // record of annual maxima by the method of moments.
  hfMean?: number; // mean annual maximum flow (m³/s)
  hfStd?: number; // standard deviation of the annual maxima (m³/s)
  hfReturnPeriod?: number; // return period T (years)
  hfNYears?: number; // length of the record (years) — short-record limitation only
  // Φ-index losses (hyd.infiltration) — storm water balance, losses
  // spread evenly over the storm.
  hiRainfall?: number; // storm rainfall P (mm)
  hiRunoff?: number; // runoff depth R (mm), measured at the outlet
  hiDuration?: number; // storm duration t (hr)
  // hydrostatic pressure + gate force (hyd.hydrostatic_pressure) —
  // p = ρgh, F = p_c·A, p_abs = p_gauge + p_atm, head = p/ρg.
  hpRho?: number; // fluid density ρ (kg/m³) — omit for water 1000
  hpG?: number; // gravity g (m/s²) — omit for 9.81
  hpDepth?: number; // depth h (m) at which the gauge pressure is reported
  hpTopDepth?: number; // gate top edge below the free surface (m)
  hpGateHeight?: number; // gate height (m)
  hpGateWidth?: number; // gate width (m)
  hpPatm?: number; // atmospheric pressure (kPa) — omit for 101.3
  // Venturi meter (hyd.venturi_meter) — continuity through the
  // contraction, Bernoulli for the pressure drop.
  vnD1?: number; // upstream pipe diameter D₁ (m)
  vnD2?: number; // throat diameter D₂ (m) — must be smaller than D₁
  vnDischarge?: number; // discharge Q (m³/s)
  vnRho?: number; // fluid density ρ (kg/m³) — omit for water 1000
  vnG?: number; // gravity g (m/s²) — omit for 9.81
  // axial stress, strain and extension (struct.axial_stress) — σ = P/A,
  // Hooke's law ε = σ/E, extension δ = PL/AE; f_y is a required input so
  // the below-yield check that makes Hooke's law valid is a real check.
  axLoad?: number; // axial load P (kN), tension positive, compression negative
  axArea?: number; // cross-sectional area A (mm²)
  axModulus?: number; // modulus of elasticity E (GPa)
  axLength?: number; // bar length L (m)
  axYield?: number; // yield strength f_y (MPa)
  // bending stress in a rectangular section (struct.bending_stress) —
  // the flexure formula σ = My/I, I = bd³/12, Z = bd²/6.
  bnMoment?: number; // bending moment M (kN·m), sagging positive
  bnWidth?: number; // section width b (mm)
  bnDepth?: number; // section depth d (mm)
  // shear stress in a rectangular beam (struct.shear_stress) — the peak
  // is 1.5× the average at the neutral axis, rectangle only.
  ssShear?: number; // shear force V (kN)
  ssWidth?: number; // section width b (mm)
  ssDepth?: number; // section depth d (mm)
  // torsion of a solid circular shaft (struct.torsion) — τ = Tr/J and
  // the angle of twist φ = TL/GJ.
  toTorque?: number; // applied torque T (kN·m)
  toDiameter?: number; // shaft diameter d (mm), solid circular
  toShearModulus?: number; // shear modulus G (GPa)
  toLength?: number; // shaft length L (m)
  bcSpan?: number; // beam-calculus span L (m)
  bcUdl?: number; // beam-calculus full-span UDL w (kN/m)
  bcIntervals?: number; // beam-calculus equal intervals n (even, ≥ 2)
  mxA1?: number; // linear-system a₁ (equation 1, x coefficient)
  mxB1?: number; // linear-system b₁ (equation 1, y coefficient)
  mxC1?: number; // linear-system c₁ (equation 1, right-hand side)
  mxA2?: number; // linear-system a₂ (equation 2, x coefficient)
  mxB2?: number; // linear-system b₂ (equation 2, y coefficient)
  mxC2?: number; // linear-system c₂ (equation 2, right-hand side)
  boSpan?: number; // beam-ODE span L (m)
  boUdl?: number; // beam-ODE full-span UDL w (kN/m)
  boEI?: number; // beam-ODE flexural rigidity EI (kN·m², assumed)
  // differential (spirit) levelling reduction (svy.levelling) — reduce a full level
  // book to reduced levels by rise-and-fall AND height-of-collimation, with the
  // arithmetic / rise-fall / collimation checks, misclosure on a closing benchmark
  // and (on request) its distribution, for any run of set-ups and change points.
  lvlMethod?: string; // "rise_fall" | "collimation" | "both"
  lvlDatumRl?: number | null; // datum reduced level RL₀ of the first (BM) station
  lvlStations?: LevelStationInput[]; // the level book, first row BS-only, last row FS-only
  lvlClosingRl?: number | null; // known RL of the closing benchmark (enables misclosure)
  lvlAdjust?: boolean; // distribute the misclosure so the last level closes exactly
  lvlPermissibleMm?: number | null; // allowable misclosure (mm) for the tolerance check
  lvlLengthUnit?: string; // length unit for readings / levels / chainage (default "m")
  // planar pin-jointed truss (struct.truss) — every reaction and member axial force
  // of ANY statically-determinate 2-D truss (m + r = 2j, r ≥ 3), by the method of
  // joints (solvable-order joint equilibrium), cross-checked on request by the
  // method of sections. Tension +ve, compression −ve; zero-force members flagged.
  trussMethod?: string; // "joints" | "sections" | "both"
  trussJoints?: TrussJointInput[]; // named joints with (x, y) and support type
  trussMembers?: TrussMemberInput[]; // members joining two named joints
  trussLoads?: TrussLoadInput[]; // joint loads (fx, fy) — applied only at joints
  frameJoints?: FrameJointInput[]; // named joints with (x, y) and support type
  frameMembers?: FrameMemberInput[]; // rigid-jointed members with explicit or profile sections
  frameJointLoads?: FrameJointLoadInput[]; // joint loads (fx, fy, mz)
  frameMemberUDLs?: FrameMemberUDLInput[]; // distributed loads on members
  frameMemberPointLoads?: FrameMemberPointLoadInput[]; // point loads on members
  frameLengthUnit?: string; // "m" in this version
  frameForceUnit?: string; // "kN" or "N"
  trussSectionMember?: [string, string] | null; // member to isolate by sections
  trussLengthUnit?: string; // coordinate / length unit (default "m")
  trussForceUnit?: string; // load / force unit (default "kN")
  // custom formula (custom.formula) — an author-defined calculation: named
  // inputs (value + unit), steps (one expression each, over the inputs and
  // earlier steps, with a declared result unit) and optional boolean checks.
  // The engine evaluates it with a whitelisted AST walker + pint units; the
  // web never computes. Not in the wizard (no method_catalog entry) — it is
  // built on the Custom calculations pages.
  customDefinition?: CustomDefinition;
  standard?: string;
};

type ModuleSpec = {
  engineKey: string;
  /** analyses.domain (NOT NULL) — the discipline this module belongs to. */
  domain: string;
  fallback: WorkedExample;
  defaultStandard: string;
  /**
   * Code/mode-aware fallback + citation, for modules with a design-code
   * choice (RC shear/flexure/column/section and load combinations).
   * Receives the canonical engine inputs (null when they can't be built).
   * Defaults: `fallback` / `defaultStandard`. A single fallback per module
   * used to stamp EVERY run with the EC2 design example's title, summary,
   * assumptions and citation — so an ACI run was titled "(EC2)", reviewed
   * against the EC2 truss assumption, and cited BS EN 1992-1-1 on every
   * step. The selection MUST follow the inputs' code + solve_for, never the
   * module default: an ACI run cites ACI 318 everywhere, a BS 8110 run
   * cites BS 8110-1 everywhere, a capacity run gets the capacity
   * example's title, and no run ever falls back to a wrong-code or
   * wrong-mode example.
   */
  fallbackFor?: (inputs: Record<string, unknown> | null) => WorkedExample;
  standardFor?: (inputs: Record<string, unknown> | null) => string;
  /** Build the engine `inputs` payload; return null if inputs are insufficient. */
  buildInputs: (b: ComputeBody) => Record<string, unknown> | null;
  /** Human-readable echo of the inputs for the result header. */
  inputsSummary: (b: ComputeBody) => { label: string; value: string }[];
};

/**
 * α_cc to exactly the value the user meant, as a plain decimal. α_cc is a
 * code coefficient quoted to at most 2 dp (0.85 UK NA, 1.0 EC2 recommended),
 * so rounding to 4 dp is lossless for every legitimate value — and it heals
 * a binary32 round-trip (0.85 stored as a float32 reads back as
 * 0.8500000238418579) to exactly 0.85, so a corrupted stored/duplicate value
 * can never reach the engine payload, the stored inputs, or the display.
 * Used everywhere an α_cc crosses into the shear run: wizard prefill/input
 * heals it in state, buildInputs heals it in the payload.
 */
export function normalizeAlphaCc(v: unknown): number {
  const n = Number(v);
  if (!Number.isFinite(n)) return 0.85;
  return Math.round(n * 1e4) / 1e4;
}

/**
 * H1–H5 derivation helpers — one set of body fields serves every wired
 * module (a body carries one module at a time). Each helper returns null
 * when the body carries no derivation, so the direct path is untouched.
 */
export type LoadBuildupBody = {
  components: { label: string; kind: string; value: number }[];
  self_weight?: number;
  self_weight_label?: string;
  span_mm?: number;
  support?: string;
  effect?: string;
  imposed_category?: string;
};

/** Build the engine `load_buildup` from the shared body fields, or null. */
export function buildLoadBuildup(b: ComputeBody, effect: "none" | "moment" | "shear"): LoadBuildupBody | null {
  const comps = Array.isArray(b.lbComponents)
    ? b.lbComponents.filter((c) => Number(c.value) > 0 && (c.label ?? "").trim() !== "")
    : [];
  if (comps.length === 0) return null;
  const out: LoadBuildupBody = {
    components: comps.map((c) => ({ label: c.label.trim(), kind: c.kind, value: Number(c.value) })),
    effect,
  };
  if (b.lbSelfWeight != null && Number(b.lbSelfWeight) >= 0) out.self_weight = Number(b.lbSelfWeight);
  if (b.lbSelfWeightLabel) out.self_weight_label = b.lbSelfWeightLabel;
  if (b.lbSpanMm != null && Number(b.lbSpanMm) > 0) out.span_mm = Number(b.lbSpanMm);
  if (b.lbSupport) out.support = b.lbSupport;
  if (b.lbImposedCategory) out.imposed_category = b.lbImposedCategory;
  return out;
}

/** Build the engine `d_from` from the shared body fields, or null. */
export function buildEffectiveDepth(b: ComputeBody): { h: number; cover: number; bar_dia: number; layers: number } | null {
  const h = Number(b.dfH);
  const cover = Number(b.dfCover);
  const dia = Number(b.dfBarDia);
  if (!(h > 0 && cover >= 0 && dia > 0)) return null;
  return { h, cover, bar_dia: dia, layers: b.dfLayers === 2 ? 2 : 1 };
}

/** The bar-notation input for the engine, or null when the body has none. */
export function buildBars(b: ComputeBody): { text: string } | null {
  const t = typeof b.barsText === "string" ? b.barsText.trim() : "";
  return t ? { text: t } : null;
}

/** One-line summary rows for a derivation the body carries. */
export function derivationSummaryRows(
  b: ComputeBody,
  spanEffect: "moment" | "shear" = "moment",
): { label: string; value: string }[] {
  const rows: { label: string; value: string }[] = [];
  if (Array.isArray(b.lbComponents) && b.lbComponents.length > 0) {
    rows.push({
      label: "Component loads",
      value: b.lbComponents.map((c) => `${c.label} ${c.value} (${c.kind})`).join(" + "),
    });
  }
  const df = buildEffectiveDepth(b);
  if (df) rows.push({ label: "Depth from h / cover / Ø", value: `h ${df.h} · cover ${df.cover} · Ø${df.bar_dia}${df.layers === 2 ? " · 2 layers" : ""} mm` });
  if (typeof b.barsText === "string" && b.barsText.trim()) rows.push({ label: "Steel as bars", value: b.barsText.trim() });
  if (typeof b.barsTextLong === "string" && b.barsTextLong.trim()) rows.push({ label: "Longitudinal bars", value: b.barsTextLong.trim() });
  if (typeof b.barsTextTrans === "string" && b.barsTextTrans.trim()) rows.push({ label: "Transverse bars", value: b.barsTextTrans.trim() });
  if (typeof b.sectionDesignation === "string" && b.sectionDesignation.trim()) rows.push({ label: "Section", value: b.sectionDesignation.trim() });
  // H6–H13 derivations (same rule: a row only when the body carries it).
  const ob = buildOverburden(b);
  if (ob)
    rows.push({
      label: "Overburden σ′ at depth",
      value: `${ob.layers.map((l) => `${l.thickness_m} m @ γ ${l.gamma_kn_m3}${l.gamma_sat_kn_m3 != null ? ` / γ_sat ${l.gamma_sat_kn_m3}` : ""}`).join(" + ")} · depth ${ob.depth_m} m${ob.water_table_m != null ? ` · water table ${ob.water_table_m} m` : " · dry"}`,
    });
  const spanLoad = buildSpanLoad(b, spanEffect);
  if (spanLoad)
    rows.push({
      label: "Span load",
      value: `w ${spanLoad.w_kn_m} kN/m · L ${spanLoad.span_m} m · ${spanLoad.support.replaceAll("_", " ")} → ${spanLoad.effect === "moment" ? "moment" : "shear"}`,
    });
  const sec = buildSection(b);
  if (sec)
    rows.push({
      label: "Section",
      value: sec.shape === "rectangle" ? `rectangle ${sec.b_mm} × ${sec.h_mm} mm` : `circle ⌀${sec.d_mm} mm`,
    });
  const up = buildUpstream(b);
  if (up)
    rows.push({
      label: "Carried forward",
      value: `${up.label ?? up.output_key} = ${up.value} ${up.unit} (from ${up.module_key})`,
    });
  const ups = buildUpstreamList(b);
  if (ups)
    rows.push({
      label: "Carried forward",
      value: ups.map((u) => `${u.label ?? u.output_key} = ${u.value} ${u.unit}`).join(" · "),
    });
  const trib = buildTributary(b);
  if (trib)
    rows.push({
      label: "Tributary area",
      value: `${trib.area_m2} m²/storey · g_k ${trib.g_k} + q_k ${trib.q_k} kN/m² · ${trib.storeys} storeys (${trib.code})`,
    });
  return rows;
}

/**
 * H6–H13 derivation helpers — same shape as the H1–H5 helpers above: each
 * returns null when the body carries no derivation, so the direct path is
 * untouched. The engine refuses a mismatched output_key by name, so a
 * carried value can never silently feed the wrong module.
 */
export type UpstreamResultBody = {
  module_key: string;
  output_key: string;
  value: number;
  unit: string;
  label?: string;
};

/** The single carried-forward result for the engine `upstream`, or null. */
export function buildUpstream(b: ComputeBody): UpstreamResultBody | null {
  const u = b.upstream;
  if (u == null) return null;
  const moduleKey = typeof u.module_key === "string" ? u.module_key.trim() : "";
  const outputKey = typeof u.output_key === "string" ? u.output_key.trim() : "";
  const unit = typeof u.unit === "string" ? u.unit.trim() : "";
  const value = Number(u.value);
  if (!moduleKey || !outputKey || !unit || !Number.isFinite(value)) return null;
  const out: UpstreamResultBody = { module_key: moduleKey, output_key: outputKey, value, unit };
  if (typeof u.label === "string" && u.label.trim()) out.label = u.label.trim();
  return out;
}

/** The carried-forward list for the engine `upstream` (pile_group), or null. */
export function buildUpstreamList(b: ComputeBody): UpstreamResultBody[] | null {
  if (!Array.isArray(b.upstreamList) || b.upstreamList.length === 0) return null;
  const ups = b.upstreamList
    .map((u) => buildUpstream({ upstream: u } as ComputeBody))
    .filter((u): u is UpstreamResultBody => u !== null);
  if (ups.length === 0) return null;
  // One entry per output_key — the engine refuses a key carried twice.
  const seen = new Set<string>();
  for (const u of ups) {
    if (seen.has(u.output_key)) return null;
    seen.add(u.output_key);
  }
  return ups;
}

/** Build the engine `overburden` from the shared body fields, or null. */
export function buildOverburden(b: ComputeBody): {
  layers: { thickness_m: number; gamma_kn_m3: number; gamma_sat_kn_m3?: number }[];
  depth_m: number;
  water_table_m?: number;
} | null {
  const layers = (Array.isArray(b.obLayers) ? b.obLayers : [])
    .filter((l) => Number(l.thickness_m) > 0 && Number(l.gamma_kn_m3) > 0)
    .map((l) => {
      const layer: { thickness_m: number; gamma_kn_m3: number; gamma_sat_kn_m3?: number } = {
        thickness_m: Number(l.thickness_m),
        gamma_kn_m3: Number(l.gamma_kn_m3),
      };
      if (l.gamma_sat_kn_m3 != null && Number(l.gamma_sat_kn_m3) > 0) layer.gamma_sat_kn_m3 = Number(l.gamma_sat_kn_m3);
      return layer;
    });
  const depth = Number(b.obDepthM);
  if (layers.length === 0 || !(depth >= 0)) return null;
  const out: {
    layers: { thickness_m: number; gamma_kn_m3: number; gamma_sat_kn_m3?: number }[];
    depth_m: number;
    water_table_m?: number;
  } = { layers, depth_m: depth };
  if (b.obWaterTableM != null && Number(b.obWaterTableM) >= 0) out.water_table_m = Number(b.obWaterTableM);
  return out;
}

/** Build the engine `span_load` from the shared body fields, or null. */
export function buildSpanLoad(b: ComputeBody, effect: "moment" | "shear"): {
  w_kn_m: number;
  span_m: number;
  support: string;
  effect: "moment" | "shear";
} | null {
  const w = Number(b.spW);
  const span = Number(b.spSpanM);
  if (!(w > 0 && span > 0)) return null;
  const support =
    b.spSupport === "one_end_continuous" ||
    b.spSupport === "both_ends_continuous" ||
    b.spSupport === "cantilever"
      ? b.spSupport
      : "simply_supported";
  return { w_kn_m: w, span_m: span, support, effect };
}

/** Build the engine `section` (H12) from the shared body fields, or null. */
export function buildSection(b: ComputeBody): {
  shape: "rectangle" | "circle";
  b_mm?: number;
  h_mm?: number;
  d_mm?: number;
} | null {
  if (b.secShape === "circle") {
    const d = Number(b.secD);
    if (!(d > 0)) return null;
    return { shape: "circle", d_mm: d };
  }
  if (b.secShape === "rectangle") {
    const bw = Number(b.secB);
    const h = Number(b.secH);
    if (!(bw > 0 && h > 0)) return null;
    return { shape: "rectangle", b_mm: bw, h_mm: h };
  }
  return null;
}

/** Build the engine `axles` (H9 pavement_traffic) from the shared body fields, or null. */
export function buildAxles(b: ComputeBody): { kind: string; load_kn: number }[] | null {
  if (!Array.isArray(b.ptAxles) || b.ptAxles.length === 0) return null;
  const axles = b.ptAxles
    .filter((a) => (a.kind === "single" || a.kind === "tandem" || a.kind === "tridem") && Number(a.load_kn) > 0)
    .map((a) => ({ kind: a.kind, load_kn: Number(a.load_kn) }));
  return axles.length > 0 ? axles : null;
}

/** Build the engine `columns` (H10 raft_foundation) from the shared body fields, or null. */
export function buildRaftColumns(b: ComputeBody): { N_kN: number; x_mm: number; y_mm: number }[] | null {
  if (!Array.isArray(b.rfColumns) || b.rfColumns.length === 0) return null;
  const cols = b.rfColumns
    .filter((c) => Number(c.N_kN) >= 0 && Number.isFinite(Number(c.x_mm)) && Number.isFinite(Number(c.y_mm)))
    .map((c) => ({ N_kN: Number(c.N_kN), x_mm: Number(c.x_mm), y_mm: Number(c.y_mm) }));
  return cols.length > 0 ? cols : null;
}

/** Build the engine `tributary` (H10 rc_column) from the shared body fields, or null. */
export function buildTributary(b: ComputeBody): {
  area_m2: number;
  g_k: number;
  q_k: number;
  storeys: number;
  code: string;
  imposed_category?: string;
} | null {
  const t = b.rcolTributary;
  if (t == null) return null;
  const area = Number(t.area_m2);
  const gk = Number(t.g_k);
  const qk = Number(t.q_k);
  const storeys = Number(t.storeys);
  const code = t.code === "EC2" || t.code === "ACI" ? t.code : "BS8110";
  if (!(area > 0 && gk >= 0 && qk >= 0 && Number.isInteger(storeys) && storeys >= 1)) return null;
  const out: {
    area_m2: number;
    g_k: number;
    q_k: number;
    storeys: number;
    code: string;
    imposed_category?: string;
  } = { area_m2: area, g_k: gk, q_k: qk, storeys, code };
  if (typeof t.imposed_category === "string" && t.imposed_category.trim()) out.imposed_category = t.imposed_category.trim();
  return out;
}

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
      const inputs: Record<string, unknown> = {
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
      // H13 — unit fields (only sent when non-default).
      if (b.txSpecimenSizeUnit === "m") inputs.specimen_size_unit = "m";
      if (b.txStressUnit === "MPa") inputs.stress_unit = "MPa";
      return inputs;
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
      const inputs: Record<string, unknown> = {
        sieves: sieves.map((s) => ({ size_mm: Number(s.size), mass_retained_g: Number(s.retained) })),
        pan_mass_g: pan,
        fines_boundary_mm: fb,
        sand_gravel_boundary_mm: sgb,
      };
      // H13 — unit fields (only sent when non-default).
      if (b.psApertureUnit === "m") inputs.aperture_unit = "m";
      return inputs;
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
      const inputs: Record<string, unknown> = {
        box_side: boxSide,
        proving_ring: provingRing,
        specimens: specimens.map((s) => ({
          normal_load: Number(s.normalLoad),
          shear_ring_reading: Number(s.shearRingReading),
        })),
      };
      // H13 — unit fields (only sent when non-default).
      if (b.dsBoxSideUnit === "m") inputs.box_side_unit = "m";
      if (b.dsNormalLoadUnit === "kN") inputs.normal_load_unit = "kN";
      return inputs;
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
    fallbackFor: (inputs) =>
      inputs?.code === "ACI"
        ? inputs?.solve_for === "steel"
          ? RC_BEAM_FLEXURE_ACI_DESIGN_EXAMPLE
          : RC_BEAM_FLEXURE_ACI_EXAMPLE
        : inputs?.code === "BS8110"
          ? RC_BEAM_FLEXURE_BS8110_EXAMPLE
          : inputs?.solve_for === "steel"
            ? RC_BEAM_FLEXURE_DESIGN_EXAMPLE
            : RC_BEAM_FLEXURE_EXAMPLE,
    standardFor: (inputs) =>
      inputs?.code === "ACI"
        ? "ACI 318"
        : inputs?.code === "BS8110"
          ? "BS 8110-1:1997, §3.4.4"
          : RC_BEAM_FLEXURE_EXAMPLE.provenance.standard,
    buildInputs: (b) => {
      const width = Number(b.b);
      const fck = Number(b.fck);
      const fyk = Number(b.fyk);
      const dFrom = buildEffectiveDepth(b);
      const depth = Number(b.d);
      // Geometry + materials are always required and must be positive;
      // the depth comes from d_from OR a direct d.
      if (!(width > 0 && fck > 0 && fyk > 0)) return null;
      if (!(dFrom || depth > 0)) return null;
      const code = b.rcCode === "ACI" ? "ACI" : b.rcCode === "BS8110" ? "BS8110" : "EC2";
      const shape = b.rcShape === "T" || b.rcShape === "L" ? b.rcShape : "rectangular";
      const solveFor = b.rcSolveFor === "steel" ? "steel" : "moment";
      const inputs: Record<string, unknown> = { code, shape, solve_for: solveFor, b: width, fck, fyk };
      // H13 — unit fields (only sent when non-default).
      if (b.rcBUnit === "m") inputs.b_unit = "m";
      if (b.rcDUnit === "m") inputs.d_unit = "m";
      if (b.rcHUnit === "m") inputs.h_unit = "m";
      if (b.rcBfUnit === "m") inputs.bf_unit = "m";
      if (b.rcHfUnit === "m") inputs.hf_unit = "m";
      if (b.rcBwUnit === "m") inputs.bw_unit = "m";
      if (b.rcDPrimeUnit === "m") inputs.d_prime_unit = "m";
      if (b.rcMEdUnit === "N·m") inputs.M_Ed_unit = "N·m";
      if (b.rcFckUnit === "kPa") inputs.fck_unit = "kPa";
      if (b.rcFykUnit === "kPa") inputs.fyk_unit = "kPa";
      if (dFrom) inputs.d_from = dFrom;
      else inputs.d = depth;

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
        const bars = buildBars(b);
        const as = Number(b.As);
        if (bars) inputs.bars = bars;
        else if (as > 0) inputs.As = as;
        else return null;
        // Optional compression steel (doubly-reinforced analysis).
        if (b.rcAsPrime != null && Number(b.rcAsPrime) > 0) {
          const dp = Number(b.rcDPrime);
          if (!(dp > 0)) return null;
          inputs.As_prime = Number(b.rcAsPrime);
          inputs.d_prime = dp;
        }
      } else {
        const buildup = buildLoadBuildup(b, "moment");
        const spanLoad = buildSpanLoad(b, "moment");
        const med = Number(b.rcMEd);
        if (buildup) inputs.load_buildup = buildup;
        else if (spanLoad) inputs.span_load = spanLoad;
        else if (med > 0) inputs.M_Ed = med;
        else return null;
        // Optional d' for doubly-reinforced design (engine assumes 0.1d otherwise).
        if (b.rcDPrime != null && Number(b.rcDPrime) > 0) inputs.d_prime = Number(b.rcDPrime);
      }

      // Only override EC2 defaults (α_cc = 0.85, γ_c = 1.5, γ_s = 1.15) when given.
      if (code === "EC2") {
        if (b.alphaCc != null && Number(b.alphaCc) > 0) inputs.alpha_cc = normalizeAlphaCc(b.alphaCc);
        if (b.gammaC != null && Number(b.gammaC) > 0) inputs.gamma_c = Number(b.gammaC);
        if (b.gammaS != null && Number(b.gammaS) > 0) inputs.gamma_s = Number(b.gammaS);
      }
      return inputs;
    },
    inputsSummary: (b) => {
      const code = b.rcCode === "ACI" ? "ACI 318" : b.rcCode === "BS8110" ? "BS 8110" : "EC2";
      const shape = b.rcShape === "T" || b.rcShape === "L" ? b.rcShape : "rectangular";
      const solveFor = b.rcSolveFor === "steel" ? "steel" : "moment";
      const rows: { label: string; value: string }[] = [
        { label: "Design code", value: code },
        { label: "Section / solve for", value: `${shape} · ${solveFor === "steel" ? "required steel (design)" : "moment capacity"}` },
      ];
      if (shape === "T" || shape === "L") {
        rows.push({ label: "Flange b_f × h_f", value: `${b.rcBf ?? "?"} × ${b.rcHf ?? "?"} mm` });
        rows.push({ label: "Web width b_w", value: `${b.rcBw ?? "?"} ${b.rcBwUnit === "m" ? "m" : "mm"}` });
      } else {
        rows.push({ label: "Section width b", value: `${b.b ?? "?"} ${b.rcBUnit === "m" ? "m" : "mm"}` });
      }
      rows.push({ label: "Effective depth d", value: buildEffectiveDepth(b) ? "derived from h / cover / Ø (see below)" : `${b.d ?? "?"} ${b.rcDUnit === "m" ? "m" : "mm"}` });
      if (solveFor === "steel") {
        if (!buildLoadBuildup(b, "moment") && !buildSpanLoad(b, "moment")) rows.push({ label: "Design moment M_Ed", value: `${b.rcMEd ?? "?"} ${b.rcMEdUnit === "N·m" ? "N·m" : "kN·m"}` });
      } else {
        rows.push({ label: "Tension steel A_s", value: `${b.As ?? b.barsText ?? "?"} mm²` });
        if (b.rcAsPrime != null && Number(b.rcAsPrime) > 0) {
          rows.push({ label: "Compression steel A_s'", value: `${b.rcAsPrime} mm² @ d' = ${b.rcDPrime ?? "?"} mm` });
        }
      }
      rows.push(...derivationSummaryRows(b));
      rows.push({ label: b.rcCode === "ACI" ? "Concrete strength f′_c" : b.rcCode === "BS8110" ? "Concrete strength f_cu" : "Concrete strength f_ck", value: `${b.fck ?? "?"} MPa` });
      rows.push({ label: b.rcCode === "ACI" || b.rcCode === "BS8110" ? "Steel strength f_y" : "Steel strength f_yk", value: `${b.fyk ?? "?"} MPa` });
      return rows;
    },
  },
  "struct.pad_footing": {
    engineKey: "struct.pad_footing",
    domain: "structural",
    fallback: PAD_FOOTING_EXAMPLE,
    defaultStandard: PAD_FOOTING_EXAMPLE.provenance.standard,
    fallbackFor: (inputs) =>
      inputs?.code === "ACI"
        ? PAD_FOOTING_ACI_EXAMPLE
        : inputs?.code === "EC2"
          ? PAD_FOOTING_EC2_EXAMPLE
          : PAD_FOOTING_EXAMPLE,
    standardFor: (inputs) =>
      inputs?.code === "ACI"
        ? "ACI 318-19, Ch. 13"
        : inputs?.code === "EC2"
          ? "BS EN 1992-1-1:2004, §6.4"
          : "BS 8110-1:1997, §3.11",
    buildInputs: (b) => {
      const qAllow = Number(b.pdQAllow);
      const bc = Number(b.pdBc);
      const fck = Number(b.fck);
      const fyk = Number(b.fyk);
      const buildup = buildLoadBuildup(b, "none");
      const dFrom = buildEffectiveDepth(b);
      const nEd = Number(b.pdNEd);
      const depth = Number(b.pdD ?? b.d);
      const upstream = buildUpstream(b);
      // Pressure + column + materials are always required; the load comes
      // from the build-up OR a direct N_Ed, the depth from d_from OR direct d,
      // the bearing pressure from the carried bearing-capacity result OR a direct q_allow.
      if (!(bc > 0 && fck > 0 && fyk > 0)) return null;
      if (!(upstream || qAllow > 0)) return null;
      if (!(buildup || nEd > 0)) return null;
      if (!(dFrom || depth > 0)) return null;
      const code = b.pdCode === "ACI" ? "ACI" : b.pdCode === "EC2" ? "EC2" : "BS8110";
      const solveFor = b.pdSolveFor === "check" ? "check" : "design";
      const inputs: Record<string, unknown> = { code, solve_for: solveFor, bc, fck, fyk };
      // H13 — unit fields (only sent when non-default).
      if (b.pdNEdUnit === "N") inputs.N_Ed_unit = "N";
      if (b.pdQAllowUnit === "MPa") inputs.q_allow_unit = "MPa";
      if (b.pdBUnit === "m") inputs.B_unit = "m";
      if (b.pdLUnit === "m") inputs.L_unit = "m";
      if (b.pdBcUnit === "m") inputs.bc_unit = "m";
      if (b.pdHcUnit === "m") inputs.hc_unit = "m";
      if (b.pdDUnit === "m") inputs.d_unit = "m";
      if (b.pdHUnit === "m") inputs.h_unit = "m";
      if (b.pdFckUnit === "kPa") inputs.fck_unit = "kPa";
      if (b.pdFykUnit === "kPa") inputs.fyk_unit = "kPa";
      if (upstream) inputs.upstream = upstream;
      else inputs.q_allow = qAllow;
      if (buildup) inputs.load_buildup = buildup;
      else inputs.N_Ed = nEd;
      if (dFrom) inputs.d_from = dFrom;
      else inputs.d = depth;

      // Optional column depth (square column when omitted) and overall depth
      // (enables the BS 8110 Table 3.25 / ACI Table 24.4.3.2 minima).
      if (b.pdHc != null && Number(b.pdHc) > 0) inputs.hc = Number(b.pdHc);
      if (b.pdH != null && Number(b.pdH) > 0) inputs.h = Number(b.pdH);

      // Check mode needs the given footing and the provided steel; design mode
      // computes the plan and the steel and must NOT be given them.
      if (solveFor === "check") {
        const footingB = Number(b.pdB);
        const bars = buildBars(b);
        const asProv = Number(b.pdAsProv);
        if (!(footingB > 0)) return null;
        if (!(bars || asProv > 0)) return null;
        inputs.B = footingB;
        if (b.pdL != null && Number(b.pdL) > 0) inputs.L = Number(b.pdL);
        if (bars) inputs.bars = bars;
        else inputs.As_prov = asProv;
        if (b.pdAsProvL != null && Number(b.pdAsProvL) > 0) inputs.As_prov_L = Number(b.pdAsProvL);
      }

      // Only override EC2 defaults (α_cc = 0.85, γ_c = 1.5, γ_s = 1.15) when given.
      if (code === "EC2") {
        if (b.alphaCc != null && Number(b.alphaCc) > 0) inputs.alpha_cc = normalizeAlphaCc(b.alphaCc);
        if (b.gammaC != null && Number(b.gammaC) > 0) inputs.gamma_c = Number(b.gammaC);
        if (b.gammaS != null && Number(b.gammaS) > 0) inputs.gamma_s = Number(b.gammaS);
      }
      return inputs;
    },
    inputsSummary: (b) => {
      const code = b.pdCode === "ACI" ? "ACI 318" : b.pdCode === "EC2" ? "EC2" : "BS 8110";
      const solveFor = b.pdSolveFor === "check" ? "check" : "design";
      const rows: { label: string; value: string }[] = [
        { label: "Design code", value: code },
        { label: "Mode", value: solveFor === "check" ? "check a given footing" : "design (size plan + steel)" },
        ...(buildLoadBuildup(b, "none") ? [] : [{ label: "Column load N_Ed", value: `${b.pdNEd ?? "?"} ${b.pdNEdUnit === "N" ? "N" : "kN"}` }]),
        ...(buildUpstream(b) ? [] : [{ label: "Bearing pressure q_allow", value: `${b.pdQAllow ?? "?"} ${b.pdQAllowUnit === "MPa" ? "MPa" : "kPa"}` }]),
        { label: "Column b_c × h_c", value: `${b.pdBc ?? "?"} × ${b.pdHc ?? b.pdBc ?? "?"} mm` },
        { label: "Effective depth d", value: buildEffectiveDepth(b) ? "derived from h / cover / Ø (see below)" : `${b.pdD ?? b.d ?? "?"} ${b.pdDUnit === "m" ? "m" : "mm"}` },
        ...derivationSummaryRows(b),
      ];
      if (solveFor === "check") {
        rows.push({ label: "Footing B × L", value: `${b.pdB ?? "?"} × ${b.pdL ?? b.pdB ?? "?"} mm` });
        rows.push({ label: "Provided steel A_s,prov", value: `${b.pdAsProv ?? b.barsText ?? "?"} mm²` });
      }
      if (b.pdH != null && Number(b.pdH) > 0) rows.push({ label: "Overall depth h", value: `${b.pdH} ${b.pdHUnit === "m" ? "m" : "mm"}` });
      rows.push({ label: b.pdCode === "ACI" ? "Concrete strength f′_c" : b.pdCode === "EC2" ? "Concrete strength f_ck" : "Concrete strength f_cu", value: `${b.fck ?? "?"} MPa` });
      rows.push({ label: b.pdCode === "EC2" ? "Steel strength f_yk" : "Steel strength f_y", value: `${b.fyk ?? "?"} MPa` });
      return rows;
    },
  },
  "struct.strip_footing": {
    engineKey: "struct.strip_footing",
    domain: "structural",
    fallback: STRIP_FOOTING_EXAMPLE,
    defaultStandard: STRIP_FOOTING_EXAMPLE.provenance.standard,
    fallbackFor: (inputs) =>
      inputs?.code === "ACI"
        ? STRIP_FOOTING_ACI_EXAMPLE
        : inputs?.code === "EC2"
          ? STRIP_FOOTING_EC2_EXAMPLE
          : STRIP_FOOTING_EXAMPLE,
    standardFor: (inputs) =>
      inputs?.code === "ACI"
        ? "ACI 318-19, Ch. 13"
        : inputs?.code === "EC2"
          ? "BS EN 1992-1-1:2004, §6.4"
          : "BS 8110-1:1997, §3.11",
    buildInputs: (b) => {
      const qAllow = Number(b.stQAllow);
      const t = Number(b.stT);
      const fck = Number(b.fck);
      const fyk = Number(b.fyk);
      const buildup = buildLoadBuildup(b, "none");
      const dFrom = buildEffectiveDepth(b);
      const nEd = Number(b.stNEd);
      const depth = Number(b.stD ?? b.d);
      const upstream = buildUpstream(b);
      // Allowable pressure + wall thickness + materials are always required;
      // the load comes from the build-up OR a direct N_Ed, the depth from
      // d_from OR a direct d, the bearing pressure from the carried
      // bearing-capacity result OR a direct q_allow.
      if (!(t > 0 && fck > 0 && fyk > 0)) return null;
      if (!(upstream || qAllow > 0)) return null;
      if (!(buildup || nEd > 0)) return null;
      if (!(dFrom || depth > 0)) return null;
      const code = b.stCode === "ACI" ? "ACI" : b.stCode === "EC2" ? "EC2" : "BS8110";
      const solveFor = b.stSolveFor === "check" ? "check" : "design";
      const inputs: Record<string, unknown> = { code, solve_for: solveFor, t, fck, fyk };
      // H13 — unit fields (only sent when non-default).
      if (b.stNEdUnit === "N/m") inputs.N_Ed_unit = "N/m";
      if (b.stQAllowUnit === "MPa") inputs.q_allow_unit = "MPa";
      if (b.stBUnit === "m") inputs.B_unit = "m";
      if (b.stTUnit === "m") inputs.t_unit = "m";
      if (b.stDUnit === "m") inputs.d_unit = "m";
      if (b.stHUnit === "m") inputs.h_unit = "m";
      if (b.stFckUnit === "kPa") inputs.fck_unit = "kPa";
      if (b.stFykUnit === "kPa") inputs.fyk_unit = "kPa";
      if (upstream) inputs.upstream = upstream;
      else inputs.q_allow = qAllow;
      if (buildup) inputs.load_buildup = buildup;
      else inputs.N_Ed = nEd;
      if (dFrom) inputs.d_from = dFrom;
      else inputs.d = depth;

      // Overall depth enables the BS 8110 Table 3.25 / ACI §13.3.3.2
      // gross-area minima.
      if (b.stH != null && Number(b.stH) > 0) inputs.h = Number(b.stH);

      // Check mode needs the given width + provided steel; design mode sizes
      // the width and must NOT be given them.
      if (solveFor === "check") {
        const width = Number(b.stB);
        const bars = buildBars(b);
        const asProv = Number(b.stAsProv);
        if (!(width > 0)) return null;
        if (!(bars || asProv > 0)) return null;
        inputs.B = width;
        if (bars) inputs.bars = bars;
        else inputs.As_prov = asProv;
        if (b.stAsProvLong != null && Number(b.stAsProvLong) > 0) inputs.As_prov_long = Number(b.stAsProvLong);
      }

      // Only override EC2 defaults (α_cc = 0.85, γ_c = 1.5, γ_s = 1.15) when given.
      if (code === "EC2") {
        if (b.alphaCc != null && Number(b.alphaCc) > 0) inputs.alpha_cc = normalizeAlphaCc(b.alphaCc);
        if (b.gammaC != null && Number(b.gammaC) > 0) inputs.gamma_c = Number(b.gammaC);
        if (b.gammaS != null && Number(b.gammaS) > 0) inputs.gamma_s = Number(b.gammaS);
      }
      return inputs;
    },
    inputsSummary: (b) => {
      const code = b.stCode === "ACI" ? "ACI 318" : b.stCode === "EC2" ? "EC2" : "BS 8110";
      const solveFor = b.stSolveFor === "check" ? "check" : "design";
      const rows: { label: string; value: string }[] = [
        { label: "Design code", value: code },
        { label: "Mode", value: solveFor === "check" ? "check a given footing" : "design (size width + steel)" },
        ...(buildLoadBuildup(b, "none") ? [] : [{ label: "Wall line load N_Ed", value: `${b.stNEd ?? "?"} ${b.stNEdUnit === "N/m" ? "N/m" : "kN/m"}` }]),
        ...(buildUpstream(b) ? [] : [{ label: "Bearing pressure q_allow", value: `${b.stQAllow ?? "?"} ${b.stQAllowUnit === "MPa" ? "MPa" : "kPa"}` }]),
        { label: "Wall thickness t", value: `${b.stT ?? "?"} mm` },
        { label: "Effective depth d", value: buildEffectiveDepth(b) ? "derived from h / cover / Ø (see below)" : `${b.stD ?? b.d ?? "?"} ${b.stDUnit === "m" ? "m" : "mm"}` },
        ...derivationSummaryRows(b),
      ];
      if (solveFor === "check") {
        rows.push({ label: "Strip width B", value: `${b.stB ?? "?"} ${b.stBUnit === "m" ? "m" : "mm"}` });
        rows.push({ label: "Provided steel A_s,prov", value: `${b.stAsProv ?? b.barsText ?? "?"} mm²/m` });
        if (b.stAsProvLong != null) rows.push({ label: "Provided longitudinal steel A_s,prov,long", value: `${b.stAsProvLong} mm²/m` });
      }
      if (b.stH != null && Number(b.stH) > 0) rows.push({ label: "Overall depth h", value: `${b.stH} ${b.stHUnit === "m" ? "m" : "mm"}` });
      rows.push({ label: b.stCode === "ACI" ? "Concrete strength f′_c" : b.stCode === "EC2" ? "Concrete strength f_ck" : "Concrete strength f_cu", value: `${b.fck ?? "?"} MPa` });
      rows.push({ label: b.stCode === "EC2" ? "Steel strength f_yk" : "Steel strength f_y", value: `${b.fyk ?? "?"} MPa` });
      return rows;
    },
  },
  "trn.sight_distance": {
    engineKey: "trn.sight_distance",
    domain: "transportation",
    fallback: SIGHT_DISTANCE_EXAMPLE,
    defaultStandard: SIGHT_DISTANCE_EXAMPLE.provenance.standard,
    buildInputs: (b) => {
      const speed = Number(b.sdDesignSpeed);
      if (!(speed > 0)) return null;
      const inputs: Record<string, unknown> = {
        unit_system: b.sdUnitSystem === "us_customary" ? "us_customary" : "metric",
        design_speed: speed,
        reaction_time: b.sdReactionTime != null && Number(b.sdReactionTime) > 0 ? Number(b.sdReactionTime) : 2.5,
        friction: b.sdFriction != null && Number(b.sdFriction) > 0 ? Number(b.sdFriction) : 0.35,
        grade_percent: b.sdGradePercent != null ? Number(b.sdGradePercent) : 0,
      };
      if (b.sdProvided != null && Number(b.sdProvided) > 0) inputs.provided_sight_distance = Number(b.sdProvided);
      if (b.sdDecisionTime != null && Number(b.sdDecisionTime) > 0) inputs.decision_time = Number(b.sdDecisionTime);
      const psd = [b.sdPassT1, b.sdPassDiff, b.sdPassAccel, b.sdPassT2, b.sdPassOpp, b.sdPassClear];
      if (psd.every((v) => v != null && Number(v) > 0)) {
        inputs.passing_t1 = Number(b.sdPassT1);
        inputs.passing_speed_diff = Number(b.sdPassDiff);
        inputs.passing_accel = Number(b.sdPassAccel);
        inputs.passing_t2 = Number(b.sdPassT2);
        inputs.opposing_speed = Number(b.sdPassOpp);
        inputs.passing_clearance = Number(b.sdPassClear);
      }
      return inputs;
    },
    inputsSummary: (b) => {
      const rows = [
        { label: "Unit system", value: b.sdUnitSystem === "us_customary" ? "US customary (mph, ft)" : "Metric (km/h, m)" },
        { label: "Design speed V", value: `${b.sdDesignSpeed ?? "?"} ${b.sdUnitSystem === "us_customary" ? "mph" : "km/h"}` },
        { label: "Reaction time t", value: `${b.sdReactionTime ?? 2.5} s (AASHTO design value unless changed)` },
        { label: "Braking friction f", value: `${b.sdFriction ?? 0.35} (assumed wet pavement unless changed)` },
        { label: "Grade", value: `${b.sdGradePercent ?? 0}%` },
      ];
      if (b.sdProvided != null && Number(b.sdProvided) > 0) rows.push({ label: "Sight distance available", value: `${b.sdProvided} ${b.sdUnitSystem === "us_customary" ? "ft" : "m"}` });
      if (b.sdDecisionTime != null && Number(b.sdDecisionTime) > 0) rows.push({ label: "Decision time t_dec", value: `${b.sdDecisionTime} s` });
      return rows;
    },
  },
  "trn.highway_capacity": {
    engineKey: "trn.highway_capacity",
    domain: "transportation",
    fallback: HIGHWAY_CAPACITY_EXAMPLE,
    defaultStandard: HIGHWAY_CAPACITY_EXAMPLE.provenance.standard,
    buildInputs: (b) => {
      const volume = Number(b.capVolume);
      const lanes = Number(b.capNumLanes);
      if (!(volume > 0 && lanes >= 1)) return null;
      const inputs: Record<string, unknown> = {
        facility_type: b.capFacility === "multilane" ? "multilane" : "freeway",
        volume,
        phf: b.capPhf != null && Number(b.capPhf) > 0 ? Number(b.capPhf) : 0.92,
        num_lanes: lanes,
        driver_population_factor: b.capFp != null && Number(b.capFp) > 0 ? Number(b.capFp) : 1.0,
        pct_trucks: b.capPctTrucks != null ? Number(b.capPctTrucks) : 0,
        pct_rvs: b.capPctRvs != null ? Number(b.capPctRvs) : 0,
        terrain: b.capTerrain === "rolling" || b.capTerrain === "mountainous" ? b.capTerrain : "level",
      };
      if (b.capFHV != null && Number(b.capFHV) > 0) inputs.heavy_vehicle_factor = Number(b.capFHV);
      if (b.capFFS != null && Number(b.capFFS) > 0) inputs.free_flow_speed = Number(b.capFFS);
      else if (b.capBFFS != null && Number(b.capBFFS) > 0) {
        inputs.base_free_flow_speed = Number(b.capBFFS);
        const geom = b.capGeometry;
        const geomOk =
          geom != null &&
          Number(geom.lane_width_ft) > 0 &&
          Number(geom.lateral_clearance_ft) >= 0 &&
          Number(geom.num_lanes) >= 2 &&
          Number(geom.num_lanes) === lanes &&
          Number(geom.interchange_density) >= 0;
        if (geomOk) {
          // The four HCM adjustments are looked up from the geometry —
          // they must be left at 0 (the engine refuses both together).
          inputs.geometry = {
            lane_width_ft: Number(geom.lane_width_ft),
            lateral_clearance_ft: Number(geom.lateral_clearance_ft),
            num_lanes: Number(geom.num_lanes),
            interchange_density: Number(geom.interchange_density),
          };
        } else {
          inputs.lane_width_adj = Number(b.capAdjLW ?? 0);
          inputs.lateral_clearance_adj = Number(b.capAdjLC ?? 0);
          inputs.num_lanes_adj = Number(b.capAdjN ?? 0);
          inputs.interchange_density_adj = Number(b.capAdjID ?? 0);
        }
      } else return null;
      return inputs;
    },
    inputsSummary: (b) => {
      const rows = [
        { label: "Facility", value: b.capFacility === "multilane" ? "Multilane highway (HCM Ch. 12)" : "Basic freeway (HCM Ch. 12)" },
        { label: "Hourly volume V", value: `${b.capVolume ?? "?"} veh/h` },
        { label: "Peak-hour factor PHF", value: `${b.capPhf ?? 0.92}` },
        { label: "Lanes N", value: `${b.capNumLanes ?? "?"}` },
      ];
      if (b.capFFS != null && Number(b.capFFS) > 0) rows.push({ label: "Free-flow speed FFS", value: `${b.capFFS} mph` });
      else if (b.capBFFS != null) {
        rows.push({ label: "Base free-flow speed BFFS", value: `${b.capBFFS} mph` });
        const geom = b.capGeometry;
        if (
          geom != null &&
          Number(geom.lane_width_ft) > 0 &&
          Number(geom.num_lanes) === Number(b.capNumLanes)
        ) {
          rows.push({
            label: "Segment geometry (HCM lookup)",
            value: `lanes ${geom.lane_width_ft} ft · clearance ${geom.lateral_clearance_ft} ft · ${geom.num_lanes} lanes · ${geom.interchange_density} ramps/mi`,
          });
        }
      }
      return rows;
    },
  },
  "trn.signal_timing": {
    engineKey: "trn.signal_timing",
    domain: "transportation",
    fallback: SIGNAL_TIMING_EXAMPLE,
    defaultStandard: SIGNAL_TIMING_EXAMPLE.provenance.standard,
    buildInputs: (b) => {
      const phases = (Array.isArray(b.sigPhases) ? b.sigPhases : []).filter(
        (p) => p.name && Number(p.demandFlow) > 0 && Number(p.saturationFlow) > 0,
      );
      const lost = Number(b.sigLostTime);
      if (phases.length < 2 || !(lost > 0)) return null;
      const inputs: Record<string, unknown> = {
        phases: phases.map((p) => ({ name: p.name, demand_flow: Number(p.demandFlow), saturation_flow: Number(p.saturationFlow) })),
        lost_time_total: lost,
      };
      // H13 — unit fields (only sent when non-default).
      if (b.sigCrossingUnit === "mm") inputs.crossing_unit = "mm";
      if (b.sigPedPhase) inputs.pedestrian_phase = b.sigPedPhase;
      if (b.sigPedCrossing != null && Number(b.sigPedCrossing) > 0) inputs.pedestrian_crossing_distance = Number(b.sigPedCrossing);
      if (b.sigPedWalkSpeed != null && Number(b.sigPedWalkSpeed) > 0) inputs.pedestrian_walk_speed = Number(b.sigPedWalkSpeed);
      return inputs;
    },
    inputsSummary: (b) => {
      const phases = Array.isArray(b.sigPhases) ? b.sigPhases : [];
      return [
        { label: "Total lost time L", value: `${b.sigLostTime ?? "?"} s` },
        ...phases.map((p, i) => ({ label: `Phase ${i + 1} — ${p.name}`, value: `q = ${p.demandFlow} veh/h, s = ${p.saturationFlow} veh/h` })),
        ...(b.sigPedPhase ? [{ label: "Pedestrian phase", value: `${b.sigPedPhase}${b.sigPedCrossing != null ? `, crossing ${b.sigPedCrossing} m` : ""}` }] : []),
      ];
    },
  },
  "geotech.spt_cpt_correlation": {
    engineKey: "geotech.spt_cpt_correlation",
    domain: "geotechnical",
    fallback: SPT_CORRELATION_EXAMPLE,
    defaultStandard: SPT_CORRELATION_EXAMPLE.provenance.standard,
    fallbackFor: (inputs) =>
      inputs?.mode === "cpt"
        ? inputs?.soil === "clay"
          ? CPT_CLAY_EXAMPLE
          : CPT_SAND_EXAMPLE
        : SPT_CORRELATION_EXAMPLE,
    standardFor: (inputs) => {
      const astm = inputs?.standard === "ASTM";
      if (inputs?.mode === "cpt") return astm ? "ASTM D5778" : "BS EN ISO 22476-1";
      return astm ? "ASTM D1586" : "BS EN ISO 22476-3";
    },
    buildInputs: (b) => {
      const mode = b.spMode === "cpt" ? "cpt" : "spt";
      const standard = b.spStandard === "ASTM" ? "ASTM" : "BS";
      const sigmaEff = Number(b.spSigmaEff);
      const overburden = buildOverburden(b);
      // The stresses come from the soil layers OR directly — never both.
      if (overburden) {
        // spt mode takes σ′_v from it; cpt mode takes σv and σ′_v.
      } else if (!(sigmaEff > 0)) {
        return null;
      }
      const inputs: Record<string, unknown> = { mode, standard };
      // H13 — unit fields (only sent when non-default).
      if (b.spRodLengthUnit === "mm") inputs.rod_length_unit = "mm";
      if (b.spBoreholeDiameterUnit === "m") inputs.borehole_diameter_unit = "m";
      if (b.spStressUnit === "MPa") inputs.stress_unit = "MPa";
      if (overburden) inputs.overburden = overburden;
      else inputs.sigma_v_eff = sigmaEff;
      if (mode === "spt") {
        const n = Number(b.spN);
        if (!(n > 0)) return null;
        inputs.N = n;
        inputs.energy_ratio = Number(b.spER ?? 60);
        inputs.rod_length = Number(b.spRod ?? 10);
        inputs.sampler_liners = b.spLiners !== false;
        inputs.borehole_diameter = Number(b.spBorehole ?? 100);
      } else {
        const qc = Number(b.spQc);
        const sigmaV = Number(b.spSigmaV);
        if (overburden) {
          if (!(qc > 0)) return null;
        } else if (!(qc > 0 && sigmaV > 0 && sigmaEff <= sigmaV)) {
          return null;
        }
        const soil = b.spSoil === "clay" ? "clay" : "sand";
        inputs.qc = qc;
        if (!overburden) inputs.sigma_v = sigmaV;
        inputs.soil = soil;
        if (soil === "clay") inputs.cone_factor = Number(b.spNk ?? 15);
        if (b.spFs != null && Number(b.spFs) > 0) inputs.fs = Number(b.spFs);
        if (b.spU2 != null && Number(b.spU2) > 0) {
          inputs.u2 = Number(b.spU2);
          inputs.area_ratio = Number(b.spAreaRatio ?? 0.8);
        }
      }
      return inputs;
    },
    inputsSummary: (b) => {
      const rows: { label: string; value: string }[] = [];
      rows.push({ label: "Mode", value: b.spMode === "cpt" ? "CPT interpretation" : "SPT corrections & correlations" });
      rows.push({ label: "Standard", value: b.spStandard === "ASTM" ? "ASTM (D1586 / D5778)" : "BS EN ISO 22476-3 / 22476-1" });
      if (b.spMode === "cpt") {
        rows.push({ label: "Cone resistance qc", value: `${b.spQc ?? "?"} ${b.spStressUnit === "MPa" ? "MPa" : "kPa"}` });
        if (!buildOverburden(b)) rows.push({ label: "Total stress σv", value: `${b.spSigmaV ?? "?"} ${b.spStressUnit === "MPa" ? "MPa" : "kPa"}` });
        if (!buildOverburden(b)) rows.push({ label: "Effective stress σ′_v", value: `${b.spSigmaEff ?? "?"} ${b.spStressUnit === "MPa" ? "MPa" : "kPa"}` });
        rows.push({ label: "Soil", value: `${b.spSoil ?? "?"}` });
      } else {
        rows.push({ label: "Raw blow count N", value: `${b.spN ?? "?"} blows/300 mm` });
        if (!buildOverburden(b)) rows.push({ label: "Effective stress σ′_v", value: `${b.spSigmaEff ?? "?"} ${b.spStressUnit === "MPa" ? "MPa" : "kPa"}` });
        rows.push({ label: "Energy ratio ER", value: `${b.spER ?? 60}%` });
        rows.push({ label: "Rod length", value: `${b.spRod ?? 10} ${b.spRodLengthUnit === "mm" ? "mm" : "m"}` });
      }
      rows.push(...derivationSummaryRows(b));
      return rows;
    },
  },
  "geotech.permeability": {
    engineKey: "geotech.permeability",
    domain: "geotechnical",
    fallback: PERMEABILITY_CONSTANT_HEAD_EXAMPLE,
    defaultStandard: PERMEABILITY_CONSTANT_HEAD_EXAMPLE.provenance.standard,
    fallbackFor: (inputs) =>
      inputs?.mode === "falling_head"
        ? PERMEABILITY_FALLING_HEAD_EXAMPLE
        : inputs?.mode === "hazen"
          ? PERMEABILITY_HAZEN_EXAMPLE
          : PERMEABILITY_CONSTANT_HEAD_EXAMPLE,
    standardFor: (inputs) => {
      if (inputs?.mode === "hazen") return "Hazen (1892)"; // no test standard — the estimate is Hazen's own
      if (inputs?.standard === "ASTM") {
        return inputs?.mode === "falling_head" ? "ASTM D5084" : "ASTM D2434";
      }
      return "BS 1377-5";
    },
    buildInputs: (b) => {
      const mode = b.pmMode === "falling_head" ? "falling_head" : b.pmMode === "hazen" ? "hazen" : "constant_head";
      const standard = b.pmStandard === "ASTM" ? "ASTM" : "BS";
      const inputs: Record<string, unknown> = { mode, standard };
      // H13 — unit fields (only sent when non-default).
      if (b.pmLengthUnit === "m") inputs.length_unit = "m";
      if (mode === "hazen") {
        const d10 = Number(b.pmD10);
        if (!(d10 > 0)) return null;
        inputs.d10_mm = d10;
        inputs.hazen_c = Number(b.pmHazenC ?? 100);
        return inputs;
      }
      const length = Number(b.pmLength);
      const area = Number(b.pmArea);
      const time = Number(b.pmTime);
      if (!(length > 0 && area > 0 && time > 0)) return null;
      inputs.length_mm = length;
      inputs.area_mm2 = area;
      inputs.time_s = time;
      if (mode === "constant_head") {
        const volume = Number(b.pmVolume);
        const head = Number(b.pmHead);
        if (!(volume > 0 && head > 0)) return null;
        inputs.volume_cm3 = volume;
        inputs.head_mm = head;
      } else {
        const a = Number(b.pmStandpipeArea);
        const h1 = Number(b.pmH1);
        const h2 = Number(b.pmH2);
        if (!(a > 0 && h1 > 0 && h2 > 0 && h2 < h1)) return null;
        inputs.standpipe_area_mm2 = a;
        inputs.h1_mm = h1;
        inputs.h2_mm = h2;
      }
      return inputs;
    },
    inputsSummary: (b) => {
      const rows: { label: string; value: string }[] = [];
      if (b.pmMode === "hazen") {
        rows.push({ label: "Effective grain size D10", value: `${b.pmD10 ?? "?"} ${b.pmLengthUnit === "m" ? "m" : "mm"}` });
        rows.push({ label: "Hazen coefficient C", value: `${b.pmHazenC ?? 100}` });
        return rows;
      }
      rows.push({ label: "Mode", value: b.pmMode === "falling_head" ? "Falling-head test" : "Constant-head test" });
      rows.push({ label: "Specimen length L", value: `${b.pmLength ?? "?"} ${b.pmLengthUnit === "m" ? "m" : "mm"}` });
      rows.push({ label: "Specimen area A", value: `${b.pmArea ?? "?"} mm²` });
      rows.push({ label: "Elapsed time t", value: `${b.pmTime ?? "?"} s` });
      if (b.pmMode === "falling_head") {
        rows.push({ label: "Standpipe area a", value: `${b.pmStandpipeArea ?? "?"} mm²` });
        rows.push({ label: "Heads h1 → h2", value: `${b.pmH1 ?? "?"} → ${b.pmH2 ?? "?"} mm` });
      } else {
        rows.push({ label: "Volume collected V", value: `${b.pmVolume ?? "?"} cm³` });
        rows.push({ label: "Head difference h", value: `${b.pmHead ?? "?"} ${b.pmLengthUnit === "m" ? "m" : "mm"}` });
      }
      return rows;
    },
  },
  "geotech.cbr": {
    engineKey: "geotech.cbr",
    domain: "geotechnical",
    fallback: CBR_EXAMPLE,
    defaultStandard: CBR_EXAMPLE.provenance.standard,
    fallbackFor: (inputs) => (inputs?.repeat_confirmed ? CBR_REPEAT_EXAMPLE : CBR_EXAMPLE),
    standardFor: (inputs) => (inputs?.standard === "ASTM" ? "ASTM D1883" : "BS 1377-4"),
    buildInputs: (b) => {
      const load25 = Number(b.cbrLoad25);
      const load50 = Number(b.cbrLoad50);
      if (!(load25 > 0 && load50 > 0)) return null;
      const inputs: Record<string, unknown> = {
        standard: b.cbrStandard === "ASTM" ? "ASTM" : "BS",
        load_2_5: load25,
        load_5_0: load50,
        repeat_confirmed: b.cbrRepeat === true,
      };
      // H13 — unit fields (only sent when non-default).
      if (b.cbrLoadUnit === "N") inputs.load_unit = "N";
      if (b.cbrDryDensity != null && Number(b.cbrDryDensity) > 0) inputs.dry_density = Number(b.cbrDryDensity);
      if (b.cbrMoisture != null && Number(b.cbrMoisture) > 0) inputs.moisture_content = Number(b.cbrMoisture);
      return inputs;
    },
    inputsSummary: (b) => [
      { label: "Plunger load at 2.5 mm", value: `${b.cbrLoad25 ?? "?"} ${b.cbrLoadUnit === "N" ? "N" : "kN"}` },
      { label: "Plunger load at 5.0 mm", value: `${b.cbrLoad50 ?? "?"} ${b.cbrLoadUnit === "N" ? "N" : "kN"}` },
      { label: "Repeat confirmed", value: b.cbrRepeat ? "yes" : "no" },
    ],
  },
  "struct.wind_load": {
    engineKey: "struct.wind_load",
    domain: "structural",
    fallback: WIND_LOAD_EXAMPLE,
    defaultStandard: WIND_LOAD_EXAMPLE.provenance.standard,
    fallbackFor: (inputs) =>
      inputs?.code === "EC1" ? WIND_LOAD_EC1_EXAMPLE : WIND_LOAD_EXAMPLE,
    standardFor: (inputs) =>
      inputs?.code === "EC1"
        ? "BS EN 1991-1-4:2005, §4.5"
        : "ASCE 7-16, §26.10.2",
    buildInputs: (b) => {
      const v = Number(b.wlWindSpeed);
      const h = Number(b.wlHeight);
      const w = Number(b.wlWidth);
      if (!(v > 0 && h > 0 && w > 0)) return null;
      const code = b.wlCode === "EC1" ? "EC1" : "ASCE7";
      const inputs: Record<string, unknown> = { code, wind_speed: v, height: h, width: w };
      // H13 — unit fields (only sent when non-default).
      if (b.wlLengthUnit === "mm") inputs.length_unit = "mm";
      if (code === "ASCE7") {
        inputs.exposure = b.wlExposure === "B" || b.wlExposure === "D" ? b.wlExposure : "C";
        if (b.wlKzt != null && Number(b.wlKzt) > 0) inputs.Kzt = Number(b.wlKzt);
        if (b.wlKe != null && Number(b.wlKe) > 0) inputs.Ke = Number(b.wlKe);
        if (b.wlKd != null && Number(b.wlKd) > 0) inputs.Kd = Number(b.wlKd);
        if (b.wlG != null && Number(b.wlG) > 0) inputs.G = Number(b.wlG);
        if (b.wlCpW != null) inputs.Cp_windward = Number(b.wlCpW);
        if (b.wlCpL != null) inputs.Cp_leeward = Number(b.wlCpL);
        if (b.wlGCpi != null && Number(b.wlGCpi) >= 0) inputs.GCpi = Number(b.wlGCpi);
      } else {
        const terr = b.wlTerrain;
        inputs.terrain = terr === "0" || terr === "I" || terr === "III" || terr === "IV" ? terr : "II";
        if (b.wlC0 != null && Number(b.wlC0) > 0) inputs.c0 = Number(b.wlC0);
        if (b.wlHOverD != null && Number(b.wlHOverD) > 0) inputs.h_over_d = Number(b.wlHOverD);
      }
      return inputs;
    },
    inputsSummary: (b) => {
      const code = b.wlCode === "EC1" ? "BS EN 1991-1-4" : "ASCE 7-16";
      const rows: { label: string; value: string }[] = [
        { label: "Design code", value: code },
        { label: "Basic wind speed", value: `${b.wlWindSpeed ?? "?"} m/s` },
        { label: "Building height H", value: `${b.wlHeight ?? "?"} ${b.wlLengthUnit === "mm" ? "mm" : "m"}` },
        { label: "Face width B", value: `${b.wlWidth ?? "?"} ${b.wlLengthUnit === "mm" ? "mm" : "m"}` },
      ];
      if (b.wlCode === "EC1") {
        rows.push({ label: "Terrain category", value: `${b.wlTerrain ?? "II"}` });
        rows.push({ label: "Height/depth h/d", value: `${b.wlHOverD ?? "1.0"}` });
      } else {
        rows.push({ label: "Exposure category", value: `${b.wlExposure ?? "C"}` });
      }
      return rows;
    },
  },
  "struct.seismic_base_shear": {
    engineKey: "struct.seismic_base_shear",
    domain: "structural",
    fallback: SEISMIC_BASE_SHEAR_EXAMPLE,
    defaultStandard: SEISMIC_BASE_SHEAR_EXAMPLE.provenance.standard,
    fallbackFor: (inputs) =>
      inputs?.code === "EC8" ? SEISMIC_BASE_SHEAR_EC8_EXAMPLE : SEISMIC_BASE_SHEAR_EXAMPLE,
    standardFor: (inputs) =>
      inputs?.code === "EC8"
        ? "BS EN 1998-1:2004, §4.3.3.2"
        : "ASCE 7-10, §12.8",
    buildInputs: (b) => {
      const code = b.eqCode === "EC8" ? "EC8" : "ASCE7";
      const inputs: Record<string, unknown> = {
        code,
        regular_in_elevation: b.eqRegular !== false,
      };
      // H13 — unit fields (only sent when non-default).
      if (b.eqForceUnit === "N") inputs.force_unit = "N";
      if (b.eqLengthUnit === "mm") inputs.length_unit = "mm";
      if (code === "ASCE7") {
        const ss = Number(b.eqSs);
        const s1 = Number(b.eqS1);
        const r = Number(b.eqR);
        const ie = Number(b.eqIe);
        const w = Number(b.eqW);
        const hn = Number(b.eqHn);
        const ductility =
          b.eqDuctility === "special" || b.eqDuctility === "intermediate" || b.eqDuctility === "ordinary"
            ? b.eqDuctility
            : null;
        const system = b.eqSystem ?? "steel_moment";
        const storeys = Array.isArray(b.eqStoreys) && b.eqStoreys.length > 0 ? b.eqStoreys : null;
        // R comes from the Table 12.2-1 lookup (system + ductility) OR
        // directly — never both; a named system is required for the lookup.
        // The seismic weight comes directly OR from the storey loads.
        if (!(ss > 0 && s1 > 0 && ie > 0 && hn > 0)) return null;
        if (ductility) {
          if (system === "other") return null;
          if (b.eqR != null) return null; // R and ductility are exclusive
        } else if (!(r > 0)) {
          return null;
        }
        if (!(w > 0 || storeys)) return null;
        inputs.Ss = ss;
        inputs.S1 = s1;
        inputs.site_class = b.eqSiteClass ?? "D";
        if (ductility) inputs.ductility = ductility;
        else inputs.R = r;
        inputs.Ie = ie;
        if (w > 0) inputs.W = w;
        inputs.hn = hn;
        inputs.system = system;
        if (b.eqT != null && Number(b.eqT) > 0) inputs.T = Number(b.eqT);
        if (b.eqTL != null && Number(b.eqTL) > 0) inputs.TL = Number(b.eqTL);
        if (Array.isArray(b.eqStoreys) && b.eqStoreys.length > 0) inputs.storeys = b.eqStoreys;
      } else {
        const ag = Number(b.eqAg);
        const q = Number(b.eqQ);
        const mass = Number(b.eqMass);
        const height = Number(b.eqHeight);
        const n = Number(b.eqNStoreys);
        if (!(ag > 0 && q > 0 && mass > 0 && height > 0 && n >= 1)) return null;
        inputs.ag = ag;
        inputs.ground_type = b.eqGroundType ?? "C";
        inputs.q = q;
        inputs.mass = mass;
        inputs.height = height;
        inputs.n_storeys = Math.round(n);
        if (b.eqT1 != null && Number(b.eqT1) > 0) inputs.T1 = Number(b.eqT1);
        if (Array.isArray(b.eqStoreys) && b.eqStoreys.length > 0) inputs.storeys = b.eqStoreys;
      }
      return inputs;
    },
    inputsSummary: (b) => {
      const code = b.eqCode === "EC8" ? "BS EN 1998-1" : "ASCE 7-10";
      const rows: { label: string; value: string }[] = [
        { label: "Design code", value: code },
        { label: "Regular in elevation", value: b.eqRegular === false ? "No" : "Yes" },
      ];
      if (b.eqCode === "EC8") {
        rows.push({ label: "Design ground acceleration a_g", value: `${b.eqAg ?? "?"} g` });
        rows.push({ label: "Ground type", value: `${b.eqGroundType ?? "C"}` });
        rows.push({ label: "Behaviour factor q", value: `${b.eqQ ?? "?"}` });
        rows.push({ label: "Total mass m", value: `${b.eqMass ?? "?"} t` });
        rows.push({ label: "Building height H", value: `${b.eqHeight ?? "?"} ${b.eqLengthUnit === "mm" ? "mm" : "m"}` });
        rows.push({ label: "Storeys", value: `${b.eqNStoreys ?? "?"}` });
      } else {
        rows.push({ label: "S_s", value: `${b.eqSs ?? "?"} g` });
        rows.push({ label: "S_1", value: `${b.eqS1 ?? "?"} g` });
        rows.push({ label: "Site class", value: `${b.eqSiteClass ?? "D"}` });
        if (b.eqDuctility === "special" || b.eqDuctility === "intermediate" || b.eqDuctility === "ordinary") {
          rows.push({ label: "System / ductility", value: `${b.eqSystem ?? "steel_moment"} · ${b.eqDuctility} (R from ASCE 7 Table 12.2-1)` });
        } else {
          rows.push({ label: "Response modification R", value: `${b.eqR ?? "?"}` });
        }
        rows.push({ label: "Importance I_e", value: `${b.eqIe ?? "?"}` });
        if (Array.isArray(b.eqStoreys) && b.eqStoreys.length > 0) {
          rows.push({
            label: "Storeys (seismic weight)",
            value: b.eqStoreys.map((s, i) => `storey ${i + 1}: ${s.height} m, ${s.load} kN`).join("; "),
          });
        } else {
          rows.push({ label: "Seismic weight W", value: `${b.eqW ?? "?"} ${b.eqForceUnit === "N" ? "N" : "kN"}` });
        }
        rows.push({ label: "Height h_n", value: `${b.eqHn ?? "?"} ${b.eqLengthUnit === "mm" ? "mm" : "m"}` });
      }
      return rows;
    },
  },
  "struct.steel_column": {
    engineKey: "struct.steel_column",
    domain: "structural",
    fallback: STEEL_COLUMN_EXAMPLE,
    defaultStandard: STEEL_COLUMN_EXAMPLE.provenance.standard,
    fallbackFor: () => STEEL_COLUMN_EXAMPLE,
    standardFor: () => "BS 5950-1:2000, §4.7",
    buildInputs: (b) => {
      const lex = Number(b.scLex);
      const ley = Number(b.scLey);
      if (!(lex > 0 && ley > 0)) return null;
      const designation = typeof b.sectionDesignation === "string" ? b.sectionDesignation.trim() : "";
      const inputs: Record<string, unknown> = { L_ex: lex, L_ey: ley };
      // H13 — unit fields (only sent when non-default).
      if (b.scLengthUnit === "m") inputs.length_unit = "m";
      if (b.scStressUnit === "kPa") inputs.stress_unit = "kPa";
      if (b.scForceUnit === "N") inputs.force_unit = "N";
      if (designation) {
        inputs.section = designation;
      } else {
        const ag = Number(b.scAg);
        const rx = Number(b.scRx);
        const ry = Number(b.scRy);
        if (!(ag > 0 && rx > 0 && ry > 0)) return null;
        inputs.Ag = ag;
        inputs.r_x = rx;
        inputs.r_y = ry;
      }
      if (b.scPy != null && Number(b.scPy) > 0) inputs.py = Number(b.scPy);
      if (b.scE != null && Number(b.scE) > 0) inputs.E = Number(b.scE);
      if (b.scCurveX) inputs.curve_x = b.scCurveX;
      if (b.scCurveY) inputs.curve_y = b.scCurveY;
      if (b.scAxialLoad != null && Number(b.scAxialLoad) > 0) inputs.axial_load = Number(b.scAxialLoad);
      if (b.scSectionType) inputs.section_type = b.scSectionType;
      if (b.scBOutstand != null && Number(b.scBOutstand) > 0) inputs.b_outstand = Number(b.scBOutstand);
      if (b.scT != null && Number(b.scT) > 0) inputs.T = Number(b.scT);
      if (b.scWebD != null && Number(b.scWebD) > 0) inputs.web_d = Number(b.scWebD);
      if (b.scWebT != null && Number(b.scWebT) > 0) inputs.web_t = Number(b.scWebT);
      return inputs;
    },
    inputsSummary: (b) => {
      const designation = typeof b.sectionDesignation === "string" ? b.sectionDesignation.trim() : "";
      const rows: { label: string; value: string }[] = [
        { label: "Design code", value: "BS 5950-1:2000 §4.7" },
        ...(designation
          ? [{ label: "Section", value: designation }]
          : [
              { label: "Gross area A_g", value: `${b.scAg ?? "?"} mm²` },
              { label: "Radius of gyration r_x", value: `${b.scRx ?? "?"} mm` },
              { label: "Radius of gyration r_y", value: `${b.scRy ?? "?"} mm` },
            ]),
        { label: "Effective length L_ex", value: `${b.scLex ?? "?"} ${b.scLengthUnit === "m" ? "m" : "mm"}` },
        { label: "Effective length L_ey", value: `${b.scLey ?? "?"} ${b.scLengthUnit === "m" ? "m" : "mm"}` },
        { label: "Design strength p_y", value: `${b.scPy ?? "275"} N/mm²` },
        { label: "Strut curve x–x / y–y", value: `${b.scCurveX ?? "b"} / ${b.scCurveY ?? "c"}` },
        ...derivationSummaryRows(b),
      ];
      if (b.scAxialLoad != null && Number(b.scAxialLoad) > 0) {
        rows.push({ label: "Applied axial load F_c", value: `${b.scAxialLoad} ${b.scForceUnit === "N" ? "N" : "kN"}` });
      }
      return rows;
    },
  },
  "general.bar_bending_schedule": {
    engineKey: "general.bar_bending_schedule",
    domain: "general",
    fallback: BAR_BENDING_SCHEDULE_EXAMPLE,
    defaultStandard: BAR_BENDING_SCHEDULE_EXAMPLE.provenance.standard,
    buildInputs: (b) => {
      const bars = (Array.isArray(b.bbBars) ? b.bbBars : [])
        .map((r) => {
          const segments = String(r.segmentsMm ?? "")
            .split(",")
            .map((s) => Number(s.trim()))
            .filter((n) => Number.isFinite(n) && n > 0);
          const count = Number(r.count);
          const diameter = Number(r.diameterMm);
          if (!r.mark || !(diameter > 0) || segments.length === 0 || !(count > 0)) return null;
          const bar: Record<string, unknown> = {
            mark: String(r.mark),
            diameter_mm: diameter,
            segments_mm: segments,
            count,
          };
          if (r.shapeCode) bar.shape_code = String(r.shapeCode);
          if (r.hookAllowanceMm != null && Number(r.hookAllowanceMm) > 0) {
            bar.hook_allowance_mm = Number(r.hookAllowanceMm);
          }
          return bar;
        })
        .filter((x): x is Record<string, unknown> => x !== null);
      if (bars.length === 0) return null;
      const inputs: Record<string, unknown> = { bars };
      // H13 — unit fields (only sent when non-default).
      if (b.bbSegmentUnit === "m") inputs.segment_unit = "m";
      if (b.bbWastePct != null && Number(b.bbWastePct) >= 0) inputs.waste_pct = Number(b.bbWastePct);
      return inputs;
    },
    inputsSummary: (b) => {
      const rows: { label: string; value: string }[] = [
        { label: "Marks", value: `${(b.bbBars ?? []).length} mark(s)` },
      ];
      (b.bbBars ?? []).forEach((r, i) => {
        rows.push({
          label: `Mark ${r.mark || i + 1}`,
          value: `${r.count ?? "?"} No. Y${r.diameterMm ?? "?"} × ${r.segmentsMm ?? "?"} mm${r.shapeCode ? ` (shape ${r.shapeCode})` : ""}`,
        });
      });
      rows.push({ label: "Wastage / laps allowance", value: `${b.bbWastePct ?? 0}%` });
      return rows;
    },
  },
  "mat.concrete_mix_design": {
    engineKey: "mat.concrete_mix_design",
    domain: "materials",
    fallback: CONCRETE_MIX_DESIGN_EXAMPLE,
    defaultStandard: CONCRETE_MIX_DESIGN_EXAMPLE.provenance.standard,
    buildInputs: (b) => {
      const fck = Number(b.cmFck);
      const s = Number(b.cmStdDev);
      const wc = Number(b.cmWcRatio);
      const water = Number(b.cmWater);
      const air = Number(b.cmAirPct);
      const sgFine = Number(b.cmSgFine);
      const sgCoarse = Number(b.cmSgCoarse);
      const fineFrac = Number(b.cmFineFraction);
      if (!(fck > 0 && s > 0 && wc > 0 && water > 0 && air >= 0 && sgFine > 0 && sgCoarse > 0 && fineFrac > 0 && fineFrac < 1)) return null;
      const inputs: Record<string, unknown> = {
        fck, std_dev: s, wc_ratio: wc, water_kg_m3: water, air_pct: air,
        sg_fine: sgFine, sg_coarse: sgCoarse, fine_fraction: fineFrac,
      };
      // H13 — unit fields (only sent when non-default).
      if (b.cmFckUnit === "kPa") inputs.fck_unit = "kPa";
      if (b.cmStdDevUnit === "kPa") inputs.std_dev_unit = "kPa";
      if (b.cmSgCement != null && Number(b.cmSgCement) > 0) inputs.sg_cement = Number(b.cmSgCement);
      return inputs;
    },
    inputsSummary: (b) => [
      { label: "Specified strength f′_c", value: `${b.cmFck ?? "?"} MPa` },
      { label: "Standard deviation s", value: `${b.cmStdDev ?? "?"} ${b.cmStdDevUnit === "kPa" ? "kPa" : "MPa"}` },
      { label: "Water–cement ratio w/c", value: `${b.cmWcRatio ?? "?"}` },
      { label: "Mixing water", value: `${b.cmWater ?? "?"} kg/m³` },
      { label: "Air content", value: `${b.cmAirPct ?? "?"}%` },
      { label: "Specific gravities (cement / fine / coarse)", value: `${b.cmSgCement ?? 3.15} / ${b.cmSgFine ?? "?"} / ${b.cmSgCoarse ?? "?"}` },
      { label: "Fine fraction of aggregate volume", value: `${b.cmFineFraction ?? "?"}` },
    ],
  },
  "general.earthwork_volumes": {
    engineKey: "general.earthwork_volumes",
    domain: "general",
    fallback: EARTHWORK_VOLUMES_EXAMPLE,
    defaultStandard: EARTHWORK_VOLUMES_EXAMPLE.provenance.standard,
    buildInputs: (b) => {
      const segments = (Array.isArray(b.ewSegments) ? b.ewSegments : [])
        .map((r) => {
          const L = Number(r.lengthM);
          const a1c = Number(r.area1Cut);
          const a2c = Number(r.area2Cut);
          if (!(L > 0) || !(a1c >= 0) || !(a2c >= 0)) return null;
          const seg: Record<string, unknown> = {
            length_m: L, area1_cut_m2: a1c, area2_cut_m2: a2c,
            area1_fill_m2: Number(r.area1Fill ?? 0), area2_fill_m2: Number(r.area2Fill ?? 0),
          };
          if (r.areaMidCut != null && Number(r.areaMidCut) >= 0) seg.area_mid_cut_m2 = Number(r.areaMidCut);
          if (r.areaMidFill != null && Number(r.areaMidFill) >= 0) seg.area_mid_fill_m2 = Number(r.areaMidFill);
          return seg;
        })
        .filter((x): x is Record<string, unknown> => x !== null);
      if (segments.length === 0) return null;
      const inputs: Record<string, unknown> = { segments };
      // H13 — unit fields (only sent when non-default).
      if (b.ewLengthUnit === "mm") inputs.length_unit = "mm";
      return inputs;
    },
    inputsSummary: (b) => {
      const rows: { label: string; value: string }[] = [
        { label: "Segments", value: `${(b.ewSegments ?? []).length} segment(s)` },
      ];
      (b.ewSegments ?? []).forEach((r, i) => {
        rows.push({
          label: `Segment ${i + 1}`,
          value: `L = ${r.lengthM ?? "?"} m · cut ${r.area1Cut ?? "?"} / ${r.areaMidCut ?? "—"} / ${r.area2Cut ?? "?"} m² · fill ${r.area1Fill ?? 0} / ${r.areaMidFill ?? "—"} / ${r.area2Fill ?? 0} m²`,
        });
      });
      return rows;
    },
  },
  "struct.beam_deflection": {
    engineKey: "struct.beam_deflection",
    domain: "structural",
    fallback: BEAM_DEFLECTION_EXAMPLE,
    defaultStandard: BEAM_DEFLECTION_EXAMPLE.provenance.standard,
    buildInputs: (b) => {
      const span = Number(b.dfSpan);
      const E = Number(b.dfE);
      const section = buildSection(b);
      const I = Number(b.dfI);
      // The second moment comes from the section dimensions OR directly.
      if (!(span > 0 && E > 0)) return null;
      if (!(section || I > 0)) return null;
      const kase = b.dfCase ?? "ss_udl";
      const udlCases = ["ss_udl", "cant_udl", "fixed_udl"];
      const pointCases = ["ss_point_mid", "ss_point", "cant_point_end", "cant_point", "fixed_point_mid"];
      if (![...udlCases, ...pointCases].includes(kase)) return null;
      const inputs: Record<string, unknown> = { case: kase, span_m: span, E_MPa: E };
      // The span unit governs span_m and a_m; the I unit applies to a direct
      // I only — a section derives I in mm⁴ itself (the engine refuses cm⁴ with a section).
      if (b.dfSpanUnit === "mm") inputs.span_unit = "mm";
      if (section) inputs.section = section;
      else {
        inputs.I_mm4 = I;
        if (b.dfIUnit === "cm4") inputs.I_unit = "cm4";
      }
      if (udlCases.includes(kase)) {
        const w = Number(b.dfW);
        if (!(w > 0)) return null;
        inputs.w_kn_m = w;
      } else {
        const P = Number(b.dfP);
        if (!(P > 0)) return null;
        inputs.P_kN = P;
        if (kase === "ss_point" || kase === "cant_point") {
          const a = Number(b.dfA);
          if (!(a > 0) || !(a < span)) return null;
          inputs.a_m = a;
        }
      }
      if (b.dfLimitRatio != null && Number(b.dfLimitRatio) > 0) inputs.limit_ratio = Number(b.dfLimitRatio);
      return inputs;
    },
    inputsSummary: (b) => {
      const rows: { label: string; value: string }[] = [
        { label: "Load case", value: `${b.dfCase ?? "ss_udl"}` },
        { label: "Span L", value: `${b.dfSpan ?? "?"} ${b.dfSpanUnit === "mm" ? "mm" : "m"}` },
        { label: "E", value: `${b.dfE ?? "?"} MPa` },
        ...(buildSection(b)
          ? []
          : [{ label: "I", value: `${b.dfI ?? "?"} ${b.dfIUnit === "cm4" ? "cm⁴" : "mm⁴"}` }]),
        ...derivationSummaryRows(b),
      ];
      if (b.dfW != null) rows.push({ label: "UDL w", value: `${b.dfW} kN/m` });
      if (b.dfP != null) rows.push({ label: "Point load P", value: `${b.dfP} kN` });
      if (b.dfA != null) rows.push({ label: "Load position a", value: `${b.dfA} ${b.dfSpanUnit === "mm" ? "mm" : "m"}` });
      rows.push({ label: "Deflection limit ratio", value: `${b.dfLimitRatio ?? 250}` });
      return rows;
    },
  },
  "struct.raft_foundation": {
    engineKey: "struct.raft_foundation",
    domain: "structural",
    fallback: RAFT_FOUNDATION_EXAMPLE,
    defaultStandard: RAFT_FOUNDATION_EXAMPLE.provenance.standard,
    fallbackFor: (inputs) =>
      inputs?.code === "ACI"
        ? RAFT_FOUNDATION_ACI_EXAMPLE
        : inputs?.code === "EC2"
          ? RAFT_FOUNDATION_EC2_EXAMPLE
          : RAFT_FOUNDATION_EXAMPLE,
    standardFor: (inputs) =>
      inputs?.code === "ACI"
        ? "ACI 318-19, Ch. 13"
        : inputs?.code === "EC2"
          ? "BS EN 1992-1-1:2004, §6.4"
          : "BS 8110-1:1997, §3.11",
    buildInputs: (b) => {
      const qAllow = Number(b.rfQAllow);
      const nCol = Number(b.rfNCol);
      const bc = Number(b.rfBc);
      const edgeB = Number(b.rfEdgeB);
      const edgeL = Number(b.rfEdgeL);
      const fck = Number(b.fck);
      const fyk = Number(b.fyk);
      const buildup = buildLoadBuildup(b, "none");
      const dFrom = buildEffectiveDepth(b);
      const nTotal = Number(b.rfNTotal);
      const depth = Number(b.rfD ?? b.d);
      const upstream = buildUpstream(b);
      const columns = buildRaftColumns(b);
      // Allowable pressure + governing column + edges + materials are always
      // required; the total load comes from the build-up OR a direct
      // N_total OR the column list (which also derives M_x/M_y — never send
      // them alongside it), the depth from d_from OR a direct d, the bearing
      // pressure from the carried bearing-capacity result OR a direct q_allow.
      if (!(nCol > 0 && bc > 0 && edgeB > 0 && edgeL > 0 && fck > 0 && fyk > 0)) return null;
      if (!(upstream || qAllow > 0)) return null;
      if (!(buildup || columns || nTotal > 0)) return null;
      if (!(dFrom || depth > 0)) return null;
      const code = b.rfCode === "ACI" ? "ACI" : b.rfCode === "EC2" ? "EC2" : "BS8110";
      const solveFor = b.rfSolveFor === "check" ? "check" : "design";
      const inputs: Record<string, unknown> = { code, solve_for: solveFor, N_col: nCol, bc, edge_B: edgeB, edge_L: edgeL, fck, fyk };
      // H13 — unit fields (only sent when non-default).
      if (b.rfNTotalUnit === "N") inputs.N_total_unit = "N";
      if (b.rfMXUnit === "N·m") inputs.M_x_unit = "N·m";
      if (b.rfMYUnit === "N·m") inputs.M_y_unit = "N·m";
      if (b.rfQAllowUnit === "MPa") inputs.q_allow_unit = "MPa";
      if (b.rfBUnit === "m") inputs.B_unit = "m";
      if (b.rfLUnit === "m") inputs.L_unit = "m";
      if (b.rfNColUnit === "N") inputs.N_col_unit = "N";
      if (b.rfBcUnit === "m") inputs.bc_unit = "m";
      if (b.rfHcUnit === "m") inputs.hc_unit = "m";
      if (b.rfEdgeBUnit === "m") inputs.edge_B_unit = "m";
      if (b.rfEdgeLUnit === "m") inputs.edge_L_unit = "m";
      if (b.rfDUnit === "m") inputs.d_unit = "m";
      if (b.rfHUnit === "m") inputs.h_unit = "m";
      if (b.rfFckUnit === "kPa") inputs.fck_unit = "kPa";
      if (b.rfFykUnit === "kPa") inputs.fyk_unit = "kPa";
      if (upstream) inputs.upstream = upstream;
      else inputs.q_allow = qAllow;
      if (buildup) inputs.load_buildup = buildup;
      else if (columns) inputs.columns = columns;
      else inputs.N_total = nTotal;
      if (dFrom) inputs.d_from = dFrom;
      else inputs.d = depth;

      // Design mode sizes the plan from the aspect ratio, enlarging it in
      // 50 mm steps while keeping the aspect ratio when moments make
      // q_max exceed q_allow or push q_min below zero; check mode verifies
      // the given plan + provided steel.
      if (solveFor === "design") {
        if (b.rfAspectRatio != null && Number(b.rfAspectRatio) > 0) inputs.aspect_ratio = Number(b.rfAspectRatio);
      } else {
        const width = Number(b.rfB);
        const length = Number(b.rfL);
        const bars = buildBars(b);
        const asProv = Number(b.rfAsProv);
        if (!(width > 0 && length > 0)) return null;
        if (!(bars || asProv > 0)) return null;
        inputs.B = width;
        inputs.L = length;
        if (bars) inputs.bars = bars;
        else inputs.As_prov = asProv;
      }
      const mx = Number(b.rfMx);
      if (!columns && Number.isFinite(mx) && mx !== 0) inputs.M_x = mx;
      const my = Number(b.rfMy);
      if (!columns && Number.isFinite(my) && my !== 0) inputs.M_y = my;
      if (b.rfHc != null && Number(b.rfHc) > 0) inputs.hc = Number(b.rfHc);

      // Overall depth enables the BS 8110 Table 3.25 / ACI §13.3.3.2
      // gross-area minima.
      if (b.rfH != null && Number(b.rfH) > 0) inputs.h = Number(b.rfH);

      // Only override EC2 defaults (α_cc = 0.85, γ_c = 1.5, γ_s = 1.15) when given.
      if (code === "EC2") {
        if (b.alphaCc != null && Number(b.alphaCc) > 0) inputs.alpha_cc = normalizeAlphaCc(b.alphaCc);
        if (b.gammaC != null && Number(b.gammaC) > 0) inputs.gamma_c = Number(b.gammaC);
        if (b.gammaS != null && Number(b.gammaS) > 0) inputs.gamma_s = Number(b.gammaS);
      }
      return inputs;
    },
    inputsSummary: (b) => {
      const code = b.rfCode === "ACI" ? "ACI 318" : b.rfCode === "EC2" ? "EC2" : "BS 8110";
      const solveFor = b.rfSolveFor === "check" ? "check" : "design";
      const rows: { label: string; value: string }[] = [
        { label: "Design code", value: code },
        { label: "Mode", value: solveFor === "check" ? "check a given raft" : "design (size plan + steel)" },
        ...(buildLoadBuildup(b, "none") || buildRaftColumns(b)
          ? []
          : [{ label: "Total load N_total", value: `${b.rfNTotal ?? "?"} ${b.rfNTotalUnit === "N" ? "N" : "kN"}` }]),
        ...(buildUpstream(b) ? [] : [{ label: "Bearing pressure q_allow", value: `${b.rfQAllow ?? "?"} ${b.rfQAllowUnit === "MPa" ? "MPa" : "kPa"}` }]),
        { label: "Governing column N_col", value: `${b.rfNCol ?? "?"} ${b.rfNColUnit === "N" ? "N" : "kN"}` },
        { label: "Column b_c × h_c", value: `${b.rfBc ?? "?"} × ${b.rfHc ?? b.rfBc ?? "?"} mm` },
        { label: "Edge distances e_B / e_L", value: `${b.rfEdgeB ?? "?"} / ${b.rfEdgeL ?? "?"} mm` },
        { label: "Effective depth d", value: buildEffectiveDepth(b) ? "derived from h / cover / Ø (see below)" : `${b.rfD ?? b.d ?? "?"} ${b.rfDUnit === "m" ? "m" : "mm"}` },
        ...derivationSummaryRows(b),
      ];
      if (solveFor === "design") {
        rows.push({ label: "Aspect ratio r = L/B", value: `${b.rfAspectRatio ?? 1.0}` });
      } else {
        rows.push({ label: "Raft B × L", value: `${b.rfB ?? "?"} × ${b.rfL ?? "?"} mm` });
        rows.push({ label: "Provided steel A_s,prov", value: `${b.rfAsProv ?? "?"} mm²/m` });
      }
      if (b.rfH != null && Number(b.rfH) > 0) rows.push({ label: "Overall depth h", value: `${b.rfH} ${b.rfHUnit === "m" ? "m" : "mm"}` });
      rows.push({ label: b.rfCode === "ACI" ? "Concrete strength f′_c" : b.rfCode === "EC2" ? "Concrete strength f_ck" : "Concrete strength f_cu", value: `${b.fck ?? "?"} MPa` });
      rows.push({ label: b.rfCode === "EC2" ? "Steel strength f_yk" : "Steel strength f_y", value: `${b.fyk ?? "?"} MPa` });
      return rows;
    },
  },
  "struct.combined_footing": {
    engineKey: "struct.combined_footing",
    domain: "structural",
    fallback: COMBINED_FOOTING_EXAMPLE,
    defaultStandard: COMBINED_FOOTING_EXAMPLE.provenance.standard,
    fallbackFor: (inputs) =>
      inputs?.code === "ACI"
        ? COMBINED_FOOTING_ACI_EXAMPLE
        : inputs?.code === "EC2"
          ? COMBINED_FOOTING_EC2_EXAMPLE
          : COMBINED_FOOTING_EXAMPLE,
    standardFor: (inputs) =>
      inputs?.code === "ACI"
        ? "ACI 318-19, Ch. 13"
        : inputs?.code === "EC2"
          ? "BS EN 1992-1-1:2004, §6.4"
          : "BS 8110-1:1997, §3.11",
    buildInputs: (b) => {
      const n1 = Number(b.cbN1);
      const n2 = Number(b.cbN2);
      const s = Number(b.cbS);
      const qAllow = Number(b.cbQAllow);
      const bc1 = Number(b.cbBc1);
      const fck = Number(b.fck);
      const fyk = Number(b.fyk);
      const dFrom = buildEffectiveDepth(b);
      const depth = Number(b.cbD ?? b.d);
      const upstream = buildUpstream(b);
      // Both column loads + spacing + allowable pressure + column 1 +
      // materials are always required; the depth comes from d_from OR direct d;
      // the bearing pressure from the carried bearing-capacity result OR a direct q_allow.
      if (!(n1 > 0 && n2 > 0 && s > 0 && bc1 > 0 && fck > 0 && fyk > 0)) return null;
      if (!(upstream || qAllow > 0)) return null;
      if (!(dFrom || depth > 0)) return null;
      const code = b.cbCode === "ACI" ? "ACI" : b.cbCode === "EC2" ? "EC2" : "BS8110";
      const solveFor = b.cbSolveFor === "check" ? "check" : "design";
      const shape = b.cbShape === "trapezoidal" ? "trapezoidal" : "rectangular";
      const inputs: Record<string, unknown> = { code, solve_for: solveFor, shape, N1: n1, N2: n2, s, bc1, fck, fyk };
      // H13 — unit fields (only sent when non-default).
      if (b.cbN1Unit === "N") inputs.N1_unit = "N";
      if (b.cbN2Unit === "N") inputs.N2_unit = "N";
      if (b.cbSUnit === "m") inputs.s_unit = "m";
      if (b.cbQAllowUnit === "MPa") inputs.q_allow_unit = "MPa";
      if (b.cbBUnit === "m") inputs.B_unit = "m";
      if (b.cbLUnit === "m") inputs.L_unit = "m";
      if (b.cbB1Unit === "m") inputs.B1_unit = "m";
      if (b.cbB2Unit === "m") inputs.B2_unit = "m";
      if (b.cbBc1Unit === "m") inputs.bc1_unit = "m";
      if (b.cbHc1Unit === "m") inputs.hc1_unit = "m";
      if (b.cbBc2Unit === "m") inputs.bc2_unit = "m";
      if (b.cbHc2Unit === "m") inputs.hc2_unit = "m";
      if (b.cbDUnit === "m") inputs.d_unit = "m";
      if (b.cbHUnit === "m") inputs.h_unit = "m";
      if (b.cbFckUnit === "kPa") inputs.fck_unit = "kPa";
      if (b.cbFykUnit === "kPa") inputs.fyk_unit = "kPa";
      if (upstream) inputs.upstream = upstream;
      else inputs.q_allow = qAllow;
      if (dFrom) inputs.d_from = dFrom;
      else inputs.d = depth;

      // Check mode needs the given plan + provided steel; design mode sizes
      // the plan and must NOT be given them. A trapezoidal check takes B1/B2,
      // a rectangular check takes B.
      if (solveFor === "check") {
        const length = Number(b.cbL);
        const barsLong = typeof b.barsTextLong === "string" && b.barsTextLong.trim() ? { text: b.barsTextLong.trim() } : null;
        const barsTrans = typeof b.barsTextTrans === "string" && b.barsTextTrans.trim() ? { text: b.barsTextTrans.trim() } : null;
        const asLong = Number(b.cbAsProvLong);
        const asTrans = Number(b.cbAsProvTrans);
        if (!(length > 0)) return null;
        if (!(barsLong || asLong > 0)) return null;
        if (!(barsTrans || asTrans > 0)) return null;
        inputs.L = length;
        if (barsLong) inputs.bars_long = barsLong;
        else inputs.As_prov_long = asLong;
        if (barsTrans) inputs.bars_trans = barsTrans;
        else inputs.As_prov_trans = asTrans;
        if (shape === "trapezoidal") {
          const b1 = Number(b.cbB1);
          const b2 = Number(b.cbB2);
          if (!(b1 > 0 && b2 > 0)) return null;
          inputs.B1 = b1;
          inputs.B2 = b2;
        } else {
          const width = Number(b.cbB);
          if (!(width > 0)) return null;
          inputs.B = width;
        }
      }
      if (b.cbHc1 != null && Number(b.cbHc1) > 0) inputs.hc1 = Number(b.cbHc1);
      if (b.cbBc2 != null && Number(b.cbBc2) > 0) inputs.bc2 = Number(b.cbBc2);
      if (b.cbHc2 != null && Number(b.cbHc2) > 0) inputs.hc2 = Number(b.cbHc2);

      // Overall depth enables the BS 8110 Table 3.25 / ACI §13.3.3.2
      // gross-area minima.
      if (b.cbH != null && Number(b.cbH) > 0) inputs.h = Number(b.cbH);

      // Only override EC2 defaults (α_cc = 0.85, γ_c = 1.5, γ_s = 1.15) when given.
      if (code === "EC2") {
        if (b.alphaCc != null && Number(b.alphaCc) > 0) inputs.alpha_cc = normalizeAlphaCc(b.alphaCc);
        if (b.gammaC != null && Number(b.gammaC) > 0) inputs.gamma_c = Number(b.gammaC);
        if (b.gammaS != null && Number(b.gammaS) > 0) inputs.gamma_s = Number(b.gammaS);
      }
      return inputs;
    },
    inputsSummary: (b) => {
      const code = b.cbCode === "ACI" ? "ACI 318" : b.cbCode === "EC2" ? "EC2" : "BS 8110";
      const solveFor = b.cbSolveFor === "check" ? "check" : "design";
      const shape = b.cbShape === "trapezoidal" ? "trapezoidal" : "rectangular";
      const rows: { label: string; value: string }[] = [
        { label: "Design code", value: code },
        { label: "Mode", value: solveFor === "check" ? "check a given footing" : "design (size plan + steel)" },
        { label: "Shape", value: shape },
        { label: "Column 1 load N_1", value: `${b.cbN1 ?? "?"} ${b.cbN1Unit === "N" ? "N" : "kN"}` },
        { label: "Column 2 load N_2", value: `${b.cbN2 ?? "?"} ${b.cbN2Unit === "N" ? "N" : "kN"}` },
        { label: "Column spacing s", value: `${b.cbS ?? "?"} mm` },
        ...(buildUpstream(b) ? [] : [{ label: "Bearing pressure q_allow", value: `${b.cbQAllow ?? "?"} ${b.cbQAllowUnit === "MPa" ? "MPa" : "kPa"}` }]),
        { label: "Column 1 b_c1 × h_c1", value: `${b.cbBc1 ?? "?"} × ${b.cbHc1 ?? b.cbBc1 ?? "?"} mm` },
        { label: "Column 2 b_c2 × h_c2", value: `${b.cbBc2 ?? b.cbBc1 ?? "?"} × ${b.cbHc2 ?? b.cbBc2 ?? b.cbBc1 ?? "?"} mm` },
        { label: "Effective depth d", value: buildEffectiveDepth(b) ? "derived from h / cover / Ø (see below)" : `${b.cbD ?? b.d ?? "?"} ${b.cbDUnit === "m" ? "m" : "mm"}` },
        ...derivationSummaryRows(b),
      ];
      if (solveFor === "check") {
        if (shape === "trapezoidal") {
          rows.push({ label: "End widths B_1 / B_2", value: `${b.cbB1 ?? "?"} / ${b.cbB2 ?? "?"} mm` });
        } else {
          rows.push({ label: "Footing width B", value: `${b.cbB ?? "?"} ${b.cbBUnit === "m" ? "m" : "mm"}` });
        }
        rows.push({ label: "Footing length L", value: `${b.cbL ?? "?"} ${b.cbLUnit === "m" ? "m" : "mm"}` });
        rows.push({ label: "Provided long. steel A_s,prov", value: `${b.cbAsProvLong ?? b.barsTextLong ?? "?"} mm²` });
        rows.push({ label: "Provided trans. steel A_s,prov", value: `${b.cbAsProvTrans ?? b.barsTextTrans ?? "?"} mm²/m` });
      }
      if (b.cbH != null && Number(b.cbH) > 0) rows.push({ label: "Overall depth h", value: `${b.cbH} ${b.cbHUnit === "m" ? "m" : "mm"}` });
      rows.push({ label: b.cbCode === "ACI" ? "Concrete strength f′_c" : b.cbCode === "EC2" ? "Concrete strength f_ck" : "Concrete strength f_cu", value: `${b.fck ?? "?"} MPa` });
      rows.push({ label: b.cbCode === "EC2" ? "Steel strength f_yk" : "Steel strength f_y", value: `${b.fyk ?? "?"} MPa` });
      return rows;
    },
  },
  "struct.rc_slab": {
    engineKey: "struct.rc_slab",
    domain: "structural",
    fallback: RC_SLAB_EXAMPLE,
    defaultStandard: RC_SLAB_EXAMPLE.provenance.standard,
    fallbackFor: (inputs) =>
      inputs?.code === "ACI"
        ? RC_SLAB_ACI_EXAMPLE
        : inputs?.code === "EC2"
          ? RC_SLAB_EC2_EXAMPLE
          : RC_SLAB_EXAMPLE,
    standardFor: (inputs) =>
      inputs?.code === "ACI"
        ? "ACI 318-19, Ch. 7"
        : inputs?.code === "EC2"
          ? "BS EN 1992-1-1:2004, §9.3"
          : "BS 8110-1:1997, §3.5",
    buildInputs: (b) => {
      const span = Number(b.slL);
      const depth = Number(b.slD ?? b.d);
      const fck = Number(b.fck);
      const fyk = Number(b.fyk);
      const buildup = buildLoadBuildup(b, "none");
      const dFrom = buildEffectiveDepth(b);
      const wEd = Number(b.slWEd);
      // Span + materials are always required; the load comes from the
      // build-up OR a direct w_Ed OR the moments given directly (M_span +
      // M_sup together, 0 allowed); the depth from d_from OR a direct d.
      if (!(span > 0 && fck > 0 && fyk > 0)) return null;
      const moments =
        b.slMSpan != null && b.slMSup != null && Number(b.slMSpan) >= 0 && Number(b.slMSup) >= 0
          ? { M_span: Number(b.slMSpan), M_sup: Number(b.slMSup) }
          : null;
      if (!(buildup || wEd > 0 || moments)) return null;
      if (!(dFrom || depth > 0)) return null;
      const code = b.slCode === "ACI" ? "ACI" : b.slCode === "EC2" ? "EC2" : "BS8110";
      const solveFor = b.slSolveFor === "check" ? "check" : "design";
      const support =
        b.slSupport === "one_end_continuous"
          ? "one_end_continuous"
          : b.slSupport === "both_ends_continuous"
            ? "both_ends_continuous"
            : b.slSupport === "cantilever"
              ? "cantilever"
              : "simply_supported";
      const inputs: Record<string, unknown> = { code, solve_for: solveFor, support, L: span, fck, fyk };
      // H13 — unit fields (only sent when non-default).
      if (b.slLUnit === "m") inputs.L_unit = "m";
      if (b.slWEdUnit === "N/m²") inputs.w_Ed_unit = "N/m²";
      if (b.slMSpanUnit === "N·m/m") inputs.M_span_unit = "N·m/m";
      if (b.slMSupUnit === "N·m/m") inputs.M_sup_unit = "N·m/m";
      if (b.slDUnit === "m") inputs.d_unit = "m";
      if (b.slHUnit === "m") inputs.h_unit = "m";
      if (b.slNEdUnit === "N") inputs.N_Ed_unit = "N";
      if (b.slBcUnit === "m") inputs.bc_unit = "m";
      if (b.slHcUnit === "m") inputs.hc_unit = "m";
      if (b.slFckUnit === "kPa") inputs.fck_unit = "kPa";
      if (b.slFykUnit === "kPa") inputs.fyk_unit = "kPa";
      if (buildup) inputs.load_buildup = buildup;
      else if (moments) Object.assign(inputs, moments);
      else inputs.w_Ed = wEd;
      if (dFrom) inputs.d_from = dFrom;
      else inputs.d = depth;

      // Overall depth enables the BS 8110 Table 3.25 / ACI Table 24.4.3.2
      // gross-area minima and the ACI Table 7.3.1.1 deflection check.
      if (b.slH != null && Number(b.slH) > 0) inputs.h = Number(b.slH);

      // Check mode needs the provided steel; design mode computes the steel
      // and must NOT be given it.
      if (solveFor === "check") {
        const bars = buildBars(b);
        const asProv = Number(b.slAsProv);
        if (bars) inputs.bars = bars;
        else if (asProv > 0) inputs.As_prov = asProv;
        else return null;
        if (b.slAsProvTrans != null && Number(b.slAsProvTrans) > 0) inputs.As_prov_trans = Number(b.slAsProvTrans);
      }

      // Punching is optional and needs both the column load and the column
      // width (the engine enforces both-or-neither); the column depth
      // defaults to the width (square column).
      const nEd = Number(b.slNEd);
      const bc = Number(b.slBc);
      if (nEd > 0 && bc > 0) {
        inputs.N_Ed = nEd;
        inputs.bc = bc;
        if (b.slHc != null && Number(b.slHc) > 0) inputs.hc = Number(b.slHc);
      }

      // Only override EC2 defaults (α_cc = 0.85, γ_c = 1.5, γ_s = 1.15) when given.
      if (code === "EC2") {
        if (b.alphaCc != null && Number(b.alphaCc) > 0) inputs.alpha_cc = normalizeAlphaCc(b.alphaCc);
        if (b.gammaC != null && Number(b.gammaC) > 0) inputs.gamma_c = Number(b.gammaC);
        if (b.gammaS != null && Number(b.gammaS) > 0) inputs.gamma_s = Number(b.gammaS);
      }
      return inputs;
    },
    inputsSummary: (b) => {
      const code = b.slCode === "ACI" ? "ACI 318" : b.slCode === "EC2" ? "EC2" : "BS 8110";
      const solveFor = b.slSolveFor === "check" ? "check" : "design";
      const support =
        b.slSupport === "one_end_continuous"
          ? "one end continuous"
          : b.slSupport === "both_ends_continuous"
            ? "both ends continuous"
            : b.slSupport === "cantilever"
              ? "cantilever"
              : "simply supported";
      const rows: { label: string; value: string }[] = [
        { label: "Design code", value: code },
        { label: "Mode", value: solveFor === "check" ? "check a given slab" : "design (size depth + steel)" },
        { label: "Support condition", value: support },
        { label: "Effective span L", value: `${b.slL ?? "?"} ${b.slLUnit === "m" ? "m" : "mm"}` },
        ...(buildLoadBuildup(b, "none")
          ? []
          : b.slMSpan != null && b.slMSup != null
            ? [{ label: "Moments M_span / M_sup", value: `${b.slMSpan} / ${b.slMSup} kN·m/m` }]
            : [{ label: "Total design load w_Ed", value: `${b.slWEd ?? "?"} ${b.slWEdUnit === "N/m²" ? "N/m²" : "kN/m²"}` }]),
        ...(buildEffectiveDepth(b)
          ? []
          : [{ label: "Effective depth d", value: `${b.slD ?? b.d ?? "?"} ${b.slDUnit === "m" ? "m" : "mm"}` }]),
        ...derivationSummaryRows(b),
      ];
      if (b.slH != null && Number(b.slH) > 0) rows.push({ label: "Overall depth h", value: `${b.slH} ${b.slHUnit === "m" ? "m" : "mm"}` });
      if (solveFor === "check") rows.push({ label: "Provided steel A_s,prov", value: `${b.slAsProv ?? b.barsText ?? "?"} mm²/m` });
      const nEd = Number(b.slNEd);
      const bc = Number(b.slBc);
      if (nEd > 0 && bc > 0) {
        rows.push({ label: "Column load N_Ed (punching)", value: `${b.slNEd} ${b.slNEdUnit === "N" ? "N" : "kN"}` });
        rows.push({ label: "Column b_c × h_c", value: `${b.slBc} × ${b.slHc ?? b.slBc} mm` });
      }
      rows.push({ label: b.slCode === "ACI" ? "Concrete strength f′_c" : b.slCode === "BS8110" ? "Concrete strength f_cu" : "Concrete strength f_ck", value: `${b.fck ?? "?"} MPa` });
      rows.push({ label: b.slCode === "EC2" ? "Steel strength f_yk" : "Steel strength f_y", value: `${b.fyk ?? "?"} MPa` });
      return rows;
    },
  },
  "struct.rc_slab_two_way": {
    engineKey: "struct.rc_slab_two_way",
    domain: "structural",
    fallback: RC_SLAB_TWO_WAY_EXAMPLE,
    defaultStandard: RC_SLAB_TWO_WAY_EXAMPLE.provenance.standard,
    standardFor: () => "BS 8110-1:1997, §3.5.3",
    buildInputs: (b) => {
      const lx = Number(b.twLx);
      const ly = Number(b.twLy);
      const fck = Number(b.fck);
      const fyk = Number(b.fyk);
      const buildup = buildLoadBuildup(b, "none");
      const dFrom = buildEffectiveDepth(b);
      const wEd = Number(b.twWEd);
      const depth = Number(b.twD ?? b.d);
      // Spans + materials are always required; the load comes from the
      // build-up OR a direct w_Ed OR the four moments given directly (all
      // four together, 0 allowed); the depth from d_from OR a direct d.
      if (!(lx > 0 && ly > 0 && fck > 0 && fyk > 0)) return null;
      const moments =
        b.twMSxSup != null && b.twMSxSpan != null && b.twMSySup != null && b.twMSySpan != null &&
        Number(b.twMSxSup) >= 0 && Number(b.twMSxSpan) >= 0 && Number(b.twMSySup) >= 0 && Number(b.twMSySpan) >= 0
          ? {
              M_sx_sup: Number(b.twMSxSup),
              M_sx_span: Number(b.twMSxSpan),
              M_sy_sup: Number(b.twMSySup),
              M_sy_span: Number(b.twMSySpan),
            }
          : null;
      if (!(buildup || wEd > 0 || moments)) return null;
      if (!(dFrom || depth > 0)) return null;
      const edge =
        b.twEdge === "simply_supported"
          ? "simply_supported"
          : b.twEdge === "one_short_edge_discontinuous"
            ? "one_short_edge_discontinuous"
            : b.twEdge === "one_long_edge_discontinuous"
              ? "one_long_edge_discontinuous"
              : b.twEdge === "two_adjacent_edges_discontinuous"
                ? "two_adjacent_edges_discontinuous"
                : b.twEdge === "two_short_edges_discontinuous"
                  ? "two_short_edges_discontinuous"
                  : b.twEdge === "two_long_edges_discontinuous"
                    ? "two_long_edges_discontinuous"
                    : b.twEdge === "three_edges_discontinuous_one_long_continuous"
                      ? "three_edges_discontinuous_one_long_continuous"
                      : b.twEdge === "three_edges_discontinuous_one_short_continuous"
                        ? "three_edges_discontinuous_one_short_continuous"
                        : b.twEdge === "four_edges_discontinuous"
                          ? "four_edges_discontinuous"
                          : b.twEdge === "interior"
                            ? "interior"
                            : null;
      if (edge === null) return null;
      const inputs: Record<string, unknown> = { edge_condition: edge, lx, ly, fcu: fck, fy: fyk };
      // H13 — unit fields (only sent when non-default).
      if (b.twLxUnit === "m") inputs.lx_unit = "m";
      if (b.twLyUnit === "m") inputs.ly_unit = "m";
      if (b.twWEdUnit === "N/m²") inputs.w_Ed_unit = "N/m²";
      if (b.twMSxSupUnit === "N·m/m") inputs.M_sx_sup_unit = "N·m/m";
      if (b.twMSxSpanUnit === "N·m/m") inputs.M_sx_span_unit = "N·m/m";
      if (b.twMSySupUnit === "N·m/m") inputs.M_sy_sup_unit = "N·m/m";
      if (b.twMSySpanUnit === "N·m/m") inputs.M_sy_span_unit = "N·m/m";
      if (b.twDUnit === "m") inputs.d_unit = "m";
      if (b.twDyUnit === "m") inputs.dy_unit = "m";
      if (b.twHUnit === "m") inputs.h_unit = "m";
      if (b.twFcuUnit === "kPa") inputs.fcu_unit = "kPa";
      if (b.twFyUnit === "kPa") inputs.fy_unit = "kPa";
      if (buildup) inputs.load_buildup = buildup;
      else if (moments) Object.assign(inputs, moments);
      else inputs.w_Ed = wEd;
      if (dFrom) inputs.d_from = dFrom;
      else inputs.d = depth;

      // Inner-layer depth for the long-span steel; defaults to d (the
      // engine applies the same default when dy is omitted).
      if (b.twDy != null && Number(b.twDy) > 0) inputs.dy = Number(b.twDy);

      // Overall depth enables the BS 8110 Table 3.25 gross-area minimum.
      if (b.twH != null && Number(b.twH) > 0) inputs.h = Number(b.twH);
      return inputs;
    },
    inputsSummary: (b) => {
      const edge =
        b.twEdge === "simply_supported"
          ? "Simply supported (Table 3.13)"
          : b.twEdge === "one_short_edge_discontinuous"
            ? "One short edge discontinuous"
            : b.twEdge === "one_long_edge_discontinuous"
              ? "One long edge discontinuous"
              : b.twEdge === "two_adjacent_edges_discontinuous"
                ? "Two adjacent edges discontinuous"
                : b.twEdge === "two_short_edges_discontinuous"
                  ? "Two short edges discontinuous"
                  : b.twEdge === "two_long_edges_discontinuous"
                    ? "Two long edges discontinuous"
                    : b.twEdge === "three_edges_discontinuous_one_long_continuous"
                      ? "Three edges discontinuous (one long edge continuous)"
                      : b.twEdge === "three_edges_discontinuous_one_short_continuous"
                        ? "Three edges discontinuous (one short edge continuous)"
                        : b.twEdge === "four_edges_discontinuous"
                          ? "Four edges discontinuous"
                          : "Interior panel — four edges continuous";
      const rows: { label: string; value: string }[] = [
        { label: "Design code", value: "BS 8110" },
        { label: "Edge condition", value: edge },
        { label: "Short span l_x", value: `${b.twLx ?? "?"} mm` },
        { label: "Long span l_y", value: `${b.twLy ?? "?"} mm` },
        ...(buildLoadBuildup(b, "none")
          ? []
          : b.twMSxSup != null && b.twMSxSpan != null && b.twMSySup != null && b.twMSySpan != null
            ? [{ label: "Moments M_sx,sup / M_sx,span / M_sy,sup / M_sy,span", value: `${b.twMSxSup} / ${b.twMSxSpan} / ${b.twMSySup} / ${b.twMSySpan} kN·m/m` }]
            : [{ label: "Total design load w_Ed", value: `${b.twWEd ?? "?"} ${b.twWEdUnit === "N/m²" ? "N/m²" : "kN/m²"}` }]),
        ...(buildEffectiveDepth(b) ? [] : [{ label: "Effective depth d", value: `${b.twD ?? b.d ?? "?"} ${b.twDUnit === "m" ? "m" : "mm"}` }]),
        ...derivationSummaryRows(b),
      ];
      if (b.twDy != null && Number(b.twDy) > 0) rows.push({ label: "Inner-layer depth d_y", value: `${b.twDy} ${b.twDyUnit === "m" ? "m" : "mm"}` });
      if (b.twH != null && Number(b.twH) > 0) rows.push({ label: "Overall depth h", value: `${b.twH} ${b.twHUnit === "m" ? "m" : "mm"}` });
      rows.push({ label: "Concrete strength f_cu", value: `${b.fck ?? "?"} ${b.twFcuUnit === "kPa" ? "kPa" : "MPa"}` });
      rows.push({ label: "Steel strength f_y", value: `${b.fyk ?? "?"} ${b.twFyUnit === "kPa" ? "kPa" : "MPa"}` });
      return rows;
    },
  },
  "struct.rc_slab_ddm": {
    engineKey: "struct.rc_slab_ddm",
    domain: "structural",
    fallback: RC_SLAB_DDM_EXAMPLE,
    defaultStandard: RC_SLAB_DDM_EXAMPLE.provenance.standard,
    standardFor: () => "ACI 318-19, §8.10",
    buildInputs: (b) => {
      const l1 = Number(b.ddmL1);
      const l2 = Number(b.ddmL2);
      const c1 = Number(b.ddmC1);
      const c2 = Number(b.ddmC2);
      const h = Number(b.ddmH);
      const fc = Number(b.fck);
      const fy = Number(b.fyk);
      const buildup = buildLoadBuildup(b, "none");
      const dFrom = buildEffectiveDepth(b);
      const qu = Number(b.ddmQu);
      const depth = Number(b.ddmDepth ?? b.d);
      // Geometry + section + materials are always required; the load comes
      // from the build-up (which also derives D and L) OR a direct q_u —
      // D and L are optional with a direct q_u (the §8.10.2.6 L/D ≤ 2 limit
      // is then not checked, stated as a limitation), but must come as a
      // pair when given at all. Spans default to 3 in the engine when omitted.
      if (!(l1 > 0 && l2 > 0 && c1 > 0 && c2 > 0 && h > 0 && fc > 0 && fy > 0)) return null;
      if (!(dFrom || depth > 0)) return null;
      const hasD = b.ddmD != null && Number(b.ddmD) >= 0;
      const hasL = b.ddmL != null && Number(b.ddmL) >= 0;
      if (buildup) {
        // D and L are derived from the components — do not send direct ones.
      } else if (!(qu > 0)) {
        return null;
      } else if (hasD !== hasL) {
        return null; // D and L come as a pair or not at all
      }
      const inputs: Record<string, unknown> = { l1, l2, c1, c2, h, fc, fy };
      // H13 — unit fields (only sent when non-default).
      if (b.ddmL1Unit === "m") inputs.l1_unit = "m";
      if (b.ddmL2Unit === "m") inputs.l2_unit = "m";
      if (b.ddmC1Unit === "m") inputs.c1_unit = "m";
      if (b.ddmC2Unit === "m") inputs.c2_unit = "m";
      if (b.ddmQuUnit === "N/m²") inputs.qu_unit = "N/m²";
      if (b.ddmDeadUnit === "N/m²") inputs.D_unit = "N/m²";
      if (b.ddmLiveUnit === "N/m²") inputs.L_unit = "N/m²";
      if (b.ddmHUnit === "m") inputs.h_unit = "m";
      if (b.ddmDUnit === "m") inputs.d_unit = "m";
      if (b.ddmFcUnit === "kPa") inputs.fc_unit = "kPa";
      if (b.ddmFyUnit === "kPa") inputs.fy_unit = "kPa";
      if (buildup) inputs.load_buildup = buildup;
      else {
        inputs.qu = qu;
        if (hasD && hasL) {
          inputs.D = Number(b.ddmD);
          inputs.L = Number(b.ddmL);
        }
      }
      if (dFrom) inputs.d_from = dFrom;
      else inputs.d = depth;
      if (b.ddmSpans1 != null && Number(b.ddmSpans1) > 0) inputs.spans_1 = Number(b.ddmSpans1);
      if (b.ddmSpans2 != null && Number(b.ddmSpans2) > 0) inputs.spans_2 = Number(b.ddmSpans2);
      return inputs;
    },
    inputsSummary: (b) => {
      const rows: { label: string; value: string }[] = [
        { label: "Design code", value: "ACI 318-19" },
        { label: "Method", value: "Direct Design Method (§8.10) — flat plate, no beams" },
        { label: "Span l_1 (direction of the moments)", value: `${b.ddmL1 ?? "?"} mm` },
        { label: "Span l_2 (design-strip width)", value: `${b.ddmL2 ?? "?"} mm` },
        { label: "Column dimensions c_1 × c_2", value: `${b.ddmC1 ?? "?"} × ${b.ddmC2 ?? "?"} mm` },
        ...(buildLoadBuildup(b, "none")
          ? []
          : [
              { label: "Total factored load q_u", value: `${b.ddmQu ?? "?"} ${b.ddmQuUnit === "N/m²" ? "N/m²" : "kN/m²"}` },
              ...(b.ddmD != null && b.ddmL != null
                ? [
                    { label: "Unfactored dead load D", value: `${b.ddmD} ${b.ddmDeadUnit === "N/m²" ? "N/m²" : "kN/m²"}` },
                    { label: "Unfactored live load L", value: `${b.ddmL} ${b.ddmLiveUnit === "N/m²" ? "N/m²" : "kN/m²"}` },
                  ]
                : []),
            ]),
        { label: "Continuous spans (l_1 × l_2)", value: `${b.ddmSpans1 ?? 3} × ${b.ddmSpans2 ?? 3}` },
        { label: "Overall thickness h", value: `${b.ddmH ?? "?"} mm` },
        { label: "Effective depth d", value: buildEffectiveDepth(b) ? "derived from h / cover / Ø (see below)" : `${b.ddmDepth ?? b.d ?? "?"} ${b.ddmDUnit === "m" ? "m" : "mm"}` },
        ...derivationSummaryRows(b),
        { label: "Concrete strength f′_c", value: `${b.fck ?? "?"} MPa` },
        { label: "Steel strength f_y", value: `${b.fyk ?? "?"} MPa` },
      ];
      return rows;
    },
  },
  "struct.steel_beam": {
    engineKey: "struct.steel_beam",
    domain: "structural",
    fallback: STEEL_BEAM_EXAMPLE,
    defaultStandard: STEEL_BEAM_EXAMPLE.provenance.standard,
    fallbackFor: (inputs) =>
      inputs?.code === "AISC"
        ? STEEL_BEAM_AISC_EXAMPLE
        : inputs?.code === "EC3"
          ? STEEL_BEAM_EC3_EXAMPLE
          : STEEL_BEAM_EXAMPLE,
    standardFor: (inputs) =>
      inputs?.code === "AISC"
        ? "AISC 360, Ch. F/G"
        : inputs?.code === "EC3"
          ? "BS EN 1993-1-1:2005, §§6.2/6.3.2"
          : "BS 5950-1:2000, §4.2/§4.3.6",
    buildInputs: (b) => {
      const span = Number(b.sbL);
      const fy = Number(b.sbFy);
      const buildup = buildLoadBuildup(b, "none");
      const wEd = Number(b.sbWEd);
      const mEd = Number(b.sbMEd);
      // Span + steel strength are always required; the load comes from the
      // build-up OR a direct w_Ed — or, in design mode only, a direct M_Ed
      // (no shear demand and no deflection check unless the load is also given).
      if (!(span > 0 && fy > 0)) return null;
      const code = b.sbCode === "AISC" ? "AISC" : b.sbCode === "EC3" ? "EC3" : "BS5950";
      const solveFor = b.sbSolveFor === "design" ? "design" : "check";
      if (solveFor === "design") {
        if (!(buildup || wEd > 0 || mEd > 0)) return null;
      } else if (!(buildup || wEd > 0)) {
        return null;
      }
      const support =
        b.sbSupport === "one_end_continuous"
          ? "one_end_continuous"
          : b.sbSupport === "both_ends_continuous"
            ? "both_ends_continuous"
            : b.sbSupport === "cantilever"
              ? "cantilever"
              : "simply_supported";
      const inputs: Record<string, unknown> = { code, solve_for: solveFor, support, L: span, fy };
      // H13 — unit fields (only sent when non-default).
      if (b.sbLengthUnit === "m") inputs.length_unit = "m";
      if (b.sbMomentUnit === "N·m") inputs.moment_unit = "N·m";
      if (b.sbUdlUnit === "N/m") inputs.udl_unit = "N/m";
      if (b.sbStressUnit === "kPa") inputs.stress_unit = "kPa";
      if (buildup) inputs.load_buildup = buildup;
      else if (solveFor === "design" && mEd > 0) inputs.M_Ed = mEd;
      else inputs.w_Ed = wEd;

      // Unrestrained length defaults to the span (the engine does the same).
      if (b.sbLb != null && Number(b.sbLb) > 0) inputs.L_b = Number(b.sbLb);
      // Service load enables the deflection check and I_req; omit to skip it.
      if (b.sbWSLS != null && Number(b.sbWSLS) > 0) inputs.w_SLS = Number(b.sbWSLS);

      // Check mode needs the section — by designation OR the explicit
      // properties; design mode must NOT be given either — the engine
      // sizes the section from S_req.
      if (solveFor === "check") {
        const designation = typeof b.sectionDesignation === "string" ? b.sectionDesignation.trim() : "";
        if (designation) {
          inputs.section = designation;
        } else {
          const section = {
            D: Number(b.sbD),
            bf: Number(b.sbBf),
            tf: Number(b.sbTf),
            tw: Number(b.sbTw),
            A: Number(b.sbA),
            Ix: Number(b.sbIx),
            Iy: Number(b.sbIy),
            Zx: Number(b.sbZx),
            Sx: Number(b.sbSx),
            ry: Number(b.sbRy),
          };
          if (!Object.values(section).every((v) => v > 0)) return null;
          Object.assign(inputs, section);
          if (b.sbR != null && Number(b.sbR) > 0) inputs.r = Number(b.sbR);
          if (b.sbJ != null && Number(b.sbJ) > 0) inputs.J = Number(b.sbJ);
          if (b.sbCw != null && Number(b.sbCw) > 0) inputs.Cw = Number(b.sbCw);
        }
      }

      // Only override the per-code E default when given.
      if (b.sbE != null && Number(b.sbE) > 0) inputs.E = Number(b.sbE);
      // EC3 partial factors only (the engine defaults are the recommended 1.0).
      if (code === "EC3") {
        if (b.sbGammaM0 != null && Number(b.sbGammaM0) > 0) inputs.gamma_M0 = Number(b.sbGammaM0);
        if (b.sbGammaM1 != null && Number(b.sbGammaM1) > 0) inputs.gamma_M1 = Number(b.sbGammaM1);
      }
      if (b.sbDeflLimit != null && Number(b.sbDeflLimit) > 0) inputs.defl_limit = Number(b.sbDeflLimit);
      if (b.sbRestrained === true) inputs.restrained = true;
      if (b.sbLEFactor != null && Number(b.sbLEFactor) > 0) inputs.LE_factor = Number(b.sbLEFactor);
      // BS 5950 shear-buckling gate (§4.2.3): 70ε rolled, 62ε welded.
      // The engine defaults to rolled; only send when the user chose.
      if (code === "BS5950" && b.sbSectionType) inputs.section_type = b.sbSectionType;
      return inputs;
    },
    inputsSummary: (b) => {
      const code = b.sbCode === "AISC" ? "AISC 360" : b.sbCode === "EC3" ? "EC3" : "BS 5950-1";
      const solveFor = b.sbSolveFor === "design" ? "design" : "check";
      const support =
        b.sbSupport === "one_end_continuous"
          ? "one end continuous"
          : b.sbSupport === "both_ends_continuous"
            ? "both ends continuous"
            : b.sbSupport === "cantilever"
              ? "cantilever"
              : "simply supported";
      const rows: { label: string; value: string }[] = [
        { label: "Design code", value: code },
        { label: "Mode", value: solveFor === "check" ? "check a given section" : "design (required section)" },
        { label: "Support condition", value: support },
        { label: "Span L", value: `${b.sbL ?? "?"} ${b.sbLengthUnit === "m" ? "m" : "mm"}` },
      ];
      if (b.sbLb != null && Number(b.sbLb) > 0) rows.push({ label: "Unrestrained length L_b", value: `${b.sbLb} ${b.sbLengthUnit === "m" ? "m" : "mm"}` });
      if (!buildLoadBuildup(b, "none")) {
        if (solveFor === "design" && b.sbMEd != null && Number(b.sbMEd) > 0) {
          rows.push({ label: "Design moment M_Ed", value: `${b.sbMEd} ${b.sbMomentUnit === "N·m" ? "N·m" : "kN·m"}` });
        } else {
          rows.push({ label: "Total design load w_Ed", value: `${b.sbWEd ?? "?"} ${b.sbUdlUnit === "N/m" ? "N/m" : "kN/m"}` });
        }
      }
      rows.push(...derivationSummaryRows(b));
      if (b.sbWSLS != null && Number(b.sbWSLS) > 0) rows.push({ label: "Service load w_SLS", value: `${b.sbWSLS} ${b.sbUdlUnit === "N/m" ? "N/m" : "kN/m"}` });
      if (solveFor === "check" && !b.sectionDesignation) {
        rows.push({ label: "Section", value: `${b.sbD ?? "?"} × ${b.sbBf ?? "?"} mm, t_f ${b.sbTf ?? "?"}, t_w ${b.sbTw ?? "?"}` });
        rows.push({ label: "Plastic modulus S_x", value: `${b.sbSx ?? "?"} mm³` });
        rows.push({ label: "Second moment I_x", value: `${b.sbIx ?? "?"} mm⁴` });
      }
      rows.push({ label: code === "AISC 360" ? "Steel strength F_y" : code === "EC3" ? "Steel strength f_y" : "Steel strength p_y", value: `${b.sbFy ?? "?"} MPa` });
      if (code === "BS 5950-1" && b.sbSectionType) {
        rows.push({
          label: "Section type",
          value: b.sbSectionType === "welded" ? "welded (shear-buckling gate 62ε)" : "rolled (shear-buckling gate 70ε)",
        });
      }
      if (b.sbDeflLimit != null && Number(b.sbDeflLimit) > 0) rows.push({ label: "Deflection limit", value: `L/${b.sbDeflLimit}` });
      if (b.sbRestrained === true) rows.push({ label: "Lateral restraint", value: "compression flange fully restrained (LTB skipped)" });
      return rows;
    },
  },
  "struct.steel_tension": {
    engineKey: "struct.steel_tension",
    domain: "structural",
    fallback: STEEL_TENSION_EXAMPLE,
    defaultStandard: STEEL_TENSION_EXAMPLE.provenance.standard,
    fallbackFor: (inputs) =>
      inputs?.code === "AISC"
        ? STEEL_TENSION_AISC_EXAMPLE
        : inputs?.code === "BS5950"
          ? STEEL_TENSION_BS5950_EXAMPLE
          : STEEL_TENSION_EXAMPLE,
    standardFor: (inputs) =>
      inputs?.code === "AISC"
        ? "AISC 360, Ch. D"
        : inputs?.code === "BS5950"
          ? "BS 5950-1:2000, §4.6"
          : "BS EN 1993-1-1:2005, §6.2.3",
    buildInputs: (b) => {
      const width = Number(b.tnB);
      const thick = Number(b.tnT);
      const fy = Number(b.tnFy);
      const fu = Number(b.tnFu);
      // Bar size + both strengths are always required.
      if (!(width > 0 && thick > 0 && fy > 0 && fu > 0)) return null;
      const code = b.tnCode === "AISC" ? "AISC" : b.tnCode === "BS5950" ? "BS5950" : "EC3";
      const holes = Math.max(0, Math.floor(Number(b.tnHoles ?? 0)));
      const d0 = Number(b.tnD0);
      // Holed bars need a hole diameter.
      if (holes > 0 && !(d0 > 0)) return null;
      const inputs: Record<string, unknown> = { code, b: width, t: thick, fy, fu, n_holes: holes };
      // H13 — unit fields (only sent when non-default).
      if (b.tnLengthUnit === "m") inputs.length_unit = "m";
      if (b.tnStressUnit === "kPa") inputs.stress_unit = "kPa";
      if (holes > 0) inputs.d0 = d0;
      // EC3 partial factors only (the engine defaults are the recommended 1.0 / 1.25).
      if (code === "EC3") {
        if (b.tnGammaM0 != null && Number(b.tnGammaM0) > 0) inputs.gamma_M0 = Number(b.tnGammaM0);
        if (b.tnGammaM2 != null && Number(b.tnGammaM2) > 0) inputs.gamma_M2 = Number(b.tnGammaM2);
      }
      // AISC shear-lag factor only (omit for the plate default 1.0).
      if (code === "AISC" && b.tnU != null && Number(b.tnU) > 0) inputs.U = Number(b.tnU);
      return inputs;
    },
    inputsSummary: (b) => {
      const code = b.tnCode === "AISC" ? "AISC 360" : b.tnCode === "BS5950" ? "BS 5950-1" : "EC3";
      const holes = Math.max(0, Math.floor(Number(b.tnHoles ?? 0)));
      const rows: { label: string; value: string }[] = [
        { label: "Design code", value: code },
        { label: "Bar", value: `${b.tnB ?? "?"} × ${b.tnT ?? "?"} mm` },
        { label: code === "AISC 360" ? "Yield strength F_y" : code === "BS 5950-1" ? "Yield strength p_y" : "Yield strength f_y", value: `${b.tnFy ?? "?"} MPa` },
        { label: code === "AISC 360" ? "Ultimate strength F_u" : "Ultimate strength f_u", value: `${b.tnFu ?? "?"} MPa` },
      ];
      rows.push(
        holes > 0
          ? { label: "Holes across the section", value: `${holes} × ⌀${b.tnD0 ?? "?"} ${b.tnLengthUnit === "m" ? "m" : "mm"}` }
          : { label: "Holes across the section", value: "none" },
      );
      return rows;
    },
  },
  "struct.steel_bolted_connection": {
    engineKey: "struct.steel_bolted_connection",
    domain: "structural",
    fallback: STEEL_CONNECTION_EXAMPLE,
    defaultStandard: STEEL_CONNECTION_EXAMPLE.provenance.standard,
    fallbackFor: (inputs) =>
      inputs?.code === "AISC"
        ? STEEL_CONNECTION_AISC_EXAMPLE
        : inputs?.code === "BS5950"
          ? STEEL_CONNECTION_BS5950_EXAMPLE
          : STEEL_CONNECTION_EXAMPLE,
    standardFor: (inputs) =>
      inputs?.code === "AISC"
        ? "AISC 360, Ch. J"
        : inputs?.code === "BS5950"
          ? "BS 5950-1:2000, §6.3"
          : "BS EN 1993-1-8:2005, §3.6",
    buildInputs: (b) => {
      const n = Math.floor(Number(b.cnBolts));
      const d = Number(b.cnD);
      const d0 = Number(b.cnD0);
      const t = Number(b.cnT);
      const width = Number(b.cnB);
      const e1 = Number(b.cnE1);
      const e2 = Number(b.cnE2);
      const p1 = Number(b.cnP1);
      const fu = Number(b.cnFu);
      // Bolt count, sizes, plate and geometry are always required, and the
      // geometry must leave a gauge and clear the holes.
      if (!(n >= 1 && d > 0 && d0 > d && t > 0 && width > 0 && e1 > d0 / 2 && 2 * e2 < width && p1 > d0 && fu > 0)) return null;
      const code = b.cnCode === "AISC" ? "AISC" : b.cnCode === "BS5950" ? "BS5950" : "EC3";
      const threads = b.cnThreadsInPlane === false ? false : true;
      const inputs: Record<string, unknown> = {
        code,
        n_bolts: n,
        n_shear_planes: b.cnPlanes === 2 ? 2 : 1,
        d,
        d0,
        threads_in_plane: threads,
        fu,
        t,
        b: width,
        e1,
        e2,
        p1,
      };
      // H13 — unit fields (only sent when non-default).
      if (b.cnLengthUnit === "m") inputs.length_unit = "m";
      if (b.cnStressUnit === "kPa") inputs.stress_unit = "kPa";
      if (b.cnForceUnit === "N") inputs.force_unit = "N";
      // EC3 / BS 5950 shear needs the bolt strength and, with the threads
      // in the plane, the stress area; AISC reads both from the bolt type.
      if (code !== "AISC") {
        const fub = Number(b.cnFub);
        if (!(fub > 0)) return null;
        inputs.f_ub = fub;
        if (threads) {
          const as = Number(b.cnAs);
          if (!(as > 0)) return null;
          inputs.A_s = as;
        }
        if (b.cnGrade) inputs.bolt_grade = b.cnGrade;
      } else {
        inputs.bolt_type = b.cnBoltType === "A490" ? "A490" : "A325";
      }
      // BS 5950 bearing needs the plate grade.
      if (code === "BS5950") {
        const plateFy = Number(b.cnPlateFy);
        if (!(plateFy > 0)) return null;
        inputs.plate_fy = plateFy;
        if (b.cnPs != null && Number(b.cnPs) > 0) inputs.p_s = Number(b.cnPs);
      }
      // EC3 partial factor only (the engine default is the recommended 1.25).
      if (code === "EC3" && b.cnGammaM2 != null && Number(b.cnGammaM2) > 0) inputs.gamma_M2 = Number(b.cnGammaM2);
      // The member check is added only when a member resistance is given —
      // directly, or carried forward from the steel-tension run.
      const upstream = buildUpstream(b);
      if (upstream) inputs.upstream = upstream;
      else if (b.cnMemberKn != null && Number(b.cnMemberKn) > 0) inputs.member_resistance_kn = Number(b.cnMemberKn);
      return inputs;
    },
    inputsSummary: (b) => {
      const code = b.cnCode === "AISC" ? "AISC 360" : b.cnCode === "BS5950" ? "BS 5950-1" : "EC3";
      const rows: { label: string; value: string }[] = [
        { label: "Design code", value: code },
        {
          label: "Bolts",
          value:
            code === "AISC 360"
              ? `${b.cnBolts ?? "?"} × M${b.cnD ?? "?"} ${b.cnBoltType === "A490" ? "A490" : "A325"}`
              : `${b.cnBolts ?? "?"} × M${b.cnD ?? "?"} grade ${b.cnGrade ?? "8.8"}`,
        },
        { label: "Shear planes per bolt", value: `${b.cnPlanes === 2 ? 2 : 1}` },
        { label: "Hole diameter d_0", value: `${b.cnD0 ?? "?"} mm` },
        { label: "Plate", value: `${b.cnB ?? "?"} × ${b.cnT ?? "?"} mm, ${code === "AISC 360" ? "F_u" : "f_u"} ${b.cnFu ?? "?"} MPa` },
        { label: "Geometry", value: `e_1 ${b.cnE1 ?? "?"} mm, e_2 ${b.cnE2 ?? "?"} mm, p_1 ${b.cnP1 ?? "?"} mm` },
      ];
      const up = buildUpstream(b);
      if (up)
        rows.push({ label: "Carried forward", value: `${up.label ?? up.output_key} = ${up.value} ${up.unit} (from ${up.module_key})` });
      else if (b.cnMemberKn != null && Number(b.cnMemberKn) > 0)
        rows.push({ label: "Member tension resistance", value: `${b.cnMemberKn} ${b.cnForceUnit === "N" ? "N" : "kN"}` });
      return rows;
    },
  },
  "struct.rc_beam_shear": {
    engineKey: "struct.rc_beam_shear",
    domain: "structural",
    fallback: RC_BEAM_SHEAR_EXAMPLE,
    defaultStandard: RC_BEAM_SHEAR_EXAMPLE.provenance.standard,
    fallbackFor: (inputs) =>
      inputs?.code === "ACI"
        ? inputs?.solve_for === "capacity"
          ? RC_BEAM_SHEAR_ACI_CAPACITY_EXAMPLE
          : RC_BEAM_SHEAR_ACI_EXAMPLE
        : inputs?.code === "BS8110"
          ? inputs?.solve_for === "capacity"
            ? RC_BEAM_SHEAR_BS8110_CAPACITY_EXAMPLE
            : RC_BEAM_SHEAR_BS8110_EXAMPLE
          : inputs?.solve_for === "capacity"
            ? RC_BEAM_SHEAR_CAPACITY_EXAMPLE
            : RC_BEAM_SHEAR_EXAMPLE,
    standardFor: (inputs) =>
      inputs?.code === "ACI"
        ? "ACI 318-19, §22.5"
        : inputs?.code === "BS8110"
          ? "BS 8110-1:1997, §3.4.5"
          : RC_BEAM_SHEAR_EXAMPLE.provenance.standard,
    buildInputs: (b) => {
      const fck = Number(b.fck);
      const fyk = Number(b.fyk);
      const dFrom = buildEffectiveDepth(b);
      const depth = Number(b.rsD ?? b.d);
      // Materials are always required; the depth comes from d_from OR a direct d.
      if (!(fck > 0 && fyk > 0)) return null;
      if (!(dFrom || depth > 0)) return null;
      const code = b.rsCode === "ACI" ? "ACI" : b.rsCode === "BS8110" ? "BS8110" : "EC2";
      const shape = b.rsShape === "T" || b.rsShape === "L" ? b.rsShape : "rectangular";
      const solveFor = b.rsSolveFor === "links" ? "links" : "capacity";
      const inputs: Record<string, unknown> = { code, shape, solve_for: solveFor, fck, fyk };
      // H13 — unit fields (only sent when non-default).
      if (b.rsBUnit === "m") inputs.b_unit = "m";
      if (b.rsDUnit === "m") inputs.d_unit = "m";
      if (b.rsBwUnit === "m") inputs.bw_unit = "m";
      if (b.rsSUnit === "m") inputs.s_unit = "m";
      if (b.rsVEdUnit === "N") inputs.V_Ed_unit = "N";
      if (b.rsNEdUnit === "N") inputs.N_Ed_unit = "N";
      if (b.rsFckUnit === "kPa") inputs.fck_unit = "kPa";
      if (b.rsFykUnit === "kPa") inputs.fyk_unit = "kPa";
      if (dFrom) inputs.d_from = dFrom;
      else inputs.d = depth;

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
        const bars = buildBars(b);
        const asw = Number(b.rsAsw);
        const s = Number(b.rsS);
        if (bars) inputs.links_bars = bars;
        else if (asw > 0 && s > 0) {
          inputs.Asw = asw;
          inputs.s = s;
        } else return null;
        if (code === "EC2" && b.rsTheta != null && Number(b.rsTheta) > 0) inputs.theta_deg = Number(b.rsTheta);
      } else {
        const buildup = buildLoadBuildup(b, "shear");
        const spanLoad = buildSpanLoad(b, "shear");
        const ved = Number(b.rsVEd);
        if (buildup) inputs.load_buildup = buildup;
        else if (spanLoad) inputs.span_load = spanLoad;
        else if (ved > 0) inputs.V_Ed = ved;
        else return null;
      }

      // Optional EC2 concrete-alone check (needs longitudinal steel) + axial force.
      // BS 8110 v_c (Table 3.8) needs the longitudinal steel too — it is
      // required, not optional, on a BS 8110 run (the form enforces it).
      // The longitudinal steel takes its own notation (barsTextAsl): the
      // shared barsText already supplies the links in capacity mode. It may
      // also be carried forward from the flexure design (A_s_req).
      if (code === "EC2" || code === "BS8110") {
        const upstream = buildUpstream(b);
        if (b.rsAsl != null && Number(b.rsAsl) > 0) inputs.Asl = Number(b.rsAsl);
        else if (typeof b.barsTextAsl === "string" && b.barsTextAsl.trim()) inputs.bars = { text: b.barsTextAsl.trim() };
        else if (upstream) inputs.upstream = upstream;
      }
      if (code === "EC2") {
        if (b.rsNEd != null && Number(b.rsNEd) !== 0) inputs.N_Ed = Number(b.rsNEd);
        // Only override EC2 defaults when explicitly supplied.
        if (b.rsGammaC != null && Number(b.rsGammaC) > 0) inputs.gamma_c = Number(b.rsGammaC);
        if (b.rsGammaS != null && Number(b.rsGammaS) > 0) inputs.gamma_s = Number(b.rsGammaS);
        if (b.rsAlphaCc != null && Number(b.rsAlphaCc) > 0) inputs.alpha_cc = normalizeAlphaCc(b.rsAlphaCc);
        if (b.rsAlphaCw != null && Number(b.rsAlphaCw) > 0) inputs.alpha_cw = Number(b.rsAlphaCw);
      }
      return inputs;
    },
    inputsSummary: (b) => {
      const code = b.rsCode === "ACI" ? "ACI 318" : b.rsCode === "BS8110" ? "BS 8110" : "EC2";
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
        rows.push({ label: "Web width b_w", value: `${b.rsBw ?? "?"} ${b.rsBwUnit === "m" ? "m" : "mm"}` });
      } else {
        rows.push({ label: "Section width b", value: `${b.b ?? "?"} ${b.rsBUnit === "m" ? "m" : "mm"}` });
      }
      rows.push({ label: "Effective depth d", value: buildEffectiveDepth(b) ? "derived from h / cover / Ø (see below)" : `${b.rsD ?? b.d ?? "?"} ${b.rsDUnit === "m" ? "m" : "mm"}` });
      rows.push(...derivationSummaryRows(b, "shear"));
      if (solveFor === "links") {
        if (!buildLoadBuildup(b, "shear") && !buildSpanLoad(b, "shear")) rows.push({ label: "Design shear V_Ed", value: `${b.rsVEd ?? "?"} ${b.rsVEdUnit === "N" ? "N" : "kN"}` });
      } else {
        rows.push({ label: "Links A_sw @ s", value: b.barsText ? `${b.barsText} (links)` : `${b.rsAsw ?? "?"} mm² @ ${b.rsS ?? "?"} mm` });
        if (code === "EC2" && b.rsTheta != null && Number(b.rsTheta) > 0) {
          rows.push({ label: "Strut angle θ", value: `${b.rsTheta}°` });
        }
      }
      rows.push({ label: b.rsCode === "ACI" ? "Concrete strength f′_c" : b.rsCode === "BS8110" ? "Concrete strength f_cu" : "Concrete strength f_ck", value: `${b.fck ?? "?"} MPa` });
      rows.push({ label: b.rsCode === "ACI" ? "Stirrup yield f_yt" : b.rsCode === "BS8110" ? "Link yield f_yv" : "Link yield f_ywk", value: `${b.fyk ?? "?"} MPa` });
      // EC2 only: α_cc is a real input to the run (the engine default is 0.85,
      // the UK NA conservative value), so the summary must show the value
      // actually used — otherwise a run with an explicit α_cc reads as the
      // worked example while computing with a different f_cd.
      if (code === "EC2" && b.rsAlphaCc != null && Number(b.rsAlphaCc) > 0) {
        rows.push({ label: "Long-term coefficient α_cc", value: `${normalizeAlphaCc(b.rsAlphaCc)}` });
      }
      if ((code === "EC2" || code === "BS 8110") && b.rsAsl != null && Number(b.rsAsl) > 0) {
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
    // Code + mode: a check run gets the check example's title, never the
    // moment-capacity one. No ACI worked example exists yet, so an ACI run
    // uses the EC2 example for its mode — the EC2 titles stay code-neutral,
    // so an ACI run is never titled with the wrong code. A BS 8110 run gets
    // the authored BS 8110 column example for its mode; a biaxial run gets
    // the BS 8110 §3.8.4.5 biaxial example (the only code with a biaxial mode).
    fallbackFor: (inputs) =>
      inputs?.solve_for === "biaxial"
        ? RC_COLUMN_BS8110_BIAXIAL_EXAMPLE
        : inputs?.code === "BS8110"
          ? inputs?.solve_for === "check"
            ? RC_COLUMN_BS8110_CHECK_EXAMPLE
            : RC_COLUMN_BS8110_EXAMPLE
          : inputs?.solve_for === "check"
            ? RC_COLUMN_CHECK_EXAMPLE
            : RC_COLUMN_EXAMPLE,
    standardFor: (inputs) =>
      inputs?.code === "ACI"
        ? "ACI 318"
        : inputs?.code === "BS8110"
          ? inputs?.solve_for === "biaxial"
            ? "BS 8110-1:1997, §3.8.4.5"
            : "BS 8110-1:1997, §3.8.4"
          : RC_COLUMN_EXAMPLE.provenance.standard,
    buildInputs: (b) => {
      const fck = Number(b.fck);
      const fyk = Number(b.fyk);
      if (!(fck > 0 && fyk > 0)) return null;
      const code = b.rcolCode === "ACI" ? "ACI" : b.rcolCode === "BS8110" ? "BS8110" : "EC2";
      const shape = b.rcolShape === "circular" ? "circular" : "rectangular";
      const solveFor = b.rcolSolveFor === "check" ? "check" : b.rcolSolveFor === "biaxial" ? "biaxial" : "moment";
      const buildup = buildLoadBuildup(b, "none");
      const nEdDirect = Number(b.rcolNEd);
      const tributary = buildTributary(b);
      // The axial demand comes from the component loads, the tributary
      // area, or a direct N_Ed — exactly one.
      if (!buildup && !tributary && !Number.isFinite(nEdDirect)) return null;
      const inputs: Record<string, unknown> = {
        code,
        shape,
        solve_for: solveFor,
        fck,
        fyk,
      };
      // H13 — unit fields (only sent when non-default).
      if (b.rcolBUnit === "m") inputs.b_unit = "m";
      if (b.rcolHUnit === "m") inputs.h_unit = "m";
      if (b.rcolDUnit === "m") inputs.D_unit = "m";
      if (b.rcolCoverUnit === "m") inputs.cover_unit = "m";
      if (b.rcolNEdUnit === "N") inputs.N_Ed_unit = "N";
      if (b.rcolMEdUnit === "N·m") inputs.M_Ed_unit = "N·m";
      if (b.rcolMEdxUnit === "N·m") inputs.M_Edx_unit = "N·m";
      if (b.rcolMEdyUnit === "N·m") inputs.M_Edy_unit = "N·m";
      if (b.rcolFckUnit === "kPa") inputs.fck_unit = "kPa";
      if (b.rcolFykUnit === "kPa") inputs.fyk_unit = "kPa";
      if (buildup) inputs.load_buildup = buildup;
      else if (tributary) inputs.tributary = tributary;
      else inputs.N_Ed = nEdDirect;
      if (b.rcolCover != null && Number(b.rcolCover) > 0) inputs.cover = Number(b.rcolCover);

      // Section geometry + reinforcement per shape. The bar notation
      // replaces the numeric steel on both shapes.
      if (shape === "rectangular") {
        const width = Number(b.rcolB);
        const depth = Number(b.rcolH);
        const bars = buildBars(b);
        const as1 = Number(b.rcolAs1);
        if (!(width > 0 && depth > 0)) return null;
        if (!(bars || as1 > 0)) return null;
        inputs.b = width;
        inputs.h = depth;
        if (bars) inputs.bars = bars;
        else {
          inputs.As1 = as1;
          // Compression-face steel — defaults to As1 (symmetric) when omitted.
          if (b.rcolAs2 != null && Number(b.rcolAs2) >= 0) inputs.As2 = Number(b.rcolAs2);
        }
      } else {
        const D = Number(b.rcolD);
        const bars = buildBars(b);
        const n = Number(b.rcolNBars);
        const asTot = Number(b.rcolAsTotal);
        if (!(D > 0)) return null;
        if (!(bars || (n >= 4 && asTot > 0))) return null;
        inputs.D = D;
        if (bars) inputs.bars = bars;
        else {
          inputs.n_bars = Math.round(n);
          inputs.As_total = asTot;
        }
      }

      // Check mode needs the moment demand.
      if (solveFor === "check") {
        const med = Number(b.rcolMEd);
        if (!(med >= 0)) return null;
        inputs.M_Ed = med;
      }

      // Biaxial mode (BS 8110-1 §3.8.4.5 only — the engine refuses other
      // codes, circular sections and tensile axial load) needs both moments.
      if (solveFor === "biaxial") {
        const mx = Number(b.rcolMx);
        const my = Number(b.rcolMy);
        if (!(mx >= 0 && my >= 0)) return null;
        inputs.M_Edx = mx;
        inputs.M_Edy = my;
      }

      // Only override EC2 defaults when explicitly supplied.
      if (code === "EC2") {
        if (b.alphaCc != null && Number(b.alphaCc) > 0) inputs.alpha_cc = normalizeAlphaCc(b.alphaCc);
        if (b.gammaC != null && Number(b.gammaC) > 0) inputs.gamma_c = Number(b.gammaC);
        if (b.gammaS != null && Number(b.gammaS) > 0) inputs.gamma_s = Number(b.gammaS);
      }
      // BS 8110 max steel (§3.12.6.2) depends on the cast direction.
      if (code === "BS8110") {
        inputs.cast_direction = b.rcolCastDirection === "horizontal" ? "horizontal" : "vertical";
      }
      return inputs;
    },
    inputsSummary: (b) => {
      const code = b.rcolCode === "ACI" ? "ACI 318" : b.rcolCode === "BS8110" ? "BS 8110" : "EC2";
      const shape = b.rcolShape === "circular" ? "circular" : "rectangular";
      const solveFor = b.rcolSolveFor === "check" ? "check" : b.rcolSolveFor === "biaxial" ? "biaxial" : "moment";
      const rows: { label: string; value: string }[] = [
        { label: "Design code", value: code },
        {
          label: "Section / solve for",
          value: `${shape} · ${solveFor === "check" ? "utilisation check" : solveFor === "biaxial" ? "biaxial check (BS 8110 §3.8.4.5)" : "moment capacity at N_Ed"}`,
        },
      ];
      if (shape === "rectangular") {
        rows.push({ label: "Section b × h", value: `${b.rcolB ?? "?"} × ${b.rcolH ?? "?"} mm` });
        rows.push({ label: "Steel per face A_s", value: b.barsText ? `${b.barsText} (bars, split equally per face)` : `${b.rcolAs1 ?? "?"} mm²${b.rcolAs2 != null ? ` / ${b.rcolAs2} mm²` : ""}` });
      } else {
        rows.push({ label: "Diameter D", value: `${b.rcolD ?? "?"} ${b.rcolDUnit === "m" ? "m" : "mm"}` });
        rows.push({ label: "Bars", value: b.barsText ? `${b.barsText}` : `${b.rcolNBars ?? "?"} × total ${b.rcolAsTotal ?? "?"} mm²` });
      }
      rows.push({ label: "Cover to bar centre", value: `${b.rcolCover ?? 40} ${b.rcolCoverUnit === "m" ? "m" : "mm"}` });
      if (b.rcolCode === "BS8110") {
        rows.push({
          label: "Cast direction",
          value: b.rcolCastDirection === "horizontal" ? "Horizontally cast (max 8% A_g)" : "Vertically cast (max 6% A_g)",
        });
      }
      if (!buildLoadBuildup(b, "none") && !buildTributary(b)) rows.push({ label: "Axial demand N_Ed", value: `${b.rcolNEd ?? "?"} ${b.rcolNEdUnit === "N" ? "N" : "kN"}` });
      rows.push(...derivationSummaryRows(b));
      if (solveFor === "check") {
        rows.push({ label: "Moment demand M_Ed", value: `${b.rcolMEd ?? "?"} ${b.rcolMEdUnit === "N·m" ? "N·m" : "kN·m"}` });
      }
      if (solveFor === "biaxial") {
        rows.push({ label: "Moment demand M_Edx", value: `${b.rcolMx ?? "?"} ${b.rcolMEdxUnit === "N·m" ? "N·m" : "kN·m"}` });
        rows.push({ label: "Moment demand M_Edy", value: `${b.rcolMy ?? "?"} ${b.rcolMEdyUnit === "N·m" ? "N·m" : "kN·m"}` });
      }
      rows.push({ label: b.rcolCode === "ACI" ? "Concrete strength f′_c" : b.rcolCode === "BS8110" ? "Concrete strength f_cu" : "Concrete strength f_ck", value: `${b.fck ?? "?"} ${b.rcolFckUnit === "kPa" ? "kPa" : "MPa"}` });
      rows.push({ label: b.rcolCode === "ACI" || b.rcolCode === "BS8110" ? "Steel yield f_y" : "Steel yield f_yk", value: `${b.fyk ?? "?"} MPa` });
      return rows;
    },
  },
  "geotech.bearing_capacity": {
    engineKey: "geotech.bearing_capacity",
    domain: "geotechnical",
    fallback: BEARING_CAPACITY_EXAMPLE,
    defaultStandard: BEARING_CAPACITY_EXAMPLE.provenance.standard,
    buildInputs: (b) => {
      const gamma = Number(b.bcGamma);
      if (!(gamma > 0)) return null;
      const method =
        b.bcMethod === "terzaghi" || b.bcMethod === "ec7" ? b.bcMethod : "meyerhof";
      const shape =
        b.bcShape === "square" || b.bcShape === "circular" || b.bcShape === "rectangular"
          ? b.bcShape
          : "strip";
      const drainage = b.bcDrainage === "undrained" ? "undrained" : "drained";
      const solveFor = b.bcSolveFor === "footing_size" ? "footing_size" : "capacity";

      const c = b.bcC != null && Number(b.bcC) >= 0 ? Number(b.bcC) : 0;
      const phi = b.bcPhi != null && Number(b.bcPhi) >= 0 ? Number(b.bcPhi) : 0;

      // Strength must be meaningful for the drainage condition (mirrors the schema).
      if (drainage === "undrained") {
        if (!(c > 0)) return null;
      } else if (!(phi > 0 || c > 0)) {
        return null;
      }

      const inputs: Record<string, unknown> = {
        method,
        shape,
        drainage,
        solve_for: solveFor,
        gamma,
        c,
        phi: drainage === "undrained" ? 0 : phi,
      };
      if (b.bcDf != null && Number(b.bcDf) >= 0) inputs.Df = Number(b.bcDf);
      // The founding depth may be stated in mm on the exam drawing.
      if (b.bcDfUnit === "mm") inputs.Df_unit = "mm";

      // The chosen question's geometry / load.
      if (solveFor === "capacity") {
        const width = Number(b.bcB);
        if (!(width > 0)) return null;
        inputs.B = width;
        if (shape === "rectangular") {
          const length = Number(b.bcL);
          if (!(length > 0)) return null;
          inputs.L = length;
        }
      } else if (shape === "rectangular") {
        const ratio = b.bcLBRatio != null ? Number(b.bcLBRatio) : NaN;
        const length = b.bcL != null ? Number(b.bcL) : NaN;
        if (ratio >= 1) inputs.LB_ratio = ratio;
        else if (length > 0) inputs.L = length;
        else return null;
      }

      // Load: required for footing_size, optional in capacity mode (utilisation).
      const load = b.bcQ != null ? Number(b.bcQ) : NaN;
      if (solveFor === "footing_size" && !(load > 0)) return null;
      if (load > 0) inputs.Q = load;

      // Water table.
      if (b.bcWaterTableDepth != null && Number(b.bcWaterTableDepth) >= 0) {
        inputs.water_table_depth = Number(b.bcWaterTableDepth);
        if (b.bcGammaSat != null && Number(b.bcGammaSat) > 0) inputs.gamma_sat = Number(b.bcGammaSat);
      }

      // Safety / partial factors — only override defaults when supplied.
      if (method === "ec7") {
        if (b.bcGammaPhi != null && Number(b.bcGammaPhi) >= 1) inputs.gamma_phi = Number(b.bcGammaPhi);
        if (b.bcGammaC != null && Number(b.bcGammaC) >= 1) inputs.gamma_c = Number(b.bcGammaC);
        if (b.bcGammaCu != null && Number(b.bcGammaCu) >= 1) inputs.gamma_cu = Number(b.bcGammaCu);
        if (b.bcGammaRv != null && Number(b.bcGammaRv) >= 1) inputs.gamma_Rv = Number(b.bcGammaRv);
      } else if (b.bcFS != null && Number(b.bcFS) > 1) {
        inputs.FS = Number(b.bcFS);
      }
      if (b.bcAlpha != null && Number(b.bcAlpha) > 0) inputs.load_inclination_deg = Number(b.bcAlpha);

      return inputs;
    },
    inputsSummary: (b) => {
      const methodLabel =
        b.bcMethod === "terzaghi"
          ? "Terzaghi (1943)"
          : b.bcMethod === "ec7"
            ? "Eurocode 7 (BS EN 1997-1)"
            : "Meyerhof (1963)";
      const shape =
        b.bcShape === "square" || b.bcShape === "circular" || b.bcShape === "rectangular"
          ? b.bcShape
          : "strip";
      const drainage = b.bcDrainage === "undrained" ? "undrained (φ = 0)" : "drained (c′, φ′)";
      const solveFor =
        b.bcSolveFor === "footing_size" ? "least footing size for a load" : "bearing capacity of a footing";
      const loadUnit = shape === "strip" ? "kN/m" : "kN";
      const rows: { label: string; value: string }[] = [
        { label: "Method", value: methodLabel },
        { label: "Footing / analysis", value: `${shape} · ${drainage} · ${solveFor}` },
      ];
      if (b.bcSolveFor === "footing_size") {
        rows.push({ label: "Required load Q", value: `${b.bcQ ?? "?"} ${loadUnit}` });
        if (shape === "rectangular") {
          rows.push({
            label: "Aspect ratio",
            value: b.bcLBRatio != null ? `L/B = ${b.bcLBRatio}` : b.bcL != null ? `L = ${b.bcL} m` : "?",
          });
        }
      } else {
        rows.push({ label: shape === "circular" ? "Diameter B" : "Width B", value: `${b.bcB ?? "?"} m` });
        if (shape === "rectangular") rows.push({ label: "Length L", value: `${b.bcL ?? "?"} m` });
        if (b.bcQ != null) rows.push({ label: "Applied load Q", value: `${b.bcQ} ${loadUnit}` });
      }
      rows.push({ label: "Founding depth D_f", value: `${b.bcDf ?? 0} ${b.bcDfUnit === "mm" ? "mm" : "m"}` });
      rows.push({ label: "Unit weight γ", value: `${b.bcGamma ?? "?"} kN/m³` });
      rows.push({
        label: b.bcDrainage === "undrained" ? "Undrained strength c_u" : "Cohesion c′",
        value: `${b.bcC ?? 0} kPa`,
      });
      if (b.bcDrainage !== "undrained") rows.push({ label: "Friction angle φ′", value: `${b.bcPhi ?? 0}°` });
      if (b.bcWaterTableDepth != null) rows.push({ label: "Water-table depth", value: `${b.bcWaterTableDepth} m` });
      if (b.bcMethod === "ec7") {
        rows.push({
          label: "EC7 partial factors",
          value: `γφ=${b.bcGammaPhi ?? 1.25}, γc=${b.bcGammaC ?? 1.25}, γcu=${b.bcGammaCu ?? 1.4}`,
        });
      } else {
        rows.push({ label: "Factor of safety", value: `${b.bcFS ?? 3}` });
      }
      if (b.bcAlpha != null && Number(b.bcAlpha) > 0) rows.push({ label: "Load inclination α", value: `${b.bcAlpha}°` });
      return rows;
    },
  },
  "geotech.settlement": {
    engineKey: "geotech.settlement",
    domain: "geotechnical",
    fallback: SETTLEMENT_EXAMPLE,
    defaultStandard: SETTLEMENT_EXAMPLE.provenance.standard,
    fallbackFor: (inputs) =>
      inputs?.method === "schmertmann"
        ? SETTLEMENT_SCHMERTMANN_EXAMPLE
        : inputs?.Sc_mm != null
          ? SETTLEMENT_TOTAL_EXAMPLE
          : SETTLEMENT_EXAMPLE,
    buildInputs: (b) => {
      const q = Number(b.seQ);
      const qGross = Number(b.seQGross);
      // The pressure comes from the net value OR the gross value (the
      // engine deducts γ·D_f); the consolidation settlement from a direct
      // S_c OR the carried-forward consolidation result.
      if (!((q > 0) || (qGross > 0))) return null;
      const method = b.seMethod === "schmertmann" ? "schmertmann" : "elastic";
      const shape =
        b.seShape === "strip" || b.seShape === "circular" || b.seShape === "rectangular"
          ? b.seShape
          : "square";
      const position =
        b.sePosition === "corner" || b.sePosition === "average" || b.sePosition === "rigid"
          ? b.sePosition
          : "centre";
      const B = Number(b.seB);
      if (!(B > 0)) return null;
      const L = b.seL != null ? Number(b.seL) : null;
      if (shape === "rectangular" && !(L != null && L >= B)) return null;

      const inputs: Record<string, unknown> = {
        method,
        shape,
        position,
        B,
      };
      if (q > 0) inputs.q = q;
      else inputs.q_gross_kpa = qGross;
      if (L != null && L > 0) inputs.L = L;
      if (b.seDf != null && Number(b.seDf) >= 0) inputs.Df = Number(b.seDf);
      if (b.seDfUnit === "mm") inputs.Df_unit = "mm";
      // A gross pressure needs γ to deduct the overburden when D_f > 0.
      const dfVal = b.seDf != null ? Number(b.seDf) : 0;
      if (qGross > 0 && dfVal > 0 && !(Number(b.seGamma) > 0)) return null;
      if (method === "elastic") {
        const Es = Number(b.seEs);
        if (!(Es > 0)) return null;
        inputs.E_s = Es;
        inputs.nu = b.seNu != null && Number(b.seNu) >= 0 && Number(b.seNu) < 0.5 ? Number(b.seNu) : 0.3;
      } else {
        const gamma = Number(b.seGamma);
        if (!(gamma > 0)) return null;
        inputs.gamma = gamma;
        const layers = Array.isArray(b.seLayers)
          ? (b.seLayers as { thickness_m: number; E_MPa: number }[]).filter(
              (ly) => Number(ly.thickness_m) > 0 && Number(ly.E_MPa) > 0,
            )
          : [];
        if (layers.length > 0) {
          inputs.layers = layers.map((ly) => ({
            thickness_m: Number(ly.thickness_m),
            E_MPa: Number(ly.E_MPa),
          }));
        } else {
          const Es = Number(b.seEs);
          if (!(Es > 0)) return null;
          inputs.E_s = Es;
        }
        if (b.seTYears != null && Number(b.seTYears) > 0) inputs.t_years = Number(b.seTYears);
      }
      // The consolidation settlement comes from a direct S_c OR the
      // carried-forward consolidation result — never both.
      const upstream = buildUpstream(b);
      if (upstream) inputs.upstream = upstream;
      else if (b.seScMm != null && Number(b.seScMm) >= 0) inputs.Sc_mm = Number(b.seScMm);
      if (b.seSAllowMm != null && Number(b.seSAllowMm) > 0) inputs.S_allow_mm = Number(b.seSAllowMm);
      return inputs;
    },
    inputsSummary: (b) => {
      const rows: { label: string; value: string }[] = [];
      const method = b.seMethod === "schmertmann" ? "Schmertmann (1970, as modified 1978)" : "Elastic (Boussinesq)";
      rows.push({ label: "Method", value: method });
      const shape =
        b.seShape === "strip" ? "Strip" : b.seShape === "circular" ? "Circular" : b.seShape === "rectangular" ? "Rectangular" : "Square";
      rows.push({ label: "Footing shape", value: shape });
      if (b.seQGross != null && Number(b.seQGross) > 0) {
        rows.push({ label: "Gross pressure q_gross", value: `${b.seQGross} kPa (net Δp = q_gross − γ·D_f)` });
      } else {
        rows.push({ label: "Net applied pressure Δp", value: `${b.seQ ?? "?"} kPa` });
      }
      rows.push({ label: "Footing width B", value: `${b.seB ?? "?"} m` });
      if (b.seL != null) rows.push({ label: "Footing length L", value: `${b.seL} m` });
      rows.push({ label: "Founding depth D_f", value: `${b.seDf ?? 0} ${b.seDfUnit === "mm" ? "mm" : "m"}` });
      if (b.seMethod === "schmertmann") {
        rows.push({ label: "Unit weight γ", value: `${b.seGamma ?? "?"} kN/m³` });
        if (Array.isArray(b.seLayers) && b.seLayers.length > 0) {
          rows.push({
            label: "Layers below the base",
            value: (b.seLayers as { thickness_m: number; E_MPa: number }[])
              .map((ly) => `${ly.thickness_m} m @ ${ly.E_MPa} MPa`)
              .join("; "),
          });
        } else {
          rows.push({ label: "Soil modulus E_s", value: `${b.seEs ?? "?"} MPa` });
        }
        if (b.seTYears != null) rows.push({ label: "Time since loading", value: `${b.seTYears} yr` });
      } else {
        rows.push({ label: "Soil modulus E_s", value: `${b.seEs ?? "?"} MPa` });
        rows.push({ label: "Poisson's ratio ν", value: `${b.seNu ?? 0.3}` });
        rows.push({ label: "Position", value: `${b.sePosition ?? "centre"}` });
      }
      const up = buildUpstream(b);
      if (up) rows.push({ label: "Carried forward", value: `${up.label ?? up.output_key} = ${up.value} ${up.unit} (from ${up.module_key})` });
      else if (b.seScMm != null) rows.push({ label: "Consolidation settlement S_c (supplied)", value: `${b.seScMm} mm` });
      rows.push({ label: "Allowable settlement", value: `${b.seSAllowMm ?? 25} mm` });
      return rows;
    },
  },
  "geotech.pile_capacity": {
    engineKey: "geotech.pile_capacity",
    domain: "geotechnical",
    fallback: PILE_CAPACITY_EXAMPLE,
    defaultStandard: PILE_CAPACITY_EXAMPLE.provenance.standard,
    fallbackFor: (inputs) =>
      inputs?.code === "ACI"
        ? PILE_CAPACITY_ACI_EXAMPLE
        : inputs?.code === "EC7"
          ? PILE_CAPACITY_EC7_EXAMPLE
          : PILE_CAPACITY_EXAMPLE,
    standardFor: (inputs) =>
      inputs?.code === "ACI"
        ? "ACI 318-19, Ch. 13"
        : inputs?.code === "EC7"
          ? "BS EN 1997-1:2004, §7; BS EN 1992-1-1:2004, §6.4"
          : "BS 8004; BS 8110-1:1997, §3.11",
    buildInputs: (b) => {
      const D = Number(b.pcD);
      if (!(D > 0)) return null;
      const code = b.pcCode === "EC7" ? "EC7" : b.pcCode === "ACI" ? "ACI" : "BS8004";
      const solveFor = b.pcSolveFor === "pile_length" ? "pile_length" : "capacity";
      const soil = b.pcSoil === "sand" ? "sand" : "clay";

      // Strength must be meaningful for the soil model (mirrors the schema).
      const cu = b.pcCu != null && Number(b.pcCu) >= 0 ? Number(b.pcCu) : 0;
      const phi = b.pcPhi != null && Number(b.pcPhi) >= 0 ? Number(b.pcPhi) : 0;
      const gammaEff = b.pcGammaEff != null && Number(b.pcGammaEff) >= 0 ? Number(b.pcGammaEff) : 0;
      if (soil === "clay") {
        if (!(cu > 0)) return null;
      } else if (!(phi > 0 && gammaEff > 0)) {
        return null;
      }

      // The chosen question's geometry / load.
      if (solveFor === "capacity") {
        const length = Number(b.pcL);
        if (!(length > 0)) return null;
      } else {
        const load = Number(b.pcQ);
        if (!(load > 0)) return null;
      }

      const inputs: Record<string, unknown> = { code, solve_for: solveFor, soil, D };
      if (b.pcDUnit === "mm") inputs.D_unit = "mm";
      if (solveFor === "capacity") inputs.L = Number(b.pcL);
      const load = b.pcQ != null ? Number(b.pcQ) : NaN;
      if (load > 0) inputs.Q = load;

      if (soil === "clay") {
        inputs.cu = cu;
        if (b.pcCuBase != null && Number(b.pcCuBase) > 0) inputs.cu_base = Number(b.pcCuBase);
        if (b.pcAlpha != null && Number(b.pcAlpha) > 0) inputs.alpha = Number(b.pcAlpha);
        if (b.pcNc != null && Number(b.pcNc) > 0) inputs.Nc = Number(b.pcNc);
      } else {
        inputs.phi = phi;
        inputs.gamma_eff = gammaEff;
        if (b.pcBeta != null && Number(b.pcBeta) > 0) inputs.beta = Number(b.pcBeta);
      }

      // Safety / partial factors — only override defaults when supplied.
      if (code === "EC7") {
        if (b.pcPileType != null && ["bored", "driven", "cfa"].includes(String(b.pcPileType))) inputs.pile_type = String(b.pcPileType);
        if (b.pcGammaCu != null && Number(b.pcGammaCu) >= 1) inputs.gamma_cu = Number(b.pcGammaCu);
        if (b.pcGammaPhi != null && Number(b.pcGammaPhi) >= 1) inputs.gamma_phi = Number(b.pcGammaPhi);
        if (b.pcXi != null && Number(b.pcXi) >= 1) inputs.xi = Number(b.pcXi);
        if (b.pcGammaT != null && Number(b.pcGammaT) >= 1) inputs.gamma_t = Number(b.pcGammaT);
        if (b.pcGammaRd != null && Number(b.pcGammaRd) >= 1) inputs.gamma_rd = Number(b.pcGammaRd);
      } else if (b.pcFS != null && Number(b.pcFS) > 1) {
        inputs.FS = Number(b.pcFS);
      }

      // EC2 cap partial factors only (the engine defaults are the recommended values).
      if (code === "EC7") {
        if (b.pcAlphaCc != null && Number(b.pcAlphaCc) > 0) inputs.alpha_cc = Number(b.pcAlphaCc);
        if (b.pcGammaC != null && Number(b.pcGammaC) > 0) inputs.gamma_c = Number(b.pcGammaC);
        if (b.pcGammaS != null && Number(b.pcGammaS) > 0) inputs.gamma_s = Number(b.pcGammaS);
      }

      // Pile-cap check: all-or-nothing (the engine enforces it); the load
      // is required for the cap, and the grid must be square. The cap depth
      // comes from cap_d_from OR a direct cap_d; the cap steel from
      // cap_bars OR a direct cap_As_prov.
      const capB = b.pcCapB != null ? Number(b.pcCapB) : NaN;
      const capBc = b.pcCapBc != null ? Number(b.pcCapBc) : NaN;
      const capD = b.pcCapD != null ? Number(b.pcCapD) : NaN;
      const capDFrom = buildEffectiveDepth(b);
      const capFck = b.fck != null ? Number(b.fck) : NaN;
      const capFyk = b.fyk != null ? Number(b.fyk) : NaN;
      const capBars = buildBars(b);
      const capAsProv = b.pcCapAsProv != null ? Number(b.pcCapAsProv) : NaN;
      const capNPiles = b.pcCapNPiles != null ? Number(b.pcCapNPiles) : NaN;
      const capSpacing = b.pcCapSpacing != null ? Number(b.pcCapSpacing) : NaN;
      const capGiven = [capB, capBc, capD, capAsProv, capNPiles, capSpacing].some((v) => v > 0) || capDFrom != null || capBars != null;
      if (capGiven) {
        if (!(capB > 0 && capBc > 0 && capFck > 0 && capFyk > 0 && capSpacing > 0)) return null;
        if (!(capDFrom || capD > 0)) return null;
        if (!(capBars || capAsProv > 0)) return null;
        if (![1, 4, 9, 16, 25].includes(capNPiles)) return null;
        if (!(load > 0)) return null;
        inputs.cap_B = capB;
        if (b.pcCapL != null && Number(b.pcCapL) > 0) inputs.cap_L = Number(b.pcCapL);
        inputs.cap_bc = capBc;
        if (b.pcCapHc != null && Number(b.pcCapHc) > 0) inputs.cap_hc = Number(b.pcCapHc);
        if (capDFrom) inputs.cap_d_from = capDFrom;
        else inputs.cap_d = capD;
        if (b.pcCapH != null && Number(b.pcCapH) > 0) inputs.cap_h = Number(b.pcCapH);
        inputs.cap_fck = capFck;
        inputs.cap_fyk = capFyk;
        if (capBars) inputs.cap_bars = capBars;
        else inputs.cap_As_prov = capAsProv;
        if (b.pcCapAsProvL != null && Number(b.pcCapAsProvL) > 0) inputs.cap_As_prov_L = Number(b.pcCapAsProvL);
        inputs.cap_n_piles = capNPiles;
        inputs.cap_spacing = capSpacing;
      }
      return inputs;
    },
    inputsSummary: (b) => {
      const codeLabel =
        b.pcCode === "EC7" ? "Eurocode 7 (BS EN 1997-1 §7)" : b.pcCode === "ACI" ? "ACI 318 (α/β static methods)" : "BS 8004";
      const soilLabel = b.pcSoil === "sand" ? "drained sand (β-method)" : "undrained clay (α-method)";
      const solveFor = b.pcSolveFor === "pile_length" ? "least pile length for a load" : "capacity of a given pile";
      const rows: { label: string; value: string }[] = [
        { label: "Design code", value: codeLabel },
        { label: "Pile / analysis", value: `${soilLabel} · ${solveFor}` },
        { label: "Pile diameter D", value: `${b.pcD ?? "?"} ${b.pcDUnit === "mm" ? "mm" : "m"}` },
      ];
      if (b.pcSolveFor === "pile_length") {
        rows.push({ label: "Required load Q", value: `${b.pcQ ?? "?"} kN` });
      } else {
        rows.push({ label: "Pile length L", value: `${b.pcL ?? "?"} m` });
        if (b.pcQ != null) rows.push({ label: "Applied load Q", value: `${b.pcQ} kN` });
      }
      if (b.pcSoil === "sand") {
        rows.push({ label: "Friction angle φ′", value: `${b.pcPhi ?? "?"}°` });
        rows.push({ label: "Effective unit weight γ′", value: `${b.pcGammaEff ?? "?"} kN/m³` });
        if (b.pcBeta != null) rows.push({ label: "Shaft coefficient β", value: `${b.pcBeta}` });
      } else {
        rows.push({ label: "Undrained strength c_u (shaft)", value: `${b.pcCu ?? "?"} kPa` });
        if (b.pcCuBase != null) rows.push({ label: "Undrained strength c_u (base)", value: `${b.pcCuBase} kPa` });
        rows.push({ label: "Adhesion factor α", value: `${b.pcAlpha ?? 0.7}` });
      }
      if (b.pcCode === "EC7") {
        const pcType = String(b.pcPileType ?? "bored");
        const pcGammaTDefault = ({ bored: 2.0, driven: 1.7, cfa: 2.0 } as Record<string, number>)[pcType] ?? 2.0;
        rows.push({
          label: "EC7 factors (DA1-C2)",
          value: `${pcType} pile · γcu=${b.pcGammaCu ?? 1.4}, γφ=${b.pcGammaPhi ?? 1.25}, ξ=${b.pcXi ?? 1.55}, γt=${b.pcGammaT ?? pcGammaTDefault}, γRd=${b.pcGammaRd ?? 1.4}`,
        });
      } else {
        rows.push({ label: "Factor of safety", value: `${b.pcFS ?? 2.5}` });
      }
      if (b.pcCapB != null && Number(b.pcCapB) > 0) {
        rows.push({
          label: "Pile cap",
          value: `${b.pcCapB} × ${b.pcCapL ?? b.pcCapB} mm on ${b.pcCapNPiles ?? "?"} piles at ${b.pcCapSpacing ?? "?"} mm · d ${buildEffectiveDepth(b) ? "derived from h / cover / Ø" : `${b.pcCapD ?? "?"} mm`} · steel ${b.barsText ?? `${b.pcCapAsProv ?? "?"} mm²`}`,
        });
        rows.push(...derivationSummaryRows(b));
      }
      return rows;
    },
  },
  "geotech.phase_relationships": {
    engineKey: "geotech.phase_relationships",
    domain: "geotechnical",
    fallback: SOIL_PHASE_ENGINE_EXAMPLE,
    defaultStandard: SOIL_PHASE_ENGINE_EXAMPLE.provenance.standard,
    buildInputs: (b) => {
      const e = Number(b.phE);
      const w = Number(b.phW);
      const gs = Number(b.phGs);
      const gammaW = b.phGammaW != null ? Number(b.phGammaW) : 9.81;
      // Void ratio and specific gravity must be positive; water content
      // may be zero (a dry soil) but never negative.
      if (!(e > 0 && w >= 0 && gs > 0 && gammaW > 0)) return null;
      return {
        void_ratio: e,
        water_content_pct: w,
        specific_gravity: gs,
        gamma_w: gammaW,
      };
    },
    inputsSummary: (b) => [
      { label: "Void ratio e", value: `${b.phE ?? "?"}` },
      { label: "Water content w", value: `${b.phW ?? "?"}%` },
      { label: "Specific gravity G_s", value: `${b.phGs ?? "?"}` },
      { label: "Unit weight of water γ_w", value: `${b.phGammaW ?? 9.81} kN/m³` },
    ],
  },
  "geotech.pile_group": {
    engineKey: "geotech.pile_group",
    domain: "geotechnical",
    fallback: PILE_GROUP_ENGINE_EXAMPLE,
    defaultStandard: PILE_GROUP_ENGINE_EXAMPLE.provenance.standard,
    buildInputs: (b) => {
      const rows = Number(b.pgRows);
      const cols = Number(b.pgCols);
      const spacing = Number(b.pgSpacing);
      const diameter = Number(b.pgDiameter);
      const length = Number(b.pgLength);
      const singleQu = Number(b.pgSingleQu);
      const fs = Number(b.pgFs);
      const qb = Number(b.pgQb);
      // The grid must hold whole piles; geometry must be positive. Each of
      // the three single-pile values comes directly OR carried forward from
      // the pile-capacity run — not both, not neither (mirrors the schema).
      if (
        !(
          Number.isInteger(rows) &&
          Number.isInteger(cols) &&
          rows >= 1 &&
          cols >= 1 &&
          spacing > 0 &&
          diameter > 0 &&
          length > 0
        )
      )
        return null;
      const ups = buildUpstreamList(b);
      const carried = new Set((ups ?? []).map((u) => u.output_key));
      // A carried value replaces its direct one; a non-carried value must be given.
      if (!carried.has("Qult") && !(singleQu > 0)) return null;
      if (!carried.has("fs") && !(fs >= 0)) return null;
      if (!carried.has("qb") && !(qb >= 0)) return null;
      const inputs: Record<string, unknown> = {
        rows,
        cols,
        spacing,
        diameter,
        length,
      };
      // H13 — unit fields (only sent when non-default).
      if (b.pgLengthUnit === "mm") inputs.length_unit = "mm";
      if (b.pgSingleCapacityUnit === "N") inputs.single_capacity_unit = "N";
      if (b.pgStressUnit === "MPa") inputs.stress_unit = "MPa";
      if (ups) inputs.upstream = ups;
      if (!carried.has("Qult")) inputs.single_capacity = singleQu;
      if (!carried.has("fs")) inputs.shaft_friction = fs;
      if (!carried.has("qb")) inputs.base_pressure = qb;
      return inputs;
    },
    inputsSummary: (b) => {
      const ups = buildUpstreamList(b);
      const carried = new Set((ups ?? []).map((u) => u.output_key));
      return [
        { label: "Pile group", value: `${b.pgRows ?? "?"} × ${b.pgCols ?? "?"} piles, spacing s = ${b.pgSpacing ?? "?"} m` },
        { label: "Pile diameter D", value: `${b.pgDiameter ?? "?"} m` },
        { label: "Pile length L", value: `${b.pgLength ?? "?"} ${b.pgLengthUnit === "mm" ? "mm" : "m"}` },
        ...(carried.has("Qult")
          ? []
          : [{ label: "Single-pile capacity Q_u", value: `${b.pgSingleQu ?? "?"} ${b.pgSingleCapacityUnit === "N" ? "N" : "kN"} (given)` }]),
        ...(carried.has("fs")
          ? []
          : [{ label: "Unit shaft friction f_s", value: `${b.pgFs ?? "?"} ${b.pgStressUnit === "MPa" ? "MPa" : "kPa"} (given)` }]),
        ...(carried.has("qb")
          ? []
          : [{ label: "End-bearing pressure q_b", value: `${b.pgQb ?? "?"} ${b.pgStressUnit === "MPa" ? "MPa" : "kPa"} (given)` }]),
        ...(ups
          ? [{ label: "Carried forward", value: ups.map((u) => `${u.label ?? u.output_key} = ${u.value} ${u.unit}`).join(" · ") }]
          : []),
      ];
    },
  },
  "geotech.lateral_earth_pressure": {
    engineKey: "geotech.lateral_earth_pressure",
    domain: "geotechnical",
    fallback: LATERAL_EARTH_PRESSURE_EXAMPLE,
    defaultStandard: LATERAL_EARTH_PRESSURE_EXAMPLE.provenance.standard,
    buildInputs: (b) => {
      const H = Number(b.lepH);
      const gamma = Number(b.lepGamma);
      if (!(H > 0) || !(gamma > 0)) return null;
      const method = b.lepMethod === "coulomb" ? "coulomb" : "rankine";
      const condition =
        b.lepCondition === "passive" || b.lepCondition === "at_rest" ? b.lepCondition : "active";
      const solveFor = b.lepSolveFor === "wall_stability" ? "wall_stability" : "thrust";

      const c = b.lepC != null && Number(b.lepC) >= 0 ? Number(b.lepC) : 0;
      const phi = b.lepPhi != null && Number(b.lepPhi) >= 0 ? Number(b.lepPhi) : 0;
      const k0 = b.lepK0 != null && Number(b.lepK0) > 0 ? Number(b.lepK0) : null;

      // Strength must be meaningful for the state (mirrors the schema).
      if (condition === "at_rest") {
        if (k0 == null && !(phi > 0)) return null;
      } else if (!(phi > 0 || c > 0)) {
        return null;
      }

      const inputs: Record<string, unknown> = {
        method,
        condition,
        solve_for: solveFor,
        H,
        gamma,
        phi,
        c,
      };
      // H13 — unit fields (only sent when non-default).
      if (b.lepLengthUnit === "mm") inputs.length_unit = "mm";
      if (b.lepStressUnit === "MPa") inputs.stress_unit = "MPa";
      const beta = b.lepBeta != null ? Number(b.lepBeta) : 0;
      if (beta > 0) inputs.beta_deg = beta;
      if (method === "coulomb") {
        if (b.lepDelta != null && Number(b.lepDelta) >= 0) inputs.delta_deg = Number(b.lepDelta);
        if (b.lepWallBatter != null && Number(b.lepWallBatter) !== 0) inputs.wall_batter_deg = Number(b.lepWallBatter);
      }
      if (b.lepSurcharge != null && Number(b.lepSurcharge) > 0) inputs.surcharge = Number(b.lepSurcharge);
      if (b.lepWaterTableDepth != null && Number(b.lepWaterTableDepth) >= 0) {
        inputs.water_table_depth = Number(b.lepWaterTableDepth);
        if (b.lepGammaSat != null && Number(b.lepGammaSat) > 0) inputs.gamma_sat = Number(b.lepGammaSat);
      }
      if (condition === "at_rest") {
        if (b.lepOCR != null && Number(b.lepOCR) >= 1) inputs.OCR = Number(b.lepOCR);
        if (k0 != null) inputs.K0_override = k0;
      }
      if (solveFor === "wall_stability") {
        const base = Number(b.lepBaseWidth);
        if (!(base > 0)) return null;
        inputs.base_width = base;
        if (b.lepWallUnitWeight != null && Number(b.lepWallUnitWeight) > 0) inputs.wall_unit_weight = Number(b.lepWallUnitWeight);
        if (b.lepBaseFriction != null && Number(b.lepBaseFriction) >= 0) inputs.base_friction_deg = Number(b.lepBaseFriction);
        if (b.lepBaseAdhesion != null && Number(b.lepBaseAdhesion) > 0) inputs.base_adhesion = Number(b.lepBaseAdhesion);
        if (b.lepPassiveToeDepth != null && Number(b.lepPassiveToeDepth) > 0) inputs.passive_toe_depth = Number(b.lepPassiveToeDepth);
        // Bearing check (audit G1, Das Ch. 19): all four together or none.
        if (
          b.lepFoundationPhi != null &&
          b.lepFoundationC != null &&
          b.lepFoundationGamma != null &&
          b.lepFoundationDepth != null
        ) {
          inputs.foundation_phi = Number(b.lepFoundationPhi);
          inputs.foundation_c = Number(b.lepFoundationC);
          inputs.foundation_gamma = Number(b.lepFoundationGamma);
          inputs.foundation_depth = Number(b.lepFoundationDepth);
        }
      }
      return inputs;
    },
    inputsSummary: (b) => {
      const methodLabel = b.lepMethod === "coulomb" ? "Coulomb (1776)" : "Rankine (1857)";
      const condition =
        b.lepCondition === "passive"
          ? "passive"
          : b.lepCondition === "at_rest"
            ? "at-rest"
            : "active";
      const solveFor =
        b.lepSolveFor === "wall_stability" ? "gravity-wall stability" : "resultant earth thrust";
      const rows: { label: string; value: string }[] = [
        { label: "Method", value: methodLabel },
        { label: "State / analysis", value: `${condition} · ${solveFor}` },
        { label: "Retained height H", value: `${b.lepH ?? "?"} ${b.lepLengthUnit === "mm" ? "mm" : "m"}` },
        { label: "Unit weight γ", value: `${b.lepGamma ?? "?"} kN/m³` },
      ];
      if (b.lepCondition !== "at_rest" || b.lepK0 == null) {
        rows.push({ label: "Friction angle φ", value: `${b.lepPhi ?? 0}°` });
      }
      if (b.lepC != null && Number(b.lepC) > 0) rows.push({ label: "Cohesion c", value: `${b.lepC} kPa` });
      if (b.lepBeta != null && Number(b.lepBeta) > 0) rows.push({ label: "Backfill slope β", value: `${b.lepBeta}°` });
      if (b.lepMethod === "coulomb") {
        rows.push({ label: "Wall friction δ", value: `${b.lepDelta ?? 0}°` });
        if (b.lepWallBatter != null && Number(b.lepWallBatter) !== 0) rows.push({ label: "Wall batter θ", value: `${b.lepWallBatter}°` });
      }
      if (b.lepSurcharge != null && Number(b.lepSurcharge) > 0) rows.push({ label: "Surcharge q", value: `${b.lepSurcharge} ${b.lepStressUnit === "MPa" ? "MPa" : "kPa"}` });
      if (b.lepWaterTableDepth != null) rows.push({ label: "Water-table depth", value: `${b.lepWaterTableDepth} ${b.lepLengthUnit === "mm" ? "mm" : "m"}` });
      if (b.lepCondition === "at_rest") {
        rows.push({ label: "At-rest K₀", value: b.lepK0 != null ? `${b.lepK0} (given)` : `Jaky, OCR = ${b.lepOCR ?? 1}` });
      }
      if (b.lepSolveFor === "wall_stability") {
        rows.push({ label: "Wall base width B", value: `${b.lepBaseWidth ?? "?"} ${b.lepLengthUnit === "mm" ? "mm" : "m"}` });
        rows.push({ label: "Wall unit weight", value: `${b.lepWallUnitWeight ?? 24} kN/m³` });
        if (
          b.lepFoundationPhi != null &&
          b.lepFoundationC != null &&
          b.lepFoundationGamma != null &&
          b.lepFoundationDepth != null
        ) {
          rows.push({
            label: "Foundation soil",
            value: `φ_f ${b.lepFoundationPhi}° · c_f ${b.lepFoundationC} kPa · γ_f ${b.lepFoundationGamma} kN/m³ · D_f ${b.lepFoundationDepth} m`,
          });
        } else {
          rows.push({ label: "Foundation soil", value: "not given — bearing check not run" });
        }
      }
      return rows;
    },
  },
  "geotech.slope_stability": {
    engineKey: "geotech.slope_stability",
    domain: "geotechnical",
    fallback: SLOPE_STABILITY_EXAMPLE,
    defaultStandard: SLOPE_STABILITY_EXAMPLE.provenance.standard,
    buildInputs: (b) => {
      const gamma = Number(b.ssGamma);
      const beta = Number(b.ssSlopeAngleDeg);
      if (!(gamma > 0) || !(beta > 0 && beta < 90)) return null;
      const method =
        b.ssMethod === "planar" || b.ssMethod === "slices" ? b.ssMethod : "infinite";
      const solveFor = b.ssSolveFor === "critical_height" ? "critical_height" : "fos";
      // The critical-height search is undefined for a circular slip (mirrors the schema).
      if (solveFor === "critical_height" && method === "slices") return null;

      const c = b.ssC != null && Number(b.ssC) >= 0 ? Number(b.ssC) : 0;
      const phi = b.ssPhi != null && Number(b.ssPhi) >= 0 ? Number(b.ssPhi) : 0;
      if (!(phi > 0 || c > 0)) return null; // a slope needs some shear strength

      const inputs: Record<string, unknown> = {
        method,
        solve_for: solveFor,
        gamma,
        slope_angle_deg: beta,
        c,
        phi,
      };
      // H13 — unit fields (only sent when non-default).
      if (b.ssLengthUnit === "mm") inputs.length_unit = "mm";
      if (b.ssStressUnit === "MPa") inputs.stress_unit = "MPa";

      // Slip geometry by method: an infinite slope needs the slip depth z; a finite
      // slope (planar wedge or circular slices) needs the height H; slices also need
      // the trial circle.
      if (method === "infinite") {
        const z = Number(b.ssZ);
        if (!(z > 0)) return null;
        inputs.z = z;
      } else {
        const H = Number(b.ssH);
        if (!(H > 0)) return null;
        inputs.H = H;
        if (method === "slices") {
          if (b.ssCircleX == null || b.ssCircleY == null || !(Number(b.ssCircleR) > 0)) return null;
          const cx = Number(b.ssCircleX);
          const cy = Number(b.ssCircleY);
          if (!Number.isFinite(cx) || !Number.isFinite(cy)) return null;
          inputs.circle_x = cx;
          inputs.circle_y = cy;
          inputs.circle_R = Number(b.ssCircleR);
          if (b.ssNSlices != null && Number(b.ssNSlices) >= 4) {
            inputs.n_slices = Math.round(Number(b.ssNSlices));
          }
        }
      }

      // Water and loading (all optional).
      if (b.ssRu != null && Number(b.ssRu) > 0) inputs.r_u = Number(b.ssRu);
      if (b.ssSeepageParallel) {
        inputs.seepage_parallel = true;
        if (b.ssGammaSat != null && Number(b.ssGammaSat) > 0) inputs.gamma_sat = Number(b.ssGammaSat);
      }
      if (b.ssSurcharge != null && Number(b.ssSurcharge) > 0) inputs.surcharge = Number(b.ssSurcharge);
      if (solveFor === "critical_height" && b.ssTargetFs != null && Number(b.ssTargetFs) > 0) {
        inputs.target_fs = Number(b.ssTargetFs);
      }
      // Design target (advisory check): the slope class selects the BS 6031:2009
      // target (1.5 permanent / 1.3 temporary); an explicit target wins.
      inputs.slope_class = b.ssSlopeClass === "temporary" ? "temporary" : "permanent";
      if (b.ssDesignTargetFs != null && Number(b.ssDesignTargetFs) > 1) {
        inputs.design_target_fs = Number(b.ssDesignTargetFs);
      }
      return inputs;
    },
    inputsSummary: (b) => {
      const method =
        b.ssMethod === "planar" || b.ssMethod === "slices" ? b.ssMethod : "infinite";
      const methodLabel =
        method === "planar"
          ? "Culmann planar wedge"
          : method === "slices"
            ? "Method of slices (Bishop & Fellenius)"
            : "Infinite slope";
      const analysis =
        b.ssSolveFor === "critical_height"
          ? method === "infinite"
            ? "critical slip depth"
            : "critical height"
          : "factor of safety";
      const rows: { label: string; value: string }[] = [
        { label: "Method", value: methodLabel },
        { label: "Analysis", value: analysis },
        { label: "Slope angle β", value: `${b.ssSlopeAngleDeg ?? "?"}°` },
        { label: "Unit weight γ", value: `${b.ssGamma ?? "?"} kN/m³` },
        { label: "Friction angle φ′", value: `${b.ssPhi ?? 0}°` },
      ];
      if (b.ssC != null && Number(b.ssC) > 0) rows.push({ label: "Cohesion c′", value: `${b.ssC} ${b.ssStressUnit === "MPa" ? "MPa" : "kPa"}` });
      if (method === "infinite") {
        rows.push({ label: "Slip depth z", value: `${b.ssZ ?? "?"} ${b.ssLengthUnit === "mm" ? "mm" : "m"}` });
      } else {
        rows.push({ label: "Slope height H", value: `${b.ssH ?? "?"} ${b.ssLengthUnit === "mm" ? "mm" : "m"}` });
      }
      if (b.ssRu != null && Number(b.ssRu) > 0) rows.push({ label: "Pore-pressure ratio rᵤ", value: `${b.ssRu}` });
      if (b.ssSeepageParallel) rows.push({ label: "Seepage", value: "parallel to slope" });
      if (b.ssSurcharge != null && Number(b.ssSurcharge) > 0) rows.push({ label: "Surcharge q", value: `${b.ssSurcharge} ${b.ssStressUnit === "MPa" ? "MPa" : "kPa"}` });
      if (method === "slices") {
        rows.push({
          label: "Trial circle",
          value: `centre (${b.ssCircleX ?? "?"}, ${b.ssCircleY ?? "?"}), R = ${b.ssCircleR ?? "?"} m`,
        });
      }
      if (b.ssSolveFor === "critical_height") rows.push({ label: "Target FS", value: `${b.ssTargetFs ?? 1.0}` });
      const explicitTarget =
        b.ssDesignTargetFs != null && Number(b.ssDesignTargetFs) > 1
          ? Number(b.ssDesignTargetFs)
          : null;
      const designTarget = explicitTarget ?? (b.ssSlopeClass === "temporary" ? 1.3 : 1.5);
      rows.push({
        label: "Slope class",
        value: b.ssSlopeClass === "temporary" ? "Temporary works" : "Permanent slope",
      });
      rows.push({
        label: "Design target FS",
        value: explicitTarget != null ? `${designTarget} (as specified)` : `${designTarget} (BS 6031:2009)`,
      });
      return rows;
    },
  },
  "geotech.consolidation": {
    engineKey: "geotech.consolidation",
    domain: "geotechnical",
    fallback: CONSOLIDATION_EXAMPLE,
    defaultStandard: CONSOLIDATION_EXAMPLE.provenance.standard,
    buildInputs: (b) => {
      const solveFor =
        b.consSolveFor === "time" || b.consSolveFor === "degree" || b.consSolveFor === "cv"
          ? b.consSolveFor
          : "settlement";
      const method = b.consMethod === "mv" ? "mv" : "index";
      const num = (v: number | null | undefined) =>
        v != null && Number.isFinite(Number(v)) ? Number(v) : null;
      const H0 = num(b.consH0);
      const sigma0 = num(b.consSigma0);
      const dSig = num(b.consDeltaSigma);
      const sigF = num(b.consSigmaF);
      const drainage = b.consDrainage === "single" ? "single" : "double";
      const inputs: Record<string, unknown> = { solve_for: solveFor, method, drainage };
      // H13 — unit fields (only sent when non-default).
      if (b.consH0Unit === "mm") inputs.H0_unit = "mm";
      if (b.consStressUnit === "MPa") inputs.stress_unit = "MPa";
      if (b.consSpecHeightUnit === "m") inputs.spec_height_unit = "m";
      // H7 — the initial effective stress comes from the soil layers OR
      // directly, never both; the overburden is attached wherever sigma0
      // would have been.
      const overburden = buildOverburden(b);
      if (overburden) inputs.overburden = overburden;

      // Optional soil so the time / degree modes can also report S(t) = U·Sc.
      // Mirrors the engine's _maybe_settlement (respects the chosen method).
      const attachSoil = () => {
        if (method === "mv") {
          const mv = num(b.consMv);
          if (mv != null && mv > 0) {
            inputs.mv = mv;
            if (!overburden && sigma0 != null && sigma0 > 0) inputs.sigma0 = sigma0;
            if (dSig != null && dSig > 0) inputs.delta_sigma = dSig;
            if (sigF != null && sigF > 0) inputs.sigma_f = sigF;
          }
          return;
        }
        const e0 = num(b.consE0);
        const Cc = num(b.consCc);
        const loaded = (dSig != null && dSig > 0) || (sigF != null && sigF > 0);
        if (e0 != null && e0 > 0 && ((sigma0 != null && sigma0 > 0) || overburden) && Cc != null && Cc > 0 && loaded) {
          inputs.e0 = e0;
          if (!overburden) inputs.sigma0 = sigma0;
          inputs.Cc = Cc;
          const Cr = num(b.consCr);
          if (Cr != null && Cr >= 0) inputs.Cr = Cr;
          const sigP = num(b.consSigmaP);
          if (sigP != null && sigP > 0) inputs.sigma_p = sigP;
          if (dSig != null && dSig > 0) inputs.delta_sigma = dSig;
          if (sigF != null && sigF > 0) inputs.sigma_f = sigF;
        }
      };

      // settlement / time / degree all form a drainage path from the layer thickness
      if (solveFor !== "cv") {
        if (!(H0 != null && H0 > 0)) return null;
        inputs.H0 = H0;
      }

      if (solveFor === "settlement") {
        if (!((dSig != null && dSig > 0) || (sigF != null && sigF > 0))) return null; // loading
        if (method === "index") {
          const e0 = num(b.consE0);
          const Cc = num(b.consCc);
          if (!(e0 != null && e0 > 0) || !((sigma0 != null && sigma0 > 0) || overburden) || !(Cc != null && Cc > 0))
            return null;
          inputs.e0 = e0;
          if (!overburden) inputs.sigma0 = sigma0;
          inputs.Cc = Cc;
          const Cr = num(b.consCr);
          if (Cr != null && Cr >= 0) inputs.Cr = Cr;
          const sigP = num(b.consSigmaP);
          if (sigP != null && sigP > 0) inputs.sigma_p = sigP;
        } else {
          const mv = num(b.consMv);
          if (!(mv != null && mv > 0)) return null;
          inputs.mv = mv;
          if (!overburden && sigma0 != null && sigma0 > 0) inputs.sigma0 = sigma0;
        }
        if (dSig != null && dSig > 0) inputs.delta_sigma = dSig;
        if (sigF != null && sigF > 0) inputs.sigma_f = sigF;
      } else if (solveFor === "time") {
        const cv = num(b.consCv);
        const U = num(b.consTargetU);
        if (!(cv != null && cv > 0) || !(U != null && U > 0 && U < 100)) return null;
        inputs.cv = cv;
        inputs.target_U = U;
        attachSoil();
      } else if (solveFor === "degree") {
        const cv = num(b.consCv);
        const t = num(b.consTimeT);
        if (!(cv != null && cv > 0) || !(t != null && t > 0)) return null;
        inputs.cv = cv;
        inputs.time_t = t;
        attachSoil();
      } else {
        // cv back-calculated from an oedometer fitting point
        const h = num(b.consSpecHeight);
        const tf = num(b.consFitTime);
        if (!(h != null && h > 0) || !(tf != null && tf > 0)) return null;
        inputs.spec_height = h;
        inputs.fit_time = tf;
        inputs.spec_drainage = b.consSpecDrainage === "single" ? "single" : "double";
        inputs.fit_U = Number(b.consFitU) === 50 ? 50 : 90;
      }
      return inputs;
    },
    inputsSummary: (b) => {
      const solveFor =
        b.consSolveFor === "time" || b.consSolveFor === "degree" || b.consSolveFor === "cv"
          ? b.consSolveFor
          : "settlement";
      const analysisLabel =
        (
          {
            settlement: "Primary settlement magnitude",
            time: "Time to reach a degree of consolidation",
            degree: "Degree of consolidation at a given time",
            cv: "cv from an oedometer test",
          } as Record<string, string>
        )[solveFor] ?? solveFor;
      const rows: { label: string; value: string }[] = [{ label: "Solve for", value: analysisLabel }];
      if (solveFor === "settlement") {
        const method = b.consMethod === "mv" ? "mv" : "index";
        rows.push({ label: "Method", value: method === "mv" ? "Volume compressibility mv" : "Indices Cc / Cr" });
        rows.push({ label: "Layer thickness H₀", value: `${b.consH0 ?? "?"} m` });
        if (method === "index") {
          rows.push({ label: "Initial void ratio e₀", value: `${b.consE0 ?? "?"}` });
          rows.push({ label: "Compression index Cc", value: `${b.consCc ?? "?"}` });
          if (b.consCr != null) rows.push({ label: "Recompression index Cr", value: `${b.consCr}` });
        } else if (b.consMv != null) {
          rows.push({ label: "Volume compressibility mv", value: `${b.consMv} m²/MN` });
        }
        if (b.consSigma0 != null && !buildOverburden(b)) rows.push({ label: "Initial stress σ′₀", value: `${b.consSigma0} kPa` });
        if (b.consDeltaSigma != null) rows.push({ label: "Stress increment Δσ′", value: `${b.consDeltaSigma} kPa` });
        if (b.consSigmaF != null) rows.push({ label: "Final stress σ′f", value: `${b.consSigmaF} kPa` });
        if (b.consSigmaP != null) rows.push({ label: "Preconsolidation σ′p", value: `${b.consSigmaP} kPa` });
      } else if (solveFor === "cv") {
        rows.push({ label: "Specimen height", value: `${b.consSpecHeight ?? "?"} mm` });
        rows.push({ label: "Fitting point", value: b.consFitU != null && Number(b.consFitU) === 50 ? "t₅₀ (log-time)" : "t₉₀ (root-time)" });
        rows.push({ label: "Fitting time", value: `${b.consFitTime ?? "?"} min` });
        rows.push({ label: "Specimen drainage", value: b.consSpecDrainage === "single" ? "single" : "double" });
      } else {
        rows.push({ label: "Layer thickness H₀", value: `${b.consH0 ?? "?"} m` });
        rows.push({ label: "Coefficient cv", value: `${b.consCv ?? "?"} m²/yr` });
        rows.push({ label: "Drainage", value: b.consDrainage === "single" ? "single (H_dr = H₀)" : "double (H_dr = H₀/2)" });
        if (solveFor === "time") rows.push({ label: "Target degree U", value: `${b.consTargetU ?? "?"} %` });
        if (solveFor === "degree") rows.push({ label: "Elapsed time t", value: `${b.consTimeT ?? "?"} yr` });
      }
      rows.push(...derivationSummaryRows(b));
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
      // H13 — unit fields (only sent when non-default).
      if (b.colLengthUnit === "m") inputs.length_unit = "m";
      if (b.colStressUnit === "kPa") inputs.stress_unit = "kPa";
      if (b.colForceUnit === "N") inputs.force_unit = "N";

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
        rows.push({ label: "Diameter D", value: `${b.colD ?? "?"} ${b.colLengthUnit === "m" ? "m" : "mm"}` });
      } else {
        rows.push({ label: "Tube D × t", value: `${b.colD ?? "?"} × ${b.colT ?? "?"} mm` });
      }
      if (solveFor === "max_length") {
        rows.push({ label: "Target axial load", value: `${b.colTargetLoad ?? "?"} ${b.colForceUnit === "N" ? "N" : "kN"}` });
      } else {
        rows.push({ label: "Unbraced length L", value: `${b.colL ?? "?"} ${b.colLengthUnit === "m" ? "m" : "mm"}` });
      }
      rows.push({ label: "End restraint", value: `${COLUMN_END_LABELS[b.colEndCondition ?? "pinned_pinned"] ?? b.colEndCondition}` });
      if (method === "ec3" || method === "aisc") {
        rows.push({ label: method === "aisc" ? "Yield strength F_y" : "Yield strength f_y", value: `${b.colYieldStrength ?? "?"} ${b.colStressUnit === "kPa" ? "kPa" : "MPa"}` });
      } else if (b.colYieldStrength != null && Number(b.colYieldStrength) > 0) {
        rows.push({ label: "Yield strength f_y", value: `${b.colYieldStrength} ${b.colStressUnit === "kPa" ? "kPa" : "MPa"}` });
      }
      if (method === "ec3") {
        rows.push({ label: "Buckling curve", value: `${(b.colBucklingCurve ?? "c").toUpperCase()}` });
      }
      if (solveFor === "capacity" && b.colAxialLoad != null && Number(b.colAxialLoad) > 0) {
        rows.push({ label: "Applied load N_Ed", value: `${b.colAxialLoad} ${b.colForceUnit === "N" ? "N" : "kN"}` });
      }
      return rows;
    },
  },
  "struct.load_combinations": {
    engineKey: "struct.load_combinations",
    domain: "structural",
    fallback: LOAD_COMBINATIONS_EXAMPLE,
    defaultStandard: LOAD_COMBINATIONS_EXAMPLE.provenance.standard,
    // A BS 8110 run gets the authored BS 8110 combinations example; EC0
    // and ASCE 7 keep the EC0 example (no ASCE 7 worked example exists yet).
    fallbackFor: (inputs) =>
      inputs?.code === "BS8110" ? LOAD_COMBINATIONS_BS8110_EXAMPLE : LOAD_COMBINATIONS_EXAMPLE,
    standardFor: (inputs) =>
      inputs?.code === "ASCE7"
        ? "ASCE/SEI 7-16, §2.3 (LRFD) / §2.4 (ASD)"
        : inputs?.code === "BS8110"
          ? "BS 8110-1:1997, Table 2.1 (§2.4.3.1)"
          : LOAD_COMBINATIONS_EXAMPLE.provenance.standard,
    buildInputs: (b) => {
      const code = b.lcCode === "ASCE7" ? "ASCE7" : b.lcCode === "BS8110" ? "BS8110" : "EC0";
      const effectLabel = (b.lcEffectLabel ?? "").trim() || "Design effect";
      const effectUnit = (b.lcEffectUnit ?? "").trim() || "kN";
      const category =
        b.lcCategory === "B" || b.lcCategory === "C" || b.lcCategory === "D" || b.lcCategory === "E" || b.lcCategory === "H"
          ? b.lcCategory
          : "A";
      const cases = (b.lcCases ?? [])
        .map((c) => ({
          name: (c.name ?? "").trim(),
          type: c.type,
          value: Number(c.value),
        }))
        .filter((c) => c.name.length > 0 && Number.isFinite(c.value));
      if (cases.length < 1) return null;
      return { code, effect_label: effectLabel, effect_unit: effectUnit, imposed_category: category, cases };
    },
    inputsSummary: (b) => {
      const code = b.lcCode === "ASCE7" ? "ASCE 7-16" : b.lcCode === "BS8110" ? "BS 8110" : "EN 1990";
      const rows: { label: string; value: string }[] = [
        { label: "Code", value: code },
        { label: "Effect", value: `${(b.lcEffectLabel ?? "").trim() || "Design effect"} (${(b.lcEffectUnit ?? "").trim() || "kN"})` },
      ];
      if (code === "EN 1990") {
        rows.push({ label: "Imposed-load category", value: `${b.lcCategory ?? "A"}` });
      }
      if (code === "BS 8110") {
        rows.push({ label: "Imposed-load category", value: "n/a — BS 8110 Table 2.1 has no imposed categories" });
      }
      for (const c of b.lcCases ?? []) {
        rows.push({
          label: `${c.name} (${c.type})`,
          value: `${c.value} ${(b.lcEffectUnit ?? "").trim() || "kN"}${c.linkLabel ? ` — linked from ${c.linkLabel}` : ""}`,
        });
      }
      return rows;
    },
  },
  "struct.rc_section": {
    engineKey: "struct.rc_section",
    domain: "structural",
    fallback: RC_SECTION_EXAMPLE,
    defaultStandard: RC_SECTION_EXAMPLE.provenance.standard,
    // Citation only (no ACI worked example exists yet, so the fallback
    // title still says "(EC2)" on an ACI run — a follow-up needs an
    // authored ACI section example): an ACI run must still cite ACI 318
    // on every step, never the EC2 default. A BS 8110 run gets the
    // authored BS 8110 section example as its fallback.
    fallbackFor: (inputs) =>
      inputs?.code === "BS8110" ? RC_SECTION_BS8110_EXAMPLE : RC_SECTION_EXAMPLE,
    standardFor: (inputs) =>
      inputs?.code === "ACI"
        ? "ACI 318"
        : inputs?.code === "BS8110"
          ? "BS 8110-1:1997"
          : RC_SECTION_EXAMPLE.provenance.standard,
    buildInputs: (b) => {
      const width = Number(b.rcSecB);
      const height = Number(b.rcSecH);
      const depth = Number(b.rcSecD);
      const cover = Number(b.rcSecCover);
      const as = Number(b.rcSecAs);
      const as2 = Number(b.rcSecAs2 ?? 0);
      const asw = Number(b.rcSecAsw);
      const spacing = Number(b.rcSecS);
      const fck = Number(b.fck);
      const fyk = Number(b.fyk);
      // Geometry + materials are always required and must be positive, with
      // room for the steel (mirrors the engine schema guards).
      if (!(width > 0 && height > 0 && depth > 0 && depth < height)) return null;
      if (!(cover > 0 && cover * 2 < height)) return null;
      if (!(as > 0 && asw > 0 && spacing > 0 && fck > 0 && fyk > 0)) return null;
      // The flexure part needs tension steel to exceed compression steel
      // whenever compression steel is given (A_s' ≥ A_s is an anomaly).
      if (as2 > 0 && !(as > as2)) return null;
      // Demands are optional (0 = not checked); N_Ed may be tensile
      // (negative), M_Ed and V_Ed must be non-negative when given.
      const nEd = Number(b.rcSecNEd ?? 0);
      const mEd = Number(b.rcSecMEd ?? 0);
      const vEd = Number(b.rcSecVEd ?? 0);
      if (!Number.isFinite(nEd) || !(mEd >= 0 && Number.isFinite(mEd)) || !(vEd >= 0 && Number.isFinite(vEd))) return null;
      const code = b.rcCode === "ACI" ? "ACI" : b.rcCode === "BS8110" ? "BS8110" : "EC2";
      const inputs: Record<string, unknown> = {
        code,
        b: width,
        h: height,
        d: depth,
        cover,
        As: as,
        As2: as2,
        Asw: asw,
        s: spacing,
        fck,
        fyk,
        N_Ed: nEd,
        M_Ed: mEd,
        V_Ed: vEd,
      };
      // H13 — unit fields (only sent when non-default).
      if (b.rcSecBUnit === "m") inputs.b_unit = "m";
      if (b.rcSecHUnit === "m") inputs.h_unit = "m";
      if (b.rcSecDUnit === "m") inputs.d_unit = "m";
      if (b.rcSecCoverUnit === "m") inputs.cover_unit = "m";
      if (b.rcSecSUnit === "m") inputs.s_unit = "m";
      if (b.rcSecFckUnit === "kPa") inputs.fck_unit = "kPa";
      if (b.rcSecFykUnit === "kPa") inputs.fyk_unit = "kPa";
      if (b.rcSecNEdUnit === "N") inputs.N_Ed_unit = "N";
      if (b.rcSecMEdUnit === "N·m") inputs.M_Ed_unit = "N·m";
      if (b.rcSecVEdUnit === "N") inputs.V_Ed_unit = "N";
      return inputs;
    },
    inputsSummary: (b) => {
      const code = b.rcCode === "ACI" ? "ACI 318" : b.rcCode === "BS8110" ? "BS 8110" : "EC2";
      const rows: { label: string; value: string }[] = [
        { label: "Design code", value: code },
        { label: "Section", value: `rectangular · b ${b.rcSecB ?? "?"} × h ${b.rcSecH ?? "?"} mm · d ${b.rcSecD ?? "?"} mm · cover ${b.rcSecCover ?? "?"} mm` },
        { label: "Reinforcement", value: `A_s ${b.rcSecAs ?? "?"} mm² · A_s′ ${b.rcSecAs2 ?? 0} mm² · links A_sw ${b.rcSecAsw ?? "?"} mm² @ ${b.rcSecS ?? "?"} mm` },
        {
          label: b.rcCode === "ACI" ? "Concrete strength f′_c" : b.rcCode === "BS8110" ? "Concrete strength f_cu" : "Concrete strength f_ck",
          value: `${b.fck ?? "?"} ${b.rcSecFckUnit === "kPa" ? "kPa" : "MPa"}`,
        },
        {
          label: b.rcCode === "ACI" || b.rcCode === "BS8110" ? "Steel strength f_y" : "Steel strength f_yk",
          value: `${b.fyk ?? "?"} MPa`,
        },
        {
          label: "Demands",
          value: `N_Ed ${b.rcSecNEd ?? 0} kN · M_Ed ${b.rcSecMEd ?? 0} kN·m · V_Ed ${b.rcSecVEd ?? 0} kN`,
        },
      ];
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
      // H13 — unit fields (only sent when non-default).
      if (b.mnBUnit === "mm") input.b_unit = "mm";
      if (b.mnDiameterUnit === "mm") input.diameter_unit = "mm";
      if (b.mnYUnit === "mm") input.y_unit = "mm";
      if (b.mnTargetQUnit === "L/s") input.target_Q_unit = "L/s";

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
        rows.push({ label: "Diameter D", value: `${b.channelDiameter ?? "?"} ${b.mnDiameterUnit === "mm" ? "mm" : "m"}` });
      } else {
        if (shape !== "triangular") rows.push({ label: "Bottom width b", value: `${b.channelWidth ?? "?"} ${b.mnBUnit === "mm" ? "mm" : "m"}` });
        if (shape !== "rectangular") rows.push({ label: "Side slope z (H:V)", value: `${b.sideSlope ?? 0}` });
      }
      rows.push({ label: "Solve for", value: solveLabel[solveFor] ?? solveFor });
      if (solveFor !== "normal_depth") rows.push({ label: "Flow depth y", value: `${b.flowDepth ?? "?"} ${b.mnYUnit === "mm" ? "mm" : "m"}` });
      if (solveFor !== "roughness") rows.push({ label: "Manning roughness n", value: `${b.roughness ?? "?"}` });
      if (solveFor !== "slope") rows.push({ label: "Bed slope S", value: `${b.bedSlope ?? "?"} m/m` });
      if (solveFor !== "Q") rows.push({ label: "Target discharge Q", value: `${b.targetQ ?? "?"} ${b.mnTargetQUnit === "L/s" ? "L/s" : "m³/s"}` });
      return rows;
    },
  },
  "hyd.pipe_flow": {
    engineKey: "hyd.pipe_flow",
    domain: "hydraulics",
    fallback: PIPE_FLOW_EXAMPLE,
    defaultStandard: PIPE_FLOW_EXAMPLE.provenance.standard,
    buildInputs: (b) => {
      const method = (b.pfMethod as string) ?? "darcy";
      const solveFor = (b.pfSolveFor as string) ?? "head_loss";
      const frictionModel = (b.pfFrictionModel as string) ?? "colebrook";
      const L = Number(b.pfLength);
      const D = Number(b.pfDiameter);
      const Q = Number(b.pfDischarge);
      const V = Number(b.pfVelocity);
      const roughness = b.pfRoughness != null ? Number(b.pfRoughness) : 0;
      const nu = Number(b.pfNu);
      const hwC = Number(b.pfHwC);
      const minorK = b.pfMinorK != null ? Number(b.pfMinorK) : 0;
      const hfAvail = Number(b.pfHfAvailable);
      const hw = method === "hazen_williams";

      if (!(L > 0)) return null;

      const input: Record<string, unknown> = { method, solve_for: solveFor, L };
      // H13 — unit fields (only sent when non-default).
      if (b.pfLUnit === "mm") input.L_unit = "mm";
      if (b.pfDUnit === "mm") input.D_unit = "mm";
      if (b.pfQUnit === "L/s") input.Q_unit = "L/s";
      if (b.pfHfAvailableUnit === "mm") input.hf_available_unit = "mm";

      // Head-loss law: Hazen–Williams needs its C coefficient; Darcy needs the
      // wall roughness (0 = smooth is valid), the fluid viscosity, and a choice
      // of turbulent-friction model. Mirror the engine's guards so we never post
      // a case it would only reject.
      if (hw) {
        if (!(hwC > 0)) return null;
        input.hw_C = hwC;
      } else {
        input.friction_model = frictionModel;
        input.roughness = roughness >= 0 ? roughness : 0;
        if (nu > 0) input.nu = nu; // else the engine's default (water at 20 °C)
      }
      if (minorK > 0) input.minor_K = minorK;

      // The quantity being solved for is the omitted unknown; the rest are required.
      if (solveFor === "head_loss") {
        if (!(D > 0)) return null;
        input.D = D;
        if (Q > 0) input.Q = Q;
        else if (V > 0) input.V = V;
        else return null;
      } else if (solveFor === "flow") {
        if (!(D > 0) || !(hfAvail > 0)) return null;
        input.D = D;
        input.hf_available = hfAvail;
      } else if (solveFor === "diameter") {
        if (!(Q > 0) || !(hfAvail > 0)) return null;
        input.Q = Q;
        input.hf_available = hfAvail;
      } else {
        return null;
      }
      return input;
    },
    inputsSummary: (b) => {
      const method = (b.pfMethod as string) ?? "darcy";
      const solveFor = (b.pfSolveFor as string) ?? "head_loss";
      const hw = method === "hazen_williams";
      const solveLabel: Record<string, string> = {
        head_loss: "Friction head loss hf",
        flow: "Discharge Q",
        diameter: "Diameter D",
      };
      const rows: { label: string; value: string }[] = [
        { label: "Method", value: hw ? "Hazen–Williams" : "Darcy–Weisbach" },
        { label: "Solve for", value: solveLabel[solveFor] ?? solveFor },
        { label: "Length L", value: `${b.pfLength ?? "?"} m` },
      ];
      if (solveFor !== "diameter") rows.push({ label: "Diameter D", value: `${b.pfDiameter ?? "?"} ${b.pfDUnit === "mm" ? "mm" : "m"}` });
      if (solveFor === "head_loss") {
        rows.push({
          label: "Flow",
          value:
            b.pfDischarge != null
              ? `Q = ${b.pfDischarge} ${b.pfQUnit === "L/s" ? "L/s" : "m³/s"}`
              : `V = ${b.pfVelocity ?? "?"} m/s`,
        });
      }
      if (solveFor === "diameter") rows.push({ label: "Discharge Q", value: `${b.pfDischarge ?? "?"} ${b.pfQUnit === "L/s" ? "L/s" : "m³/s"}` });
      if (solveFor !== "head_loss") rows.push({ label: "Available head", value: `${b.pfHfAvailable ?? "?"} ${b.pfHfAvailableUnit === "mm" ? "mm" : "m"}` });
      if (hw) {
        rows.push({ label: "H–W coefficient C", value: `${b.pfHwC ?? "?"}` });
      } else {
        rows.push({ label: "Roughness ε", value: `${b.pfRoughness ?? 0} mm` });
        if (b.pfFrictionModel === "swamee_jain") rows.push({ label: "Friction model", value: "Swamee–Jain" });
      }
      if (b.pfMinorK != null && Number(b.pfMinorK) > 0) {
        rows.push({ label: "Minor losses ΣK", value: `${b.pfMinorK}` });
      }
      return rows;
    },
  },
  "hyd.pump_sizing": {
    engineKey: "hyd.pump_sizing",
    domain: "hydraulics",
    fallback: PUMP_SIZING_EXAMPLE,
    defaultStandard: PUMP_SIZING_EXAMPLE.provenance.standard,
    buildInputs: (b) => {
      const method = (b.puMethod as string) ?? "darcy";
      const frictionModel = (b.puFrictionModel as string) ?? "colebrook";
      const Q = Number(b.puDischarge);
      const HStatic = Number(b.puStaticLift);
      const L = Number(b.puLength);
      const D = Number(b.puDiameter);
      const roughness = b.puRoughness != null ? Number(b.puRoughness) : 0.045;
      const nu = Number(b.puNu);
      const hwC = Number(b.puHwC);
      const minorK = b.puMinorK != null ? Number(b.puMinorK) : 0;
      const eta = b.puEfficiency != null ? Number(b.puEfficiency) : 0.7;
      const HResidual = b.puResidualHead != null ? Number(b.puResidualHead) : 0;
      const npshr = Number(b.puNpshRequired);
      const suctionStatic = b.puSuctionStatic != null ? Number(b.puSuctionStatic) : 0;
      const hfSuction = b.puHfSuction != null ? Number(b.puHfSuction) : 0;
      const hw = method === "hazen_williams";

      if (!(Q > 0) || !(L > 0) || !(D > 0)) return null;
      if (!(HStatic >= 0) || !(eta > 0 && eta <= 1)) return null;

      const input: Record<string, unknown> = { method, Q, H_static: HStatic, L, D };
      // H13 — unit fields (only sent when non-default).
      if (b.puQUnit === "L/s") input.Q_unit = "L/s";
      if (b.puLUnit === "mm") input.L_unit = "mm";
      if (b.puDUnit === "mm") input.D_unit = "mm";
      if (HResidual > 0) input.H_residual = HResidual;
      if (hw) {
        if (!(hwC > 0)) return null;
        input.hw_C = hwC;
      } else {
        input.friction_model = frictionModel;
        input.roughness = roughness >= 0 ? roughness : 0.045;
        if (nu > 0) input.nu = nu; // else the engine's default (water at 20 °C)
      }
      if (minorK > 0) input.minor_K = minorK;
      input.efficiency = eta;
      if (npshr > 0) input.NPSH_required = npshr;
      if (suctionStatic !== 0) input.suction_static = suctionStatic;
      // The suction loss comes from the pipe-flow run carried forward OR
      // given directly — never both.
      const upstream = buildUpstream(b);
      if (upstream) input.upstream = upstream;
      else if (hfSuction > 0) input.h_f_suction = hfSuction;
      return input;
    },
    inputsSummary: (b) => {
      const method = (b.puMethod as string) ?? "darcy";
      const hw = method === "hazen_williams";
      const rows: { label: string; value: string }[] = [
        { label: "Method", value: hw ? "Hazen–Williams" : "Darcy–Weisbach" },
        { label: "Duty discharge Q", value: `${b.puDischarge ?? "?"} m³/s` },
        { label: "Static lift", value: `${b.puStaticLift ?? "?"} m` },
        { label: "Residual head", value: `${b.puResidualHead ?? 0} m` },
        { label: "Delivery-pipe length L", value: `${b.puLength ?? "?"} m` },
        { label: "Delivery-pipe diameter D", value: `${b.puDiameter ?? "?"} m` },
      ];
      if (hw) {
        rows.push({ label: "H–W coefficient C", value: `${b.puHwC ?? "?"}` });
      } else {
        rows.push({ label: "Roughness ε", value: `${b.puRoughness ?? 0.045} mm` });
        if (b.puFrictionModel === "swamee_jain") rows.push({ label: "Friction model", value: "Swamee–Jain" });
      }
      if (b.puMinorK != null && Number(b.puMinorK) > 0) rows.push({ label: "Minor-loss ΣK", value: `${b.puMinorK}` });
      rows.push({ label: "Pump efficiency η", value: `${b.puEfficiency ?? 0.7}` });
      if (b.puNpshRequired != null) rows.push({ label: "NPSH required", value: `${b.puNpshRequired} m` });
      const up = buildUpstream(b);
      if (up) rows.push({ label: "Carried forward", value: `${up.label ?? up.output_key} = ${up.value} ${up.unit} (from ${up.module_key})` });
      else if (b.puHfSuction != null && Number(b.puHfSuction) > 0) rows.push({ label: "Suction loss h_f", value: `${b.puHfSuction} m` });
      return rows;
    },
  },
  "hyd.water_demand": {
    engineKey: "hyd.water_demand",
    domain: "hydraulics",
    fallback: WATER_DEMAND_EXAMPLE,
    defaultStandard: WATER_DEMAND_EXAMPLE.provenance.standard,
    buildInputs: (b) => {
      const population = Number(b.dmPopulation);
      const perCapita = b.dmPerCapita != null ? Number(b.dmPerCapita) : 150;
      const fDay = b.dmPeakDay != null ? Number(b.dmPeakDay) : 1.5;
      const fHour = b.dmPeakHour != null ? Number(b.dmPeakHour) : 2.5;
      const losses = b.dmLosses != null ? Number(b.dmLosses) : 0;
      const storageDays = b.dmStorageDays != null ? Number(b.dmStorageDays) : 0.5;
      const fire = b.dmFireStorage != null ? Number(b.dmFireStorage) : 0;

      if (!(population > 0) || !(perCapita > 0)) return null;
      if (!(fDay >= 1) || !(fHour >= 1) || !(losses >= 0) || !(storageDays >= 0) || !(fire >= 0)) return null;

      return {
        population,
        per_capita: perCapita,
        peak_day_factor: fDay,
        peak_hour_factor: fHour,
        losses_pct: losses,
        storage_days: storageDays,
        fire_storage: fire,
      };
    },
    inputsSummary: (b) => [
      { label: "Design population P", value: `${b.dmPopulation ?? "?"} persons` },
      { label: "Per-capita use q", value: `${b.dmPerCapita ?? 150} L/person/day` },
      { label: "Peak-day factor", value: `${b.dmPeakDay ?? 1.5}` },
      { label: "Peak-hour factor", value: `${b.dmPeakHour ?? 2.5}` },
      { label: "Losses", value: `${b.dmLosses ?? 0}%` },
      { label: "Storage held", value: `${b.dmStorageDays ?? 0.5} days of peak-day demand` },
      { label: "Fire reserve", value: `${b.dmFireStorage ?? 0} m³` },
    ],
  },
  "hyd.sewer_design": {
    engineKey: "hyd.sewer_design",
    domain: "hydraulics",
    fallback: SEWER_DESIGN_EXAMPLE,
    defaultStandard: SEWER_DESIGN_EXAMPLE.provenance.standard,
    buildInputs: (b) => {
      const solveFor = (b.swSolveFor as string) ?? "check";
      const Q = Number(b.swQDesign);
      const D = Number(b.swDiameter);
      const n = b.swN != null ? Number(b.swN) : 0.013;
      const S = Number(b.swSlope);
      const depthRatio = Number(b.swDepthRatio);
      const sewerType = b.swSewerType === "surface_water" ? "surface_water" : "foul";
      const vMax = b.swVMax != null ? Number(b.swVMax) : 3.0;

      if (!(n > 0) || !(vMax > 0)) return null;
      if (b.swVMin != null && !(Number(b.swVMin) > 0)) return null;
      // v_min is sent only when explicitly set — otherwise the engine
      // applies the sewer-type default (foul 0.75, surface water 1.0 m/s).
      const input: Record<string, unknown> = { solve_for: solveFor, n, sewer_type: sewerType, v_max: vMax };
      if (b.swVMin != null) input.v_min = Number(b.swVMin);
      // The design flow comes from the rational-runoff peak carried forward
      // OR given directly — never both. The unit applies to the direct Q
      // only; a carried-forward Qp is already in m³/s.
      const upstream = buildUpstream(b);
      const flowOk = Q > 0 || upstream;
      if (upstream) input.upstream = upstream;
      else if (Q > 0) {
        input.Q_design = Q;
        if (b.swQUnit === "L/s" || b.swQUnit === "m3/day") input.Q_unit = b.swQUnit;
      }
      if (solveFor === "check") {
        if (!(D > 0) || !(S > 0)) return null;
        input.D = D;
        input.bed_slope = S;
        if (depthRatio > 0 && depthRatio <= 1) input.depth_ratio = depthRatio;
      } else if (solveFor === "diameter") {
        if (!flowOk || !(S > 0)) return null;
        input.bed_slope = S;
      } else if (solveFor === "slope") {
        if (!flowOk || !(D > 0)) return null;
        input.D = D;
        if (depthRatio > 0 && depthRatio <= 1) input.depth_ratio = depthRatio;
      } else {
        return null;
      }
      return input;
    },
    inputsSummary: (b) => {
      const solveFor = (b.swSolveFor as string) ?? "check";
      const solveLabel: Record<string, string> = {
        check: "Check a built pipe",
        diameter: "Design diameter D",
        slope: "Design slope S",
      };
      const rows: { label: string; value: string }[] = [
        { label: "Solve for", value: solveLabel[solveFor] ?? solveFor },
      ];
      if (solveFor !== "diameter") rows.push({ label: "Diameter D", value: `${b.swDiameter ?? "?"} m` });
      if (solveFor !== "check") {
        const up = buildUpstream(b);
        if (up) rows.push({ label: "Carried forward", value: `${up.label ?? up.output_key} = ${up.value} ${up.unit} (from ${up.module_key})` });
        else rows.push({ label: "Design flow Q", value: `${b.swQDesign ?? "?"} ${b.swQUnit === "L/s" ? "L/s" : b.swQUnit === "m3/day" ? "m³/day" : "m³/s"}` });
      }
      rows.push({ label: "Manning n", value: `${b.swN ?? 0.013}` });
      if (solveFor !== "slope") rows.push({ label: "Bed slope S", value: `${b.swSlope ?? "?"} m/m` });
      if (solveFor !== "diameter" && b.swDepthRatio != null)
        rows.push({ label: "Depth ratio y/D", value: `${b.swDepthRatio}` });
      const sewerType = b.swSewerType === "surface_water" ? "surface_water" : "foul";
      rows.push({ label: "Sewer type", value: sewerType === "surface_water" ? "Surface water" : "Foul" });
      const vMinEff = b.swVMin ?? (sewerType === "surface_water" ? 1.0 : 0.75);
      rows.push({ label: "Velocity limits", value: `${vMinEff}–${b.swVMax ?? 3.0} m/s` });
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
      // H13 — unit fields (only sent when non-default).
      if (b.csLoadUnit === "N") inputs.load_unit = "N";
      if (b.csSpecifiedStrengthUnit === "kPa") inputs.specified_strength_unit = "kPa";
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
          ? [{ label: "Specified strength f_ck", value: `${b.specifiedStrength} ${b.csSpecifiedStrengthUnit === "kPa" ? "kPa" : "MPa"}` }]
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
      // H13 — unit fields (only sent when non-default).
      if (b.flexSpanUnit === "m") inputs.span_unit = "m";
      if (b.flexWidthUnit === "m") inputs.width_unit = "m";
      if (b.flexDepthUnit === "m") inputs.depth_unit = "m";
      if (b.flexLoadUnit === "N") inputs.load_unit = "N";
      if (b.flexSpecifiedStrengthUnit === "kPa") inputs.specified_strength_unit = "kPa";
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
        { label: "Span L", value: `${b.flexSpan ?? "?"} ${b.flexSpanUnit === "m" ? "m" : "mm"}` },
        { label: "Prism width b", value: `${b.flexWidth ?? "?"} mm` },
        { label: "Prism depth d", value: `${b.flexDepth ?? "?"} ${b.flexDepthUnit === "m" ? "m" : "mm"}` },
        { label: "Lower-fractile factor k", value: `${b.flexFractileK ?? 1.64}` },
        ...(b.flexSpecifiedStrength != null && Number(b.flexSpecifiedStrength) > 0
          ? [{ label: "Specified minimum f_r", value: `${b.flexSpecifiedStrength} ${b.flexSpecifiedStrengthUnit === "kPa" ? "kPa" : "MPa"}` }]
          : []),
        ...specimens.map((s, i) => ({
          label: `Specimen ${i + 1} — failure load`,
          value: `${s.failureLoad} kN`,
        })),
      ];
    },
  },
  "mat.aggregate_grading": {
    engineKey: "mat.aggregate_grading",
    domain: "materials",
    fallback: AGGREGATE_GRADING_EXAMPLE,
    defaultStandard: AGGREGATE_GRADING_EXAMPLE.provenance.standard,
    buildInputs: (b) => {
      const sieves = (Array.isArray(b.agSieves) ? b.agSieves : []).filter(
        (s) => Number(s.size) > 0 && Number(s.retained) >= 0,
      );
      if (sieves.length < 2) return null; // schema needs ≥2 sieves
      const total = sieves.reduce((acc, s) => acc + Number(s.retained), 0) + Number(b.agPan ?? 0);
      if (!(total > 0)) return null;
      const inputs: Record<string, unknown> = {
        aggregate_type: b.agType === "coarse" ? "coarse" : "fine",
        sieves: sieves.map((s) => ({ size_mm: Number(s.size), mass_retained_g: Number(s.retained) })),
        pan_mass_g: Number(b.agPan ?? 0),
      };
      // H13 — unit fields (only sent when non-default).
      if (b.agSieveUnit === "m") inputs.sieve_unit = "m";
      const envelope = (Array.isArray(b.agEnvelope) ? b.agEnvelope : []).filter(
        (e) => Number(e.size) > 0 && Number(e.minPassing) <= Number(e.maxPassing),
      );
      if (envelope.length > 0) {
        inputs.envelope = envelope.map((e) => ({
          size_mm: Number(e.size),
          min_passing_pct: Number(e.minPassing),
          max_passing_pct: Number(e.maxPassing),
        }));
      }
      if (b.agFmMin != null && Number(b.agFmMin) >= 0) inputs.fm_min = Number(b.agFmMin);
      if (b.agFmMax != null && Number(b.agFmMax) >= 0) inputs.fm_max = Number(b.agFmMax);
      return inputs;
    },
    inputsSummary: (b) => {
      const sieves = Array.isArray(b.agSieves) ? b.agSieves : [];
      const envelope = Array.isArray(b.agEnvelope) ? b.agEnvelope : [];
      return [
        { label: "Aggregate type", value: b.agType === "coarse" ? "Coarse" : "Fine" },
        { label: "Pan mass", value: `${b.agPan ?? 0} g` },
        ...(envelope.length > 0
          ? [{ label: "Specified envelope", value: `${envelope.length} band(s) supplied` }]
          : []),
        ...sieves.map((s, i) => ({
          label: `Sieve ${i + 1} — ${s.size} mm retained`,
          value: `${s.retained} g`,
        })),
      ];
    },
  },
  "mat.steel_tensile": {
    engineKey: "mat.steel_tensile",
    domain: "materials",
    fallback: STEEL_TENSILE_EXAMPLE,
    defaultStandard: STEEL_TENSILE_EXAMPLE.provenance.standard,
    buildInputs: (b) => {
      const shape = b.tsShape === "rectangular" ? "rectangular" : "round";
      const gauge = Number(b.tsGaugeLength);
      const py = Number(b.tsYieldLoad);
      const pmax = Number(b.tsMaxLoad);
      const lu = Number(b.tsFinalLength);
      if (!(gauge > 0 && py > 0 && pmax > 0 && lu > 0)) return null;
      const inputs: Record<string, unknown> = {
        shape,
        gauge_length_mm: gauge,
        yield_load_kN: py,
        max_load_kN: pmax,
        final_length_mm: lu,
      };
      // H13 — unit fields (only sent when non-default).
      if (b.tsDiameterUnit === "m") inputs.diameter_unit = "m";
      if (b.tsWidthUnit === "m") inputs.width_unit = "m";
      if (b.tsThicknessUnit === "m") inputs.thickness_unit = "m";
      if (b.tsGaugeLengthUnit === "m") inputs.gauge_length_unit = "m";
      if (b.tsYieldLoadUnit === "N") inputs.yield_load_unit = "N";
      if (b.tsMaxLoadUnit === "N") inputs.max_load_unit = "N";
      if (b.tsFinalLengthUnit === "m") inputs.final_length_unit = "m";
      if (b.tsMinYieldUnit === "kPa") inputs.min_yield_unit = "kPa";
      if (b.tsMinUltimateUnit === "kPa") inputs.min_ultimate_unit = "kPa";
      if (shape === "round") {
        if (!(Number(b.tsDiameter) > 0)) return null;
        inputs.diameter_mm = Number(b.tsDiameter);
      } else {
        if (!(Number(b.tsWidth) > 0 && Number(b.tsThickness) > 0)) return null;
        inputs.width_mm = Number(b.tsWidth);
        inputs.thickness_mm = Number(b.tsThickness);
      }
      const elastic = (Array.isArray(b.tsElastic) ? b.tsElastic : []).filter(
        (r) => Number(r.load) > 0 && Number(r.extension) > 0,
      );
      if (elastic.length >= 2) {
        inputs.elastic_readings = elastic.map((r) => ({ load_kN: Number(r.load), extension_mm: Number(r.extension) }));
      }
      if (b.tsMinYield != null && Number(b.tsMinYield) > 0) inputs.min_yield_mpa = Number(b.tsMinYield);
      if (b.tsMinUltimate != null && Number(b.tsMinUltimate) > 0) inputs.min_ultimate_mpa = Number(b.tsMinUltimate);
      if (b.tsMinElongation != null && Number(b.tsMinElongation) > 0) inputs.min_elongation_pct = Number(b.tsMinElongation);
      return inputs;
    },
    inputsSummary: (b) => {
      const elastic = Array.isArray(b.tsElastic) ? b.tsElastic : [];
      return [
        { label: "Coupon shape", value: b.tsShape === "rectangular" ? "Rectangular (flat)" : "Round bar" },
        ...(b.tsShape === "rectangular"
          ? [{ label: "Section", value: `${b.tsWidth ?? "?"} × ${b.tsThickness ?? "?"} mm` }]
          : [{ label: "Bar diameter d", value: `${b.tsDiameter ?? "?"} ${b.tsDiameterUnit === "m" ? "m" : "mm"}` }]),
        { label: "Gauge length L_0", value: `${b.tsGaugeLength ?? "?"} ${b.tsGaugeLengthUnit === "m" ? "m" : "mm"}` },
        { label: "Yield load P_y", value: `${b.tsYieldLoad ?? "?"} ${b.tsYieldLoadUnit === "N" ? "N" : "kN"}` },
        { label: "Maximum load P_max", value: `${b.tsMaxLoad ?? "?"} ${b.tsMaxLoadUnit === "N" ? "N" : "kN"}` },
        { label: "Gauge length after fracture L_u", value: `${b.tsFinalLength ?? "?"} ${b.tsFinalLengthUnit === "m" ? "m" : "mm"}` },
        ...(elastic.length > 0
          ? [{ label: "Elastic readings", value: `${elastic.length} (load, extension) pairs` }]
          : []),
        ...(b.tsMinYield != null || b.tsMinUltimate != null || b.tsMinElongation != null
          ? [{
              label: "Specified minima",
              value: [
                b.tsMinYield != null ? `f_y ≥ ${b.tsMinYield} ${b.tsMinYieldUnit === "kPa" ? "kPa" : "MPa"}` : null,
                b.tsMinUltimate != null ? `f_u ≥ ${b.tsMinUltimate} ${b.tsMinUltimateUnit === "kPa" ? "kPa" : "MPa"}` : null,
                b.tsMinElongation != null ? `A ≥ ${b.tsMinElongation}%` : null,
              ].filter(Boolean).join(" · "),
            }]
          : []),
      ];
    },
  },
  "mat.slump": {
    engineKey: "mat.slump",
    domain: "materials",
    fallback: SLUMP_EXAMPLE,
    defaultStandard: SLUMP_EXAMPLE.provenance.standard,
    buildInputs: (b) => {
      const slump = Number(b.smSlump);
      if (!Number.isFinite(slump) || slump < 0) return null;
      const inputs: Record<string, unknown> = {
        slump_mm: slump,
        slump_type: b.smType === "shear" || b.smType === "collapse" ? b.smType : "true",
      };
      // H13 — unit fields (only sent when non-default).
      if (b.smSlumpUnit === "m") inputs.slump_unit = "m";
      if (b.smSpecifiedClass) inputs.specified_class = b.smSpecifiedClass;
      return inputs;
    },
    inputsSummary: (b) => [
      { label: "Measured slump", value: `${b.smSlump ?? "?"} ${b.smSlumpUnit === "m" ? "m" : "mm"}` },
      { label: "Slump type", value: b.smType === "shear" ? "Shear" : b.smType === "collapse" ? "Collapse" : "True" },
      ...(b.smSpecifiedClass ? [{ label: "Specified class", value: `${b.smSpecifiedClass}` }] : []),
    ],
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
      // H13 — unit fields (only sent when non-default).
      if (b.lengthsUnit === "mm") inputs.lengths_unit = "mm";
      if (b.lengthUnit) inputs.length_unit = b.lengthUnit;
      // A project-specified minimum relative precision (1:X) is optional: the
      // engine judges the RAW closure against it and withholds the adjustment
      // when it fails. Omit it and the precision is reported without an
      // acceptance assessment.
      const minPrecision = b.travMinPrecision != null ? Number(b.travMinPrecision) : NaN;
      if (Number.isFinite(minPrecision) && minPrecision > 0) inputs.min_precision = minPrecision;
      return inputs;
    },
    inputsSummary: (b) => {
      const legs = Array.isArray(b.legs) ? b.legs : [];
      const u = b.lengthUnit ?? "m";
      const rows = [
        {
          label: "Start station (E, N)",
          value: `${b.startEasting ?? 0}, ${b.startNorthing ?? 0} ${u}`,
        },
        ...legs.map((l, i) => ({
          label: `Leg ${i + 1} — bearing / length`,
          value: `${l.bearing}° · ${l.length} ${u}`,
        })),
      ];
      if (b.travMinPrecision != null && Number(b.travMinPrecision) > 0)
        rows.push({ label: "Minimum relative precision (project)", value: `1:${b.travMinPrecision}` });
      return rows;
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
      // H13 — unit fields (only sent when non-default).
      if (b.lengthsUnit === "mm") inputs.lengths_unit = "mm";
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
  "trn.horizontal_curve": {
    engineKey: "trn.horizontal_curve",
    domain: "transportation",
    fallback: HORIZONTAL_CURVE_EXAMPLE,
    defaultStandard: HORIZONTAL_CURVE_EXAMPLE.provenance.standard,
    buildInputs: (b) => {
      const mode = b.hcSolveFor ?? "min_radius";
      const V = b.hcDesignSpeed != null ? Number(b.hcDesignSpeed) : null;
      const R = b.hcRadius != null ? Number(b.hcRadius) : null;
      const e = b.hcSuperelevation != null ? Number(b.hcSuperelevation) : null;
      // Well-posedness mirrors the engine schema (_well_posed) so an incomplete
      // form returns the honest "insufficient inputs" state, not a 422.
      const needSpeed =
        mode === "min_radius" || mode === "superelevation" || mode === "side_friction";
      const needRadius =
        mode === "superelevation" || mode === "safe_speed" || mode === "side_friction";
      const needE = mode === "safe_speed" || mode === "side_friction";
      if (needSpeed && !(V != null && Number.isFinite(V) && V > 0)) return null;
      if (needRadius && !(R != null && Number.isFinite(R) && R > 0)) return null;
      if (needE && !(e != null && Number.isFinite(e))) return null;
      const inputs: Record<string, unknown> = {
        unit_system: b.hcUnitSystem === "us_customary" ? "us_customary" : "metric",
        solve_for: mode,
      };
      if (V != null && Number.isFinite(V) && V > 0) inputs.design_speed = V;
      if (R != null && Number.isFinite(R) && R > 0) inputs.radius = R;
      if (e != null && Number.isFinite(e)) inputs.superelevation = e;
      if (b.hcEMax != null && Number(b.hcEMax) > 0) inputs.e_max = Number(b.hcEMax);
      if (b.hcSideFrictionMax != null && Number(b.hcSideFrictionMax) > 0)
        inputs.side_friction_max = Number(b.hcSideFrictionMax);
      if (b.hcSightDistance != null && Number(b.hcSightDistance) > 0)
        inputs.sight_distance = Number(b.hcSightDistance);
      // Runoff length needs BOTH the rotated width and the relative gradient; the
      // schema rejects a lone lane_width, so send the pair only when complete.
      const w = b.hcLaneWidth != null ? Number(b.hcLaneWidth) : null;
      const grad = b.hcRelativeGradient != null ? Number(b.hcRelativeGradient) : null;
      if (w != null && w > 0 && grad != null && grad > 0) {
        inputs.lane_width = w;
        inputs.relative_gradient = grad;
        if (b.hcNumLanesRotated != null && Number(b.hcNumLanesRotated) > 0)
          inputs.num_lanes_rotated = Number(b.hcNumLanesRotated);
      }
      return inputs;
    },
    inputsSummary: (b) => {
      const metric = b.hcUnitSystem !== "us_customary";
      const su = metric ? "km/h" : "mph";
      const lu = metric ? "m" : "ft";
      const mode = b.hcSolveFor ?? "min_radius";
      const modeLabel =
        (
          {
            min_radius: "Minimum radius",
            superelevation: "Required superelevation",
            safe_speed: "Safe speed of a built curve",
            side_friction: "Side-friction check",
          } as Record<string, string>
        )[mode] ?? mode;
      const rows: { label: string; value: string }[] = [
        { label: "Solve for", value: modeLabel },
      ];
      if (b.hcDesignSpeed != null)
        rows.push({ label: "Design speed V", value: `${b.hcDesignSpeed} ${su}` });
      if (b.hcRadius != null) rows.push({ label: "Curve radius R", value: `${b.hcRadius} ${lu}` });
      if (b.hcSuperelevation != null)
        rows.push({ label: "Superelevation e", value: `${b.hcSuperelevation}` });
      rows.push({ label: "Max superelevation e_max", value: `${b.hcEMax ?? 0.07}` });
      rows.push({
        label: "Side-friction f_max",
        value: b.hcSideFrictionMax != null ? `${b.hcSideFrictionMax}` : "AASHTO table",
      });
      if (b.hcSightDistance != null)
        rows.push({ label: "Sight distance S", value: `${b.hcSightDistance} ${lu}` });
      if (b.hcLaneWidth != null && b.hcRelativeGradient != null) {
        rows.push({ label: "Rotated width w", value: `${b.hcLaneWidth} ${lu}` });
        rows.push({ label: "Lanes rotated n", value: `${b.hcNumLanesRotated ?? 1}` });
        rows.push({ label: "Relative gradient Δ", value: `${b.hcRelativeGradient}` });
      }
      return rows;
    },
  },
  "transport.pavement_traffic": {
    engineKey: "transport.pavement_traffic",
    domain: "transportation",
    fallback: PAVEMENT_TRAFFIC_EXAMPLE,
    defaultStandard: PAVEMENT_TRAFFIC_EXAMPLE.provenance.standard,
    buildInputs: (b) => {
      const aadt = Number(b.ptAADT);
      const tf = Number(b.ptTF);
      const growth = b.ptGrowth != null ? Number(b.ptGrowth) : NaN;
      const life = Number(b.ptLife);
      const axles = buildAxles(b);
      // AADT, growth and life are always required; the truck factor comes
      // from the axle loads OR directly — never both. The distributions
      // default in the engine (0.5 / 0.8) when omitted. pct_heavy = 0 is
      // meaningful — the engine flags the zero-traffic road as an anomaly
      // with results, so it passes through.
      if (!(aadt > 0 && life > 0)) return null;
      if (!(axles || tf > 0)) return null;
      if (!Number.isFinite(growth) || growth < 0) return null;
      const pct = b.ptPctHeavy != null ? Number(b.ptPctHeavy) : NaN;
      if (!Number.isFinite(pct) || pct < 0 || pct > 100) return null;
      const inputs: Record<string, unknown> = {
        code: "AASHTO",
        AADT: aadt,
        pct_heavy: pct,
        growth_rate: growth,
        design_life: life,
      };
      // H13 — unit fields (only sent when non-default).
      if (b.ptAxleLoadUnit === "N") inputs.axle_load_unit = "N";
      if (axles) inputs.axles = axles;
      else inputs.truck_factor = tf;
      if (b.ptDD != null && Number(b.ptDD) > 0 && Number(b.ptDD) <= 1)
        inputs.directional_distribution = Number(b.ptDD);
      if (b.ptLDF != null && Number(b.ptLDF) > 0 && Number(b.ptLDF) <= 1)
        inputs.lane_distribution = Number(b.ptLDF);
      return inputs;
    },
    inputsSummary: (b) => {
      const rows: { label: string; value: string }[] = [
        { label: "Design standard", value: "AASHTO 1993" },
        { label: "AADT", value: `${b.ptAADT ?? "?"} veh/day` },
        { label: "Heavy vehicles", value: `${b.ptPctHeavy ?? "?"}% of AADT` },
        { label: "Directional distribution", value: `${b.ptDD ?? 0.5}` },
        { label: "Lane distribution factor", value: `${b.ptLDF ?? 0.8}` },
        ...(buildAxles(b)
          ? [{ label: "Axle loads", value: buildAxles(b)!.map((a) => `${a.kind} ${a.load_kn} kN`).join(" + ") }]
          : [{ label: "Truck factor", value: `${b.ptTF ?? "?"} ESALs/HV` }]),
        { label: "Growth rate r", value: `${b.ptGrowth ?? "?"}%/year` },
        { label: "Design life n", value: `${b.ptLife ?? "?"} years` },
      ];
      return rows;
    },
  },
  "transport.pavement_flexible": {
    engineKey: "transport.pavement_flexible",
    domain: "transportation",
    fallback: PAVEMENT_FLEXIBLE_EXAMPLE,
    defaultStandard: PAVEMENT_FLEXIBLE_EXAMPLE.provenance.standard,
    buildInputs: (b) => {
      const w18 = Number(b.pvW18);
      const cbr = Number(b.pvCBR);
      const a1 = Number(b.pvA1);
      const d1 = Number(b.pvD1);
      const upstream = buildUpstream(b);
      // Traffic, subgrade and the surface layer are always required; the
      // base and subbase are optional (omitted = no such layer). The design
      // ESALs come from the pavement-traffic run carried forward OR given
      // directly — never both.
      if (!(cbr > 0 && a1 > 0 && d1 > 0)) return null;
      if (!(upstream || w18 > 0)) return null;
      const inputs: Record<string, unknown> = {
        code: "AASHTO",
        CBR: cbr,
        a1,
        D1_mm: d1,
      };
      // H13 — unit fields (only sent when non-default).
      if (b.pvD1Unit === "m") inputs.D1_unit = "m";
      if (b.pvD2Unit === "m") inputs.D2_unit = "m";
      if (b.pvD3Unit === "m") inputs.D3_unit = "m";
      if (upstream) inputs.upstream = upstream;
      else inputs.W18 = w18;
      if (b.pvReliability != null && Number(b.pvReliability) > 0)
        inputs.reliability = Number(b.pvReliability);
      if (b.pvS0 != null && Number(b.pvS0) > 0) inputs.S0 = Number(b.pvS0);
      if (b.pvP0 != null && Number(b.pvP0) > 0) inputs.p0 = Number(b.pvP0);
      if (b.pvPt != null && Number(b.pvPt) > 0) inputs.pt = Number(b.pvPt);
      if (b.pvD2 != null && Number(b.pvD2) > 0) {
        inputs.D2_mm = Number(b.pvD2);
        if (b.pvA2 != null && Number(b.pvA2) > 0) inputs.a2 = Number(b.pvA2);
        if (b.pvM2 != null && Number(b.pvM2) > 0) inputs.m2 = Number(b.pvM2);
      }
      if (b.pvD3 != null && Number(b.pvD3) > 0) {
        inputs.D3_mm = Number(b.pvD3);
        if (b.pvA3 != null && Number(b.pvA3) > 0) inputs.a3 = Number(b.pvA3);
        if (b.pvM3 != null && Number(b.pvM3) > 0) inputs.m3 = Number(b.pvM3);
      }
      return inputs;
    },
    inputsSummary: (b) => {
      const up = buildUpstream(b);
      const rows: { label: string; value: string }[] = [
        { label: "Design standard", value: "AASHTO 1993" },
        ...(up
          ? [{ label: "Carried forward", value: `${up.label ?? up.output_key} = ${up.value} ${up.unit} (from ${up.module_key})` }]
          : [{ label: "Design ESALs W₁₈", value: `${b.pvW18 ?? "?"} ESALs` }]),
        { label: "Subgrade CBR", value: `${b.pvCBR ?? "?"}%` },
        { label: "Reliability R", value: `${b.pvReliability ?? 90}%` },
        { label: "Overall standard deviation S₀", value: `${b.pvS0 ?? 0.45}` },
        { label: "Serviceability p₀ / p_t", value: `${b.pvP0 ?? 4.2} / ${b.pvPt ?? 2.5}` },
        { label: "Surface", value: `${b.pvD1 ?? "?"} mm (a₁ = ${b.pvA1 ?? "?"})` },
      ];
      if (b.pvD2 != null)
        rows.push({ label: "Base", value: `${b.pvD2} mm (a₂ = ${b.pvA2 ?? 0.14}, m₂ = ${b.pvM2 ?? 1.0})` });
      if (b.pvD3 != null)
        rows.push({ label: "Subbase", value: `${b.pvD3} mm (a₃ = ${b.pvA3 ?? 0.11}, m₃ = ${b.pvM3 ?? 1.0})` });
      return rows;
    },
  },
  "transport.pavement_rigid": {
    engineKey: "transport.pavement_rigid",
    domain: "transportation",
    fallback: PAVEMENT_RIGID_EXAMPLE,
    defaultStandard: PAVEMENT_RIGID_EXAMPLE.provenance.standard,
    buildInputs: (b) => {
      const h = Number(b.prH);
      const k = Number(b.prK);
      const P = Number(b.prP);
      const fr = Number(b.prFr);
      // Slab, subgrade, load and strength are always required; E, μ and
      // the contact radius default in the engine (30,000 MPa, 0.15, 150 mm).
      if (!(h > 0 && k > 0 && P > 0 && fr > 0)) return null;
      const inputs: Record<string, unknown> = {
        code: "AASHTO",
        h,
        k,
        P,
        f_r: fr,
      };
      // H13 — unit fields (only sent when non-default).
      if (b.prEUnit === "kPa") inputs.E_unit = "kPa";
      if (b.prHUnit === "m") inputs.h_unit = "m";
      if (b.prPUnit === "N") inputs.P_unit = "N";
      if (b.prAUnit === "m") inputs.a_unit = "m";
      if (b.prFRUnit === "kPa") inputs.f_r_unit = "kPa";
      if (b.prE != null && Number(b.prE) > 0) inputs.E = Number(b.prE);
      if (b.prMu != null && Number(b.prMu) >= 0 && Number(b.prMu) < 0.5)
        inputs.mu = Number(b.prMu);
      if (b.prA != null && Number(b.prA) > 0) inputs.a = Number(b.prA);
      return inputs;
    },
    inputsSummary: (b) => {
      const rows: { label: string; value: string }[] = [
        { label: "Design standard", value: "AASHTO 1993" },
        { label: "Concrete modulus E", value: `${b.prE ?? 30000} ${b.prEUnit === "kPa" ? "kPa" : "MPa"}` },
        { label: "Slab thickness h", value: `${b.prH ?? "?"} ${b.prHUnit === "m" ? "m" : "mm"}` },
        { label: "Subgrade reaction k", value: `${b.prK ?? "?"} MPa/mm` },
        { label: "Poisson's ratio μ", value: `${b.prMu ?? 0.15}` },
        { label: "Wheel load P", value: `${b.prP ?? "?"} ${b.prPUnit === "N" ? "N" : "kN"}` },
        { label: "Contact radius a", value: `${b.prA ?? 150} ${b.prAUnit === "m" ? "m" : "mm"}` },
        { label: "Flexural strength f_r", value: `${b.prFr ?? "?"} ${b.prFRUnit === "kPa" ? "kPa" : "MPa"}` },
      ];
      return rows;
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
      // H13 — unit fields (only sent when non-default).
      if (b.lengthsUnit === "mm") inputs.lengths_unit = "mm";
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
      const tempC = Number(b.dsTempC);
      // The BOD load and both rate constants must be positive to define a
      // sag; the saturation DO comes from the stream temperature (0–40 °C)
      // OR given directly — never both. The initial deficit defaults to 0
      // and velocity is optional. Validity constraints (kr > kd, D0 ≤ DO_sat)
      // are the engine validator's to enforce, so a bad-but-complete run
      // gets its specific error.
      if (!(l0 > 0 && kd > 0 && kr > 0)) return null;
      const hasTemp = b.dsTempC != null && tempC >= 0 && tempC <= 40;
      const hasSat = doSat > 0;
      if (!(hasTemp || hasSat)) return null;
      const d0 = b.d0 != null && Number(b.d0) >= 0 ? Number(b.d0) : 0;
      const inputs: Record<string, unknown> = { l0, d0, kd, kr };
      if (hasTemp) inputs.temperature_c = tempC;
      else inputs.do_sat = doSat;
      if (b.velocity != null && Number(b.velocity) > 0) inputs.velocity = Number(b.velocity);
      return inputs;
    },
    inputsSummary: (b) => [
      { label: "Ultimate BOD at mix L₀", value: `${b.l0 ?? "?"} mg/L` },
      { label: "Initial DO deficit D₀", value: `${b.d0 ?? 0} mg/L` },
      { label: "Deoxygenation rate k_d", value: `${b.kd ?? "?"} 1/day` },
      { label: "Reaeration rate k_r", value: `${b.kr ?? "?"} 1/day` },
      ...(b.dsTempC != null && Number(b.dsTempC) >= 0 && Number(b.dsTempC) <= 40
        ? [{ label: "Stream temperature", value: `${b.dsTempC} °C (DO_sat from the Benson–Krause lookup)` }]
        : [{ label: "Saturation DO", value: `${b.doSat ?? "?"} mg/L` }]),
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
      // H13 — unit fields (only sent when non-default).
      if (b.hjY1Unit === "mm") inputs.y1_unit = "mm";
      if (b.g != null && Number(b.g) > 0) inputs.g = Number(b.g);
      return inputs;
    },
    inputsSummary: (b) => [
      { label: "Upstream depth y₁", value: `${b.y1 ?? "?"} m` },
      { label: "Unit discharge q", value: `${b.q ?? "?"} m²/s` },
      { label: "Gravity g", value: `${b.g ?? 9.81} m/s²` },
    ],
  },
  "env.sedimentation": {
    engineKey: "env.sedimentation",
    domain: "environmental",
    fallback: SEDIMENTATION_EXAMPLE,
    defaultStandard: SEDIMENTATION_EXAMPLE.provenance.standard,
    buildInputs: (b) => {
      const solveFor =
        b.sedSolveFor === "velocity" || b.sedSolveFor === "area" || b.sedSolveFor === "diameter"
          ? b.sedSolveFor
          : "efficiency";
      const rhoP = Number(b.sedParticleDensity);
      if (!(rhoP > 0)) return null; // the particle density is always required

      const dia = b.sedDiameter != null ? Number(b.sedDiameter) : NaN;
      const flow = b.sedFlow != null ? Number(b.sedFlow) : NaN;
      const area = b.sedSurfaceArea != null ? Number(b.sedSurfaceArea) : NaN;
      const length = b.sedLength != null ? Number(b.sedLength) : NaN;
      const width = b.sedWidth != null ? Number(b.sedWidth) : NaN;
      const hasArea = area > 0 || (length > 0 && width > 0);

      // A given fluid must be lighter than the particle, else it rises (flotation,
      // not settling) — screen it here as the schema does.
      const fluidRho = b.sedFluidDensity != null ? Number(b.sedFluidDensity) : NaN;
      if (fluidRho > 0 && rhoP <= fluidRho) return null;

      const inputs: Record<string, unknown> = {
        solve_for: solveFor,
        drag_law: b.sedDragLaw === "stokes" ? "stokes" : "auto",
        particle_density: rhoP,
      };
      // H13 — unit fields (only sent when non-default).
      if (b.sedDiameterUnit === "m") inputs.diameter_unit = "m";
      if (b.sedFlowUnit === "L/s" || b.sedFlowUnit === "m3/s") inputs.flow_unit = b.sedFlowUnit;
      // Fluid: the temperature sets the water properties unless they are overridden.
      if (b.sedTemperature != null && Number(b.sedTemperature) >= 0) inputs.temperature = Number(b.sedTemperature);
      if (fluidRho > 0) inputs.fluid_density = fluidRho;
      if (b.sedFluidViscosity != null && Number(b.sedFluidViscosity) > 0) inputs.fluid_viscosity = Number(b.sedFluidViscosity);

      // The particle is the unknown only in the diameter solve; the basin surface is
      // the unknown only in the area solve. Everything the chosen question needs must
      // be supplied — mirror the schema's _well_posed guards so an incomplete form
      // gets the honest "insufficient inputs" fallback, not a 422.
      if (solveFor !== "diameter") {
        if (!(dia > 0)) return null;
        inputs.diameter = dia;
      }
      if (solveFor !== "velocity") {
        if (!(flow > 0)) return null;
        inputs.flow = flow;
        // Depth is optional (drives the detention time) across every basin solve.
        if (b.sedDepth != null && Number(b.sedDepth) > 0) inputs.depth = Number(b.sedDepth);
      }
      if (solveFor === "efficiency" || solveFor === "diameter") {
        if (!hasArea) return null;
        if (area > 0) inputs.surface_area = area;
        else {
          inputs.length = length;
          inputs.width = width;
        }
      }
      return inputs;
    },
    inputsSummary: (b) => {
      const solveFor =
        b.sedSolveFor === "velocity" || b.sedSolveFor === "area" || b.sedSolveFor === "diameter"
          ? b.sedSolveFor
          : "efficiency";
      const solveLabel: Record<string, string> = {
        efficiency: "Removal efficiency of a particle",
        velocity: "Terminal settling velocity",
        area: "Surface area for a design particle",
        diameter: "Smallest fully-removed particle",
      };
      const rows: { label: string; value: string }[] = [
        { label: "Solve for", value: solveLabel[solveFor] ?? solveFor },
      ];
      if (solveFor !== "diameter") rows.push({ label: "Particle diameter d", value: `${b.sedDiameter ?? "?"} ${b.sedDiameterUnit === "m" ? "m" : "mm"}` });
      rows.push({ label: "Particle density ρp", value: `${b.sedParticleDensity ?? "?"} kg/m³` });
      if (b.sedFluidViscosity != null && Number(b.sedFluidViscosity) > 0) {
        rows.push({ label: "Fluid viscosity μ", value: `${b.sedFluidViscosity} Pa·s` });
        if (b.sedFluidDensity != null) rows.push({ label: "Fluid density ρ", value: `${b.sedFluidDensity} kg/m³` });
      } else {
        rows.push({ label: "Water temperature T", value: `${b.sedTemperature ?? 20} °C` });
        if (b.sedFluidDensity != null && Number(b.sedFluidDensity) > 0) {
          rows.push({ label: "Fluid density ρ", value: `${b.sedFluidDensity} kg/m³` });
        }
      }
      if (b.sedDragLaw === "stokes") rows.push({ label: "Drag law", value: "Stokes (forced laminar)" });
      if (solveFor !== "velocity") {
        rows.push({ label: "Design flow Q", value: `${b.sedFlow ?? "?"} m³/d` });
        if (solveFor !== "area") {
          const areaVal =
            b.sedSurfaceArea != null
              ? `${b.sedSurfaceArea} m²`
              : b.sedLength != null && b.sedWidth != null
                ? `${b.sedLength} × ${b.sedWidth} m`
                : "?";
          rows.push({ label: "Surface area A", value: areaVal });
        }
        if (b.sedDepth != null && Number(b.sedDepth) > 0) rows.push({ label: "Basin depth H", value: `${b.sedDepth} m` });
      }
      return rows;
    },
  },
  "env.water_filtration": {
    engineKey: "env.water_filtration",
    domain: "environmental",
    fallback: WATER_FILTRATION_EXAMPLE,
    defaultStandard: WATER_FILTRATION_EXAMPLE.provenance.standard,
    buildInputs: (b) => {
      const solveFor = b.wfSolveFor === "check" ? "check" : "design";
      const flow = Number(b.wfFlow);
      const rate = Number(b.wfRate);
      const n = Number(b.wfNBeds);
      // Flow, rate and bed count are always required. In check mode the bed
      // area is the given being verified; in design mode it is the answer
      // and must not be sent (the engine refuses it there).
      if (!(flow > 0 && rate > 0 && Number.isInteger(n) && n >= 1)) return null;
      const inputs: Record<string, unknown> = {
        solve_for: solveFor,
        flow_m3_day: flow,
        filtration_rate: rate,
        n_beds: n,
      };
      // H13 — unit fields (only sent when non-default).
      if (b.wfFlowUnit === "L/s" || b.wfFlowUnit === "m3/s") inputs.flow_unit = b.wfFlowUnit;
      if (solveFor === "check") {
        const bedArea = Number(b.wfBedArea);
        if (!(bedArea > 0)) return null;
        inputs.bed_area = bedArea;
      }
      if (b.wfBackwashRate != null && Number(b.wfBackwashRate) > 0)
        inputs.backwash_rate = Number(b.wfBackwashRate);
      if (b.wfBackwashMin != null && Number(b.wfBackwashMin) > 0)
        inputs.backwash_duration_min = Number(b.wfBackwashMin);
      if (b.wfBackwashesPerDay != null && Number(b.wfBackwashesPerDay) >= 0)
        inputs.backwashes_per_day = Number(b.wfBackwashesPerDay);
      return inputs;
    },
    inputsSummary: (b) => {
      const rows: { label: string; value: string }[] = [
        { label: "Mode", value: b.wfSolveFor === "check" ? "Check given beds" : "Design — size the beds" },
        { label: "Design flow Q", value: `${b.wfFlow ?? "?"} ${b.wfFlowUnit === "L/s" ? "L/s" : b.wfFlowUnit === "m3/s" ? "m³/s" : "m³/day"}` },
        { label: "Filtration rate v", value: `${b.wfRate ?? "?"} m/h` },
        { label: "Number of filter beds", value: `${b.wfNBeds ?? "?"}` },
      ];
      if (b.wfSolveFor === "check")
        rows.push({ label: "Area per bed A_f", value: `${b.wfBedArea ?? "?"} m²` });
      rows.push({ label: "Backwash", value: `${b.wfBackwashRate ?? 30} m/h for ${b.wfBackwashMin ?? 10} min` });
      return rows;
    },
  },
  "env.water_disinfection": {
    engineKey: "env.water_disinfection",
    domain: "environmental",
    fallback: WATER_DISINFECTION_EXAMPLE,
    defaultStandard: WATER_DISINFECTION_EXAMPLE.provenance.standard,
    buildInputs: (b) => {
      const flow = Number(b.wdFlow);
      const demand = Number(b.wdDemand);
      const residual = Number(b.wdResidual);
      const t = Number(b.wdContactMin);
      const ctReq = Number(b.wdCtReq);
      const temperature = Number(b.wdTemperature);
      const ph = Number(b.wdPh);
      // Flow and contact time must be positive; demand and residual may be
      // zero (the engine's dose check refuses a zero dose). CT_req is either
      // a given regulatory value, or read from USEPA Table B-1 for the
      // temperature and pH — one of the two paths must be supplied.
      if (!(flow > 0 && t > 0)) return null;
      if (!(demand >= 0 && residual >= 0)) return null;
      const inputs: Record<string, unknown> = {
        flow_m3_day: flow,
        chlorine_demand: demand,
        residual_required: residual,
        contact_time_min: t,
      };
      // H13 — unit fields (only sent when non-default).
      if (b.wdFlowUnit === "L/s" || b.wdFlowUnit === "m3/s") inputs.flow_unit = b.wdFlowUnit;
      if (ctReq > 0) {
        inputs.ct_required = ctReq;
      } else if (
        Number.isFinite(temperature) &&
        temperature >= 0 &&
        temperature <= 25 &&
        Number.isFinite(ph) &&
        ph >= 6 &&
        ph <= 9 &&
        residual <= 3.0
      ) {
        inputs.temperature_c = temperature;
        inputs.ph = ph;
      } else {
        return null;
      }
      return inputs;
    },
    inputsSummary: (b) => [
      { label: "Design flow Q", value: `${b.wdFlow ?? "?"} ${b.wdFlowUnit === "L/s" ? "L/s" : b.wdFlowUnit === "m3/s" ? "m³/s" : "m³/day"}` },
      { label: "Chlorine demand", value: `${b.wdDemand ?? "?"} mg/L` },
      { label: "Required residual", value: `${b.wdResidual ?? "?"} mg/L at the tap` },
      { label: "Contact time t", value: `${b.wdContactMin ?? "?"} minutes` },
      b.wdCtReq != null && Number(b.wdCtReq) > 0
        ? { label: "Required CT", value: `${b.wdCtReq} mg·min/L (given)` }
        : {
            label: "Required CT",
            value: `from USEPA Table B-1 (${b.wdTemperature ?? "?"} °C, pH ${b.wdPh ?? "?"})`,
          },
    ],
  },
  "hyd.rational_runoff": {
    engineKey: "hyd.rational_runoff",
    domain: "hydraulics",
    fallback: HYDRO_RATIONAL_EXAMPLE,
    defaultStandard: HYDRO_RATIONAL_EXAMPLE.provenance.standard,
    buildInputs: (b) => {
      const area = Number(b.hrArea);
      const coeff = Number(b.hrCoeff);
      const path = Number(b.hrFlowPath);
      const slope = Number(b.hrSlope);
      const intensity = Number(b.hrIntensity);
      const idfA = Number(b.hrIdfA);
      const idfB = Number(b.hrIdfB);
      const idfC = Number(b.hrIdfC);
      const idfT = Number(b.hrIdfDuration);
      // Area, path, slope must be positive; the coefficient is a fraction
      // (0, 1]. The intensity comes from the local IDF coefficients
      // (a, b, c, duration) OR given directly — never both.
      if (!(area > 0 && path > 0 && slope > 0)) return null;
      if (!(coeff > 0 && coeff <= 1)) return null;
      const idf =
        idfA > 0 && idfB >= 0 && idfC > 0 && idfT > 0
          ? { a: idfA, b: idfB, c: idfC, duration_min: idfT }
          : null;
      if (!(idf || intensity > 0)) return null;
      const inputs: Record<string, unknown> = {
        area_km2: area,
        runoff_coefficient: coeff,
        flow_path_m: path,
        slope,
      };
      if (idf) inputs.idf = idf;
      else inputs.intensity_mm_hr = intensity;
      return inputs;
    },
    inputsSummary: (b) => {
      const idf =
        b.hrIdfA != null && Number(b.hrIdfA) > 0 &&
        b.hrIdfB != null && Number(b.hrIdfB) >= 0 &&
        b.hrIdfC != null && Number(b.hrIdfC) > 0 &&
        b.hrIdfDuration != null && Number(b.hrIdfDuration) > 0;
      return [
        { label: "Catchment area A", value: `${b.hrArea ?? "?"} km²` },
        { label: "Runoff coefficient C", value: `${b.hrCoeff ?? "?"}` },
        { label: "Longest flow path L", value: `${b.hrFlowPath ?? "?"} m` },
        { label: "Catchment slope S", value: `${b.hrSlope ?? "?"}` },
        ...(idf
          ? [{ label: "IDF coefficients", value: `a ${b.hrIdfA} · b ${b.hrIdfB ?? 0} min · c ${b.hrIdfC} · duration ${b.hrIdfDuration} min (i = a/(t+b)^c)` }]
          : [{ label: "Design intensity i", value: `${b.hrIntensity ?? "?"} mm/hr (IDF, duration = Tc)` }]),
      ];
    },
  },
  "hyd.unit_hydrograph": {
    engineKey: "hyd.unit_hydrograph",
    domain: "hydraulics",
    fallback: HYDRO_HYDROGRAPH_EXAMPLE,
    defaultStandard: HYDRO_HYDROGRAPH_EXAMPLE.provenance.standard,
    buildInputs: (b) => {
      const rainfall = Number(b.hhRainfall);
      const losses = Number(b.hhLosses);
      const area = Number(b.hhArea);
      const base = Number(b.hhBaseTime);
      // Rainfall, area and base time must be positive; losses may be zero
      // but must be smaller than the rainfall (the engine refuses a
      // non-positive excess).
      if (!(rainfall > 0 && area > 0 && base > 0)) return null;
      if (!(losses >= 0 && losses < rainfall)) return null;
      return {
        rainfall_mm: rainfall,
        losses_mm: losses,
        area_km2: area,
        base_time_hr: base,
      };
    },
    inputsSummary: (b) => [
      { label: "Storm rainfall P", value: `${b.hhRainfall ?? "?"} mm` },
      { label: "Losses L", value: `${b.hhLosses ?? "?"} mm` },
      { label: "Catchment area A", value: `${b.hhArea ?? "?"} km²` },
      { label: "Hydrograph base time T_b", value: `${b.hhBaseTime ?? "?"} hr` },
    ],
  },
  "hyd.flood_frequency": {
    engineKey: "hyd.flood_frequency",
    domain: "hydraulics",
    fallback: HYDRO_FLOOD_EXAMPLE,
    defaultStandard: HYDRO_FLOOD_EXAMPLE.provenance.standard,
    buildInputs: (b) => {
      const mean = Number(b.hfMean);
      const std = Number(b.hfStd);
      const t = Number(b.hfReturnPeriod);
      const n = Number(b.hfNYears);
      // Mean and spread must be positive, the return period greater than
      // 1 (T = 1 makes the reduced variate undefined), the record at
      // least 2 years.
      if (!(mean > 0 && std > 0 && t > 1)) return null;
      if (!(Number.isInteger(n) && n >= 2)) return null;
      const inputs: Record<string, unknown> = {
        mean,
        std_dev: std,
        return_period: t,
        n_years: n,
      };
      // H13 — unit fields (only sent when non-default).
      if (b.hfMeanUnit === "L/s") inputs.mean_unit = "L/s";
      if (b.hfStdDevUnit === "L/s") inputs.std_dev_unit = "L/s";
      return inputs;
    },
    inputsSummary: (b) => [
      { label: "Mean annual maximum", value: `${b.hfMean ?? "?"} ${b.hfMeanUnit === "L/s" ? "L/s" : "m³/s"}` },
      { label: "Standard deviation", value: `${b.hfStd ?? "?"} ${b.hfStdDevUnit === "L/s" ? "L/s" : "m³/s"}` },
      { label: "Return period T", value: `${b.hfReturnPeriod ?? "?"} years` },
      { label: "Record length", value: `${b.hfNYears ?? "?"} years` },
    ],
  },
  "hyd.infiltration": {
    engineKey: "hyd.infiltration",
    domain: "hydraulics",
    fallback: HYDRO_INFILTRATION_EXAMPLE,
    defaultStandard: HYDRO_INFILTRATION_EXAMPLE.provenance.standard,
    buildInputs: (b) => {
      const rainfall = Number(b.hiRainfall);
      const runoff = Number(b.hiRunoff);
      const duration = Number(b.hiDuration);
      // Rainfall and duration must be positive; runoff may be zero (a
      // catchment can keep the whole storm) but must not exceed the
      // rainfall (the engine refuses a broken water balance).
      if (!(rainfall > 0 && duration > 0)) return null;
      if (!(runoff >= 0 && runoff <= rainfall)) return null;
      return {
        rainfall_mm: rainfall,
        runoff_mm: runoff,
        duration_hr: duration,
      };
    },
    inputsSummary: (b) => [
      { label: "Storm rainfall P", value: `${b.hiRainfall ?? "?"} mm` },
      { label: "Runoff depth R", value: `${b.hiRunoff ?? "?"} mm` },
      { label: "Storm duration t", value: `${b.hiDuration ?? "?"} hr` },
    ],
  },
  "hyd.hydrostatic_pressure": {
    engineKey: "hyd.hydrostatic_pressure",
    domain: "hydraulics",
    fallback: FLUID_HYDROSTATIC_EXAMPLE,
    defaultStandard: FLUID_HYDROSTATIC_EXAMPLE.provenance.standard,
    buildInputs: (b) => {
      const rho = b.hpRho != null ? Number(b.hpRho) : 1000;
      const g = b.hpG != null ? Number(b.hpG) : 9.81;
      const depth = Number(b.hpDepth);
      const top = Number(b.hpTopDepth);
      const height = Number(b.hpGateHeight);
      const width = Number(b.hpGateWidth);
      const pAtm = b.hpPatm != null ? Number(b.hpPatm) : 101.3;
      // Depth, gate geometry and the atmosphere must all be positive;
      // the gate top may sit at the surface (0) but not above it.
      if (!(rho > 0 && g > 0 && depth > 0 && top >= 0 && height > 0 && width > 0 && pAtm > 0))
        return null;
      const inputs: Record<string, unknown> = {
        rho,
        g,
        depth,
        top_depth: top,
        gate_height: height,
        gate_width: width,
        p_atm: pAtm,
      };
      // H13 — unit fields (only sent when non-default).
      if (b.hpDepthUnit === "mm") inputs.depth_unit = "mm";
      if (b.hpTopDepthUnit === "mm") inputs.top_depth_unit = "mm";
      if (b.hpGateHeightUnit === "mm") inputs.gate_height_unit = "mm";
      if (b.hpGateWidthUnit === "mm") inputs.gate_width_unit = "mm";
      if (b.hpPAtmUnit === "MPa") inputs.p_atm_unit = "MPa";
      return inputs;
    },
    inputsSummary: (b) => [
      { label: "Fluid density ρ", value: `${b.hpRho ?? 1000} kg/m³` },
      { label: "Gravity g", value: `${b.hpG ?? 9.81} m/s²` },
      { label: "Depth h", value: `${b.hpDepth ?? "?"} ${b.hpDepthUnit === "mm" ? "mm" : "m"}` },
      { label: "Gate top depth", value: `${b.hpTopDepth ?? "?"} ${b.hpTopDepthUnit === "mm" ? "mm" : "m"}` },
      { label: "Gate height", value: `${b.hpGateHeight ?? "?"} ${b.hpGateHeightUnit === "mm" ? "mm" : "m"}` },
      { label: "Gate width", value: `${b.hpGateWidth ?? "?"} ${b.hpGateWidthUnit === "mm" ? "mm" : "m"}` },
      { label: "Atmospheric pressure", value: `${b.hpPatm ?? 101.3} kPa` },
    ],
  },
  "hyd.venturi_meter": {
    engineKey: "hyd.venturi_meter",
    domain: "hydraulics",
    fallback: FLUID_VENTURI_EXAMPLE,
    defaultStandard: FLUID_VENTURI_EXAMPLE.provenance.standard,
    buildInputs: (b) => {
      const D1 = Number(b.vnD1);
      const D2 = Number(b.vnD2);
      const Q = Number(b.vnDischarge);
      const rho = b.vnRho != null ? Number(b.vnRho) : 1000;
      const g = b.vnG != null ? Number(b.vnG) : 9.81;
      // Both diameters and the discharge must be positive, and the
      // throat must be narrower than the pipe (the engine refuses a
      // throat as wide as the pipe or wider).
      if (!(D1 > 0 && D2 > 0 && D2 < D1 && Q > 0 && rho > 0 && g > 0)) return null;
      const inputs: Record<string, unknown> = { D1, D2, Q, rho, g };
      // H13 — unit fields (only sent when non-default).
      if (b.vnD1Unit === "mm") inputs.D1_unit = "mm";
      if (b.vnD2Unit === "mm") inputs.D2_unit = "mm";
      if (b.vnQUnit === "L/s") inputs.Q_unit = "L/s";
      return inputs;
    },
    inputsSummary: (b) => [
      { label: "Upstream diameter D₁", value: `${b.vnD1 ?? "?"} m` },
      { label: "Throat diameter D₂", value: `${b.vnD2 ?? "?"} m` },
      { label: "Discharge Q", value: `${b.vnDischarge ?? "?"} m³/s` },
      { label: "Fluid density ρ", value: `${b.vnRho ?? 1000} kg/m³` },
    ],
  },
  "struct.axial_stress": {
    engineKey: "struct.axial_stress",
    domain: "structural",
    fallback: SOM_AXIAL_ENGINE_EXAMPLE,
    defaultStandard: SOM_AXIAL_ENGINE_EXAMPLE.provenance.standard,
    buildInputs: (b) => {
      const load = Number(b.axLoad);
      const area = Number(b.axArea);
      const section = buildSection(b);
      const modulus = Number(b.axModulus);
      const length = Number(b.axLength);
      const yieldMpa = Number(b.axYield);
      // Load must be non-zero (tension positive, compression negative);
      // modulus, length and yield must be positive; the cross-section
      // comes from its dimensions OR a direct area — never both.
      if (!(load !== 0 && modulus > 0 && length > 0 && yieldMpa > 0)) return null;
      if (!(section || area > 0)) return null;
      const inputs: Record<string, unknown> = {
        load_kn: load,
        modulus_gpa: modulus,
        length_m: length,
        yield_mpa: yieldMpa,
      };
      // H13 — unit fields (only sent when non-default).
      if (b.axForceUnit === "N") inputs.force_unit = "N";
      if (b.axLengthUnit === "mm") inputs.length_unit = "mm";
      if (b.axStressUnit === "kPa") inputs.stress_unit = "kPa";
      if (section) inputs.section = section;
      else inputs.area_mm2 = area;
      return inputs;
    },
    inputsSummary: (b) => [
      { label: "Axial load P", value: `${b.axLoad ?? "?"} ${b.axForceUnit === "N" ? "N" : "kN"} (${Number(b.axLoad) < 0 ? "compression" : "tension"})` },
      ...(buildSection(b)
        ? []
        : [{ label: "Cross-sectional area A", value: `${b.axArea ?? "?"} mm²` }]),
      { label: "Modulus of elasticity E", value: `${b.axModulus ?? "?"} GPa (steel)` },
      { label: "Bar length L", value: `${b.axLength ?? "?"} ${b.axLengthUnit === "mm" ? "mm" : "m"}` },
      { label: "Yield strength f_y", value: `${b.axYield ?? "?"} ${b.axStressUnit === "kPa" ? "kPa" : "MPa"} (S275 steel)` },
      ...derivationSummaryRows(b),
    ],
  },
  "struct.bending_stress": {
    engineKey: "struct.bending_stress",
    domain: "structural",
    fallback: SOM_BENDING_ENGINE_EXAMPLE,
    defaultStandard: SOM_BENDING_ENGINE_EXAMPLE.provenance.standard,
    buildInputs: (b) => {
      const moment = Number(b.bnMoment);
      const spanLoad = buildSpanLoad(b, "moment");
      const width = Number(b.bnWidth);
      const depth = Number(b.bnDepth);
      // Moment must be non-zero (sagging positive, hogging negative);
      // width and depth must be positive (rectangular section only). The
      // moment comes from the span load OR directly — never both.
      if (!(spanLoad || moment !== 0)) return null;
      if (!(width > 0 && depth > 0)) return null;
      const inputs: Record<string, unknown> = {
        width_mm: width,
        depth_mm: depth,
      };
      // H13 — unit fields (only sent when non-default).
      if (b.bnMomentUnit === "N·m") inputs.moment_unit = "N·m";
      if (b.bnLengthUnit === "m") inputs.length_unit = "m";
      if (spanLoad) inputs.span_load = spanLoad;
      else inputs.moment_knm = moment;
      return inputs;
    },
    inputsSummary: (b) => [
      ...(buildSpanLoad(b, "moment")
        ? []
        : [{ label: "Bending moment M", value: `${b.bnMoment ?? "?"} ${b.bnMomentUnit === "N·m" ? "N·m" : "kN·m"} (${Number(b.bnMoment) < 0 ? "hogging" : "sagging"})` }]),
      { label: "Section", value: `Rectangle, b = ${b.bnWidth ?? "?"} mm, d = ${b.bnDepth ?? "?"} mm` },
      ...derivationSummaryRows(b),
    ],
  },
  "struct.shear_stress": {
    engineKey: "struct.shear_stress",
    domain: "structural",
    fallback: SOM_SHEAR_ENGINE_EXAMPLE,
    defaultStandard: SOM_SHEAR_ENGINE_EXAMPLE.provenance.standard,
    buildInputs: (b) => {
      const shear = Number(b.ssShear);
      const spanLoad = buildSpanLoad(b, "shear");
      const width = Number(b.ssWidth);
      const depth = Number(b.ssDepth);
      // Shear must be non-zero; width and depth must be positive
      // (rectangular section only — the 1.5 factor belongs to rectangles).
      // The shear comes from the span load OR directly — never both.
      if (!(spanLoad || shear !== 0)) return null;
      if (!(width > 0 && depth > 0)) return null;
      const inputs: Record<string, unknown> = {
        width_mm: width,
        depth_mm: depth,
      };
      // H13 — unit fields (only sent when non-default).
      if (b.shrForceUnit === "N") inputs.force_unit = "N";
      if (b.shrLengthUnit === "m") inputs.length_unit = "m";
      if (spanLoad) inputs.span_load = spanLoad;
      else inputs.shear_kn = shear;
      return inputs;
    },
    inputsSummary: (b) => [
      ...(buildSpanLoad(b, "shear")
        ? []
        : [{ label: "Shear force V", value: `${b.ssShear ?? "?"} ${b.shrForceUnit === "N" ? "N" : "kN"}` }]),
      { label: "Section", value: `Rectangle, b = ${b.ssWidth ?? "?"} mm, d = ${b.ssDepth ?? "?"} mm` },
      ...derivationSummaryRows(b, "shear"),
    ],
  },
  "struct.torsion": {
    engineKey: "struct.torsion",
    domain: "structural",
    fallback: SOM_TORSION_ENGINE_EXAMPLE,
    defaultStandard: SOM_TORSION_ENGINE_EXAMPLE.provenance.standard,
    buildInputs: (b) => {
      const torque = Number(b.toTorque);
      const diameter = Number(b.toDiameter);
      const modulus = Number(b.toShearModulus);
      const length = Number(b.toLength);
      // Torque must be non-zero; diameter, shear modulus and length must
      // all be positive (solid circular shaft only).
      if (!(torque !== 0 && diameter > 0 && modulus > 0 && length > 0)) return null;
      const inputs: Record<string, unknown> = {
        torque_knm: torque,
        diameter_mm: diameter,
        shear_modulus_gpa: modulus,
        length_m: length,
      };
      // H13 — unit fields (only sent when non-default).
      if (b.toMomentUnit === "N·m") inputs.moment_unit = "N·m";
      if (b.toDiameterUnit === "m") inputs.diameter_unit = "m";
      if (b.toLengthUnit === "mm") inputs.length_unit = "mm";
      return inputs;
    },
    inputsSummary: (b) => [
      { label: "Torque T", value: `${b.toTorque ?? "?"} ${b.toMomentUnit === "N·m" ? "N·m" : "kN·m"}` },
      { label: "Shaft diameter d", value: `${b.toDiameter ?? "?"} ${b.toDiameterUnit === "m" ? "m" : "mm"} (solid circular)` },
      { label: "Shear modulus G", value: `${b.toShearModulus ?? "?"} GPa (steel)` },
      { label: "Shaft length L", value: `${b.toLength ?? "?"} ${b.toLengthUnit === "mm" ? "mm" : "m"}` },
    ],
  },
  "math.beam_calculus": {
    engineKey: "math.beam_calculus",
    domain: "mathematics",
    fallback: MATHS_BEAM_CALCULUS_ENGINE_EXAMPLE,
    defaultStandard: MATHS_BEAM_CALCULUS_ENGINE_EXAMPLE.provenance.standard,
    buildInputs: (b) => {
      const span = Number(b.bcSpan);
      const udl = Number(b.bcUdl);
      const intervals = b.bcIntervals == null ? null : Number(b.bcIntervals);
      // Span must be positive; the load must be non-zero (an unloaded beam
      // has no moment diagram to integrate). Intervals, when given, must be
      // an even integer ≥ 2 (Simpson's rule); omitted → the engine default 6.
      if (!(span > 0 && udl !== 0)) return null;
      if (intervals != null && !(Number.isInteger(intervals) && intervals % 2 === 0 && intervals >= 2)) return null;
      return {
        span_m: span,
        udl_kn_m: udl,
        ...(intervals != null ? { intervals } : {}),
      };
    },
    inputsSummary: (b) => {
      const n = b.bcIntervals ?? 6;
      const h = b.bcSpan != null && n ? b.bcSpan / n : null;
      return [
        { label: "Span L", value: `${b.bcSpan ?? "?"} m` },
        { label: "Uniform load w", value: `${b.bcUdl ?? "?"} kN/m (full span)` },
        { label: "Intervals n", value: `${n} (h = ${h ?? "?"} m)` },
      ];
    },
  },
  "math.linear_system_2x2": {
    engineKey: "math.linear_system_2x2",
    domain: "mathematics",
    fallback: MATHS_MATRIX_ENGINE_EXAMPLE,
    defaultStandard: MATHS_MATRIX_ENGINE_EXAMPLE.provenance.standard,
    buildInputs: (b) => {
      const a1 = Number(b.mxA1);
      const b1 = Number(b.mxB1);
      const c1 = Number(b.mxC1);
      const a2 = Number(b.mxA2);
      const b2 = Number(b.mxB2);
      const c2 = Number(b.mxC2);
      // All six coefficients must be finite numbers — any of them may
      // legitimately be zero (a missing term), so the check is finiteness,
      // not truthiness. The singular (det = 0) refusal is the engine's.
      if (![a1, b1, c1, a2, b2, c2].every((v) => Number.isFinite(v))) return null;
      return { a1, b1, c1, a2, b2, c2 };
    },
    inputsSummary: (b) => {
      // Render each equation with its signs carried by the operators
      // ("5x − y = 7", never "5x + -1y = 7").
      const eq = (a: number | undefined, c: number | undefined, rhs: number | undefined) => {
        const av = a ?? 0;
        const cv = c ?? 0;
        const xTerm = av === 1 ? "x" : av === -1 ? "−x" : av === 0 ? "0" : `${av}x`;
        const yTerm =
          cv === 0 ? "" : cv === 1 ? " + y" : cv === -1 ? " − y" : cv > 0 ? ` + ${cv}y` : ` − ${-cv}y`;
        return `${xTerm}${yTerm} = ${rhs ?? "?"}`;
      };
      return [
        { label: "Equation (1)", value: eq(b.mxA1, b.mxB1, b.mxC1) },
        { label: "Equation (2)", value: eq(b.mxA2, b.mxB2, b.mxC2) },
      ];
    },
  },
  "math.beam_ode": {
    engineKey: "math.beam_ode",
    domain: "mathematics",
    fallback: MATHS_BEAM_ODE_ENGINE_EXAMPLE,
    defaultStandard: MATHS_BEAM_ODE_ENGINE_EXAMPLE.provenance.standard,
    buildInputs: (b) => {
      const span = Number(b.boSpan);
      const udl = Number(b.boUdl);
      const ei = Number(b.boEI);
      // Span and EI must be positive; the load must be non-zero (an
      // unloaded beam does not deflect).
      if (!(span > 0 && udl !== 0 && ei > 0)) return null;
      return { span_m: span, udl_kn_m: udl, ei_knm2: ei };
    },
    inputsSummary: (b) => [
      { label: "Span L", value: `${b.boSpan ?? "?"} m` },
      { label: "Uniform load w", value: `${b.boUdl ?? "?"} kN/m (full span)` },
      {
        label: "Flexural rigidity EI",
        value: `${b.boEI?.toLocaleString("en-US") ?? "?"} kN·m² (assumed for this worked example)`,
      },
      { label: "Supports", value: "Pin (A) + roller (B) — deflection zero at both ends" },
    ],
  },
  "svy.levelling": {
    engineKey: "svy.levelling",
    domain: "surveying",
    fallback: {
      ...LEVELLING_EXAMPLE,
      title: "Differential levelling — levels and closure",
      summary: "Reduce the supplied level book, compare both reduction methods and check closure against the specified benchmark and tolerance.",
    },
    defaultStandard: LEVELLING_EXAMPLE.provenance.standard,
    buildInputs: (b) => {
      const method =
        b.lvlMethod === "collimation" || b.lvlMethod === "both" ? b.lvlMethod : "rise_fall";
      const datum = b.lvlDatumRl != null ? Number(b.lvlDatumRl) : NaN;
      if (!Number.isFinite(datum)) return null; // the datum reduced level is required
      const rows = b.lvlStations ?? [];
      if (rows.length < 2) return null; // need at least a datum backsight and a closing foresight

      const num = (v: number | null | undefined) =>
        v != null && Number.isFinite(Number(v)) ? Number(v) : null;

      // Build the level book, mirroring the engine's well-posedness so an incomplete
      // book gets the honest "insufficient inputs" fallback rather than a round-trip
      // validation_error: first row backsight-only, last row foresight-only, and every
      // interior row either a change point (BS+FS) or an intermediate sight (IS).
      const stations: Record<string, unknown>[] = [];
      for (let i = 0; i < rows.length; i++) {
        const r = rows[i];
        const name = (r.station ?? "").trim();
        if (!name) return null; // every station needs a label
        const bs = num(r.bs);
        const is = num(r.intermediate);
        const fs = num(r.fs);
        const dist = num(r.distance);
        const hasBs = bs != null;
        const hasIs = is != null;
        const hasFs = fs != null;
        if (i === 0) {
          if (!hasBs || hasIs || hasFs) return null; // first row: backsight only
        } else if (i === rows.length - 1) {
          if (!hasFs || hasBs || hasIs) return null; // last row: foresight only
        } else {
          const isChangePoint = hasBs && hasFs && !hasIs;
          const isIntermediate = hasIs && !hasBs && !hasFs;
          if (!isChangePoint && !isIntermediate) return null; // interior: CP xor IS
        }
        const st: Record<string, unknown> = { station: name };
        if (hasBs) st.bs = bs;
        if (hasIs) st.intermediate = is;
        if (hasFs) st.fs = fs;
        if (dist != null) st.distance = dist;
        stations.push(st);
      }

      // Distances are all-or-none and, when present, run forward (non-decreasing).
      const withDist = stations.filter((s) => s.distance != null).length;
      if (withDist !== 0 && withDist !== stations.length) return null;
      if (withDist === stations.length) {
        for (let i = 1; i < stations.length; i++) {
          if ((stations[i].distance as number) < (stations[i - 1].distance as number)) return null;
        }
      }

      const inputs: Record<string, unknown> = {
        method,
        datum_rl: datum,
        stations,
        length_unit: b.lvlLengthUnit || "m",
      };
      const closing = b.lvlClosingRl != null ? Number(b.lvlClosingRl) : NaN;
      if (Number.isFinite(closing)) inputs.closing_rl = closing;
      if (b.lvlAdjust) {
        if (!Number.isFinite(closing)) return null; // adjustment needs a closing benchmark
        inputs.adjust = true;
      }
      const perm = b.lvlPermissibleMm != null ? Number(b.lvlPermissibleMm) : NaN;
      if (Number.isFinite(perm) && perm > 0) inputs.permissible_mm = perm;
      return inputs;
    },
    inputsSummary: (b) => {
      const method =
        b.lvlMethod === "collimation" || b.lvlMethod === "both" ? b.lvlMethod : "rise_fall";
      const methodLabel: Record<string, string> = {
        rise_fall: "Rise & fall",
        collimation: "Height of collimation",
        both: "Both (rise-and-fall + collimation)",
      };
      const rows = b.lvlStations ?? [];
      const u = b.lvlLengthUnit || "m";
      const out: { label: string; value: string }[] = [
        { label: "Reduction method", value: methodLabel[method] ?? method },
        { label: "Datum RL", value: `${b.lvlDatumRl ?? "?"} ${u}` },
        {
          label: "Stations",
          value: `${rows.length} rows (${rows.filter((r) => r.bs != null).length} BS, ${rows.filter((r) => r.fs != null).length} FS)`,
        },
      ];
      if (b.lvlClosingRl != null) out.push({ label: "Closing benchmark RL", value: `${b.lvlClosingRl} ${u}` });
      if (b.lvlAdjust) out.push({ label: "Adjust", value: "Yes — distribute the misclosure" });
      if (b.lvlPermissibleMm != null && Number(b.lvlPermissibleMm) > 0)
        out.push({ label: "Permissible misclosure", value: `${b.lvlPermissibleMm} mm` });
      return out;
    },
  },
  "struct.truss": {
    engineKey: "struct.truss",
    domain: "structural",
    fallback: TRUSS_EXAMPLE,
    defaultStandard: TRUSS_EXAMPLE.provenance.standard,
    buildInputs: (b) => {
      const method =
        b.trussMethod === "sections" || b.trussMethod === "both" ? b.trussMethod : "joints";
      const num = (v: number | null | undefined) =>
        v != null && Number.isFinite(Number(v)) ? Number(v) : null;

      // Mirror the engine's well-posedness so an incomplete truss gets the honest
      // "insufficient inputs" fallback rather than a round-trip validation_error.
      const rawJoints = b.trussJoints ?? [];
      const rawMembers = b.trussMembers ?? [];
      if (rawJoints.length < 3 || rawMembers.length < 3) return null;

      const names = new Set<string>();
      const joints: Record<string, unknown>[] = [];
      for (const j of rawJoints) {
        const name = (j.name ?? "").trim();
        const x = num(j.x);
        const y = num(j.y);
        if (!name || x == null || y == null) return null; // each joint needs a name + (x, y)
        if (names.has(name)) return null; // names must be unique
        names.add(name);
        const support =
          j.support === "pin" || j.support === "roller" ? j.support : "free";
        const st: Record<string, unknown> = { name, x, y, support };
        if (support === "roller") {
          const rn = num(j.rollerNormalDeg);
          if (rn != null) st.roller_normal_deg = rn;
        }
        joints.push(st);
      }

      const members: Record<string, unknown>[] = [];
      for (const m of rawMembers) {
        const start = (m.start ?? "").trim();
        const end = (m.end ?? "").trim();
        if (!start || !end || start === end) return null; // a member joins two distinct joints
        if (!names.has(start) || !names.has(end)) return null; // both ends must be real joints
        members.push({ start, end });
      }

      const loads: Record<string, unknown>[] = [];
      for (const l of b.trussLoads ?? []) {
        const joint = (l.joint ?? "").trim();
        if (!joint || !names.has(joint)) return null; // loads act at real joints only
        if ((l.fx != null && num(l.fx) == null) || (l.fy != null && num(l.fy) == null)) return null;
        const fx = num(l.fx) ?? 0;
        const fy = num(l.fy) ?? 0;
        if (fx === 0 && fy === 0) continue; // skip a zero load row
        loads.push({ joint, fx, fy });
      }

      const inputs: Record<string, unknown> = {
        method,
        joints,
        members,
        loads,
        length_unit: b.trussLengthUnit || "m",
        force_unit: b.trussForceUnit || "kN",
      };
      // H10 — a distributed load on one chord: the chord joints must exist,
      // share one height, run in increasing x order with no repeats, and the
      // intensity must be non-negative (the engine resolves it to joint loads).
      const dist = b.trussDistributed;
      if (dist && Array.isArray(dist.chord) && dist.chord.length >= 2) {
        const chord = dist.chord.map((c) => (c ?? "").trim());
        if (chord.some((c) => !c || !names.has(c))) return null;
        if (new Set(chord).size !== chord.length) return null;
        const pts = chord.map((c) => joints.find((j) => j.name === c)!);
        const y0 = Number(pts[0].y);
        if (!pts.every((p) => Number(p.y) === y0)) return null;
        for (let i = 1; i < pts.length; i++) if (!(Number(pts[i].x) > Number(pts[i - 1].x))) return null;
        const w = num(dist.w_kn_m);
        if (w == null || w < 0) return null;
        const distributed: Record<string, unknown> = { chord, w_kn_m: w };
        const s = num(dist.start_m);
        const e = num(dist.end_m);
        if (s != null) distributed.start_m = s;
        if (e != null) distributed.end_m = e;
        inputs.distributed = distributed;
      }
      const sm = b.trussSectionMember;
      if (
        (method === "sections" || method === "both") &&
        Array.isArray(sm) &&
        sm.length === 2 &&
        names.has((sm[0] ?? "").trim()) &&
        names.has((sm[1] ?? "").trim())
      ) {
        inputs.section_member = [sm[0].trim(), sm[1].trim()];
      }
      return inputs;
    },
    inputsSummary: (b) => {
      const method =
        b.trussMethod === "sections" || b.trussMethod === "both" ? b.trussMethod : "joints";
      const methodLabel: Record<string, string> = {
        joints: "Method of joints",
        sections: "Method of sections",
        both: "Both (joints + sections)",
      };
      const joints = b.trussJoints ?? [];
      const members = b.trussMembers ?? [];
      const loads = (b.trussLoads ?? []).filter(
        (l) => (Number(l.fx) || 0) !== 0 || (Number(l.fy) || 0) !== 0,
      );
      const lu = b.trussLengthUnit || "m";
      const fu = b.trussForceUnit || "kN";
      const supports = joints
        .filter((j) => j.support === "pin" || j.support === "roller")
        .map((j) => `${j.name} ${j.support}`)
        .join(", ");
      const out: { label: string; value: string }[] = [
        { label: "Analysis method", value: methodLabel[method] ?? method },
        { label: "Joints", value: `${joints.length} (units: ${lu})` },
        { label: "Members", value: `${members.length}` },
        { label: "Supports", value: supports || "—" },
        {
          label: "Loads",
          value: loads.length
            ? loads.map((l) => `${l.joint}: (${Number(l.fx) || 0}, ${Number(l.fy) || 0}) ${fu}`).join("; ")
            : "none",
        },
      ];
      const sm = b.trussSectionMember;
      if ((method === "sections" || method === "both") && Array.isArray(sm) && sm.length === 2) {
        out.push({ label: "Section member", value: `${sm[0]}${sm[1]}` });
      }
      const dist = b.trussDistributed;
      if (dist && Array.isArray(dist.chord) && dist.chord.length >= 2) {
        out.push({
          label: "Distributed load",
          value: `${dist.w_kn_m ?? "?"} kN/m on ${dist.chord.join(" → ")}${dist.start_m != null ? ` from ${dist.start_m} m` : ""}${dist.end_m != null ? ` to ${dist.end_m} m` : ""}`,
        });
      }
      return out;
    },
  },
  "struct.frame_2d": {
    engineKey: "struct.frame_2d",
    domain: "structural",
    fallback: FRAME_EXAMPLE,
    defaultStandard: FRAME_EXAMPLE.provenance.standard,
    buildInputs: (b) => {
      const num = (v: number | null | undefined) =>
        v != null && Number.isFinite(Number(v)) ? Number(v) : null;

      // Mirror the engine's well-posedness so an incomplete frame gets the honest
      // "insufficient inputs" fallback rather than a round-trip validation_error.
      const rawJoints = b.frameJoints ?? [];
      const rawMembers = b.frameMembers ?? [];
      if (rawJoints.length < 2 || rawMembers.length < 1) return null;

      const names = new Set<string>();
      const joints: Record<string, unknown>[] = [];
      for (const j of rawJoints) {
        const name = (j.name ?? "").trim();
        const x = num(j.x);
        const y = num(j.y);
        if (!name || x == null || y == null) return null; // each joint needs a name + (x, y)
        if (names.has(name)) return null; // names must be unique
        names.add(name);
        const support =
          j.support === "pin" || j.support === "roller" || j.support === "fixed"
            ? j.support
            : "free";
        const st: Record<string, unknown> = { name, x, y, support };
        if (support === "roller") {
          const rn = num(j.rollerNormalDeg);
          if (rn != null) st.roller_normal_deg = rn;
        }
        joints.push(st);
      }

      const members: Record<string, unknown>[] = [];
      for (const m of rawMembers) {
        const start = (m.start ?? "").trim();
        const end = (m.end ?? "").trim();
        if (!start || !end || start === end) return null; // a member joins two distinct joints
        if (!names.has(start) || !names.has(end)) return null; // both ends must be real joints
        const hasProfile = (m.profileFamily ?? "") !== "" || (m.profileName ?? "") !== "";
        const hasExplicit = m.A != null || m.I != null;
        if (hasProfile && hasExplicit) return null; // either a profile or explicit A/I, not both
        const rec: Record<string, unknown> = { start, end };
        if (hasProfile) {
          if ((m.profileFamily ?? "") === "" || (m.profileName ?? "") === "") return null;
          rec.profile_family = m.profileFamily;
          rec.profile_name = m.profileName;
          const e = num(m.E);
          if (e != null) rec.E = e;
        } else {
          const a = num(m.A);
          const i = num(m.I);
          if (a == null || i == null || a <= 0 || i <= 0) return null;
          rec.A = a;
          rec.I = i;
          const e = num(m.E);
          if (e == null || e <= 0) return null; // explicit sections need E
          rec.E = e;
        }
        const g = num(m.G);
        if (g != null) {
          if (g <= 0) return null;
          rec.G = g;
        }
        members.push(rec);
      }

      const jointLoads: Record<string, unknown>[] = [];
      for (const l of b.frameJointLoads ?? []) {
        const joint = (l.joint ?? "").trim();
        if (!joint || !names.has(joint)) return null; // loads act at real joints only
        const fx = num(l.fx) ?? 0;
        const fy = num(l.fy) ?? 0;
        const mz = num(l.mz) ?? 0;
        if (fx === 0 && fy === 0 && mz === 0) continue; // skip a zero load row
        jointLoads.push({ joint, fx, fy, mz });
      }

      const memberPairs = new Set(
        rawMembers.map((m) => [m.start, m.end].map((s) => (s ?? "").trim()).sort().join(":")),
      );
      const udls: Record<string, unknown>[] = [];
      for (const u of b.frameMemberUDLs ?? []) {
        const pair = [u.member[0], u.member[1]].map((s) => (s ?? "").trim()).sort().join(":");
        if (!memberPairs.has(pair)) return null;
        const w1 = num(u.w_start);
        if (w1 == null) return null;
        const rec: Record<string, unknown> = {
          member: [u.member[0].trim(), u.member[1].trim()],
          w_start: w1,
          direction: u.direction === "Fx" ? "Fx" : "Fy",
        };
        const w2 = num(u.w_end);
        if (w2 != null) rec.w_end = w2;
        const x1 = num(u.x_start);
        if (x1 != null) rec.x_start = x1;
        const x2 = num(u.x_end);
        if (x2 != null) rec.x_end = x2;
        udls.push(rec);
      }
      const pointLoads: Record<string, unknown>[] = [];
      for (const p of b.frameMemberPointLoads ?? []) {
        const pair = [p.member[0], p.member[1]].map((s) => (s ?? "").trim()).sort().join(":");
        if (!memberPairs.has(pair)) return null;
        const mag = num(p.magnitude);
        const at = num(p.position);
        if (mag == null || at == null || at < 0) return null;
        pointLoads.push({
          member: [p.member[0].trim(), p.member[1].trim()],
          magnitude: mag,
          position: at,
          direction: p.direction === "Fx" ? "Fx" : "Fy",
        });
      }
      if (jointLoads.length === 0 && udls.length === 0 && pointLoads.length === 0) return null;

      return {
        joints,
        members,
        joint_loads: jointLoads,
        member_udls: udls,
        member_point_loads: pointLoads,
        length_unit: b.frameLengthUnit || "m",
        force_unit: b.frameForceUnit || "kN",
      };
    },
    inputsSummary: (b) => {
      const joints = b.frameJoints ?? [];
      const members = b.frameMembers ?? [];
      const lu = b.frameLengthUnit || "m";
      const fu = b.frameForceUnit || "kN";
      const supports = joints
        .filter((j) => j.support === "pin" || j.support === "roller" || j.support === "fixed")
        .map((j) => `${j.name} ${j.support}`)
        .join(", ");
      const out: { label: string; value: string }[] = [
        { label: "Joints", value: `${joints.length} (units: ${lu})` },
        { label: "Members", value: `${members.length}` },
        { label: "Supports", value: supports || "—" },
      ];
      const jl = (b.frameJointLoads ?? []).filter(
        (l) => (Number(l.fx) || 0) !== 0 || (Number(l.fy) || 0) !== 0 || (Number(l.mz) || 0) !== 0,
      );
      if (jl.length) {
        out.push({
          label: "Joint loads",
          value: jl
            .map(
              (l) =>
                `${l.joint}: (${Number(l.fx) || 0}, ${Number(l.fy) || 0}${Number(l.mz) ? `, Mz ${l.mz}` : ""}) ${fu}`,
            )
            .join("; "),
        });
      }
      if ((b.frameMemberUDLs ?? []).length) {
        out.push({
          label: "Distributed loads",
          value: (b.frameMemberUDLs ?? [])
            .map(
              (u) =>
                `${u.member[0]}–${u.member[1]}: ${u.w_start ?? ""}${u.w_end != null && u.w_end !== u.w_start ? `→${u.w_end}` : ""} ${fu}/m`,
            )
            .join("; "),
        });
      }
      if ((b.frameMemberPointLoads ?? []).length) {
        out.push({
          label: "Point loads",
          value: (b.frameMemberPointLoads ?? [])
            .map((p) => `${p.member[0]}–${p.member[1]}: ${p.magnitude ?? ""} ${fu} at ${p.position ?? ""} m`)
            .join("; "),
        });
      }
      return out;
    },
  },
  "custom.formula": {
    engineKey: "custom.formula",
    domain: "general",
    fallback: CUSTOM_FORMULA_EXAMPLE,
    defaultStandard: "Custom formula (author-defined)",
    buildInputs: (b) => {
      const def = b.customDefinition;
      if (!def || validateDefinition(def).length > 0) return null;
      // The definition IS the engine payload (snake_case field names match
      // the engine schema); the engine re-validates names, units and
      // dimensions before it runs.
      return {
        title: def.title,
        inputs: def.inputs.map((i) => ({ key: i.key, label: i.label, value: i.value, unit: i.unit })),
        steps: def.steps.map((s) => ({ key: s.key, label: s.label, expression: s.expression, unit: s.unit })),
        checks: def.checks.map((c) => ({ name: c.name, expression: c.expression, message: c.message })),
      };
    },
    inputsSummary: (b) => {
      const def = b.customDefinition;
      if (!def) return [];
      return [
        { label: "Calculation", value: def.title },
        {
          label: "Inputs",
          value: def.inputs.map((i) => `${i.key} = ${i.value}${i.unit ? ` ${i.unit}` : ""}`).join("; "),
        },
        {
          label: "Steps",
          value: def.steps.map((s) => `${s.key} = ${s.expression}`).join("; "),
        },
      ];
    },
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
  pinned_pinned: "Pinned–pinned (theoretical K = 1.0)",
  fixed_fixed: "Fixed–fixed (theoretical K = 0.5)",
  fixed_pinned: "Fixed–pinned (theoretical K = 0.7)",
  fixed_free: "Fixed–free / cantilever (theoretical K = 2.0)",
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
  "pad-footing": "struct.pad_footing",
  pad_footing: "struct.pad_footing",
  "strip-footing": "struct.strip_footing",
  strip_footing: "struct.strip_footing",
  "spt-cpt-correlation": "geotech.spt_cpt_correlation",
  spt_cpt_correlation: "geotech.spt_cpt_correlation",
  "spt-correlation": "geotech.spt_cpt_correlation",
  "cpt-interpretation": "geotech.spt_cpt_correlation",
  permeability: "geotech.permeability",
  cbr: "geotech.cbr",
  "wind-load": "struct.wind_load",
  wind_load: "struct.wind_load",
  "seismic-base-shear": "struct.seismic_base_shear",
  seismic_base_shear: "struct.seismic_base_shear",
  "steel-column-bs5950": "struct.steel_column",
  steel_column_bs5950: "struct.steel_column",
  "bar-bending-schedule": "general.bar_bending_schedule",
  bar_bending_schedule: "general.bar_bending_schedule",
  bbs: "general.bar_bending_schedule",
  "concrete-mix-design": "mat.concrete_mix_design",
  concrete_mix_design: "mat.concrete_mix_design",
  "mix-design": "mat.concrete_mix_design",
  "earthwork-volumes": "general.earthwork_volumes",
  earthwork_volumes: "general.earthwork_volumes",
  earthwork: "general.earthwork_volumes",
  "beam-deflection": "struct.beam_deflection",
  beam_deflection: "struct.beam_deflection",
  deflection: "struct.beam_deflection",
  "raft-foundation": "struct.raft_foundation",
  raft_foundation: "struct.raft_foundation",
  "combined-footing": "struct.combined_footing",
  combined_footing: "struct.combined_footing",
  "rc-slab": "struct.rc_slab",
  rc_slab: "struct.rc_slab",
  "rc-slab-two-way": "struct.rc_slab_two_way",
  rc_slab_two_way: "struct.rc_slab_two_way",
  "two-way-slab": "struct.rc_slab_two_way",
  "rc-slab-ddm": "struct.rc_slab_ddm",
  rc_slab_ddm: "struct.rc_slab_ddm",
  "slab-ddm": "struct.rc_slab_ddm",
  "steel-beam": "struct.steel_beam",
  steel_beam: "struct.steel_beam",
  "tension-member": "struct.steel_tension",
  tension: "struct.steel_tension",
  steel_tension: "struct.steel_tension",
  "bolted-connection": "struct.steel_bolted_connection",
  steel_bolted_connection: "struct.steel_bolted_connection",
  "rc-beam-shear": "struct.rc_beam_shear",
  shear: "struct.rc_beam_shear",
  "beam-shear": "struct.rc_beam_shear",
  "shear-links": "struct.rc_beam_shear",
  manning: "hyd.manning",
  "manning-open-channel": "hyd.manning",
  "open-channel": "hyd.manning",
  "pump-sizing": "hyd.pump_sizing",
  pump_sizing: "hyd.pump_sizing",
  pump: "hyd.pump_sizing",
  "water-demand": "hyd.water_demand",
  water_demand: "hyd.water_demand",
  demand: "hyd.water_demand",
  "sewer-design": "hyd.sewer_design",
  sewer_design: "hyd.sewer_design",
  sewer: "hyd.sewer_design",
  "concrete-strength": "mat.concrete_strength",
  concrete: "mat.concrete_strength",
  "concrete-cube": "mat.concrete_strength",
  "compressive-strength": "mat.concrete_strength",
  "flexural-strength": "mat.flexural_strength",
  "modulus-of-rupture": "mat.flexural_strength",
  "flexural-strength-concrete": "mat.flexural_strength",
  "concrete-flexural": "mat.flexural_strength",
  "aggregate-grading": "mat.aggregate_grading",
  grading: "mat.aggregate_grading",
  "fineness-modulus": "mat.aggregate_grading",
  "steel-tensile": "mat.steel_tensile",
  "tensile-test": "mat.steel_tensile",
  coupon: "mat.steel_tensile",
  "slump-workability": "mat.slump",
  slump: "mat.slump",
  workability: "mat.slump",
  "column-buckling": "struct.column_buckling",
  "euler-buckling": "struct.column_buckling",
  buckling: "struct.column_buckling",
  "column-stability": "struct.column_buckling",
  "load-combinations": "struct.load_combinations",
  "load-combination": "struct.load_combinations",
  "load-combos": "struct.load_combinations",
  combinations: "struct.load_combinations",
  "rc-section": "struct.rc_section",
  "rc-section-analysis": "struct.rc_section",
  "section-analysis": "struct.rc_section",
  "rc-column": "struct.rc_column",
  "rc-column-interaction": "struct.rc_column",
  "column-interaction": "struct.rc_column",
  "n-m-interaction": "struct.rc_column",
  "concrete-column": "struct.rc_column",
  "bearing-capacity": "geotech.bearing_capacity",
  bearing: "geotech.bearing_capacity",
  "pile-capacity": "geotech.pile_capacity",
  pile_capacity: "geotech.pile_capacity",
  pile: "geotech.pile_capacity",
  "phase-relationships": "geotech.phase_relationships",
  phase_relationships: "geotech.phase_relationships",
  phase: "geotech.phase_relationships",
  "soil-phase": "geotech.phase_relationships",
  "pile-group": "geotech.pile_group",
  pile_group: "geotech.pile_group",
  "pile-groups": "geotech.pile_group",
  "shallow-foundation": "geotech.bearing_capacity",
  footing: "geotech.bearing_capacity",
  "footing-design": "geotech.bearing_capacity",
  "terzaghi": "geotech.bearing_capacity",
  "meyerhof": "geotech.bearing_capacity",
  "lateral-earth-pressure": "geotech.lateral_earth_pressure",
  "earth-pressure": "geotech.lateral_earth_pressure",
  "retaining-wall": "geotech.lateral_earth_pressure",
  "retaining-wall-design": "geotech.lateral_earth_pressure",
  "rankine": "geotech.lateral_earth_pressure",
  "coulomb": "geotech.lateral_earth_pressure",
  "active-pressure": "geotech.lateral_earth_pressure",
  "at-rest-pressure": "geotech.lateral_earth_pressure",
  "slope-stability": "geotech.slope_stability",
  "slope-stability-analysis": "geotech.slope_stability",
  slope: "geotech.slope_stability",
  "slope-fos": "geotech.slope_stability",
  "factor-of-safety": "geotech.slope_stability",
  "infinite-slope": "geotech.slope_stability",
  culmann: "geotech.slope_stability",
  bishop: "geotech.slope_stability",
  fellenius: "geotech.slope_stability",
  "method-of-slices": "geotech.slope_stability",
  "slip-circle": "geotech.slope_stability",
  consolidation: "geotech.consolidation",
  "consolidation-settlement": "geotech.consolidation",
  settlement: "geotech.settlement",
  "immediate-settlement": "geotech.settlement",
  "elastic-settlement": "geotech.settlement",
  schmertmann: "geotech.settlement",
  "foundation-settlement": "geotech.settlement",
  "total-settlement": "geotech.settlement",
  "settlement-check": "geotech.settlement",
  "primary-consolidation": "geotech.consolidation",
  "one-dimensional-consolidation": "geotech.consolidation",
  "terzaghi-consolidation": "geotech.consolidation",
  "time-rate": "geotech.consolidation",
  "time-rate-of-consolidation": "geotech.consolidation",
  "degree-of-consolidation": "geotech.consolidation",
  "coefficient-of-consolidation": "geotech.consolidation",
  cv: "geotech.consolidation",
  oedometer: "geotech.consolidation",
  "clay-settlement": "geotech.consolidation",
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
  "horizontal-curve": "trn.horizontal_curve",
  "horizontal-curve-design": "trn.horizontal_curve",
  "sight-distance": "trn.sight_distance",
  "stopping-sight-distance": "trn.sight_distance",
  "passing-sight-distance": "trn.sight_distance",
  "highway-capacity": "trn.highway_capacity",
  "hcm-los": "trn.highway_capacity",
  "level-of-service": "trn.highway_capacity",
  "signal-timing": "trn.signal_timing",
  "webster": "trn.signal_timing",
  "signal-cycle": "trn.signal_timing",
  "pavement-traffic": "transport.pavement_traffic",
  pavement_traffic: "transport.pavement_traffic",
  "design-traffic": "transport.pavement_traffic",
  "pavement-flexible": "transport.pavement_flexible",
  pavement_flexible: "transport.pavement_flexible",
  "flexible-pavement": "transport.pavement_flexible",
  "pavement-rigid": "transport.pavement_rigid",
  pavement_rigid: "transport.pavement_rigid",
  "rigid-pavement": "transport.pavement_rigid",
  superelevation: "trn.horizontal_curve",
  "curve-superelevation": "trn.horizontal_curve",
  "superelevation-design": "trn.horizontal_curve",
  "min-radius": "trn.horizontal_curve",
  "minimum-radius": "trn.horizontal_curve",
  "curve-radius": "trn.horizontal_curve",
  "side-friction": "trn.horizontal_curve",
  "safe-speed": "trn.horizontal_curve",
  "curve-safe-speed": "trn.horizontal_curve",
  "banking": "trn.horizontal_curve",
  "do-sag": "env.do_sag",
  "oxygen-sag": "env.do_sag",
  "streeter-phelps": "env.do_sag",
  "dissolved-oxygen": "env.do_sag",
  "hydraulic-jump": "hyd.hydraulic_jump",
  jump: "hyd.hydraulic_jump",
  "sequent-depth": "hyd.hydraulic_jump",
  belanger: "hyd.hydraulic_jump",
  "pipe-flow": "hyd.pipe_flow",
  "pipe": "hyd.pipe_flow",
  "pipe-friction": "hyd.pipe_flow",
  "pipe-head-loss": "hyd.pipe_flow",
  "head-loss": "hyd.pipe_flow",
  "pressure-pipe": "hyd.pipe_flow",
  "darcy": "hyd.pipe_flow",
  "darcy-weisbach": "hyd.pipe_flow",
  "colebrook": "hyd.pipe_flow",
  "colebrook-white": "hyd.pipe_flow",
  "moody": "hyd.pipe_flow",
  "hazen-williams": "hyd.pipe_flow",
  "pipe-sizing": "hyd.pipe_flow",
  "pipe-diameter": "hyd.pipe_flow",
  sedimentation: "env.sedimentation",
  settling: "env.sedimentation",
  "settling-velocity": "env.sedimentation",
  "type-i-settling": "env.sedimentation",
  "type-1-settling": "env.sedimentation",
  "discrete-settling": "env.sedimentation",
  "sedimentation-basin": "env.sedimentation",
  "sedimentation-tank": "env.sedimentation",
  "settling-tank": "env.sedimentation",
  clarifier: "env.sedimentation",
  "primary-clarifier": "env.sedimentation",
  "grit-chamber": "env.sedimentation",
  "overflow-rate": "env.sedimentation",
  "surface-loading": "env.sedimentation",
  "surface-overflow-rate": "env.sedimentation",
  "stokes-law": "env.sedimentation",
  stokes: "env.sedimentation",
  "particle-settling": "env.sedimentation",
  "water-filtration": "env.water_filtration",
  water_filtration: "env.water_filtration",
  "rapid-sand-filter": "env.water_filtration",
  "filter-sizing": "env.water_filtration",
  "sand-filter": "env.water_filtration",
  filtration: "env.water_filtration",
  "water-disinfection": "env.water_disinfection",
  water_disinfection: "env.water_disinfection",
  chlorination: "env.water_disinfection",
  "chlorine-dose": "env.water_disinfection",
  disinfection: "env.water_disinfection",
  "disinfection-ct": "env.water_disinfection",
  "rational-runoff": "hyd.rational_runoff",
  rational_runoff: "hyd.rational_runoff",
  "rational-method": "hyd.rational_runoff",
  "peak-runoff": "hyd.rational_runoff",
  kirpich: "hyd.rational_runoff",
  "time-of-concentration": "hyd.rational_runoff",
  "axial-stress": "struct.axial_stress",
  axial_stress: "struct.axial_stress",
  "axial-load": "struct.axial_stress",
  "stress-strain": "struct.axial_stress",
  "hookes-law": "struct.axial_stress",
  "bending-stress": "struct.bending_stress",
  bending_stress: "struct.bending_stress",
  "flexure-formula": "struct.bending_stress",
  "second-moment": "struct.bending_stress",
  "shear-stress": "struct.shear_stress",
  shear_stress: "struct.shear_stress",
  "beam-shear-stress": "struct.shear_stress",
  torsion: "struct.torsion",
  "torsion-stress": "struct.torsion",
  "angle-of-twist": "struct.torsion",
  "shaft-torsion": "struct.torsion",
  "beam-calculus": "math.beam_calculus",
  beam_calculus: "math.beam_calculus",
  "beam-areas": "math.beam_calculus",
  "trapezoidal-rule": "math.beam_calculus",
  "simpsons-rule": "math.beam_calculus",
  "linear-system-2x2": "math.linear_system_2x2",
  linear_system_2x2: "math.linear_system_2x2",
  "simultaneous-equations": "math.linear_system_2x2",
  "two-equations": "math.linear_system_2x2",
  "cramers-rule": "math.linear_system_2x2",
  cramer: "math.linear_system_2x2",
  "beam-ode": "math.beam_ode",
  beam_ode: "math.beam_ode",
  "beam-equation": "math.beam_ode",
  "beam-deflection-ode": "math.beam_ode",
  "unit-hydrograph": "hyd.unit_hydrograph",
  unit_hydrograph: "hyd.unit_hydrograph",
  "triangular-hydrograph": "hyd.unit_hydrograph",
  "rainfall-excess": "hyd.unit_hydrograph",
  hydrograph: "hyd.unit_hydrograph",
  "flood-frequency": "hyd.flood_frequency",
  flood_frequency: "hyd.flood_frequency",
  gumbel: "hyd.flood_frequency",
  "gumbel-flood": "hyd.flood_frequency",
  "hundred-year-flood": "hyd.flood_frequency",
  "design-flood": "hyd.flood_frequency",
  infiltration: "hyd.infiltration",
  "phi-index": "hyd.infiltration",
  "phi": "hyd.infiltration",
  "storm-losses": "hyd.infiltration",
  "losses-phi": "hyd.infiltration",
  "hydrostatic-pressure": "hyd.hydrostatic_pressure",
  hydrostatic_pressure: "hyd.hydrostatic_pressure",
  "gate-force": "hyd.hydrostatic_pressure",
  "venturi-meter": "hyd.venturi_meter",
  venturi_meter: "hyd.venturi_meter",
  venturi: "hyd.venturi_meter",
  "removal-efficiency": "env.sedimentation",
  levelling: "svy.levelling",
  leveling: "svy.levelling",
  "level-reduction": "svy.levelling",
  "levelling-reduction": "svy.levelling",
  "leveling-reduction": "svy.levelling",
  "reduced-levels": "svy.levelling",
  "reduced-level": "svy.levelling",
  "level-book": "svy.levelling",
  "differential-levelling": "svy.levelling",
  "spirit-levelling": "svy.levelling",
  "rise-and-fall": "svy.levelling",
  "rise-fall": "svy.levelling",
  "height-of-collimation": "svy.levelling",
  collimation: "svy.levelling",
  "hpc-method": "svy.levelling",
  truss: "struct.truss",
  "truss-joints": "struct.truss",
  "planar-truss": "struct.truss",
  "pin-jointed-truss": "struct.truss",
  "plane-truss": "struct.truss",
  "2d-truss": "struct.truss",
  "truss-analysis": "struct.truss",
  "method-of-joints": "struct.truss",
  "method-of-sections": "struct.truss",
  "joint-method": "struct.truss",
  "sections-method": "struct.truss",
  "member-forces": "struct.truss",
  "axial-force": "struct.truss",
  "bar-forces": "struct.truss",
  "zero-force-members": "struct.truss",
  "statically-determinate-truss": "struct.truss",
  "pratt-truss": "struct.truss",
  "howe-truss": "struct.truss",
  "warren-truss": "struct.truss",
  "roof-truss": "struct.truss",
  "bridge-truss": "struct.truss",
  frame: "struct.frame_2d",
  "frame-2d": "struct.frame_2d",
  "planar-frame": "struct.frame_2d",
  "plane-frame": "struct.frame_2d",
  "2d-frame": "struct.frame_2d",
  "frame-analysis": "struct.frame_2d",
  "rigid-frame": "struct.frame_2d",
  "portal-frame": "struct.frame_2d",
  "frame-solver": "struct.frame_2d",
  "stiffness-method": "struct.frame_2d",
  "direct-stiffness": "struct.frame_2d",
  "moment-distribution": "struct.frame_2d",
  "frame-deflection": "struct.frame_2d",
  "custom-formula": "custom.formula",
  "custom-calculation": "custom.formula",
  "custom-calc": "custom.formula",
};

export function resolveModuleKey(module?: string): string {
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
export function getComputeModules() {
  return Object.values(MODULES).map((spec) => ({
    key: spec.engineKey,
    version: spec.fallback.provenance.moduleVersion,
    title: spec.fallback.title,
    domain: spec.domain,
  }));
}

export async function runCompute(body: ComputeBody): Promise<ComputeOutcome> {
  const moduleKey = resolveModuleKey(body.module);
  const spec = MODULES[moduleKey] ?? MODULES["geotech.triaxial"];
  return runComputeInputs({
    moduleKey: spec.engineKey,
    inputs: spec.buildInputs(body),
    standard: body.standard ?? spec.defaultStandard,
    inputsSummary: spec.inputsSummary(body),
    raw: body,
  });
}

/**
 * The canonical engine inputs for a ComputeBody, without running anything.
 * The chat's direct follow-up route uses this server-side: the browser
 * posts the same body it just solved with, and the route derives the
 * stored-payload shape the orchestrator's /follow-up expects (and that
 * `extractVaryableInputs` reads) from it — the same mapping the save
 * path uses, so the chat and the saved analysis can never disagree about
 * what the inputs were. Null when the body can't form a complete
 * calculation.
 */
export function buildEngineInputs(body: ComputeBody): Record<string, unknown> | null {
  const moduleKey = resolveModuleKey(body.module);
  const spec = MODULES[moduleKey] ?? MODULES["geotech.triaxial"];
  return spec.buildInputs(body);
}

/**
 * The worked example for a run of this module, selected from the canonical
 * engine inputs (design code + solve_for) — never from the module default
 * alone. EC2+links → the EC2 design example; EC2+capacity → the capacity
 * example; ACI+links → the ACI design example; ACI+capacity → the ACI
 * capacity example (shear and flexure alike); BS8110 → the BS 8110 example
 * (flexure, shear, column, section and load combinations alike).
 * Modules without a selector return their single fallback.
 */
export function fallbackForModule(
  moduleKey: string,
  inputs: Record<string, unknown> | null,
): WorkedExample {
  const spec = MODULES[resolveModuleKey(moduleKey)] ?? MODULES["geotech.triaxial"];
  return spec.fallbackFor?.(inputs) ?? spec.fallback;
}

/**
 * The citation for a run of this module, selected from the canonical engine
 * inputs' design code. Returns null when the module has no code selector —
 * the caller then keeps its own standard. A code-derived citation OVERRIDES
 * any passed standard: stored ACI analyses carry the old EC2
 * provenance.standard (the defect), and re-runs/what-ifs pass it back in,
 * so trusting it would re-poison every re-run.
 */
export function standardForModule(
  moduleKey: string,
  inputs: Record<string, unknown> | null,
): string | null {
  const spec = MODULES[resolveModuleKey(moduleKey)] ?? MODULES["geotech.triaxial"];
  return spec.standardFor?.(inputs) ?? null;
}

function isAssumptionImpact(v: unknown): v is AssumptionImpact {
  if (typeof v !== "object" || v === null || Array.isArray(v)) return false;
  const r = v as Record<string, unknown>;
  return (
    typeof r.assumption === "string" &&
    typeof r.check === "string" &&
    (r.verdict === "holds" || r.verdict === "breaks" || r.verdict === "not_quantifiable") &&
    typeof r.detail === "string" &&
    Array.isArray(r.headroom) &&
    typeof r.impact_line === "string"
  );
}

/**
 * Assumption-impact comparison for a successful solve, best-effort and
 * never blocking: POST /assumption-impact/:module with the same inputs
 * the solve just used. The compute service re-runs the module with each
 * assumption's governing input pushed to its boundary and returns one
 * line per assumption (holds / breaks, headroom, headline at the
 * boundary). Any failure — unreachable, unknown module, no declarations —
 * returns null and the example simply carries no impact lines, exactly
 * as before this feature existed.
 */
async function fetchAssumptionImpacts(
  computeUrl: string,
  engineKey: string,
  inputs: Record<string, unknown>,
  standard: string,
  timeoutMs = 15_000,
): Promise<AssumptionImpact[] | null> {
  try {
    const res = await fetch(`${computeUrl}/assumption-impact/${engineKey}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ inputs, standard_citation: standard }),
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { status?: unknown; impacts?: unknown };
    if (data.status !== "ok" || !Array.isArray(data.impacts)) return null;
    const impacts = data.impacts.filter(isAssumptionImpact);
    return impacts.length > 0 ? impacts : null;
  } catch {
    return null;
  }
}

/**
 * Assumption impacts for a SAVED analysis whose stored example predates
 * the impact feature (live 2026-12-04: the Testing flexure analysis
 * showed only its four generic assumption lines — no impact lines, no
 * headroom, no "what would break it"). Recomputes from the stored
 * inputs through the same endpoint the solve path uses, for the VIEW
 * only — the stored snapshot is never rewritten. Best-effort, never
 * blocking: null when the engine is unreachable, the module declares
 * nothing, or the inputs are not a plain record. Short timeout (5 s):
 * this is a read path, and a sleeping engine must not stall the page —
 * the plain assumptions render instead, exactly as before.
 */
export async function fetchAssumptionImpactsForSaved(
  engineKey: string,
  inputs: unknown,
  standard: string,
): Promise<AssumptionImpact[] | null> {
  if (typeof inputs !== "object" || inputs === null || Array.isArray(inputs)) return null;
  const computeUrl = engineBaseUrl();
  if (!computeUrl) return null;
  return fetchAssumptionImpacts(
    computeUrl,
    engineKey,
    inputs as Record<string, unknown>,
    standard,
    5_000,
  );
}

/**
 * Title for a live slope-stability run (polish P3, 2026-12-06): the heading
 * names the method actually run — never the fallback example's title. The
 * fallback example is the infinite-slope case, so stamping every live run
 * with `fallback.title` titled a Culmann planar run "Infinite-slope factor
 * of safety with pore pressure (cohesionless, rᵤ)". The wording follows
 * the method labels the wizard itself uses ("Culmann planar wedge",
 * "Method of slices (Bishop & Fellenius)", "Infinite slope") and the
 * analysis the run solved (factor of safety, or the critical height /
 * slip depth at limiting equilibrium). Unknown or missing inputs fall
 * back to the generic family title — a run is never titled with a method
 * it did not run.
 */
export function slopeRunTitle(inputs: Record<string, unknown> | null): string {
  const method = inputs?.method === "planar" || inputs?.method === "slices" ? inputs.method : "infinite";
  const methodLabel =
    method === "planar"
      ? "Culmann planar"
      : method === "slices"
        ? "Method of slices (Fellenius & Bishop)"
        : "Infinite-slope";
  if (inputs?.solve_for === "critical_height") {
    return method === "infinite"
      ? "Infinite-slope critical slip depth"
      : `${methodLabel} critical height`;
  }
  return `${methodLabel} factor of safety`;
}

/**
 * Run the engine against already-canonical engine inputs — the snake_case
 * record a `buildInputs` produces, or a stored `input_payload` re-run (as the
 * what-if path does when it varies one input of a saved analysis). `runCompute`
 * is the ComputeBody front-end for this; both share the same fetch, mapping,
 * fallback and hashing, so a re-run of stored inputs reproduces exactly what
 * the wizard would compute for them. The web tier still never computes here —
 * it only forwards inputs and renders/persists what the engine returns.
 */
export async function runComputeInputs(params: {
  moduleKey: string;
  /** Canonical engine inputs; null when they can't be built (insufficient). */
  inputs: Record<string, unknown> | null;
  standard?: string | null;
  inputsSummary?: { label: string; value: string }[];
  /** Original un-canonicalized body — only used for the hash/payload on the
   *  insufficient-inputs path, exactly as `runCompute` did before. */
  raw?: unknown;
}): Promise<ComputeOutcome> {
  const spec = MODULES[params.moduleKey] ?? MODULES["geotech.triaxial"];
  // Code/mode-aware citation + fallback, derived from the canonical inputs:
  // the title, summary, assumptions and step citations of a run follow the
  // code actually run (ACI 318, never BS EN 1992-1-1) and the mode actually
  // solved (capacity, never the design example's title). A passed standard
  // is only a fallback for modules without a code selector.
  const standard =
    standardForModule(params.moduleKey, params.inputs) ?? params.standard ?? spec.defaultStandard;
  const fallback = fallbackForModule(params.moduleKey, params.inputs);
  // A stored-payload re-run (what-if vary, version restore, /verify) never
  // passes through buildInputs, so a binary32-corrupted α_cc stored before
  // the normalisation landed would otherwise be re-run and re-stored
  // verbatim. Heal it here — lossless at 4 dp — so no re-run can persist
  // it. The caller's object is never mutated; the healed copy is what the
  // engine, the hash and the stored payload all see below.
  const engineInputs =
    params.inputs != null && typeof params.inputs.alpha_cc === "number"
      ? { ...params.inputs, alpha_cc: normalizeAlphaCc(params.inputs.alpha_cc) }
      : params.inputs;
  const inputsSummary =
    params.inputsSummary ??
    (engineInputs
      ? Object.entries(engineInputs).map(([k, v]) => ({
          label: k,
          value: typeof v === "object" ? JSON.stringify(v) : String(v ?? "—"),
        }))
      : []);

  // Stored input payload + a deterministic local hash (used when the engine
  // isn't reachable and can't supply its own). Never Date/random — pure of input.
  const inputPayload = (engineInputs ?? { raw: params.raw as unknown }) as Json;
  const localHash = createHash("sha256")
    .update(JSON.stringify({ moduleKey: spec.engineKey, inputs: engineInputs ?? params.raw, standard }))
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
  let unavailable: ComputeUnavailable = {
    reason: "unreachable",
    message:
      "The compute engine couldn't be reached after several attempts — it may be offline. Try again in a minute.",
  };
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
    // The engine sleeps on Render's free tier (~15 min idle) and takes
    // 30–60 s to boot — a single 3 s fetch used to fail every first solve
    // of a session and make the user click "Try again". Retry the call with
    // escalating timeouts before failing the user: a warm engine answers in
    // under a second, so the retries cost nothing when it is already up.
    // Only reachability failures retry (network error, timeout, or
    // 502/503/504 from a sleeping service) — a 4xx or a real engine error
    // is an answer, not a reason to ask again. The exceptions are a 404
    // from the engine: every caller validates the module key against the
    // web registry first (getComputeModules), so an engine 404 can only
    // mean the engine is mid-deploy/cold-start and its registry hasn't
    // caught up yet — the exact first-attempt failure the "Test compute"
    // button hit after a traverse deploy (2026-12-01). Retrying it with
    // the escalating timeouts is the right call; on the last attempt it
    // becomes a 503 that says so honestly. And a 429: Render's hibernate
    // rate-limit answers 429 while a sleeping engine boots (see the wake
    // routes' `x-render-routing: hibernate-rate-limited`), so it retries
    // exactly like a 502/503 — the request itself is what wakes it. A
    // 429 used to fall through to "couldn't process these inputs (error
    // 429). Review the values and rerun." — a rate limit is not bad
    // inputs, and the user had to retry by hand (live 2026-12-04).
    const attemptTimeoutsMs = [3_000, 30_000, 60_000];
    for (let attempt = 0; attempt < attemptTimeoutsMs.length; attempt++) {
      const isLast = attempt === attemptTimeoutsMs.length - 1;
      try {
        const res = await fetch(`${computeUrl}/compute/${spec.engineKey}`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ inputs: engineInputs, standard_citation: standard }),
          signal: AbortSignal.timeout(attemptTimeoutsMs[attempt]),
        });
        if (res.ok) {
          const data = (await res.json()) as EngineResponse;
          if (data.status === "validation_error") {
            unavailable = {
              reason: "engine-error",
              message: "The engine rejected these inputs. Review the details and try again.",
              detail: data.errors?.map((e) => e.msg).filter(Boolean).join("; ").slice(0, 600),
            };
          } else {
            const example = mapEngine(
              data,
              spec.engineKey === "struct.truss"
                ? "Planar truss — reactions and member forces"
                : spec.engineKey === "struct.frame_2d"
                  ? "Planar frame — reactions, member forces & deflection"
                  : spec.engineKey === "custom.formula"
                    ? `Custom calculation — ${(params.raw as ComputeBody | undefined)?.customDefinition?.title ?? spec.fallback.title}`
                    : spec.engineKey === "geotech.slope_stability"
                      ? slopeRunTitle(engineInputs)
                      : fallback.title,
                spec.engineKey === "struct.truss"
                  ? "Support reactions and axial member forces for the entered truss. Positive forces indicate tension; negative forces indicate compression. Review the worked steps and checks below."
                  : spec.engineKey === "struct.frame_2d"
                    ? "Support reactions, member forces and deflections for the entered frame. Axial force is tension +ve; bending moment is sagging +ve. Review the worked steps and checks below."
                    : spec.engineKey === "custom.formula"
                      ? "Your own formula, evaluated by the engine with the units checked at every step. The expressions and units are yours — the engine checks arithmetic and dimensions only."
                      // A real run never wears the example's worked-example
                      // sentence about the example's numbers ("Solving for
                      // the demand V_Ed = 400 kN on a 300 × 500 C30
                      // section…") — strip every summary sentence this
                      // run did not produce (summary-sentences.ts). The
                      // fallback path below keeps the example summary
                      // whole: there the numbers ARE the example's.
                      : stripForeignSummarySentences(fallback.summary, [
                          JSON.stringify(data),
                          ...inputsSummary.map((i) => i.value),
                        ]),
                inputsSummary,
                spec.engineKey,
              );
            // Assumption impacts, best-effort after the solve: the same
            // inputs re-run against the assumption-impact endpoint. A
            // failure here never blocks or changes the solved result.
            const impacts = await fetchAssumptionImpacts(
              computeUrl,
              spec.engineKey,
              engineInputs,
              standard,
            );
            if (impacts) example.assumptionImpacts = impacts;
            // Step citations that name a catalogued standard link to
            // its Knowledge page (same resolver as the follow-up
            // Sources). Best effort, never blocking: a catalogue
            // failure leaves the citations as plain text.
            await attachCitationHrefs(example);
            return {
              source: "engine",
              unavailable: null,
              example,
              moduleKey: spec.engineKey,
              domain: spec.domain,
              inputPayload,
              inputHash: data.provenance?.input_hash || localHash,
              slugBasis: localHash,
              engineVersion: data.provenance?.engine_version ?? null,
            };
          }
          break;
        }
        if (
          res.status === 502 ||
          res.status === 503 ||
          res.status === 504 ||
          res.status === 404 ||
          res.status === 429
        ) {
          // Sleeping, mid-deploy, or hibernate-rate-limited service —
          // the request itself wakes it; try again with a longer
          // window. On the last attempt, say so honestly. A 404
          // answers 503, never 404: the module key was already
          // validated against the web registry, so the engine simply
          // hasn't recognised it yet.
          await res.text().catch(() => "");
          if (isLast) {
            unavailable = {
              reason: "unreachable",
              message:
                res.status === 404
                  ? "The compute engine didn't recognise this module yet — it may still be starting after a deploy. Try again in a minute."
                  : res.status === 429
                    ? "The compute engine is busy right now — too many requests at once. Wait a minute and try again."
                    : "The compute engine couldn't be reached after several attempts — it may be offline. Try again in a minute.",
              status: 503,
            };
          }
          continue;
        }
        // The engine answered but rejected the request (bad inputs, module error…).
        const body = await res.text().catch(() => "");
        unavailable = {
          reason: "engine-error",
          message: `The compute engine couldn't process these inputs (error ${res.status}). Review the values and rerun.`,
          status: res.status,
          detail: body.trim().slice(0, 600) || undefined,
        };
        break;
      } catch (err) {
        // Couldn't reach the engine at all (offline, still starting, timed out).
        if (isLast) {
          unavailable = {
            reason: "unreachable",
            message:
              "The compute engine couldn't be reached after several attempts — it may be offline. Try again in a minute.",
            detail: err instanceof Error ? err.message : undefined,
          };
        }
        // Otherwise the next attempt waits longer — the first request is
        // what wakes a sleeping service, and it needs time to boot.
      }
    }
  }

  // Fallback: we could NOT compute the user's inputs. We still return the
  // bundled, hand-verified golden example so callers can offer it as an explicit
  // "view a worked example" — but `unavailable` is set so it is NEVER shown as
  // the user's own result. The saved engine-mapped golden exists only for the
  // module's default variant (EC2 design / EC2 moment); every other
  // code/mode variant falls back to its own authored example instead of the
  // wrong-code default — with the request's own payload/hash, never the
  // default variant's saved payload.
  const savedExamples = VERIFIED_TESTING_EXAMPLES as unknown as Record<string,
    Pick<ComputeOutcome, "example" | "inputPayload" | "inputHash" | "slugBasis" | "engineVersion">>;
  const saved = savedExamples[spec.engineKey];
  const useSaved = saved != null && fallback === spec.fallback;
  return {
    source: "verified-example",
    unavailable,
    example: applyAdvisoryDesignTargetSteps(useSaved ? saved.example : fallback),
    moduleKey: spec.engineKey,
    domain: spec.domain,
    inputPayload: useSaved ? saved.inputPayload : inputPayload,
    inputHash: useSaved ? saved.inputHash : localHash,
    slugBasis: useSaved ? saved.slugBasis : localHash,
    engineVersion: useSaved ? saved.engineVersion : null,
  };
}
