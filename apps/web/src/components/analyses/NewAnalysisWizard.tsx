"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import Link from "next/link";
import type { Route } from "next";
import { useSearchParams } from "next/navigation";
import { Icon, type IconName } from "@/components/ui/Icon";
import { useToast } from "@/components/ui/Toast";
import { useOnlineStatus } from "@/lib/offline/useOnlineStatus";
import { recordRecentlyCreatedProject } from "@/lib/projects/recent-project";
import { QueueRunCard } from "@/components/offline/QueueRunCard";
import { Chip } from "@/components/ui/Chip";
import { VerifiablePanel } from "@/components/compute/VerifiablePanel";
import { GuidedSolvePanel } from "@/components/compute/GuidedSolvePanel";
import { pickUnit, resolvedUnits, type UnitPreferences } from "@/lib/units";
import { EngineWakePanel } from "@/components/engine/EngineWakePanel";
import { EngineWakeInline } from "@/components/engine/EngineWakeInline";
import { TRIAXIAL_EXAMPLE } from "@/lib/compute/triaxial-example";
import { BEAM_EXAMPLE } from "@/lib/compute/beam-example";
import { ATTERBERG_EXAMPLE } from "@/lib/compute/atterberg-example";
import { COMPACTION_EXAMPLE } from "@/lib/compute/compaction-example";
import { PARTICLE_SIZE_EXAMPLE } from "@/lib/compute/particle-size-example";
import { DIRECT_SHEAR_EXAMPLE } from "@/lib/compute/direct-shear-example";
import {
  RC_BEAM_FLEXURE_ACI_DESIGN_EXAMPLE,
  RC_BEAM_FLEXURE_ACI_EXAMPLE,
  RC_BEAM_FLEXURE_BS8110_EXAMPLE,
  RC_BEAM_FLEXURE_DESIGN_EXAMPLE,
  RC_BEAM_FLEXURE_EXAMPLE,
} from "@/lib/compute/rc-beam-flexure-example";
import { MANNING_EXAMPLE } from "@/lib/compute/manning-example";
import { CONCRETE_STRENGTH_EXAMPLE } from "@/lib/compute/concrete-strength-example";
import { TRAVERSE_BOWDITCH_EXAMPLE } from "@/lib/compute/traverse-bowditch-example";
import { CIRCULAR_CURVE_EXAMPLE } from "@/lib/compute/circular-curve-example";
import { VERTICAL_CURVE_EXAMPLE } from "@/lib/compute/vertical-curve-example";
import { HORIZONTAL_CURVE_EXAMPLE } from "@/lib/compute/horizontal-curve-example";
import { DO_SAG_EXAMPLE } from "@/lib/compute/do-sag-example";
import { HYDRAULIC_JUMP_EXAMPLE } from "@/lib/compute/hydraulic-jump-example";
import { FLEXURAL_STRENGTH_EXAMPLE } from "@/lib/compute/flexural-strength-example";
import { COLUMN_BUCKLING_EXAMPLE } from "@/lib/compute/column-buckling-example";
import { LOAD_COMBINATIONS_BS8110_EXAMPLE, LOAD_COMBINATIONS_EXAMPLE } from "@/lib/compute/load-combinations-example";
import { RC_SECTION_BS8110_EXAMPLE, RC_SECTION_EXAMPLE } from "@/lib/compute/rc-section-example";
import {
  RC_BEAM_SHEAR_ACI_CAPACITY_EXAMPLE,
  RC_BEAM_SHEAR_ACI_EXAMPLE,
  RC_BEAM_SHEAR_BS8110_EXAMPLE,
  RC_BEAM_SHEAR_CAPACITY_EXAMPLE,
  RC_BEAM_SHEAR_EXAMPLE,
} from "@/lib/compute/rc-beam-shear-example";
import { RC_COLUMN_BS8110_EXAMPLE, RC_COLUMN_EXAMPLE } from "@/lib/compute/rc-column-example";
import { BEARING_CAPACITY_EXAMPLE } from "@/lib/compute/bearing-capacity-example";
import { LATERAL_EARTH_PRESSURE_EXAMPLE } from "@/lib/compute/lateral-earth-pressure-example";
import { SLOPE_STABILITY_EXAMPLE } from "@/lib/compute/slope-stability-example";
import { CONSOLIDATION_EXAMPLE } from "@/lib/compute/consolidation-example";
import { PIPE_FLOW_EXAMPLE } from "@/lib/compute/pipe-flow-example";
import { SEDIMENTATION_EXAMPLE } from "@/lib/compute/sedimentation-example";
import { TRUSS_EXAMPLE } from "@/lib/compute/truss-example";
import { FRAME_EXAMPLE } from "@/lib/compute/frame-example";
import { TrussInputs } from "@/components/analyses/TrussInputs";
import { FrameInputs } from "@/components/analyses/FrameInputs";
import { LevellingExamples } from "@/components/analyses/LevellingExamples";
import { levellingCaseBody } from "@/lib/compute/levelling-cases";
import { TraverseExamples } from "@/components/analyses/TraverseExamples";
import { traverseCaseBody } from "@/lib/compute/traverse-cases";
import { defaultTrussInputs, trussInputError, trussReviewRows } from "@/lib/compute/truss-inputs";
import { defaultFrameInputs, frameInputError, frameReviewRows } from "@/lib/compute/frame-inputs";
import VERIFIED_TESTING_EXAMPLES from "@/lib/compute/verified-testing-examples.json";
import { LEVELLING_EXAMPLE } from "@/lib/compute/levelling-example";
import type { WorkedExample } from "@/lib/compute/types";
import type { PracticeCategoryId } from "@/lib/data/practice-categories";
import type { ComputeBody, ComputeUnavailable } from "@/lib/compute/run";
import { DOMAINS, METHODS, resolveWizardMethod } from "@/lib/data/methods";
import { ImportTrials } from "@/components/analyses/ImportTrials";
import { AddToReportMenu } from "@/components/reports/AddToReportMenu";
import { saveAnalysisAction, saveAnalysisToNewProjectAction, listInputTemplatesAction, deleteInputTemplateAction } from "@/app/(app)/analyses/new/actions";
import type { InputTemplate } from "@/lib/db/input-templates";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { latexToHtml } from "@/lib/compute/sci-format";
import type { Material } from "@/lib/data/materials";
import {
  materialCategoriesForMethod,
  methodsForMaterial,
  prefillForMethod,
  type MaterialFill,
  type MaterialMethodKey,
} from "@/lib/compute/material-prefill";

const STEPS = [
  { title: "Domain", desc: "Engineering discipline" },
  { title: "Method", desc: "Compute module" },
  { title: "Standard", desc: "Governing basis" },
  { title: "Inputs", desc: "Measured values" },
  { title: "Review", desc: "Confirm before computing" },
  { title: "Run", desc: "Deterministic result" },
];

/** One load case in the load-combination form. `linkLabel` names the saved
 * analysis result the value was linked from (e.g. "Beam analysis — M_max");
 * absent when the value was typed in. */
type LcCase = {
  name: string;
  type: string;
  value: number;
  linkLabel?: string;
};

/** A saved analysis with its headline results, as returned by
 * GET /api/analyses/linkable — the picker the form links case values from. */
type LinkableAnalysisItem = {
  id: string;
  projectSlug: string;
  projectName: string;
  name: string;
  module: string;
  results: { key: string; value: number; unit: string | null }[];
};

/** Load-case types the engine accepts, with the label the form shows. */
const LC_TYPES: { value: string; label: string }[] = [
  { value: "dead", label: "Dead (permanent)" },
  { value: "imposed", label: "Imposed (live)" },
  { value: "wind", label: "Wind" },
  { value: "snow", label: "Snow" },
  { value: "roof_live", label: "Roof live" },
  { value: "rain", label: "Rain" },
  { value: "seismic", label: "Seismic" },
];

type MethodKey =
  | "triaxial"
  | "beam"
  | "atterberg"
  | "compaction"
  | "particle-size"
  | "direct-shear"
  | "bearing-capacity"
  | "lateral-earth-pressure"
  | "slope-stability"
  | "consolidation"
  | "rc-beam-flexure"
  | "manning"
  | "concrete-strength"
  | "traverse-bowditch"
  | "circular-curve"
  | "vertical-curve"
  | "horizontal-curve"
  | "do-sag"
  | "hydraulic-jump"
  | "pipe-flow"
  | "sedimentation"
  | "levelling"
  | "truss-joints"
  | "frame-2d"
  | "flexural-strength"
  | "rc-beam-shear"
  | "column-buckling"
  | "load-combinations"
  | "rc-section"
  | "rc-column";

type MethodConfig = {
  alias: MethodKey;
  moduleKey: string;
  version: string;
  domainKey: string;
  domainName: string;
  domainIcon: IconName;
  name: string;
  summary: string;
  outputs: string;
  standardHeader: string; // "Governing standard" | "Governing principle"
  standard: string;
  standardBlurb: string;
  example: WorkedExample;
};

const METHOD_CONFIGS: Record<MethodKey, MethodConfig> = {
  triaxial: {
    alias: "triaxial",
    moduleKey: "geotech.triaxial",
    version: "0.2.0",
    domainKey: "geotechnical",
    domainName: "Geotechnical",
    domainIcon: "layers",
    name: "Triaxial shear strength (CU)",
    summary:
      "Reduces raw consolidated-undrained triaxial readings (cell pressure σ₃, proving-ring reading R, axial deformation ΔL and pore pressure u) to the deviator, principal and effective stresses, then fits BOTH the effective (φ′, c′) and total (φ_cu, c_cu) Mohr-Coulomb envelopes.",
    outputs: "phi_prime, c_prime, phi_cu, c_cu",
    standardHeader: "Governing standard",
    standard: TRIAXIAL_EXAMPLE.provenance.standard,
    standardBlurb:
      "BS 1377-8 — Shear strength tests (effective stress); consolidated-undrained triaxial with pore-pressure measurement. This clause is attached to the analysis and cited on every number the engine returns, before any computation runs.",
    example: TRIAXIAL_EXAMPLE,
  },
  beam: {
    alias: "beam",
    moduleKey: "struct.beam_simply_supported",
    version: "0.3.1",
    domainKey: "structural",
    domainName: "Structural",
    domainIcon: "cube",
    name: "Beam analysis",
    summary:
      "Reactions, shear-force and bending-moment diagrams for any prismatic beam — determinate (simply-supported, overhang, cantilever) or indeterminate (continuous, propped, fixed-fixed) — under point loads, partial/trapezoidal distributed bands and applied couples. Add a section and material and it also returns the deflected shape δ(x).",
    outputs: "R_A…R_F, M_max, M_hog, V_max, δ_max",
    standardHeader: "Governing principle",
    standard: BEAM_EXAMPLE.provenance.standard,
    standardBlurb:
      "Static equilibrium (ΣF_y = 0, ΣM = 0) for a determinate beam; the compatibility (direct-stiffness) method when the beam is indeterminate. The governing principle is stated up front and cited on the derivation — no result is shown without the basis that backs it.",
    example: BEAM_EXAMPLE,
  },
  atterberg: {
    alias: "atterberg",
    moduleKey: "geotech.atterberg",
    version: "0.1.0",
    domainKey: "geotechnical",
    domainName: "Geotechnical",
    domainIcon: "layers",
    name: "Atterberg limits (LL, PL, PI)",
    summary:
      "Fits the flow line to Casagrande-cup and thread-rolling trials to recover the liquid limit, plastic limit and plasticity index, then classifies the soil on the plasticity chart.",
    outputs: "LL, PL, PI, LI",
    standardHeader: "Governing standard",
    standard: ATTERBERG_EXAMPLE.provenance.standard,
    standardBlurb:
      "BS 1377-2 — Classification tests (liquid limit, plastic limit). The clause is attached to the analysis and cited on every number the engine returns, before any computation runs.",
    example: ATTERBERG_EXAMPLE,
  },
  compaction: {
    alias: "compaction",
    moduleKey: "geotech.compaction",
    version: "0.1.0",
    domainKey: "geotechnical",
    domainName: "Geotechnical",
    domainIcon: "layers",
    name: "Proctor compaction (OMC, MDD)",
    summary:
      "Reduces each compaction point to a dry density, fits the compaction curve and reports the maximum dry density at the optimum moisture content, with the zero-air-voids ceiling and degree of saturation at the peak.",
    outputs: "MDD, OMC, S_opt",
    standardHeader: "Governing standard",
    standard: COMPACTION_EXAMPLE.provenance.standard,
    standardBlurb:
      "BS 1377-4 — Compaction-related tests (Proctor). The clause is attached to the analysis and cited on every number the engine returns, before any computation runs.",
    example: COMPACTION_EXAMPLE,
  },
  "particle-size": {
    alias: "particle-size",
    moduleKey: "geotech.particle_size",
    version: "0.1.0",
    domainKey: "geotechnical",
    domainName: "Geotechnical",
    domainIcon: "layers",
    name: "Particle-size distribution (sieve analysis)",
    summary:
      "Reduces a sieve stack to the percent passing each aperture, builds the grading curve, reads off D₁₀/D₃₀/D₆₀ and reports the uniformity and curvature coefficients with a gravel/sand/fines split and grading verdict.",
    outputs: "D10, D30, D60, Cu, Cc",
    standardHeader: "Governing standard",
    standard: PARTICLE_SIZE_EXAMPLE.provenance.standard,
    standardBlurb:
      "BS 1377-2 — Classification tests (particle-size distribution by sieving). The clause is attached to the analysis and cited on every number the engine returns, before any computation runs.",
    example: PARTICLE_SIZE_EXAMPLE,
  },
  "direct-shear": {
    alias: "direct-shear",
    moduleKey: "geotech.direct_shear",
    version: "0.2.0",
    domainKey: "geotechnical",
    domainName: "Geotechnical",
    domainIcon: "layers",
    name: "Direct shear box (φ, c envelope)",
    summary:
      "Reduces the raw bench readings (normal load N, peak proving-ring reading R, box side L, ring calibration C) to σₙ = N/A and τ = F/A, fits the Mohr–Coulomb failure envelope τ = c + σₙ·tan φ by least squares, and reads the angle of shearing resistance off the slope and the cohesion off the intercept.",
    outputs: "phi, c, R2",
    standardHeader: "Governing standard",
    standard: DIRECT_SHEAR_EXAMPLE.provenance.standard,
    standardBlurb:
      "BS 1377-7 — Shear strength tests (total stress), small shear box. The clause is attached to the analysis and cited on every number the engine returns, before any computation runs.",
    example: DIRECT_SHEAR_EXAMPLE,
  },
  "bearing-capacity": {
    alias: "bearing-capacity",
    moduleKey: "geotech.bearing_capacity",
    version: "0.1.0",
    domainKey: "geotechnical",
    domainName: "Geotechnical",
    domainIcon: "layers",
    name: "Bearing capacity (shallow foundation, Terzaghi / Meyerhof / EC7)",
    summary:
      "Builds the ultimate bearing capacity of a shallow footing from the classic three-term equation q_ult = c·N_c + q·N_q + ½γB·N_γ, with the shape, depth and inclination factors worked through, for ANY footing (strip, square, circular, rectangular) in drained or undrained ground by Terzaghi (1943), Meyerhof (1963) or Eurocode 7. Solve for the bearing capacity of a given footing, or the least footing size that carries a required load.",
    outputs: "q_ult, q_net,ult, q_allow, Q_allow / q_Rd, N_c, N_q, N_γ, B",
    standardHeader: "Governing standard",
    standard: BEARING_CAPACITY_EXAMPLE.provenance.standard,
    standardBlurb:
      "Terzaghi (1943) / Meyerhof (1963) bearing-capacity theory for the working-stress methods; BS EN 1997-1 (Eurocode 7) Annex D for the partial-factor design resistance. The basis is attached to the analysis and cited on every number the engine returns, before any computation runs.",
    example: BEARING_CAPACITY_EXAMPLE,
  },
  "lateral-earth-pressure": {
    alias: "lateral-earth-pressure",
    moduleKey: "geotech.lateral_earth_pressure",
    version: "0.1.0",
    domainKey: "geotechnical",
    domainName: "Geotechnical",
    domainIcon: "layers",
    name: "Lateral earth pressure (retaining wall, Rankine / Coulomb)",
    summary:
      "Builds the lateral earth pressure a backfill exerts on a retaining wall from first principles — the earth-pressure coefficient K, the pressure profile σ_h = K·σ'_v (∓ 2c√K for cohesion, + u below the water table), and its exact integral for the resultant thrust and line of action — for ANY wall by Rankine (1857) or Coulomb (1776), in the active, passive or at-rest state, with surcharge, cohesion (active tension crack), sloping or battered backfill and a water table. Solve for the thrust, or check a gravity wall against overturning, sliding and base bearing.",
    outputs: "K, P, P_h, P_v, ȳ, M_overturn, σ_h,base, z_crack, P_water / W, FS_overturning, FS_sliding, e, q_toe, q_heel",
    standardHeader: "Governing standard",
    standard: LATERAL_EARTH_PRESSURE_EXAMPLE.provenance.standard,
    standardBlurb:
      "Rankine (1857) and Coulomb (1776) earth-pressure theory, as set out in Das — Principles of Geotechnical Engineering; gravity-wall stability follows BS EN 1997-1 (Eurocode 7) / BS 8002. The basis is attached to the analysis and cited on every number the engine returns, before any computation runs.",
    example: LATERAL_EARTH_PRESSURE_EXAMPLE,
  },
  "slope-stability": {
    alias: "slope-stability",
    moduleKey: "geotech.slope_stability",
    version: "0.1.0",
    domainKey: "geotechnical",
    domainName: "Geotechnical",
    domainIcon: "layers",
    name: "Slope stability (infinite / Culmann planar / Bishop & Fellenius slices)",
    summary:
      "Forms the factor of safety of a soil slope from limit equilibrium — the drained shear strength τ_f = c′ + σ′·tanφ′ available on the assumed slip surface over the shear it must carry, FS = Σresisting / Σdriving — for ANY slope by three methods: the infinite slope (slip plane parallel to the surface), the Culmann planar wedge (a single plane through the toe), or the circular method of slices solved by both Fellenius and Bishop's simplified routine. Handles cohesive or cohesionless soil, a pore-pressure ratio r_u, steady seepage parallel to the slope, and a crest surcharge. Solve for the factor of safety as configured, or invert for the critical height / slip depth at a target FS.",
    outputs: "FS, FS_Bishop, FS_Fellenius, θ_cr, σ_n, u, τ, τ_f, ΣW·sinα, H_c / z_c",
    standardHeader: "Governing basis",
    standard: SLOPE_STABILITY_EXAMPLE.provenance.standard,
    standardBlurb:
      "Limit-equilibrium slope-stability theory — infinite slope, Culmann (1866) planar wedge, Fellenius (1936) ordinary method of slices and Bishop's (1955) simplified method — as set out in Das — Principles of Geotechnical Engineering. The basis is attached to the analysis and cited on every number the engine returns, before any computation runs.",
    example: SLOPE_STABILITY_EXAMPLE,
  },
  "rc-beam-flexure": {
    alias: "rc-beam-flexure",
    moduleKey: "struct.rc_beam_flexure",
    version: "0.3.0",
    domainKey: "structural",
    domainName: "Structural",
    domainIcon: "cube",
    name: "RC beam flexure (M_Rd, EC2 / ACI / BS 8110)",
    summary:
      "Solves the ultimate moment of resistance of a singly-reinforced rectangular section — the EC2 rectangular stress block, the ACI 318 Whitney block, or the BS 8110-1 simplified block: the neutral-axis depth from equilibrium, a ductility check, and M_Rd as the steel force over the lever arm.",
    outputs: "M_Rd, x, z, x_over_d, rho",
    standardHeader: "Governing standard",
    standard: RC_BEAM_FLEXURE_EXAMPLE.provenance.standard,
    standardBlurb:
      "BS EN 1992-1-1 (Eurocode 2) §6.1 — bending of reinforced-concrete sections at the ultimate limit state; ACI 318 §22.2 for the Whitney-block alternative; BS 8110-1 §3.4.4 for the simplified-block alternative. The clause is attached to the analysis and cited on every number the engine returns, before any computation runs.",
    example: RC_BEAM_FLEXURE_EXAMPLE,
  },
  "rc-beam-shear": {
    alias: "rc-beam-shear",
    moduleKey: "struct.rc_beam_shear",
    version: "0.2.0",
    domainKey: "structural",
    domainName: "Structural",
    domainIcon: "cube",
    name: "RC beam shear (any section, EC2 / ACI / BS 8110)",
    summary:
      "Designs or checks the shear reinforcement of any RC section by the EC2 variable-strut-inclination truss, the ACI 318 V_c + V_s model, or the BS 8110-1 Table 3.8 v_c + Table 3.7 links model. Solve for the required links A_sw/s given a design shear, or the shear resistance V_Rd given the links — with the strut angle θ, the web-crushing limit and the code minimum all worked through.",
    outputs: "V_Rd, A_sw/s, θ, V_Rd,max, V_c, V_s",
    standardHeader: "Governing standard",
    standard: RC_BEAM_SHEAR_EXAMPLE.provenance.standard,
    standardBlurb:
      "BS EN 1992-1-1 (Eurocode 2) §6.2 — shear, on the variable-strut-inclination truss; ACI 318 §22.5 for the V_c + V_s alternative; BS 8110-1 §3.4.5 for the v_c + links alternative. The clause is attached to the analysis and cited on every number the engine returns, before any computation runs.",
    example: RC_BEAM_SHEAR_EXAMPLE,
  },
  "column-buckling": {
    alias: "column-buckling",
    moduleKey: "struct.column_buckling",
    version: "0.1.0",
    domainKey: "structural",
    domainName: "Structural",
    domainIcon: "cube",
    name: "Column buckling (Euler critical load)",
    summary:
      "Finds the elastic critical (Euler) buckling load of an axially loaded column: the effective length K·L from the end restraints, the radius of gyration and slenderness from the section, and P_cr = π²EI/L_e² for the critical load and stress — with a slenderness check against the yield strength for whether elastic buckling or squashing governs.",
    outputs: "P_cr, sigma_cr, lambda, L_e, r",
    standardHeader: "Governing standard",
    standard: COLUMN_BUCKLING_EXAMPLE.provenance.standard,
    standardBlurb:
      "BS EN 1993-1-1 (Eurocode 3) §6.3 — buckling resistance of compression members, on the Euler elastic-critical-load basis. The clause is attached to the analysis and cited on every number the engine returns, before any computation runs.",
    example: COLUMN_BUCKLING_EXAMPLE,
  },
  "load-combinations": {
    alias: "load-combinations",
    moduleKey: "struct.load_combinations",
    version: "0.2.0",
    domainKey: "structural",
    domainName: "Structural",
    domainIcon: "cube",
    name: "Load combinations (load-linking)",
    summary:
      "Combines the characteristic effects of your load cases — dead, imposed, wind, snow and more — into code design combinations: EN 1990 Eq. 6.10 (ULS, γG = 1.35 / 1.0) with the SLS characteristic, frequent and quasi-permanent sets, ASCE 7 LRFD and ASD, or BS 8110-1 Table 2.1 (ULS combinations 1–3 with γ_f, SLS unfactored). Each case value can be typed in or linked from a saved analysis result, so the moment from a dead-load run and the same moment from a live-load run combine into one governing design effect.",
    outputs: "Governing ULS, Governing SLS, Governing LRFD, Governing ASD",
    standardHeader: "Governing standard",
    standard: LOAD_COMBINATIONS_EXAMPLE.provenance.standard,
    standardBlurb:
      "BS EN 1990 (Eurocode — Basis of structural design) §6.4.3.2 Eq. 6.10 and §6.5.3, with ψ factors from Table A1.1; ASCE/SEI 7-16 §2.3 (LRFD) and §2.4 (ASD) for the American sets; BS 8110-1:1997 Table 2.1 (§2.4.3.1) for the BS sets. The clause is attached to the analysis and cited on every number the engine returns, before any computation runs.",
    example: LOAD_COMBINATIONS_EXAMPLE,
  },
  "rc-section": {
    alias: "rc-section",
    moduleKey: "struct.rc_section",
    version: "0.2.0",
    domainKey: "structural",
    domainName: "Structural",
    domainIcon: "cube",
    name: "RC section analysis",
    summary:
      "One reinforced-concrete section, entered once, analysed for flexure, shear and axial–moment together: moment capacity M_Rd, shear resistance V_Rd with the links, and the N–M capacity at the axial load — with a combined utilisation verdict for the stated demands. Rectangular sections with links, to EC2, ACI 318 or BS 8110-1.",
    outputs: "M_Rd, V_Rd, M_Rd at N_Ed, utilisation, verdict",
    standardHeader: "Governing standard",
    standard: RC_SECTION_EXAMPLE.provenance.standard,
    standardBlurb:
      "BS EN 1992-1-1 (Eurocode 2) §6.1/§6.2/§5.8 — flexure, shear and combined axial force and bending of RC sections; ACI 318 for the US alternative; BS 8110-1 §3.4.4/§3.4.5/§3.8.4 for the BS alternative. The clause is attached to the analysis and cited on every number the engine returns, before any computation runs.",
    example: RC_SECTION_EXAMPLE,
  },
  "rc-column": {
    alias: "rc-column",
    moduleKey: "struct.rc_column",
    version: "0.2.0",
    domainKey: "structural",
    domainName: "Structural",
    domainIcon: "cube",
    name: "RC column N–M interaction (any section, EC2 / ACI / BS 8110)",
    summary:
      "Builds the axial–moment (N–M) interaction diagram of a short RC column from strain compatibility — squash load, balanced point, pure bending and pure tension anchors — for a rectangular or circular section by EC2, ACI 318 or BS 8110-1. Solve for the moment capacity M_Rd at a given axial load, or check a demand pair (N_Ed, M_Ed) against the envelope.",
    outputs: "M_Rd, N_bal, M_bal, N_0, M_0, utilization",
    standardHeader: "Governing standard",
    standard: RC_COLUMN_EXAMPLE.provenance.standard,
    standardBlurb:
      "BS EN 1992-1-1 (Eurocode 2) §6.1 — combined axial force and bending of RC sections; ACI 318 §22.4 for the US strength-reduction alternative; BS 8110-1 §3.8.4 for the simplified-block alternative. The clause is attached to the analysis and cited on every number the engine returns, before any computation runs.",
    example: RC_COLUMN_EXAMPLE,
  },
  manning: {
    alias: "manning",
    moduleKey: "hyd.manning",
    version: "0.2.0",
    domainKey: "hydraulics",
    domainName: "Water & Hydraulics",
    domainIcon: "activity",
    name: "Manning open-channel flow",
    summary:
      "Steady uniform flow by Manning's equation in ANY prismatic section — rectangular, triangular, trapezoidal or a circular pipe running part-full — solving for whichever quantity is unknown: discharge Q from a known depth, the normal depth from a target Q (by iteration), the bed slope, or the roughness. Returns the full hydraulic picture (A, P, R, V, Q, T, Fr) and the section diagram.",
    outputs: "Q, V, R, Fr, y_n, S, n",
    standardHeader: "Governing principle",
    standard: MANNING_EXAMPLE.provenance.standard,
    standardBlurb:
      "Manning's resistance equation V = (1/n)·R^(2/3)·S^(1/2) (SI form, k = 1.0), after Chow, Open-Channel Hydraulics. The governing relation is stated up front and cited on every number the engine returns, before any computation runs.",
    example: MANNING_EXAMPLE,
  },
  "concrete-strength": {
    alias: "concrete-strength",
    moduleKey: "mat.concrete_strength",
    version: "0.1.0",
    domainKey: "materials",
    domainName: "Materials",
    domainIcon: "beaker",
    name: "Concrete compressive strength (f_ck)",
    summary:
      "Reduces the raw failure loads of a set of cubes or cylinders to compressive strengths f_c = P/A, forms the sample mean and standard deviation, estimates the characteristic strength f_ck = f_cm − k·s (5% fractile), and — when a class is specified — applies the two BS EN 206 conformity criteria.",
    outputs: "f_cm, f_ck, s, f_ci_min",
    standardHeader: "Governing standard",
    standard: CONCRETE_STRENGTH_EXAMPLE.provenance.standard,
    standardBlurb:
      "BS EN 12390-3 — testing hardened concrete, compressive strength of specimens; statistical acceptance to BS EN 206 / EN 1990. The standard is attached to the analysis and cited on every number the engine returns, before any computation runs.",
    example: CONCRETE_STRENGTH_EXAMPLE,
  },
  "flexural-strength": {
    alias: "flexural-strength",
    moduleKey: "mat.flexural_strength",
    version: "0.1.0",
    domainKey: "materials",
    domainName: "Materials",
    domainIcon: "beaker",
    name: "Concrete flexural strength (modulus of rupture)",
    summary:
      "Reduces the raw failure loads of concrete prisms to a modulus of rupture under third-point (four-point) or centre-point (three-point) loading, forms the sample mean and standard deviation, estimates the characteristic value f_rk = f_rm − k·s (5% fractile), and — when a minimum is specified — reports whether the concrete clears it.",
    outputs: "f_rm, f_rk_est, s, f_r_min",
    standardHeader: "Governing standard",
    standard: FLEXURAL_STRENGTH_EXAMPLE.provenance.standard,
    standardBlurb:
      "BS EN 12390-5 — testing hardened concrete, flexural strength of test specimens; sample statistics and the characteristic fractile to BS EN 1990. The standard is attached to the analysis and cited on every number the engine returns, before any computation runs.",
    example: FLEXURAL_STRENGTH_EXAMPLE,
  },
  "traverse-bowditch": {
    alias: "traverse-bowditch",
    moduleKey: "svy.traverse_bowditch",
    version: "0.1.0",
    domainKey: "surveying",
    domainName: "Surveying & Geomatics",
    domainIcon: "target",
    name: "Traverse adjustment (Bowditch rule)",
    summary:
      "Closes a surveyed loop traverse: reduces each leg to its latitude (ΔN = L·cos θ) and departure (ΔE = L·sin θ), finds the closing error and linear misclosure, reports the relative precision 1:(P/e), distributes the error by the Bowditch (compass) rule in proportion to leg length, and returns the adjusted station coordinates and the enclosed area.",
    outputs: "misclosure, precision, area",
    standardHeader: "Governing standard",
    standard: TRAVERSE_BOWDITCH_EXAMPLE.provenance.standard,
    standardBlurb:
      "Ghilani — Elementary Surveying (traverse computation and the Bowditch/compass rule for balancing a closed traverse). The reference is attached to the analysis and cited on every number the engine returns, before any computation runs.",
    example: TRAVERSE_BOWDITCH_EXAMPLE,
  },
  "circular-curve": {
    alias: "circular-curve",
    moduleKey: "svy.circular_curve",
    version: "0.1.0",
    domainKey: "surveying",
    domainName: "Surveying & Geomatics",
    domainIcon: "target",
    name: "Circular curve setting-out (deflection angles)",
    summary:
      "Sets out a simple circular horizontal curve from the deflection angle Δ, radius R and PI chainage: the tangent length T, arc length L, long chord C, external distance E, mid-ordinate M and degree of curve D, the PC/PT chainages, and the full peg-by-peg deflection-angle schedule (arc, deflection δ in decimal and d°m′s″, and chord from PC) that closes exactly on Δ/2 at the PT.",
    outputs: "tangent, curve_length, external, pc_station, pt_station",
    standardHeader: "Governing standard",
    standard: CIRCULAR_CURVE_EXAMPLE.provenance.standard,
    standardBlurb:
      "Ghilani — Elementary Surveying (circular-curve geometry and setting-out by deflection angles from the back tangent). The reference is attached to the analysis and cited on every number the engine returns, before any computation runs.",
    example: CIRCULAR_CURVE_EXAMPLE,
  },
  "vertical-curve": {
    alias: "vertical-curve",
    moduleKey: "trn.vertical_curve",
    version: "0.1.0",
    domainKey: "transportation",
    domainName: "Transportation",
    domainIcon: "grid",
    name: "Vertical curve (crest / sag)",
    summary:
      "Sets out an equal-tangent parabolic vertical curve joining two grades: the algebraic grade difference A and rate of curvature K, the begin/end-of-curve (BVC/EVC) stations and elevations, the elevation at any station along the parabola, and the high/low turning point that governs drainage and sight distance.",
    outputs: "A, K, BVC / EVC, turning point",
    standardHeader: "Governing standard",
    standard: VERTICAL_CURVE_EXAMPLE.provenance.standard,
    standardBlurb:
      "AASHTO — A Policy on Geometric Design of Highways and Streets (the Green Book): equal-tangent parabolic vertical curves and the rate of vertical curvature K. The reference is attached to the analysis and cited on every number the engine returns, before any computation runs.",
    example: VERTICAL_CURVE_EXAMPLE,
  },
  "horizontal-curve": {
    alias: "horizontal-curve",
    moduleKey: "trn.horizontal_curve",
    version: "0.1.0",
    domainKey: "transportation",
    domainName: "Transportation",
    domainIcon: "grid",
    name: "Horizontal curve & super-elevation (min radius, banking, safe speed)",
    summary:
      "Designs a highway horizontal curve from the point-mass balance e + f = V²/(K·R): the sharpest (minimum) radius the maximum super-elevation and side friction can hold at the design speed, the radius beyond which a normal crown needs no banking, and the super-elevation to build. The same one equation, rearranged, also gives the banking a chosen radius needs, the greatest safe speed of a built curve, or the side friction an existing curve demands — with an optional sight-line clearance and super-elevation runoff length, in metric (km/h·m) or US (mph·ft) units.",
    outputs: "R_min, e_design, R_nc / e_required, f_required / V_safe / f_demand, utilization, M_clearance, L_runoff",
    standardHeader: "Governing standard",
    standard: HORIZONTAL_CURVE_EXAMPLE.provenance.standard,
    standardBlurb:
      "AASHTO — A Policy on Geometric Design of Highways and Streets (the Green Book), Ch. 3: the point-mass super-elevation equation e + f = V²/(gR) and the side-friction factors for horizontal-curve design. The reference is attached to the analysis and cited on every number the engine returns, before any computation runs.",
    example: HORIZONTAL_CURVE_EXAMPLE,
  },
  "do-sag": {
    alias: "do-sag",
    moduleKey: "env.do_sag",
    version: "0.1.0",
    domainKey: "environmental",
    domainName: "Environmental",
    domainIcon: "sparkle",
    name: "River DO sag (Streeter–Phelps)",
    summary:
      "Tracks the dissolved-oxygen deficit downstream of a waste discharge with the Streeter–Phelps model: the initial DO and self-purification ratio, the critical time at the bottom of the sag, the critical (maximum) deficit and the minimum DO the reach experiences, and — with a stream velocity — the distance below the outfall where the sag is worst.",
    outputs: "do_min, critical_deficit, critical_time, critical_distance",
    standardHeader: "Governing reference",
    standard: DO_SAG_EXAMPLE.provenance.standard,
    standardBlurb:
      "Davis — Introduction to Environmental Engineering: the Streeter–Phelps dissolved-oxygen sag model (first-order deoxygenation and reaeration). The reference is attached to the analysis and cited on every number the engine returns, before any computation runs.",
    example: DO_SAG_EXAMPLE,
  },
  "hydraulic-jump": {
    alias: "hydraulic-jump",
    moduleKey: "hyd.hydraulic_jump",
    version: "0.1.0",
    domainKey: "hydraulics",
    domainName: "Hydraulics",
    domainIcon: "activity",
    name: "Hydraulic jump (sequent depth, energy loss)",
    summary:
      "Analyses a hydraulic jump in a wide rectangular channel from the approach depth and unit discharge: the upstream velocity and Froude number, the sequent depth from Bélanger's momentum equation, the downstream Froude number, the specific energy each side and the head dissipated ΔE, the critical depth, and the USBR/Chow jump classification.",
    outputs: "y2, energy_loss, Fr1, V1, Fr2, critical_depth",
    standardHeader: "Governing reference",
    standard: HYDRAULIC_JUMP_EXAMPLE.provenance.standard,
    standardBlurb:
      "Chow — Open-Channel Hydraulics: the momentum (Bélanger) equation for the sequent depths of a jump and the specific-energy relations for the head it dissipates. The reference is attached to the analysis and cited on every number the engine returns, before any computation runs.",
    example: HYDRAULIC_JUMP_EXAMPLE,
  },
  consolidation: {
    alias: "consolidation",
    moduleKey: "geotech.consolidation",
    version: "0.1.0",
    domainKey: "geotechnical",
    domainName: "Geotechnical",
    domainIcon: "layers",
    name: "Consolidation settlement & time-rate (1-D, Terzaghi)",
    summary:
      "One-dimensional primary consolidation of a clay layer, for whichever question is asked: the settlement magnitude Sc from the compression indices Cc/Cr on the e–log σ' line (normally- or over-consolidated, the load free to cross the preconsolidation stress σ'p) or from the volume-compressibility mv; the time to reach a target degree of consolidation U; the degree — and the settlement S(t) so far — at a given elapsed time; or the coefficient of consolidation cv back-figured from an oedometer t₅₀/t₉₀. Terzaghi's time factor Tv = cv·t/H_dr² carries the rate, with single- or double-sided drainage.",
    outputs: "Sc, strain, delta_e, sigma_f, OCR, t_years, Tv, H_dr, U, S_t, cv",
    standardHeader: "Governing reference",
    standard: CONSOLIDATION_EXAMPLE.provenance.standard,
    standardBlurb:
      "Terzaghi's one-dimensional consolidation theory as set out in Das — Principles of Geotechnical Engineering: the e–log σ' compression law for the settlement magnitude and the time factor Tv = cv·t/H_dr² for its rate. The reference is attached to the analysis and cited on every number the engine returns, before any computation runs.",
    example: CONSOLIDATION_EXAMPLE,
  },
  "pipe-flow": {
    alias: "pipe-flow",
    moduleKey: "hyd.pipe_flow",
    version: "0.1.0",
    domainKey: "hydraulics",
    domainName: "Hydraulics",
    domainIcon: "activity",
    name: "Pipe flow head loss (pressurised — Darcy / Colebrook / Hazen–Williams)",
    summary:
      "Head loss in a pressurised, full-bore pipe, for whichever quantity is unknown: the friction head loss down a known pipe, the discharge a known available head can drive, or the smallest diameter that keeps the loss within a budget. Darcy–Weisbach hf = f·(L/D)·V²/2g carries any fluid — the friction factor is 64/Re in laminar flow and the Colebrook–White (iterated) or explicit Swamee–Jain law in turbulent flow — while Hazen–Williams gives the empirical water-only power law. The Reynolds number sorts the regime (laminar / transitional / turbulent), minor fitting losses ΣK·V²/2g add on, and a Moody or system chart frames the operating point.",
    outputs: "hf, h, h_minor, V, Re, f, D, Q",
    standardHeader: "Governing reference",
    standard: PIPE_FLOW_EXAMPLE.provenance.standard,
    standardBlurb:
      "Darcy–Weisbach with the Colebrook–White friction law, and the Hazen–Williams formula, as set out in Chadwick & Morfett — Hydraulics in Civil and Environmental Engineering. The reference is attached to the analysis and cited on every number the engine returns, before any computation runs.",
    example: PIPE_FLOW_EXAMPLE,
  },
  sedimentation: {
    alias: "sedimentation",
    moduleKey: "env.sedimentation",
    version: "0.1.0",
    domainKey: "environmental",
    domainName: "Environmental",
    domainIcon: "sparkle",
    name: "Sedimentation / discrete (Type I) settling",
    summary:
      "Discrete (Type I) particle settling in a grit chamber, plain settling tank or primary clarifier, for whichever quantity is unknown: the removal efficiency of a given particle in a given basin, its terminal settling velocity, the surface area to fully remove a design particle, or the smallest fully-removed particle. The settling velocity comes from Stokes' law in the laminar range (Re_p ≤ 1) and the iterated general drag law C_D = 24/Re_p + 3/√Re_p + 0.34 through the transitional and Newton regimes; water density and viscosity follow the temperature unless the fluid is overridden. The overflow rate vo = Q/A sets the removal (E = min(vs/vo, 1)), and the detention time, regime and a log–log settling curve come with it.",
    outputs: "removal, vs, vo, Re_p, surface_area, d_crit, t_detention",
    standardHeader: "Governing reference",
    standard: SEDIMENTATION_EXAMPLE.provenance.standard,
    standardBlurb:
      "Discrete (Type I) settling with the Stokes / Newton drag law and the ideal-basin overflow-rate removal rule, as set out in Davis & Cornwell — Introduction to Environmental Engineering. The reference is attached to the analysis and cited on every number the engine returns, before any computation runs.",
    example: SEDIMENTATION_EXAMPLE,
  },
  "truss-joints": {
    alias: "truss-joints", moduleKey: "struct.truss", version: "0.1.0",
    domainKey: "structural", domainName: "Structural", domainIcon: "cube",
    name: "Pin-jointed truss (joints & sections)",
    summary: "Find the support reactions and axial member forces of a statically determinate planar truss. Enter joint coordinates, supports, members and joint loads; follow the joint-equilibrium solution and optionally check one member by a section cut.",
    outputs: "Reactions, member forces, tension/compression, zero-force members",
    standardHeader: "Governing reference", standard: TRUSS_EXAMPLE.provenance.standard,
    standardBlurb: "Hibbeler — Structural Analysis: equilibrium of pin-jointed trusses. Loads act at joints and members carry axial force. This method does not assess deflection, buckling resistance or connection capacity.",
    example: TRUSS_EXAMPLE,
  },
  "frame-2d": {
    alias: "frame-2d", moduleKey: "struct.frame_2d", version: "0.1.0",
    domainKey: "structural", domainName: "Structural", domainIcon: "cube",
    name: "Planar frame (direct stiffness method)",
    summary: "Find the support reactions, member axial/shear/moment and deflections of a planar rigid-jointed frame — determinate or indeterminate. Enter joints, supports, members (explicit sections or Blueprints steel profiles) and loads; follow the stiffness solution, equilibrium checks and SFD/BMD/deflection diagrams.",
    outputs: "Reactions, member forces, SFD/BMD/deflection, joint displacements",
    standardHeader: "Governing reference", standard: FRAME_EXAMPLE.provenance.standard,
    standardBlurb: "Hibbeler — Structural Analysis: the direct stiffness method (Ku = F) for rigid-jointed frames. Sections come from explicit inputs or the Blueprints steel profile database (EN 1993). This method does not check member capacity, buckling resistance or connection capacity.",
    example: FRAME_EXAMPLE,
  },
  levelling: {
    alias: "levelling",
    moduleKey: "svy.levelling",
    version: "0.2.0",
    domainKey: "surveying",
    domainName: "Surveying & Geomatics",
    domainIcon: "target",
    name: "Levelling reduction (rise-and-fall / height of collimation)",
    summary:
      "Reduces a full spirit-levelling book to reduced levels by BOTH standard methods — rise-and-fall and height of collimation — for any run of instrument set-ups and change points. Runs every arithmetic check (ΣBS−ΣFS = last−first, the rise/fall check, and the collimation identity that catches a mis-reduced intermediate sight), and when the run closes on a benchmark reports the misclosure against a permissible tolerance and distributes it (by chainage when distances are given, else equally per set-up) so the last adjusted level closes exactly.",
    outputs: "reduced levels, misclosure, adjusted levels, ΣBS/ΣFS, checks",
    standardHeader: "Governing reference",
    standard: LEVELLING_EXAMPLE.provenance.standard,
    standardBlurb:
      "Schofield & Breach — Engineering Surveying: rise-and-fall and height-of-collimation reduction of a level book, the arithmetic checks that prove the reduction is self-consistent, and misclosure distribution to a closing benchmark. The reference is attached to the analysis and cited on every number the engine returns, before any computation runs.",
    example: LEVELLING_EXAMPLE,
  },
};

// Live, runnable methods grouped by department key — the Method step lists these
// as selectable, and a department is offered in the Domain step iff it has ≥1
// entry here. This is derived from METHOD_CONFIGS so adding a module (a config +
// its input UI) automatically makes it reachable — no second list to maintain.
const LIVE_BY_DOMAIN: Record<string, MethodConfig[]> = Object.values(METHOD_CONFIGS).reduce(
  (acc, c) => {
    (acc[c.domainKey] ??= []).push(c);
    return acc;
  },
  {} as Record<string, MethodConfig[]>,
);

// Raw CU triaxial readings for one specimen — the engine derives every
// intermediate (area correction, deviator, principal & effective stresses).
type TriaxialSpecimenRow = {
  cellPressure: number; // cell (confining) pressure σ₃, total (kPa)
  ringReading: number; // proving-ring reading R at failure (div)
  axialDeformation: number; // axial deformation ΔL at failure (mm)
  porePressure: number; // pore-water pressure u at failure (kPa)
};
type BeamLoad = { magnitude: number; position: number };
// A support and its restraint (TRANSVERSE count — the beam carries vertical
// loads only). Pin/roller carry a vertical reaction (r = 1); a fixed
// (built-in) end also carries a moment (r = 2; 3 in full 2-D, where a pin
// carries 2). Determinacy compares Σr against the two transverse
// equilibrium equations (ΣF_y = 0, ΣM = 0).
type BeamSupportKind = "pin" | "roller" | "fixed";
type BeamSupportRow = { position: number; kind: BeamSupportKind };
// A distributed-load band over [start, end]; uniform when wEnd is null (== wStart),
// otherwise a trapezoid/triangle from wStart to wEnd. Adds to any full-span w.
type BeamBandRow = { start: number; end: number; wStart: number; wEnd: number | null };
// An applied couple (moment) at a point; CCW positive.
type BeamMomentRow = { magnitude: number; position: number };
// Support shape presets. "simple" and "cantilever" derive their supports from L
// (so they track the span); "custom" exposes the full editor.
type BeamPreset = "simple" | "cantilever" | "custom";
const SUPPORT_R: Record<BeamSupportKind, number> = { pin: 1, roller: 1, fixed: 2 };
// Static determinacy of a planar beam: r = Σ(support restraints) vs 2 equations.
// TRANSVERSE count — the beam carries vertical loads only, so a fixed end
// counts 2 here (vertical reaction + fixing moment) and pin/roller 1 each,
// against the 2 transverse equilibrium equations (ΣF_y = 0, ΣM = 0). In
// full 2-D a fixed end has a third, horizontal restraint; the determinacy
// readout below states the full count alongside it (pin 2, roller 1, fixed 3
// against the 3 equilibrium equations), so the count is never mistaken for
// the frame count. The engine (beam.py step 2) and the beam-statics course
// use the same count.
function beamDeterminacy(supports: BeamSupportRow[]): {
  r: number;
  state: "mechanism" | "determinate" | "indeterminate";
} {
  const r = supports.reduce((sum, s) => sum + SUPPORT_R[s.kind], 0);
  return { r, state: r < 2 ? "mechanism" : r === 2 ? "determinate" : "indeterminate" };
}

// The same supports counted in full 2-D (pin 2, roller 1, fixed 3) with the
// full degree of indeterminacy. Kept separate from beamDeterminacy so its
// return shape never changes. The full degree is rFull − 3; never write
// r − 3 against the transverse r.
function beamFullDeterminacy(supports: BeamSupportRow[]): {
  rFull: number;
  degreeFull: number;
} {
  const rFull = supports.reduce(
    (sum, s) => sum + (s.kind === "fixed" ? 3 : s.kind === "pin" ? 2 : 1),
    0,
  );
  return { rFull, degreeFull: rFull - 3 };
}
// Raw tin weighings for one moisture determination — the engine derives w.
type MoistureRow = {
  tinMass: number; // empty moisture tin, m_c (g)
  tinWetMass: number; // tin + wet soil, m_tw (g)
  tinDryMass: number; // tin + oven-dry soil, m_td (g)
};
// A liquid-limit trial is a moisture determination plus its Casagrande blow count.
type LLTrialRow = MoistureRow & { blows: number };
// Raw bench weighings for one compaction point — the engine derives ρ, w, ρd.
type CompTrialRow = {
  mouldSoilMass: number; // mould + compacted wet soil, m₂ (g)
  tinMass: number; // empty moisture tin, m_c (g)
  tinWetMass: number; // tin + wet soil, m_tw (g)
  tinDryMass: number; // tin + oven-dry soil, m_td (g)
};
type SieveRow = { size: number; retained: number };
type ShearRow = { normalLoad: number; shearRingReading: number };
// One concrete specimen as the single raw bench reading — the maximum (failure)
// load it carried; the engine reduces it to a strength f_c = P/A.
type ConcreteSpecimenRow = { failureLoad: number };
// One concrete prism as the single raw bench reading — the maximum (failure)
// load it carried in the flexure rig; the engine reduces it to a modulus of
// rupture f_r from the span, width and depth under the chosen loading config.
type FlexuralSpecimenRow = { failureLoad: number };
// One traverse leg as surveyed: its whole-circle bearing (azimuth, clockwise
// from north) and horizontal length. The engine derives the latitude/departure,
// misclosure, Bowditch corrections, adjusted coordinates and enclosed area.
type TraverseLegRow = { bearing: number; length: number };
// One row of a level book as booked in the field: a station label and the
// column(s) it fills — a backsight (BS), an intermediate sight (IS), a foresight
// (FS) and an optional chainage/distance. Empty cells are null so a blank IS is
// never mistaken for a real 0.000 reading. The engine reduces the whole book to
// reduced levels by rise-and-fall AND collimation, checks it, and (on a closing
// benchmark) reports and distributes the misclosure.
type LevelStationRow = {
  station: string;
  bs: number | null;
  is: number | null;
  fs: number | null;
  distance: number | null;
};

// Human-readable effective-length labels for the column end restraints, keyed by
// the engine's end_condition values (struct.column_buckling). Shown on the review
// step; the engine owns the actual K factors.
const COL_END_LABELS: Record<string, string> = {
  pinned_pinned: "pinned–pinned (theoretical K = 1.0)",
  fixed_fixed: "fixed–fixed (theoretical K = 0.5)",
  fixed_pinned: "fixed–pinned (theoretical K = 0.7)",
  fixed_free: "fixed–free (theoretical K = 2.0)",
};

export type WizardProject = { id: string; name: string };

/**
 * Prefill handed in by /analyses/new from a `?material=` or `?dataset=`
 * link. Both are starting values only — the user edits anything before the
 * engine runs, and the save records where the inputs came from.
 */
export type WizardPrefill = {
  material?: { slug: string; name: string; fill: MaterialFill };
  dataset?: {
    id: string;
    name: string;
    rows?: Array<Record<string, number>>;
    warnings?: string[];
    error?: string;
  };
  /**
   * Refill from a saved input template (?template=<id>) or a duplicated
   * analysis (?duplicate=<analysisSlug>) — resolved server-side in
   * /analyses/new, never trusted from the URL. `inputs` is the stored engine
   * input payload; the wizard maps it back onto the form with
   * applyInputPayload. `error` arrives instead when the source is missing
   * or belongs to another method — shown as a warning, never as garbage
   * in the form.
   */
  refill?: {
    kind: "template" | "duplicate";
    name: string;
    inputs?: Record<string, unknown>;
    error?: string;
  };
} | null;

/** Save-to-project outcome shown inline under the result. */
type SaveState =
  | { kind: "idle" }
  | { kind: "saved"; projectSlug: string; projectName: string; analysisSlug: string }
  | { kind: "error"; message: string; canWake?: boolean };

export function NewAnalysisWizard({
  projects,
  materials = [],
  prefill = null,
  unitPreferences = null,
  practiceCategory = null,
}: {
  projects: WizardProject[];
  materials?: Material[];
  prefill?: WizardPrefill;
  /**
   * The viewer's unit preferences (Settings). Two jobs: the unit selectors
   * that exist default to them (see the state initializers below), and the
   * result panels re-express headline results in them. A saved template or
   * duplicated analysis refills the form from its stored inputs afterwards —
   * the stored run is the record, so its units win over the preference.
   */
  unitPreferences?: UnitPreferences | null;
  /**
   * The practice category the user picked after signing up (Settings →
   * Practice pack; null when never picked). It sets ONLY the default design
   * code on the RC and load-combination forms — Nigeria → BS 8110, Europe →
   * EC2 / EN 1990, US → ACI 318 / ASCE 7. The user can still switch code by
   * hand on the form, and a saved template or duplicated analysis refills
   * its stored code afterwards — the stored run is the record, so its code
   * wins over the category default.
   */
  practiceCategory?: PracticeCategoryId | null;
}) {
  // The preference, resolved once: every kind to one display unit (system
  // default, then the user's per-kind override). Used only for DEFAULTS —
  // nothing here converts a typed value.
  const prefUnits = useMemo(() => resolvedUnits(unitPreferences), [unitPreferences]);
  // Default design codes from the practice category (see the prop comment).
  // "BS8110" is the code token the engine takes; the display name is "BS 8110-1".
  const defaultRcCode = practiceCategory === "nigeria" ? "BS8110" : practiceCategory === "us" ? "ACI" : "EC2";
  const defaultLcCode = practiceCategory === "nigeria" ? "BS8110" : practiceCategory === "us" ? "ASCE7" : "EC0";
  // Standard concrete/steel strengths each design code starts from — the
  // form pre-fills these, and the prefill fallbacks below use them too, so a
  // user on any code starts on that code's own standard values, not EC2's.
  // EC2 keeps the golden-example section (C30/500); ACI uses its standard
  // 28 MPa (4000 psi) / Grade 60 (420 MPa); BS 8110 uses its standard
  // f_cu 25 / fy 460 (owner-confirmed 2026-12-02: "that's the standard").
  // The code toggle does NOT rewrite these — once the form is open the
  // numbers are the user's, and switching codes keeps what they typed.
  const standardStrengths = (code: "EC2" | "ACI" | "BS8110"): { fck: number; fyk: number } =>
    code === "BS8110" ? { fck: 25, fyk: 460 } : code === "ACI" ? { fck: 28, fyk: 420 } : { fck: 30, fyk: 500 };
  // Short display names for the design-code selectors and review panels.
  const rcCodeLabel = (code: "EC2" | "ACI" | "BS8110"): string =>
    code === "BS8110" ? "BS 8110" : code === "ACI" ? "ACI 318" : "EC2";
  const lcCodeLabel = (code: "EC0" | "ASCE7" | "BS8110"): string =>
    code === "BS8110" ? "BS 8110" : code === "ASCE7" ? "ASCE 7-16" : "EN 1990";
  const params = useSearchParams();
  const requestedMethod = params.get("method") ?? "";
  // resolveWizardMethod accepts the wizard alias itself, a catalog id
  // ("beam-simply-supported" → "beam") and the legacy truss/frame aliases,
  // so a stale or hand-edited URL still lands on the right form instead of
  // silently falling back to triaxial. An unrecognised value still falls
  // back to triaxial below — the wizard's own METHOD_CONFIGS check is the
  // final authority on what is a real method.
  const rawMethod = resolveWizardMethod(requestedMethod) ?? "triaxial";
  const initialMethod: MethodKey = rawMethod in METHOD_CONFIGS ? (rawMethod as MethodKey) : "triaxial";

  // "Try it" (?try=1 from a catalog card) lands straight on the Inputs step
  // with the method preselected — the inputs start filled, so the run is one
  // step away. Going back to an earlier step is always allowed.
  const [step, setStep] = useState(() => (params.get("try") === "1" ? 3 : 0));
  // Method + department are now interactive state (seeded from ?method= when the
  // user arrives from a catalog card). This is what lets every live test in a
  // department be picked — not just the one the URL named.
  const [method, setMethod] = useState<MethodKey>(initialMethod);
  const [selectedDomain, setSelectedDomain] = useState<string>(
    METHOD_CONFIGS[initialMethod].domainKey,
  );
  // Cross-department test search (Method step). When non-empty, the picker shows
  // a flat, filtered list of every LIVE test regardless of department — so a
  // known test is found by name instead of first drilling into its discipline.
  const [methodQuery, setMethodQuery] = useState("");
  const cfg = METHOD_CONFIGS[method];

  // Where the inputs came from — a material picked here (or via ?material=)
  // or a dataset loaded via ?dataset=. Both are recorded on save so the
  // analysis detail page can show its source; either may be cleared, and
  // the prefilled values stay editable throughout.
  const [usedMaterial, setUsedMaterial] = useState<Material | null>(null);
  // Saved input templates for this project + method. null = not loaded yet;
  // [] = none saved (or the table not migrated yet — the load fails silent).
  const [templates, setTemplates] = useState<InputTemplate[] | null>(null);
  const [selectedTemplateId, setSelectedTemplateId] = useState("");
  const [templateDeleteTarget, setTemplateDeleteTarget] = useState<InputTemplate | null>(null);
  const [templatePending, startTemplateTransition] = useTransition();
  const [usedDataset, setUsedDataset] = useState<{ id: string; name: string } | null>(null);
  const [prefillNotice, setPrefillNotice] = useState<{ tone: "ok" | "warn"; text: string } | null>(null);

  // Triaxial (CU) inputs — specimen geometry + ring calibration are constant
  // across every specimen (one apparatus, reused); the readings vary per row.
  // Defaults reproduce the golden example: D₀ 50 mm, L₀ 100 mm, C 2.5 N/div, so
  // the engine derives φ′ = 24.27°, c′ = 25.26 kPa and φ_cu = 19.43°, c_cu = 20.61 kPa.
  const [triaxDiameter, setTriaxDiameter] = useState<number>(50);
  const [triaxLength, setTriaxLength] = useState<number>(100);
  const [triaxRing, setTriaxRing] = useState<number>(2.5);
  const [specimens, setSpecimens] = useState<TriaxialSpecimenRow[]>([
    { cellPressure: 160, ringReading: 180, axialDeformation: 5, porePressure: 60 },
    { cellPressure: 300, ringReading: 305, axialDeformation: 8, porePressure: 100 },
  ]);

  // Beam inputs (defaults reproduce the golden example on first run)
  const [span, setSpan] = useState(8);
  const [udl, setUdl] = useState<number>(10);
  const [loads, setLoads] = useState<BeamLoad[]>([{ magnitude: 40, position: 4 }]);
  // Support configuration + the real-life load kinds the unified beam module now
  // accepts: any supports (incl. cantilever), partial/trapezoidal distributed
  // bands, and applied couples. "simple"/"cantilever" derive supports from L;
  // "custom" edits `beamSupports` directly (overhangs = supports inside the span).
  const [beamPreset, setBeamPreset] = useState<BeamPreset>("simple");
  const [beamSupports, setBeamSupports] = useState<BeamSupportRow[]>([]);
  const [beamBands, setBeamBands] = useState<BeamBandRow[]>([]);
  const [beamMoments, setBeamMoments] = useState<BeamMomentRow[]>([]);
  // Optional section & material → the deflected shape δ(x). Off by default (many
  // questions ask only for reactions and the BMD). When on, the engine resolves
  // the flexural rigidity EI from E and I — I entered directly, or derived from a
  // section shape (rectangular b×h → I = bh³/12, circular d → I = πd⁴/64, shown
  // as a worked step) — and returns δ_max plus the elastic curve.
  const [beamStiffnessOn, setBeamStiffnessOn] = useState(false);
  const [beamE, setBeamE] = useState<number>(200); // Young's modulus E, GPa (steel)
  const [beamIMode, setBeamIMode] = useState<"section" | "direct">("section");
  const [beamSecondMoment, setBeamSecondMoment] = useState<number>(1e-4); // I, m⁴ (direct)
  const [beamSectionShape, setBeamSectionShape] = useState<"rectangular" | "circular">("rectangular");
  const [beamSecB, setBeamSecB] = useState<number>(0.1); // width b, m
  const [beamSecH, setBeamSecH] = useState<number>(0.3); // height h, m
  const [beamSecD, setBeamSecD] = useState<number>(0.2); // diameter d, m

  // Atterberg inputs — RAW tin weighings (defaults reproduce the golden example:
  // empty tin 12 g holding 20 g of dry soil, so the engine derives LL waters
  // 42/39/36/34 % and PL waters 22/23/21 % → w_L 36.90, PL 22.0, PI 14.90 → CL).
  const [llTrials, setLlTrials] = useState<LLTrialRow[]>([
    { blows: 15, tinMass: 12, tinWetMass: 40.4, tinDryMass: 32 },
    { blows: 20, tinMass: 12, tinWetMass: 39.8, tinDryMass: 32 },
    { blows: 28, tinMass: 12, tinWetMass: 39.2, tinDryMass: 32 },
    { blows: 33, tinMass: 12, tinWetMass: 38.8, tinDryMass: 32 },
  ]);
  const [plTrials, setPlTrials] = useState<MoistureRow[]>([
    { tinMass: 12, tinWetMass: 36.4, tinDryMass: 32 },
    { tinMass: 12, tinWetMass: 36.6, tinDryMass: 32 },
    { tinMass: 12, tinWetMass: 36.2, tinDryMass: 32 },
  ]);
  // Optional in-situ moisture tin — null skips the natural water content (and so
  // the liquidity index). Add/remove it in the UI rather than sentinel zeros.
  const [naturalSpecimen, setNaturalSpecimen] = useState<MoistureRow | null>({
    tinMass: 12,
    tinWetMass: 38.0,
    tinDryMass: 32,
  });

  // Compaction inputs — RAW bench weighings (defaults reproduce the golden
  // example: 1 L mould m₁=1875 g, tins tare 20 g holding 50 g dry soil, so the
  // engine derives w = 8/10/12/14/16 % and OMC 12.0 %, MDD 1.92 Mg/m³).
  const [mouldMass, setMouldMass] = useState<number>(1875);
  const [mouldVolume, setMouldVolume] = useState<number>(1000);
  const [compTrials, setCompTrials] = useState<CompTrialRow[]>([
    { mouldSoilMass: 3845, tinMass: 20, tinWetMass: 74, tinDryMass: 70 },
    { mouldSoilMass: 3961, tinMass: 20, tinWetMass: 75, tinDryMass: 70 },
    { mouldSoilMass: 4025, tinMass: 20, tinWetMass: 76, tinDryMass: 70 },
    { mouldSoilMass: 4036, tinMass: 20, tinWetMass: 77, tinDryMass: 70 },
    { mouldSoilMass: 3991, tinMass: 20, tinWetMass: 78, tinDryMass: 70 },
  ]);
  const [specificGravity, setSpecificGravity] = useState<number>(2.65);
  const [waterDensity, setWaterDensity] = useState<number>(1.0);

  // Particle-size inputs (defaults reproduce the golden example on first run)
  const [sieves, setSieves] = useState<SieveRow[]>([
    { size: 10.0, retained: 40 },
    { size: 6.3, retained: 35 },
    { size: 3.35, retained: 75 },
    { size: 2.0, retained: 50 },
    { size: 1.18, retained: 60 },
    { size: 0.6, retained: 90 },
    { size: 0.3, retained: 60 },
    { size: 0.15, retained: 40 },
    { size: 0.063, retained: 30 },
  ]);
  const [panMass, setPanMass] = useState<number>(20);

  // Direct-shear inputs (defaults reproduce the golden example on first run:
  // specimens lie exactly on τ = 15 + 0.5·σₙ, so φ = 26.57°, c = 15 kPa).
  const [boxSide, setBoxSide] = useState<number>(60);
  const [provingRing, setProvingRing] = useState<number>(1.8);
  const [shearSpecimens, setShearSpecimens] = useState<ShearRow[]>([
    { normalLoad: 360, shearRingReading: 130 },
    { normalLoad: 720, shearRingReading: 230 },
    { normalLoad: 1080, shearRingReading: 330 },
    { normalLoad: 1440, shearRingReading: 430 },
  ]);

  // RC beam flexure inputs — a single section (scalar properties), not a table.
  // Defaults reproduce the golden example (M_Rd = 247.56 kN·m) on EC2; the
  // strengths now follow the code (standardStrengths above), so on BS 8110
  // the same section starts at f_cu 25 / fy 460 and on ACI at 28 / 420.
  const [rcCode, setRcCode] = useState<"EC2" | "ACI" | "BS8110">(defaultRcCode);
  const [rcShape, setRcShape] = useState<"rectangular" | "T" | "L">("rectangular");
  const [rcSolveFor, setRcSolveFor] = useState<"moment" | "steel">("moment");
  const [rcB, setRcB] = useState<number>(300);
  const [rcD, setRcD] = useState<number>(450);
  const [rcAs, setRcAs] = useState<number>(1470);
  const [rcFck, setRcFck] = useState<number>(standardStrengths(defaultRcCode).fck);
  const [rcFyk, setRcFyk] = useState<number>(standardStrengths(defaultRcCode).fyk);
  const [rcBf, setRcBf] = useState<number>(1000);
  const [rcHf, setRcHf] = useState<number>(150);
  const [rcBw, setRcBw] = useState<number>(300);
  const [rcAsPrime, setRcAsPrime] = useState<number>(0);
  const [rcDPrime, setRcDPrime] = useState<number>(50);
  const [rcMEd, setRcMEd] = useState<number>(247.56);

  // RC beam shear (struct.rc_beam_shear) inputs — a single section (scalars).
  // Defaults reproduce the worked example on EC2: b_w = 300, d = 450 (500 mm total
  // depth less 50 mm cover), V_Ed = 400 kN, f_ck = 30, f_ywk = 500,
  // A_sl = 1470, α_cc = 0.85 (UK National Annex) → θ = 23.59°,
  // A_sw/s = 0.9921 mm²/mm, V_Rd = 400 kN (design mode). The engine's own
  // golden example instead uses d = 500 with the α_cc = 1.0 default
  // (EC2 recommended) → θ = 21.8°, A_sw/s = 0.8178 mm²/mm; that golden is
  // pinned by the engine tests and the ShearTruss defaults, not by this form.
  const [rsCode, setRsCode] = useState<"EC2" | "ACI" | "BS8110">(defaultRcCode);
  const [rsShape, setRsShape] = useState<"rectangular" | "T" | "L">("rectangular");
  const [rsSolveFor, setRsSolveFor] = useState<"links" | "capacity">("links");
  const [rsBw, setRsBw] = useState<number>(300);
  const [rsD, setRsD] = useState<number>(450);
  const [rsAlphaCc, setRsAlphaCc] = useState<number>(0.85); // EC2 α_cc (UK NA); engine default is 1.0
  // α_cc to exactly the value meant: α_cc is quoted to at most 2 dp, so
  // rounding to 4 dp is lossless — and it heals a binary32 round-trip
  // (0.85 stored as a float32 reads back as 0.8500000238418579) to exactly
  // 0.85 at every entry into state. The field itself also renders
  // healAlphaCc(rsAlphaCc), so even a state value that arrived by a path
  // this file does not control can never display the artifact.
  // run.ts's normalizeAlphaCc does the same for the engine payload; this
  // file cannot import it (run.ts is server-only), so the one-liner is
  // repeated here, not re-derived.
  const healAlphaCc = (v: number): number => Math.round(v * 1e4) / 1e4;
  const [rsFck, setRsFck] = useState<number>(standardStrengths(defaultRcCode).fck);
  const [rsFywk, setRsFywk] = useState<number>(standardStrengths(defaultRcCode).fyk);
  const [rsVEd, setRsVEd] = useState<number>(400);
  const [rsAsw, setRsAsw] = useState<number>(157);
  const [rsS, setRsS] = useState<number>(200);
  const [rsAsl, setRsAsl] = useState<number>(1470);

  // Column-buckling (struct.column_buckling) inputs — scalar section properties.
  // Defaults reproduce the golden example: 100×100 solid steel, pinned–pinned,
  // L = 3000 → L_e 3000, r 28.868, λ 103.92, P_cr 1827.70 kN, σ_cr 182.77 MPa
  // (slender: elastic buckling governs against f_y = 275 MPa).
  const [colE, setColE] = useState<number>(200);
  const [colI, setColI] = useState<number>(8333333.33);
  const [colA, setColA] = useState<number>(10000);
  const [colL, setColL] = useState<number>(3000);
  const [colEnd, setColEnd] = useState<string>("pinned_pinned");
  const [colYield, setColYield] = useState<number>(275);
  // v2 generalization: method (Euler / EC3 / AISC), section shape and the unknown.
  // Defaults reproduce the original Euler + custom + capacity golden byte-for-byte.
  const [colMethod, setColMethod] = useState<"euler" | "ec3" | "aisc">("euler");
  const [colShape, setColShape] = useState<"custom" | "rectangular" | "solid_circular" | "hollow_circular">("custom");
  const [colSolveFor, setColSolveFor] = useState<"capacity" | "max_length">("capacity");
  const [colBucklingCurve, setColBucklingCurve] = useState<"a0" | "a" | "b" | "c" | "d">("c");
  const [colGammaM1, setColGammaM1] = useState<number>(1.0);
  const [colB, setColB] = useState<number>(100); // rectangle width b (mm)
  const [colH, setColH] = useState<number>(100); // rectangle depth h (mm)
  const [colD, setColD] = useState<number>(114.3); // outer diameter D (mm, circular)
  const [colT, setColT] = useState<number>(6.3); // wall thickness t (mm, hollow)
  const [colAxial, setColAxial] = useState<number>(0); // applied N_Ed (kN, optional check)
  const [colTarget, setColTarget] = useState<number>(1000); // target load (kN, max-length mode)

  // Load combinations (struct.load_combinations) — combine characteristic
  // load-case effects into code design combinations. Defaults reproduce the
  // golden example: G 100, Q 60, W 40 kN·m (EN 1990, category A) →
  // governing ULS 261, SLS characteristic 184, frequent 130, quasi-permanent 118.
  // A case value can be typed in or linked from a saved analysis result
  // (linkLabel names the source); the linked value is the engine's number,
  // never a re-typed copy.
  const [lcCode, setLcCode] = useState<"EC0" | "ASCE7" | "BS8110">(defaultLcCode);
  const [lcEffectLabel, setLcEffectLabel] = useState<string>("Bending moment at midspan");
  // Effect unit defaults to the preferred moment unit (kN·m metric, kip·ft
  // imperial) — it is a free-text label, so no clamping is needed.
  const [lcEffectUnit, setLcEffectUnit] = useState<string>(prefUnits.moment);
  const [lcCategory, setLcCategory] = useState<string>("A");
  const [lcCases, setLcCases] = useState<LcCase[]>([
    { name: "Dead load", type: "dead", value: 100 },
    { name: "Imposed load", type: "imposed", value: 60 },
    { name: "Wind load", type: "wind", value: 40 },
  ]);
  const [lcLinkable, setLcLinkable] = useState<LinkableAnalysisItem[] | null>(null);
  const [lcLinkLoading, setLcLinkLoading] = useState<boolean>(false);
  const [lcLinkError, setLcLinkError] = useState<string | null>(null);
  const [lcLinkingIndex, setLcLinkingIndex] = useState<number | null>(null);

  // Lazily load the workspace's saved analyses (with their headline results)
  // the first time a load case is linked — cached for the rest of the wizard.
  const loadLcLinkable = async () => {
    if (lcLinkable !== null || lcLinkLoading) return;
    setLcLinkLoading(true);
    setLcLinkError(null);
    try {
      const res = await fetch("/api/analyses/linkable");
      const body = (await res.json()) as { analyses?: LinkableAnalysisItem[]; error?: string };
      if (!res.ok) throw new Error(body.error ?? "Could not load saved analyses.");
      setLcLinkable(body.analyses ?? []);
    } catch (e) {
      setLcLinkError(e instanceof Error ? e.message : "Could not load saved analyses.");
    } finally {
      setLcLinkLoading(false);
    }
  };

  // RC column N–M interaction (struct.rc_column) inputs — a single section.
  // Defaults reproduce the flagship EC2 golden: 300×500 rectangular, As1 = As2 =
  // 1470, cover 50, N_Ed = 1107.57 (the balanced point) → M_Rd = 408.0 kN·m.
  const [rcolCode, setRcolCode] = useState<"EC2" | "ACI" | "BS8110">(defaultRcCode);
  const [rcolShape, setRcolShape] = useState<"rectangular" | "circular">("rectangular");
  const [rcolSolveFor, setRcolSolveFor] = useState<"moment" | "check">("moment");
  const [rcolB, setRcolB] = useState<number>(300); // rectangular width b (mm)
  const [rcolH, setRcolH] = useState<number>(500); // rectangular depth h (mm)
  const [rcolD, setRcolD] = useState<number>(500); // circular diameter D (mm)
  const [rcolCover, setRcolCover] = useState<number>(50); // cover to bar centroid (mm)
  const [rcolAs1, setRcolAs1] = useState<number>(1470); // tension-face steel (mm²)
  const [rcolAs2, setRcolAs2] = useState<number>(1470); // compression-face steel (mm²)
  const [rcolNBars, setRcolNBars] = useState<number>(8); // bars on the ring (circular)
  const [rcolAsTotal, setRcolAsTotal] = useState<number>(3216); // total steel (mm², circular)
  const [rcolNEd, setRcolNEd] = useState<number>(1107.57); // factored axial load (kN)
  const [rcolMEd, setRcolMEd] = useState<number>(300); // factored moment (kN·m, check mode)
  const [rcolFck, setRcolFck] = useState<number>(standardStrengths(defaultRcCode).fck); // concrete strength f_ck / f'_c / f_cu (MPa)
  const [rcolFyk, setRcolFyk] = useState<number>(standardStrengths(defaultRcCode).fyk); // steel yield f_yk / f_y (MPa)

  // RC section analysis (struct.rc_section) — one rectangular section for
  // flexure + shear + N–M together. Defaults use the flexure flagship section
  // (300×500, d 450, As 1470, fck 30, fyk 500; M_Rd = 247.56 kN·m) with
  // 2-leg R10 links at 200 mm (Asw 157 mm²) and no demands, so the run reports
  // capacities and a verdict of adequate with no utilisations.
  const [rcSecCode, setRcSecCode] = useState<"EC2" | "ACI" | "BS8110">(defaultRcCode);
  const [rcSecB, setRcSecB] = useState<number>(300);
  const [rcSecH, setRcSecH] = useState<number>(500);
  const [rcSecD, setRcSecD] = useState<number>(450);
  const [rcSecCover, setRcSecCover] = useState<number>(50);
  const [rcSecAs, setRcSecAs] = useState<number>(1470);
  const [rcSecAs2, setRcSecAs2] = useState<number>(0);
  const [rcSecAsw, setRcSecAsw] = useState<number>(157);
  const [rcSecS, setRcSecS] = useState<number>(200);
  const [rcSecFck, setRcSecFck] = useState<number>(standardStrengths(defaultRcCode).fck);
  const [rcSecFyk, setRcSecFyk] = useState<number>(standardStrengths(defaultRcCode).fyk);
  const [rcSecNEd, setRcSecNEd] = useState<number>(0);
  const [rcSecMEd, setRcSecMEd] = useState<number>(0);
  const [rcSecVEd, setRcSecVEd] = useState<number>(0);

  // Bearing capacity (geotech.bearing_capacity) inputs — a shallow footing.
  // Defaults reproduce the flagship example (Meyerhof strip, q_ult = 666.4 kPa).
  const [bcMethod, setBcMethod] = useState<"terzaghi" | "meyerhof" | "ec7">("meyerhof");
  const [bcShape, setBcShape] = useState<"strip" | "square" | "circular" | "rectangular">("strip");
  const [bcDrainage, setBcDrainage] = useState<"drained" | "undrained">("drained");
  const [bcSolveFor, setBcSolveFor] = useState<"capacity" | "footing_size">("capacity");
  const [bcB, setBcB] = useState<number>(2); // footing width / diameter B (m)
  const [bcL, setBcL] = useState<number>(3); // footing length L (m, rectangular)
  const [bcLBRatio, setBcLBRatio] = useState<number>(1.5); // L/B held while sizing (rectangular)
  const [bcDf, setBcDf] = useState<number>(1); // founding depth D_f (m)
  const [bcQ, setBcQ] = useState<number>(0); // applied / required load Q (kN or kN/m; 0 = none)
  const [bcGamma, setBcGamma] = useState<number>(18); // bulk unit weight γ (kN/m³)
  const [bcC, setBcC] = useState<number>(0); // cohesion c′ / undrained strength c_u (kPa)
  const [bcPhi, setBcPhi] = useState<number>(30); // friction angle φ′ (°)
  const [bcWaterTableDepth, setBcWaterTableDepth] = useState<number>(-1); // d_w (m); <0 = deep / none
  const [bcGammaSat, setBcGammaSat] = useState<number>(20); // γ_sat below the water table (kN/m³)
  const [bcFS, setBcFS] = useState<number>(3); // global factor of safety (Terzaghi / Meyerhof)
  const [bcGammaPhi, setBcGammaPhi] = useState<number>(1.25); // EC7 partial factor on tanφ′
  const [bcGammaC, setBcGammaC] = useState<number>(1.25); // EC7 partial factor on c′
  const [bcGammaCu, setBcGammaCu] = useState<number>(1.4); // EC7 partial factor on c_u
  const [bcAlpha, setBcAlpha] = useState<number>(0); // load inclination from vertical α (°)

  // Lateral earth pressure (geotech.lateral_earth_pressure) — a retaining wall.
  // Defaults reproduce the flagship gravity-wall golden case (K_a = 0.333,
  // P = 75 kN/m at ȳ = 1.667 m, FS_ot = 3.0, FS_sl = 2.31).
  const [lepMethod, setLepMethod] = useState<"rankine" | "coulomb">("rankine");
  const [lepCondition, setLepCondition] = useState<"active" | "passive" | "at_rest">("active");
  const [lepSolveFor, setLepSolveFor] = useState<"thrust" | "wall_stability">("wall_stability");
  const [lepH, setLepH] = useState<number>(5); // retained height H (m)
  const [lepGamma, setLepGamma] = useState<number>(18); // backfill unit weight γ (kN/m³)
  const [lepPhi, setLepPhi] = useState<number>(30); // friction angle φ′ (°)
  const [lepC, setLepC] = useState<number>(0); // cohesion c′ (kPa)
  const [lepBeta, setLepBeta] = useState<number>(0); // backfill slope β (°)
  const [lepDelta, setLepDelta] = useState<number>(20); // wall friction δ (°) — Coulomb
  const [lepWallBatter, setLepWallBatter] = useState<number>(0); // back-face batter θ (°) — Coulomb
  const [lepSurcharge, setLepSurcharge] = useState<number>(0); // surface surcharge q (kPa)
  const [lepWaterTableDepth, setLepWaterTableDepth] = useState<number>(-1); // d_w (m); < 0 = deep / none
  const [lepGammaSat, setLepGammaSat] = useState<number>(20); // γ_sat below the water table (kN/m³)
  const [lepOCR, setLepOCR] = useState<number>(1); // over-consolidation ratio (at-rest Jaky)
  const [lepK0, setLepK0] = useState<number>(0); // explicit at-rest K₀ override (0 = none)
  const [lepBaseWidth, setLepBaseWidth] = useState<number>(2.5); // gravity-wall base width B (m)
  const [lepWallUnitWeight, setLepWallUnitWeight] = useState<number>(24); // wall unit weight γ_wall (kN/m³)
  const [lepBaseFriction, setLepBaseFriction] = useState<number>(-1); // base friction δ_b (°); < 0 = use φ′
  const [lepBaseAdhesion, setLepBaseAdhesion] = useState<number>(0); // base adhesion c_b (kPa)
  const [lepPassiveToeDepth, setLepPassiveToeDepth] = useState<number>(0); // toe embedment D_p (m)

  // Slope stability (geotech.slope_stability) — a soil slope by three methods.
  // Defaults reproduce the flagship infinite-slope golden case with a pore-
  // pressure ratio (β = 18°, γ = 20, φ′ = 28°, z = 4 m, r_u = 0.3 ⇒ FS = 1.094);
  // the slices defaults reproduce the circular golden case (centre (5,12), R 13).
  const [ssMethod, setSsMethod] = useState<"infinite" | "planar" | "slices">("infinite");
  const [ssSolveFor, setSsSolveFor] = useState<"fos" | "critical_height">("fos");
  const [ssGamma, setSsGamma] = useState<number>(20); // bulk unit weight γ (kN/m³)
  const [ssPhi, setSsPhi] = useState<number>(28); // effective friction angle φ′ (°)
  const [ssC, setSsC] = useState<number>(0); // effective cohesion c′ (kPa)
  const [ssSlopeAngleDeg, setSsSlopeAngleDeg] = useState<number>(18); // slope face angle β (°)
  const [ssZ, setSsZ] = useState<number>(4); // slip-plane depth z (m) — infinite
  const [ssH, setSsH] = useState<number>(10); // slope height H (m) — planar / slices
  const [ssRu, setSsRu] = useState<number>(0.3); // pore-pressure ratio r_u = u/(γz)
  const [ssSeepageParallel, setSsSeepageParallel] = useState<boolean>(false); // seepage ∥ slope
  const [ssGammaSat, setSsGammaSat] = useState<number>(20); // γ_sat below the seepage line (kN/m³)
  const [ssSurcharge, setSsSurcharge] = useState<number>(0); // crest surcharge q (kPa)
  const [ssCircleX, setSsCircleX] = useState<number>(5); // trial-circle centre x (m) — slices
  const [ssCircleY, setSsCircleY] = useState<number>(12); // trial-circle centre y (m) — slices
  const [ssCircleR, setSsCircleR] = useState<number>(13); // trial-circle radius R (m) — slices
  const [ssNSlices, setSsNSlices] = useState<number>(30); // number of vertical slices — slices
  const [ssTargetFs, setSsTargetFs] = useState<number>(1.0); // target FS at critical height

  // Consolidation (geotech.consolidation) — 1-D primary consolidation, Terzaghi.
  // Defaults reproduce the flagship golden case: solve for the settlement
  // magnitude by the index method, a 6 m normally-consolidated clay (e₀ = 0.90,
  // Cc = 0.30) under σ'₀ = 100 kPa raised by Δσ' = 120 kPa → Sc = 0.3244 m,
  // ε_v = 5.41 %. The other three "Solve for" modes (time to a degree, degree at
  // a time, cv from an oedometer test) reuse the layer + their own rate fields.
  const [consSolveFor, setConsSolveFor] = useState<"settlement" | "time" | "degree" | "cv">("settlement");
  const [consMethod, setConsMethod] = useState<"index" | "mv">("index");
  const [consH0, setConsH0] = useState<number>(6); // compressible layer thickness H₀ (m)
  const [consE0, setConsE0] = useState<number>(0.9); // initial void ratio e₀ (index)
  const [consCc, setConsCc] = useState<number>(0.3); // compression index Cc (index)
  const [consCr, setConsCr] = useState<number>(0.03); // recompression index Cr (OC; index)
  const [consMv, setConsMv] = useState<number>(0.2); // volume compressibility mv (m²/MN)
  const [consSigma0, setConsSigma0] = useState<number>(100); // initial effective stress σ'₀ (kPa)
  const [consDeltaSigma, setConsDeltaSigma] = useState<number>(120); // stress increment Δσ' (kPa)
  const [consSigmaF, setConsSigmaF] = useState<number>(0); // final stress σ'f (kPa; 0 ⇒ use Δσ')
  const [consSigmaP, setConsSigmaP] = useState<number>(0); // preconsolidation σ'p (kPa; 0 ⇒ NC)
  const [consCv, setConsCv] = useState<number>(2); // coefficient of consolidation cv (m²/yr; time/degree)
  const [consDrainage, setConsDrainage] = useState<"double" | "single">("double"); // layer drainage
  const [consTargetU, setConsTargetU] = useState<number>(90); // target degree U (%; time)
  const [consTimeT, setConsTimeT] = useState<number>(3); // elapsed time t (yr; degree)
  const [consSpecHeight, setConsSpecHeight] = useState<number>(20); // oedometer specimen height (mm; cv)
  const [consFitTime, setConsFitTime] = useState<number>(10); // fitting time t₅₀/t₉₀ (min; cv)
  const [consFitU, setConsFitU] = useState<50 | 90>(90); // fitting point 50 or 90 (cv)
  const [consSpecDrainage, setConsSpecDrainage] = useState<"double" | "single">("double"); // specimen drainage

  // Manning open-channel inputs — a single trapezoidal section (scalars).
  // Defaults reproduce the golden example (Q = 30.72 m³/s, Fr = 0.41).
  const [mnShape, setMnShape] = useState<"trapezoidal" | "rectangular" | "triangular" | "circular">("trapezoidal");
  const [mnSolveFor, setMnSolveFor] = useState<"Q" | "normal_depth" | "slope" | "roughness">("Q");
  const [mnB, setMnB] = useState<number>(6);
  const [mnY, setMnY] = useState<number>(2);
  const [mnZ, setMnZ] = useState<number>(2);
  const [mnN, setMnN] = useState<number>(0.025);
  const [mnS, setMnS] = useState<number>(0.001);
  const [mnDiameter, setMnDiameter] = useState<number>(1.2);
  const [mnTargetQ, setMnTargetQ] = useState<number>(1.5);

  // Vertical-curve (trn.vertical_curve) geometry — scalar. Defaults reproduce the
  // golden crest example: g₁=+2 %, g₂=−4 %, L=300 m, PVI at sta 1000 / elev 100
  // → A=6 %, K=50, turning point sta 950 / elev 98.
  const [vcG1, setVcG1] = useState<number>(2);
  const [vcG2, setVcG2] = useState<number>(-4);
  const [vcLength, setVcLength] = useState<number>(300);
  const [vcPviSta, setVcPviSta] = useState<number>(1000);
  const [vcPviElev, setVcPviElev] = useState<number>(100);

  // Horizontal-curve (trn.horizontal_curve) super-elevation design — scalar.
  // Defaults reproduce the flagship golden case: metric, solve for the minimum
  // radius, V = 80 km/h, e_max = 0.07, f_max = 0.15 (given) → R_min = 229.062 m,
  // R_nc = 335.958 m. The radius / super-elevation fields drive the other three
  // modes (banking a chosen radius needs, the safe speed of a built curve, its
  // side-friction demand). f_max = 0 means "use the AASHTO speed table"; the
  // sight distance and runoff width/gradient are optional extras (0 skips them).
  // Horizontal curve unit system — the engine genuinely switches (km/h·m vs
  // mph·ft), so the preference maps straight across.
  const [hcUnitSystem, setHcUnitSystem] = useState<"metric" | "us_customary">(
    unitPreferences?.system === "imperial" ? "us_customary" : "metric",
  );
  const [hcSolveFor, setHcSolveFor] = useState<
    "min_radius" | "superelevation" | "safe_speed" | "side_friction"
  >("min_radius");
  const [hcDesignSpeed, setHcDesignSpeed] = useState<number>(80); // V (km/h or mph)
  const [hcRadius, setHcRadius] = useState<number>(300); // built/target radius R
  const [hcSuperelevation, setHcSuperelevation] = useState<number>(0.07); // built e
  const [hcEMax, setHcEMax] = useState<number>(0.07); // maximum super-elevation
  const [hcSideFrictionMax, setHcSideFrictionMax] = useState<number>(0.15); // f_max (0 ⇒ table)
  const [hcSightDistance, setHcSightDistance] = useState<number>(0); // S (0 skips clearance)
  const [hcLaneWidth, setHcLaneWidth] = useState<number>(0); // rotated width w (0 skips runoff)
  const [hcNumLanesRotated, setHcNumLanesRotated] = useState<number>(1); // lanes rotated n
  const [hcRelativeGradient, setHcRelativeGradient] = useState<number>(0); // Δ (0 skips runoff)

  // DO-sag (env.do_sag) inputs — scalar. Defaults reproduce the golden example:
  // L₀=20, D₀=2, k_d=0.30, k_r=0.60, DO_sat=9, u=0.4 m/s → t_c=1.96 d,
  // DO_min=3.44 mg/L, D_c=5.56 mg/L, x_c=67.7 km. Velocity is optional (0 skips
  // the critical distance).
  const [dsL0, setDsL0] = useState<number>(20);
  const [dsD0, setDsD0] = useState<number>(2);
  const [dsKd, setDsKd] = useState<number>(0.3);
  const [dsKr, setDsKr] = useState<number>(0.6);
  const [dsDoSat, setDsDoSat] = useState<number>(9);
  const [dsVelocity, setDsVelocity] = useState<number>(0.4);

  // Hydraulic-jump (hyd.hydraulic_jump) inputs — scalar. Defaults reproduce the
  // golden example: y₁=0.5 m, q=3 m²/s, g=9.81 → V₁=6 m/s, Fr₁=2.71 (super-
  // critical), y₂=1.682 m, ΔE=0.491 m, Fr₂=0.439, y_c=0.972 m, oscillating jump.
  const [hjY1, setHjY1] = useState<number>(0.5);
  const [hjQ, setHjQ] = useState<number>(3);
  const [hjG, setHjG] = useState<number>(9.81);

  // Pipe flow (hyd.pipe_flow) — head loss in a pressurised, full-bore pipe.
  // Defaults reproduce the flagship golden case: Darcy–Weisbach with a Colebrook
  // friction factor, solving for the head loss of a 1 km × 300 mm cast-iron main
  // (ε = 0.045 mm) carrying Q = 0.1 m³/s of water (ν = 1.004e-6) → V = 1.4147 m/s,
  // Re = 422,724 (turbulent), f = 0.015218, hf = 5.175 m. The other two modes
  // (the flow an available head can drive, the diameter for a head budget) and the
  // Hazen–Williams law reuse the same pipe fields plus their own.
  const [pfMethod, setPfMethod] = useState<"darcy" | "hazen_williams">("darcy");
  const [pfSolveFor, setPfSolveFor] = useState<"head_loss" | "flow" | "diameter">("head_loss");
  const [pfFrictionModel, setPfFrictionModel] = useState<"colebrook" | "swamee_jain">("colebrook");
  const [pfFlowInput, setPfFlowInput] = useState<"Q" | "V">("Q"); // head_loss: give discharge or velocity
  const [pfLength, setPfLength] = useState<number>(1000); // pipe length L (m)
  const [pfDiameter, setPfDiameter] = useState<number>(0.3); // internal diameter D (m)
  const [pfDischarge, setPfDischarge] = useState<number>(0.1); // discharge Q (m³/s)
  const [pfVelocity, setPfVelocity] = useState<number>(1.4147); // mean velocity V (m/s; alt to Q)
  const [pfRoughness, setPfRoughness] = useState<number>(0.045); // absolute roughness ε (mm; Darcy)
  const [pfNu, setPfNu] = useState<number>(1.004e-6); // kinematic viscosity ν (m²/s; Darcy)
  const [pfHwC, setPfHwC] = useState<number>(130); // Hazen–Williams coefficient C
  const [pfMinorK, setPfMinorK] = useState<number>(0); // Σ minor-loss coefficients K (fittings)
  const [pfHfAvailable, setPfHfAvailable] = useState<number>(5.175); // available head (m; flow / diameter)

  // Sedimentation (env.sedimentation) — discrete (Type I) particle settling.
  // Defaults reproduce the flagship golden case: fine sand (ρp = 2650 kg/m³,
  // d = 0.02 mm) in water at 20 °C settling at vs = 0.3594 mm/s (Re_p = 7.2e-3,
  // Stokes) in a basin passing Q = 8000 m³/d over A = 200 m², H = 3 m → vo = 40 m/d,
  // E = 77.6 %, td = 1.8 h. The other modes (settling velocity of a particle, the
  // area to fully remove a design particle, the smallest fully-removed particle)
  // reuse the same particle/fluid fields; fluid overrides (0 = take from T) model a
  // non-water fluid, and the basin plan may be given as an area or as length × width.
  const [sedSolveFor, setSedSolveFor] = useState<"efficiency" | "velocity" | "area" | "diameter">("efficiency");
  const [sedDragLaw, setSedDragLaw] = useState<"auto" | "stokes">("auto");
  const [sedDiameter, setSedDiameter] = useState<number>(0.02); // particle diameter d (mm)
  const [sedParticleDensity, setSedParticleDensity] = useState<number>(2650); // ρp (kg/m³)
  const [sedTemperature, setSedTemperature] = useState<number>(20); // water temperature T (°C)
  const [sedFluidDensity, setSedFluidDensity] = useState<number>(0); // ρ override (kg/m³; 0 = from T)
  const [sedFluidViscosity, setSedFluidViscosity] = useState<number>(0); // μ override (Pa·s; 0 = from T)
  const [sedFlow, setSedFlow] = useState<number>(8000); // design flow Q (m³/d)
  const [sedAreaInput, setSedAreaInput] = useState<"area" | "lw">("area"); // basin plan: area or L×W
  const [sedSurfaceArea, setSedSurfaceArea] = useState<number>(200); // plan area A (m²)
  const [sedLength, setSedLength] = useState<number>(20); // basin length (m)
  const [sedWidth, setSedWidth] = useState<number>(10); // basin width (m)
  const [sedDepth, setSedDepth] = useState<number>(3); // side water depth H (m; 0 skips detention time)

  // Concrete compressive-strength inputs — specimen geometry + RAW failure loads.
  // Defaults reproduce the golden example: three 150 mm cubes at 675/742.5/810 kN
  // → f_c 30/33/36, f_cm 33.0, s 3.0, f_ck 28.08; conforms to a specified 25 MPa.
  const [csSpecimen, setCsSpecimen] = useState<string>("cube_150");
  const [csFractileK, setCsFractileK] = useState<number>(1.64);
  const [csSpecified, setCsSpecified] = useState<number>(25);
  const [concreteSpecimens, setConcreteSpecimens] = useState<ConcreteSpecimenRow[]>([
    { failureLoad: 675 },
    { failureLoad: 742.5 },
    { failureLoad: 810 },
  ]);

  // Concrete flexural-strength inputs — specimen geometry + loading config + RAW
  // failure loads. Defaults reproduce the golden example: third-point, span 300,
  // 100×100 prisms at 15/16.5/18 kN → f_r 4.50/4.95/5.40, f_rm 4.95, s 0.45,
  // f_rk 4.21; clears a specified minimum of 4.0 MPa.
  const [flexLoading, setFlexLoading] = useState<string>("third_point");
  const [flexSpan, setFlexSpan] = useState<number>(300);
  const [flexWidth, setFlexWidth] = useState<number>(100);
  const [flexDepth, setFlexDepth] = useState<number>(100);
  const [flexFractileK, setFlexFractileK] = useState<number>(1.64);
  const [flexSpecified, setFlexSpecified] = useState<number>(4);
  const [flexSpecimens, setFlexSpecimens] = useState<FlexuralSpecimenRow[]>([
    { failureLoad: 15 },
    { failureLoad: 16.5 },
    { failureLoad: 18 },
  ]);

  // Traverse (Bowditch) inputs — repeating legs {bearing°, length} + the start
  // station coordinates (scalars). Defaults reproduce the golden example: a
  // four-leg cardinal loop that closes with e = 1.000 m, precision 1:599 and an
  // enclosed area of 19 899.83 m².
  const [travStartE, setTravStartE] = useState<number>(1000);
  const [travStartN, setTravStartN] = useState<number>(1000);
  const [travLegs, setTravLegs] = useState<TraverseLegRow[]>([
    { bearing: 90, length: 200 },
    { bearing: 180, length: 100 },
    { bearing: 270, length: 200 },
    { bearing: 0, length: 99 },
  ]);
  // Optional project-specified minimum relative precision (1:X); 0 = not
  // supplied, so the engine reports the precision without an acceptance check.
  const [travMinPrecision, setTravMinPrecision] = useState<number>(0);

  // Circular-curve (svy.circular_curve) geometry — scalar. Defaults reproduce the
  // golden example: Δ = 60°, R = 300 m, PI at chainage 1000 m, pegs every 20 m
  // → T = 173.205 m, L = 314.159 m, PC at 826.795, PT at 1140.954, E = 46.410 m,
  // and the deflection schedule closes on Δ/2 = 30°00′00″ at the PT.
  const [ccDelta, setCcDelta] = useState<number>(60);
  const [ccRadius, setCcRadius] = useState<number>(300);
  const [ccPiStation, setCcPiStation] = useState<number>(1000);
  const [ccInterval, setCcInterval] = useState<number>(20);

  // Levelling reduction (svy.levelling) — a level book (repeating station rows,
  // each carrying only the columns it fills: BS / IS / FS + optional chainage)
  // plus the datum RL, reduction method and closing-benchmark settings. Defaults
  // reproduce the golden two-set-up run: RLs 100.5 / 101.0 / 101.2 / 101.8 / 100.5,
  // ΣBS−ΣFS = +0.500 = last−first, misclosure +20 mm onto BM 100.480 (within 25 mm),
  // and the distance-weighted adjustment closes the last level exactly.
  const [lvlMethod, setLvlMethod] = useState<"rise_fall" | "collimation" | "both">("both");
  const [lvlDatum, setLvlDatum] = useState<number>(100);
  const [lvlRows, setLvlRows] = useState<LevelStationRow[]>([
    { station: "BM", bs: 2.0, is: null, fs: null, distance: 0 },
    { station: "A", bs: null, is: 1.5, fs: null, distance: 30 },
    { station: "B", bs: null, is: 1.0, fs: null, distance: 60 },
    { station: "CP1", bs: 1.8, is: null, fs: 0.8, distance: 100 },
    { station: "C", bs: null, is: 1.2, fs: null, distance: 140 },
    { station: "D", bs: null, is: null, fs: 2.5, distance: 180 },
  ]);
  const [lvlClosingRl, setLvlClosingRl] = useState<number>(100.48);
  const [lvlHasClosing, setLvlHasClosing] = useState<boolean>(true);
  const [lvlAdjust, setLvlAdjust] = useState<boolean>(true);
  const [lvlPermissibleMm, setLvlPermissibleMm] = useState<number>(25);
  const [lvlExampleId, setLvlExampleId] = useState<string | null>(null);
  const fallbackKey = method === "levelling" && lvlExampleId ? `${cfg.moduleKey}:${lvlExampleId}` : cfg.moduleKey;
  // The worked example the Review chips + worked-example panel describe must
  // follow the code + mode actually selected — the saved JSON holds only the
  // EC2 design golden, so an ACI or capacity run reviewed against it would
  // show the EC2 truss assumption and the design title. The default variant
  // keeps the saved engine-mapped golden; every other variant uses its own
  // authored example (same numbers the live engine returns for it). A BS 8110
  // run uses its own BS 8110 example the same way — the design/capacity
  // variants fall back to the BS 8110 analysis example (same code, same
  // section) rather than the EC2 one, since no BS 8110 design example is
  // authored yet.
  const variantExample =
    method === "rc-beam-shear"
      ? rsCode === "ACI"
        ? rsSolveFor === "capacity"
          ? RC_BEAM_SHEAR_ACI_CAPACITY_EXAMPLE
          : RC_BEAM_SHEAR_ACI_EXAMPLE
        : rsCode === "BS8110"
          ? RC_BEAM_SHEAR_BS8110_EXAMPLE
          : rsSolveFor === "capacity"
            ? RC_BEAM_SHEAR_CAPACITY_EXAMPLE
            : RC_BEAM_SHEAR_EXAMPLE
      : method === "rc-beam-flexure"
        ? rcCode === "ACI"
          ? rcSolveFor === "steel"
            ? RC_BEAM_FLEXURE_ACI_DESIGN_EXAMPLE
            : RC_BEAM_FLEXURE_ACI_EXAMPLE
          : rcCode === "BS8110"
            ? RC_BEAM_FLEXURE_BS8110_EXAMPLE
            : rcSolveFor === "steel"
              ? RC_BEAM_FLEXURE_DESIGN_EXAMPLE
              : RC_BEAM_FLEXURE_EXAMPLE
        : method === "rc-column"
          ? rcolCode === "BS8110"
            ? RC_COLUMN_BS8110_EXAMPLE
            : null
          : method === "rc-section"
            ? rcSecCode === "BS8110"
              ? RC_SECTION_BS8110_EXAMPLE
              : null
            : method === "load-combinations"
              ? lcCode === "BS8110"
                ? LOAD_COMBINATIONS_BS8110_EXAMPLE
                : null
              : null;
  const fallbackExample =
    variantExample != null && variantExample !== cfg.example
      ? variantExample
      : (VERIFIED_TESTING_EXAMPLES as unknown as Record<string, { example: WorkedExample }>)[fallbackKey]?.example ?? cfg.example;

  // The Review chips describe the run about to happen, not the worked
  // example: in shear capacity (analysis) mode the design-mode assumption
  // ("A_sw/s sized so the section resists the design shear…") does not
  // apply — the links are given and V_Rd is the answer. The engine's own
  // capacity assumptions carry no design-mode chip (rc_beam_shear.py only
  // appends it for solve_for = "links"), so drop it here too; every other
  // assumption is mode-independent. The code half is handled above:
  // fallbackExample is already the ACI example on an ACI run, so its
  // assumptions name ACI 318, never the EC2 truss.
  const reviewAssumptions =
    method === "rc-beam-shear" && rsSolveFor === "capacity"
      ? fallbackExample.assumptions.filter((a) => !a.startsWith("design mode:"))
      : fallbackExample.assumptions;

  // Truss / frame unit selectors default to the preference, clamped to what
  // each control offers AND what the engine understands. The truss labels
  // are reinterpretations, not conversions (the UI says so) — m/mm/ft/in and
  // kN/N/lbf/kip are all offered, so the preference lands as-is. The frame
  // module is metres-only for coordinates (v0.1) and only knows kN/N for
  // force — a kip/lbf preference must fall back to kN, never be sent as
  // "kip" (the engine would read it as kN).
  const [trussValues, setTrussValues] = useState(() => ({
    ...defaultTrussInputs(),
    trussLengthUnit: pickUnit(
      prefUnits.length,
      ["m", "mm", "ft", "in"],
      unitPreferences?.system === "imperial" ? "ft" : "m",
    ),
    trussForceUnit: pickUnit(
      prefUnits.force,
      ["kN", "N", "lbf", "kip"],
      unitPreferences?.system === "imperial" ? "kip" : "kN",
    ),
  }));
  const [frameValues, setFrameValues] = useState(() => ({
    ...defaultFrameInputs(),
    frameForceUnit: pickUnit(prefUnits.force, ["kN", "N"], "kN"),
  }));

  const [ran, setRan] = useState(false);
  const [loading, setLoading] = useState(false);
  // A warm engine answers in under a second; if a run is still going after
  // 5 s the engine was asleep and is booting (Render free tier, 30–60 s) —
  // the run screen says "Waking the engine…" instead of a bare spinner, so
  // the user waits instead of re-running. The server retries the call
  // itself (see runComputeInputs); this is only the label.
  const [waking, setWaking] = useState(false);
  useEffect(() => {
    if (!loading) {
      setWaking(false);
      return;
    }
    const t = setTimeout(() => setWaking(true), 5000);
    return () => clearTimeout(t);
  }, [loading]);
  const [result, setResult] = useState<WorkedExample | null>(null);
  // Guided-solve mode: instead of the full worked calculation, the user walks
  // the engine's steps one at a time, answering each one. Opt-in, and the
  // normal result is one tap away — the mode never blocks the wizard.
  const [guided, setGuided] = useState(false);
  const [source, setSource] = useState<string>("");
  // Why the engine couldn't compute the entered inputs (null on success). Drives
  // the honest "didn't run" panel instead of silently showing a bundled example.
  const [unavailable, setUnavailable] = useState<ComputeUnavailable | null>(null);
  // Whether the reader has explicitly opened the bundled worked example from the
  // failure panel. Never auto-shown — the example is opt-in and clearly labelled.
  const [showExample, setShowExample] = useState(false);
  // The exact inputs that produced `result` — re-sent verbatim to the server on
  // save, so the persisted analysis is recomputed from the same body.
  const [ranBody, setRanBody] = useState<ComputeBody | null>(null);

  // Save-to-project state.
  const [projectSlug, setProjectSlug] = useState<string>(projects[0]?.id ?? "");
  const [saveState, setSaveState] = useState<SaveState>({ kind: "idle" });
  // Bumped on every save attempt so a cold-start wake strip re-arms (remounts →
  // auto-wakes again) after each fresh engine-unavailable failure.
  const [saveAttempt, setSaveAttempt] = useState(0);
  const [saving, startSaving] = useTransition();
  const toast = useToast();
  // Live connectivity — the Run step offers "queue this run" while offline.
  const online = useOnlineStatus();

  // The citation the Run step promises ("fully cited to …") and the body
  // sends to the engine must follow the code actually selected: an ACI run
  // cites ACI 318, a BS 8110 run cites BS 8110-1, never the EC2 default the
  // method config carries. run.ts derives the same citation from the canonical
  // inputs (and overrides a stored EC2 standard on re-runs); this is the copy
  // the user reads before the run, so it must agree. Column/section/lc have no
  // ACI worked example yet, so an ACI run's citation is "ACI 318" until one is
  // authored — the title gap on section stays open (see run.ts). BS 8110 has
  // its own worked example on all five methods.
  const standard =
    method === "rc-beam-shear"
      ? rsCode === "ACI"
        ? "ACI 318-19, §22.5"
        : rsCode === "BS8110"
          ? "BS 8110-1:1997, §3.4.5"
          : cfg.standard
      : method === "rc-beam-flexure"
        ? rcCode === "ACI"
          ? "ACI 318"
          : rcCode === "BS8110"
            ? "BS 8110-1:1997, §3.4.4"
            : cfg.standard
        : method === "rc-column"
          ? rcolCode === "ACI"
            ? "ACI 318"
            : rcolCode === "BS8110"
              ? "BS 8110-1:1997, §3.8.4"
              : cfg.standard
          : method === "rc-section"
            ? rcSecCode === "ACI"
              ? "ACI 318"
              : rcSecCode === "BS8110"
                ? "BS 8110-1:1997"
                : cfg.standard
            : method === "load-combinations"
              ? lcCode === "ASCE7"
                ? "ASCE/SEI 7-16, §2.3 (LRFD) / §2.4 (ASD)"
                : lcCode === "BS8110"
                  ? "BS 8110-1:1997, Table 2.1"
                  : cfg.standard
              : cfg.standard;

  // Field-mode queue card — the same card on the Run step and in the
  // unreachable-failure branch, shown only while the browser is offline.
  // `buildBody()` is a hoisted function declaration, so calling it here is
  // safe; it only builds the input record, it never computes.
  const queueCard = !online ? (
    <QueueRunCard
      body={buildBody()}
      method={method}
      methodName={cfg.name}
      projects={projects}
      projectSlug={projectSlug}
      onProjectChange={setProjectSlug}
      material={
        usedMaterial && methodsForMaterial(usedMaterial).includes(method as MaterialMethodKey)
          ? { slug: usedMaterial.id, name: usedMaterial.name }
          : null
      }
      datasetId={usedDataset?.id ?? null}
    />
  ) : null;

  // Selecting a method clears any prior run so the result panel always matches
  // the currently-chosen test.
  function resetRun() {
    setRan(false);
    setResult(null);
    setSource("");
    setUnavailable(null);
    setShowExample(false);
    setRanBody(null);
    setSaveState({ kind: "idle" });
  }
  function chooseMethod(m: MethodKey) {
    if (m === method) return;
    setMethod(m);
    resetRun();
  }
  function chooseDomain(key: string) {
    setSelectedDomain(key);
    const live = LIVE_BY_DOMAIN[key] ?? [];
    // If the current method isn't in the newly-picked department, jump to that
    // department's first live test.
    if (live.length && !live.some((c) => c.alias === method)) {
      setMethod(live[0].alias);
      resetRun();
    }
  }
  // Pick a test straight from the search results: jump to its department AND
  // select it in one action, then clear the query so the normal picker returns.
  function pickMethodFromSearch(c: MethodConfig) {
    setSelectedDomain(c.domainKey);
    if (c.alias !== method) {
      setMethod(c.alias);
      resetRun();
    }
    setMethodQuery("");
  }
  // One selectable test row, shared by the department list and the search
  // results. `showDomain` adds the discipline chip (search spans departments)
  // and routes the click through pickMethodFromSearch so it jumps + selects.
  function methodButton(c: MethodConfig, showDomain = false) {
    const selected = c.alias === method;
    return (
      <button
        key={c.alias}
        type="button"
        onClick={() => (showDomain ? pickMethodFromSearch(c) : chooseMethod(c.alias))}
        aria-pressed={selected}
        className={[
          "flex w-full items-start gap-3 rounded-lg border p-4 text-left transition-colors",
          selected ? "border-primary bg-primary-soft" : "border-border hover:border-border-strong",
        ].join(" ")}
      >
        <span
          className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full border ${selected ? "border-primary bg-primary text-primary-fg" : "border-border"}`}
        >
          {selected ? <Icon name="check" size={13} /> : null}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-medium">{c.name}</p>
            <Chip variant="verified">Live</Chip>
            {showDomain ? (
              <span className="chip chip-neutral">
                <Icon name={c.domainIcon} size={12} />
                {c.domainName}
              </span>
            ) : null}
          </div>
          <p className="mt-0.5 text-sm text-muted">{c.summary}</p>
          <div className="mono mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-faint">
            <span>{c.moduleKey}</span>
            <span>v{c.version}</span>
            <span>outputs: {c.outputs}</span>
          </div>
        </div>
      </button>
    );
  }

  function setSpecimen(i: number, field: keyof TriaxialSpecimenRow, val: number) {
    setSpecimens((prev) => prev.map((t, idx) => (idx === i ? { ...t, [field]: val } : t)));
  }
  function setLoad(i: number, field: keyof BeamLoad, val: number) {
    setLoads((prev) => prev.map((l, idx) => (idx === i ? { ...l, [field]: val } : l)));
  }
  function setSupport(i: number, patch: Partial<BeamSupportRow>) {
    setBeamSupports((prev) => prev.map((s, idx) => (idx === i ? { ...s, ...patch } : s)));
  }
  function setBand(i: number, field: keyof BeamBandRow, val: number | null) {
    setBeamBands((prev) => prev.map((b, idx) => (idx === i ? { ...b, [field]: val } : b)));
  }
  function setMoment(i: number, field: keyof BeamMomentRow, val: number) {
    setBeamMoments((prev) => prev.map((m, idx) => (idx === i ? { ...m, [field]: val } : m)));
  }
  // Switch support preset. Custom is seeded from the current span so the editor
  // opens with a sensible simply-supported pair to adjust rather than a blank.
  function chooseBeamPreset(p: BeamPreset) {
    setBeamPreset(p);
    if (p === "custom" && beamSupports.length === 0) {
      setBeamSupports([
        { position: 0, kind: "pin" },
        { position: span, kind: "roller" },
      ]);
    }
  }
  function setLlTrial(i: number, field: keyof LLTrialRow, val: number) {
    setLlTrials((prev) => prev.map((t, idx) => (idx === i ? { ...t, [field]: val } : t)));
  }
  function setPlTrial(i: number, field: keyof MoistureRow, val: number) {
    setPlTrials((prev) => prev.map((s, idx) => (idx === i ? { ...s, [field]: val } : s)));
  }
  function setNatural(field: keyof MoistureRow, val: number) {
    setNaturalSpecimen((prev) => ({ ...(prev ?? { tinMass: 0, tinWetMass: 0, tinDryMass: 0 }), [field]: val }));
  }
  function setCompTrial(i: number, field: keyof CompTrialRow, val: number) {
    setCompTrials((prev) => prev.map((t, idx) => (idx === i ? { ...t, [field]: val } : t)));
  }
  function setSieve(i: number, field: keyof SieveRow, val: number) {
    setSieves((prev) => prev.map((t, idx) => (idx === i ? { ...t, [field]: val } : t)));
  }
  function setShear(i: number, field: keyof ShearRow, val: number) {
    setShearSpecimens((prev) => prev.map((t, idx) => (idx === i ? { ...t, [field]: val } : t)));
  }
  function setConcreteSpecimen(i: number, val: number) {
    setConcreteSpecimens((prev) => prev.map((t, idx) => (idx === i ? { failureLoad: val } : t)));
  }
  function setFlexSpecimen(i: number, val: number) {
    setFlexSpecimens((prev) => prev.map((t, idx) => (idx === i ? { failureLoad: val } : t)));
  }
  function setTravLeg(i: number, field: keyof TraverseLegRow, val: number) {
    setTravLegs((prev) => prev.map((t, idx) => (idx === i ? { ...t, [field]: val } : t)));
  }
  // A level-book cell edit: an empty box clears the reading to null (so a blank IS
  // is never read as a real 0.000), otherwise it holds the finite number entered.
  function setLvlCell(i: number, field: "bs" | "is" | "fs" | "distance", raw: string) {
    const trimmed = raw.trim();
    const parsed = trimmed === "" ? null : Number(trimmed);
    const val = parsed != null && Number.isFinite(parsed) ? parsed : null;
    setLvlRows((prev) => prev.map((r, idx) => (idx === i ? { ...r, [field]: val } : r)));
  }
  function setLvlStationName(i: number, name: string) {
    setLvlRows((prev) => prev.map((r, idx) => (idx === i ? { ...r, station: name } : r)));
  }
  function addLvlRow() {
    // New rows land just before the closing foresight so the last row stays FS-only.
    setLvlRows((prev) => {
      const next = [...prev];
      const at = Math.max(1, next.length - 1);
      next.splice(at, 0, { station: `P${next.length}`, bs: null, is: null, fs: null, distance: null });
      return next;
    });
    resetRun();
  }
  function removeLvlRow(i: number) {
    setLvlRows((prev) => (prev.length > 2 ? prev.filter((_, idx) => idx !== i) : prev));
    resetRun();
  }

  // Spreadsheet import → replace the current method's trial table with the
  // resolved rows. The resolver guarantees the field keys, so this just maps
  // the generic records onto each method's typed row shape. Any prior run is
  // cleared so the result panel can't disagree with the newly-loaded inputs.
  function importTrials(rows: Array<Record<string, number>>) {
    if (method === "triaxial")
      setSpecimens(
        rows.map((r) => ({
          cellPressure: r.cellPressure,
          ringReading: r.ringReading,
          axialDeformation: r.axialDeformation,
          porePressure: r.porePressure,
        })),
      );
    else if (method === "beam") setLoads(rows.map((r) => ({ magnitude: r.magnitude, position: r.position })));
    else if (method === "atterberg")
      setLlTrials(
        rows.map((r) => ({
          blows: r.blows,
          tinMass: r.tinMass,
          tinWetMass: r.tinWetMass,
          tinDryMass: r.tinDryMass,
        })),
      );
    else if (method === "compaction")
      setCompTrials(
        rows.map((r) => ({
          mouldSoilMass: r.mouldSoilMass,
          tinMass: r.tinMass,
          tinWetMass: r.tinWetMass,
          tinDryMass: r.tinDryMass,
        })),
      );
    else if (method === "particle-size") setSieves(rows.map((r) => ({ size: r.size, retained: r.retained })));
    else if (method === "direct-shear")
      setShearSpecimens(rows.map((r) => ({ normalLoad: r.normalLoad, shearRingReading: r.shearRingReading })));
    else if (method === "concrete-strength")
      setConcreteSpecimens(rows.map((r) => ({ failureLoad: r.failureLoad })));
    else if (method === "flexural-strength")
      setFlexSpecimens(rows.map((r) => ({ failureLoad: r.failureLoad })));
    else if (method === "traverse-bowditch")
      setTravLegs(rows.map((r) => ({ bearing: r.bearing, length: r.length })));
    resetRun();
  }

  // Apply a material fill to the current method's fields. The fill's keys are
  // the wizard's own state names (see lib/compute/material-prefill); unknown
  // keys are ignored, so a fill meant for another method is a no-op.
  function applyMaterialFill(fill: MaterialFill) {
    for (const [key, value] of Object.entries(fill.values)) {
      switch (key) {
        case "rcFck":
          setRcFck(value);
          break;
        case "rcFyk":
          setRcFyk(value);
          break;
        case "rsFck":
          setRsFck(value);
          break;
        case "rsFywk":
          setRsFywk(value);
          break;
        case "rcolFck":
          setRcolFck(value);
          break;
        case "rcolFyk":
          setRcolFyk(value);
          break;
        case "bcGamma":
          setBcGamma(value);
          break;
        case "bcC":
          setBcC(value);
          break;
        case "bcPhi":
          setBcPhi(value);
          break;
        case "lepGamma":
          setLepGamma(value);
          break;
        case "lepPhi":
          setLepPhi(value);
          break;
        case "lepC":
          setLepC(value);
          break;
        case "ssGamma":
          setSsGamma(value);
          break;
        case "ssPhi":
          setSsPhi(value);
          break;
        case "ssC":
          setSsC(value);
          break;
        case "colE":
          setColE(value);
          break;
        case "colYield":
          setColYield(value);
          break;
        case "beamE":
          setBeamE(value);
          break;
        case "csSpecified":
          setCsSpecified(value);
          break;
        default:
          break;
      }
    }
    if (fill.flags.drainage) setBcDrainage(fill.flags.drainage);
    if (fill.flags.beamStiffness) setBeamStiffnessOn(true);
    resetRun();
  }

  /**
   * Refill the form from a stored engine input payload — the engine behind
   * saved input templates and duplicate.
   *
   * A saved row stores the CANONICAL snake_case engine inputs (what
   * buildInputs produced), not the camelCase ComputeBody the wizard built:
   * fields are renamed, reshaped into quantity objects, and filtered. The
   * `{raw}` fallback shape — `{ raw: <buildBody() verbatim> }`, stored when
   * the engine couldn't build inputs — carries camelCase fields instead;
   * both shapes are handled here (`pick` reads the right key per shape).
   *
   * Absent fields are restored to their ABSENT SENTINEL, not the form
   * default — otherwise re-running would emit a field the original run did
   * not have (beam `udl` null → 0, not the default 10). Fields the form
   * never had (engine constants, EC2 partials, beam `ei`) are ignored; the
   * ones that change the result surface a warning, returned here so the
   * caller can show it.
   *
   * Sets the method first, fills, then resetRun(). Returns a warning string
   * when something could not be restored, else null.
   */
  function applyInputPayload(
    targetMethod: MethodKey,
    payload: Record<string, unknown>,
  ): string | null {
    const raw = payload.raw;
    const isRaw =
      !!raw &&
      typeof raw === "object" &&
      !Array.isArray(raw) &&
      typeof (raw as Record<string, unknown>).module === "string";
    const p = (isRaw ? raw : payload) as Record<string, unknown>;
    const warnings: string[] = [];
    const num = (v: unknown, fallback: number): number =>
      typeof v === "number" && Number.isFinite(v) ? v : fallback;
    const numOrNull = (v: unknown): number | null =>
      typeof v === "number" && Number.isFinite(v) ? v : null;
    // Engine quantity object {value, unit} → bare number; a bare number passes through.
    const q = (v: unknown, fallback: number): number => {
      if (typeof v === "number" && Number.isFinite(v)) return v;
      if (v !== null && typeof v === "object") {
        const val = (v as { value?: unknown }).value;
        if (typeof val === "number" && Number.isFinite(val)) return val;
      }
      return fallback;
    };
    const str = (v: unknown, fallback: string): string =>
      typeof v === "string" && v.length > 0 ? v : fallback;
    const arr = (v: unknown): Record<string, unknown>[] =>
      Array.isArray(v) ? (v as Record<string, unknown>[]) : [];
    const pick = (snake: string, camel: string): unknown => (isRaw ? p[camel] : p[snake]);
    const oneOf = <T extends string>(
      v: unknown,
      options: readonly T[],
      fallback: T,
    ): T =>
      typeof v === "string" && (options as readonly string[]).includes(v)
        ? (v as T)
        : fallback;

    setMethod(targetMethod);
    setSelectedDomain(METHOD_CONFIGS[targetMethod].domainKey);

    if (targetMethod === "truss-joints") {
      if (isRaw) {
        const { module: _mod, standard: _std, ...rest } = p;
        setTrussValues(rest as unknown as typeof trussValues);
      } else {
        setTrussValues((v) => ({
          ...v,
          trussMethod: oneOf(p.method, ["joints", "sections", "both"] as const, "joints"),
          trussJoints: arr(p.joints).map((j) => ({
            name: str(j.name, ""),
            x: num(j.x, 0),
            y: num(j.y, 0),
            support: oneOf(j.support, ["free", "pin", "roller"] as const, "free"),
            ...(j.support === "roller" && typeof j.roller_normal_deg === "number"
              ? { rollerNormalDeg: j.roller_normal_deg }
              : {}),
          })),
          trussMembers: arr(p.members).map((m) => ({
            start: str(m.start, ""),
            end: str(m.end, ""),
          })),
          trussLoads: arr(p.loads).map((l) => ({
            joint: str(l.joint, ""),
            fx: num(l.fx, 0),
            fy: num(l.fy, 0),
          })),
          trussSectionMember: Array.isArray(p.section_member)
            ? (p.section_member as [string, string])
            : null,
          trussLengthUnit: str(p.length_unit, "m"),
          trussForceUnit: str(p.force_unit, "kN"),
        }));
      }
    } else if (targetMethod === "frame-2d") {
      if (isRaw) {
        const { module: _mod, standard: _std, ...rest } = p;
        setFrameValues(rest as unknown as typeof frameValues);
      } else {
        setFrameValues((v) => ({
          ...v,
          frameJoints: arr(p.joints).map((j) => ({
            name: str(j.name, ""),
            x: num(j.x, 0),
            y: num(j.y, 0),
            support: oneOf(j.support, ["free", "pin", "roller", "fixed"] as const, "free"),
            ...(j.support === "roller" && typeof j.roller_normal_deg === "number"
              ? { rollerNormalDeg: j.roller_normal_deg }
              : {}),
          })),
          frameMembers: arr(p.members).map((m) => ({
            start: str(m.start, ""),
            end: str(m.end, ""),
            E: numOrNull(m.E),
            A: numOrNull(m.A),
            I: numOrNull(m.I),
            G: numOrNull(m.G),
            profileFamily: typeof m.profile_family === "string" ? m.profile_family : null,
            profileName: typeof m.profile_name === "string" ? m.profile_name : null,
          })),
          frameJointLoads: arr(p.joint_loads).map((l) => ({
            joint: str(l.joint, ""),
            fx: num(l.fx, 0),
            fy: num(l.fy, 0),
            mz: num(l.mz, 0),
          })),
          frameMemberUDLs: arr(p.member_udls).map((u) => ({
            member: (Array.isArray(u.member) ? u.member : ["", ""]) as [string, string],
            w_start: q(u.w_start, 0),
            w_end: u.w_end != null ? q(u.w_end, 0) : null,
            direction: oneOf(u.direction, ["Fy", "Fx"] as const, "Fy"),
            x_start: u.x_start != null ? q(u.x_start, 0) : null,
            x_end: u.x_end != null ? q(u.x_end, 0) : null,
          })),
          frameMemberPointLoads: arr(p.member_point_loads).map((l) => ({
            member: (Array.isArray(l.member) ? l.member : ["", ""]) as [string, string],
            magnitude: q(l.magnitude, 0),
            position: q(l.position, 0),
            direction: oneOf(l.direction, ["Fy", "Fx"] as const, "Fy"),
          })),
          frameLengthUnit: str(p.length_unit, "m"),
          frameForceUnit: str(p.force_unit, "kN"),
        }));
      }
    } else if (targetMethod === "triaxial") {
      setTriaxDiameter(num(pick("initial_diameter", "initialDiameter"), 50));
      setTriaxLength(num(pick("initial_length", "initialLength"), 100));
      setTriaxRing(num(pick("proving_ring", "provingRing"), 2.5));
      setSpecimens(
        arr(pick("specimens", "specimens")).map((s) => ({
          cellPressure: num(s.cell_pressure ?? s.cellPressure, 0),
          ringReading: num(s.ring_reading ?? s.ringReading, 0),
          axialDeformation: num(s.axial_deformation ?? s.axialDeformation, 0),
          porePressure: num(s.pore_pressure ?? s.porePressure, 0),
        })),
      );
    } else if (targetMethod === "beam") {
      const spanVal = q(pick("span", "span"), 8);
      setSpan(spanVal);
      const udlVal = pick("udl", "udl");
      setUdl(udlVal != null ? q(udlVal, 0) : 0);
      setLoads(
        arr(pick("point_loads", "pointLoads")).map((l) => ({
          magnitude: q(l.magnitude, 0),
          position: q(l.position, 0),
        })),
      );
      // Supports are derived in the form (preset + span + custom list), so
      // infer the preset by comparing against the restored span.
      const supports = arr(pick("supports", "supports")).map((s) => ({
        position: q(s.position, 0),
        kind: oneOf(s.kind, ["pin", "roller", "fixed"] as const, "pin"),
      }));
      const isSimple =
        supports.length === 2 &&
        supports.some((s) => s.position === 0 && s.kind === "pin") &&
        supports.some((s) => s.position === spanVal && s.kind === "roller");
      const isCantilever =
        supports.length === 1 && supports[0].position === 0 && supports[0].kind === "fixed";
      if (supports.length === 0 || isSimple) {
        setBeamPreset("simple");
        setBeamSupports([]);
      } else if (isCantilever) {
        setBeamPreset("cantilever");
        setBeamSupports([]);
      } else {
        setBeamPreset("custom");
        setBeamSupports(supports);
      }
      setBeamBands(
        arr(pick("distributed_loads", "distributedLoads")).map((b) => ({
          start: q(b.start, 0),
          end: q(b.end, 0),
          wStart: q(b.w_start ?? b.wStart, 0),
          wEnd: b.w_end != null || b.wEnd != null ? q(b.w_end ?? b.wEnd, 0) : null,
        })),
      );
      setBeamMoments(
        arr(pick("applied_moments", "appliedMoments")).map((m) => ({
          magnitude: q(m.magnitude, 0),
          position: q(m.position, 0),
        })),
      );
      const eVal = pick("E", "beamE");
      if (eVal != null) {
        setBeamStiffnessOn(true);
        setBeamE(q(eVal, 200));
        const sm = pick("second_moment", "beamSecondMoment");
        const sec = pick("section", "beamSection");
        if (sm != null) {
          setBeamIMode("direct");
          setBeamSecondMoment(q(sm, 1e-4));
        } else if (sec && typeof sec === "object") {
          const s = sec as Record<string, unknown>;
          setBeamIMode("section");
          const shape = s.shape === "circular" ? "circular" : "rectangular";
          setBeamSectionShape(shape);
          if (shape === "rectangular") {
            setBeamSecB(q(s.b, 0.1));
            setBeamSecH(q(s.h, 0.3));
          } else {
            setBeamSecD(q(s.d, 0.2));
          }
        }
      } else {
        setBeamStiffnessOn(false);
      }
      if (!isRaw && p.ei != null && p.E == null) {
        warnings.push(
          "Flexural rigidity EI could not be restored — re-enter E and a section.",
        );
      }
    } else if (targetMethod === "compaction") {
      setMouldMass(num(pick("mould_mass", "mouldMass"), 1875));
      setMouldVolume(num(pick("mould_volume", "mouldVolume"), 1000));
      setCompTrials(
        arr(pick("trials", "compTrials")).map((t) => ({
          mouldSoilMass: num(t.mould_soil_mass ?? t.mouldSoilMass, 0),
          tinMass: num(t.tin_mass ?? t.tinMass, 0),
          tinWetMass: num(t.tin_wet_mass ?? t.tinWetMass, 0),
          tinDryMass: num(t.tin_dry_mass ?? t.tinDryMass, 0),
        })),
      );
      setSpecificGravity(num(pick("specific_gravity", "specificGravity"), 2.65));
      setWaterDensity(num(pick("water_density", "waterDensity"), 1.0));
    } else if (targetMethod === "particle-size") {
      setSieves(
        arr(pick("sieves", "sieves")).map((s) => ({
          size: num(s.size_mm ?? s.size, 0),
          retained: num(s.mass_retained_g ?? s.retained, 0),
        })),
      );
      setPanMass(num(pick("pan_mass_g", "panMass"), 0));
      if (
        !isRaw &&
        ((typeof p.fines_boundary_mm === "number" && p.fines_boundary_mm !== 0.063) ||
          (typeof p.sand_gravel_boundary_mm === "number" && p.sand_gravel_boundary_mm !== 2.0))
      ) {
        warnings.push(
          "This template uses non-standard sieve boundaries, which the form cannot edit — the standard 0.063 / 2.0 mm boundaries will be used.",
        );
      }
    } else if (targetMethod === "direct-shear") {
      setBoxSide(num(pick("box_side", "boxSide"), 60));
      setProvingRing(num(pick("proving_ring", "provingRing"), 1.8));
      setShearSpecimens(
        arr(pick("specimens", "shearSpecimens")).map((s) => ({
          normalLoad: num(s.normal_load ?? s.normalLoad, 0),
          shearRingReading: num(s.shear_ring_reading ?? s.shearRingReading, 0),
        })),
      );
    } else if (targetMethod === "rc-beam-flexure") {
      const rcCodePrefill = oneOf(pick("code", "rcCode"), ["EC2", "ACI", "BS8110"] as const, defaultRcCode);
      setRcCode(rcCodePrefill);
      setRcShape(oneOf(pick("shape", "rcShape"), ["rectangular", "T", "L"] as const, "rectangular"));
      setRcSolveFor(oneOf(pick("solve_for", "rcSolveFor"), ["moment", "steel"] as const, "moment"));
      setRcB(num(pick("b", "b"), 300));
      setRcD(num(pick("d", "d"), 450));
      setRcFck(num(pick("fck", "fck"), standardStrengths(rcCodePrefill).fck));
      setRcFyk(num(pick("fyk", "fyk"), standardStrengths(rcCodePrefill).fyk));
      setRcBf(num(pick("bf", "rcBf"), 1000));
      setRcHf(num(pick("hf", "rcHf"), 150));
      setRcBw(num(pick("bw", "rcBw"), 300));
      setRcAs(num(pick("As", "As"), 1470));
      const asPrime = pick("As_prime", "rcAsPrime");
      setRcAsPrime(asPrime != null ? num(asPrime, 0) : 0);
      setRcDPrime(num(pick("d_prime", "rcDPrime"), 50));
      setRcMEd(num(pick("M_Ed", "rcMEd"), 247.56));
    } else if (targetMethod === "rc-beam-shear") {
      const rsCodePrefill = oneOf(pick("code", "rsCode"), ["EC2", "ACI", "BS8110"] as const, defaultRcCode);
      setRsCode(rsCodePrefill);
      setRsShape(oneOf(pick("shape", "rsShape"), ["rectangular", "T", "L"] as const, "rectangular"));
      setRsSolveFor(oneOf(pick("solve_for", "rsSolveFor"), ["links", "capacity"] as const, "links"));
      const shape = oneOf(pick("shape", "rsShape"), ["rectangular", "T", "L"] as const, "rectangular");
      if (shape === "rectangular") setRsBw(num(pick("b", "b"), 300));
      else setRsBw(num(pick("bw", "rsBw"), 300));
      setRsD(num(pick("d", "rsD"), 450));
      setRsAlphaCc(healAlphaCc(num(pick("alpha_cc", "rsAlphaCc"), 0.85)));
      setRsFck(num(pick("fck", "fck"), standardStrengths(rsCodePrefill).fck));
      setRsFywk(num(pick("fyk", "fyk"), standardStrengths(rsCodePrefill).fyk));
      setRsVEd(num(pick("V_Ed", "rsVEd"), 400));
      setRsAsw(num(pick("Asw", "rsAsw"), 157));
      setRsS(num(pick("s", "rsS"), 200));
      const asl = pick("Asl", "rsAsl");
      setRsAsl(asl != null ? num(asl, 0) : 0);
    } else if (targetMethod === "column-buckling") {
      setColE(num(pick("E", "colE"), 200));
      setColMethod(oneOf(pick("method", "colMethod"), ["euler", "ec3", "aisc"] as const, "euler"));
      setColShape(
        oneOf(
          pick("shape", "colShape"),
          ["custom", "rectangular", "solid_circular", "hollow_circular"] as const,
          "custom",
        ),
      );
      setColSolveFor(
        oneOf(pick("solve_for", "colSolveFor"), ["capacity", "max_length"] as const, "capacity"),
      );
      setColI(num(pick("I", "colI"), 8333333.33));
      setColA(num(pick("A", "colA"), 10000));
      setColB(num(pick("width_b", "colB"), 100));
      setColH(num(pick("height_h", "colH"), 100));
      setColD(num(pick("D", "colD"), 114.3));
      setColT(num(pick("t", "colT"), 6.3));
      setColEnd(str(pick("end_condition", "colEndCondition"), "pinned_pinned"));
      const colYield = pick("yield_strength", "colYieldStrength");
      setColYield(colYield != null ? num(colYield, 0) : 0);
      setColBucklingCurve(
        oneOf(pick("buckling_curve", "colBucklingCurve"), ["a0", "a", "b", "c", "d"] as const, "c"),
      );
      setColGammaM1(num(pick("gamma_m1", "colGammaM1"), 1.0));
      setColL(num(pick("L", "colL"), 3000));
      const colAxial = pick("axial_load", "colAxialLoad");
      setColAxial(colAxial != null ? num(colAxial, 0) : 0);
      setColTarget(num(pick("target_load", "colTargetLoad"), 1000));
    } else if (targetMethod === "load-combinations") {
      setLcCode(oneOf(pick("code", "lcCode"), ["EC0", "ASCE7", "BS8110"] as const, defaultLcCode));
      setLcEffectLabel(str(pick("effect_label", "lcEffectLabel"), "Design effect"));
      setLcEffectUnit(str(pick("effect_unit", "lcEffectUnit"), "kN"));
      setLcCategory(
        oneOf(pick("imposed_category", "lcCategory"), ["A", "B", "C", "D", "E", "H"] as const, "A"),
      );
      setLcCases(
        arr(pick("cases", "lcCases")).map((c) => ({
          name: str(c.name, ""),
          type: str(c.type, ""),
          value: num(c.value, 0),
          ...(typeof c.linkLabel === "string" ? { linkLabel: c.linkLabel } : {}),
        })),
      );
    } else if (targetMethod === "rc-column") {
      const rcolCodePrefill = oneOf(pick("code", "rcolCode"), ["EC2", "ACI", "BS8110"] as const, defaultRcCode);
      setRcolCode(rcolCodePrefill);
      setRcolShape(
        oneOf(pick("shape", "rcolShape"), ["rectangular", "circular"] as const, "rectangular"),
      );
      setRcolSolveFor(
        oneOf(pick("solve_for", "rcolSolveFor"), ["moment", "check"] as const, "moment"),
      );
      setRcolNEd(num(pick("N_Ed", "rcolNEd"), 1107.57));
      setRcolFck(num(pick("fck", "fck"), standardStrengths(rcolCodePrefill).fck));
      setRcolFyk(num(pick("fyk", "fyk"), standardStrengths(rcolCodePrefill).fyk));
      setRcolCover(num(pick("cover", "rcolCover"), 50));
      setRcolB(num(pick("b", "rcolB"), 300));
      setRcolH(num(pick("h", "rcolH"), 500));
      setRcolAs1(num(pick("As1", "rcolAs1"), 1470));
      const as2 = pick("As2", "rcolAs2");
      setRcolAs2(as2 != null ? num(as2, 0) : num(pick("As1", "rcolAs1"), 1470));
      setRcolD(num(pick("D", "rcolD"), 500));
      setRcolNBars(num(pick("n_bars", "rcolNBars"), 8));
      setRcolAsTotal(num(pick("As_total", "rcolAsTotal"), 3216));
      setRcolMEd(num(pick("M_Ed", "rcolMEd"), 300));
    } else if (targetMethod === "rc-section") {
      const rcSecCodePrefill = oneOf(pick("code", "rcCode"), ["EC2", "ACI", "BS8110"] as const, defaultRcCode);
      setRcSecCode(rcSecCodePrefill);
      setRcSecB(num(pick("b", "rcSecB"), 300));
      setRcSecH(num(pick("h", "rcSecH"), 500));
      setRcSecD(num(pick("d", "rcSecD"), 450));
      setRcSecCover(num(pick("cover", "rcSecCover"), 50));
      setRcSecAs(num(pick("As", "rcSecAs"), 1470));
      setRcSecAs2(num(pick("As2", "rcSecAs2"), 0));
      setRcSecAsw(num(pick("Asw", "rcSecAsw"), 157));
      setRcSecS(num(pick("s", "rcSecS"), 200));
      setRcSecFck(num(pick("fck", "fck"), standardStrengths(rcSecCodePrefill).fck));
      setRcSecFyk(num(pick("fyk", "fyk"), standardStrengths(rcSecCodePrefill).fyk));
      setRcSecNEd(num(pick("N_Ed", "rcSecNEd"), 0));
      setRcSecMEd(num(pick("M_Ed", "rcSecMEd"), 0));
      setRcSecVEd(num(pick("V_Ed", "rcSecVEd"), 0));
    } else if (targetMethod === "bearing-capacity") {
      const bcSolve = oneOf(
        pick("solve_for", "bcSolveFor"),
        ["capacity", "footing_size"] as const,
        "capacity",
      );
      setBcMethod(oneOf(pick("method", "bcMethod"), ["terzaghi", "meyerhof", "ec7"] as const, "meyerhof"));
      setBcShape(
        oneOf(pick("shape", "bcShape"), ["strip", "square", "circular", "rectangular"] as const, "strip"),
      );
      setBcDrainage(oneOf(pick("drainage", "bcDrainage"), ["drained", "undrained"] as const, "drained"));
      setBcSolveFor(bcSolve);
      setBcGamma(num(pick("gamma", "bcGamma"), 18));
      setBcC(num(pick("c", "bcC"), 0));
      setBcPhi(num(pick("phi", "bcPhi"), 30));
      setBcDf(num(pick("Df", "bcDf"), 1));
      setBcB(num(pick("B", "bcB"), 2));
      setBcL(num(pick("L", "bcL"), 3));
      const lbRatio = pick("LB_ratio", "bcLBRatio");
      if (lbRatio != null) setBcLBRatio(num(lbRatio, 1.5));
      else if (bcSolve === "footing_size" && pick("L", "bcL") != null) setBcLBRatio(0);
      const bcQ = pick("Q", "bcQ");
      setBcQ(bcQ != null ? num(bcQ, 0) : 0);
      const bcWt = pick("water_table_depth", "bcWaterTableDepth");
      setBcWaterTableDepth(bcWt != null ? num(bcWt, -1) : -1);
      setBcGammaSat(num(pick("gamma_sat", "bcGammaSat"), 20));
      setBcFS(num(pick("FS", "bcFS"), 3));
      setBcGammaPhi(num(pick("gamma_phi", "bcGammaPhi"), 1.25));
      setBcGammaC(num(pick("gamma_c", "bcGammaC"), 1.25));
      setBcGammaCu(num(pick("gamma_cu", "bcGammaCu"), 1.4));
      const bcAlpha = pick("load_inclination_deg", "bcAlpha");
      setBcAlpha(bcAlpha != null ? num(bcAlpha, 0) : 0);
    } else if (targetMethod === "lateral-earth-pressure") {
      setLepMethod(oneOf(pick("method", "lepMethod"), ["rankine", "coulomb"] as const, "rankine"));
      setLepCondition(
        oneOf(pick("condition", "lepCondition"), ["active", "passive", "at_rest"] as const, "active"),
      );
      setLepSolveFor(
        oneOf(pick("solve_for", "lepSolveFor"), ["thrust", "wall_stability"] as const, "wall_stability"),
      );
      setLepH(num(pick("H", "lepH"), 5));
      setLepGamma(num(pick("gamma", "lepGamma"), 18));
      setLepPhi(num(pick("phi", "lepPhi"), 30));
      setLepC(num(pick("c", "lepC"), 0));
      const lepBeta = pick("beta_deg", "lepBeta");
      setLepBeta(lepBeta != null ? num(lepBeta, 0) : 0);
      setLepDelta(num(pick("delta_deg", "lepDelta"), 20));
      const lepBatter = pick("wall_batter_deg", "lepWallBatter");
      setLepWallBatter(lepBatter != null ? num(lepBatter, 0) : 0);
      const lepSur = pick("surcharge", "lepSurcharge");
      setLepSurcharge(lepSur != null ? num(lepSur, 0) : 0);
      const lepWt = pick("water_table_depth", "lepWaterTableDepth");
      setLepWaterTableDepth(lepWt != null ? num(lepWt, -1) : -1);
      setLepGammaSat(num(pick("gamma_sat", "lepGammaSat"), 20));
      // At-rest: K₀ override and OCR are exclusive — buildBody sends one or the other.
      const k0 = pick("K0_override", "lepK0");
      const ocr = pick("OCR", "lepOCR");
      if (k0 != null) {
        setLepK0(num(k0, 0));
        setLepOCR(1);
      } else if (ocr != null) {
        setLepOCR(num(ocr, 1));
        setLepK0(0);
      } else {
        setLepK0(0);
        setLepOCR(1);
      }
      setLepBaseWidth(num(pick("base_width", "lepBaseWidth"), 2.5));
      setLepWallUnitWeight(num(pick("wall_unit_weight", "lepWallUnitWeight"), 24));
      const lepFriction = pick("base_friction_deg", "lepBaseFriction");
      setLepBaseFriction(lepFriction != null ? num(lepFriction, -1) : -1);
      const lepAdhesion = pick("base_adhesion", "lepBaseAdhesion");
      setLepBaseAdhesion(lepAdhesion != null ? num(lepAdhesion, 0) : 0);
      const lepToe = pick("passive_toe_depth", "lepPassiveToeDepth");
      setLepPassiveToeDepth(lepToe != null ? num(lepToe, 0) : 0);
    } else if (targetMethod === "slope-stability") {
      setSsMethod(oneOf(pick("method", "ssMethod"), ["infinite", "planar", "slices"] as const, "infinite"));
      setSsSolveFor(
        oneOf(pick("solve_for", "ssSolveFor"), ["fos", "critical_height"] as const, "fos"),
      );
      setSsGamma(num(pick("gamma", "ssGamma"), 20));
      setSsSlopeAngleDeg(num(pick("slope_angle_deg", "ssSlopeAngleDeg"), 18));
      setSsC(num(pick("c", "ssC"), 0));
      setSsPhi(num(pick("phi", "ssPhi"), 28));
      setSsZ(num(pick("z", "ssZ"), 4));
      setSsH(num(pick("H", "ssH"), 10));
      setSsCircleX(num(pick("circle_x", "ssCircleX"), 5));
      setSsCircleY(num(pick("circle_y", "ssCircleY"), 12));
      setSsCircleR(num(pick("circle_R", "ssCircleR"), 13));
      setSsNSlices(num(pick("n_slices", "ssNSlices"), 30));
      const ssRu = pick("r_u", "ssRu");
      setSsRu(ssRu != null ? num(ssRu, 0) : 0);
      setSsSeepageParallel(pick("seepage_parallel", "ssSeepageParallel") === true);
      setSsGammaSat(num(pick("gamma_sat", "ssGammaSat"), 20));
      const ssSur = pick("surcharge", "ssSurcharge");
      setSsSurcharge(ssSur != null ? num(ssSur, 0) : 0);
      setSsTargetFs(num(pick("target_fs", "ssTargetFs"), 1.0));
    } else if (targetMethod === "consolidation") {
      setConsSolveFor(
        oneOf(
          pick("solve_for", "consSolveFor"),
          ["settlement", "time", "degree", "cv"] as const,
          "settlement",
        ),
      );
      setConsMethod(oneOf(pick("method", "consMethod"), ["index", "mv"] as const, "index"));
      setConsDrainage(
        oneOf(pick("drainage", "consDrainage"), ["double", "single"] as const, "double"),
      );
      setConsH0(num(pick("H0", "consH0"), 6));
      // σ'f and Δσ are exclusive — buildBody sends at most one.
      const ds = pick("delta_sigma", "consDeltaSigma");
      const sf = pick("sigma_f", "consSigmaF");
      setConsDeltaSigma(ds != null ? num(ds, 0) : 0);
      setConsSigmaF(sf != null ? num(sf, 0) : 0);
      setConsE0(num(pick("e0", "consE0"), 0.9));
      setConsSigma0(num(pick("sigma0", "consSigma0"), 100));
      setConsCc(num(pick("Cc", "consCc"), 0.3));
      setConsCr(num(pick("Cr", "consCr"), 0.03));
      const sigP = pick("sigma_p", "consSigmaP");
      setConsSigmaP(sigP != null ? num(sigP, 0) : 0);
      setConsMv(num(pick("mv", "consMv"), 0.2));
      setConsCv(num(pick("cv", "consCv"), 2));
      setConsTargetU(num(pick("target_U", "consTargetU"), 90));
      setConsTimeT(num(pick("time_t", "consTimeT"), 3));
      setConsSpecHeight(num(pick("spec_height", "consSpecHeight"), 20));
      setConsFitTime(num(pick("fit_time", "consFitTime"), 10));
      setConsSpecDrainage(
        oneOf(pick("spec_drainage", "consSpecDrainage"), ["double", "single"] as const, "double"),
      );
      setConsFitU(pick("fit_U", "consFitU") === 50 ? 50 : 90);
    } else if (targetMethod === "manning") {
      setMnShape(
        oneOf(
          pick("shape", "channelShape"),
          ["trapezoidal", "rectangular", "triangular", "circular"] as const,
          "trapezoidal",
        ),
      );
      setMnSolveFor(
        oneOf(
          pick("solve_for", "solveFor"),
          ["Q", "normal_depth", "slope", "roughness"] as const,
          "Q",
        ),
      );
      setMnB(num(pick("b", "channelWidth"), 6));
      setMnZ(num(pick("side_slope", "sideSlope"), 2));
      setMnDiameter(num(pick("diameter", "channelDiameter"), 1.2));
      setMnY(num(pick("y", "flowDepth"), 2));
      setMnN(num(pick("n", "roughness"), 0.025));
      setMnS(num(pick("bed_slope", "bedSlope"), 0.001));
      setMnTargetQ(num(pick("target_Q", "targetQ"), 1.5));
    } else if (targetMethod === "concrete-strength") {
      setCsSpecimen(str(pick("specimen", "specimenType"), "cube_150"));
      setConcreteSpecimens(
        arr(pick("specimens", "concreteSpecimens")).map((s) => ({
          failureLoad: num(s.failure_load ?? s.failureLoad, 0),
        })),
      );
      setCsFractileK(num(pick("fractile_k", "fractileK"), 1.64));
      const csSpec = pick("specified_strength", "specifiedStrength");
      setCsSpecified(csSpec != null ? num(csSpec, 0) : 0);
    } else if (targetMethod === "flexural-strength") {
      setFlexLoading(str(pick("loading", "flexLoading"), "third_point"));
      setFlexSpan(num(pick("span", "flexSpan"), 300));
      setFlexWidth(num(pick("width", "flexWidth"), 100));
      setFlexDepth(num(pick("depth", "flexDepth"), 100));
      setFlexSpecimens(
        arr(pick("specimens", "flexSpecimens")).map((s) => ({
          failureLoad: num(s.failure_load ?? s.failureLoad, 0),
        })),
      );
      setFlexFractileK(num(pick("fractile_k", "flexFractileK"), 1.64));
      const flexSpec = pick("specified_strength", "flexSpecifiedStrength");
      setFlexSpecified(flexSpec != null ? num(flexSpec, 0) : 0);
    } else if (targetMethod === "traverse-bowditch") {
      setTravLegs(
        arr(pick("legs", "legs")).map((l) => ({
          bearing: num(l.bearing, 0),
          length: num(l.length, 0),
        })),
      );
      setTravStartE(num(pick("start_e", "startEasting"), 1000));
      setTravStartN(num(pick("start_n", "startNorthing"), 1000));
      const travMin = pick("min_precision", "travMinPrecision");
      setTravMinPrecision(travMin != null ? num(travMin, 0) : 0);
    } else if (targetMethod === "circular-curve") {
      setCcDelta(num(pick("deflection_angle", "deflectionAngle"), 60));
      setCcRadius(num(pick("radius", "radius"), 300));
      setCcPiStation(num(pick("pi_station", "piStation"), 1000));
      setCcInterval(num(pick("peg_interval", "pegInterval"), 20));
    } else if (targetMethod === "vertical-curve") {
      setVcG1(num(pick("g1", "g1"), 2));
      setVcG2(num(pick("g2", "g2"), -4));
      setVcLength(num(pick("length", "curveLength"), 300));
      setVcPviSta(num(pick("pvi_station", "pviStation"), 1000));
      setVcPviElev(num(pick("pvi_elevation", "pviElevation"), 100));
    } else if (targetMethod === "horizontal-curve") {
      setHcUnitSystem(
        oneOf(pick("unit_system", "hcUnitSystem"), ["metric", "us_customary"] as const, "metric"),
      );
      setHcSolveFor(
        oneOf(
          pick("solve_for", "hcSolveFor"),
          ["min_radius", "superelevation", "safe_speed", "side_friction"] as const,
          "min_radius",
        ),
      );
      setHcDesignSpeed(num(pick("design_speed", "hcDesignSpeed"), 80));
      setHcRadius(num(pick("radius", "hcRadius"), 300));
      setHcSuperelevation(num(pick("superelevation", "hcSuperelevation"), 0.07));
      const hcEMax = pick("e_max", "hcEMax");
      setHcEMax(hcEMax != null ? num(hcEMax, 0) : 0);
      const hcFriction = pick("side_friction_max", "hcSideFrictionMax");
      setHcSideFrictionMax(hcFriction != null ? num(hcFriction, 0) : 0);
      const hcSight = pick("sight_distance", "hcSightDistance");
      setHcSightDistance(hcSight != null ? num(hcSight, 0) : 0);
      const hcLane = pick("lane_width", "hcLaneWidth");
      setHcLaneWidth(hcLane != null ? num(hcLane, 0) : 0);
      const hcGrad = pick("relative_gradient", "hcRelativeGradient");
      setHcRelativeGradient(hcGrad != null ? num(hcGrad, 0) : 0);
      setHcNumLanesRotated(num(pick("num_lanes_rotated", "hcNumLanesRotated"), 1));
    } else if (targetMethod === "do-sag") {
      setDsL0(num(pick("l0", "l0"), 20));
      setDsD0(num(pick("d0", "d0"), 2));
      setDsKd(num(pick("kd", "kd"), 0.3));
      setDsKr(num(pick("kr", "kr"), 0.6));
      setDsDoSat(num(pick("do_sat", "doSat"), 9));
      const dsVel = pick("velocity", "velocity");
      setDsVelocity(dsVel != null ? num(dsVel, 0) : 0);
    } else if (targetMethod === "hydraulic-jump") {
      setHjY1(num(pick("y1", "y1"), 0.5));
      setHjQ(num(pick("q", "q"), 3));
      setHjG(num(pick("g", "g"), 9.81));
    } else if (targetMethod === "pipe-flow") {
      setPfMethod(
        oneOf(pick("method", "pfMethod"), ["darcy", "hazen_williams"] as const, "darcy"),
      );
      setPfSolveFor(
        oneOf(
          pick("solve_for", "pfSolveFor"),
          ["head_loss", "flow", "diameter"] as const,
          "head_loss",
        ),
      );
      setPfLength(num(pick("L", "pfLength"), 1000));
      setPfFrictionModel(
        oneOf(pick("friction_model", "pfFrictionModel"), ["colebrook", "swamee_jain"] as const, "colebrook"),
      );
      setPfRoughness(num(pick("roughness", "pfRoughness"), 0.045));
      setPfNu(num(pick("nu", "pfNu"), 1.004e-6));
      setPfHwC(num(pick("hw_C", "pfHwC"), 130));
      const pfMinor = pick("minor_K", "pfMinorK");
      setPfMinorK(pfMinor != null ? num(pfMinor, 0) : 0);
      setPfDiameter(num(pick("D", "pfDiameter"), 0.3));
      // Flow is given as discharge or velocity — exactly one is stored in
      // head_loss mode; the toggle is inferred from which one is present.
      const pfQ = pick("Q", "pfDischarge");
      const pfV = pick("V", "pfVelocity");
      setPfDischarge(num(pfQ, 0.1));
      setPfVelocity(num(pfV, 1.4147));
      if (pfQ != null) setPfFlowInput("Q");
      else if (pfV != null) setPfFlowInput("V");
      setPfHfAvailable(num(pick("hf_available", "pfHfAvailable"), 5.175));
    } else if (targetMethod === "sedimentation") {
      setSedSolveFor(
        oneOf(
          pick("solve_for", "sedSolveFor"),
          ["efficiency", "velocity", "area", "diameter"] as const,
          "efficiency",
        ),
      );
      setSedDragLaw(oneOf(pick("drag_law", "sedDragLaw"), ["auto", "stokes"] as const, "auto"));
      setSedParticleDensity(num(pick("particle_density", "sedParticleDensity"), 2650));
      setSedTemperature(num(pick("temperature", "sedTemperature"), 20));
      const sedFluidD = pick("fluid_density", "sedFluidDensity");
      setSedFluidDensity(sedFluidD != null ? num(sedFluidD, 0) : 0);
      const sedFluidV = pick("fluid_viscosity", "sedFluidViscosity");
      setSedFluidViscosity(sedFluidV != null ? num(sedFluidV, 0) : 0);
      setSedDiameter(num(pick("diameter", "sedDiameter"), 0.02));
      setSedFlow(num(pick("flow", "sedFlow"), 8000));
      const sedDepth = pick("depth", "sedDepth");
      setSedDepth(sedDepth != null ? num(sedDepth, 0) : 0);
      // Basin area is given as an area or as L×W — infer the toggle from
      // which one is stored; in velocity/area modes neither is stored and
      // the toggle is unused.
      const sedArea = pick("surface_area", "sedSurfaceArea");
      const sedL = pick("length", "sedLength");
      const sedW = pick("width", "sedWidth");
      if (sedArea != null) {
        setSedSurfaceArea(num(sedArea, 200));
        setSedAreaInput("area");
      } else if (sedL != null || sedW != null) {
        setSedLength(num(sedL, 20));
        setSedWidth(num(sedW, 10));
        setSedAreaInput("lw");
      }
    } else if (targetMethod === "levelling") {
      setLvlMethod(
        oneOf(pick("method", "lvlMethod"), ["rise_fall", "collimation", "both"] as const, "both"),
      );
      setLvlDatum(num(pick("datum_rl", "lvlDatumRl"), 100));
      setLvlRows(
        arr(pick("stations", "lvlStations")).map((s) => ({
          station: str(s.station, ""),
          bs: s.bs != null ? num(s.bs, 0) : null,
          is: (s.intermediate ?? s.is) != null ? num(s.intermediate ?? s.is, 0) : null,
          fs: s.fs != null ? num(s.fs, 0) : null,
          distance: s.distance != null ? num(s.distance, 0) : null,
        })),
      );
      const closing = pick("closing_rl", "lvlClosingRl");
      if (closing != null) {
        setLvlClosingRl(num(closing, 100.48));
        setLvlHasClosing(true);
      } else {
        setLvlHasClosing(false);
      }
      setLvlAdjust(pick("adjust", "lvlAdjust") === true);
      const lvlPerm = pick("permissible_mm", "lvlPermissibleMm");
      setLvlPermissibleMm(lvlPerm != null ? num(lvlPerm, 0) : 0);
    } else if (targetMethod === "atterberg") {
      setLlTrials(
        arr(pick("liquid_limit_trials", "llTrials")).map((t) => ({
          blows: num(t.blows, 0),
          tinMass: num(t.tin_mass ?? t.tinMass, 0),
          tinWetMass: num(t.tin_wet_mass ?? t.tinWetMass, 0),
          tinDryMass: num(t.tin_dry_mass ?? t.tinDryMass, 0),
        })),
      );
      setPlTrials(
        arr(pick("plastic_limit_trials", "plTrials")).map((s) => ({
          tinMass: num(s.tin_mass ?? s.tinMass, 0),
          tinWetMass: num(s.tin_wet_mass ?? s.tinWetMass, 0),
          tinDryMass: num(s.tin_dry_mass ?? s.tinDryMass, 0),
        })),
      );
      const nat = pick("natural_water_specimen", "naturalSpecimen");
      if (nat != null && typeof nat === "object") {
        const n = nat as Record<string, unknown>;
        setNaturalSpecimen({
          tinMass: num(n.tin_mass ?? n.tinMass, 0),
          tinWetMass: num(n.tin_wet_mass ?? n.tinWetMass, 0),
          tinDryMass: num(n.tin_dry_mass ?? n.tinDryMass, 0),
        });
      } else if (nat === null) {
        setNaturalSpecimen(null);
      }
    }

    resetRun();
    return warnings.length > 0 ? warnings.join(" ") : null;
  }

  /** One-line "Filled from …" summary for the Inputs-step notice. */
  function materialFillNote(name: string, fill: MaterialFill): string {
    const parts = fill.filled.map((f) => `${f.label} ${f.value}${f.unit ? ` ${f.unit}` : ""}`);
    const skipped =
      fill.skipped.length > 0 ? ` — ${fill.skipped.join(", ")} not in this material` : "";
    return `Filled from ${name}: ${parts.join(", ")}${skipped}. Edit any value.`;
  }

  /** Fill the form from the template picked in the Inputs-step picker. */
  function applySelectedTemplate() {
    const tpl = templates?.find((t) => t.id === selectedTemplateId) ?? null;
    if (!tpl) return;
    const payload = tpl.inputPayload;
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
      setPrefillNotice({
        tone: "warn",
        text: `Template “${tpl.name}” has no stored inputs to apply.`,
      });
      return;
    }
    const warn = applyInputPayload(method, payload as Record<string, unknown>);
    setPrefillNotice({
      tone: "ok",
      text: `Filled from template “${tpl.name}”. Edit any value.${warn ? ` (${warn})` : ""}`,
    });
  }

  /** Delete the template awaiting confirmation in the picker dialog. */
  function deleteSelectedTemplate() {
    const tpl = templateDeleteTarget;
    if (!tpl) return;
    startTemplateTransition(async () => {
      const res = await deleteInputTemplateAction({ projectSlug, id: tpl.id });
      if (res.ok) {
        setTemplates((prev) => (prev ?? []).filter((t) => t.id !== tpl.id));
        if (selectedTemplateId === tpl.id) setSelectedTemplateId("");
        setTemplateDeleteTarget(null);
        toast.success(`Template “${tpl.name}” deleted`);
      } else {
        toast.error("Couldn’t delete template", res.error);
      }
    });
  }

  // One-time prefill from a ?material= / ?dataset= link. Runs on mount only:
  // the wizard starts on the Domain step, so the user never sees the
  // defaults flash — by the time they reach Inputs, the filled values are in
  // place. A dataset whose columns don't fit arrives as a warning, never as
  // garbage in the form.
  const prefillApplied = useRef(false);
  useEffect(() => {
    if (prefillApplied.current) return;
    prefillApplied.current = true;
    if (!prefill) return;
    const notices: { tone: "ok" | "warn"; text: string }[] = [];
    if (prefill.material) {
      const mat = prefill.material;
      const material = materials.find((m) => m.id === mat.slug) ?? null;
      applyMaterialFill(mat.fill);
      if (material) setUsedMaterial(material);
      notices.push({ tone: "ok", text: materialFillNote(mat.name, mat.fill) });
    }
    if (prefill.dataset) {
      const ds = prefill.dataset;
      if (ds.error) {
        notices.push({ tone: "warn", text: ds.error });
      } else if (ds.rows) {
        importTrials(ds.rows);
        setUsedDataset({ id: ds.id, name: ds.name });
        const warn = ds.warnings?.length ? ` (${ds.warnings.join(" ")})` : "";
        notices.push({
          tone: "ok",
          text: `Loaded ${ds.rows.length} row(s) from dataset “${ds.name}”. Edit any value.${warn}`,
        });
      }
    }
    if (prefill.refill) {
      const rf = prefill.refill;
      if (rf.error) {
        notices.push({ tone: "warn", text: rf.error });
      } else {
        // The method is already the URL method, which resolvePrefill checked
        // matches the source — applyInputPayload just fills the form for it.
        const warn = applyInputPayload(method, rf.inputs ?? {});
        setStep(3);
        const verb = rf.kind === "template" ? "template" : "analysis";
        notices.push({
          tone: "ok",
          text: `Filled from ${verb} “${rf.name}”. Edit any value.${warn ? ` (${warn})` : ""}`,
        });
      }
    }
    if (notices.length > 0) {
      setPrefillNotice(
        notices.length === 1
          ? notices[0]
          : { tone: "ok", text: notices.map((n) => n.text).join(" ") },
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // A material only feeds the method it was picked for. Changing method
  // clears a link that no longer applies (the filled values stay as edited).
  useEffect(() => {
    if (!usedMaterial) return;
    if (!methodsForMaterial(usedMaterial).includes(method as MaterialMethodKey)) setUsedMaterial(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [method]);

  // Saved input templates for this project + method, loaded when the user
  // reaches the Inputs step. The server filters by method, so a template
  // saved for another method never appears here. A failed load (the table
  // arrives with migration 20261201120003) leaves the picker hidden.
  useEffect(() => {
    if (step !== 3 || !projectSlug) return;
    let cancelled = false;
    listInputTemplatesAction({ projectSlug, methodKey: cfg.moduleKey })
      .then((rows) => {
        if (!cancelled) setTemplates(rows);
      })
      .catch(() => {
        if (!cancelled) setTemplates([]);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, method, projectSlug]);

  // The conceptual supports for the current preset. "simple"/"cantilever" derive
  // from the span so they always track L; "custom" uses the edited list. Sent to
  // the engine as-is (a two-support pin+roller pair is exactly its default).
  const effectiveSupports: BeamSupportRow[] =
    beamPreset === "simple"
      ? [
          { position: 0, kind: "pin" },
          { position: span, kind: "roller" },
        ]
      : beamPreset === "cantilever"
        ? [{ position: 0, kind: "fixed" }]
        : beamSupports;
  const beamDet = beamDeterminacy(effectiveSupports);
  const beamDetFull = beamFullDeterminacy(effectiveSupports);
  // A fixed support that isn't at an end is valid mechanics (an interior clamp /
  // double cantilever) but changes the behaviour — it forces θ = 0 there and
  // splits the beam into independent spans. We solve it and flag the assumption.
  const beamHasInteriorFixed = effectiveSupports.some(
    (s) => s.kind === "fixed" && s.position > 1e-6 && s.position < span - 1e-6,
  );
  // I from the chosen section (bh³/12 or πd⁴/64), and the resolved EI in kN·m²
  // (E in GPa = 1e6 kN/m², so EI = E·1e6·I). Shown live so every number is checkable.
  const beamSecondMomentPreview =
    beamSectionShape === "rectangular"
      ? (beamSecB * beamSecH ** 3) / 12
      : (Math.PI * beamSecD ** 4) / 64;
  const beamResolvedI = beamIMode === "direct" ? beamSecondMoment : beamSecondMomentPreview;
  const beamResolvedEI =
    beamStiffnessOn && beamE > 0 && beamResolvedI > 0 ? beamE * 1e6 * beamResolvedI : null;

  // Enough to compute? (the engine validates strictly; this just guards the UI)
  const inputsValid = useMemo(() => {
    if (method === "triaxial")
      return (
        triaxDiameter > 0 &&
        triaxLength > 0 &&
        triaxRing > 0 &&
        specimens.filter((s) => s.cellPressure > 0).length >= 2
      );
    if (method === "beam")
      return (
        span > 0 &&
        (loads.length > 0 || udl > 0 || beamBands.length > 0 || beamMoments.length > 0) &&
        beamDet.state !== "mechanism"
      );
    if (method === "compaction") return compTrials.length >= 3;
    if (method === "particle-size") return sieves.filter((s) => s.size > 0).length >= 3;
    if (method === "direct-shear")
      return (
        boxSide > 0 &&
        provingRing > 0 &&
        shearSpecimens.filter((s) => s.normalLoad > 0 && s.shearRingReading > 0).length >= 2
      );
    if (method === "rc-beam-flexure") {
      const matOk = rcD > 0 && rcFck > 0 && rcFyk > 0;
      const geomOk =
        rcShape === "rectangular" ? rcB > 0 : rcBf > 0 && rcHf > 0 && rcBw > 0 && rcHf < rcD && rcBf >= rcBw;
      // Analysis needs the tension steel; design needs the demand moment instead.
      const demandOk = rcSolveFor === "steel" ? rcMEd > 0 : rcAs > 0;
      // Doubly-reinforced analysis needs d' when A_s' is given.
      const compOk = rcSolveFor === "steel" || !(rcAsPrime > 0) || rcDPrime > 0;
      return matOk && geomOk && demandOk && compOk;
    }
    if (method === "rc-beam-shear") {
      const matOk =
        rsBw > 0 && rsD > 0 && rsFck > 0 && rsFywk > 0 && (rsCode !== "EC2" || (rsAlphaCc > 0 && rsAlphaCc <= 1)) &&
        // BS 8110 v_c (Table 3.8) needs the longitudinal steel — the engine
        // rejects a BS 8110 run without it, so the form must ask for it.
        (rsCode !== "BS8110" || rsAsl > 0);
      // Design (links) needs the demand shear; analysis (capacity) needs the links.
      const demandOk = rsSolveFor === "links" ? rsVEd > 0 : rsAsw > 0 && rsS > 0;
      return matOk && demandOk;
    }
    if (method === "manning") {
      const sectionOk =
        mnShape === "circular"
          ? mnDiameter > 0
          : mnShape === "rectangular"
            ? mnB > 0
            : mnShape === "triangular"
              ? mnZ > 0
              : mnB > 0 || mnZ > 0; // trapezoidal
      // The depth is an INPUT for every mode except when we're solving FOR it.
      const depthOk = mnSolveFor === "normal_depth" || (mnY > 0 && (mnShape !== "circular" || mnY <= mnDiameter));
      const nOk = mnSolveFor === "roughness" || mnN > 0; // roughness is the unknown → not required
      const sOk = mnSolveFor === "slope" || mnS > 0; // slope is the unknown → not required
      const targetOk = mnSolveFor === "Q" || mnTargetQ > 0; // Q known-forward needs no target
      return sectionOk && depthOk && nOk && sOk && targetOk;
    }
    if (method === "concrete-strength")
      return csFractileK > 0 && concreteSpecimens.filter((s) => s.failureLoad > 0).length >= 1;
    if (method === "flexural-strength")
      return (
        flexSpan > 0 &&
        flexWidth > 0 &&
        flexDepth > 0 &&
        flexFractileK > 0 &&
        flexSpecimens.filter((s) => s.failureLoad > 0).length >= 1
      );
    if (method === "column-buckling") {
      if (!(colE > 0)) return false;
      // Section adequacy depends on the shape: I & A direct, or real dimensions
      // (a hollow tube needs a positive bore, t < D/2).
      const sectionOk =
        colShape === "custom"
          ? colI > 0 && colA > 0
          : colShape === "rectangular"
            ? colB > 0 && colH > 0
            : colShape === "solid_circular"
              ? colD > 0
              : colD > 0 && colT > 0 && colT < colD / 2;
      if (!sectionOk) return false;
      // The code methods need a yield strength (EC3 also a positive γ_M1).
      if ((colMethod === "ec3" || colMethod === "aisc") && !(colYield > 0)) return false;
      if (colMethod === "ec3" && !(colGammaM1 > 0)) return false;
      // The unknown: a target load when solving for the max length, else a length.
      return colSolveFor === "max_length" ? colTarget > 0 : colL > 0;
    }
    if (method === "load-combinations") {
      if (lcEffectLabel.trim().length === 0 || lcEffectUnit.trim().length === 0) return false;
      if (lcCases.length < 1) return false;
      // Every case needs a name and a finite value; names must be unique
      // (the engine keys combinations by the leading case's name).
      const names = new Set<string>();
      for (const c of lcCases) {
        const name = c.name.trim();
        if (name.length === 0 || !Number.isFinite(c.value)) return false;
        const key = name.toLowerCase();
        if (names.has(key)) return false;
        names.add(key);
        // EN 1990 and BS 8110 have no combination factors for rain or seismic in this module.
        if ((lcCode === "EC0" || lcCode === "BS8110") && (c.type === "rain" || c.type === "seismic")) return false;
      }
      return true;
    }
    if (method === "rc-column") {
      const matOk = rcolFck > 0 && rcolFyk > 0 && rcolCover > 0;
      // Section adequacy: rectangular by b×h with tension-face steel; circular by
      // D with a bar count on the ring and a total steel area.
      const sectionOk =
        rcolShape === "rectangular"
          ? rcolB > 0 && rcolH > 0 && rcolAs1 > 0 && rcolCover < rcolH / 2
          : rcolD > 0 && rcolNBars >= 4 && rcolAsTotal > 0 && rcolCover < rcolD / 2;
      if (!(matOk && sectionOk)) return false;
      // Capacity mode needs the axial load; check mode also needs the demand moment.
      const demandOk = rcolSolveFor === "check" ? rcolNEd !== 0 && rcolMEd >= 0 : Number.isFinite(rcolNEd);
      return demandOk;
    }
    if (method === "rc-section") {
      // One rectangular section: positive geometry with room for the steel,
      // positive materials, tension steel, and links (the shear part cannot
      // run in capacity mode without Asw + s). Demands are optional (0 = not
      // checked) but must be finite and non-negative when given.
      if (!(rcSecB > 0 && rcSecH > 0 && rcSecD > 0 && rcSecD < rcSecH)) return false;
      if (!(rcSecCover > 0 && rcSecCover < rcSecH / 2)) return false;
      if (!(rcSecAs > 0 && rcSecAs2 >= 0 && rcSecAsw > 0 && rcSecS > 0)) return false;
      // The flexure part needs tension steel to exceed compression steel
      // whenever compression steel is given (A_s' ≥ A_s is an engine anomaly).
      if (rcSecAs2 > 0 && !(rcSecAs > rcSecAs2)) return false;
      if (!(rcSecFck > 0 && rcSecFyk > 0)) return false;
      return (
        Number.isFinite(rcSecNEd) && rcSecMEd >= 0 && rcSecVEd >= 0 &&
        Number.isFinite(rcSecMEd) && Number.isFinite(rcSecVEd)
      );
    }
    if (method === "bearing-capacity") {
      if (!(bcGamma > 0)) return false;
      // Strength must be meaningful for the drainage condition (mirrors the schema).
      const strengthOk = bcDrainage === "undrained" ? bcC > 0 : bcPhi > 0 || bcC > 0;
      if (!strengthOk) return false;
      // The chosen question's geometry / load.
      if (bcSolveFor === "capacity") {
        if (!(bcB > 0)) return false;
        if (bcShape === "rectangular" && !(bcL >= bcB)) return false;
      } else {
        if (!(bcQ > 0)) return false; // footing_size needs the required load
        if (bcShape === "rectangular" && !(bcLBRatio >= 1) && !(bcL > 0)) return false;
      }
      return true;
    }
    if (method === "lateral-earth-pressure") {
      if (!(lepH > 0) || !(lepGamma > 0)) return false;
      // Need a meaningful strength unless at-rest is driven by an explicit K₀.
      const haveK0 = lepCondition === "at_rest" && lepK0 > 0;
      if (!haveK0 && !(lepPhi > 0 || lepC > 0)) return false;
      // Gravity-wall stability needs a base to take moments about.
      if (lepSolveFor === "wall_stability" && !(lepBaseWidth > 0)) return false;
      return true;
    }
    if (method === "slope-stability") {
      if (!(ssGamma > 0) || !(ssSlopeAngleDeg > 0 && ssSlopeAngleDeg < 90)) return false;
      // The critical-height search is undefined for a circular slip.
      if (ssSolveFor === "critical_height" && ssMethod === "slices") return false;
      // A slope needs some shear strength.
      if (!(ssPhi > 0 || ssC > 0)) return false;
      // Slip geometry by method.
      if (ssMethod === "infinite") {
        if (!(ssZ > 0)) return false;
      } else {
        if (!(ssH > 0)) return false;
        if (ssMethod === "slices") {
          if (!Number.isFinite(ssCircleX) || !Number.isFinite(ssCircleY) || !(ssCircleR > 0)) return false;
        }
      }
      return true;
    }
    if (method === "consolidation") {
      // Mirrors the engine schema (_well_posed) and buildInputs, which return
      // null (→ honest "unavailable") when a mode's inputs can't pose it.
      const loaded = consDeltaSigma > 0 || consSigmaF > 0;
      if (consSolveFor === "cv") {
        // oedometer back-calculation needs a specimen height + a fitting time
        return consSpecHeight > 0 && consFitTime > 0;
      }
      // settlement / time / degree all form a drainage path from the layer H₀
      if (!(consH0 > 0)) return false;
      if (consSolveFor === "settlement") {
        if (!loaded) return false; // the layer must actually be loaded
        if (consMethod === "index") return consE0 > 0 && consSigma0 > 0 && consCc > 0;
        return consMv > 0; // mv method
      }
      if (consSolveFor === "time") return consCv > 0 && consTargetU > 0 && consTargetU < 100;
      return consCv > 0 && consTimeT > 0; // degree
    }
    if (method === "traverse-bowditch")
      return travLegs.filter((l) => l.length > 0).length >= 3;
    if (method === "circular-curve")
      return (
        ccDelta > 0 &&
        ccDelta < 180 &&
        ccRadius > 0 &&
        ccInterval > 0 &&
        Number.isFinite(ccPiStation)
      );
    if (method === "vertical-curve")
      return (
        Number.isFinite(vcG1) &&
        Number.isFinite(vcG2) &&
        vcLength > 0 &&
        Math.abs(vcG2 - vcG1) > 1e-9
      );
    if (method === "horizontal-curve") {
      // Well-posedness mirrors the engine schema (_well_posed) and buildInputs:
      // which of speed / radius / built-e is required depends on the unknown.
      const needSpeed =
        hcSolveFor === "min_radius" || hcSolveFor === "superelevation" || hcSolveFor === "side_friction";
      const needRadius =
        hcSolveFor === "superelevation" || hcSolveFor === "safe_speed" || hcSolveFor === "side_friction";
      const needE = hcSolveFor === "safe_speed" || hcSolveFor === "side_friction";
      if (needSpeed && !(hcDesignSpeed > 0)) return false;
      if (needRadius && !(hcRadius > 0)) return false;
      if (needE && !Number.isFinite(hcSuperelevation)) return false;
      return true;
    }
    if (method === "do-sag")
      return dsL0 > 0 && dsKd > 0 && dsKr > 0 && dsDoSat > 0;
    if (method === "hydraulic-jump") return hjY1 > 0 && hjQ > 0;
    if (method === "pipe-flow") {
      // Mirrors the engine schema (_well_posed) and buildInputs, which return null
      // (→ honest "unavailable") when a mode's inputs can't pose it.
      if (!(pfLength > 0)) return false;
      if (pfMethod === "hazen_williams") {
        if (!(pfHwC > 0)) return false;
      } else if (!(pfNu > 0)) {
        return false; // Darcy needs a fluid viscosity (roughness 0 = smooth is valid)
      }
      if (pfSolveFor === "head_loss") {
        if (!(pfDiameter > 0)) return false;
        return pfFlowInput === "V" ? pfVelocity > 0 : pfDischarge > 0;
      }
      if (pfSolveFor === "flow") return pfDiameter > 0 && pfHfAvailable > 0;
      return pfDischarge > 0 && pfHfAvailable > 0; // diameter
    }
    if (method === "sedimentation") {
      // Mirrors the engine schema (_well_posed) and buildInputs: particle density is
      // always required; the given fluid must be lighter than the particle; and which
      // of diameter / flow / basin-area is needed depends on the unknown.
      if (!(sedParticleDensity > 0)) return false;
      if (sedFluidDensity > 0 && sedParticleDensity <= sedFluidDensity) return false; // would float
      const hasArea = sedAreaInput === "area" ? sedSurfaceArea > 0 : sedLength > 0 && sedWidth > 0;
      if (sedSolveFor !== "diameter" && !(sedDiameter > 0)) return false;
      if (sedSolveFor !== "velocity" && !(sedFlow > 0)) return false;
      if ((sedSolveFor === "efficiency" || sedSolveFor === "diameter") && !hasArea) return false;
      return true;
    }
    if (method === "levelling") {
      // Mirrors the engine schema (_well_posed) and run.ts buildInputs so an
      // incomplete level book gets the honest "insufficient inputs" state rather
      // than a round-trip validation_error.
      if (!Number.isFinite(lvlDatum)) return false;
      const rows = lvlRows;
      if (rows.length < 2) return false;
      for (let i = 0; i < rows.length; i++) {
        const r = rows[i];
        if (!r.station.trim()) return false;
        const hasBs = r.bs != null;
        const hasIs = r.is != null;
        const hasFs = r.fs != null;
        if (i === 0) {
          if (!hasBs || hasIs || hasFs) return false; // first row: backsight only
        } else if (i === rows.length - 1) {
          if (!hasFs || hasBs || hasIs) return false; // last row: foresight only
        } else {
          const isCp = hasBs && hasFs && !hasIs;
          const isIs = hasIs && !hasBs && !hasFs;
          if (!isCp && !isIs) return false; // interior: change point XOR intermediate
        }
      }
      // Distances are all-or-none and, when present, run forward (non-decreasing).
      const withDist = rows.filter((r) => r.distance != null).length;
      if (withDist !== 0 && withDist !== rows.length) return false;
      if (withDist === rows.length) {
        for (let i = 1; i < rows.length; i++) {
          if ((rows[i].distance as number) < (rows[i - 1].distance as number)) return false;
        }
      }
      if (lvlAdjust && !(lvlHasClosing && Number.isFinite(lvlClosingRl))) return false; // adjustment needs a benchmark
      return true;
    }
    if (method === "truss-joints") return trussInputError(trussValues) === null;
    if (method === "frame-2d") return frameInputError(frameValues) === null;
    return llTrials.length >= 2 && plTrials.length >= 1; // atterberg
  }, [method, trussValues, frameValues, triaxDiameter, triaxLength, triaxRing, specimens, span, loads.length, udl, beamBands.length, beamMoments.length, beamDet.state, llTrials.length, plTrials.length, compTrials.length, sieves, shearSpecimens, boxSide, provingRing, rcB, rcD, rcAs, rcFck, rcFyk, mnB, mnY, mnZ, mnN, mnS, csFractileK, concreteSpecimens, flexSpan, flexWidth, flexDepth, flexFractileK, flexSpecimens, colE, colI, colA, colL, lcCode, lcEffectLabel, lcEffectUnit, lcCategory, lcCases, rcSecB, rcSecH, rcSecD, rcSecCover, rcSecAs, rcSecAs2, rcSecAsw, rcSecS, rcSecFck, rcSecFyk, rcSecNEd, rcSecMEd, rcSecVEd, travLegs, travMinPrecision, ccDelta, ccRadius, ccInterval, ccPiStation, vcG1, vcG2, vcLength, dsL0, dsKd, dsKr, dsDoSat, hjY1, hjQ, hcSolveFor, hcDesignSpeed, hcRadius, hcSuperelevation, bcGamma, bcDrainage, bcC, bcPhi, bcSolveFor, bcShape, bcB, bcL, bcLBRatio, bcQ, lepMethod, lepCondition, lepSolveFor, lepH, lepGamma, lepPhi, lepC, lepK0, lepBaseWidth, ssMethod, ssSolveFor, ssGamma, ssSlopeAngleDeg, ssPhi, ssC, ssZ, ssH, ssCircleX, ssCircleY, ssCircleR, consSolveFor, consMethod, consH0, consE0, consSigma0, consCc, consMv, consDeltaSigma, consSigmaF, consCv, consTargetU, consTimeT, consSpecHeight, consFitTime, pfMethod, pfSolveFor, pfFlowInput, pfLength, pfDiameter, pfDischarge, pfVelocity, pfNu, pfHwC, pfHfAvailable, sedSolveFor, sedParticleDensity, sedFluidDensity, sedDiameter, sedFlow, sedAreaInput, sedSurfaceArea, sedLength, sedWidth, lvlMethod, lvlDatum, lvlRows, lvlClosingRl, lvlHasClosing, lvlAdjust, lvlPermissibleMm]);

  const next = () => setStep((s) => Math.min(s + 1, STEPS.length - 1));
  const back = () => setStep((s) => Math.max(s - 1, 0));

  function buildBody(): ComputeBody {
    if (method === "truss-joints") return { module: "struct.truss", ...trussValues, standard };
    if (method === "frame-2d") return { module: "struct.frame_2d", ...frameValues, standard };
    if (method === "triaxial")
      return {
        module: "triaxial",
        initialDiameter: triaxDiameter,
        initialLength: triaxLength,
        provingRing: triaxRing,
        specimens,
        standard,
      };
    if (method === "beam") {
      const body: ComputeBody = {
        module: "beam",
        span,
        udl: udl > 0 ? udl : null,
        pointLoads: loads,
        supports: effectiveSupports,
        distributedLoads: beamBands,
        appliedMoments: beamMoments,
        standard,
      };
      // Optional stiffness → deflection. Send E always; I either directly or as a
      // section shape the engine turns into I (shown as a worked step).
      if (beamStiffnessOn && beamE > 0) {
        body.beamE = beamE;
        if (beamIMode === "direct") {
          if (beamSecondMoment > 0) body.beamSecondMoment = beamSecondMoment;
        } else {
          body.beamSection =
            beamSectionShape === "rectangular"
              ? { shape: "rectangular", b: beamSecB, h: beamSecH }
              : { shape: "circular", d: beamSecD };
        }
      }
      return body;
    }
    if (method === "compaction")
      return { module: "compaction", mouldMass, mouldVolume, compTrials, specificGravity, waterDensity, standard };
    if (method === "particle-size")
      return { module: "particle-size", sieves, panMass: panMass > 0 ? panMass : null, standard };
    if (method === "direct-shear") return { module: "direct-shear", boxSide, provingRing, shearSpecimens, standard };
    if (method === "rc-beam-flexure") {
      const body: ComputeBody = {
        module: "rc-beam-flexure",
        rcCode,
        rcShape,
        rcSolveFor,
        b: rcB,
        d: rcD,
        fck: rcFck,
        fyk: rcFyk,
        standard,
      };
      if (rcShape === "T" || rcShape === "L") {
        body.rcBf = rcBf;
        body.rcHf = rcHf;
        body.rcBw = rcBw;
      }
      if (rcSolveFor === "steel") {
        body.rcMEd = rcMEd;
        if (rcDPrime > 0) body.rcDPrime = rcDPrime; // optional d' for doubly design
      } else {
        body.As = rcAs;
        if (rcAsPrime > 0) {
          body.rcAsPrime = rcAsPrime;
          body.rcDPrime = rcDPrime;
        }
      }
      return body;
    }
    if (method === "rc-beam-shear") {
      const body: ComputeBody = {
        module: "rc-beam-shear",
        rsCode,
        rsShape,
        rsSolveFor,
        // The web width is the shear-carrying width for every shape; run.ts reads
        // it from b (rectangular) or rsBw (flanged), so send both.
        b: rsBw,
        rsBw,
        rsD,
        // EC2 only: the worked example uses the UK National Annex α_cc = 0.85;
        // without it the engine falls back to its 1.0 default and the run no
        // longer reproduces the worked example. ACI ignores α_cc.
        ...(rsCode === "EC2" ? { rsAlphaCc } : {}),
        fck: rsFck,
        fyk: rsFywk,
        standard,
      };
      if (rsSolveFor === "links") {
        body.rsVEd = rsVEd;
      } else {
        body.rsAsw = rsAsw;
        body.rsS = rsS;
      }
      // The longitudinal steel: optional for the EC2 concrete-alone check,
      // required for the BS 8110 v_c (Table 3.8) — the form only lets a
      // BS 8110 run through with A_sl given (see inputsValid).
      if ((rsCode === "EC2" || rsCode === "BS8110") && rsAsl > 0) body.rsAsl = rsAsl;
      return body;
    }
    if (method === "column-buckling") {
      const body: ComputeBody = {
        module: "column-buckling",
        colE,
        colMethod,
        colShape,
        colSolveFor,
        colEndCondition: colEnd,
        standard,
      };
      // Section — I & A directly, or the dimensions of a real section.
      if (colShape === "custom") {
        body.colI = colI;
        body.colA = colA;
      } else if (colShape === "rectangular") {
        body.colB = colB;
        body.colH = colH;
      } else if (colShape === "solid_circular") {
        body.colD = colD;
      } else {
        body.colD = colD;
        body.colT = colT;
      }
      // Material — required for the code methods, optional short-column check for Euler.
      if (colMethod === "ec3" || colMethod === "aisc") {
        body.colYieldStrength = colYield;
      } else if (colYield > 0) {
        body.colYieldStrength = colYield;
      }
      if (colMethod === "ec3") {
        body.colBucklingCurve = colBucklingCurve;
        body.colGammaM1 = colGammaM1;
      }
      // The unknown: a target load (max length) or an unbraced length (capacity).
      if (colSolveFor === "max_length") {
        body.colTargetLoad = colTarget;
      } else {
        body.colL = colL;
        if (colAxial > 0) body.colAxialLoad = colAxial;
      }
      return body;
    }
    if (method === "load-combinations") {
      const body: ComputeBody = {
        module: "load-combinations",
        lcCode,
        lcEffectLabel: lcEffectLabel.trim(),
        lcEffectUnit: lcEffectUnit.trim(),
        lcCategory,
        lcCases: lcCases.map((c) => ({
          name: c.name.trim(),
          type: c.type,
          value: c.value,
          ...(c.linkLabel ? { linkLabel: c.linkLabel } : {}),
        })),
        standard,
      };
      return body;
    }
    if (method === "rc-column") {
      const body: ComputeBody = {
        module: "rc-column",
        rcolCode,
        rcolShape,
        rcolSolveFor,
        rcolCover,
        rcolNEd,
        fck: rcolFck,
        fyk: rcolFyk,
        standard,
      };
      // Section geometry + reinforcement per shape.
      if (rcolShape === "rectangular") {
        body.rcolB = rcolB;
        body.rcolH = rcolH;
        body.rcolAs1 = rcolAs1;
        body.rcolAs2 = rcolAs2; // compression-face steel (defaults symmetric if equal)
      } else {
        body.rcolD = rcolD;
        body.rcolNBars = rcolNBars;
        body.rcolAsTotal = rcolAsTotal;
      }
      // Check mode also carries the demand moment.
      if (rcolSolveFor === "check") body.rcolMEd = rcolMEd;
      return body;
    }
    if (method === "rc-section") {
      const body: ComputeBody = {
        module: "rc-section",
        rcCode: rcSecCode,
        rcSecB,
        rcSecH,
        rcSecD,
        rcSecCover,
        rcSecAs,
        rcSecAs2,
        rcSecAsw,
        rcSecS,
        fck: rcSecFck,
        fyk: rcSecFyk,
        rcSecNEd,
        rcSecMEd,
        rcSecVEd,
        standard,
      };
      return body;
    }
    if (method === "bearing-capacity") {
      const body: ComputeBody = {
        module: "bearing-capacity",
        bcMethod,
        bcShape,
        bcDrainage,
        bcSolveFor,
        bcDf,
        bcGamma,
        bcC,
        standard,
      };
      // Drained needs φ′; undrained sets φ = 0 (engine ignores it).
      if (bcDrainage !== "undrained") body.bcPhi = bcPhi;
      // The chosen question's geometry / load.
      if (bcSolveFor === "capacity") {
        body.bcB = bcB;
        if (bcShape === "rectangular") body.bcL = bcL;
        if (bcQ > 0) body.bcQ = bcQ; // optional: report utilisation of the given footing
      } else {
        body.bcQ = bcQ; // required load to size the footing for
        if (bcShape === "rectangular") {
          if (bcLBRatio >= 1) body.bcLBRatio = bcLBRatio;
          else if (bcL > 0) body.bcL = bcL;
        }
      }
      // Water table (only when set to a real depth; <0 means deep / no effect).
      if (bcWaterTableDepth >= 0) {
        body.bcWaterTableDepth = bcWaterTableDepth;
        if (bcGammaSat > 0) body.bcGammaSat = bcGammaSat;
      }
      // Safety: EC7 uses partial factors on the ground strength; the others an FS.
      if (bcMethod === "ec7") {
        body.bcGammaPhi = bcGammaPhi;
        body.bcGammaC = bcGammaC;
        body.bcGammaCu = bcGammaCu;
      } else {
        body.bcFS = bcFS;
      }
      if (bcAlpha > 0) body.bcAlpha = bcAlpha; // optional inclined load
      return body;
    }
    if (method === "lateral-earth-pressure") {
      const body: ComputeBody = {
        module: "lateral-earth-pressure",
        lepMethod,
        lepCondition,
        lepSolveFor,
        lepH,
        lepGamma,
        lepPhi,
        standard,
      };
      // At-rest may be driven by an explicit K₀, else Jaky from φ′ and the OCR.
      if (lepCondition === "at_rest") {
        if (lepK0 > 0) body.lepK0 = lepK0;
        else body.lepOCR = lepOCR;
      }
      if (lepC > 0) body.lepC = lepC; // cohesive backfill (active tension crack)
      if (lepBeta > 0) body.lepBeta = lepBeta; // sloping backfill
      // Coulomb adds wall friction and an optional back-face batter.
      if (lepMethod === "coulomb") {
        body.lepDelta = lepDelta;
        if (lepWallBatter !== 0) body.lepWallBatter = lepWallBatter;
      }
      if (lepSurcharge > 0) body.lepSurcharge = lepSurcharge;
      // Water table (only when set to a real depth; < 0 means deep / no effect).
      if (lepWaterTableDepth >= 0) {
        body.lepWaterTableDepth = lepWaterTableDepth;
        if (lepGammaSat > 0) body.lepGammaSat = lepGammaSat;
      }
      // Gravity-wall stability: the block geometry, base friction and any toe passive.
      if (lepSolveFor === "wall_stability") {
        body.lepBaseWidth = lepBaseWidth;
        if (lepWallUnitWeight > 0) body.lepWallUnitWeight = lepWallUnitWeight;
        if (lepBaseFriction >= 0) body.lepBaseFriction = lepBaseFriction; // else engine uses φ′
        if (lepBaseAdhesion > 0) body.lepBaseAdhesion = lepBaseAdhesion;
        if (lepPassiveToeDepth > 0) body.lepPassiveToeDepth = lepPassiveToeDepth;
      }
      return body;
    }
    if (method === "slope-stability") {
      const body: ComputeBody = {
        module: "slope-stability",
        ssMethod,
        ssSolveFor,
        ssGamma,
        ssSlopeAngleDeg,
        ssPhi,
        standard,
      };
      if (ssC > 0) body.ssC = ssC; // cohesive soil (else purely frictional)
      // Slip geometry by method: infinite → slip depth z; finite → height H (+ circle for slices).
      if (ssMethod === "infinite") {
        body.ssZ = ssZ;
      } else {
        body.ssH = ssH;
        if (ssMethod === "slices") {
          body.ssCircleX = ssCircleX;
          body.ssCircleY = ssCircleY;
          body.ssCircleR = ssCircleR;
          if (ssNSlices >= 4) body.ssNSlices = ssNSlices;
        }
      }
      // Water and loading (all optional).
      if (ssRu > 0) body.ssRu = ssRu;
      if (ssSeepageParallel) {
        body.ssSeepageParallel = true;
        if (ssGammaSat > 0) body.ssGammaSat = ssGammaSat;
      }
      if (ssSurcharge > 0) body.ssSurcharge = ssSurcharge;
      if (ssSolveFor === "critical_height" && ssTargetFs > 0) body.ssTargetFs = ssTargetFs;
      return body;
    }
    if (method === "consolidation") {
      const body: ComputeBody = {
        module: "consolidation",
        consSolveFor,
        standard,
      };
      // Loading: send whichever the user gave (σ'f wins when set), never a 0
      // sentinel, so the review + engine stay honest. Used by every settlement
      // path and by the optional soil that lets time/degree also report S(t).
      if (consSigmaF > 0) body.consSigmaF = consSigmaF;
      else if (consDeltaSigma > 0) body.consDeltaSigma = consDeltaSigma;

      if (consSolveFor === "cv") {
        // cv back-figured from an oedometer test — specimen + fitting point only.
        body.consSpecHeight = consSpecHeight;
        body.consFitTime = consFitTime;
        body.consFitU = consFitU;
        body.consSpecDrainage = consSpecDrainage;
        return body;
      }

      body.consH0 = consH0; // the drainage path for every non-cv mode

      if (consSolveFor === "settlement") {
        body.consMethod = consMethod;
        if (consMethod === "index") {
          body.consE0 = consE0;
          body.consSigma0 = consSigma0;
          body.consCc = consCc;
          if (consCr >= 0) body.consCr = consCr;
          if (consSigmaP > 0) body.consSigmaP = consSigmaP; // over-consolidated
        } else {
          body.consMv = consMv;
          if (consSigma0 > 0) body.consSigma0 = consSigma0;
        }
        return body;
      }

      // time / degree — Terzaghi's rate, plus the optional index soil (the exact
      // fields this mode's form exposes) so the engine can also report S(t)=U·Sc.
      // Pinned to the index method to match those fields; the soil is sent only
      // when fully given, else the engine just returns U, T_v and H_dr.
      body.consMethod = "index";
      body.consCv = consCv;
      body.consDrainage = consDrainage;
      if (consSolveFor === "time") body.consTargetU = consTargetU;
      else body.consTimeT = consTimeT;
      if (consE0 > 0 && consSigma0 > 0 && consCc > 0 && (consDeltaSigma > 0 || consSigmaF > 0)) {
        body.consE0 = consE0;
        body.consSigma0 = consSigma0;
        body.consCc = consCc;
        if (consCr >= 0) body.consCr = consCr;
        if (consSigmaP > 0) body.consSigmaP = consSigmaP;
      }
      return body;
    }
    if (method === "manning")
      return {
        module: "manning",
        channelShape: mnShape,
        solveFor: mnSolveFor,
        channelWidth: mnB,
        flowDepth: mnY,
        sideSlope: mnZ,
        roughness: mnN,
        bedSlope: mnS,
        channelDiameter: mnDiameter,
        targetQ: mnTargetQ,
        standard,
      };
    if (method === "concrete-strength")
      return {
        module: "concrete-strength",
        specimenType: csSpecimen,
        concreteSpecimens,
        specifiedStrength: csSpecified > 0 ? csSpecified : null,
        fractileK: csFractileK,
        standard,
      };
    if (method === "flexural-strength")
      return {
        module: "flexural-strength",
        flexLoading,
        flexSpan,
        flexWidth,
        flexDepth,
        flexSpecimens,
        flexSpecifiedStrength: flexSpecified > 0 ? flexSpecified : null,
        flexFractileK,
        standard,
      };
    if (method === "traverse-bowditch")
      return {
        module: "traverse-bowditch",
        legs: travLegs,
        startEasting: travStartE,
        startNorthing: travStartN,
        lengthUnit: "m",
        travMinPrecision: travMinPrecision > 0 ? travMinPrecision : null,
        standard,
      };
    if (method === "circular-curve")
      return {
        module: "circular-curve",
        deflectionAngle: ccDelta,
        radius: ccRadius,
        piStation: ccPiStation,
        pegInterval: ccInterval,
        lengthUnit: "m",
        standard,
      };
    if (method === "vertical-curve")
      return {
        module: "vertical-curve",
        g1: vcG1,
        g2: vcG2,
        curveLength: vcLength,
        pviStation: vcPviSta,
        pviElevation: vcPviElev,
        lengthUnit: "m",
        standard,
      };
    if (method === "horizontal-curve")
      return {
        module: "horizontal-curve",
        hcUnitSystem,
        hcSolveFor,
        // Send only the fields the chosen mode uses so the summary + engine stay
        // honest; buildInputs re-checks well-posedness and drops the rest.
        hcDesignSpeed: hcSolveFor === "safe_speed" ? null : hcDesignSpeed,
        hcRadius: hcSolveFor === "min_radius" ? null : hcRadius,
        hcSuperelevation:
          hcSolveFor === "safe_speed" || hcSolveFor === "side_friction" ? hcSuperelevation : null,
        hcEMax: hcEMax > 0 ? hcEMax : null,
        hcSideFrictionMax: hcSideFrictionMax > 0 ? hcSideFrictionMax : null,
        hcSightDistance: hcSightDistance > 0 ? hcSightDistance : null,
        hcLaneWidth: hcLaneWidth > 0 ? hcLaneWidth : null,
        hcNumLanesRotated: hcNumLanesRotated > 0 ? hcNumLanesRotated : null,
        hcRelativeGradient: hcRelativeGradient > 0 ? hcRelativeGradient : null,
        standard,
      };
    if (method === "do-sag")
      return {
        module: "do-sag",
        l0: dsL0,
        d0: dsD0,
        kd: dsKd,
        kr: dsKr,
        doSat: dsDoSat,
        velocity: dsVelocity > 0 ? dsVelocity : null,
        standard,
      };
    if (method === "hydraulic-jump")
      return {
        module: "hydraulic-jump",
        y1: hjY1,
        q: hjQ,
        g: hjG > 0 ? hjG : 9.81,
        standard,
      };
    if (method === "pipe-flow")
      return {
        module: "pipe-flow",
        pfMethod,
        pfSolveFor,
        pfLength,
        // Head-loss law: Darcy needs the wall roughness, the fluid viscosity and a
        // turbulent-friction model; Hazen–Williams needs only its C coefficient.
        // Send just the branch in use so the summary and engine stay honest.
        ...(pfMethod === "darcy"
          ? { pfFrictionModel, pfRoughness, pfNu }
          : { pfHwC }),
        // The quantity being solved for is the omitted unknown; the rest are sent.
        // head_loss → D + (Q or V); flow → D + available head; diameter → Q +
        // available head. buildInputs re-checks well-posedness and drops the rest.
        pfDiameter: pfSolveFor === "diameter" ? null : pfDiameter,
        pfDischarge:
          pfSolveFor === "diameter" || (pfSolveFor === "head_loss" && pfFlowInput === "Q")
            ? pfDischarge
            : null,
        pfVelocity: pfSolveFor === "head_loss" && pfFlowInput === "V" ? pfVelocity : null,
        pfHfAvailable: pfSolveFor === "head_loss" ? null : pfHfAvailable,
        pfMinorK: pfMinorK > 0 ? pfMinorK : null,
        standard,
      };
    if (method === "sedimentation")
      return {
        module: "sedimentation",
        sedSolveFor,
        sedDragLaw,
        // Particle: diameter is the unknown when solving for the smallest fully
        // removed size, so omit it then; particle density is always required.
        sedDiameter: sedSolveFor === "diameter" ? null : sedDiameter,
        sedParticleDensity,
        // Fluid: default to water at the given temperature; a positive override
        // (density / dynamic viscosity) replaces the temperature correlation.
        sedTemperature,
        sedFluidDensity: sedFluidDensity > 0 ? sedFluidDensity : null,
        sedFluidViscosity: sedFluidViscosity > 0 ? sedFluidViscosity : null,
        // Basin: flow is the unknown when solving for settling velocity, so omit
        // it then; the plan area (surface area OR L×W per the toggle) is sent only
        // when a basin solve needs it; depth (for detention time) when given.
        sedFlow: sedSolveFor === "velocity" ? null : sedFlow,
        ...(sedSolveFor === "efficiency" || sedSolveFor === "diameter"
          ? sedAreaInput === "area"
            ? { sedSurfaceArea }
            : { sedLength, sedWidth }
          : {}),
        sedDepth: sedDepth > 0 ? sedDepth : null,
        standard,
      };
    if (method === "levelling")
      return {
        module: "levelling",
        lvlMethod,
        lvlDatumRl: lvlDatum,
        // Map the UI row (`is`) onto the engine's LevelStationInput (`intermediate`);
        // empty cells stay null so a blank column is never read as a 0.000 reading.
        lvlStations: lvlRows.map((r) => ({
          station: r.station,
          bs: r.bs,
          intermediate: r.is,
          fs: r.fs,
          distance: r.distance,
        })),
        // A closing benchmark enables the misclosure + tolerance + adjustment; without
        // one the run is reduced and checked but has nothing to close onto.
        lvlClosingRl: lvlHasClosing ? lvlClosingRl : null,
        lvlAdjust: lvlHasClosing ? lvlAdjust : false,
        lvlPermissibleMm: lvlHasClosing && lvlPermissibleMm > 0 ? lvlPermissibleMm : null,
        lvlLengthUnit: "m",
        standard,
      };
    return {
      module: "atterberg",
      llTrials,
      plTrials,
      naturalSpecimen,
      standard,
    };
  }

  async function run() {
    setLoading(true);
    setRan(false); // reuse the "Computing…" screen on a rerun, like the first run
    setGuided(false); // a fresh run shows the full calculation, not a stale solve
    setSaveState({ kind: "idle" });
    setShowExample(false);
    const payload = buildBody();
    try {
      const res = await fetch("/api/compute", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error(`compute route ${res.status}`);
      const data = await res.json();
      if (data.source === "engine" && data.example) {
        // A real, live computation of the entered inputs.
        setResult(data.example);
        setSource("engine");
        setUnavailable(null);
      } else {
        // The engine could NOT compute these inputs. Do not present anything as
        // the user's result — surface the honest reason and let them rerun or
        // explicitly open a worked example.
        setResult(null);
        setSource(data.source ?? "verified-example");
        setUnavailable(
          (data.unavailable as ComputeUnavailable | null) ?? {
            reason: "unreachable",
            message: "The compute engine couldn't be reached, so your inputs weren't calculated.",
          },
        );
      }
    } catch {
      // Couldn't even reach our own API route.
      setResult(null);
      setSource("verified-example");
      setUnavailable({
        reason: "unreachable",
        message: "Couldn't reach OmniCiv to run this analysis. Check your connection and rerun.",
      });
    } finally {
      setRanBody(payload);
      setLoading(false);
      setRan(true);
    }
  }

  // `rearm` (default) bumps saveAttempt so a cold-start failure mounts a FRESH
  // auto-waking strip. The strip's own auto-retry passes rearm:false so it never
  // remounts itself mid-flight (which would double-fire the save).
  function save(rearm = true) {
    if (!projectSlug || !ranBody || saving) return;
    const body = ranBody;
    if (rearm) setSaveAttempt((n) => n + 1);
    startSaving(async () => {
      // The material link only travels with the save when it still feeds the
      // method that ran (a method change clears it — see the effect above —
      // but a stale link must never be recorded either way).
      const material =
        usedMaterial && methodsForMaterial(usedMaterial).includes(method as MaterialMethodKey)
          ? { slug: usedMaterial.id, name: usedMaterial.name }
          : null;
      const res = await saveAnalysisAction({
        projectSlug,
        body,
        material,
        datasetId: usedDataset?.id ?? null,
      });
      if (res.ok) {
        const name = projects.find((p) => p.id === res.projectSlug)?.name ?? res.projectSlug;
        setSaveState({ kind: "saved", projectSlug: res.projectSlug, projectName: name, analysisSlug: res.slug });
        toast.success("Analysis saved", `${cfg.name} → ${name}`);
      } else {
        const canWake = res.reason === "engine-unavailable";
        setSaveState({ kind: "error", message: res.error, canWake });
        // On a cold start the inline wake strip handles recovery; don't also fire
        // an alarming error toast for the expected "engine's asleep" case.
        if (!canWake) toast.error("Couldn’t save analysis", res.error);
      }
    });
  }

  // Inline "＋ New project": create it and save into it in one server round-trip.
  function saveToNew(newName: string, rearm = true) {
    const trimmed = newName.trim();
    if (!trimmed || !ranBody || saving) return;
    const body = ranBody;
    if (rearm) setSaveAttempt((n) => n + 1);
    startSaving(async () => {
      const material =
        usedMaterial && methodsForMaterial(usedMaterial).includes(method as MaterialMethodKey)
          ? { slug: usedMaterial.id, name: usedMaterial.name }
          : null;
      const res = await saveAnalysisToNewProjectAction({
        name: trimmed,
        body,
        material,
        datasetId: usedDataset?.id ?? null,
      });
      if (res.ok) {
        recordRecentlyCreatedProject(res.projectSlug);
        setSaveState({ kind: "saved", projectSlug: res.projectSlug, projectName: trimmed, analysisSlug: res.slug });
        toast.success("Analysis saved", `${cfg.name} → ${trimmed}`);
      } else {
        const canWake = res.reason === "engine-unavailable";
        setSaveState({ kind: "error", message: res.error, canWake });
        if (!canWake) toast.error("Couldn’t save analysis", res.error);
      }
    });
  }

  // Live tests matching the Method-step search, across every department.
  const q = methodQuery.trim().toLowerCase();
  const methodSearchResults = q
    ? Object.values(METHOD_CONFIGS).filter((c) =>
        [c.name, c.summary, c.moduleKey, c.domainName, c.outputs, c.standard]
          .join(" ")
          .toLowerCase()
          .includes(q),
      )
    : [];

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-6 flex items-center justify-between gap-3">
        <div>
          <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-faint">New analysis</p>
          <h1 className="text-2xl font-semibold tracking-tight">{STEPS[step].title}</h1>
          <p className="mt-1 text-sm text-muted">{STEPS[step].desc}</p>
        </div>
        <Link href="/methods" className="btn btn-ghost h-9" aria-label="Cancel">
          Cancel
        </Link>
      </div>

      {/* Stepper */}
      <ol className="mb-6 flex items-center gap-1.5">
        {STEPS.map((s, i) => {
          const done = i < step;
          const active = i === step;
          return (
            <li key={s.title} className="flex flex-1 items-center gap-1.5">
              <button
                type="button"
                onClick={() => i <= step && setStep(i)}
                disabled={i > step}
                className={[
                  "flex h-10 w-10 shrink-0 items-center justify-center rounded-full border text-sm font-semibold transition-colors",
                  active
                    ? "border-primary bg-primary text-primary-fg"
                    : done
                      ? "border-accent bg-accent-soft text-accent"
                      : "border-border bg-surface text-faint",
                ].join(" ")}
                aria-current={active ? "step" : undefined}
                title={s.title}
              >
                {done ? <Icon name="check" size={16} /> : i + 1}
              </button>
              {i < STEPS.length - 1 ? (
                <span className={`h-px flex-1 ${done ? "bg-accent" : "bg-border"}`} aria-hidden />
              ) : null}
            </li>
          );
        })}
      </ol>

      <div className="card p-5 fade-in">
        {/* Step 1 — Domain (pick a department; those with a live engine are selectable) */}
        {step === 0 && (
          <div className="grid gap-3 sm:grid-cols-2">
            {DOMAINS.map((d) => {
              // "Ready" means the wizard can actually run something here (a
              // module config with input UI). The count shown is live catalog
              // methods — the same number the Methods catalog and the landing
              // page show for this department. The two differ for Geotech:
              // two live methods are modes inside a module (retaining-wall
              // stability in lateral-earth-pressure, consolidation time-rate
              // in consolidation), so the catalog lists 11 live methods
              // while only 9 module configs exist.
              const runnable = (LIVE_BY_DOMAIN[d.key] ?? []).length;
              const ready = runnable > 0;
              const liveCount = METHODS.filter((m) => m.domain === d.key && m.status === "live").length;
              const selected = d.key === selectedDomain;
              return (
                <button
                  key={d.key}
                  type="button"
                  onClick={() => ready && chooseDomain(d.key)}
                  disabled={!ready}
                  aria-pressed={selected}
                  className={[
                    "flex items-center gap-3 rounded-lg border p-4 text-left transition-colors",
                    selected
                      ? "border-primary bg-primary-soft"
                      : ready
                        ? "border-border hover:border-border-strong"
                        : "cursor-not-allowed border-border opacity-55",
                  ].join(" ")}
                >
                  <span
                    className={`grid h-10 w-10 shrink-0 place-items-center rounded-lg ${selected ? "bg-primary text-primary-fg" : "bg-surface-2 text-muted"}`}
                  >
                    <Icon name={d.icon} size={19} />
                  </span>
                  <div className="flex-1">
                    <p className="font-medium">{d.name}</p>
                    <p className="text-xs text-muted">
                      {ready
                        ? `${liveCount} test${liveCount > 1 ? "s" : ""} ready to run`
                        : "Coming soon"}
                    </p>
                  </div>
                  {selected ? <Icon name="check" size={18} className="text-primary" /> : null}
                </button>
              );
            })}
            <p className="sm:col-span-2 flex items-center gap-2 text-xs text-muted">
              <Icon name="beaker" size={14} className="shrink-0 text-faint" />
              Departments with a live compute engine are selectable now; the full roadmap lives in the{" "}
              <Link href="/methods" className="font-medium text-primary hover:underline">
                methods catalog
              </Link>
              .
            </p>
          </div>
        )}

        {/* Step 2 — Method (search any department, or pick within the current one) */}
        {step === 1 && (
          <div className="space-y-4">
            {/* Search across every live test, regardless of department, so a known
                test is found by name instead of drilling into its discipline. */}
            <div className="relative">
              <Icon
                name="search"
                size={16}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-faint"
              />
              <input
                type="search"
                value={methodQuery}
                onChange={(e) => setMethodQuery(e.target.value)}
                placeholder="Search all live tests — name, module or discipline"
                aria-label="Search tests"
                className="h-10 w-full rounded-md border border-border bg-surface pl-9 pr-9 text-sm outline-none focus:border-primary"
              />
              {methodQuery ? (
                <button
                  type="button"
                  onClick={() => setMethodQuery("")}
                  aria-label="Clear search"
                  className="absolute right-2 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-md text-faint hover:bg-surface-2 hover:text-text"
                >
                  <Icon name="x" size={15} />
                </button>
              ) : null}
            </div>

            {methodQuery.trim() ? (
              /* Search mode — flat, cross-department results */
              methodSearchResults.length > 0 ? (
                <div className="space-y-2">
                  <p className="text-xs text-muted">
                    {methodSearchResults.length} live{" "}
                    {methodSearchResults.length === 1 ? "test" : "tests"} match “{methodQuery.trim()}”
                  </p>
                  {methodSearchResults.map((c) => methodButton(c, true))}
                </div>
              ) : (
                <div className="rounded-lg border border-dashed border-border p-6 text-center">
                  <p className="text-sm font-medium">No live test matches “{methodQuery.trim()}”</p>
                  <p className="mt-1 text-xs text-muted">
                    It may be on the roadmap — browse the{" "}
                    <Link href="/methods" className="font-medium text-primary hover:underline">
                      methods catalog
                    </Link>{" "}
                    for every planned test.
                  </p>
                </div>
              )
            ) : (
              /* Browse mode — the selected department's live tests + planned scope */
              <>
                <div className="flex items-center gap-2 text-xs text-muted">
                  <Icon name={cfg.domainIcon} size={15} className="text-faint" />
                  <span>
                    {DOMAINS.find((d) => d.key === selectedDomain)?.name ?? cfg.domainName} · choose a
                    test to run
                  </span>
                </div>

                <div className="space-y-2">
                  {(LIVE_BY_DOMAIN[selectedDomain] ?? []).map((c) => methodButton(c))}
                </div>

                {/* Planned tests in this department — shown for scope (breadth), not yet runnable */}
                {(() => {
                  const planned = METHODS.filter(
                    (m) => m.domain === selectedDomain && m.status === "planned",
                  );
                  if (planned.length === 0) return null;
                  return (
                    <div className="rounded-lg border border-dashed border-border p-4">
                      <p className="mb-2 flex items-center gap-2 text-xs font-medium text-faint">
                        <Icon name="beaker" size={14} />
                        {planned.length} more {planned.length === 1 ? "test" : "tests"} planned in this
                        department
                      </p>
                      <ul className="grid gap-1.5 sm:grid-cols-2">
                        {planned.map((m) => (
                          <li key={m.id} className="flex items-center gap-2 text-xs text-muted">
                            <span className="h-1 w-1 shrink-0 rounded-full bg-faint" aria-hidden />
                            <span className="truncate" title={m.name}>
                              {m.name}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  );
                })()}
              </>
            )}
          </div>
        )}

        {/* Step 3 — Standard (citation shown BEFORE compute) */}
        {step === 2 && (
          <div className="space-y-4">
            <div className="rounded-lg border border-info bg-info-soft/60 p-4">
              <div className="flex items-center gap-2">
                <Icon name="book" size={18} className="text-info" />
                <p className="font-medium text-info">{cfg.standardHeader}</p>
              </div>
              <p className="mono mt-2 text-lg font-semibold">{standard}</p>
              <p className="mt-1 text-sm text-muted">{cfg.standardBlurb}</p>
            </div>
            <p className="text-sm text-muted">{cfg.summary}</p>
            {/* What the engine returns — the worked example's own headline
                results, so the learner sees the payoff before entering data. */}
            {cfg.example.results.filter((r) => r.classification === "result").length > 0 ? (
              <div className="rounded-lg border border-border p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-faint">
                  What this analysis returns
                </p>
                <ul className="mt-2 space-y-1.5">
                  {cfg.example.results
                    .filter((r) => r.classification === "result")
                    .map((r) => (
                      <li key={r.key} className="flex items-baseline gap-2 text-sm">
                        <span
                          className="shrink-0 font-medium"
                          dangerouslySetInnerHTML={{ __html: latexToHtml(r.symbol) }}
                        />
                        <span className="text-muted">{r.label}</span>
                        {r.unit ? <span className="mono text-xs text-faint">({r.unit})</span> : null}
                      </li>
                    ))}
                </ul>
              </div>
            ) : null}
            <p className="mono text-xs text-faint">
              {cfg.moduleKey} v{cfg.version} · {cfg.domainName} · worked example:{" "}
              {cfg.example.steps.length} steps
            </p>
            <p className="flex items-start gap-2 text-xs text-muted">
              <Icon name="shield" size={15} className="mt-px shrink-0 text-accent" />
              You see the basis first. OmniCiv never presents a result without the standard or
              principle that backs it.
            </p>
          </div>
        )}

        {/* Step 4 — Inputs */}
        {/* Typical values, shared by every method: the worked example's own
            input rows, so the user sees what ordinary values look like
            without anything invented — the form's defaults come from the
            same example. Collapsed so it never pushes the form down. */}
        {step === 3 && (
          <div className="mb-4 space-y-2 rounded-lg border border-border bg-surface-2/40 p-3">
            {params.get("try") === "1" ? (
              <p className="text-xs font-medium text-accent">
                Trying the worked example — the inputs start filled. Change any value, then run.
              </p>
            ) : null}
            <details>
              <summary className="cursor-pointer text-xs font-medium text-muted">
                Typical values — from the worked example
              </summary>
              <dl className="mt-2 space-y-1">
                {cfg.example.inputs.map((row) => (
                  <div key={row.label} className="flex flex-wrap justify-between gap-x-3 text-xs">
                    <dt className="text-muted">{row.label}</dt>
                    <dd className="mono text-text">{row.value}</dd>
                  </div>
                ))}
              </dl>
            </details>
          </div>
        )}
        {/* Material picker + prefill notice, shared by every method: the
            picker only appears for methods with material inputs; the notice
            (and the loaded-dataset line) shows whenever a prefill landed. */}
        {step === 3 &&
          (materialCategoriesForMethod(method).length > 0 ||
            prefillNotice ||
            usedDataset ||
            (templates?.length ?? 0) > 0) && (
            <div className="space-y-2 rounded-lg border border-border bg-surface-2/40 p-3">
              {materialCategoriesForMethod(method).length > 0 ? (
                <label className="block">
                  <span className="text-xs font-medium text-faint">
                    Use a material from the library
                  </span>
                  <select
                    value={usedMaterial?.id ?? ""}
                    onChange={(e) => {
                      const slug = e.target.value;
                      if (!slug) {
                        setUsedMaterial(null);
                        return;
                      }
                      const m = materials.find((x) => x.id === slug) ?? null;
                      if (!m) return;
                      const fill = prefillForMethod(m, method);
                      if (fill.filled.length === 0) {
                        setPrefillNotice({
                          tone: "warn",
                          text: `${m.name} carries nothing this method uses.`,
                        });
                        return;
                      }
                      applyMaterialFill(fill);
                      setUsedMaterial(m);
                      setPrefillNotice({ tone: "ok", text: materialFillNote(m.name, fill) });
                    }}
                    className="mono mt-1 h-10 w-full rounded-md border border-border bg-surface px-3 text-sm outline-none focus:border-primary"
                  >
                    <option value="">Choose a material…</option>
                    {materials
                      .filter((m) => materialCategoriesForMethod(method).includes(m.category))
                      .map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name} · {m.category}
                        </option>
                      ))}
                  </select>
                </label>
              ) : null}
              {prefillNotice ? (
                <p
                  className={`text-xs ${prefillNotice.tone === "warn" ? "text-danger" : "text-accent"}`}
                >
                  {prefillNotice.text}
                </p>
              ) : null}
              {templates && templates.length > 0 ? (
                <div>
                  <span className="text-xs font-medium text-faint">
                    Use a saved template for this method
                  </span>
                  <div className="mt-1 flex gap-2">
                    <select
                      value={selectedTemplateId}
                      onChange={(e) => setSelectedTemplateId(e.target.value)}
                      aria-label="Saved template"
                      className="mono h-10 min-w-0 flex-1 rounded-md border border-border bg-surface px-3 text-sm outline-none focus:border-primary"
                    >
                      <option value="">Choose a template…</option>
                      {templates.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      disabled={!selectedTemplateId}
                      onClick={applySelectedTemplate}
                      className="btn btn-primary h-10 shrink-0 px-3 text-xs disabled:opacity-40"
                    >
                      Apply
                    </button>
                    <button
                      type="button"
                      disabled={!selectedTemplateId}
                      onClick={() => {
                        const t = templates.find((x) => x.id === selectedTemplateId) ?? null;
                        if (t) setTemplateDeleteTarget(t);
                      }}
                      aria-label="Delete selected template"
                      className="btn btn-ghost h-10 shrink-0 px-3 text-xs text-danger hover:bg-danger/10 disabled:opacity-40"
                    >
                      <Icon name="x" size={14} />
                    </button>
                  </div>
                </div>
              ) : null}
              {usedDataset ? (
                <p className="text-xs text-muted">
                  Rows loaded from dataset “{usedDataset.name}” — edit any value before running.
                </p>
              ) : null}
            </div>
          )}
        <ConfirmDialog
          open={templateDeleteTarget !== null}
          onClose={() => setTemplateDeleteTarget(null)}
          onConfirm={deleteSelectedTemplate}
          pending={templatePending}
          title={`Delete template “${templateDeleteTarget?.name ?? ""}”?`}
          confirmLabel="Delete template"
          busyLabel="Deleting…"
          description="This permanently removes the saved inputs. Analyses already run from it keep their own saved inputs."
        />

        {step === 3 && method === "triaxial" && (
          <div className="space-y-5">
            {/* Specimen geometry + ring are constant across every stage (one apparatus, reused). */}
            <div className="grid gap-4 sm:grid-cols-3">
              <label className="block">
                <span className="text-xs font-medium text-faint">Initial diameter D₀ (mm)</span>
                <input
                  type="number"
                  step="0.1"
                  value={triaxDiameter}
                  min={1}
                  onChange={(e) => setTriaxDiameter(Number(e.target.value))}
                  className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-faint">Initial length L₀ (mm)</span>
                <input
                  type="number"
                  step="0.1"
                  value={triaxLength}
                  min={1}
                  onChange={(e) => setTriaxLength(Number(e.target.value))}
                  className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-faint">Proving-ring calibration C (N/div)</span>
                <input
                  type="number"
                  step="0.01"
                  value={triaxRing}
                  min={0}
                  onChange={(e) => setTriaxRing(Number(e.target.value))}
                  className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                />
              </label>
            </div>

            <div>
              <p className="mb-2 text-xs font-medium text-faint">
                Specimens (CU) — raw bench readings per stage: cell pressure σ₃ (kPa), the peak proving-ring
                reading R (divisions), the axial deformation ΔL (mm) at failure and the pore pressure u (kPa)
                at failure. The engine derives A₀ = πD₀²/4, εₐ = ΔL/L₀, the corrected area A_c = A₀/(1−εₐ), the
                axial force P = R·C, the deviator q = P/A_c, the principal stresses and the effective stresses
                σ′ = σ − u — then fits BOTH the effective (σ′) and total (σ) Mohr–Coulomb envelopes.
              </p>
              <div className="mb-2">
                <ImportTrials method={method} onImport={importTrials} />
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-xs text-faint">
                      <th className="pb-2 font-medium">#</th>
                      <th className="pb-2 font-medium">Cell σ₃ (kPa)</th>
                      <th className="pb-2 font-medium">Ring R (div)</th>
                      <th className="pb-2 font-medium">ΔL (mm)</th>
                      <th className="pb-2 font-medium">Pore u (kPa)</th>
                      <th className="pb-2" />
                    </tr>
                  </thead>
                  <tbody>
                    {specimens.map((t, i) => (
                      <tr key={i}>
                        <td className="py-1.5 pr-3 text-muted">{i + 1}</td>
                        <td className="py-1.5 pr-3">
                          <input
                            type="number"
                            step="1"
                            value={t.cellPressure}
                            min={0}
                            onChange={(e) => setSpecimen(i, "cellPressure", Number(e.target.value))}
                            className="mono h-9 w-24 rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                          />
                        </td>
                        <td className="py-1.5 pr-3">
                          <input
                            type="number"
                            step="1"
                            value={t.ringReading}
                            min={0}
                            onChange={(e) => setSpecimen(i, "ringReading", Number(e.target.value))}
                            className="mono h-9 w-24 rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                          />
                        </td>
                        <td className="py-1.5 pr-3">
                          <input
                            type="number"
                            step="0.1"
                            value={t.axialDeformation}
                            min={0}
                            onChange={(e) => setSpecimen(i, "axialDeformation", Number(e.target.value))}
                            className="mono h-9 w-24 rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                          />
                        </td>
                        <td className="py-1.5 pr-3">
                          <input
                            type="number"
                            step="1"
                            value={t.porePressure}
                            onChange={(e) => setSpecimen(i, "porePressure", Number(e.target.value))}
                            className="mono h-9 w-24 rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                          />
                        </td>
                        <td className="py-1.5">
                          {specimens.length > 2 ? (
                            <button
                              type="button"
                              onClick={() => setSpecimens((prev) => prev.filter((_, idx) => idx !== i))}
                              aria-label={`Remove specimen ${i + 1}`}
                              className="grid h-8 w-8 place-items-center rounded-md text-faint hover:bg-surface-2 hover:text-danger"
                            >
                              <Icon name="x" size={15} />
                            </button>
                          ) : null}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <button
                type="button"
                onClick={() =>
                  setSpecimens((prev) => [
                    ...prev,
                    { cellPressure: 400, ringReading: 400, axialDeformation: 8, porePressure: 120 },
                  ])
                }
                className="btn btn-soft mt-2 h-9"
              >
                <Icon name="plus" size={15} /> Add specimen
              </button>
            </div>

            {!inputsValid ? (
              <p className="flex items-start gap-2 text-xs text-danger">
                <Icon name="shield" size={15} className="mt-px shrink-0" />
                Enter the specimen diameter, length, ring calibration and at least two stages with a positive
                cell pressure.
              </p>
            ) : (
              <p className="flex items-start gap-2 text-xs text-muted">
                <Icon name="cpu" size={15} className="mt-px shrink-0 text-faint" />
                The area correction, deviator and principal stresses, the effective stresses σ′ = σ − u and
                both least-squares Mohr–Coulomb envelopes (effective φ′, c′ and total φ_cu, c_cu) are all
                computed — and shown step by step — inside the sandboxed engine, not here in the browser.
              </p>
            )}
          </div>
        )}

        {step === 3 && method === "beam" && (
          <div className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="text-xs font-medium text-faint">Span L (m)</span>
                <input
                  type="number"
                  value={span}
                  min={0}
                  onChange={(e) => setSpan(Number(e.target.value))}
                  className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-faint">Full-span uniform load w (kN/m) — 0 for none</span>
                <input
                  type="number"
                  value={udl}
                  min={0}
                  onChange={(e) => setUdl(Number(e.target.value))}
                  className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                />
              </label>
            </div>

            {/* Supports — shape preset + (custom) editor, with a live determinacy read-out */}
            <div>
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-medium text-faint">Supports</p>
                <div className="flex rounded-md border border-border p-0.5 text-xs">
                  {(
                    [
                      ["simple", "Simply supported"],
                      ["cantilever", "Cantilever"],
                      ["custom", "Custom"],
                    ] as [BeamPreset, string][]
                  ).map(([p, lbl]) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => chooseBeamPreset(p)}
                      className={`rounded px-2.5 py-1 font-medium transition-colors ${
                        beamPreset === p ? "bg-primary text-primary-fg" : "text-muted hover:text-text"
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>

              {beamPreset === "simple" ? (
                <p className="text-xs text-muted">
                  Pin at x = 0 and roller at x = L — the classic determinate beam. Reactions are two
                  vertical forces.
                </p>
              ) : beamPreset === "cantilever" ? (
                <p className="text-xs text-muted">
                  Built-in (fixed) at x = 0, free at x = L. The wall carries a vertical reaction and a
                  fixing moment (a third, horizontal, restraint exists in full 2-D).
                </p>
              ) : (
                <div className="space-y-2">
                  <p className="text-xs text-muted">
                    Place supports anywhere on the span (measured from the left end, x = 0). Supports
                    <em> inside</em> the span create overhangs. Pin/roller give one transverse restraint;
                    fixed gives two (vertical + moment; a third, horizontal, restraint exists in full 2-D).
                  </p>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="text-left text-xs text-faint">
                          <th className="pb-2 font-medium">#</th>
                          <th className="pb-2 font-medium">Position x (m)</th>
                          <th className="pb-2 font-medium">Restraint</th>
                          <th className="pb-2" />
                        </tr>
                      </thead>
                      <tbody>
                        {beamSupports.map((s, i) => (
                          <tr key={i}>
                            <td className="py-1.5 pr-3 text-muted">{String.fromCharCode(65 + i)}</td>
                            <td className="py-1.5 pr-3">
                              <input
                                type="number"
                                value={s.position}
                                onChange={(e) => setSupport(i, { position: Number(e.target.value) })}
                                className="mono h-9 w-28 rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                              />
                            </td>
                            <td className="py-1.5 pr-3">
                              <select
                                value={s.kind}
                                onChange={(e) => setSupport(i, { kind: e.target.value as BeamSupportKind })}
                                className="h-9 w-32 rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                              >
                                <option value="pin">Pin (r = 1 transverse)</option>
                                <option value="roller">Roller (r = 1 transverse)</option>
                                <option value="fixed">Fixed (r = 2 transverse — 3 in full 2-D)</option>
                              </select>
                            </td>
                            <td className="py-1.5">
                              <button
                                type="button"
                                onClick={() => setBeamSupports((prev) => prev.filter((_, idx) => idx !== i))}
                                aria-label={`Remove support ${String.fromCharCode(65 + i)}`}
                                className="grid h-8 w-8 place-items-center rounded-md text-faint hover:bg-surface-2 hover:text-danger"
                              >
                                <Icon name="x" size={15} />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setBeamSupports((prev) => [
                        ...prev,
                        { position: Math.round((span / 2) * 10) / 10, kind: "roller" },
                      ])
                    }
                    className="btn btn-soft h-9"
                  >
                    <Icon name="plus" size={15} /> Add support
                  </button>
                  <p className="text-xs text-muted">
                    These are the only support kinds the beam model offers — pin, roller and fixed. A
                    guided roller, an elastic support or a hinge inside the span is not modelled.
                  </p>
                </div>
              )}

              {/* Live determinacy read-out — teaches the equilibrium/DOF idea before running */}
              <p
                className={`mt-2 flex items-start gap-2 text-xs ${
                  beamDet.state === "mechanism"
                    ? "text-danger"
                    : beamDet.state === "indeterminate"
                      ? "text-warning"
                      : "text-accent"
                }`}
              >
                <Icon
                  name={beamDet.state === "determinate" ? "check" : "shield"}
                  size={15}
                  className="mt-px shrink-0"
                />
                {beamDet.state === "mechanism"
                  ? `Mechanism — only r = ${beamDet.r} transverse restraint${beamDet.r === 1 ? "" : "s"} against 2 equilibrium equations. The beam is unstable; add a support or fix an end. In full 2-D a fixed end has a third, horizontal restraint — counted in full (pin 2, roller 1, fixed 3) the restraints are ${beamDetFull.rFull} against the 3 equilibrium equations, still a mechanism.`
                  : beamDet.state === "indeterminate"
                    ? `Statically indeterminate to degree ${beamDet.r - 2} (r = ${beamDet.r} transverse restraints > 2 equilibrium equations) — solved by the compatibility (direct-stiffness) method. Continuous, propped-cantilever and fixed-fixed beams all run. In full 2-D a fixed end has a third, horizontal restraint — counted in full (pin 2, roller 1, fixed 3) the restraints are ${beamDetFull.rFull} against the 3 equilibrium equations, degree ${beamDetFull.rFull} - 3 = ${beamDetFull.degreeFull}.`
                    : `Statically determinate (r = 2 transverse restraints — fixed 2, pin/roller 1 — against the 2 transverse equilibrium equations, ΣF_y = 0 and ΣM = 0). In full 2-D a fixed end has a third, horizontal restraint — counted in full (pin 2, roller 1, fixed 3) the restraints are ${beamDetFull.rFull} against the 3 equilibrium equations, degree ${beamDetFull.rFull} - 3 = ${beamDetFull.degreeFull}${beamDetFull.degreeFull === 0 ? " — still determinate." : beamDetFull.degreeFull > 0 ? " — indeterminate in full 2-D." : " — a mechanism in full 2-D (no horizontal restraint)."}`}
              </p>
              {beamHasInteriorFixed && (
                <p className="mt-1 flex items-start gap-2 text-xs text-warning">
                  <Icon name="shield" size={15} className="mt-px shrink-0" />
                  A fixed support away from the ends is valid, but it clamps the beam (rotation θ = 0
                  there) and splits it into independent spans. The engine solves it and notes this
                  assumption on the result.
                </p>
              )}
            </div>

            {/* Distributed-load bands — partial spans and triangular/trapezoidal intensity */}
            <div>
              <p className="mb-1 text-xs font-medium text-faint">
                Distributed load bands — partial spans &amp; varying intensity
              </p>
              <p className="mb-2 text-xs text-muted">
                Load any interval (e.g. 2–4 m and 6–7 m). Leave <span className="mono">w end</span> blank
                for a uniform patch, or set it for a triangular/trapezoidal load. These add to the
                full-span w above by superposition.
              </p>
              {beamBands.length > 0 && (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-left text-xs text-faint">
                        <th className="pb-2 font-medium">#</th>
                        <th className="pb-2 font-medium">Start (m)</th>
                        <th className="pb-2 font-medium">End (m)</th>
                        <th className="pb-2 font-medium">w start (kN/m)</th>
                        <th className="pb-2 font-medium">w end (kN/m)</th>
                        <th className="pb-2" />
                      </tr>
                    </thead>
                    <tbody>
                      {beamBands.map((b, i) => (
                        <tr key={i}>
                          <td className="py-1.5 pr-3 text-muted">{i + 1}</td>
                          <td className="py-1.5 pr-3">
                            <input
                              type="number"
                              value={b.start}
                              onChange={(e) => setBand(i, "start", Number(e.target.value))}
                              className="mono h-9 w-24 rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                            />
                          </td>
                          <td className="py-1.5 pr-3">
                            <input
                              type="number"
                              value={b.end}
                              onChange={(e) => setBand(i, "end", Number(e.target.value))}
                              className="mono h-9 w-24 rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                            />
                          </td>
                          <td className="py-1.5 pr-3">
                            <input
                              type="number"
                              value={b.wStart}
                              onChange={(e) => setBand(i, "wStart", Number(e.target.value))}
                              className="mono h-9 w-24 rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                            />
                          </td>
                          <td className="py-1.5 pr-3">
                            <input
                              type="number"
                              value={b.wEnd ?? ""}
                              placeholder="uniform"
                              onChange={(e) =>
                                setBand(i, "wEnd", e.target.value === "" ? null : Number(e.target.value))
                              }
                              className="mono h-9 w-24 rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                            />
                          </td>
                          <td className="py-1.5">
                            <button
                              type="button"
                              onClick={() => setBeamBands((prev) => prev.filter((_, idx) => idx !== i))}
                              aria-label={`Remove distributed load ${i + 1}`}
                              className="grid h-8 w-8 place-items-center rounded-md text-faint hover:bg-surface-2 hover:text-danger"
                            >
                              <Icon name="x" size={15} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              <button
                type="button"
                onClick={() =>
                  setBeamBands((prev) => [
                    ...prev,
                    {
                      start: 0,
                      end: Math.round((span / 2) * 10) / 10,
                      wStart: 10,
                      wEnd: null,
                    },
                  ])
                }
                className="btn btn-soft mt-2 h-9"
              >
                <Icon name="plus" size={15} /> Add distributed band
              </button>
            </div>

            <div>
              <p className="mb-2 text-xs font-medium text-faint">Point loads (measured from the left end, x = 0)</p>
              <div className="mb-2">
                <ImportTrials method={method} onImport={importTrials} />
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-xs text-faint">
                      <th className="pb-2 font-medium">#</th>
                      <th className="pb-2 font-medium">Magnitude P (kN)</th>
                      <th className="pb-2 font-medium">Position a (m)</th>
                      <th className="pb-2" />
                    </tr>
                  </thead>
                  <tbody>
                    {loads.map((l, i) => (
                      <tr key={i}>
                        <td className="py-1.5 pr-3 text-muted">{i + 1}</td>
                        <td className="py-1.5 pr-3">
                          <input
                            type="number"
                            value={l.magnitude}
                            onChange={(e) => setLoad(i, "magnitude", Number(e.target.value))}
                            className="mono h-9 w-32 rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                          />
                        </td>
                        <td className="py-1.5 pr-3">
                          <input
                            type="number"
                            value={l.position}
                            onChange={(e) => setLoad(i, "position", Number(e.target.value))}
                            className="mono h-9 w-32 rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                          />
                        </td>
                        <td className="py-1.5">
                          <button
                            type="button"
                            onClick={() => setLoads((prev) => prev.filter((_, idx) => idx !== i))}
                            aria-label={`Remove point load ${i + 1}`}
                            className="grid h-8 w-8 place-items-center rounded-md text-faint hover:bg-surface-2 hover:text-danger"
                          >
                            <Icon name="x" size={15} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <button
                type="button"
                onClick={() => setLoads((prev) => [...prev, { magnitude: 20, position: Math.round((span / 2) * 10) / 10 }])}
                className="btn btn-soft mt-2 h-9"
              >
                <Icon name="plus" size={15} /> Add point load
              </button>
            </div>

            {/* Applied couples — external moments (CCW positive) */}
            <div>
              <p className="mb-2 text-xs font-medium text-faint">
                Applied moments / couples (kN·m, counter-clockwise positive)
              </p>
              {beamMoments.length > 0 && (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-left text-xs text-faint">
                        <th className="pb-2 font-medium">#</th>
                        <th className="pb-2 font-medium">Magnitude M (kN·m)</th>
                        <th className="pb-2 font-medium">Position a (m)</th>
                        <th className="pb-2" />
                      </tr>
                    </thead>
                    <tbody>
                      {beamMoments.map((m, i) => (
                        <tr key={i}>
                          <td className="py-1.5 pr-3 text-muted">{i + 1}</td>
                          <td className="py-1.5 pr-3">
                            <input
                              type="number"
                              value={m.magnitude}
                              onChange={(e) => setMoment(i, "magnitude", Number(e.target.value))}
                              className="mono h-9 w-32 rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                            />
                          </td>
                          <td className="py-1.5 pr-3">
                            <input
                              type="number"
                              value={m.position}
                              onChange={(e) => setMoment(i, "position", Number(e.target.value))}
                              className="mono h-9 w-32 rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                            />
                          </td>
                          <td className="py-1.5">
                            <button
                              type="button"
                              onClick={() => setBeamMoments((prev) => prev.filter((_, idx) => idx !== i))}
                              aria-label={`Remove applied moment ${i + 1}`}
                              className="grid h-8 w-8 place-items-center rounded-md text-faint hover:bg-surface-2 hover:text-danger"
                            >
                              <Icon name="x" size={15} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              <button
                type="button"
                onClick={() =>
                  setBeamMoments((prev) => [
                    ...prev,
                    { magnitude: 10, position: Math.round((span / 2) * 10) / 10 },
                  ])
                }
                className="btn btn-soft mt-2 h-9"
              >
                <Icon name="plus" size={15} /> Add applied moment
              </button>
            </div>

            {/* Section & material — optional; unlocks the deflected shape δ(x) */}
            <div className="rounded-lg border border-border bg-surface-2/40 p-3">
              <label className="flex items-start gap-2.5">
                <input
                  type="checkbox"
                  checked={beamStiffnessOn}
                  onChange={(e) => setBeamStiffnessOn(e.target.checked)}
                  className="mt-0.5 h-4 w-4 shrink-0 accent-primary"
                />
                <span>
                  <span className="text-sm font-medium">Section &amp; material — solve the deflection</span>
                  <span className="mt-0.5 block text-xs text-muted">
                    Optional. Give the flexural rigidity EI (Young&apos;s modulus E and the second moment
                    of area I) and the engine also returns the maximum deflection δ_max and the elastic
                    curve. Leave off for reactions and the BMD alone.
                  </span>
                </span>
              </label>

              {beamStiffnessOn && (
                <div className="mt-3 space-y-3 border-t border-border pt-3">
                  {/* Young's modulus with common presets */}
                  <div>
                    <p className="mb-1 text-xs font-medium text-faint">Young&apos;s modulus E (GPa)</p>
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="number"
                        value={beamE}
                        onChange={(e) => setBeamE(Number(e.target.value))}
                        className="mono h-9 w-28 rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                      />
                      {(
                        [
                          ["Steel", 200],
                          ["Concrete", 33],
                          ["Aluminium", 69],
                          ["Timber", 11],
                        ] as const
                      ).map(([label, val]) => (
                        <button
                          key={label}
                          type="button"
                          onClick={() => setBeamE(val)}
                          className={`h-8 rounded-md border px-2.5 text-xs ${
                            Math.abs(beamE - val) < 1e-9
                              ? "border-primary bg-primary/10 text-primary"
                              : "border-border text-muted hover:bg-surface-2"
                          }`}
                        >
                          {label} · {val}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Second moment of area — from a section, or entered directly */}
                  <div>
                    <p className="mb-1 text-xs font-medium text-faint">Second moment of area I</p>
                    <div className="mb-2 inline-flex rounded-md border border-border p-0.5 text-xs">
                      {(
                        [
                          ["section", "From a section"],
                          ["direct", "Enter I directly"],
                        ] as const
                      ).map(([mode, label]) => (
                        <button
                          key={mode}
                          type="button"
                          onClick={() => setBeamIMode(mode)}
                          className={`h-7 rounded px-2.5 ${
                            beamIMode === mode ? "bg-primary text-primary-fg" : "text-muted hover:bg-surface-2"
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>

                    {beamIMode === "direct" ? (
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          step="any"
                          value={beamSecondMoment}
                          onChange={(e) => setBeamSecondMoment(Number(e.target.value))}
                          className="mono h-9 w-40 rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                        />
                        <span className="text-xs text-muted">m⁴</span>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        <div className="inline-flex rounded-md border border-border p-0.5 text-xs">
                          {(
                            [
                              ["rectangular", "Rectangular b×h"],
                              ["circular", "Circular d"],
                            ] as const
                          ).map(([shape, label]) => (
                            <button
                              key={shape}
                              type="button"
                              onClick={() => setBeamSectionShape(shape)}
                              className={`h-7 rounded px-2.5 ${
                                beamSectionShape === shape
                                  ? "bg-primary text-primary-fg"
                                  : "text-muted hover:bg-surface-2"
                              }`}
                            >
                              {label}
                            </button>
                          ))}
                        </div>
                        <div className="flex flex-wrap items-center gap-3">
                          {beamSectionShape === "rectangular" ? (
                            <>
                              <label className="flex items-center gap-1.5 text-xs text-muted">
                                b
                                <input
                                  type="number"
                                  step="any"
                                  value={beamSecB}
                                  onChange={(e) => setBeamSecB(Number(e.target.value))}
                                  className="mono h-9 w-24 rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                                />
                                m
                              </label>
                              <label className="flex items-center gap-1.5 text-xs text-muted">
                                h
                                <input
                                  type="number"
                                  step="any"
                                  value={beamSecH}
                                  onChange={(e) => setBeamSecH(Number(e.target.value))}
                                  className="mono h-9 w-24 rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                                />
                                m
                              </label>
                            </>
                          ) : (
                            <label className="flex items-center gap-1.5 text-xs text-muted">
                              d
                              <input
                                type="number"
                                step="any"
                                value={beamSecD}
                                onChange={(e) => setBeamSecD(Number(e.target.value))}
                                className="mono h-9 w-24 rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                              />
                              m
                            </label>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Live read-out of the resolved I and EI — every number shows its work */}
                    <p className="mt-2 text-xs text-muted">
                      {beamIMode === "section" &&
                        `${
                          beamSectionShape === "rectangular" ? "I = bh³/12" : "I = πd⁴/64"
                        } = ${beamSecondMomentPreview.toExponential(3)} m⁴ · `}
                      {beamResolvedEI != null
                        ? `EI = ${Math.round(beamResolvedEI).toLocaleString()} kN·m²`
                        : "Enter a positive E and I to resolve EI and solve the deflection."}
                    </p>
                  </div>
                </div>
              )}
            </div>

            {!inputsValid ? (
              <p className="flex items-start gap-2 text-xs text-danger">
                <Icon name="shield" size={15} className="mt-px shrink-0" />
                {beamDet.state === "mechanism"
                  ? "The support arrangement is unstable — fix the determinacy warning above before continuing."
                  : "Give a positive span and at least one load (uniform w, a distributed band, a point load, or an applied moment)."}
              </p>
            ) : (
              <p className="flex items-start gap-2 text-xs text-muted">
                <Icon name="cpu" size={15} className="mt-px shrink-0 text-faint" />
                Every position and unit is validated (0 ≤ x ≤ L) inside the sandboxed engine — the
                reactions, SFD, BMD and points of contraflexure are all solved there, not in the browser.
              </p>
            )}
          </div>
        )}

        {step === 3 && method === "atterberg" && (
          <div className="space-y-5">
            {/* Liquid-limit (Casagrande) trials — raw tin weighings per trial. */}
            <div>
              <p className="mb-2 text-xs font-medium text-faint">
                Liquid-limit trials — Casagrande cup; blow count N and the raw tin weighings. The
                engine derives each water content w = (m_tw − m_td)/(m_td − m_c)·100.
              </p>
              <div className="mb-2">
                <ImportTrials method={method} onImport={importTrials} />
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-xs text-faint">
                      <th className="pb-2 font-medium">Trial</th>
                      <th className="pb-2 font-medium">Blows N</th>
                      <th className="pb-2 font-medium">Empty tin m_c (g)</th>
                      <th className="pb-2 font-medium">Tin + wet m_tw (g)</th>
                      <th className="pb-2 font-medium">Tin + dry m_td (g)</th>
                      <th className="pb-2" />
                    </tr>
                  </thead>
                  <tbody>
                    {llTrials.map((t, i) => (
                      <tr key={i}>
                        <td className="py-1.5 pr-3 text-muted">{i + 1}</td>
                        <td className="py-1.5 pr-3">
                          <input
                            type="number"
                            value={t.blows}
                            min={1}
                            onChange={(e) => setLlTrial(i, "blows", Number(e.target.value))}
                            className="mono h-9 w-24 rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                          />
                        </td>
                        <td className="py-1.5 pr-3">
                          <input
                            type="number"
                            step="0.01"
                            value={t.tinMass}
                            min={0}
                            onChange={(e) => setLlTrial(i, "tinMass", Number(e.target.value))}
                            className="mono h-9 w-28 rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                          />
                        </td>
                        <td className="py-1.5 pr-3">
                          <input
                            type="number"
                            step="0.01"
                            value={t.tinWetMass}
                            min={0}
                            onChange={(e) => setLlTrial(i, "tinWetMass", Number(e.target.value))}
                            className="mono h-9 w-28 rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                          />
                        </td>
                        <td className="py-1.5 pr-3">
                          <input
                            type="number"
                            step="0.01"
                            value={t.tinDryMass}
                            min={0}
                            onChange={(e) => setLlTrial(i, "tinDryMass", Number(e.target.value))}
                            className="mono h-9 w-28 rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                          />
                        </td>
                        <td className="py-1.5">
                          {llTrials.length > 2 ? (
                            <button
                              type="button"
                              onClick={() => setLlTrials((prev) => prev.filter((_, idx) => idx !== i))}
                              aria-label={`Remove LL trial ${i + 1}`}
                              className="grid h-8 w-8 place-items-center rounded-md text-faint hover:bg-surface-2 hover:text-danger"
                            >
                              <Icon name="x" size={15} />
                            </button>
                          ) : null}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <button
                type="button"
                onClick={() =>
                  setLlTrials((prev) => [
                    ...prev,
                    { blows: 25, tinMass: 12, tinWetMass: 39, tinDryMass: 32 },
                  ])
                }
                className="btn btn-soft mt-2 h-9"
              >
                <Icon name="plus" size={15} /> Add LL trial
              </button>
            </div>

            {/* Plastic-limit trials — raw tin weighings per determination. */}
            <div>
              <p className="mb-2 text-xs font-medium text-faint">
                Plastic-limit trials — thread rolling; the same raw tin weighings. The engine derives
                each w and averages them for w_P.
              </p>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-xs text-faint">
                      <th className="pb-2 font-medium">Trial</th>
                      <th className="pb-2 font-medium">Empty tin m_c (g)</th>
                      <th className="pb-2 font-medium">Tin + wet m_tw (g)</th>
                      <th className="pb-2 font-medium">Tin + dry m_td (g)</th>
                      <th className="pb-2" />
                    </tr>
                  </thead>
                  <tbody>
                    {plTrials.map((s, i) => (
                      <tr key={i}>
                        <td className="py-1.5 pr-3 text-muted">{i + 1}</td>
                        <td className="py-1.5 pr-3">
                          <input
                            type="number"
                            step="0.01"
                            value={s.tinMass}
                            min={0}
                            onChange={(e) => setPlTrial(i, "tinMass", Number(e.target.value))}
                            className="mono h-9 w-28 rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                          />
                        </td>
                        <td className="py-1.5 pr-3">
                          <input
                            type="number"
                            step="0.01"
                            value={s.tinWetMass}
                            min={0}
                            onChange={(e) => setPlTrial(i, "tinWetMass", Number(e.target.value))}
                            className="mono h-9 w-28 rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                          />
                        </td>
                        <td className="py-1.5 pr-3">
                          <input
                            type="number"
                            step="0.01"
                            value={s.tinDryMass}
                            min={0}
                            onChange={(e) => setPlTrial(i, "tinDryMass", Number(e.target.value))}
                            className="mono h-9 w-28 rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                          />
                        </td>
                        <td className="py-1.5">
                          {plTrials.length > 1 ? (
                            <button
                              type="button"
                              onClick={() => setPlTrials((prev) => prev.filter((_, idx) => idx !== i))}
                              aria-label={`Remove plastic-limit trial ${i + 1}`}
                              className="grid h-8 w-8 place-items-center rounded-md text-faint hover:bg-surface-2 hover:text-danger"
                            >
                              <Icon name="x" size={15} />
                            </button>
                          ) : null}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <button
                type="button"
                onClick={() =>
                  setPlTrials((prev) => [...prev, { tinMass: 12, tinWetMass: 36, tinDryMass: 32 }])
                }
                className="btn btn-soft mt-2 h-9"
              >
                <Icon name="plus" size={15} /> Add PL trial
              </button>
            </div>

            {/* Optional in-situ moisture tin → natural water content → liquidity index. */}
            <div>
              <div className="mb-2 flex items-center justify-between gap-2">
                <p className="text-xs font-medium text-faint">
                  In-situ moisture tin (optional) — gives the natural water content wₙ and the
                  liquidity index I_L
                </p>
                {naturalSpecimen ? (
                  <button
                    type="button"
                    onClick={() => setNaturalSpecimen(null)}
                    className="flex items-center gap-1 rounded-md px-2 py-1 text-xs text-faint hover:bg-surface-2 hover:text-danger"
                  >
                    <Icon name="x" size={14} /> Remove
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setNaturalSpecimen({ tinMass: 12, tinWetMass: 38, tinDryMass: 32 })}
                    className="btn btn-soft h-8"
                  >
                    <Icon name="plus" size={14} /> Add in-situ tin
                  </button>
                )}
              </div>
              {naturalSpecimen ? (
                <div className="grid gap-4 sm:grid-cols-3">
                  <label className="block">
                    <span className="text-xs font-medium text-faint">Empty tin m_c (g)</span>
                    <input
                      type="number"
                      step="0.01"
                      value={naturalSpecimen.tinMass}
                      min={0}
                      onChange={(e) => setNatural("tinMass", Number(e.target.value))}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium text-faint">Tin + wet m_tw (g)</span>
                    <input
                      type="number"
                      step="0.01"
                      value={naturalSpecimen.tinWetMass}
                      min={0}
                      onChange={(e) => setNatural("tinWetMass", Number(e.target.value))}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium text-faint">Tin + dry m_td (g)</span>
                    <input
                      type="number"
                      step="0.01"
                      value={naturalSpecimen.tinDryMass}
                      min={0}
                      onChange={(e) => setNatural("tinDryMass", Number(e.target.value))}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                  </label>
                </div>
              ) : null}
            </div>

            {!inputsValid ? (
              <p className="flex items-start gap-2 text-xs text-danger">
                <Icon name="shield" size={15} className="mt-px shrink-0" />
                Give at least two liquid-limit trials and one plastic-limit trial.
              </p>
            ) : (
              <p className="flex items-start gap-2 text-xs text-muted">
                <Icon name="cpu" size={15} className="mt-px shrink-0 text-faint" />
                Each water content, the flow-line fit, plasticity index and Casagrande classification
                are computed inside the sandboxed engine — not here in the browser.
              </p>
            )}
          </div>
        )}

        {step === 3 && method === "compaction" && (
          <div className="space-y-5">
            {/* The mould is constant across every point (one mould, reused). */}
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="text-xs font-medium text-faint">Mass of empty mould m₁ (g)</span>
                <input
                  type="number"
                  step="0.1"
                  value={mouldMass}
                  min={0}
                  onChange={(e) => setMouldMass(Number(e.target.value))}
                  className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-faint">Mould volume V (cm³)</span>
                <input
                  type="number"
                  step="1"
                  value={mouldVolume}
                  min={1}
                  onChange={(e) => setMouldVolume(Number(e.target.value))}
                  className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                />
              </label>
            </div>

            {/* Raw weighings per point — the engine derives ρ, w and ρd. */}
            <div>
              <p className="mb-2 text-xs font-medium text-faint">
                Compaction points — raw bench weighings; the engine derives bulk density, water content and dry density
              </p>
              <div className="mb-2">
                <ImportTrials method={method} onImport={importTrials} />
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-xs text-faint">
                      <th className="pb-2 font-medium">Pt</th>
                      <th className="pb-2 font-medium">Mould + wet soil m₂ (g)</th>
                      <th className="pb-2 font-medium">Empty tin m_c (g)</th>
                      <th className="pb-2 font-medium">Tin + wet m_tw (g)</th>
                      <th className="pb-2 font-medium">Tin + dry m_td (g)</th>
                      <th className="pb-2" />
                    </tr>
                  </thead>
                  <tbody>
                    {compTrials.map((t, i) => (
                      <tr key={i}>
                        <td className="py-1.5 pr-3 text-muted">{i + 1}</td>
                        <td className="py-1.5 pr-3">
                          <input
                            type="number"
                            step="0.1"
                            value={t.mouldSoilMass}
                            min={0}
                            onChange={(e) => setCompTrial(i, "mouldSoilMass", Number(e.target.value))}
                            className="mono h-9 w-32 rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                          />
                        </td>
                        <td className="py-1.5 pr-3">
                          <input
                            type="number"
                            step="0.01"
                            value={t.tinMass}
                            min={0}
                            onChange={(e) => setCompTrial(i, "tinMass", Number(e.target.value))}
                            className="mono h-9 w-28 rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                          />
                        </td>
                        <td className="py-1.5 pr-3">
                          <input
                            type="number"
                            step="0.01"
                            value={t.tinWetMass}
                            min={0}
                            onChange={(e) => setCompTrial(i, "tinWetMass", Number(e.target.value))}
                            className="mono h-9 w-28 rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                          />
                        </td>
                        <td className="py-1.5 pr-3">
                          <input
                            type="number"
                            step="0.01"
                            value={t.tinDryMass}
                            min={0}
                            onChange={(e) => setCompTrial(i, "tinDryMass", Number(e.target.value))}
                            className="mono h-9 w-28 rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                          />
                        </td>
                        <td className="py-1.5">
                          {compTrials.length > 3 ? (
                            <button
                              type="button"
                              onClick={() => setCompTrials((prev) => prev.filter((_, idx) => idx !== i))}
                              aria-label={`Remove compaction trial ${i + 1}`}
                              className="grid h-8 w-8 place-items-center rounded-md text-faint hover:bg-surface-2 hover:text-danger"
                            >
                              <Icon name="x" size={15} />
                            </button>
                          ) : null}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <button
                type="button"
                onClick={() =>
                  setCompTrials((prev) => [
                    ...prev,
                    { mouldSoilMass: 3990, tinMass: 20, tinWetMass: 79, tinDryMass: 70 },
                  ])
                }
                className="btn btn-soft mt-2 h-9"
              >
                <Icon name="plus" size={15} /> Add point
              </button>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="text-xs font-medium text-faint">Particle specific gravity Gₛ</span>
                <input
                  type="number"
                  step="0.01"
                  value={specificGravity}
                  min={1}
                  onChange={(e) => setSpecificGravity(Number(e.target.value))}
                  className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-faint">Density of water ρ_w (Mg/m³)</span>
                <input
                  type="number"
                  step="0.001"
                  value={waterDensity}
                  min={0.9}
                  max={1}
                  onChange={(e) => setWaterDensity(Number(e.target.value))}
                  className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                />
              </label>
            </div>

            {!inputsValid ? (
              <p className="flex items-start gap-2 text-xs text-danger">
                <Icon name="shield" size={15} className="mt-px shrink-0" />
                Give at least three compaction points to fit the curve (four or more recommended).
              </p>
            ) : (
              <p className="flex items-start gap-2 text-xs text-muted">
                <Icon name="cpu" size={15} className="mt-px shrink-0 text-faint" />
                The dry-density reduction, curve fit, optimum moisture content and zero-air-voids check
                run inside the sandboxed engine — not here in the browser.
              </p>
            )}
          </div>
        )}

        {step === 3 && method === "particle-size" && (
          <div className="space-y-5">
            {/* Sieve stack */}
            <div>
              <p className="mb-2 text-xs font-medium text-faint">
                Sieve stack — aperture (mm, coarse→fine) and mass retained on each sieve (g)
              </p>
              <div className="mb-2">
                <ImportTrials method={method} onImport={importTrials} />
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-xs text-faint">
                      <th className="pb-2 font-medium">#</th>
                      <th className="pb-2 font-medium">Aperture s (mm)</th>
                      <th className="pb-2 font-medium">Mass retained m (g)</th>
                      <th className="pb-2" />
                    </tr>
                  </thead>
                  <tbody>
                    {sieves.map((t, i) => (
                      <tr key={i}>
                        <td className="py-1.5 pr-3 text-muted">{i + 1}</td>
                        <td className="py-1.5 pr-3">
                          <input
                            type="number"
                            step="0.001"
                            value={t.size}
                            min={0}
                            onChange={(e) => setSieve(i, "size", Number(e.target.value))}
                            className="mono h-9 w-28 rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                          />
                        </td>
                        <td className="py-1.5 pr-3">
                          <input
                            type="number"
                            step="0.1"
                            value={t.retained}
                            min={0}
                            onChange={(e) => setSieve(i, "retained", Number(e.target.value))}
                            className="mono h-9 w-32 rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                          />
                        </td>
                        <td className="py-1.5">
                          {sieves.length > 3 ? (
                            <button
                              type="button"
                              onClick={() => setSieves((prev) => prev.filter((_, idx) => idx !== i))}
                              aria-label={`Remove sieve ${i + 1}`}
                              className="grid h-8 w-8 place-items-center rounded-md text-faint hover:bg-surface-2 hover:text-danger"
                            >
                              <Icon name="x" size={15} />
                            </button>
                          ) : null}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <button
                type="button"
                onClick={() => setSieves((prev) => [...prev, { size: 0.02, retained: 10 }])}
                className="btn btn-soft mt-2 h-9"
              >
                <Icon name="plus" size={15} /> Add sieve
              </button>
            </div>

            {/* Pan (material finer than the finest sieve) */}
            <label className="block max-w-xs">
              <span className="text-xs font-medium text-faint">
                Pan — mass finer than the finest sieve m_pan (g)
              </span>
              <input
                type="number"
                step="0.1"
                value={panMass}
                min={0}
                onChange={(e) => setPanMass(Number(e.target.value))}
                className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
              />
            </label>

            {!inputsValid ? (
              <p className="flex items-start gap-2 text-xs text-danger">
                <Icon name="shield" size={15} className="mt-px shrink-0" />
                Give at least three sieves with a positive aperture.
              </p>
            ) : (
              <p className="flex items-start gap-2 text-xs text-muted">
                <Icon name="cpu" size={15} className="mt-px shrink-0 text-faint" />
                Percent passing, the log-linear D₁₀/D₃₀/D₆₀, the uniformity and curvature coefficients and
                the grading verdict are computed inside the sandboxed engine — not here in the browser.
              </p>
            )}
          </div>
        )}

        {step === 3 && method === "direct-shear" && (
          <div className="space-y-5">
            {/* Box + ring are constant across every specimen (one apparatus, reused). */}
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="text-xs font-medium text-faint">Shear-box side L (mm)</span>
                <input
                  type="number"
                  step="1"
                  value={boxSide}
                  min={1}
                  onChange={(e) => setBoxSide(Number(e.target.value))}
                  className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-faint">Proving-ring calibration C (N/div)</span>
                <input
                  type="number"
                  step="0.01"
                  value={provingRing}
                  min={0}
                  onChange={(e) => setProvingRing(Number(e.target.value))}
                  className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                />
              </label>
            </div>

            <div>
              <p className="mb-2 text-xs font-medium text-faint">
                Specimens — raw bench readings per specimen: the applied normal load N (N) and the peak
                proving-ring reading R (divisions). The engine derives σₙ = N/A, F = R·C and τ = F/A.
              </p>
              <div className="mb-2">
                <ImportTrials method={method} onImport={importTrials} />
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-xs text-faint">
                      <th className="pb-2 font-medium">#</th>
                      <th className="pb-2 font-medium">Normal load N (N)</th>
                      <th className="pb-2 font-medium">Ring reading R (div)</th>
                      <th className="pb-2" />
                    </tr>
                  </thead>
                  <tbody>
                    {shearSpecimens.map((t, i) => (
                      <tr key={i}>
                        <td className="py-1.5 pr-3 text-muted">{i + 1}</td>
                        <td className="py-1.5 pr-3">
                          <input
                            type="number"
                            step="1"
                            value={t.normalLoad}
                            min={0}
                            onChange={(e) => setShear(i, "normalLoad", Number(e.target.value))}
                            className="mono h-9 w-32 rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                          />
                        </td>
                        <td className="py-1.5 pr-3">
                          <input
                            type="number"
                            step="1"
                            value={t.shearRingReading}
                            min={0}
                            onChange={(e) => setShear(i, "shearRingReading", Number(e.target.value))}
                            className="mono h-9 w-32 rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                          />
                        </td>
                        <td className="py-1.5">
                          {shearSpecimens.length > 2 ? (
                            <button
                              type="button"
                              onClick={() =>
                                setShearSpecimens((prev) => prev.filter((_, idx) => idx !== i))
                              }
                              aria-label={`Remove specimen ${i + 1}`}
                              className="grid h-8 w-8 place-items-center rounded-md text-faint hover:bg-surface-2 hover:text-danger"
                            >
                              <Icon name="x" size={15} />
                            </button>
                          ) : null}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <button
                type="button"
                onClick={() =>
                  setShearSpecimens((prev) => [
                    ...prev,
                    { normalLoad: 0, shearRingReading: 0 },
                  ])
                }
                className="btn btn-soft mt-2 h-9"
              >
                <Icon name="plus" size={15} /> Add specimen
              </button>
            </div>

            {!inputsValid ? (
              <p className="flex items-start gap-2 text-xs text-danger">
                <Icon name="shield" size={15} className="mt-px shrink-0" />
                Enter the box side, ring calibration and at least two specimens with a positive normal load and ring reading.
              </p>
            ) : (
              <p className="flex items-start gap-2 text-xs text-muted">
                <Icon name="cpu" size={15} className="mt-px shrink-0 text-faint" />
                The reduction to σₙ = N/A and τ = F/A, the least-squares Mohr–Coulomb envelope
                τ = c + σₙ·tan φ, the angle of shearing resistance φ, the cohesion intercept c and the
                goodness of fit R² are all computed inside the sandboxed engine — not here in the browser.
              </p>
            )}
          </div>
        )}

        {step === 3 && method === "rc-beam-flexure" && (
          <div className="space-y-5">
            {/* Design code */}
            <div>
              <p className="mb-1 text-xs font-medium text-faint">Design code</p>
              <p className="mb-2 text-[0.7rem] leading-relaxed text-faint">
                EC2 uses the λ/η rectangular block with partial factors (f_cd = α_cc·f_ck/γ_c, f_yd = f_yk/γ_s).
                ACI 318 uses the Whitney block (0.85 f′_c over β₁c) and a strength-reduction factor φ.{" "}
                <strong className="font-semibold text-text">BS 8110-1</strong> uses the simplified block
                (0.67f_cu/γ_m over 0.9x, γ_m = 1.50 concrete / 1.05 steel) with the ductility limit x ≤ d/2.
                Under ACI, f_ck is read as f′_c and f_yk as f_y; under BS 8110, f_ck is read as the cube
                strength f_cu and f_yk as f_y.
              </p>
              <div className="inline-flex flex-wrap rounded-md border border-border p-0.5 text-xs">
                {(
                  [
                    ["EC2", "EC2 (BS EN 1992-1-1)"],
                    ["ACI", "ACI 318"],
                    ["BS8110", "BS 8110-1"],
                  ] as const
                ).map(([c, label]) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setRcCode(c)}
                    className={`h-7 rounded px-2.5 ${rcCode === c ? "bg-primary text-primary-fg" : "text-muted hover:bg-surface-2"}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Section shape */}
            <div>
              <p className="mb-1 text-xs font-medium text-faint">Section shape</p>
              <p className="mb-2 text-[0.7rem] leading-relaxed text-faint">
                A rectangular section, or a T/L flanged section (an effective flange b_f × h_f on a web b_w). When
                the compression block stays within the flange the section behaves like a rectangle of width b_f;
                when it reaches the web the engine splits the compression into flange and web parts.
              </p>
              <div className="mb-3 inline-flex flex-wrap rounded-md border border-border p-0.5 text-xs">
                {(
                  [
                    ["rectangular", "Rectangular"],
                    ["T", "T-beam"],
                    ["L", "L-beam"],
                  ] as const
                ).map(([sh, label]) => (
                  <button
                    key={sh}
                    type="button"
                    onClick={() => setRcShape(sh)}
                    className={`h-7 rounded px-2.5 ${rcShape === sh ? "bg-primary text-primary-fg" : "text-muted hover:bg-surface-2"}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <div className="grid gap-4 sm:grid-cols-3">
                {rcShape === "rectangular" ? (
                  <label className="block">
                    <span className="text-xs font-medium text-faint">Width b (mm)</span>
                    <input
                      type="number"
                      step="10"
                      value={rcB}
                      min={0}
                      onChange={(e) => setRcB(Number(e.target.value))}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                  </label>
                ) : (
                  <>
                    <label className="block">
                      <span className="text-xs font-medium text-faint">Flange width b_f (mm)</span>
                      <input
                        type="number"
                        step="10"
                        value={rcBf}
                        min={0}
                        onChange={(e) => setRcBf(Number(e.target.value))}
                        className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-medium text-faint">Flange thickness h_f (mm)</span>
                      <input
                        type="number"
                        step="10"
                        value={rcHf}
                        min={0}
                        onChange={(e) => setRcHf(Number(e.target.value))}
                        className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-medium text-faint">Web width b_w (mm)</span>
                      <input
                        type="number"
                        step="10"
                        value={rcBw}
                        min={0}
                        onChange={(e) => setRcBw(Number(e.target.value))}
                        className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                      />
                    </label>
                  </>
                )}
                <label className="block">
                  <span className="text-xs font-medium text-faint">Effective depth d (mm)</span>
                  <input
                    type="number"
                    step="10"
                    value={rcD}
                    min={0}
                    onChange={(e) => setRcD(Number(e.target.value))}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
              </div>
            </div>

            {/* Solve for */}
            <div>
              <p className="mb-1 text-xs font-medium text-faint">Solve for</p>
              <p className="mb-2 text-[0.7rem] leading-relaxed text-faint">
                <strong className="font-semibold text-text">Moment capacity</strong> (analysis): give the steel,
                read back M_Rd. <strong className="font-semibold text-text">Required steel</strong> (design): give
                the design moment M_Ed, read back the tension steel A_s — and compression steel A_s′ when a
                singly-reinforced section would be over-reinforced.
              </p>
              <div className="mb-3 inline-flex flex-wrap rounded-md border border-border p-0.5 text-xs">
                {(
                  [
                    ["moment", "Moment capacity"],
                    ["steel", "Required steel (design)"],
                  ] as const
                ).map(([mode, label]) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setRcSolveFor(mode)}
                    className={`h-7 rounded px-2.5 ${rcSolveFor === mode ? "bg-primary text-primary-fg" : "text-muted hover:bg-surface-2"}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              {rcSolveFor === "steel" ? (
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block">
                    <span className="text-xs font-medium text-faint">Design moment M_Ed (kN·m)</span>
                    <input
                      type="number"
                      step="10"
                      value={rcMEd}
                      min={0}
                      onChange={(e) => setRcMEd(Number(e.target.value))}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium text-faint">d′ to compression steel (mm, optional)</span>
                    <input
                      type="number"
                      step="5"
                      value={rcDPrime}
                      min={0}
                      onChange={(e) => setRcDPrime(Number(e.target.value))}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                    <span className="mt-1 block text-[0.65rem] leading-snug text-faint">Used only if the section must be doubly-reinforced; 0.1 d assumed if left blank.</span>
                  </label>
                </div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-3">
                  <label className="block">
                    <span className="text-xs font-medium text-faint">Tension steel A_s (mm²)</span>
                    <input
                      type="number"
                      step="10"
                      value={rcAs}
                      min={0}
                      onChange={(e) => setRcAs(Number(e.target.value))}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium text-faint">Compression steel A_s′ (mm², optional)</span>
                    <input
                      type="number"
                      step="10"
                      value={rcAsPrime}
                      min={0}
                      onChange={(e) => setRcAsPrime(Number(e.target.value))}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                  </label>
                  {rcAsPrime > 0 && (
                    <label className="block">
                      <span className="text-xs font-medium text-faint">d′ to compression steel (mm)</span>
                      <input
                        type="number"
                        step="5"
                        value={rcDPrime}
                        min={0}
                        onChange={(e) => setRcDPrime(Number(e.target.value))}
                        className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                      />
                    </label>
                  )}
                </div>
              )}
            </div>

            {/* Material strengths */}
            <div>
              <p className="mb-2 text-xs font-medium text-faint">Material strengths (characteristic)</p>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="text-xs font-medium text-faint">{rcCode === "ACI" ? "Concrete f′_c (MPa)" : rcCode === "BS8110" ? "Concrete f_cu (MPa)" : "Concrete f_ck (MPa)"}</span>
                  <input
                    type="number"
                    step="1"
                    value={rcFck}
                    min={0}
                    onChange={(e) => setRcFck(Number(e.target.value))}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">{rcCode === "ACI" || rcCode === "BS8110" ? "Steel f_y (MPa)" : "Steel f_yk (MPa)"}</span>
                  <input
                    type="number"
                    step="10"
                    value={rcFyk}
                    min={0}
                    onChange={(e) => setRcFyk(Number(e.target.value))}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
              </div>
            </div>

            {!inputsValid ? (
              <p className="flex items-start gap-2 text-xs text-danger">
                <Icon name="shield" size={15} className="mt-px shrink-0" />
                {rcShape === "rectangular"
                  ? "Give a positive width and depth, both material strengths, and "
                  : "Give the flange (b_f × h_f, with h_f < d) and web (b_w ≤ b_f) geometry, the depth, both strengths, and "}
                {rcSolveFor === "steel" ? "a positive design moment M_Ed." : "a positive tension-steel area (and d′ if you give A_s′)."}
              </p>
            ) : (
              <p className="flex items-start gap-2 text-xs text-muted">
                <Icon name="cpu" size={15} className="mt-px shrink-0 text-faint" />
                {rcSolveFor === "steel"
                  ? "The demand ratio, the lever arm, the required tension steel A_s (and compression steel A_s′ when the section must be doubly-reinforced), and a check that the section resists M_Ed"
                  : "The neutral-axis depth x (force equilibrium), the ductility check, the lever arm z and the design moment of resistance M_Rd"}{" "}
                are computed inside the sandboxed engine — not here in the browser.
              </p>
            )}
          </div>
        )}

        {step === 3 && method === "rc-beam-shear" && (
          <div className="space-y-5">
            {/* Design code */}
            <div>
              <p className="mb-1 text-xs font-medium text-faint">Design code</p>
              <p className="mb-2 text-[0.7rem] leading-relaxed text-faint">
                <strong className="font-semibold text-text">EC2</strong> (BS EN 1992-1-1 §6.2) uses the
                variable-strut-inclination truss: the flattest strut (θ = 21.8°, cot θ = 2.5) the web-crushing limit
                V_Rd,max allows, minimising links. <strong className="font-semibold text-text">ACI 318</strong> §22.5
                uses V_n = V_c + V_s with φ = 0.75. <strong className="font-semibold text-text">BS 8110-1</strong>{" "}
                §3.4.5 uses v_c from Table 3.8 plus links from Table 3.7, capped at min(0.8f_cu, 5) N/mm². Under
                ACI, f_ck is read as f′_c and f_ywk as f_yt; under BS 8110, f_ck is read as the cube strength f_cu,
                f_ywk as f_yv (capped at 460), and A_sl is required.
              </p>
              <div className="inline-flex flex-wrap rounded-md border border-border p-0.5 text-xs">
                {(
                  [
                    ["EC2", "EC2 (BS EN 1992-1-1)"],
                    ["ACI", "ACI 318"],
                    ["BS8110", "BS 8110-1"],
                  ] as const
                ).map(([c, label]) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setRsCode(c)}
                    className={`h-7 rounded px-2.5 ${rsCode === c ? "bg-primary text-primary-fg" : "text-muted hover:bg-surface-2"}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Section shape */}
            <div>
              <p className="mb-1 text-xs font-medium text-faint">Section shape</p>
              <p className="mb-2 text-[0.7rem] leading-relaxed text-faint">
                Shear is carried by the web. A rectangular section uses its full width; a T/L flanged section uses
                the web width b_w. Give the effective depth d to the tension steel.
              </p>
              <div className="mb-3 inline-flex flex-wrap rounded-md border border-border p-0.5 text-xs">
                {(
                  [
                    ["rectangular", "Rectangular"],
                    ["T", "T-beam"],
                    ["L", "L-beam"],
                  ] as const
                ).map(([sh, label]) => (
                  <button
                    key={sh}
                    type="button"
                    onClick={() => setRsShape(sh)}
                    className={`h-7 rounded px-2.5 ${rsShape === sh ? "bg-primary text-primary-fg" : "text-muted hover:bg-surface-2"}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="text-xs font-medium text-faint">
                    {rsShape === "rectangular" ? "Web width b_w (mm)" : "Web width b_w (mm)"}
                  </span>
                  <input
                    type="number"
                    step="10"
                    value={rsBw}
                    min={0}
                    onChange={(e) => setRsBw(Number(e.target.value))}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Effective depth d (mm)</span>
                  <input
                    type="number"
                    step="10"
                    value={rsD}
                    min={0}
                    onChange={(e) => setRsD(Number(e.target.value))}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
              </div>
            </div>

            {/* Solve for */}
            <div>
              <p className="mb-1 text-xs font-medium text-faint">Solve for</p>
              <p className="mb-2 text-[0.7rem] leading-relaxed text-faint">
                <strong className="font-semibold text-text">Required links</strong> (design): give the design shear
                V_Ed, read back the link intensity A_sw/s.{" "}
                <strong className="font-semibold text-text">Shear capacity</strong> (analysis): give the links
                (A_sw at spacing s), read back the shear resistance V_Rd.
              </p>
              <div className="mb-3 inline-flex flex-wrap rounded-md border border-border p-0.5 text-xs">
                {(
                  [
                    ["links", "Required links (design)"],
                    ["capacity", "Shear capacity (analysis)"],
                  ] as const
                ).map(([mode, label]) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setRsSolveFor(mode)}
                    className={`h-7 rounded px-2.5 ${rsSolveFor === mode ? "bg-primary text-primary-fg" : "text-muted hover:bg-surface-2"}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              {rsSolveFor === "links" ? (
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block">
                    <span className="text-xs font-medium text-faint">
                      {rsCode === "ACI" ? "Design shear V_u (kN)" : "Design shear V_Ed (kN)"}
                    </span>
                    <input
                      type="number"
                      step="10"
                      value={rsVEd}
                      min={0}
                      onChange={(e) => setRsVEd(Number(e.target.value))}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                  </label>
                </div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block">
                    <span className="text-xs font-medium text-faint">Link area A_sw (mm², per set)</span>
                    <input
                      type="number"
                      step="10"
                      value={rsAsw}
                      min={0}
                      onChange={(e) => setRsAsw(Number(e.target.value))}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                    <span className="mt-1 block text-[0.65rem] leading-snug text-faint">Two legs of an 8 mm link ≈ 100 mm²; of a 10 mm link ≈ 157 mm².</span>
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium text-faint">Link spacing s (mm)</span>
                    <input
                      type="number"
                      step="25"
                      value={rsS}
                      min={0}
                      onChange={(e) => setRsS(Number(e.target.value))}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                  </label>
                </div>
              )}
            </div>

            {/* Material strengths */}
            <div>
              <p className="mb-2 text-xs font-medium text-faint">Material strengths (characteristic)</p>
              <div className="grid gap-4 sm:grid-cols-3">
                <label className="block">
                  <span className="text-xs font-medium text-faint">{rsCode === "ACI" ? "Concrete f′_c (MPa)" : rsCode === "BS8110" ? "Concrete f_cu (MPa)" : "Concrete f_ck (MPa)"}</span>
                  <input
                    type="number"
                    step="1"
                    value={rsFck}
                    min={0}
                    onChange={(e) => setRsFck(Number(e.target.value))}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">{rsCode === "ACI" ? "Stirrup yield f_yt (MPa)" : rsCode === "BS8110" ? "Link yield f_yv (MPa)" : "Link yield f_ywk (MPa)"}</span>
                  <input
                    type="number"
                    step="10"
                    value={rsFywk}
                    min={0}
                    onChange={(e) => setRsFywk(Number(e.target.value))}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                {(rsCode === "EC2" || rsCode === "BS8110") && (
                  <label className="block">
                    <span className="text-xs font-medium text-faint">
                      {rsCode === "BS8110" ? "Longitudinal steel A_sl (mm², required)" : "Longitudinal steel A_sl (mm², optional)"}
                    </span>
                    <input
                      type="number"
                      step="10"
                      value={rsAsl}
                      min={0}
                      onChange={(e) => setRsAsl(Number(e.target.value))}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                    <span className="mt-1 block text-[0.65rem] leading-snug text-faint">
                      {rsCode === "BS8110"
                        ? "Drives v_c (Table 3.8) — a BS 8110 run needs it."
                        : "Drives the concrete-alone check V_Rd,c only; the truss resistance ignores it."}
                    </span>
                  </label>
                )}
                {rsCode === "EC2" && (
                  <label className="block">
                    <span className="text-xs font-medium text-faint">Long-term coefficient α_cc</span>
                    <input
                      type="number"
                      step="0.05"
                      value={healAlphaCc(rsAlphaCc)}
                      min={0}
                      max={1}
                      onChange={(e) => setRsAlphaCc(healAlphaCc(Number(e.target.value)))}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                    <span className="mt-1 block text-[0.65rem] leading-snug text-faint">0.85 is the UK National Annex value (the worked example); EC2 recommends 1.0. Scales f_cd = α_cc·f_ck/γ_c.</span>
                  </label>
                )}
              </div>
            </div>

            {!inputsValid ? (
              <p className="flex items-start gap-2 text-xs text-danger">
                <Icon name="shield" size={15} className="mt-px shrink-0" />
                Give a positive web width b_w, effective depth d, both material strengths, and{" "}
                {rsSolveFor === "links" ? "a positive design shear V_Ed." : "positive links (A_sw at spacing s)."}
                {rsCode === "EC2" ? " α_cc must be between 0 and 1." : ""}
                {rsCode === "BS8110" ? " A_sl (longitudinal steel) is required for BS 8110." : ""}
              </p>
            ) : (
              <p className="flex items-start gap-2 text-xs text-muted">
                <Icon name="cpu" size={15} className="mt-px shrink-0 text-faint" />
                {rsSolveFor === "links"
                  ? rsCode === "ACI"
                    ? "The concrete contribution V_c, the required stirrup shear V_s, the stirrup intensity A_v/s and the minimum-steel check"
                    : rsCode === "BS8110"
                      ? "The concrete shear stress v_c (Table 3.8), the shear band (Table 3.7), the required link intensity A_sw/s and the minimum-link check"
                      : "The lever arm z, the strut angle θ, the web-crushing limit V_Rd,max, the required link intensity A_sw/s and the minimum-link check"
                  : rsCode === "ACI"
                    ? "The concrete contribution V_c, the stirrup contribution V_s and the shear resistance φV_n"
                    : rsCode === "BS8110"
                      ? "The concrete shear contribution V_c, the link contribution V_s and the shear resistance V_Rd"
                      : "The lever arm z, the strut angle θ, the link tie resistance V_Rd,s, the web-crushing limit V_Rd,max and the shear resistance V_Rd"}{" "}
                are computed inside the sandboxed engine — not here in the browser.
              </p>
            )}
          </div>
        )}

        {step === 3 && method === "column-buckling" && (
          <div className="space-y-5">
            {/* Method / design code */}
            <div>
              <p className="mb-1 text-xs font-medium text-faint">Method</p>
              <p className="mb-2 text-[0.7rem] leading-relaxed text-faint">
                <strong className="font-semibold text-text">Euler</strong> is the ideal elastic critical load
                P_cr = π²EI/L_e² — the theoretical ceiling. <strong className="font-semibold text-text">EC3</strong>{" "}
                (BS EN 1993-1-1 §6.3.1) folds imperfections and yielding into a reduction factor χ to give the
                design resistance N_b,Rd. <strong className="font-semibold text-text">AISC 360</strong> §E3 does the
                same via F_cr (inelastic 0.658^… or elastic 0.877 F_e) → φ_c·P_n. The code methods need a yield
                strength.
              </p>
              <div className="inline-flex flex-wrap rounded-md border border-border p-0.5 text-xs">
                {(
                  [
                    ["euler", "Euler (elastic)"],
                    ["ec3", "EC3 §6.3.1"],
                    ["aisc", "AISC 360 §E3"],
                  ] as const
                ).map(([m, label]) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setColMethod(m)}
                    className={`h-7 rounded px-2.5 ${colMethod === m ? "bg-primary text-primary-fg" : "text-muted hover:bg-surface-2"}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Section shape */}
            <div>
              <p className="mb-1 text-xs font-medium text-faint">Section shape</p>
              <p className="mb-2 text-[0.7rem] leading-relaxed text-faint">
                Enter I &amp; A directly (any section), or give the dimensions of a real one — the engine derives
                the second moment of area about the weak axis. A rectangle uses the minor axis I = b·h³/12 (the
                axis that governs); circles use I = πD⁴/64, a tube subtracts the bore.
              </p>
              <div className="mb-3 inline-flex flex-wrap rounded-md border border-border p-0.5 text-xs">
                {(
                  [
                    ["custom", "Custom (I & A)"],
                    ["rectangular", "Rectangular"],
                    ["solid_circular", "Solid circular"],
                    ["hollow_circular", "Hollow (tube)"],
                  ] as const
                ).map(([sh, label]) => (
                  <button
                    key={sh}
                    type="button"
                    onClick={() => setColShape(sh)}
                    className={`h-7 rounded px-2.5 ${colShape === sh ? "bg-primary text-primary-fg" : "text-muted hover:bg-surface-2"}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="text-xs font-medium text-faint">Modulus of elasticity E (GPa)</span>
                  <input
                    type="number"
                    step="1"
                    value={colE}
                    min={0}
                    onChange={(e) => setColE(Number(e.target.value))}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                {colShape === "custom" && (
                  <>
                    <label className="block">
                      <span className="text-xs font-medium text-faint">Second moment of area I (mm⁴)</span>
                      <input
                        type="number"
                        step="1000"
                        value={colI}
                        min={0}
                        onChange={(e) => setColI(Number(e.target.value))}
                        className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-medium text-faint">Cross-sectional area A (mm²)</span>
                      <input
                        type="number"
                        step="100"
                        value={colA}
                        min={0}
                        onChange={(e) => setColA(Number(e.target.value))}
                        className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                      />
                    </label>
                  </>
                )}
                {colShape === "rectangular" && (
                  <>
                    <label className="block">
                      <span className="text-xs font-medium text-faint">Width b (mm)</span>
                      <input
                        type="number"
                        step="5"
                        value={colB}
                        min={0}
                        onChange={(e) => setColB(Number(e.target.value))}
                        className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-medium text-faint">Depth h (mm)</span>
                      <input
                        type="number"
                        step="5"
                        value={colH}
                        min={0}
                        onChange={(e) => setColH(Number(e.target.value))}
                        className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                      />
                    </label>
                  </>
                )}
                {colShape === "solid_circular" && (
                  <label className="block">
                    <span className="text-xs font-medium text-faint">Diameter D (mm)</span>
                    <input
                      type="number"
                      step="1"
                      value={colD}
                      min={0}
                      onChange={(e) => setColD(Number(e.target.value))}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                  </label>
                )}
                {colShape === "hollow_circular" && (
                  <>
                    <label className="block">
                      <span className="text-xs font-medium text-faint">Outer diameter D (mm)</span>
                      <input
                        type="number"
                        step="1"
                        value={colD}
                        min={0}
                        onChange={(e) => setColD(Number(e.target.value))}
                        className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-medium text-faint">Wall thickness t (mm)</span>
                      <input
                        type="number"
                        step="0.5"
                        value={colT}
                        min={0}
                        onChange={(e) => setColT(Number(e.target.value))}
                        className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                      />
                      <span className="mt-1 block text-[0.7rem] leading-relaxed text-faint">
                        Must be less than D/2 so the bore is positive.
                      </span>
                    </label>
                  </>
                )}
              </div>
            </div>

            {/* Solve for */}
            <div>
              <p className="mb-1 text-xs font-medium text-faint">Solve for</p>
              <p className="mb-2 text-[0.7rem] leading-relaxed text-faint">
                <strong className="font-semibold text-text">Capacity</strong>: give the unbraced length, read back
                the buckling load/resistance. <strong className="font-semibold text-text">Maximum length</strong>{" "}
                (design inverse): give a target axial load, read back the longest column that still carries it —
                closed-form for Euler, an iterated solve for the code curves.
              </p>
              <div className="mb-3 inline-flex flex-wrap rounded-md border border-border p-0.5 text-xs">
                {(
                  [
                    ["capacity", "Capacity"],
                    ["max_length", "Maximum length"],
                  ] as const
                ).map(([mode, label]) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setColSolveFor(mode)}
                    className={`h-7 rounded px-2.5 ${colSolveFor === mode ? "bg-primary text-primary-fg" : "text-muted hover:bg-surface-2"}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                {colSolveFor === "capacity" ? (
                  <>
                    <label className="block">
                      <span className="text-xs font-medium text-faint">Unbraced length L (mm)</span>
                      <input
                        type="number"
                        step="100"
                        value={colL}
                        min={0}
                        onChange={(e) => setColL(Number(e.target.value))}
                        className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-medium text-faint">Applied axial load N_Ed (kN, optional)</span>
                      <input
                        type="number"
                        step="10"
                        value={colAxial}
                        min={0}
                        onChange={(e) => setColAxial(Number(e.target.value))}
                        className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                      />
                      <span className="mt-1 block text-[0.7rem] leading-relaxed text-faint">
                        Adds a utilisation check N_Ed / capacity. Leave 0 to skip.
                      </span>
                    </label>
                  </>
                ) : (
                  <label className="block">
                    <span className="text-xs font-medium text-faint">Target axial load (kN)</span>
                    <input
                      type="number"
                      step="10"
                      value={colTarget}
                      min={0}
                      onChange={(e) => setColTarget(Number(e.target.value))}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                    <span className="mt-1 block text-[0.7rem] leading-relaxed text-faint">
                      The longest column that still carries this load is returned as L_max.
                    </span>
                  </label>
                )}
              </div>
            </div>

            {/* End restraint & material */}
            <div>
              <p className="mb-2 text-xs font-medium text-faint">End restraint &amp; material</p>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="text-xs font-medium text-faint">End condition (effective-length K)</span>
                  <select
                    value={colEnd}
                    onChange={(e) => setColEnd(e.target.value)}
                    className="mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  >
                    <option value="pinned_pinned">Pinned–pinned (theoretical K = 1.0)</option>
                    <option value="fixed_fixed">Fixed–fixed (theoretical K = 0.5)</option>
                    <option value="fixed_pinned">Fixed–pinned (theoretical K = 0.7)</option>
                    <option value="fixed_free">Fixed–free cantilever (theoretical K = 2.0)</option>
                  </select>
                  <span className="mt-1 block text-xs text-muted">
                    Theoretical K values (ideal end fixity). For design, use the recommended K in the
                    code you are working to (EC3 / AISC 360) — real fixity is never ideal.
                  </span>
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">
                    {colMethod === "aisc" ? "Yield strength F_y (MPa)" : "Yield strength f_y (MPa)"}
                    {colMethod === "euler" ? ", optional" : ""}
                  </span>
                  <input
                    type="number"
                    step="5"
                    value={colYield}
                    min={0}
                    onChange={(e) => setColYield(Number(e.target.value))}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                  <span className="mt-1 block text-[0.7rem] leading-relaxed text-faint">
                    {colMethod === "euler"
                      ? "Enables the slenderness check λ vs λ₁ = π√(E/f_y) — elastic buckling or squashing. Leave 0 to skip."
                      : "Required: the code reduction (χ or F_cr) folds yielding into the design resistance."}
                  </span>
                </label>
              </div>
            </div>

            {/* EC3 buckling curve & partial factor */}
            {colMethod === "ec3" && (
              <div>
                <p className="mb-2 text-xs font-medium text-faint">EC3 buckling curve &amp; partial factor</p>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block">
                    <span className="text-xs font-medium text-faint">Buckling curve (imperfection α)</span>
                    <select
                      value={colBucklingCurve}
                      onChange={(e) => setColBucklingCurve(e.target.value as "a0" | "a" | "b" | "c" | "d")}
                      className="mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    >
                      <option value="a0">a0 (α = 0.13)</option>
                      <option value="a">a (α = 0.21)</option>
                      <option value="b">b (α = 0.34)</option>
                      <option value="c">c (α = 0.49)</option>
                      <option value="d">d (α = 0.76)</option>
                    </select>
                    <span className="mt-1 block text-[0.7rem] leading-relaxed text-faint">
                      From EN 1993-1-1 Table 6.2 for the section type and buckling axis.
                    </span>
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium text-faint">Partial factor γ_M1</span>
                    <input
                      type="number"
                      step="0.05"
                      value={colGammaM1}
                      min={0}
                      onChange={(e) => setColGammaM1(Number(e.target.value))}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                  </label>
                </div>
              </div>
            )}

            {!inputsValid ? (
              <p className="flex items-start gap-2 text-xs text-danger">
                <Icon name="shield" size={15} className="mt-px shrink-0" />
                {colMethod === "ec3" || colMethod === "aisc"
                  ? "Give a positive E, a valid section, a yield strength, and "
                  : "Give a positive E, a valid section, and "}
                {colSolveFor === "max_length" ? "a target load." : "an unbraced length."}
              </p>
            ) : (
              <p className="flex items-start gap-2 text-xs text-muted">
                <Icon name="cpu" size={15} className="mt-px shrink-0 text-faint" />
                {colMethod === "euler"
                  ? "The effective length L_e = K·L, radius of gyration r = √(I/A), slenderness λ, Euler load P_cr = π²EI/L_e² and critical stress σ_cr"
                  : colMethod === "ec3"
                    ? "The slenderness λ̄, reduction factor χ and design buckling resistance N_b,Rd = χ·A·f_y/γ_M1 — plus the slenderness curve"
                    : "The elastic stress F_e, critical stress F_cr and design strength φ_c·P_n — plus the slenderness curve"}{" "}
                are computed inside the sandboxed engine — not here in the browser.
              </p>
            )}
          </div>
        )}

        {step === 3 && method === "load-combinations" && (
          <div className="space-y-5">
            {/* Design code */}
            <div>
              <p className="mb-1 text-xs font-medium text-faint">Design code</p>
              <p className="mb-2 text-[0.7rem] leading-relaxed text-faint">
                <strong className="font-semibold text-text">EN 1990</strong> combines each variable action as
                leading in turn — ULS Eq. 6.10 (γG = 1.35 unfavourable, 1.0 favourable) plus the SLS
                characteristic, frequent and quasi-permanent sets, with ψ factors from Table A1.1.{" "}
                <strong className="font-semibold text-text">ASCE 7-16</strong> gives the §2.3 LRFD and §2.4 ASD
                sets instead. <strong className="font-semibold text-text">BS 8110-1</strong> Table 2.1 gives ULS
                combinations 1–3 (γ_f 1.4/1.6, 1.4/1.4 and 1.2/1.2/1.2, each with its 1.0G variant) and the SLS
                characteristic combination unfactored — no ψ factors. One effect per run: every case value must be
                the same effect in the same unit.
              </p>
              <div className="inline-flex flex-wrap rounded-md border border-border p-0.5 text-xs">
                {(
                  [
                    ["EC0", "EN 1990 (Eurocode)"],
                    ["ASCE7", "ASCE 7-16 (LRFD + ASD)"],
                    ["BS8110", "BS 8110-1 (Table 2.1)"],
                  ] as const
                ).map(([c, label]) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setLcCode(c)}
                    className={`h-7 rounded px-2.5 ${lcCode === c ? "bg-primary text-primary-fg" : "text-muted hover:bg-surface-2"}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Effect + unit */}
            <div>
              <p className="mb-2 text-xs font-medium text-faint">Effect being combined</p>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="text-xs font-medium text-faint">Effect label</span>
                  <input
                    type="text"
                    value={lcEffectLabel}
                    onChange={(e) => setLcEffectLabel(e.target.value)}
                    placeholder="e.g. Bending moment at midspan"
                    className="mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Effect unit</span>
                  <input
                    type="text"
                    value={lcEffectUnit}
                    onChange={(e) => setLcEffectUnit(e.target.value)}
                    placeholder="e.g. kN·m"
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
              </div>
            </div>

            {/* Imposed-load category (EN 1990 only) */}
            {lcCode === "EC0" && (
              <div>
                <p className="mb-1 text-xs font-medium text-faint">Imposed-load category (EN 1990 Table A1.1)</p>
                <p className="mb-2 text-[0.7rem] leading-relaxed text-faint">
                  Sets the ψ₀/ψ₁/ψ₂ factors for imposed cases: A domestic 0.7/0.5/0.3, B office 0.7/0.5/0.3, C
                  congregation 0.7/0.7/0.6, D shopping 0.7/0.7/0.6, E storage 1.0/0.9/0.8, H roofs 0/0/0. Wind is
                  0.6/0.2/0 and snow 0.5/0.2/0 regardless of category.
                </p>
                <div className="inline-flex flex-wrap rounded-md border border-border p-0.5 text-xs">
                  {(
                    [
                      ["A", "A · Domestic"],
                      ["B", "B · Office"],
                      ["C", "C · Congregation"],
                      ["D", "D · Shopping"],
                      ["E", "E · Storage"],
                      ["H", "H · Roofs"],
                    ] as const
                  ).map(([cat, label]) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setLcCategory(cat)}
                      className={`h-7 rounded px-2.5 ${lcCategory === cat ? "bg-primary text-primary-fg" : "text-muted hover:bg-surface-2"}`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Load cases */}
            <div>
              <p className="mb-1 text-xs font-medium text-faint">Load cases</p>
              <p className="mb-2 text-[0.7rem] leading-relaxed text-faint">
                One characteristic effect per case — all the same effect in the same unit. Type a value in, or
                link it from a saved analysis result: the linked value is the engine&apos;s number, never a
                re-typed copy.{" "}
                {lcCode === "EC0"
                  ? "Rain and seismic cases are not combined under EN 1990 here."
                  : lcCode === "BS8110"
                    ? "Rain and seismic cases are not combined under BS 8110 here; snow and roof live join the imposed load."
                    : ""}
              </p>
              <div className="space-y-3">
                {lcCases.map((c, i) => (
                  <div key={i} className="rounded-md border border-border p-3">
                    <div className="grid gap-3 sm:grid-cols-[1fr_9.5rem_7rem_auto]">
                      <label className="block">
                        <span className="text-xs font-medium text-faint">Case name</span>
                        <input
                          type="text"
                          value={c.name}
                          onChange={(e) =>
                            setLcCases((prev) => prev.map((p, k) => (k === i ? { ...p, name: e.target.value } : p)))
                          }
                          className="mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                        />
                      </label>
                      <label className="block">
                        <span className="text-xs font-medium text-faint">Type</span>
                        <select
                          value={c.type}
                          onChange={(e) =>
                            setLcCases((prev) => prev.map((p, k) => (k === i ? { ...p, type: e.target.value } : p)))
                          }
                          className="mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                        >
                          {LC_TYPES.map((t) => (
                            <option key={t.value} value={t.value}>
                              {t.label}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="block">
                        <span className="text-xs font-medium text-faint">Value ({lcEffectUnit.trim() || "kN"})</span>
                        <input
                          type="number"
                          step="1"
                          value={c.value}
                          onChange={(e) =>
                            setLcCases((prev) =>
                              prev.map((p, k) => (k === i ? { ...p, value: Number(e.target.value), linkLabel: undefined } : p)),
                            )
                          }
                          className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                        />
                      </label>
                      <div className="flex items-end gap-1">
                        <button
                          type="button"
                          className="btn btn-sm"
                          onClick={() => {
                            setLcLinkingIndex(i);
                            void loadLcLinkable();
                          }}
                        >
                          Link result
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm"
                          aria-label={`Remove ${c.name || "case"}`}
                          disabled={lcCases.length <= 1}
                          onClick={() => {
                            setLcCases((prev) => prev.filter((_, k) => k !== i));
                            setLcLinkingIndex((cur) => (cur === i ? null : cur));
                          }}
                        >
                          ×
                        </button>
                      </div>
                    </div>
                    {c.linkLabel && (
                      <p className="mt-2 flex items-center gap-2 text-[0.7rem] text-muted">
                        <Icon name="external" size={13} className="shrink-0 text-faint" />
                        Linked from {c.linkLabel} — editing the value above unlinks it.
                        <button
                          type="button"
                          className="underline"
                          onClick={() =>
                            setLcCases((prev) => prev.map((p, k) => (k === i ? { ...p, linkLabel: undefined } : p)))
                          }
                        >
                          Unlink
                        </button>
                      </p>
                    )}
                    {lcLinkingIndex === i && (
                      <div className="mt-3 rounded-md border border-border bg-surface-2 p-3">
                        <p className="mb-2 flex items-center justify-between text-xs font-medium">
                          Link “{c.name || "case"}” to a saved result
                          <button type="button" className="btn btn-sm" onClick={() => setLcLinkingIndex(null)}>
                            Cancel
                          </button>
                        </p>
                        {lcLinkLoading && <p className="text-xs text-muted">Loading saved analyses…</p>}
                        {lcLinkError && <p className="text-xs text-danger">{lcLinkError}</p>}
                        {!lcLinkLoading && !lcLinkError && (lcLinkable ?? []).length === 0 && (
                          <p className="text-xs text-muted">
                            No saved analyses with results yet — run and save an analysis first, then link its
                            result here.
                          </p>
                        )}
                        {!lcLinkLoading &&
                          !lcLinkError &&
                          (lcLinkable ?? []).map((a) => (
                            <div key={a.id} className="mb-2">
                              <p className="text-[0.7rem] font-medium text-faint">
                                {a.projectName} — {a.name}
                              </p>
                              <div className="mt-1 flex flex-wrap gap-1">
                                {a.results.map((r) => (
                                  <button
                                    key={r.key}
                                    type="button"
                                    className="btn btn-sm"
                                    onClick={() => {
                                      setLcCases((prev) =>
                                        prev.map((p, k) =>
                                          k === i
                                            ? { ...p, value: r.value, linkLabel: `${a.projectName} — ${a.name} · ${r.key}` }
                                            : p,
                                        ),
                                      );
                                      setLcLinkingIndex(null);
                                    }}
                                  >
                                    {r.key}: {r.value} {r.unit ?? ""}
                                  </button>
                                ))}
                              </div>
                            </div>
                          ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
              <button
                type="button"
                className="btn btn-sm mt-3"
                disabled={lcCases.length >= 12}
                onClick={() => setLcCases((prev) => [...prev, { name: `Load case ${prev.length + 1}`, type: "imposed", value: 0 }])}
              >
                + Add load case
              </button>
            </div>

            {!inputsValid ? (
              <p className="flex items-start gap-2 text-xs text-danger">
                <Icon name="shield" size={15} className="mt-px shrink-0" />
                Give the effect a label and unit, at least one named case with a finite value, and unique case
                names
                {lcCode === "EC0"
                  ? " (rain and seismic cases are not combined under EN 1990 here)"
                  : lcCode === "BS8110"
                    ? " (rain and seismic cases are not combined under BS 8110 here)"
                    : ""}.
              </p>
            ) : (
              <p className="flex items-start gap-2 text-xs text-muted">
                <Icon name="cpu" size={15} className="mt-px shrink-0 text-faint" />
                {lcCode === "EC0"
                  ? "The ULS 6.10 combinations (each variable case leading, γG = 1.35 and 1.0) and the SLS characteristic, frequent and quasi-permanent sets"
                  : lcCode === "BS8110"
                    ? "The BS 8110-1 Table 2.1 ULS combinations 1–3 (each with its 1.0G variant) and the unfactored SLS characteristic combination"
                    : "The seven ASCE 7-16 LRFD combinations and the nine ASD combinations"}{" "}
                are computed inside the sandboxed engine — not here in the browser.
              </p>
            )}
          </div>
        )}

        {step === 3 && method === "rc-column" && (
          <div className="space-y-5">
            {/* Design code */}
            <div>
              <p className="mb-1 text-xs font-medium text-faint">Design code</p>
              <p className="mb-2 text-[0.7rem] leading-relaxed text-faint">
                <strong className="font-semibold text-text">EC2</strong> (BS EN 1992-1-1 §6.1) uses the rectangular
                stress block (depth λ·x, stress η·f_cd) with f_cd = α_cc·f_ck/γ_c and f_yd = f_yk/γ_s.{" "}
                <strong className="font-semibold text-text">ACI 318</strong> uses the Whitney block (depth a = β₁·c,
                stress 0.85·f′_c) with the strength-reduction factor φ and the tied-column axial cap.{" "}
                <strong className="font-semibold text-text">BS 8110-1</strong> §3.8.4 uses the simplified block
                (0.67f_cu/γ_m over 0.9x) and reports the §3.8.4.3 eq 38 axial limit alongside the squash load.
                All three build the same N–M interaction envelope by strain compatibility.
              </p>
              <div className="inline-flex flex-wrap rounded-md border border-border p-0.5 text-xs">
                {(
                  [
                    ["EC2", "EC2 (BS EN 1992-1-1)"],
                    ["ACI", "ACI 318"],
                    ["BS8110", "BS 8110-1"],
                  ] as const
                ).map(([c, label]) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setRcolCode(c)}
                    className={`h-7 rounded px-2.5 ${rcolCode === c ? "bg-primary text-primary-fg" : "text-muted hover:bg-surface-2"}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Section shape */}
            <div>
              <p className="mb-1 text-xs font-medium text-faint">Section shape</p>
              <p className="mb-2 text-[0.7rem] leading-relaxed text-faint">
                A <strong className="font-semibold text-text">rectangular</strong> section carries steel on the two
                faces (tension + compression). A <strong className="font-semibold text-text">circular</strong>{" "}
                section spreads a total steel area over n bars equally spaced on a ring — the engine integrates each
                bar&apos;s strain around the perimeter.
              </p>
              <div className="mb-3 inline-flex flex-wrap rounded-md border border-border p-0.5 text-xs">
                {(
                  [
                    ["rectangular", "Rectangular"],
                    ["circular", "Circular"],
                  ] as const
                ).map(([sh, label]) => (
                  <button
                    key={sh}
                    type="button"
                    onClick={() => setRcolShape(sh)}
                    className={`h-7 rounded px-2.5 ${rcolShape === sh ? "bg-primary text-primary-fg" : "text-muted hover:bg-surface-2"}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                {rcolShape === "rectangular" ? (
                  <>
                    <label className="block">
                      <span className="text-xs font-medium text-faint">Width b (mm)</span>
                      <input
                        type="number"
                        step="5"
                        value={rcolB}
                        min={0}
                        onChange={(e) => setRcolB(Number(e.target.value))}
                        className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-medium text-faint">Depth h (mm)</span>
                      <input
                        type="number"
                        step="5"
                        value={rcolH}
                        min={0}
                        onChange={(e) => setRcolH(Number(e.target.value))}
                        className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-medium text-faint">Tension-face steel A_s1 (mm²)</span>
                      <input
                        type="number"
                        step="50"
                        value={rcolAs1}
                        min={0}
                        onChange={(e) => setRcolAs1(Number(e.target.value))}
                        className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-medium text-faint">Compression-face steel A_s2 (mm²)</span>
                      <input
                        type="number"
                        step="50"
                        value={rcolAs2}
                        min={0}
                        onChange={(e) => setRcolAs2(Number(e.target.value))}
                        className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                      />
                      <span className="mt-1 block text-[0.7rem] leading-relaxed text-faint">
                        Set equal to A_s1 for a symmetric column (the usual case).
                      </span>
                    </label>
                  </>
                ) : (
                  <>
                    <label className="block">
                      <span className="text-xs font-medium text-faint">Diameter D (mm)</span>
                      <input
                        type="number"
                        step="5"
                        value={rcolD}
                        min={0}
                        onChange={(e) => setRcolD(Number(e.target.value))}
                        className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-medium text-faint">Number of bars on the ring</span>
                      <input
                        type="number"
                        step="1"
                        value={rcolNBars}
                        min={4}
                        onChange={(e) => setRcolNBars(Number(e.target.value))}
                        className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                      />
                      <span className="mt-1 block text-[0.7rem] leading-relaxed text-faint">
                        At least 4, spaced equally around the perimeter.
                      </span>
                    </label>
                    <label className="block">
                      <span className="text-xs font-medium text-faint">Total steel area A_s,tot (mm²)</span>
                      <input
                        type="number"
                        step="50"
                        value={rcolAsTotal}
                        min={0}
                        onChange={(e) => setRcolAsTotal(Number(e.target.value))}
                        className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                      />
                    </label>
                  </>
                )}
                <label className="block">
                  <span className="text-xs font-medium text-faint">Cover to bar centre (mm)</span>
                  <input
                    type="number"
                    step="5"
                    value={rcolCover}
                    min={0}
                    onChange={(e) => setRcolCover(Number(e.target.value))}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
              </div>
            </div>

            {/* Materials */}
            <div>
              <p className="mb-2 text-xs font-medium text-faint">Materials</p>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="text-xs font-medium text-faint">
                    {rcolCode === "ACI" ? "Concrete strength f′_c (MPa)" : rcolCode === "BS8110" ? "Concrete strength f_cu (MPa)" : "Concrete strength f_ck (MPa)"}
                  </span>
                  <input
                    type="number"
                    step="1"
                    value={rcolFck}
                    min={0}
                    onChange={(e) => setRcolFck(Number(e.target.value))}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">
                    {rcolCode === "ACI" || rcolCode === "BS8110" ? "Steel yield f_y (MPa)" : "Steel yield f_yk (MPa)"}
                  </span>
                  <input
                    type="number"
                    step="10"
                    value={rcolFyk}
                    min={0}
                    onChange={(e) => setRcolFyk(Number(e.target.value))}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
              </div>
            </div>

            {/* Solve for */}
            <div>
              <p className="mb-1 text-xs font-medium text-faint">Solve for</p>
              <p className="mb-2 text-[0.7rem] leading-relaxed text-faint">
                <strong className="font-semibold text-text">Moment capacity</strong>: give the factored axial load
                N_Ed, read back the moment of resistance M_Rd at that load (where it sits on the interaction
                envelope). <strong className="font-semibold text-text">Check a demand</strong>: give a pair (N_Ed,
                M_Ed) and read back the utilisation against the envelope.
              </p>
              <div className="mb-3 inline-flex flex-wrap rounded-md border border-border p-0.5 text-xs">
                {(
                  [
                    ["moment", "Moment capacity"],
                    ["check", "Check a demand"],
                  ] as const
                ).map(([mode, label]) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setRcolSolveFor(mode)}
                    className={`h-7 rounded px-2.5 ${rcolSolveFor === mode ? "bg-primary text-primary-fg" : "text-muted hover:bg-surface-2"}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="text-xs font-medium text-faint">Axial load N_Ed (kN, + compression)</span>
                  <input
                    type="number"
                    step="10"
                    value={rcolNEd}
                    onChange={(e) => setRcolNEd(Number(e.target.value))}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                {rcolSolveFor === "check" && (
                  <label className="block">
                    <span className="text-xs font-medium text-faint">Moment demand M_Ed (kN·m)</span>
                    <input
                      type="number"
                      step="10"
                      value={rcolMEd}
                      min={0}
                      onChange={(e) => setRcolMEd(Number(e.target.value))}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                  </label>
                )}
              </div>
            </div>

            {!inputsValid ? (
              <p className="flex items-start gap-2 text-xs text-danger">
                <Icon name="shield" size={15} className="mt-px shrink-0" />
                Give a valid section (dimensions + steel), positive material strengths, an axial load
                {rcolSolveFor === "check" ? ", and a moment demand." : "."}
              </p>
            ) : (
              <p className="flex items-start gap-2 text-xs text-muted">
                <Icon name="cpu" size={15} className="mt-px shrink-0 text-faint" />
                {rcolSolveFor === "moment"
                  ? "The interaction anchors (squash N₀, balanced point, pure bending M₀, pure tension N_t) and the moment capacity M_Rd at N_Ed — plus the N–M interaction diagram with this column's point marked"
                  : "The interaction envelope and the utilisation of the demand pair (N_Ed, M_Ed) against it — plus the N–M diagram with the demand point marked"}{" "}
                are computed inside the sandboxed engine — not here in the browser.
              </p>
            )}
          </div>
        )}

        {step === 3 && method === "rc-section" && (
          <div className="space-y-5">
            {/* Design code */}
            <div>
              <p className="mb-1 text-xs font-medium text-faint">Design code</p>
              <p className="mb-2 text-[0.7rem] leading-relaxed text-faint">
                One rectangular section, analysed for flexure, shear and axial–moment together under a single
                code — <strong className="font-semibold text-text">EC2</strong> (BS EN 1992-1-1 §6.1/§6.2/§5.8),{" "}
                <strong className="font-semibold text-text">ACI 318</strong>, or{" "}
                <strong className="font-semibold text-text">BS 8110-1</strong> (§3.4.4/§3.4.5/§3.8.4). The engine
                runs the three live RC modules on this section and combines them into one utilisation verdict.
                Short-column N–M envelope only — no slenderness or second-order effects.
              </p>
              <div className="inline-flex flex-wrap rounded-md border border-border p-0.5 text-xs">
                {(
                  [
                    ["EC2", "EC2 (BS EN 1992-1-1)"],
                    ["ACI", "ACI 318"],
                    ["BS8110", "BS 8110-1"],
                  ] as const
                ).map(([c, label]) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setRcSecCode(c)}
                    className={`h-7 rounded px-2.5 ${rcSecCode === c ? "bg-primary text-primary-fg" : "text-muted hover:bg-surface-2"}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Section geometry */}
            <div>
              <p className="mb-2 text-xs font-medium text-faint">Section geometry (rectangular)</p>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="text-xs font-medium text-faint">Width b (mm)</span>
                  <input
                    type="number"
                    step="10"
                    value={rcSecB}
                    min={0}
                    onChange={(e) => setRcSecB(Number(e.target.value))}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Overall depth h (mm)</span>
                  <input
                    type="number"
                    step="10"
                    value={rcSecH}
                    min={0}
                    onChange={(e) => setRcSecH(Number(e.target.value))}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Effective depth d (mm)</span>
                  <input
                    type="number"
                    step="10"
                    value={rcSecD}
                    min={0}
                    onChange={(e) => setRcSecD(Number(e.target.value))}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                  <span className="mt-1 block text-[0.7rem] leading-relaxed text-faint">
                    Depth to the tension-steel centroid — must be less than h.
                  </span>
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Cover to bar centroid (mm)</span>
                  <input
                    type="number"
                    step="5"
                    value={rcSecCover}
                    min={0}
                    onChange={(e) => setRcSecCover(Number(e.target.value))}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                  <span className="mt-1 block text-[0.7rem] leading-relaxed text-faint">
                    Compression steel sits at d′ = cover.
                  </span>
                </label>
              </div>
            </div>

            {/* Reinforcement */}
            <div>
              <p className="mb-2 text-xs font-medium text-faint">Reinforcement</p>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="text-xs font-medium text-faint">Tension steel A_s (mm²)</span>
                  <input
                    type="number"
                    step="10"
                    value={rcSecAs}
                    min={0}
                    onChange={(e) => setRcSecAs(Number(e.target.value))}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Compression steel A_s′ (mm², 0 = singly reinforced)</span>
                  <input
                    type="number"
                    step="10"
                    value={rcSecAs2}
                    min={0}
                    onChange={(e) => setRcSecAs2(Number(e.target.value))}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                  <span className="mt-1 block text-[0.7rem] leading-relaxed text-faint">
                    When given, must be less than A_s — the flexure part needs tension steel to exceed compression
                    steel.
                  </span>
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Link area per set A_sw (mm², all legs)</span>
                  <input
                    type="number"
                    step="1"
                    value={rcSecAsw}
                    min={0}
                    onChange={(e) => setRcSecAsw(Number(e.target.value))}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                  <span className="mt-1 block text-[0.7rem] leading-relaxed text-faint">
                    Required: the shear part cannot run in capacity mode without links (e.g. 2-leg R10 = 157 mm²).
                  </span>
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Link spacing s (mm)</span>
                  <input
                    type="number"
                    step="5"
                    value={rcSecS}
                    min={0}
                    onChange={(e) => setRcSecS(Number(e.target.value))}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
              </div>
            </div>

            {/* Materials */}
            <div>
              <p className="mb-2 text-xs font-medium text-faint">Materials</p>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="text-xs font-medium text-faint">
                    Concrete strength {rcSecCode === "ACI" ? "f′_c" : rcSecCode === "BS8110" ? "f_cu" : "f_ck"} (MPa)
                  </span>
                  <input
                    type="number"
                    step="5"
                    value={rcSecFck}
                    min={0}
                    onChange={(e) => setRcSecFck(Number(e.target.value))}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">
                    Steel yield {rcSecCode === "ACI" || rcSecCode === "BS8110" ? "f_y" : "f_yk"} (MPa)
                  </span>
                  <input
                    type="number"
                    step="5"
                    value={rcSecFyk}
                    min={0}
                    onChange={(e) => setRcSecFyk(Number(e.target.value))}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                  <span className="mt-1 block text-[0.7rem] leading-relaxed text-faint">
                    One yield strength for longitudinal and link steel.
                  </span>
                </label>
              </div>
            </div>

            {/* Demands */}
            <div>
              <p className="mb-1 text-xs font-medium text-faint">Factored demands (0 = not checked)</p>
              <p className="mb-2 text-[0.7rem] leading-relaxed text-faint">
                Already-factored design values — this module does not apply load factors (that is the load
                combinations method&apos;s job). Each demand over its capacity gives a utilisation; the largest
                governs the verdict.
              </p>
              <div className="grid gap-4 sm:grid-cols-3">
                <label className="block">
                  <span className="text-xs font-medium text-faint">Axial load N_Ed (kN, + compression)</span>
                  <input
                    type="number"
                    step="10"
                    value={rcSecNEd}
                    onChange={(e) => setRcSecNEd(Number(e.target.value))}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Moment M_Ed (kN·m)</span>
                  <input
                    type="number"
                    step="10"
                    value={rcSecMEd}
                    min={0}
                    onChange={(e) => setRcSecMEd(Number(e.target.value))}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Shear V_Ed (kN)</span>
                  <input
                    type="number"
                    step="10"
                    value={rcSecVEd}
                    min={0}
                    onChange={(e) => setRcSecVEd(Number(e.target.value))}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
              </div>
            </div>

            {!inputsValid ? (
              <p className="flex items-start gap-2 text-xs text-danger">
                <Icon name="shield" size={15} className="mt-px shrink-0" />
                Give a valid rectangular section (b, h, d &lt; h, cover &lt; h/2), tension steel, links (A_sw
                and spacing), and positive material strengths.
              </p>
            ) : (
              <p className="flex items-start gap-2 text-xs text-muted">
                <Icon name="cpu" size={15} className="mt-px shrink-0 text-faint" />
                The flexural capacity M_Rd, shear resistance V_Rd, N–M capacity at N_Ed, and the combined
                utilisation verdict are computed inside the sandboxed engine — not here in the browser.
              </p>
            )}
          </div>
        )}

        {step === 3 && method === "bearing-capacity" && (
          <div className="space-y-5">
            {/* Method */}
            <div>
              <p className="mb-1 text-xs font-medium text-faint">Method</p>
              <p className="mb-2 text-[0.7rem] leading-relaxed text-faint">
                <strong className="font-semibold text-text">Terzaghi</strong> (1943) — the original theory, with
                empirical shape constants and no depth or inclination factors.{" "}
                <strong className="font-semibold text-text">Meyerhof</strong> (1963) — the general-purpose
                working-stress method with shape, depth and inclination factors.{" "}
                <strong className="font-semibold text-text">Eurocode 7</strong> (BS EN 1997-1 Annex D) applies partial
                factors to the ground strength (γ_φ on tanφ′, γ_c on c′, γ_cu on c_u) and returns a design resistance
                q_Rd.
              </p>
              <div className="inline-flex flex-wrap rounded-md border border-border p-0.5 text-xs">
                {(
                  [
                    ["terzaghi", "Terzaghi (1943)"],
                    ["meyerhof", "Meyerhof (1963)"],
                    ["ec7", "Eurocode 7"],
                  ] as const
                ).map(([m, label]) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setBcMethod(m)}
                    className={`h-7 rounded px-2.5 ${bcMethod === m ? "bg-primary text-primary-fg" : "text-muted hover:bg-surface-2"}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Footing shape */}
            <div>
              <p className="mb-1 text-xs font-medium text-faint">Footing shape</p>
              <p className="mb-2 text-[0.7rem] leading-relaxed text-faint">
                A <strong className="font-semibold text-text">strip</strong> footing is a long wall footing (results per
                metre run); a <strong className="font-semibold text-text">square</strong> is B×B; a{" "}
                <strong className="font-semibold text-text">circular</strong> footing is set by its diameter B; a{" "}
                <strong className="font-semibold text-text">rectangular</strong> footing is B×L (B the lesser side). The
                shape factors adjust each term of the bearing-capacity equation.
              </p>
              <div className="inline-flex flex-wrap rounded-md border border-border p-0.5 text-xs">
                {(
                  [
                    ["strip", "Strip"],
                    ["square", "Square"],
                    ["circular", "Circular"],
                    ["rectangular", "Rectangular"],
                  ] as const
                ).map(([sh, label]) => (
                  <button
                    key={sh}
                    type="button"
                    onClick={() => setBcShape(sh)}
                    className={`h-7 rounded px-2.5 ${bcShape === sh ? "bg-primary text-primary-fg" : "text-muted hover:bg-surface-2"}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Drainage */}
            <div>
              <p className="mb-1 text-xs font-medium text-faint">Drainage condition</p>
              <p className="mb-2 text-[0.7rem] leading-relaxed text-faint">
                <strong className="font-semibold text-text">Drained</strong> uses effective-stress parameters (c′, φ′) —
                the full three-term sum, for the long-term capacity in sands or drained clays.{" "}
                <strong className="font-semibold text-text">Undrained</strong> is total-stress with φ = 0 (so N_c = 5.14,
                N_q = 1, N_γ = 0) — the short-term capacity of a saturated clay from its undrained strength c_u.
              </p>
              <div className="inline-flex flex-wrap rounded-md border border-border p-0.5 text-xs">
                {(
                  [
                    ["drained", "Drained (c′, φ′)"],
                    ["undrained", "Undrained (φ = 0)"],
                  ] as const
                ).map(([d, label]) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setBcDrainage(d)}
                    className={`h-7 rounded px-2.5 ${bcDrainage === d ? "bg-primary text-primary-fg" : "text-muted hover:bg-surface-2"}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Solve for + the geometry / load that depends on it */}
            <div>
              <p className="mb-1 text-xs font-medium text-faint">Solve for</p>
              <p className="mb-2 text-[0.7rem] leading-relaxed text-faint">
                <strong className="font-semibold text-text">Bearing capacity</strong>: give the footing size and read
                back the ultimate, net-ultimate and allowable bearing capacities and the allowable load.{" "}
                <strong className="font-semibold text-text">Footing size</strong>: give a required load Q and find the
                least width B (or diameter) that carries it at the chosen safety — the engine iterates because the
                self-weight term grows with B.
              </p>
              <div className="mb-3 inline-flex flex-wrap rounded-md border border-border p-0.5 text-xs">
                {(
                  [
                    ["capacity", "Bearing capacity"],
                    ["footing_size", "Footing size"],
                  ] as const
                ).map(([mode, label]) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setBcSolveFor(mode)}
                    className={`h-7 rounded px-2.5 ${bcSolveFor === mode ? "bg-primary text-primary-fg" : "text-muted hover:bg-surface-2"}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                {bcSolveFor === "capacity" ? (
                  <>
                    <label className="block">
                      <span className="text-xs font-medium text-faint">
                        {bcShape === "circular" ? "Diameter B (m)" : "Width B (m)"}
                      </span>
                      <input
                        type="number"
                        step="0.1"
                        value={bcB}
                        min={0}
                        onChange={(e) => setBcB(Number(e.target.value))}
                        className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                      />
                    </label>
                    {bcShape === "rectangular" && (
                      <label className="block">
                        <span className="text-xs font-medium text-faint">Length L (m)</span>
                        <input
                          type="number"
                          step="0.1"
                          value={bcL}
                          min={0}
                          onChange={(e) => setBcL(Number(e.target.value))}
                          className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                        />
                        <span className="mt-1 block text-[0.7rem] leading-relaxed text-faint">
                          Must be ≥ B (B is the least dimension).
                        </span>
                      </label>
                    )}
                    <label className="block">
                      <span className="text-xs font-medium text-faint">
                        Applied load Q ({bcShape === "strip" ? "kN/m" : "kN"}), optional
                      </span>
                      <input
                        type="number"
                        step="10"
                        value={bcQ}
                        min={0}
                        onChange={(e) => setBcQ(Number(e.target.value))}
                        className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                      />
                      <span className="mt-1 block text-[0.7rem] leading-relaxed text-faint">
                        Give a service load to also report the factor of safety it mobilises; leave 0 to skip.
                      </span>
                    </label>
                  </>
                ) : (
                  <>
                    <label className="block">
                      <span className="text-xs font-medium text-faint">
                        Required load Q ({bcShape === "strip" ? "kN/m" : "kN"})
                      </span>
                      <input
                        type="number"
                        step="10"
                        value={bcQ}
                        min={0}
                        onChange={(e) => setBcQ(Number(e.target.value))}
                        className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                      />
                    </label>
                    {bcShape === "rectangular" && (
                      <label className="block">
                        <span className="text-xs font-medium text-faint">Aspect ratio L/B</span>
                        <input
                          type="number"
                          step="0.1"
                          value={bcLBRatio}
                          min={1}
                          onChange={(e) => setBcLBRatio(Number(e.target.value))}
                          className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                        />
                        <span className="mt-1 block text-[0.7rem] leading-relaxed text-faint">
                          Held constant while sizing; the engine returns both B and L.
                        </span>
                      </label>
                    )}
                  </>
                )}
              </div>
            </div>

            {/* Soil & founding depth */}
            <div>
              <p className="mb-2 text-xs font-medium text-faint">Soil &amp; founding depth</p>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="text-xs font-medium text-faint">Founding depth D_f (m)</span>
                  <input
                    type="number"
                    step="0.1"
                    value={bcDf}
                    min={0}
                    onChange={(e) => setBcDf(Number(e.target.value))}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                  <span className="mt-1 block text-[0.7rem] leading-relaxed text-faint">
                    Base below ground level; sets the surcharge q = γ·D_f.
                  </span>
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Unit weight γ (kN/m³)</span>
                  <input
                    type="number"
                    step="0.5"
                    value={bcGamma}
                    min={0}
                    onChange={(e) => setBcGamma(Number(e.target.value))}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">
                    {bcDrainage === "undrained" ? "Undrained strength c_u (kPa)" : "Cohesion c′ (kPa)"}
                  </span>
                  <input
                    type="number"
                    step="5"
                    value={bcC}
                    min={0}
                    onChange={(e) => setBcC(Number(e.target.value))}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                {bcDrainage !== "undrained" && (
                  <label className="block">
                    <span className="text-xs font-medium text-faint">Friction angle φ′ (°)</span>
                    <input
                      type="number"
                      step="1"
                      value={bcPhi}
                      min={0}
                      max={50}
                      onChange={(e) => setBcPhi(Number(e.target.value))}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                  </label>
                )}
              </div>
            </div>

            {/* Water table (optional) */}
            <div>
              <p className="mb-1 text-xs font-medium text-faint">Water table (optional)</p>
              <p className="mb-2 text-[0.7rem] leading-relaxed text-faint">
                Depth of the water table below ground level. Leave it negative if the table is deep (no effect). Below
                it the soil is buoyant (γ′ = γ_sat − γ_w), which lowers the self-weight and surcharge terms.
              </p>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="text-xs font-medium text-faint">Water-table depth d_w (m); &lt; 0 = deep</span>
                  <input
                    type="number"
                    step="0.5"
                    value={bcWaterTableDepth}
                    onChange={(e) => setBcWaterTableDepth(Number(e.target.value))}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                {bcWaterTableDepth >= 0 && (
                  <label className="block">
                    <span className="text-xs font-medium text-faint">Saturated unit weight γ_sat (kN/m³)</span>
                    <input
                      type="number"
                      step="0.5"
                      value={bcGammaSat}
                      min={0}
                      onChange={(e) => setBcGammaSat(Number(e.target.value))}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                  </label>
                )}
              </div>
            </div>

            {/* Safety / partial factors + load inclination */}
            <div>
              <p className="mb-1 text-xs font-medium text-faint">
                {bcMethod === "ec7" ? "Partial factors (Eurocode 7)" : "Factor of safety"}
              </p>
              <p className="mb-2 text-[0.7rem] leading-relaxed text-faint">
                {bcMethod === "ec7"
                  ? "EC7 divides the ground strength by these partial factors to obtain the design resistance q_Rd (recommended γ_φ = γ_c = 1.25, γ_cu = 1.4)."
                  : "The allowable bearing capacity is the ultimate divided by this global factor of safety (typically 2.5–3 for shallow foundations)."}
              </p>
              <div className="grid gap-4 sm:grid-cols-3">
                {bcMethod === "ec7" ? (
                  <>
                    <label className="block">
                      <span className="text-xs font-medium text-faint">γ_φ (on tanφ′)</span>
                      <input
                        type="number"
                        step="0.05"
                        value={bcGammaPhi}
                        min={1}
                        onChange={(e) => setBcGammaPhi(Number(e.target.value))}
                        className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-medium text-faint">γ_c (on c′)</span>
                      <input
                        type="number"
                        step="0.05"
                        value={bcGammaC}
                        min={1}
                        onChange={(e) => setBcGammaC(Number(e.target.value))}
                        className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-medium text-faint">γ_cu (on c_u)</span>
                      <input
                        type="number"
                        step="0.05"
                        value={bcGammaCu}
                        min={1}
                        onChange={(e) => setBcGammaCu(Number(e.target.value))}
                        className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                      />
                    </label>
                  </>
                ) : (
                  <label className="block">
                    <span className="text-xs font-medium text-faint">Factor of safety</span>
                    <input
                      type="number"
                      step="0.5"
                      value={bcFS}
                      min={1}
                      onChange={(e) => setBcFS(Number(e.target.value))}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                  </label>
                )}
                <label className="block">
                  <span className="text-xs font-medium text-faint">Load inclination α (°), optional</span>
                  <input
                    type="number"
                    step="1"
                    value={bcAlpha}
                    min={0}
                    max={89}
                    onChange={(e) => setBcAlpha(Number(e.target.value))}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                  <span className="mt-1 block text-[0.7rem] leading-relaxed text-faint">
                    From vertical; 0 = vertical load. Reduces capacity via the inclination factors.
                  </span>
                </label>
              </div>
            </div>

            {!inputsValid ? (
              <p className="flex items-start gap-2 text-xs text-danger">
                <Icon name="shield" size={15} className="mt-px shrink-0" />
                Give a positive unit weight γ and a strength meaningful for the drainage (c_u &gt; 0 for undrained; c′
                and/or φ′ &gt; 0 for drained), plus{" "}
                {bcSolveFor === "capacity"
                  ? `the footing ${bcShape === "circular" ? "diameter" : "width"} B${bcShape === "rectangular" ? " and length L (≥ B)" : ""}.`
                  : `the required load Q${bcShape === "rectangular" ? " and an aspect ratio L/B (≥ 1)" : ""}.`}
              </p>
            ) : (
              <p className="flex items-start gap-2 text-xs text-muted">
                <Icon name="cpu" size={15} className="mt-px shrink-0 text-faint" />
                {bcSolveFor === "capacity"
                  ? `The bearing-capacity factors N_c, N_q, N_γ, ${bcMethod === "ec7" ? "the design bearing resistance q_Rd (and the allowable load)" : "the ultimate, net-ultimate and allowable bearing capacities and the allowable load"}`
                  : `The least footing ${bcShape === "circular" ? "diameter" : "width"} B that carries the load, with the bearing-capacity factors and ${bcMethod === "ec7" ? "the design resistance q_Rd" : "the mobilised capacity"} at that size`}
                , plus q_ult swept against footing width with the three-term (cohesion / surcharge / self-weight) split —
                all computed inside the sandboxed engine, not here in the browser.
              </p>
            )}
          </div>
        )}

        {step === 3 && method === "lateral-earth-pressure" && (
          <div className="space-y-5">
            {/* Method */}
            <div>
              <p className="mb-1 text-xs font-medium text-faint">Method</p>
              <p className="mb-2 text-[0.7rem] leading-relaxed text-faint">
                <strong className="font-semibold text-text">Rankine</strong> (1857) — a smooth vertical wall and a plane
                failure surface; the thrust acts parallel to the backfill surface.{" "}
                <strong className="font-semibold text-text">Coulomb</strong> (1776) — admits wall friction δ and a
                battered back face, giving a thrust inclined at δ with horizontal and vertical components.
              </p>
              <div className="inline-flex flex-wrap rounded-md border border-border p-0.5 text-xs">
                {(
                  [
                    ["rankine", "Rankine (1857)"],
                    ["coulomb", "Coulomb (1776)"],
                  ] as const
                ).map(([m, label]) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setLepMethod(m)}
                    className={`h-7 rounded px-2.5 ${lepMethod === m ? "bg-primary text-primary-fg" : "text-muted hover:bg-surface-2"}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Wall state */}
            <div>
              <p className="mb-1 text-xs font-medium text-faint">Wall state</p>
              <p className="mb-2 text-[0.7rem] leading-relaxed text-faint">
                <strong className="font-semibold text-text">Active</strong> — the wall yields away from the fill and the
                soil mobilises its least push (K_a).{" "}
                <strong className="font-semibold text-text">Passive</strong> — the wall is driven into the soil, which
                resists at its greatest (K_p), the state of the toe.{" "}
                <strong className="font-semibold text-text">At-rest</strong> — a rigid, unyielding wall (K₀, from Jaky or
                given directly).
              </p>
              <div className="inline-flex flex-wrap rounded-md border border-border p-0.5 text-xs">
                {(
                  [
                    ["active", "Active"],
                    ["passive", "Passive"],
                    ["at_rest", "At-rest (K₀)"],
                  ] as const
                ).map(([cnd, label]) => (
                  <button
                    key={cnd}
                    type="button"
                    onClick={() => setLepCondition(cnd)}
                    className={`h-7 rounded px-2.5 ${lepCondition === cnd ? "bg-primary text-primary-fg" : "text-muted hover:bg-surface-2"}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Solve for */}
            <div>
              <p className="mb-1 text-xs font-medium text-faint">Solve for</p>
              <p className="mb-2 text-[0.7rem] leading-relaxed text-faint">
                <strong className="font-semibold text-text">Earth thrust</strong>: the resultant thrust on the wall and
                its line of action, with the pressure profile (and any active tension crack).{" "}
                <strong className="font-semibold text-text">Wall stability</strong>: also check a gravity wall against
                overturning, sliding and base bearing — give the wall block below.
              </p>
              <div className="inline-flex flex-wrap rounded-md border border-border p-0.5 text-xs">
                {(
                  [
                    ["thrust", "Earth thrust"],
                    ["wall_stability", "Wall stability"],
                  ] as const
                ).map(([mode, label]) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setLepSolveFor(mode)}
                    className={`h-7 rounded px-2.5 ${lepSolveFor === mode ? "bg-primary text-primary-fg" : "text-muted hover:bg-surface-2"}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Wall & backfill */}
            <div>
              <p className="mb-2 text-xs font-medium text-faint">Wall &amp; backfill</p>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="text-xs font-medium text-faint">Retained height H (m)</span>
                  <input
                    type="number"
                    step="0.5"
                    value={lepH}
                    min={0}
                    onChange={(e) => setLepH(Number(e.target.value))}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Backfill unit weight γ (kN/m³)</span>
                  <input
                    type="number"
                    step="0.5"
                    value={lepGamma}
                    min={0}
                    onChange={(e) => setLepGamma(Number(e.target.value))}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                {(lepCondition !== "at_rest" || lepK0 <= 0) && (
                  <label className="block">
                    <span className="text-xs font-medium text-faint">Friction angle φ′ (°)</span>
                    <input
                      type="number"
                      step="1"
                      value={lepPhi}
                      min={0}
                      max={50}
                      onChange={(e) => setLepPhi(Number(e.target.value))}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                  </label>
                )}
                <label className="block">
                  <span className="text-xs font-medium text-faint">Cohesion c′ (kPa)</span>
                  <input
                    type="number"
                    step="5"
                    value={lepC}
                    min={0}
                    onChange={(e) => setLepC(Number(e.target.value))}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                  <span className="mt-1 block text-[0.7rem] leading-relaxed text-faint">
                    A cohesive active backfill opens a tension crack over the top z_c = 2c/(γ√K_a).
                  </span>
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Backfill slope β (°)</span>
                  <input
                    type="number"
                    step="1"
                    value={lepBeta}
                    min={0}
                    max={lepPhi > 0 ? lepPhi : 45}
                    onChange={(e) => setLepBeta(Number(e.target.value))}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                  <span className="mt-1 block text-[0.7rem] leading-relaxed text-faint">
                    Ground sloping up from the crest; 0 = level. Must stay below φ′.
                  </span>
                </label>
              </div>
            </div>

            {/* At-rest K₀ source */}
            {lepCondition === "at_rest" && (
              <div>
                <p className="mb-1 text-xs font-medium text-faint">At-rest coefficient K₀</p>
                <p className="mb-2 text-[0.7rem] leading-relaxed text-faint">
                  Leave K₀ = 0 to use Jaky&apos;s K₀ = (1 − sinφ′)·OCR^{"sinφ′"} from the friction angle and the
                  over-consolidation ratio, or enter a measured K₀ directly to override it.
                </p>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block">
                    <span className="text-xs font-medium text-faint">Explicit K₀ (0 = use Jaky)</span>
                    <input
                      type="number"
                      step="0.05"
                      value={lepK0}
                      min={0}
                      onChange={(e) => setLepK0(Number(e.target.value))}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium text-faint">Over-consolidation ratio OCR</span>
                    <input
                      type="number"
                      step="0.5"
                      value={lepOCR}
                      min={1}
                      onChange={(e) => setLepOCR(Number(e.target.value))}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                  </label>
                </div>
              </div>
            )}

            {/* Coulomb wall interface */}
            {lepMethod === "coulomb" && (
              <div>
                <p className="mb-1 text-xs font-medium text-faint">Wall interface (Coulomb)</p>
                <p className="mb-2 text-[0.7rem] leading-relaxed text-faint">
                  Wall friction δ inclines the thrust (commonly δ ≈ ⅔φ′); a positive back-face batter θ leans the wall
                  back from vertical. Both feed Coulomb&apos;s coefficient directly.
                </p>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block">
                    <span className="text-xs font-medium text-faint">Wall friction δ (°)</span>
                    <input
                      type="number"
                      step="1"
                      value={lepDelta}
                      min={0}
                      max={lepPhi > 0 ? lepPhi : 45}
                      onChange={(e) => setLepDelta(Number(e.target.value))}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium text-faint">Back-face batter θ (°)</span>
                    <input
                      type="number"
                      step="1"
                      value={lepWallBatter}
                      onChange={(e) => setLepWallBatter(Number(e.target.value))}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                  </label>
                </div>
              </div>
            )}

            {/* Surcharge & water table (optional) */}
            <div>
              <p className="mb-1 text-xs font-medium text-faint">Surcharge &amp; water table (optional)</p>
              <p className="mb-2 text-[0.7rem] leading-relaxed text-faint">
                A uniform surcharge q adds K·q to the pressure at every depth. Below the water table the fill is buoyant
                (γ′ = γ_sat − γ_w) and the full hydrostatic pressure u acts on the wall as a separate thrust.
              </p>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="text-xs font-medium text-faint">Surface surcharge q (kPa)</span>
                  <input
                    type="number"
                    step="5"
                    value={lepSurcharge}
                    min={0}
                    onChange={(e) => setLepSurcharge(Number(e.target.value))}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Water-table depth d_w (m); &lt; 0 = deep</span>
                  <input
                    type="number"
                    step="0.5"
                    value={lepWaterTableDepth}
                    onChange={(e) => setLepWaterTableDepth(Number(e.target.value))}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                {lepWaterTableDepth >= 0 && (
                  <label className="block">
                    <span className="text-xs font-medium text-faint">Saturated unit weight γ_sat (kN/m³)</span>
                    <input
                      type="number"
                      step="0.5"
                      value={lepGammaSat}
                      min={0}
                      onChange={(e) => setLepGammaSat(Number(e.target.value))}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                  </label>
                )}
              </div>
            </div>

            {/* Gravity wall (wall stability) */}
            {lepSolveFor === "wall_stability" && (
              <div>
                <p className="mb-1 text-xs font-medium text-faint">Gravity wall</p>
                <p className="mb-2 text-[0.7rem] leading-relaxed text-faint">
                  The wall is taken as a rectangular block B wide by H tall. Base friction defaults to the backfill φ′
                  unless you set δ_b; base adhesion and a toe embedment D_p add passive resistance against sliding.
                </p>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block">
                    <span className="text-xs font-medium text-faint">Base width B (m)</span>
                    <input
                      type="number"
                      step="0.1"
                      value={lepBaseWidth}
                      min={0}
                      onChange={(e) => setLepBaseWidth(Number(e.target.value))}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium text-faint">Wall unit weight γ_wall (kN/m³)</span>
                    <input
                      type="number"
                      step="0.5"
                      value={lepWallUnitWeight}
                      min={0}
                      onChange={(e) => setLepWallUnitWeight(Number(e.target.value))}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium text-faint">Base friction δ_b (°); &lt; 0 = use φ′</span>
                    <input
                      type="number"
                      step="1"
                      value={lepBaseFriction}
                      onChange={(e) => setLepBaseFriction(Number(e.target.value))}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium text-faint">Base adhesion c_b (kPa)</span>
                    <input
                      type="number"
                      step="5"
                      value={lepBaseAdhesion}
                      min={0}
                      onChange={(e) => setLepBaseAdhesion(Number(e.target.value))}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium text-faint">Toe embedment D_p (m)</span>
                    <input
                      type="number"
                      step="0.1"
                      value={lepPassiveToeDepth}
                      min={0}
                      onChange={(e) => setLepPassiveToeDepth(Number(e.target.value))}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                    <span className="mt-1 block text-[0.7rem] leading-relaxed text-faint">
                      Depth of soil in front of the toe giving passive resistance; 0 = ignore.
                    </span>
                  </label>
                </div>
              </div>
            )}

            {!inputsValid ? (
              <p className="flex items-start gap-2 text-xs text-danger">
                <Icon name="shield" size={15} className="mt-px shrink-0" />
                Give a positive retained height H and unit weight γ, a strength meaningful for the state (φ′ &gt; 0 and/or
                c′ &gt; 0, unless at-rest with an explicit K₀)
                {lepSolveFor === "wall_stability" ? ", and a gravity-wall base width B." : "."}
              </p>
            ) : (
              <p className="flex items-start gap-2 text-xs text-muted">
                <Icon name="cpu" size={15} className="mt-px shrink-0 text-faint" />
                The earth-pressure coefficient {lepCondition === "at_rest" ? "K₀" : lepCondition === "passive" ? "K_p" : "K_a"}, the
                pressure profile σ_h down the wall, and the resultant thrust P with its line of action ȳ
                {lepSolveFor === "wall_stability"
                  ? ", then the gravity-wall factors of safety against overturning and sliding, the resultant eccentricity and the toe/heel bearing pressures"
                  : ""}{" "}
                — all computed inside the sandboxed engine, not here in the browser.
              </p>
            )}
          </div>
        )}

        {step === 3 && method === "slope-stability" && (
          <div className="space-y-5">
            {/* Method */}
            <div>
              <p className="mb-1 text-xs font-medium text-faint">Method</p>
              <p className="mb-2 text-[0.7rem] leading-relaxed text-faint">
                <strong className="font-semibold text-text">Infinite slope</strong> — a long slope with a slip plane
                parallel to the surface; FS is a closed form in the slope angle.{" "}
                <strong className="font-semibold text-text">Culmann planar</strong> (1866) — a single plane wedge through
                the toe; the critical plane gives the lowest FS.{" "}
                <strong className="font-semibold text-text">Method of slices</strong> — a circular slip cut into vertical
                slices, solved by both Fellenius (1936) and Bishop&apos;s (1955) simplified method.
              </p>
              <div className="inline-flex flex-wrap rounded-md border border-border p-0.5 text-xs">
                {(
                  [
                    ["infinite", "Infinite slope"],
                    ["planar", "Culmann planar"],
                    ["slices", "Method of slices"],
                  ] as const
                ).map(([m, label]) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => {
                      setSsMethod(m);
                      if (m === "slices") setSsSolveFor("fos"); // critical height is undefined for a circle
                    }}
                    className={`h-7 rounded px-2.5 ${ssMethod === m ? "bg-primary text-primary-fg" : "text-muted hover:bg-surface-2"}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Solve for */}
            <div>
              <p className="mb-1 text-xs font-medium text-faint">Solve for</p>
              <p className="mb-2 text-[0.7rem] leading-relaxed text-faint">
                <strong className="font-semibold text-text">Factor of safety</strong>: the FS of the slope as configured.{" "}
                <strong className="font-semibold text-text">
                  Critical {ssMethod === "infinite" ? "slip depth" : "height"}
                </strong>
                : invert for the {ssMethod === "infinite" ? "slip depth z" : "slope height H"} at which FS falls to the
                target {ssMethod === "slices" ? "(not available for a circular slip)" : ""}.
              </p>
              <div className="inline-flex flex-wrap rounded-md border border-border p-0.5 text-xs">
                {(
                  [
                    ["fos", "Factor of safety"],
                    ["critical_height", ssMethod === "infinite" ? "Critical slip depth" : "Critical height"],
                  ] as const
                ).map(([mode, label]) => (
                  <button
                    key={mode}
                    type="button"
                    disabled={mode === "critical_height" && ssMethod === "slices"}
                    onClick={() => setSsSolveFor(mode)}
                    className={`h-7 rounded px-2.5 ${ssSolveFor === mode ? "bg-primary text-primary-fg" : "text-muted hover:bg-surface-2"} ${mode === "critical_height" && ssMethod === "slices" ? "cursor-not-allowed opacity-40" : ""}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Soil & slope */}
            <div>
              <p className="mb-2 text-xs font-medium text-faint">Soil &amp; slope</p>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="text-xs font-medium text-faint">Slope angle β (°)</span>
                  <input
                    type="number"
                    step="1"
                    value={ssSlopeAngleDeg}
                    min={0}
                    max={89}
                    onChange={(e) => setSsSlopeAngleDeg(Number(e.target.value))}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Unit weight γ (kN/m³)</span>
                  <input
                    type="number"
                    step="0.5"
                    value={ssGamma}
                    min={0}
                    onChange={(e) => setSsGamma(Number(e.target.value))}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Friction angle φ′ (°)</span>
                  <input
                    type="number"
                    step="1"
                    value={ssPhi}
                    min={0}
                    max={50}
                    onChange={(e) => setSsPhi(Number(e.target.value))}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Cohesion c′ (kPa)</span>
                  <input
                    type="number"
                    step="5"
                    value={ssC}
                    min={0}
                    onChange={(e) => setSsC(Number(e.target.value))}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                  <span className="mt-1 block text-[0.7rem] leading-relaxed text-faint">
                    0 for a cohesionless sand; a slope needs φ′ &gt; 0 and/or c′ &gt; 0.
                  </span>
                </label>
                {ssMethod === "infinite" ? (
                  <label className="block">
                    <span className="text-xs font-medium text-faint">Slip depth z (m)</span>
                    <input
                      type="number"
                      step="0.5"
                      value={ssZ}
                      min={0}
                      onChange={(e) => setSsZ(Number(e.target.value))}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                    <span className="mt-1 block text-[0.7rem] leading-relaxed text-faint">
                      Depth to the slip plane below the surface (often a soil/rock interface).
                    </span>
                  </label>
                ) : (
                  <label className="block">
                    <span className="text-xs font-medium text-faint">Slope height H (m)</span>
                    <input
                      type="number"
                      step="0.5"
                      value={ssH}
                      min={0}
                      onChange={(e) => setSsH(Number(e.target.value))}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                    <span className="mt-1 block text-[0.7rem] leading-relaxed text-faint">
                      Vertical height of the slope face, toe to crest.
                    </span>
                  </label>
                )}
              </div>
            </div>

            {/* Trial circle (method of slices) */}
            {ssMethod === "slices" && (
              <div>
                <p className="mb-1 text-xs font-medium text-faint">Trial slip circle</p>
                <p className="mb-2 text-[0.7rem] leading-relaxed text-faint">
                  The circle to test, with the toe at the origin and the crest up-slope. Centre (x, y) is measured from
                  the toe; the radius R must reach below the ground to enclose a sliding mass. More slices give a finer
                  answer (minimum 4).
                </p>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block">
                    <span className="text-xs font-medium text-faint">Centre x (m)</span>
                    <input
                      type="number"
                      step="0.5"
                      value={ssCircleX}
                      onChange={(e) => setSsCircleX(Number(e.target.value))}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium text-faint">Centre y (m)</span>
                    <input
                      type="number"
                      step="0.5"
                      value={ssCircleY}
                      onChange={(e) => setSsCircleY(Number(e.target.value))}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium text-faint">Radius R (m)</span>
                    <input
                      type="number"
                      step="0.5"
                      value={ssCircleR}
                      min={0}
                      onChange={(e) => setSsCircleR(Number(e.target.value))}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium text-faint">Number of slices</span>
                    <input
                      type="number"
                      step="1"
                      value={ssNSlices}
                      min={4}
                      onChange={(e) => setSsNSlices(Number(e.target.value))}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                  </label>
                </div>
              </div>
            )}

            {/* Water & loading (optional) */}
            <div>
              <p className="mb-1 text-xs font-medium text-faint">Water &amp; loading (optional)</p>
              <p className="mb-2 text-[0.7rem] leading-relaxed text-faint">
                Pore water cuts the effective stress that mobilises friction. Give a pore-pressure ratio r_u = u/(γz), or
                switch on steady seepage parallel to the slope (which sets u from the saturated weight). A crest surcharge
                q adds to the driving weight.
              </p>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="text-xs font-medium text-faint">Pore-pressure ratio rᵤ (0 = dry)</span>
                  <input
                    type="number"
                    step="0.05"
                    value={ssRu}
                    min={0}
                    max={1}
                    onChange={(e) => setSsRu(Number(e.target.value))}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Surcharge q (kPa)</span>
                  <input
                    type="number"
                    step="5"
                    value={ssSurcharge}
                    min={0}
                    onChange={(e) => setSsSurcharge(Number(e.target.value))}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
              </div>
              <div className="mt-3">
                <p className="mb-1 text-[0.7rem] font-medium text-faint">Seepage</p>
                <div className="inline-flex flex-wrap rounded-md border border-border p-0.5 text-xs">
                  {(
                    [
                      [false, "None"],
                      [true, "Parallel to slope"],
                    ] as const
                  ).map(([on, label]) => (
                    <button
                      key={String(on)}
                      type="button"
                      onClick={() => setSsSeepageParallel(on)}
                      className={`h-7 rounded px-2.5 ${ssSeepageParallel === on ? "bg-primary text-primary-fg" : "text-muted hover:bg-surface-2"}`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                {ssSeepageParallel && (
                  <label className="mt-3 block max-w-xs">
                    <span className="text-xs font-medium text-faint">Saturated unit weight γ_sat (kN/m³)</span>
                    <input
                      type="number"
                      step="0.5"
                      value={ssGammaSat}
                      min={0}
                      onChange={(e) => setSsGammaSat(Number(e.target.value))}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                  </label>
                )}
              </div>
            </div>

            {/* Critical-height target */}
            {ssSolveFor === "critical_height" && ssMethod !== "slices" && (
              <div>
                <p className="mb-1 text-xs font-medium text-faint">Critical-height target</p>
                <p className="mb-2 text-[0.7rem] leading-relaxed text-faint">
                  The engine finds the {ssMethod === "infinite" ? "slip depth z" : "slope height H"} at which the factor of
                  safety equals this target — FS = 1.0 gives the limiting geometry; a higher target gives the design
                  geometry with that margin.
                </p>
                <label className="block max-w-xs">
                  <span className="text-xs font-medium text-faint">Target FS</span>
                  <input
                    type="number"
                    step="0.1"
                    value={ssTargetFs}
                    min={0}
                    onChange={(e) => setSsTargetFs(Number(e.target.value))}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
              </div>
            )}

            {!inputsValid ? (
              <p className="flex items-start gap-2 text-xs text-danger">
                <Icon name="shield" size={15} className="mt-px shrink-0" />
                Give a positive unit weight γ and a slope angle β between 0 and 90°, some strength (φ′ &gt; 0 and/or c′ &gt;
                0), and the slip geometry —{" "}
                {ssMethod === "infinite" ? "a slip depth z" : ssMethod === "slices" ? "a slope height H and a trial circle" : "a slope height H"}.
              </p>
            ) : (
              <p className="flex items-start gap-2 text-xs text-muted">
                <Icon name="cpu" size={15} className="mt-px shrink-0 text-faint" />
                The drained shear strength τ_f = c′ + σ′·tanφ′ on the slip surface and the shear it must carry, giving{" "}
                {ssMethod === "slices"
                  ? "the Fellenius and Bishop factors of safety around the trial circle"
                  : ssSolveFor === "critical_height"
                    ? `the critical ${ssMethod === "infinite" ? "slip depth" : "height"} at the target FS`
                    : "the factor of safety, swept over the slope angle"}
                {" "}— all computed inside the sandboxed engine, not here in the browser.
              </p>
            )}
          </div>
        )}

        {step === 3 && method === "manning" && (
          <div className="space-y-5">
            <div>
              <p className="mb-1 text-xs font-medium text-faint">Channel section</p>
              <p className="mb-2 text-[0.7rem] leading-relaxed text-faint">
                Any prismatic section carrying steady uniform (normal) flow. Pick the shape — a circular pipe
                runs part-full to the depth y; a rectangle is a channel with vertical walls; a triangle has no
                flat bed. The engine forms the flow area and wetted perimeter from this geometry.
              </p>
              <div className="mb-3 inline-flex flex-wrap rounded-md border border-border p-0.5 text-xs">
                {(
                  [
                    ["trapezoidal", "Trapezoidal"],
                    ["rectangular", "Rectangular"],
                    ["triangular", "Triangular"],
                    ["circular", "Circular pipe"],
                  ] as const
                ).map(([shape, label]) => (
                  <button
                    key={shape}
                    type="button"
                    onClick={() => setMnShape(shape)}
                    className={`h-7 rounded px-2.5 ${
                      mnShape === shape ? "bg-primary text-primary-fg" : "text-muted hover:bg-surface-2"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <div className="grid gap-4 sm:grid-cols-3">
                {mnShape === "circular" ? (
                  <label className="block">
                    <span className="text-xs font-medium text-faint">Pipe diameter D (m)</span>
                    <input
                      type="number"
                      step="0.1"
                      value={mnDiameter}
                      min={0}
                      onChange={(e) => setMnDiameter(Number(e.target.value))}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                  </label>
                ) : (
                  <>
                    {mnShape !== "triangular" && (
                      <label className="block">
                        <span className="text-xs font-medium text-faint">Bottom width b (m)</span>
                        <input
                          type="number"
                          step="0.5"
                          value={mnB}
                          min={0}
                          onChange={(e) => setMnB(Number(e.target.value))}
                          className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                        />
                      </label>
                    )}
                    {mnShape !== "rectangular" && (
                      <label className="block">
                        <span className="text-xs font-medium text-faint">Side slope z (H : 1V)</span>
                        <input
                          type="number"
                          step="0.5"
                          value={mnZ}
                          min={0}
                          onChange={(e) => setMnZ(Number(e.target.value))}
                          className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                        />
                      </label>
                    )}
                  </>
                )}
              </div>
            </div>

            <div>
              <p className="mb-1 text-xs font-medium text-faint">Solve for</p>
              <p className="mb-2 text-[0.7rem] leading-relaxed text-faint">
                Choose the unknown. Give the discharge and read the normal depth back (found by iteration), or
                give the depth and read the discharge — or back-calculate the bed slope or the roughness from a
                measured discharge. The field for the unknown is replaced by a target discharge Q.
              </p>
              <div className="mb-3 inline-flex flex-wrap rounded-md border border-border p-0.5 text-xs">
                {(
                  [
                    ["Q", "Discharge Q"],
                    ["normal_depth", "Normal depth"],
                    ["slope", "Bed slope"],
                    ["roughness", "Roughness n"],
                  ] as const
                ).map(([mode, label]) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setMnSolveFor(mode)}
                    className={`h-7 rounded px-2.5 ${
                      mnSolveFor === mode ? "bg-primary text-primary-fg" : "text-muted hover:bg-surface-2"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                {mnSolveFor !== "Q" && (
                  <label className="block">
                    <span className="text-xs font-medium text-faint">Target discharge Q (m³/s)</span>
                    <input
                      type="number"
                      step="0.1"
                      value={mnTargetQ}
                      min={0}
                      onChange={(e) => setMnTargetQ(Number(e.target.value))}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                  </label>
                )}
                {mnSolveFor !== "normal_depth" && (
                  <label className="block">
                    <span className="text-xs font-medium text-faint">
                      Flow depth y (m){mnShape === "circular" ? " — must be ≤ D" : ""}
                    </span>
                    <input
                      type="number"
                      step="0.1"
                      value={mnY}
                      min={0}
                      onChange={(e) => setMnY(Number(e.target.value))}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                  </label>
                )}
                {mnSolveFor !== "roughness" && (
                  <label className="block">
                    <span className="text-xs font-medium text-faint">Manning roughness n</span>
                    <input
                      type="number"
                      step="0.001"
                      value={mnN}
                      min={0}
                      onChange={(e) => setMnN(Number(e.target.value))}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                  </label>
                )}
                {mnSolveFor !== "slope" && (
                  <label className="block">
                    <span className="text-xs font-medium text-faint">Bed slope S (m/m)</span>
                    <input
                      type="number"
                      step="0.0005"
                      value={mnS}
                      min={0}
                      onChange={(e) => setMnS(Number(e.target.value))}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                  </label>
                )}
              </div>
            </div>

            {!inputsValid ? (
              <p className="flex items-start gap-2 text-xs text-danger">
                <Icon name="shield" size={15} className="mt-px shrink-0" />
                Give the section geometry ({mnShape === "circular" ? "a positive diameter" : "a positive bottom width and/or side slope"}) and every flow quantity except the one you&apos;re solving for
                {mnShape === "circular" && mnSolveFor !== "normal_depth" ? " (a part-full pipe needs y ≤ D)" : ""}.
              </p>
            ) : (
              <p className="flex items-start gap-2 text-xs text-muted">
                <Icon name="cpu" size={15} className="mt-px shrink-0 text-faint" />
                {mnSolveFor === "Q"
                  ? "The flow area A, wetted perimeter P, hydraulic radius R, mean velocity V = (1/n)·R^(2/3)·√S, discharge Q = V·A and the Froude number Fr are computed inside the sandboxed engine — not here in the browser."
                  : mnSolveFor === "normal_depth"
                    ? "The normal depth is found by iterating Manning's Q(y) up to the target discharge (the bisection trace is shown), then the full hydraulic picture (A, P, R, V, Q, T, Fr) follows — all inside the sandboxed engine."
                    : mnSolveFor === "slope"
                      ? "The bed slope S = (Q·n / (A·R^(2/3)))² is back-calculated from the target discharge, then the velocity and Froude number follow — all inside the sandboxed engine."
                      : "The roughness n = A·R^(2/3)·√S / Q is back-calculated from the target discharge, then the velocity and Froude number follow — all inside the sandboxed engine."}
              </p>
            )}
          </div>
        )}

        {step === 3 && method === "vertical-curve" && (
          <div className="space-y-5">
            <div>
              <p className="mb-1 text-xs font-medium text-faint">Grades</p>
              <p className="mb-3 text-[0.7rem] leading-relaxed text-faint">
                Incoming (g₁) and outgoing (g₂) grades in percent — rise per 100 of horizontal run; a downgrade
                is negative. g₁ &gt; g₂ is a crest, g₁ &lt; g₂ is a sag, and the two must differ. The engine
                derives the algebraic difference A = |g₂ − g₁| and the rate of curvature K = L / A.
              </p>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="text-xs font-medium text-faint">Incoming grade g₁ (%)</span>
                  <input
                    type="number"
                    step="0.1"
                    value={vcG1}
                    onChange={(e) => setVcG1(Number(e.target.value))}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Outgoing grade g₂ (%)</span>
                  <input
                    type="number"
                    step="0.1"
                    value={vcG2}
                    onChange={(e) => setVcG2(Number(e.target.value))}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
              </div>
            </div>

            <div>
              <p className="mb-2 text-xs font-medium text-faint">Curve length &amp; PVI</p>
              <p className="mb-3 text-[0.7rem] leading-relaxed text-faint">
                The equal-tangent length L is split equally about the point of vertical intersection (PVI). Give
                the PVI&apos;s station and elevation to place the curve; BVC and EVC fall L/2 either side.
              </p>
              <div className="grid gap-4 sm:grid-cols-3">
                <label className="block">
                  <span className="text-xs font-medium text-faint">Curve length L (m)</span>
                  <input
                    type="number"
                    step="5"
                    value={vcLength}
                    min={0}
                    onChange={(e) => setVcLength(Number(e.target.value))}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">PVI station (m)</span>
                  <input
                    type="number"
                    step="10"
                    value={vcPviSta}
                    onChange={(e) => setVcPviSta(Number(e.target.value))}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">PVI elevation (m)</span>
                  <input
                    type="number"
                    step="0.5"
                    value={vcPviElev}
                    onChange={(e) => setVcPviElev(Number(e.target.value))}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
              </div>
            </div>

            {!inputsValid ? (
              <p className="flex items-start gap-2 text-xs text-danger">
                <Icon name="shield" size={15} className="mt-px shrink-0" />
                Enter two different grades and a positive curve length — a vertical curve needs A = |g₂ − g₁| &gt; 0.
              </p>
            ) : (
              <p className="flex items-start gap-2 text-xs text-muted">
                <Icon name="cpu" size={15} className="mt-px shrink-0 text-faint" />
                The grade difference A, rate of curvature K, the BVC/EVC stations and elevations, the elevation
                profile and the high/low turning point are computed inside the sandboxed engine — not here in the
                browser.
              </p>
            )}
          </div>
        )}

        {step === 3 && method === "consolidation" && (
          <div className="space-y-5">
            {/* Solve for */}
            <div>
              <p className="mb-1 text-xs font-medium text-faint">Solve for</p>
              <p className="mb-2 text-[0.7rem] leading-relaxed text-faint">
                <strong className="font-semibold text-text">Settlement Sc</strong> — the primary consolidation the
                added load finally causes.{" "}
                <strong className="font-semibold text-text">Time to a degree</strong> — how long to reach a target
                degree of consolidation U.{" "}
                <strong className="font-semibold text-text">Degree at a time</strong> — the degree U reached at a
                given elapsed time (with the settlement S(t) = U·Sc developed so far).{" "}
                <strong className="font-semibold text-text">cv from oedometer</strong> — the coefficient of
                consolidation back-figured from a lab t₅₀/t₉₀ fitting.
              </p>
              <div className="inline-flex flex-wrap rounded-md border border-border p-0.5 text-xs">
                {(
                  [
                    ["settlement", "Settlement Sc"],
                    ["time", "Time to a degree"],
                    ["degree", "Degree at a time"],
                    ["cv", "cv from oedometer"],
                  ] as const
                ).map(([mode, label]) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setConsSolveFor(mode)}
                    className={`h-7 rounded px-2.5 ${consSolveFor === mode ? "bg-primary text-primary-fg" : "text-muted hover:bg-surface-2"}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* ── SETTLEMENT ─────────────────────────────────────────── */}
            {consSolveFor === "settlement" && (
              <>
                {/* Method */}
                <div>
                  <p className="mb-1 text-xs font-medium text-faint">Method</p>
                  <p className="mb-2 text-[0.7rem] leading-relaxed text-faint">
                    <strong className="font-semibold text-text">Indices Cc / Cr</strong> — the change in void ratio
                    on the e–log σ' compression line; handles normally- and over-consolidated clay, the load free to
                    cross the preconsolidation stress σ'p.{" "}
                    <strong className="font-semibold text-text">Volume compressibility mv</strong> — the oedometer
                    coefficient directly, Sc = mv·Δσ'·H₀.
                  </p>
                  <div className="inline-flex flex-wrap rounded-md border border-border p-0.5 text-xs">
                    {(
                      [
                        ["index", "Indices Cc / Cr"],
                        ["mv", "Volume compressibility mv"],
                      ] as const
                    ).map(([m, label]) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setConsMethod(m)}
                        className={`h-7 rounded px-2.5 ${consMethod === m ? "bg-primary text-primary-fg" : "text-muted hover:bg-surface-2"}`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Compressible layer & stress */}
                <div>
                  <p className="mb-2 text-xs font-medium text-faint">Compressible layer &amp; stress state</p>
                  <p className="mb-3 text-[0.7rem] leading-relaxed text-faint">
                    Give the layer thickness and the effective stress before loading, then the load — as a stress
                    increment Δσ' or as the final stress σ'f directly (set σ'f and Δσ' is ignored).
                  </p>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="block">
                      <span className="text-xs font-medium text-faint">Layer thickness H₀ (m)</span>
                      <input
                        type="number"
                        step="0.5"
                        min={0}
                        value={consH0}
                        onChange={(e) => setConsH0(Number(e.target.value))}
                        className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-medium text-faint">Initial effective stress σ'₀ (kPa)</span>
                      <input
                        type="number"
                        step="10"
                        min={0}
                        value={consSigma0}
                        onChange={(e) => setConsSigma0(Number(e.target.value))}
                        className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-medium text-faint">Stress increment Δσ' (kPa)</span>
                      <input
                        type="number"
                        step="10"
                        min={0}
                        value={consDeltaSigma}
                        onChange={(e) => setConsDeltaSigma(Number(e.target.value))}
                        className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-medium text-faint">Final stress σ'f (kPa; 0 ⇒ use Δσ')</span>
                      <input
                        type="number"
                        step="10"
                        min={0}
                        value={consSigmaF}
                        onChange={(e) => setConsSigmaF(Number(e.target.value))}
                        className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                      />
                    </label>
                  </div>
                </div>

                {/* Compressibility — indices or mv */}
                {consMethod === "index" ? (
                  <div>
                    <p className="mb-2 text-xs font-medium text-faint">Compression indices</p>
                    <p className="mb-3 text-[0.7rem] leading-relaxed text-faint">
                      Cc is the slope of the virgin e–log σ' line; Cr the flatter recompression slope used below σ'p
                      (leave Cr at 0 to default it to Cc/10). Set the preconsolidation stress σ'p for an
                      over-consolidated clay, or leave it 0 for a normally-consolidated one.
                    </p>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <label className="block">
                        <span className="text-xs font-medium text-faint">Initial void ratio e₀</span>
                        <input
                          type="number"
                          step="0.05"
                          min={0}
                          value={consE0}
                          onChange={(e) => setConsE0(Number(e.target.value))}
                          className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                        />
                      </label>
                      <label className="block">
                        <span className="text-xs font-medium text-faint">Compression index Cc</span>
                        <input
                          type="number"
                          step="0.01"
                          min={0}
                          value={consCc}
                          onChange={(e) => setConsCc(Number(e.target.value))}
                          className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                        />
                      </label>
                      <label className="block">
                        <span className="text-xs font-medium text-faint">Recompression index Cr (0 ⇒ Cc/10)</span>
                        <input
                          type="number"
                          step="0.005"
                          min={0}
                          value={consCr}
                          onChange={(e) => setConsCr(Number(e.target.value))}
                          className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                        />
                      </label>
                      <label className="block">
                        <span className="text-xs font-medium text-faint">Preconsolidation σ'p (kPa; 0 ⇒ NC)</span>
                        <input
                          type="number"
                          step="10"
                          min={0}
                          value={consSigmaP}
                          onChange={(e) => setConsSigmaP(Number(e.target.value))}
                          className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                        />
                      </label>
                    </div>
                  </div>
                ) : (
                  <div>
                    <p className="mb-2 text-xs font-medium text-faint">Volume compressibility</p>
                    <p className="mb-3 text-[0.7rem] leading-relaxed text-faint">
                      mv is the oedometer coefficient of volume compressibility (soft clay ≈ 0.3–1.5, stiff ≈
                      0.05–0.1). The settlement is Sc = mv·Δσ'·H₀ — no void ratio or indices needed.
                    </p>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <label className="block">
                        <span className="text-xs font-medium text-faint">Coefficient mv (m²/MN)</span>
                        <input
                          type="number"
                          step="0.05"
                          min={0}
                          value={consMv}
                          onChange={(e) => setConsMv(Number(e.target.value))}
                          className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                        />
                      </label>
                    </div>
                  </div>
                )}
              </>
            )}

            {/* ── TIME / DEGREE ──────────────────────────────────────── */}
            {(consSolveFor === "time" || consSolveFor === "degree") && (
              <>
                <div>
                  <p className="mb-2 text-xs font-medium text-faint">Layer &amp; consolidation rate</p>
                  <p className="mb-3 text-[0.7rem] leading-relaxed text-faint">
                    Terzaghi&apos;s time factor T_v = cv·t/H_dr² sets the pace. The drainage path H_dr is H₀/2 when
                    the layer drains from both faces (a permeable stratum above and below) or H₀ when only one face
                    drains.
                  </p>
                  <div className="grid gap-4 sm:grid-cols-3">
                    <label className="block">
                      <span className="text-xs font-medium text-faint">Layer thickness H₀ (m)</span>
                      <input
                        type="number"
                        step="0.5"
                        min={0}
                        value={consH0}
                        onChange={(e) => setConsH0(Number(e.target.value))}
                        className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-medium text-faint">Coefficient cv (m²/yr)</span>
                      <input
                        type="number"
                        step="0.5"
                        min={0}
                        value={consCv}
                        onChange={(e) => setConsCv(Number(e.target.value))}
                        className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                      />
                    </label>
                    {consSolveFor === "time" ? (
                      <label className="block">
                        <span className="text-xs font-medium text-faint">Target degree U (%)</span>
                        <input
                          type="number"
                          step="5"
                          min={0}
                          max={100}
                          value={consTargetU}
                          onChange={(e) => setConsTargetU(Number(e.target.value))}
                          className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                        />
                      </label>
                    ) : (
                      <label className="block">
                        <span className="text-xs font-medium text-faint">Elapsed time t (yr)</span>
                        <input
                          type="number"
                          step="0.5"
                          min={0}
                          value={consTimeT}
                          onChange={(e) => setConsTimeT(Number(e.target.value))}
                          className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                        />
                      </label>
                    )}
                  </div>
                  <div className="mt-4">
                    <p className="mb-1 text-xs font-medium text-faint">Drainage</p>
                    <div className="inline-flex flex-wrap rounded-md border border-border p-0.5 text-xs">
                      {(
                        [
                          ["double", "Double (H_dr = H₀/2)"],
                          ["single", "Single (H_dr = H₀)"],
                        ] as const
                      ).map(([d, label]) => (
                        <button
                          key={d}
                          type="button"
                          onClick={() => setConsDrainage(d)}
                          className={`h-7 rounded px-2.5 ${consDrainage === d ? "bg-primary text-primary-fg" : "text-muted hover:bg-surface-2"}`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Optional soil → S(t) = U·Sc */}
                <div className="rounded-md border border-dashed border-border bg-surface-2/30 p-3">
                  <p className="mb-1 text-xs font-medium text-faint">
                    Settlement so far — S(t) = U·Sc <span className="text-faint/70">(optional)</span>
                  </p>
                  <p className="mb-3 text-[0.7rem] leading-relaxed text-faint">
                    Add the layer&apos;s compressibility and loading and the engine also reports the settlement
                    realised at this stage. Leave these as-is to skip — the degree U, time factor T_v and drainage
                    path H_dr stand on their own.
                  </p>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="block">
                      <span className="text-xs font-medium text-faint">Initial void ratio e₀</span>
                      <input
                        type="number"
                        step="0.05"
                        min={0}
                        value={consE0}
                        onChange={(e) => setConsE0(Number(e.target.value))}
                        className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-medium text-faint">Compression index Cc</span>
                      <input
                        type="number"
                        step="0.01"
                        min={0}
                        value={consCc}
                        onChange={(e) => setConsCc(Number(e.target.value))}
                        className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-medium text-faint">Initial effective stress σ'₀ (kPa)</span>
                      <input
                        type="number"
                        step="10"
                        min={0}
                        value={consSigma0}
                        onChange={(e) => setConsSigma0(Number(e.target.value))}
                        className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-medium text-faint">Stress increment Δσ' (kPa)</span>
                      <input
                        type="number"
                        step="10"
                        min={0}
                        value={consDeltaSigma}
                        onChange={(e) => setConsDeltaSigma(Number(e.target.value))}
                        className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                      />
                    </label>
                  </div>
                </div>
              </>
            )}

            {/* ── cv FROM OEDOMETER ──────────────────────────────────── */}
            {consSolveFor === "cv" && (
              <div>
                <p className="mb-2 text-xs font-medium text-faint">Oedometer fitting</p>
                <p className="mb-3 text-[0.7rem] leading-relaxed text-faint">
                  Back-figure cv from a lab compression stage: the specimen&apos;s (half-)drainage height and the
                  time it took to reach 50 % (Casagrande log-time, T = 0.197) or 90 % (Taylor √-time, T = 0.848)
                  consolidation. cv = T·H_dr²/t. Enter the specimen&apos;s full height — the drainage toggle sets
                  whether it drains one or both faces.
                </p>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block">
                    <span className="text-xs font-medium text-faint">Specimen height (mm)</span>
                    <input
                      type="number"
                      step="1"
                      min={0}
                      value={consSpecHeight}
                      onChange={(e) => setConsSpecHeight(Number(e.target.value))}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium text-faint">Fitting time (min)</span>
                    <input
                      type="number"
                      step="1"
                      min={0}
                      value={consFitTime}
                      onChange={(e) => setConsFitTime(Number(e.target.value))}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                  </label>
                </div>
                <div className="mt-4 flex flex-wrap gap-6">
                  <div>
                    <p className="mb-1 text-xs font-medium text-faint">Fitting point</p>
                    <div className="inline-flex flex-wrap rounded-md border border-border p-0.5 text-xs">
                      {(
                        [
                          [90, "t₉₀ (√-time)"],
                          [50, "t₅₀ (log-time)"],
                        ] as const
                      ).map(([u, label]) => (
                        <button
                          key={u}
                          type="button"
                          onClick={() => setConsFitU(u)}
                          className={`h-7 rounded px-2.5 ${consFitU === u ? "bg-primary text-primary-fg" : "text-muted hover:bg-surface-2"}`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <p className="mb-1 text-xs font-medium text-faint">Specimen drainage</p>
                    <div className="inline-flex flex-wrap rounded-md border border-border p-0.5 text-xs">
                      {(
                        [
                          ["double", "Double (H/2)"],
                          ["single", "Single (H)"],
                        ] as const
                      ).map(([d, label]) => (
                        <button
                          key={d}
                          type="button"
                          onClick={() => setConsSpecDrainage(d)}
                          className={`h-7 rounded px-2.5 ${consSpecDrainage === d ? "bg-primary text-primary-fg" : "text-muted hover:bg-surface-2"}`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {step === 3 && method === "pipe-flow" && (
          <div className="space-y-5">
            {/* Head-loss law */}
            <div>
              <p className="mb-1 text-xs font-medium text-faint">Head-loss law</p>
              <p className="mb-2 text-[0.7rem] leading-relaxed text-faint">
                <strong className="font-semibold text-text">Darcy–Weisbach</strong> — the physically general law
                hf = f·(L/D)·V²/2g, valid for any fluid and any regime; the friction factor f comes from the
                Colebrook–White (or Swamee–Jain) chart via the Reynolds number and relative roughness.{" "}
                <strong className="font-semibold text-text">Hazen–Williams</strong> — the empirical water-only power
                law hf = 10.67·L·Q¹·⁸⁵² / (C¹·⁸⁵²·D⁴·⁸⁷), quick for clean-water mains near 15–20 °C.
              </p>
              <div className="inline-flex flex-wrap rounded-md border border-border p-0.5 text-xs">
                {(
                  [
                    ["darcy", "Darcy–Weisbach"],
                    ["hazen_williams", "Hazen–Williams"],
                  ] as const
                ).map(([m, label]) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setPfMethod(m)}
                    className={`h-7 rounded px-2.5 ${pfMethod === m ? "bg-primary text-primary-fg" : "text-muted hover:bg-surface-2"}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Solve for */}
            <div>
              <p className="mb-1 text-xs font-medium text-faint">Solve for</p>
              <p className="mb-2 text-[0.7rem] leading-relaxed text-faint">
                <strong className="font-semibold text-text">Head loss hf</strong> — the friction (and total) head a
                known flow loses along the pipe.{" "}
                <strong className="font-semibold text-text">Discharge Q</strong> — the flow a known available head
                will drive through a given pipe.{" "}
                <strong className="font-semibold text-text">Diameter D</strong> — the smallest bore that keeps the
                loss within an available-head budget for a required flow.
              </p>
              <div className="inline-flex flex-wrap rounded-md border border-border p-0.5 text-xs">
                {(
                  [
                    ["head_loss", "Head loss hf"],
                    ["flow", "Discharge Q"],
                    ["diameter", "Diameter D"],
                  ] as const
                ).map(([m, label]) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setPfSolveFor(m)}
                    className={`h-7 rounded px-2.5 ${pfSolveFor === m ? "bg-primary text-primary-fg" : "text-muted hover:bg-surface-2"}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Pipe geometry & flow */}
            <div>
              <p className="mb-2 text-xs font-medium text-faint">Pipe &amp; flow</p>
              <p className="mb-3 text-[0.7rem] leading-relaxed text-faint">
                {pfSolveFor === "head_loss"
                  ? "Give the pipe length and bore, then the flow — as a discharge Q or a mean velocity V (either fixes the other through continuity Q = V·πD²/4)."
                  : pfSolveFor === "flow"
                    ? "Give the pipe length and bore and the head available to drive the flow; the solver returns the discharge the pipe carries."
                    : "Give the pipe length, the required discharge and the head available; the solver returns the smallest bore that holds the loss within that head."}
              </p>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="text-xs font-medium text-faint">Length L (m)</span>
                  <input
                    type="number"
                    step="10"
                    min={0}
                    value={pfLength}
                    onChange={(e) => setPfLength(Number(e.target.value))}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                {pfSolveFor !== "diameter" && (
                  <label className="block">
                    <span className="text-xs font-medium text-faint">Diameter D (m)</span>
                    <input
                      type="number"
                      step="0.05"
                      min={0}
                      value={pfDiameter}
                      onChange={(e) => setPfDiameter(Number(e.target.value))}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                  </label>
                )}
                {pfSolveFor === "diameter" && (
                  <label className="block">
                    <span className="text-xs font-medium text-faint">Required discharge Q (m³/s)</span>
                    <input
                      type="number"
                      step="0.01"
                      min={0}
                      value={pfDischarge}
                      onChange={(e) => setPfDischarge(Number(e.target.value))}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                  </label>
                )}
                {pfSolveFor !== "head_loss" && (
                  <label className="block">
                    <span className="text-xs font-medium text-faint">Available head hf (m)</span>
                    <input
                      type="number"
                      step="0.5"
                      min={0}
                      value={pfHfAvailable}
                      onChange={(e) => setPfHfAvailable(Number(e.target.value))}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                  </label>
                )}
              </div>

              {/* head_loss: the flow may be given as a discharge or a velocity */}
              {pfSolveFor === "head_loss" && (
                <div className="mt-4">
                  <p className="mb-1 text-xs font-medium text-faint">Flow given as</p>
                  <div className="inline-flex flex-wrap rounded-md border border-border p-0.5 text-xs">
                    {(
                      [
                        ["Q", "Discharge Q"],
                        ["V", "Velocity V"],
                      ] as const
                    ).map(([m, label]) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setPfFlowInput(m)}
                        className={`h-7 rounded px-2.5 ${pfFlowInput === m ? "bg-primary text-primary-fg" : "text-muted hover:bg-surface-2"}`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                  <div className="mt-3 grid gap-4 sm:grid-cols-2">
                    {pfFlowInput === "Q" ? (
                      <label className="block">
                        <span className="text-xs font-medium text-faint">Discharge Q (m³/s)</span>
                        <input
                          type="number"
                          step="0.01"
                          min={0}
                          value={pfDischarge}
                          onChange={(e) => setPfDischarge(Number(e.target.value))}
                          className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                        />
                      </label>
                    ) : (
                      <label className="block">
                        <span className="text-xs font-medium text-faint">Mean velocity V (m/s)</span>
                        <input
                          type="number"
                          step="0.1"
                          min={0}
                          value={pfVelocity}
                          onChange={(e) => setPfVelocity(Number(e.target.value))}
                          className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                        />
                      </label>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Head-loss law inputs — Darcy roughness+fluid+model, or Hazen–Williams C */}
            {pfMethod === "darcy" ? (
              <div>
                <p className="mb-2 text-xs font-medium text-faint">Wall roughness &amp; fluid</p>
                <p className="mb-3 text-[0.7rem] leading-relaxed text-faint">
                  The absolute roughness ε of the pipe wall (0 ⇒ hydraulically smooth) and the fluid&apos;s kinematic
                  viscosity ν fix the friction factor through Re = V·D/ν and the relative roughness ε/D. Water at
                  20 °C is ν ≈ 1.004×10⁻⁶ m²/s. Typical ε: cast iron ≈ 0.045 mm, commercial steel ≈ 0.045, concrete
                  ≈ 0.3–3, drawn PVC ≈ 0.0015.
                </p>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block">
                    <span className="text-xs font-medium text-faint">Roughness ε (mm)</span>
                    <input
                      type="number"
                      step="0.001"
                      min={0}
                      value={pfRoughness}
                      onChange={(e) => setPfRoughness(Number(e.target.value))}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium text-faint">Kinematic viscosity ν (m²/s)</span>
                    <input
                      type="number"
                      step="any"
                      min={0}
                      value={pfNu}
                      onChange={(e) => setPfNu(Number(e.target.value))}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                  </label>
                </div>
                <div className="mt-4">
                  <p className="mb-1 text-xs font-medium text-faint">Turbulent friction factor</p>
                  <p className="mb-2 text-[0.7rem] leading-relaxed text-faint">
                    <strong className="font-semibold text-text">Colebrook–White</strong> — the implicit reference law,
                    iterated to convergence.{" "}
                    <strong className="font-semibold text-text">Swamee–Jain</strong> — the explicit approximation
                    (within ≈2 %), a single closed-form evaluation. In the laminar range (Re ≤ 2300) both defer to
                    f = 64/Re automatically.
                  </p>
                  <div className="inline-flex flex-wrap rounded-md border border-border p-0.5 text-xs">
                    {(
                      [
                        ["colebrook", "Colebrook–White"],
                        ["swamee_jain", "Swamee–Jain"],
                      ] as const
                    ).map(([m, label]) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setPfFrictionModel(m)}
                        className={`h-7 rounded px-2.5 ${pfFrictionModel === m ? "bg-primary text-primary-fg" : "text-muted hover:bg-surface-2"}`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div>
                <p className="mb-2 text-xs font-medium text-faint">Hazen–Williams coefficient</p>
                <p className="mb-3 text-[0.7rem] leading-relaxed text-faint">
                  The roughness coefficient C characterises the pipe surface (higher = smoother). Typical values:
                  new cast iron ≈ 130, ductile iron / cement-lined ≈ 140, PVC / plastic ≈ 150, older tuberculated
                  iron ≈ 80–100. Valid for water only, so no viscosity is needed.
                </p>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block">
                    <span className="text-xs font-medium text-faint">Coefficient C</span>
                    <input
                      type="number"
                      step="5"
                      min={0}
                      value={pfHwC}
                      onChange={(e) => setPfHwC(Number(e.target.value))}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                  </label>
                </div>
              </div>
            )}

            {/* Minor (local) losses — optional */}
            <div>
              <p className="mb-2 text-xs font-medium text-faint">Minor (local) losses — optional</p>
              <p className="mb-3 text-[0.7rem] leading-relaxed text-faint">
                Fittings, bends, valves and entries/exits each add K·V²/2g. Enter the sum ΣK of their loss
                coefficients to include them in the total head; leave 0 for friction (major) loss only.
              </p>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="text-xs font-medium text-faint">Sum of minor-loss coefficients ΣK</span>
                  <input
                    type="number"
                    step="0.5"
                    min={0}
                    value={pfMinorK}
                    onChange={(e) => setPfMinorK(Number(e.target.value))}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
              </div>
            </div>
          </div>
        )}

        {step === 3 && method === "sedimentation" && (
          <div className="space-y-5">
            {/* Solve for */}
            <div>
              <p className="mb-1 text-xs font-medium text-faint">Solve for</p>
              <p className="mb-2 text-[0.7rem] leading-relaxed text-faint">
                <strong className="font-semibold text-text">Removal efficiency</strong> — the fraction of a given
                particle a given basin removes (needs the particle, the flow and the plan area).{" "}
                <strong className="font-semibold text-text">Settling velocity v_s</strong> — a particle&apos;s terminal
                fall velocity in still water (no basin needed).{" "}
                <strong className="font-semibold text-text">Required area</strong> — the surface area (overflow rate)
                a basin needs to <em>completely</em> remove a design particle.{" "}
                <strong className="font-semibold text-text">Smallest particle d*</strong> — the finest particle a
                given basin fully removes.
              </p>
              <div className="inline-flex flex-wrap rounded-md border border-border p-0.5 text-xs">
                {(
                  [
                    ["efficiency", "Removal efficiency"],
                    ["velocity", "Settling velocity v_s"],
                    ["area", "Required area"],
                    ["diameter", "Smallest particle d*"],
                  ] as const
                ).map(([m, label]) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setSedSolveFor(m)}
                    className={`h-7 rounded px-2.5 ${sedSolveFor === m ? "bg-primary text-primary-fg" : "text-muted hover:bg-surface-2"}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Drag law */}
            <div>
              <p className="mb-1 text-xs font-medium text-faint">Drag law</p>
              <p className="mb-2 text-[0.7rem] leading-relaxed text-faint">
                <strong className="font-semibold text-text">Auto</strong> — classify the regime from the particle
                Reynolds number Re_p and use Stokes (Re_p ≤ 1, closed form), the transitional law C_D = 24/Re +
                3/√Re + 0.34 (iterated), or Newton (Re_p ≥ 1000). This is the general, physically correct choice.{" "}
                <strong className="font-semibold text-text">Force Stokes</strong> — hold to Stokes&apos; law
                v_s = g(ρp−ρ)d²/18μ regardless of Re_p; the result is flagged when Re_p &gt; 1 (outside its validity).
              </p>
              <div className="inline-flex flex-wrap rounded-md border border-border p-0.5 text-xs">
                {(
                  [
                    ["auto", "Auto (Stokes → Newton)"],
                    ["stokes", "Force Stokes' law"],
                  ] as const
                ).map(([m, label]) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setSedDragLaw(m)}
                    className={`h-7 rounded px-2.5 ${sedDragLaw === m ? "bg-primary text-primary-fg" : "text-muted hover:bg-surface-2"}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Particle */}
            <div>
              <p className="mb-2 text-xs font-medium text-faint">Particle</p>
              <p className="mb-3 text-[0.7rem] leading-relaxed text-faint">
                {sedSolveFor === "diameter"
                  ? "The grain density fixes the settling law; the diameter is what the solver returns (the smallest particle the basin fully removes)."
                  : "The grain diameter and density. Typical d: silt 0.004–0.06 mm, fine sand 0.06–0.2, grit ≈ 0.2, coarse sand 0.2–2. Grain density: sand / grit ≈ 2650, organic floc ≈ 1010–1400 kg/m³."}
              </p>
              <div className="grid gap-4 sm:grid-cols-2">
                {sedSolveFor !== "diameter" && (
                  <label className="block">
                    <span className="text-xs font-medium text-faint">Particle diameter d (mm)</span>
                    <input
                      type="number"
                      step="0.005"
                      min={0}
                      value={sedDiameter}
                      onChange={(e) => setSedDiameter(Number(e.target.value))}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                  </label>
                )}
                <label className="block">
                  <span className="text-xs font-medium text-faint">Particle density ρp (kg/m³)</span>
                  <input
                    type="number"
                    step="10"
                    min={0}
                    value={sedParticleDensity}
                    onChange={(e) => setSedParticleDensity(Number(e.target.value))}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
              </div>
            </div>

            {/* Fluid */}
            <div>
              <p className="mb-2 text-xs font-medium text-faint">Fluid</p>
              <p className="mb-3 text-[0.7rem] leading-relaxed text-faint">
                By default the water density and viscosity come from the temperature (μ ≈ 1.002×10⁻³ Pa·s at 20 °C,
                1.307×10⁻³ at 10 °C). For a non-water fluid, override either — leave a box at 0 to keep the
                temperature value.
              </p>
              <div className="grid gap-4 sm:grid-cols-3">
                <label className="block">
                  <span className="text-xs font-medium text-faint">Temperature T (°C)</span>
                  <input
                    type="number"
                    step="1"
                    min={0}
                    max={100}
                    value={sedTemperature}
                    onChange={(e) => setSedTemperature(Number(e.target.value))}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Fluid density ρ (kg/m³) — 0 = from T</span>
                  <input
                    type="number"
                    step="1"
                    min={0}
                    value={sedFluidDensity}
                    onChange={(e) => setSedFluidDensity(Number(e.target.value))}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Viscosity μ (Pa·s) — 0 = from T</span>
                  <input
                    type="number"
                    step="any"
                    min={0}
                    value={sedFluidViscosity}
                    onChange={(e) => setSedFluidViscosity(Number(e.target.value))}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
              </div>
            </div>

            {/* Basin & flow — everything except the pure settling-velocity solve */}
            {sedSolveFor !== "velocity" && (
              <div>
                <p className="mb-2 text-xs font-medium text-faint">Basin &amp; flow</p>
                <p className="mb-3 text-[0.7rem] leading-relaxed text-faint">
                  {sedSolveFor === "area"
                    ? "The design flow through the basin; the solver returns the surface area (and overflow rate v_o = Q/A) needed to completely remove the design particle. A depth adds the detention time."
                    : "The design flow and the plan area fix the surface overflow rate v_o = Q/A — the settling velocity of the slowest fully-removed particle. Give the area directly or as length × width; a depth adds the detention time."}
                </p>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block">
                    <span className="text-xs font-medium text-faint">Design flow Q (m³/d)</span>
                    <input
                      type="number"
                      step="100"
                      min={0}
                      value={sedFlow}
                      onChange={(e) => setSedFlow(Number(e.target.value))}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium text-faint">Side water depth H (m) — 0 skips detention time</span>
                    <input
                      type="number"
                      step="0.1"
                      min={0}
                      value={sedDepth}
                      onChange={(e) => setSedDepth(Number(e.target.value))}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                  </label>
                </div>

                {/* Plan area — only when a basin surface is needed (efficiency / diameter) */}
                {(sedSolveFor === "efficiency" || sedSolveFor === "diameter") && (
                  <div className="mt-4">
                    <p className="mb-1 text-xs font-medium text-faint">Basin plan area given as</p>
                    <div className="inline-flex flex-wrap rounded-md border border-border p-0.5 text-xs">
                      {(
                        [
                          ["area", "Surface area A"],
                          ["lw", "Length × width"],
                        ] as const
                      ).map(([m, label]) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setSedAreaInput(m)}
                          className={`h-7 rounded px-2.5 ${sedAreaInput === m ? "bg-primary text-primary-fg" : "text-muted hover:bg-surface-2"}`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                    <div className="mt-3 grid gap-4 sm:grid-cols-2">
                      {sedAreaInput === "area" ? (
                        <label className="block">
                          <span className="text-xs font-medium text-faint">Plan (surface) area A (m²)</span>
                          <input
                            type="number"
                            step="5"
                            min={0}
                            value={sedSurfaceArea}
                            onChange={(e) => setSedSurfaceArea(Number(e.target.value))}
                            className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                          />
                        </label>
                      ) : (
                        <>
                          <label className="block">
                            <span className="text-xs font-medium text-faint">Basin length (m)</span>
                            <input
                              type="number"
                              step="1"
                              min={0}
                              value={sedLength}
                              onChange={(e) => setSedLength(Number(e.target.value))}
                              className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                            />
                          </label>
                          <label className="block">
                            <span className="text-xs font-medium text-faint">Basin width (m)</span>
                            <input
                              type="number"
                              step="1"
                              min={0}
                              value={sedWidth}
                              onChange={(e) => setSedWidth(Number(e.target.value))}
                              className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                            />
                          </label>
                        </>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {!inputsValid ? (
              <p className="flex items-start gap-2 text-xs text-danger">
                <Icon name="shield" size={15} className="mt-px shrink-0" />
                {sedSolveFor === "velocity"
                  ? "Give a positive particle diameter and grain density (denser than the fluid)."
                  : sedSolveFor === "area"
                    ? "Give a positive particle diameter, grain density and design flow. Any fluid override must be lighter than the particle."
                    : sedSolveFor === "diameter"
                      ? "Give a positive grain density, design flow and basin area (or length × width). Any fluid override must be lighter than the particle."
                      : "Give a positive particle diameter, grain density, design flow and basin area (or length × width). Any fluid override must be lighter than the particle."}
              </p>
            ) : (
              <p className="flex items-start gap-2 text-xs text-muted">
                <Icon name="cpu" size={15} className="mt-px shrink-0 text-faint" />
                The settling velocity, particle Reynolds number, drag regime, overflow rate, removal (or required
                area / smallest particle) and the v_s–d settling curve are computed inside the sandboxed engine — not
                here in the browser.
              </p>
            )}
          </div>
        )}

        {step === 3 && method === "truss-joints" && (
          <TrussInputs value={trussValues} onChange={setTrussValues} />
        )}

        {step === 3 && method === "frame-2d" && (
          <FrameInputs value={frameValues} onChange={setFrameValues} />
        )}

        {step === 3 && method === "levelling" && (
          <div className="space-y-5">
            <LevellingExamples onLoad={(id) => {
              const body = levellingCaseBody(id);
              setLvlExampleId(id);
              setLvlMethod(body.lvlMethod as "both" | "rise_fall" | "collimation");
              setLvlDatum(body.lvlDatumRl!);
              setLvlRows(body.lvlStations!.map((row) => ({station: row.station, bs: row.bs ?? null, is: row.intermediate ?? null, fs: row.fs ?? null, distance: row.distance ?? null})));
              setLvlHasClosing(body.lvlClosingRl != null);
              setLvlClosingRl(body.lvlClosingRl ?? 0);
              setLvlAdjust(body.lvlAdjust ?? false);
              setLvlPermissibleMm(body.lvlPermissibleMm ?? 0);
              resetRun();
            }} />
            {/* Reduction method */}
            <div>
              <p className="mb-1 text-xs font-medium text-faint">Reduction method</p>
              <p className="mb-2 text-[0.7rem] leading-relaxed text-faint">
                <strong className="font-semibold text-text">Rise &amp; fall</strong> — difference each reading from the
                previous one of the same set-up; carries the rise/fall arithmetic check.{" "}
                <strong className="font-semibold text-text">Height of collimation</strong> — one plane HPC = RL + BS per
                set-up, RL = HPC − sight; faster for many intermediate sights.{" "}
                <strong className="font-semibold text-text">Both</strong> — reduce by each and prove they agree (the
                collimation identity catches a mis-reduced intermediate sight the ΣBS−ΣFS check misses).
              </p>
              <div className="inline-flex flex-wrap rounded-md border border-border p-0.5 text-xs">
                {(
                  [
                    ["both", "Both"],
                    ["rise_fall", "Rise & fall"],
                    ["collimation", "Height of collimation"],
                  ] as const
                ).map(([m, label]) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => {
                      setLvlMethod(m);
                      resetRun();
                    }}
                    className={`h-7 rounded px-2.5 ${lvlMethod === m ? "bg-primary text-primary-fg" : "text-muted hover:bg-surface-2"}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Datum */}
            <div>
              <label className="block sm:max-w-xs">
                <span className="text-xs font-medium text-faint">Datum reduced level RL₀ (m)</span>
                <input
                  type="number"
                  step="0.001"
                  value={lvlDatum}
                  onChange={(e) => setLvlDatum(Number(e.target.value))}
                  className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                />
              </label>
              <p className="mt-1 text-[0.7rem] leading-relaxed text-faint">
                The known reduced level of the first station (the benchmark), on which the first backsight is taken.
              </p>
            </div>

            {/* Level book */}
            <div>
              <p className="mb-1 text-xs font-medium text-faint">Level book — in booking order</p>
              <p className="mb-2 text-[0.7rem] leading-relaxed text-faint">
                Each station carries only the column(s) it fills. The first row is the datum backsight (BS only); the
                last row is the closing foresight (FS only). An interior row is either a change point (a foresight
                <em> and</em> the backsight that opens the next set-up) or an intermediate sight (IS). Chainage is
                optional, but give it for every row or none — with distances the misclosure is spread by chainage, else
                equally per set-up. Leave a cell blank when it does not apply.
              </p>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-xs text-faint">
                      <th className="pb-2 pr-3 font-medium">Station</th>
                      <th className="pb-2 pr-3 font-medium">BS (m)</th>
                      <th className="pb-2 pr-3 font-medium">IS (m)</th>
                      <th className="pb-2 pr-3 font-medium">FS (m)</th>
                      <th className="pb-2 pr-3 font-medium">Chainage (m)</th>
                      <th className="pb-2" />
                    </tr>
                  </thead>
                  <tbody>
                    {lvlRows.map((r, i) => {
                      const isFirst = i === 0;
                      const isLast = i === lvlRows.length - 1;
                      const bsOn = !isLast; // datum + interior can carry a backsight
                      const isOn = !isFirst && !isLast; // intermediate sights are interior only
                      const fsOn = !isFirst; // interior change points + the closing row
                      const cell = (
                        on: boolean,
                        field: "bs" | "is" | "fs",
                        val: number | null,
                      ) =>
                        on ? (
                          <input
                            type="number"
                            step="0.001"
                            value={val ?? ""}
                            onChange={(e) => setLvlCell(i, field, e.target.value)}
                            className="mono h-9 w-24 rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                          />
                        ) : (
                          <span className="inline-grid h-9 w-24 place-items-center text-faint">—</span>
                        );
                      return (
                        <tr key={i}>
                          <td className="py-1.5 pr-3">
                            <input
                              type="text"
                              value={r.station}
                              onChange={(e) => setLvlStationName(i, e.target.value)}
                              aria-label={`Station ${i + 1} name`}
                              className="mono h-9 w-24 rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                            />
                          </td>
                          <td className="py-1.5 pr-3">{cell(bsOn, "bs", r.bs)}</td>
                          <td className="py-1.5 pr-3">{cell(isOn, "is", r.is)}</td>
                          <td className="py-1.5 pr-3">{cell(fsOn, "fs", r.fs)}</td>
                          <td className="py-1.5 pr-3">
                            <input
                              type="number"
                              step="0.001"
                              value={r.distance ?? ""}
                              onChange={(e) => setLvlCell(i, "distance", e.target.value)}
                              aria-label={`Chainage of station ${i + 1}`}
                              className="mono h-9 w-24 rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                            />
                          </td>
                          <td className="py-1.5">
                            {lvlRows.length > 2 && !isFirst && !isLast ? (
                              <button
                                type="button"
                                onClick={() => removeLvlRow(i)}
                                aria-label={`Remove station ${i + 1}`}
                                className="grid h-8 w-8 place-items-center rounded-md text-faint hover:bg-surface-2 hover:text-danger"
                              >
                                <Icon name="x" size={15} />
                              </button>
                            ) : null}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <button type="button" onClick={addLvlRow} className="btn btn-soft mt-2 h-9">
                <Icon name="plus" size={15} /> Add station
              </button>
            </div>

            {/* Closing benchmark */}
            <div className="rounded-lg border border-border bg-surface-2/40 p-3">
              <label className="flex items-start gap-2.5">
                <input
                  type="checkbox"
                  checked={lvlHasClosing}
                  onChange={(e) => {
                    setLvlHasClosing(e.target.checked);
                    resetRun();
                  }}
                  className="mt-0.5 h-4 w-4 shrink-0 accent-primary"
                />
                <span>
                  <span className="text-sm font-medium">Closes on a benchmark of known RL</span>
                  <span className="mt-0.5 block text-xs text-muted">
                    Turn on when the last station is a benchmark of known reduced level. The engine reports the
                    misclosure (computed − known), checks it against the permissible tolerance, and — if you ask —
                    distributes it so the last adjusted level closes exactly. Leave off to reduce and check an open run.
                  </span>
                </span>
              </label>

              {lvlHasClosing && (
                <div className="mt-3 space-y-3 border-t border-border pt-3">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="block">
                      <span className="text-xs font-medium text-faint">Known closing RL (m)</span>
                      <input
                        type="number"
                        step="0.001"
                        value={lvlClosingRl}
                        onChange={(e) => setLvlClosingRl(Number(e.target.value))}
                        className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-medium text-faint">Permissible misclosure (mm) — 0 to skip</span>
                      <input
                        type="number"
                        step="1"
                        min={0}
                        value={lvlPermissibleMm}
                        onChange={(e) => setLvlPermissibleMm(Number(e.target.value))}
                        className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                      />
                    </label>
                  </div>
                  <label className="flex items-start gap-2.5">
                    <input
                      type="checkbox"
                      checked={lvlAdjust}
                      onChange={(e) => {
                        setLvlAdjust(e.target.checked);
                        resetRun();
                      }}
                      className="mt-0.5 h-4 w-4 shrink-0 accent-primary"
                    />
                    <span>
                      <span className="text-sm font-medium">Distribute the misclosure (adjust)</span>
                      <span className="mt-0.5 block text-xs text-muted">
                        Spread the closing error back through the run — proportional to chainage when every row has a
                        distance, otherwise equally per instrument set-up — so the last adjusted reduced level equals
                        the benchmark. When the error exceeds the stated tolerance, adjustment is withheld and the run is flagged for review.
                      </span>
                    </span>
                  </label>
                </div>
              )}
            </div>

            {!inputsValid ? (
              <p className="flex items-start gap-2 text-xs text-danger">
                <Icon name="shield" size={15} className="mt-px shrink-0" />
                Give a datum RL and a level book of at least two rows: the first a backsight only, the last a foresight
                only, and every interior row either a change point (BS + FS) or an intermediate sight. Chainages must be
                all-or-none and run forward; adjustment needs a closing benchmark.
              </p>
            ) : (
              <p className="flex items-start gap-2 text-xs text-muted">
                <Icon name="cpu" size={15} className="mt-px shrink-0 text-faint" />
                Every reduced level (by both methods), the arithmetic / rise-fall / collimation checks, the misclosure
                and its distribution, and the reduced-level profile are computed — and shown step by step — inside the
                sandboxed engine, not here in the browser.
              </p>
            )}
          </div>
        )}

        {step === 3 && method === "horizontal-curve" && (
          <div className="space-y-5">
            {/* Units */}
            <div>
              <p className="mb-1 text-xs font-medium text-faint">Units</p>
              <p className="mb-2 text-[0.7rem] leading-relaxed text-faint">
                Metric works in km/h and metres (K = 127); US customary in mph and feet (K = 15). The constant K
                folds in gravity and the speed-unit conversion, so the same equation e + f = V²/(K·R) holds in both.
              </p>
              <div className="inline-flex flex-wrap rounded-md border border-border p-0.5 text-xs">
                {(
                  [
                    ["metric", "Metric (km/h, m)"],
                    ["us_customary", "US (mph, ft)"],
                  ] as const
                ).map(([u, label]) => (
                  <button
                    key={u}
                    type="button"
                    onClick={() => setHcUnitSystem(u)}
                    className={`h-7 rounded px-2.5 ${hcUnitSystem === u ? "bg-primary text-primary-fg" : "text-muted hover:bg-surface-2"}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Solve for */}
            <div>
              <p className="mb-1 text-xs font-medium text-faint">Solve for</p>
              <p className="mb-2 text-[0.7rem] leading-relaxed text-faint">
                <strong className="font-semibold text-text">Minimum radius</strong> — the sharpest curve e_max and f_max
                can hold at the design speed (and the super-elevation to build).{" "}
                <strong className="font-semibold text-text">Required super-elevation</strong> — the banking a chosen
                radius needs.{" "}
                <strong className="font-semibold text-text">Safe speed</strong> — the greatest speed a built curve (its
                radius and banking) can carry.{" "}
                <strong className="font-semibold text-text">Side-friction check</strong> — the side friction an existing
                curve demands at speed (is it within f_max?).
              </p>
              <div className="inline-flex flex-wrap rounded-md border border-border p-0.5 text-xs">
                {(
                  [
                    ["min_radius", "Minimum radius"],
                    ["superelevation", "Required super-elevation"],
                    ["safe_speed", "Safe speed"],
                    ["side_friction", "Side-friction check"],
                  ] as const
                ).map(([mode, label]) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setHcSolveFor(mode)}
                    className={`h-7 rounded px-2.5 ${hcSolveFor === mode ? "bg-primary text-primary-fg" : "text-muted hover:bg-surface-2"}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Curve & speed */}
            <div>
              <p className="mb-2 text-xs font-medium text-faint">Curve &amp; speed</p>
              <p className="mb-3 text-[0.7rem] leading-relaxed text-faint">
                {hcSolveFor === "min_radius"
                  ? "Give the design speed; the engine returns the minimum radius and the super-elevation to build there."
                  : hcSolveFor === "superelevation"
                    ? "Give the design speed and the curve radius; the engine returns the super-elevation the curve needs."
                    : hcSolveFor === "safe_speed"
                      ? "Give the built curve — its radius and super-elevation; the engine returns the greatest safe speed."
                      : "Give the built curve and the operating speed; the engine returns the side-friction the curve demands."}
              </p>
              <div className="grid gap-4 sm:grid-cols-3">
                {hcSolveFor !== "safe_speed" ? (
                  <label className="block">
                    <span className="text-xs font-medium text-faint">
                      Design speed V ({hcUnitSystem === "metric" ? "km/h" : "mph"})
                    </span>
                    <input
                      type="number"
                      step="5"
                      min={0}
                      value={hcDesignSpeed}
                      onChange={(e) => setHcDesignSpeed(Number(e.target.value))}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                  </label>
                ) : null}
                {hcSolveFor !== "min_radius" ? (
                  <label className="block">
                    <span className="text-xs font-medium text-faint">
                      Curve radius R ({hcUnitSystem === "metric" ? "m" : "ft"})
                    </span>
                    <input
                      type="number"
                      step="10"
                      min={0}
                      value={hcRadius}
                      onChange={(e) => setHcRadius(Number(e.target.value))}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                  </label>
                ) : null}
                {hcSolveFor === "safe_speed" || hcSolveFor === "side_friction" ? (
                  <label className="block">
                    <span className="text-xs font-medium text-faint">Built super-elevation e</span>
                    <input
                      type="number"
                      step="0.005"
                      value={hcSuperelevation}
                      onChange={(e) => setHcSuperelevation(Number(e.target.value))}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                  </label>
                ) : null}
              </div>
            </div>

            {/* Design limits */}
            <div>
              <p className="mb-2 text-xs font-medium text-faint">Design limits</p>
              <p className="mb-3 text-[0.7rem] leading-relaxed text-faint">
                e_max is the most super-elevation you may build (0.04–0.12 by climate/context; 0.07 is a common
                maximum). Leave f_max at 0 to read the allowable side friction from the AASHTO speed table, or set it
                to override with your own value.
              </p>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="text-xs font-medium text-faint">Max super-elevation e_max</span>
                  <input
                    type="number"
                    step="0.01"
                    min={0}
                    value={hcEMax}
                    onChange={(e) => setHcEMax(Number(e.target.value))}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Side-friction f_max (0 ⇒ AASHTO table)</span>
                  <input
                    type="number"
                    step="0.01"
                    min={0}
                    value={hcSideFrictionMax}
                    onChange={(e) => setHcSideFrictionMax(Number(e.target.value))}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
              </div>
            </div>

            {/* Optional checks */}
            <div>
              <p className="mb-2 text-xs font-medium text-faint">Optional checks</p>
              <p className="mb-3 text-[0.7rem] leading-relaxed text-faint">
                A sight distance S adds the middle-ordinate clearance M = R[1 − cos(S/2R)] — the lateral offset a
                barrier or sightline needs on the inside of the curve. A rotated pavement width and maximum relative
                gradient add the super-elevation runoff length L_r. Leave any at 0 to skip it.
              </p>
              <div className="grid gap-4 sm:grid-cols-4">
                <label className="block">
                  <span className="text-xs font-medium text-faint">
                    Sight distance S ({hcUnitSystem === "metric" ? "m" : "ft"})
                  </span>
                  <input
                    type="number"
                    step="10"
                    min={0}
                    value={hcSightDistance}
                    onChange={(e) => setHcSightDistance(Number(e.target.value))}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">
                    Rotated width w ({hcUnitSystem === "metric" ? "m" : "ft"})
                  </span>
                  <input
                    type="number"
                    step="0.1"
                    min={0}
                    value={hcLaneWidth}
                    onChange={(e) => setHcLaneWidth(Number(e.target.value))}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Lanes rotated n</span>
                  <input
                    type="number"
                    step="1"
                    min={1}
                    value={hcNumLanesRotated}
                    onChange={(e) => setHcNumLanesRotated(Number(e.target.value))}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Relative gradient Δ</span>
                  <input
                    type="number"
                    step="0.001"
                    min={0}
                    value={hcRelativeGradient}
                    onChange={(e) => setHcRelativeGradient(Number(e.target.value))}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
              </div>
            </div>

            {!inputsValid ? (
              <p className="flex items-start gap-2 text-xs text-danger">
                <Icon name="shield" size={15} className="mt-px shrink-0" />
                {hcSolveFor === "min_radius"
                  ? "Enter a positive design speed."
                  : hcSolveFor === "superelevation"
                    ? "Enter a positive design speed and curve radius."
                    : hcSolveFor === "safe_speed"
                      ? "Enter a positive curve radius and its built super-elevation."
                      : "Enter a positive design speed, curve radius and built super-elevation."}
              </p>
            ) : (
              <p className="flex items-start gap-2 text-xs text-muted">
                <Icon name="cpu" size={15} className="mt-px shrink-0 text-faint" />
                The minimum radius, required super-elevation, safe speed or side-friction demand — with the
                no-super-elevation radius, any sight-line clearance and runoff length — are computed inside the
                sandboxed engine, not here in the browser.
              </p>
            )}
          </div>
        )}

        {step === 3 && method === "circular-curve" && (
          <div className="space-y-5">
            <div>
              <p className="mb-1 text-xs font-medium text-faint">Curve geometry</p>
              <p className="mb-3 text-[0.7rem] leading-relaxed text-faint">
                A simple circular horizontal curve is fixed by two numbers: the intersection (deflection) angle Δ
                between the two straights, and the design radius R. From these the engine derives the tangent
                length T = R·tan(Δ/2), the arc length L = R·Δ (Δ in radians), the long chord, the external
                distance and the mid-ordinate. Δ must be between 0 and 180°.
              </p>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="text-xs font-medium text-faint">Deflection angle Δ (°)</span>
                  <input
                    type="number"
                    step="0.5"
                    value={ccDelta}
                    min={0}
                    max={180}
                    onChange={(e) => setCcDelta(Number(e.target.value))}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Radius R (m)</span>
                  <input
                    type="number"
                    step="10"
                    value={ccRadius}
                    min={0}
                    onChange={(e) => setCcRadius(Number(e.target.value))}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
              </div>
            </div>

            <div>
              <p className="mb-2 text-xs font-medium text-faint">Chainage &amp; setting-out interval</p>
              <p className="mb-3 text-[0.7rem] leading-relaxed text-faint">
                The chainage of the intersection point PI locates the curve along the alignment; the engine
                subtracts the tangent to get the PC chainage and adds the arc to get the PT. Pegs are set out at
                each whole multiple of the interval between them, with a deflection angle turned from the back
                tangent — the schedule closes exactly on Δ/2 at the PT.
              </p>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="text-xs font-medium text-faint">PI chainage (m)</span>
                  <input
                    type="number"
                    step="10"
                    value={ccPiStation}
                    onChange={(e) => setCcPiStation(Number(e.target.value))}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Peg interval (m)</span>
                  <input
                    type="number"
                    step="5"
                    value={ccInterval}
                    min={0}
                    onChange={(e) => setCcInterval(Number(e.target.value))}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
              </div>
            </div>

            {!inputsValid ? (
              <p className="flex items-start gap-2 text-xs text-danger">
                <Icon name="shield" size={15} className="mt-px shrink-0" />
                Enter a deflection angle 0 &lt; Δ &lt; 180°, a positive radius and a positive peg interval.
              </p>
            ) : (
              <p className="flex items-start gap-2 text-xs text-muted">
                <Icon name="cpu" size={15} className="mt-px shrink-0 text-faint" />
                The tangent, arc length, long chord, external distance, mid-ordinate, the PC/PT chainages and the
                full deflection-angle setting-out schedule are computed inside the sandboxed engine — not here in
                the browser.
              </p>
            )}
          </div>
        )}

        {step === 3 && method === "do-sag" && (
          <div className="space-y-5">
            <div>
              <p className="mb-1 text-xs font-medium text-faint">Oxygen demand &amp; deficit at the mix point</p>
              <p className="mb-3 text-[0.7rem] leading-relaxed text-faint">
                Conditions just downstream of the outfall, after the waste and stream are fully mixed: the ultimate
                carbonaceous BOD L₀ that will be exerted, the initial DO deficit D₀ (saturation minus the mixed DO),
                and the saturation DO for the river&apos;s temperature and elevation. The engine derives the initial
                DO = DO_sat − D₀ and the self-purification ratio f = k_r / k_d.
              </p>
              <div className="grid gap-4 sm:grid-cols-3">
                <label className="block">
                  <span className="text-xs font-medium text-faint">Ultimate BOD at mix L₀ (mg/L)</span>
                  <input
                    type="number"
                    step="0.5"
                    value={dsL0}
                    min={0}
                    onChange={(e) => setDsL0(Number(e.target.value))}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Initial DO deficit D₀ (mg/L)</span>
                  <input
                    type="number"
                    step="0.5"
                    value={dsD0}
                    min={0}
                    onChange={(e) => setDsD0(Number(e.target.value))}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Saturation DO (mg/L)</span>
                  <input
                    type="number"
                    step="0.1"
                    value={dsDoSat}
                    min={0}
                    onChange={(e) => setDsDoSat(Number(e.target.value))}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
              </div>
            </div>

            <div>
              <p className="mb-1 text-xs font-medium text-faint">Rate constants &amp; travel</p>
              <p className="mb-3 text-[0.7rem] leading-relaxed text-faint">
                First-order deoxygenation k_d and reaeration k_r (base-e, per day); reaeration must exceed
                deoxygenation (k_r &gt; k_d) for the reach to recover. A stream velocity is optional — give it to map
                the critical time to a distance x_c = u·t_c below the outfall, or leave it 0 to report the sag in time
                only.
              </p>
              <div className="grid gap-4 sm:grid-cols-3">
                <label className="block">
                  <span className="text-xs font-medium text-faint">Deoxygenation rate k_d (1/day)</span>
                  <input
                    type="number"
                    step="0.01"
                    value={dsKd}
                    min={0}
                    onChange={(e) => setDsKd(Number(e.target.value))}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Reaeration rate k_r (1/day)</span>
                  <input
                    type="number"
                    step="0.01"
                    value={dsKr}
                    min={0}
                    onChange={(e) => setDsKr(Number(e.target.value))}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Stream velocity u (m/s) — 0 to skip</span>
                  <input
                    type="number"
                    step="0.05"
                    value={dsVelocity}
                    min={0}
                    onChange={(e) => setDsVelocity(Number(e.target.value))}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
              </div>
            </div>

            {!inputsValid ? (
              <p className="flex items-start gap-2 text-xs text-danger">
                <Icon name="shield" size={15} className="mt-px shrink-0" />
                Give a positive BOD load, both rate constants and the saturation DO. The engine enforces the
                model&apos;s validity (k_r &gt; k_d, D₀ ≤ DO_sat) when it runs.
              </p>
            ) : (
              <p className="flex items-start gap-2 text-xs text-muted">
                <Icon name="cpu" size={15} className="mt-px shrink-0 text-faint" />
                The initial DO, self-purification ratio, critical time, critical (maximum) deficit, minimum DO, the
                DO-vs-time profile and (with a velocity) the critical distance are computed inside the sandboxed
                engine — not here in the browser.
              </p>
            )}
          </div>
        )}

        {step === 3 && method === "hydraulic-jump" && (
          <div className="space-y-5">
            <div>
              <p className="mb-1 text-xs font-medium text-faint">Approach flow (supercritical)</p>
              <p className="mb-3 text-[0.7rem] leading-relaxed text-faint">
                The rapid stream entering the jump in a wide rectangular channel: the approach depth y₁ and the unit
                discharge q (flow per metre of width, q = Q/b). The engine forms the approach velocity V₁ = q/y₁ and
                the Froude number Fr₁ = V₁/√(g·y₁); a real jump needs Fr₁ &gt; 1 (supercritical approach).
              </p>
              <div className="grid gap-4 sm:grid-cols-3">
                <label className="block">
                  <span className="text-xs font-medium text-faint">Approach depth y₁ (m)</span>
                  <input
                    type="number"
                    step="0.1"
                    value={hjY1}
                    min={0}
                    onChange={(e) => setHjY1(Number(e.target.value))}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Unit discharge q (m²/s)</span>
                  <input
                    type="number"
                    step="0.5"
                    value={hjQ}
                    min={0}
                    onChange={(e) => setHjQ(Number(e.target.value))}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Gravity g (m/s²)</span>
                  <input
                    type="number"
                    step="0.01"
                    value={hjG}
                    min={0}
                    onChange={(e) => setHjG(Number(e.target.value))}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
              </div>
            </div>

            {!inputsValid ? (
              <p className="flex items-start gap-2 text-xs text-danger">
                <Icon name="shield" size={15} className="mt-px shrink-0" />
                Give a positive approach depth y₁ and unit discharge q. The engine flags a non-supercritical approach
                (Fr₁ ≤ 1) when it runs — a hydraulic jump only forms from supercritical flow.
              </p>
            ) : (
              <p className="flex items-start gap-2 text-xs text-muted">
                <Icon name="cpu" size={15} className="mt-px shrink-0 text-faint" />
                The approach velocity and Froude number, the sequent depth y₂ (Bélanger&apos;s momentum equation), the
                downstream Froude number, the specific energy each side and the head dissipated ΔE, the critical depth
                and the jump classification are computed inside the sandboxed engine — not here in the browser.
              </p>
            )}
          </div>
        )}

        {step === 3 && method === "concrete-strength" && (
          <div className="space-y-5">
            {/* Specimen geometry + statistics are constant across the batch (one mix, one class). */}
            <div className="grid gap-4 sm:grid-cols-3">
              <label className="block">
                <span className="text-xs font-medium text-faint">Specimen geometry</span>
                <select
                  value={csSpecimen}
                  onChange={(e) => setCsSpecimen(e.target.value)}
                  className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                >
                  <option value="cube_150">150 mm cube</option>
                  <option value="cube_100">100 mm cube</option>
                  <option value="cylinder_150x300">150 × 300 mm cylinder</option>
                </select>
              </label>
              <label className="block">
                <span className="text-xs font-medium text-faint">Specified class f_ck (MPa)</span>
                <input
                  type="number"
                  step="1"
                  value={csSpecified}
                  min={0}
                  onChange={(e) => setCsSpecified(Number(e.target.value))}
                  className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-faint">Fractile factor k</span>
                <input
                  type="number"
                  step="0.01"
                  value={csFractileK}
                  min={0}
                  onChange={(e) => setCsFractileK(Number(e.target.value))}
                  className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                />
              </label>
            </div>
            <p className="text-[0.7rem] leading-relaxed text-faint">
              A specified class of 0 leaves the target off the plot and skips the BS EN 206 conformity
              check. k = 1.64 is the 5 % lower-fractile factor from EN 1990 for an assumed-known standard
              deviation; use 1.48 for the EN 206 individual-result criterion basis.
            </p>

            <div>
              <p className="mb-2 text-xs font-medium text-faint">
                Specimens — the peak failure load P (kN) recorded on the compression machine for each cube or
                cylinder. The engine derives the loaded area A from the geometry, the strength f_c = P/A per
                specimen, the mean f_cm, the sample standard deviation s and the characteristic strength f_ck.
              </p>
              <div className="mb-2">
                <ImportTrials method={method} onImport={importTrials} />
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-xs text-faint">
                      <th className="pb-2 font-medium">#</th>
                      <th className="pb-2 font-medium">Failure load P (kN)</th>
                      <th className="pb-2" />
                    </tr>
                  </thead>
                  <tbody>
                    {concreteSpecimens.map((t, i) => (
                      <tr key={i}>
                        <td className="py-1.5 pr-3 text-muted">{i + 1}</td>
                        <td className="py-1.5 pr-3">
                          <input
                            type="number"
                            step="1"
                            value={t.failureLoad}
                            min={0}
                            onChange={(e) => setConcreteSpecimen(i, Number(e.target.value))}
                            className="mono h-9 w-36 rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                          />
                        </td>
                        <td className="py-1.5">
                          {concreteSpecimens.length > 1 ? (
                            <button
                              type="button"
                              onClick={() =>
                                setConcreteSpecimens((prev) => prev.filter((_, idx) => idx !== i))
                              }
                              aria-label={`Remove specimen ${i + 1}`}
                              className="grid h-8 w-8 place-items-center rounded-md text-faint hover:bg-surface-2 hover:text-danger"
                            >
                              <Icon name="x" size={15} />
                            </button>
                          ) : null}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <button
                type="button"
                onClick={() =>
                  setConcreteSpecimens((prev) => [...prev, { failureLoad: 0 }])
                }
                className="btn btn-soft mt-2 h-9"
              >
                <Icon name="plus" size={15} /> Add specimen
              </button>
            </div>

            {!inputsValid ? (
              <p className="flex items-start gap-2 text-xs text-danger">
                <Icon name="shield" size={15} className="mt-px shrink-0" />
                Give a positive fractile factor k and at least one specimen with a positive failure load. The
                sample standard deviation and the estimated characteristic strength need two or more specimens.
              </p>
            ) : (
              <p className="flex items-start gap-2 text-xs text-muted">
                <Icon name="cpu" size={15} className="mt-px shrink-0 text-faint" />
                The loaded area A, each specimen&apos;s strength f_c = P/A, the mean f_cm, the sample standard
                deviation s, the characteristic strength f_ck = f_cm − k·s and the BS EN 206 conformity checks
                are all computed inside the sandboxed engine — not here in the browser.
              </p>
            )}
          </div>
        )}

        {step === 3 && method === "flexural-strength" && (
          <div className="space-y-5">
            {/* Loading config + prism geometry + statistics are constant across the batch. */}
            <div className="grid gap-4 sm:grid-cols-3">
              <label className="block">
                <span className="text-xs font-medium text-faint">Loading configuration</span>
                <select
                  value={flexLoading}
                  onChange={(e) => setFlexLoading(e.target.value)}
                  className="mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                >
                  <option value="third_point">Third-point (four-point)</option>
                  <option value="centre_point">Centre-point (three-point)</option>
                </select>
              </label>
              <label className="block">
                <span className="text-xs font-medium text-faint">Span L (mm)</span>
                <input
                  type="number"
                  step="10"
                  value={flexSpan}
                  min={0}
                  onChange={(e) => setFlexSpan(Number(e.target.value))}
                  className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-faint">Prism width b (mm)</span>
                <input
                  type="number"
                  step="5"
                  value={flexWidth}
                  min={0}
                  onChange={(e) => setFlexWidth(Number(e.target.value))}
                  className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-faint">Prism depth d (mm)</span>
                <input
                  type="number"
                  step="5"
                  value={flexDepth}
                  min={0}
                  onChange={(e) => setFlexDepth(Number(e.target.value))}
                  className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-faint">Specified min f_r (MPa)</span>
                <input
                  type="number"
                  step="0.5"
                  value={flexSpecified}
                  min={0}
                  onChange={(e) => setFlexSpecified(Number(e.target.value))}
                  className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-faint">Fractile factor k</span>
                <input
                  type="number"
                  step="0.01"
                  value={flexFractileK}
                  min={0}
                  onChange={(e) => setFlexFractileK(Number(e.target.value))}
                  className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                />
              </label>
            </div>
            <p className="text-[0.7rem] leading-relaxed text-faint">
              Third-point loading gives f_r = F·L/(b·d²); centre-point gives f_r = 3·F·L/(2·b·d²). A
              specified minimum of 0 skips the acceptance check. k = 1.64 is the 5 % lower-fractile factor
              from EN 1990 for an assumed-known standard deviation.
            </p>

            <div>
              <p className="mb-2 text-xs font-medium text-faint">
                Specimens — the peak failure load F (kN) recorded in the flexure rig for each prism. The
                engine derives the section modulus Z = b·d²/6, the modulus of rupture f_r per specimen, the
                mean f_rm, the sample standard deviation s and the characteristic value f_rk.
              </p>
              <div className="mb-2">
                <ImportTrials method={method} onImport={importTrials} />
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-xs text-faint">
                      <th className="pb-2 font-medium">#</th>
                      <th className="pb-2 font-medium">Failure load F (kN)</th>
                      <th className="pb-2" />
                    </tr>
                  </thead>
                  <tbody>
                    {flexSpecimens.map((t, i) => (
                      <tr key={i}>
                        <td className="py-1.5 pr-3 text-muted">{i + 1}</td>
                        <td className="py-1.5 pr-3">
                          <input
                            type="number"
                            step="0.5"
                            value={t.failureLoad}
                            min={0}
                            onChange={(e) => setFlexSpecimen(i, Number(e.target.value))}
                            className="mono h-9 w-36 rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                          />
                        </td>
                        <td className="py-1.5">
                          {flexSpecimens.length > 1 ? (
                            <button
                              type="button"
                              onClick={() =>
                                setFlexSpecimens((prev) => prev.filter((_, idx) => idx !== i))
                              }
                              aria-label={`Remove specimen ${i + 1}`}
                              className="grid h-8 w-8 place-items-center rounded-md text-faint hover:bg-surface-2 hover:text-danger"
                            >
                              <Icon name="x" size={15} />
                            </button>
                          ) : null}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <button
                type="button"
                onClick={() =>
                  setFlexSpecimens((prev) => [...prev, { failureLoad: 0 }])
                }
                className="btn btn-soft mt-2 h-9"
              >
                <Icon name="plus" size={15} /> Add specimen
              </button>
            </div>

            {!inputsValid ? (
              <p className="flex items-start gap-2 text-xs text-danger">
                <Icon name="shield" size={15} className="mt-px shrink-0" />
                Give a positive span, width, depth and fractile factor k, and at least one specimen with a
                positive failure load. The standard deviation and characteristic value need two or more.
              </p>
            ) : (
              <p className="flex items-start gap-2 text-xs text-muted">
                <Icon name="cpu" size={15} className="mt-px shrink-0 text-faint" />
                The section modulus Z, each specimen&apos;s modulus of rupture f_r, the mean f_rm, the sample
                standard deviation s, the characteristic value f_rk = f_rm − k·s and any specified-minimum
                check are all computed inside the sandboxed engine — not here in the browser.
              </p>
            )}
          </div>
        )}

        {step === 3 && method === "traverse-bowditch" && (
          <div className="space-y-5">
            <TraverseExamples onLoad={(id) => {
              const body = traverseCaseBody(id);
              setTravLegs(body.legs!.map((l) => ({ bearing: l.bearing, length: l.length })));
              setTravStartE(body.startEasting!);
              setTravStartN(body.startNorthing!);
              setTravMinPrecision(body.travMinPrecision ?? 0);
              resetRun();
            }} />
            {/* Start station is fixed for the whole loop (one control point). */}
            <div>
              <p className="mb-1 text-xs font-medium text-faint">Start station coordinates</p>
              <p className="mb-3 text-[0.7rem] leading-relaxed text-faint">
                The known coordinates of the first station, in the same length unit as the leg lengths
                (metres). The adjusted coordinates of every other station are built up from here.
              </p>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="text-xs font-medium text-faint">Easting E₀ (m)</span>
                  <input
                    type="number"
                    step="1"
                    value={travStartE}
                    onChange={(e) => setTravStartE(Number(e.target.value))}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Northing N₀ (m)</span>
                  <input
                    type="number"
                    step="1"
                    value={travStartN}
                    onChange={(e) => setTravStartN(Number(e.target.value))}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
              </div>
            </div>

            <div>
              <p className="mb-2 text-xs font-medium text-faint">
                Legs, in survey order around the loop — the whole-circle bearing (azimuth, clockwise from
                north; 0° = due north) and the horizontal length of each leg. The engine derives each
                latitude ΔN = L·cos θ and departure ΔE = L·sin θ, the closing error and misclosure, the
                Bowditch corrections and the adjusted coordinates.
              </p>
              <div className="mb-2">
                <ImportTrials method={method} onImport={importTrials} />
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-xs text-faint">
                      <th className="pb-2 font-medium">Leg</th>
                      <th className="pb-2 font-medium">Bearing θ (°)</th>
                      <th className="pb-2 font-medium">Length L (m)</th>
                      <th className="pb-2" />
                    </tr>
                  </thead>
                  <tbody>
                    {travLegs.map((l, i) => (
                      <tr key={i}>
                        <td className="py-1.5 pr-3 text-muted">{i + 1}</td>
                        <td className="py-1.5 pr-3">
                          <input
                            type="number"
                            step="0.0001"
                            value={l.bearing}
                            min={0}
                            max={360}
                            onChange={(e) => setTravLeg(i, "bearing", Number(e.target.value))}
                            className="mono h-9 w-32 rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                          />
                        </td>
                        <td className="py-1.5 pr-3">
                          <input
                            type="number"
                            step="0.001"
                            value={l.length}
                            min={0}
                            onChange={(e) => setTravLeg(i, "length", Number(e.target.value))}
                            className="mono h-9 w-32 rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                          />
                        </td>
                        <td className="py-1.5">
                          {travLegs.length > 3 ? (
                            <button
                              type="button"
                              onClick={() => setTravLegs((prev) => prev.filter((_, idx) => idx !== i))}
                              aria-label={`Remove leg ${i + 1}`}
                              className="grid h-8 w-8 place-items-center rounded-md text-faint hover:bg-surface-2 hover:text-danger"
                            >
                              <Icon name="x" size={15} />
                            </button>
                          ) : null}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <button
                type="button"
                onClick={() => setTravLegs((prev) => [...prev, { bearing: 0, length: 100 }])}
                className="btn btn-soft mt-2 h-9"
              >
                <Icon name="plus" size={15} /> Add leg
              </button>
            </div>

            <div>
              <p className="mb-1 text-xs font-medium text-faint">Minimum relative precision (project limit, optional)</p>
              <p className="mb-3 text-[0.7rem] leading-relaxed text-faint">
                The project-specified minimum 1:X the raw closure must meet — e.g. 5000 for 1:5000. The engine
                judges the raw closure against it before any adjustment: if it fails, the adjustment is withheld
                and no adjusted coordinates or area are presented as accepted output. Leave 0 when the project
                sets no limit; the precision is then reported without an acceptance assessment. There is no
                universal tolerance — the limit belongs to the project.
              </p>
              <label className="block">
                <span className="text-xs font-medium text-faint">Minimum 1:X — 0 for no limit</span>
                <input
                  type="number"
                  step="1"
                  min={0}
                  value={travMinPrecision}
                  onChange={(e) => setTravMinPrecision(Number(e.target.value))}
                  className="mono mt-1 h-9 w-32 rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                />
              </label>
            </div>

            {!inputsValid ? (
              <p className="flex items-start gap-2 text-xs text-danger">
                <Icon name="shield" size={15} className="mt-px shrink-0" />
                Give the start coordinates and at least three legs with a positive length (a closed polygon
                traverse).
              </p>
            ) : (
              <p className="flex items-start gap-2 text-xs text-muted">
                <Icon name="cpu" size={15} className="mt-px shrink-0 text-faint" />
                The latitudes and departures, the linear misclosure, the relative precision 1:(P/e), the
                Bowditch corrections, the adjusted coordinates and the enclosed area (shoelace) are all
                computed — and shown step by step — inside the sandboxed engine, not here in the browser.
              </p>
            )}
          </div>
        )}

        {/* Step 5 — Review */}
        {step === 4 && (
          <div className="space-y-4">
            <dl className="divide-y divide-border rounded-lg border border-border">
              {(method === "triaxial"
                ? [
                    ["Domain", cfg.domainName],
                    ["Method", `${cfg.name} · ${cfg.moduleKey} v${cfg.version}`],
                    ["Standard", standard],
                    ["Specimen", `D₀ ${triaxDiameter} mm · L₀ ${triaxLength} mm`],
                    ["Proving ring", `C ${triaxRing} N/div`],
                    ["Specimens", `${specimens.filter((s) => s.cellPressure > 0).length} (raw σ₃, R, ΔL, u)`],
                    ["Envelopes", "effective (σ′) + total (σ), Mohr–Coulomb"],
                  ]
                : method === "beam"
                  ? [
                      ["Domain", cfg.domainName],
                      ["Method", `${cfg.name} · ${cfg.moduleKey} v${cfg.version}`],
                      ["Basis", standard],
                      [
                        "Configuration",
                        beamPreset === "simple"
                          ? "Simply supported (pin + roller)"
                          : beamPreset === "cantilever"
                            ? "Cantilever (fixed end)"
                            : "Custom supports",
                      ],
                      [
                        "Supports",
                        `${effectiveSupports
                          .slice()
                          .sort((a, b) => a.position - b.position)
                          .map((s) => `${s.kind} @ ${s.position} m`)
                          .join(", ")} · ${
                          beamDet.state === "determinate"
                            ? "statically determinate (transverse)"
                            : beamDet.state === "indeterminate"
                              ? `indeterminate (degree ${beamDet.r - 2} transverse)`
                              : "unstable (mechanism)"
                        }`,
                      ],
                      ["Span", `${span} m`],
                      ["Uniform load", udl > 0 ? `${udl} kN/m (full span)` : "none"],
                      [
                        "Distributed bands",
                        beamBands.length
                          ? beamBands
                              .map((b) =>
                                b.wEnd == null || Math.abs(b.wEnd - b.wStart) < 1e-9
                                  ? `${b.wStart} kN/m over ${b.start}–${b.end} m`
                                  : `${b.wStart}→${b.wEnd} kN/m over ${b.start}–${b.end} m`,
                              )
                              .join("; ")
                          : "none",
                      ],
                      [
                        "Point loads",
                        loads.length
                          ? `${loads.length} (${loads.map((l) => `${l.magnitude} kN @ ${l.position} m`).join(", ")})`
                          : "none",
                      ],
                      [
                        "Applied moments",
                        beamMoments.length
                          ? beamMoments.map((m) => `${m.magnitude} kN·m @ ${m.position} m`).join(", ")
                          : "none",
                      ],
                      [
                        "Section & deflection",
                        beamResolvedEI != null
                          ? `E ${beamE} GPa · I ${beamResolvedI.toExponential(3)} m⁴${
                              beamIMode === "section"
                                ? ` (${beamSectionShape === "rectangular" ? `rect ${beamSecB}×${beamSecH} m` : `circ d ${beamSecD} m`})`
                                : ""
                            } · EI ${Math.round(beamResolvedEI).toLocaleString()} kN·m² → δ(x) solved`
                          : "not given → reactions & BMD only",
                      ],
                    ]
                  : method === "atterberg"
                    ? [
                        ["Domain", cfg.domainName],
                        ["Method", `${cfg.name} · ${cfg.moduleKey} v${cfg.version}`],
                        ["Standard", standard],
                        ["LL trials", `${llTrials.length} (Casagrande cup, raw weighings)`],
                        ["PL trials", `${plTrials.length} (thread rolling, raw weighings)`],
                        ["In-situ moisture tin", naturalSpecimen ? "given → liquidity index" : "not given"],
                      ]
                    : method === "compaction"
                      ? [
                          ["Domain", cfg.domainName],
                          ["Method", `${cfg.name} · ${cfg.moduleKey} v${cfg.version}`],
                          ["Standard", standard],
                          ["Mould", `m₁ ${mouldMass} g · V ${mouldVolume} cm³`],
                          ["Compaction points", `${compTrials.length} raw weighings`],
                          ["Specific gravity Gₛ", `${specificGravity}`],
                          ["Density of water ρ_w", `${waterDensity} Mg/m³`],
                        ]
                      : method === "particle-size"
                        ? [
                            ["Domain", cfg.domainName],
                            ["Method", `${cfg.name} · ${cfg.moduleKey} v${cfg.version}`],
                            ["Standard", standard],
                            ["Sieves", `${sieves.filter((s) => s.size > 0).length} apertures`],
                            ["Pan (fines)", panMass > 0 ? `${panMass} g` : "none"],
                            ["Boundaries", "fines 0.063 mm · sand/gravel 2 mm"],
                          ]
                        : method === "direct-shear"
                          ? [
                              ["Domain", cfg.domainName],
                              ["Method", `${cfg.name} · ${cfg.moduleKey} v${cfg.version}`],
                              ["Standard", standard],
                              ["Box / ring", `L ${boxSide} mm · C ${provingRing} N/div`],
                              [
                                "Specimens",
                                `${shearSpecimens.filter((s) => s.normalLoad > 0 && s.shearRingReading > 0).length} (raw N, R → peak strength)`,
                              ],
                              ["Envelope", "linear Mohr–Coulomb (least squares)"],
                            ]
                          : method === "rc-beam-flexure"
                            ? [
                                ["Domain", cfg.domainName],
                                ["Method", `${cfg.name} · ${cfg.moduleKey} v${cfg.version}`],
                                ["Standard", rcCode === "ACI" ? "ACI 318 (Building Code Requirements for Structural Concrete)" : standard],
                                [
                                  "Code · solve for",
                                  `${rcCodeLabel(rcCode)} · ${rcSolveFor === "steel" ? "required steel (design)" : "moment capacity (analysis)"}`,
                                ],
                                [
                                  "Section",
                                  rcShape === "rectangular"
                                    ? `rectangular · b = ${rcB} mm · d = ${rcD} mm`
                                    : `${rcShape}-beam · b_f = ${rcBf} · h_f = ${rcHf} · b_w = ${rcBw} · d = ${rcD} mm`,
                                ],
                                [
                                  rcSolveFor === "steel" ? "Demand" : "Reinforcement",
                                  rcSolveFor === "steel"
                                    ? `M_Ed = ${rcMEd} kN·m${rcDPrime > 0 ? ` · d′ = ${rcDPrime} mm` : ""}`
                                    : `A_s = ${rcAs} mm²${rcAsPrime > 0 ? ` · A_s′ = ${rcAsPrime} mm² @ d′ = ${rcDPrime} mm` : ""}`,
                                ],
                                [
                                  "Materials",
                                  rcCode === "ACI"
                                    ? `f′_c = ${rcFck} MPa · f_y = ${rcFyk} MPa`
                                    : rcCode === "BS8110"
                                      ? `f_cu = ${rcFck} MPa · f_y = ${rcFyk} MPa`
                                      : `f_ck = ${rcFck} MPa · f_yk = ${rcFyk} MPa`,
                                ],
                              ]
                            : method === "rc-beam-shear"
                            ? [
                                ["Domain", cfg.domainName],
                                ["Method", `${cfg.name} · ${cfg.moduleKey} v${cfg.version}`],
                                ["Standard", rsCode === "ACI" ? "ACI 318 (Building Code Requirements for Structural Concrete)" : standard],
                                [
                                  "Code · solve for",
                                  `${rcCodeLabel(rsCode)} · ${rsSolveFor === "links" ? "required links (design)" : "shear capacity (analysis)"}`,
                                ],
                                [
                                  "Section",
                                  `${rsShape === "rectangular" ? "rectangular" : `${rsShape}-beam`} · b_w = ${rsBw} mm · d = ${rsD} mm`,
                                ],
                                [
                                  rsSolveFor === "links" ? "Demand" : "Links",
                                  rsSolveFor === "links"
                                    ? `${rsCode === "ACI" ? "V_u" : "V_Ed"} = ${rsVEd} kN`
                                    : `A_sw = ${rsAsw} mm² @ s = ${rsS} mm`,
                                ],
                                [
                                  "Materials",
                                  rsCode === "ACI"
                                    ? `f′_c = ${rsFck} MPa · f_yt = ${rsFywk} MPa`
                                    : rsCode === "BS8110"
                                      ? `f_cu = ${rsFck} MPa · f_yv = ${rsFywk} MPa · A_sl = ${rsAsl} mm²`
                                      : `f_ck = ${rsFck} MPa · f_ywk = ${rsFywk} MPa · α_cc = ${rsAlphaCc}${rsAsl > 0 ? ` · A_sl = ${rsAsl} mm²` : ""}`,
                                ],
                              ]
                            : method === "concrete-strength"
                              ? [
                                  ["Domain", cfg.domainName],
                                  ["Method", `${cfg.name} · ${cfg.moduleKey} v${cfg.version}`],
                                  ["Standard", standard],
                                  [
                                    "Specimen",
                                    csSpecimen === "cube_150"
                                      ? "150 mm cube"
                                      : csSpecimen === "cube_100"
                                        ? "100 mm cube"
                                        : "150 × 300 mm cylinder",
                                  ],
                                  [
                                    "Specimens",
                                    `${concreteSpecimens.filter((s) => s.failureLoad > 0).length} (raw failure loads)`,
                                  ],
                                  [
                                    "Statistics",
                                    `k = ${csFractileK}${csSpecified > 0 ? ` · specified f_ck ${csSpecified} MPa` : " · no class specified"}`,
                                  ],
                                ]
                              : method === "manning"
                                ? [
                                    ["Domain", cfg.domainName],
                                    ["Method", `${cfg.name} · ${cfg.moduleKey} v${cfg.version}`],
                                    ["Basis", standard],
                                    [
                                      "Section",
                                      mnShape === "circular"
                                        ? `circular · D = ${mnDiameter} m`
                                        : mnShape === "rectangular"
                                          ? `rectangular · b = ${mnB} m`
                                          : mnShape === "triangular"
                                            ? `triangular · z = ${mnZ}H:1V`
                                            : `trapezoidal · b = ${mnB} m · z = ${mnZ}H:1V`,
                                    ],
                                    [
                                      "Solve for",
                                      mnSolveFor === "Q"
                                        ? "Discharge Q"
                                        : mnSolveFor === "normal_depth"
                                          ? "Normal depth y_n"
                                          : mnSolveFor === "slope"
                                            ? "Bed slope S"
                                            : "Roughness n",
                                    ],
                                    ...(mnSolveFor !== "Q" ? [["Target Q", `${mnTargetQ} m³/s`]] : []),
                                    ...(mnSolveFor !== "normal_depth" ? [["Flow depth y", `${mnY} m`]] : []),
                                    ...(mnSolveFor !== "roughness" ? [["Roughness n", `${mnN}`]] : []),
                                    ...(mnSolveFor !== "slope" ? [["Bed slope S", `${mnS} m/m`]] : []),
                                  ]
                                : method === "traverse-bowditch"
                                  ? [
                                    ["Domain", cfg.domainName],
                                    ["Method", `${cfg.name} · ${cfg.moduleKey} v${cfg.version}`],
                                    ["Standard", standard],
                                    ["Start station", `E₀ ${travStartE} m · N₀ ${travStartN} m`],
                                    [
                                      "Legs",
                                      `${travLegs.filter((l) => l.length > 0).length} (bearing · length, closed loop)`,
                                    ],
                                    [
                                      "Minimum relative precision",
                                      travMinPrecision > 0 ? `1:${travMinPrecision} (raw closure judged before adjustment)` : "Not supplied — precision reported without an acceptance check",
                                    ],
                                    ["Adjustment", "Bowditch (compass) rule → closed coordinates + area"],
                                  ]
                                  : method === "do-sag"
                                    ? [
                                        ["Domain", cfg.domainName],
                                        ["Method", `${cfg.name} · ${cfg.moduleKey} v${cfg.version}`],
                                        ["Standard", standard],
                                        [
                                          "Mix point",
                                          `L₀ ${dsL0} · D₀ ${dsD0} · DO_sat ${dsDoSat} mg/L`,
                                        ],
                                        ["Rate constants", `k_d ${dsKd} /day · k_r ${dsKr} /day`],
                                        [
                                          "Stream velocity",
                                          dsVelocity > 0
                                            ? `${dsVelocity} m/s → critical distance x_c`
                                            : "not given (time only)",
                                        ],
                                      ]
                                    : method === "hydraulic-jump"
                                    ? [
                                        ["Domain", cfg.domainName],
                                        ["Method", `${cfg.name} · ${cfg.moduleKey} v${cfg.version}`],
                                        ["Standard", standard],
                                        ["Approach flow", `y₁ ${hjY1} m · q ${hjQ} m²/s`],
                                        ["Gravity g", `${hjG} m/s²`],
                                        [
                                          "Result",
                                          "sequent depth y₂, energy loss ΔE, jump classification",
                                        ],
                                      ]
                                    : method === "flexural-strength"
                                    ? [
                                        ["Domain", cfg.domainName],
                                        ["Method", `${cfg.name} · ${cfg.moduleKey} v${cfg.version}`],
                                        ["Standard", standard],
                                        [
                                          "Loading",
                                          flexLoading === "centre_point"
                                            ? "Centre-point (three-point)"
                                            : "Third-point (four-point)",
                                        ],
                                        ["Section", `L ${flexSpan} mm · b ${flexWidth} mm · d ${flexDepth} mm`],
                                        [
                                          "Specimens",
                                          `${flexSpecimens.filter((s) => s.failureLoad > 0).length} · k ${flexFractileK}${flexSpecified > 0 ? ` · min f_r ${flexSpecified} MPa` : ""}`,
                                        ],
                                        [
                                          "Result",
                                          "modulus of rupture f_rm, characteristic f_rk, acceptance",
                                        ],
                                      ]
                                    : method === "column-buckling"
                                    ? [
                                        ["Domain", cfg.domainName],
                                        ["Method", `${cfg.name} · ${cfg.moduleKey} v${cfg.version}`],
                                        ["Standard", standard],
                                        [
                                          "Design method",
                                          colMethod === "euler"
                                            ? "Euler (elastic critical load)"
                                            : colMethod === "ec3"
                                            ? "EC3 §6.3.1 (design resistance)"
                                            : "AISC 360 §E3 (design strength)",
                                        ],
                                        [
                                          "Section",
                                          colShape === "custom"
                                            ? `E ${colE} GPa · I ${colI} mm⁴ · A ${colA} mm²`
                                            : colShape === "rectangular"
                                            ? `E ${colE} GPa · ${colB}×${colH} mm rectangle`
                                            : colShape === "solid_circular"
                                            ? `E ${colE} GPa · ⌀${colD} mm solid`
                                            : `E ${colE} GPa · ⌀${colD} mm × ${colT} mm tube`,
                                        ],
                                        colSolveFor === "capacity"
                                          ? [
                                              "Length & restraint",
                                              `L ${colL} mm · ${COL_END_LABELS[colEnd] ?? colEnd}`,
                                            ]
                                          : [
                                              "Target & restraint",
                                              `${colTarget} kN · ${COL_END_LABELS[colEnd] ?? colEnd}`,
                                            ],
                                        ...(colSolveFor === "capacity" && colAxial > 0
                                          ? [["Applied load", `N_Ed ${colAxial} kN (utilisation check)`]]
                                          : []),
                                        colMethod === "euler"
                                          ? [
                                              "Yield check",
                                              colYield > 0 ? `f_y ${colYield} MPa` : "not given (elastic only)",
                                            ]
                                          : colMethod === "ec3"
                                          ? [
                                              "Material & curve",
                                              `f_y ${colYield} MPa · curve ${colBucklingCurve} · γ_M1 ${colGammaM1}`,
                                            ]
                                          : ["Material", `F_y ${colYield} MPa · φ_c 0.90 (LRFD)`],
                                        [
                                          "Result",
                                          (colSolveFor === "max_length" ? "maximum length L_max, " : "") +
                                            (colMethod === "euler"
                                              ? "Euler load P_cr, critical stress σ_cr, slenderness λ"
                                              : colMethod === "ec3"
                                              ? "design resistance N_b,Rd, reduction χ, slenderness λ̄"
                                              : "design strength φ_c·P_n, critical stress F_cr, slenderness λ"),
                                        ],
                                      ]
                                    : method === "load-combinations"
                                    ? [
                                        ["Domain", cfg.domainName],
                                        ["Method", `${cfg.name} · ${cfg.moduleKey} v${cfg.version}`],
                                        ["Standard", lcCode === "ASCE7" ? "ASCE/SEI 7-16, §2.3 (LRFD) / §2.4 (ASD)" : standard],
                                        [
                                          "Code · effect",
                                          `${lcCodeLabel(lcCode)} · ${lcEffectLabel} (${lcEffectUnit})`,
                                        ],
                                        ...(lcCode === "EC0"
                                          ? [["Imposed category", `${lcCategory} (EN 1990 Table A1.1)`]]
                                          : []),
                                        ...lcCases.map((c) => [
                                          `${c.name} (${c.type})`,
                                          `${c.value} ${lcEffectUnit}${c.linkLabel ? ` — linked from ${c.linkLabel}` : ""}`,
                                        ]),
                                        [
                                          "Result",
                                          lcCode === "ASCE7"
                                            ? "governing LRFD and ASD design effects, all 16 combinations"
                                            : lcCode === "BS8110"
                                              ? "governing ULS (Table 2.1) and SLS characteristic effects"
                                              : "governing ULS (Eq. 6.10) and SLS characteristic / frequent / quasi-permanent effects",
                                        ],
                                      ]
                                    : method === "rc-column"
                                    ? [
                                        ["Domain", cfg.domainName],
                                        ["Method", `${cfg.name} · ${cfg.moduleKey} v${cfg.version}`],
                                        ["Standard", rcolCode === "ACI" ? "ACI 318 (Building Code Requirements for Structural Concrete)" : standard],
                                        [
                                          "Code · solve for",
                                          `${rcCodeLabel(rcolCode)} · ${rcolSolveFor === "check" ? "check demand (utilisation)" : "moment capacity at N_Ed"}`,
                                        ],
                                        [
                                          "Section",
                                          rcolShape === "rectangular"
                                            ? `rectangular · b ${rcolB} × h ${rcolH} mm · A_s1 ${rcolAs1}/A_s2 ${rcolAs2} mm²`
                                            : `circular · ⌀${rcolD} mm · ${rcolNBars} bars · A_s,tot ${rcolAsTotal} mm²`,
                                        ],
                                        ["Cover", `${rcolCover} mm to bar centre`],
                                        [
                                          rcolSolveFor === "check" ? "Demand" : "Axial load",
                                          rcolSolveFor === "check"
                                            ? `N_Ed ${rcolNEd} kN · M_Ed ${rcolMEd} kN·m`
                                            : `N_Ed ${rcolNEd} kN`,
                                        ],
                                        [
                                          "Materials",
                                          rcolCode === "ACI"
                                            ? `f′_c ${rcolFck} MPa · f_y ${rcolFyk} MPa`
                                            : rcolCode === "BS8110"
                                              ? `f_cu ${rcolFck} MPa · f_y ${rcolFyk} MPa`
                                              : `f_ck ${rcolFck} MPa · f_yk ${rcolFyk} MPa`,
                                        ],
                                        [
                                          "Result",
                                          rcolSolveFor === "check"
                                            ? "utilisation of (N_Ed, M_Ed) against the N–M envelope"
                                            : "moment capacity M_Rd at N_Ed + interaction anchors (N₀, balanced, M₀, N_t)",
                                        ],
                                      ]
                                    : method === "rc-section"
                                    ? [
                                        ["Domain", cfg.domainName],
                                        ["Method", `${cfg.name} · ${cfg.moduleKey} v${cfg.version}`],
                                        ["Standard", rcSecCode === "ACI" ? "ACI 318 (Building Code Requirements for Structural Concrete)" : standard],
                                        [
                                          "Section",
                                          `rectangular · b ${rcSecB} × h ${rcSecH} mm · d ${rcSecD} mm · cover ${rcSecCover} mm`,
                                        ],
                                        [
                                          "Reinforcement",
                                          `A_s ${rcSecAs} mm² · A_s′ ${rcSecAs2} mm² · links A_sw ${rcSecAsw} mm² @ ${rcSecS} mm`,
                                        ],
                                        [
                                          "Materials",
                                          rcSecCode === "ACI"
                                            ? `f′_c ${rcSecFck} MPa · f_y ${rcSecFyk} MPa`
                                            : rcSecCode === "BS8110"
                                              ? `f_cu ${rcSecFck} MPa · f_y ${rcSecFyk} MPa`
                                              : `f_ck ${rcSecFck} MPa · f_yk ${rcSecFyk} MPa`,
                                        ],
                                        [
                                          "Demands",
                                          `N_Ed ${rcSecNEd} kN · M_Ed ${rcSecMEd} kN·m · V_Ed ${rcSecVEd} kN${rcSecMEd === 0 && rcSecVEd === 0 ? " (capacities only — no utilisation check)" : ""}`,
                                        ],
                                        [
                                          "Result",
                                          "flexural capacity M_Rd, shear resistance V_Rd, N–M capacity at N_Ed, combined utilisation verdict",
                                        ],
                                      ]
                                    : method === "bearing-capacity"
                                    ? [
                                        ["Domain", cfg.domainName],
                                        ["Method", `${cfg.name} · ${cfg.moduleKey} v${cfg.version}`],
                                        [
                                          "Standard",
                                          bcMethod === "ec7"
                                            ? "BS EN 1997-1 (Eurocode 7) Annex D"
                                            : standard,
                                        ],
                                        [
                                          "Method · solve for",
                                          `${
                                            bcMethod === "terzaghi"
                                              ? "Terzaghi (1943)"
                                              : bcMethod === "ec7"
                                              ? "Eurocode 7"
                                              : "Meyerhof (1963)"
                                          } · ${bcShape} · ${
                                            bcDrainage === "undrained" ? "undrained (φ=0)" : "drained"
                                          } · ${bcSolveFor === "footing_size" ? "size the footing" : "bearing capacity"}`,
                                        ],
                                        bcSolveFor === "footing_size"
                                          ? [
                                              "Required load",
                                              bcShape === "rectangular"
                                                ? `Q ${bcQ} kN · L/B ${bcLBRatio}`
                                                : `Q ${bcQ} kN${bcShape === "strip" ? "/m run" : ""}`,
                                            ]
                                          : [
                                              "Footing size",
                                              bcShape === "rectangular"
                                                ? `B ${bcB} × L ${bcL} m`
                                                : bcShape === "circular"
                                                ? `⌀ ${bcB} m`
                                                : `B ${bcB} m${bcShape === "strip" ? " (per m run)" : ""}`,
                                            ],
                                        ["Founding depth & soil", `D_f ${bcDf} m · γ ${bcGamma} kN/m³`],
                                        [
                                          "Strength",
                                          bcDrainage === "undrained"
                                            ? `c_u ${bcC} kPa`
                                            : `c′ ${bcC} kPa · φ′ ${bcPhi}°`,
                                        ],
                                        ...(bcWaterTableDepth >= 0
                                          ? [["Water table", `d_w ${bcWaterTableDepth} m · γ_sat ${bcGammaSat} kN/m³`]]
                                          : []),
                                        ...(bcAlpha > 0 ? [["Load inclination", `α ${bcAlpha}° from vertical`]] : []),
                                        [
                                          "Safety",
                                          bcMethod === "ec7"
                                            ? `EC7 · γ_φ ${bcGammaPhi} · γ_c ${bcGammaC} · γ_cu ${bcGammaCu}`
                                            : `FS ${bcFS}`,
                                        ],
                                        [
                                          "Result",
                                          bcSolveFor === "footing_size"
                                            ? "least footing width B, factors N_c/N_q/N_γ, capacities"
                                            : bcMethod === "ec7"
                                            ? "design resistance q_Rd, factors N_c/N_q/N_γ, utilisation"
                                            : "ultimate q_ult, net q_net, allowable q_allow & load Q_allow, factors N_c/N_q/N_γ",
                                        ],
                                      ]
                                    : method === "lateral-earth-pressure"
                                    ? [
                                        ["Domain", cfg.domainName],
                                        ["Method", `${cfg.name} · ${cfg.moduleKey} v${cfg.version}`],
                                        [
                                          "Standard",
                                          lepMethod === "coulomb"
                                            ? "Coulomb (1776) · Das, Ch. 13"
                                            : "Rankine (1857) · Das, Ch. 13",
                                        ],
                                        [
                                          "Method · state · solve for",
                                          `${lepMethod === "coulomb" ? "Coulomb" : "Rankine"} · ${
                                            lepCondition === "at_rest" ? "at-rest (K₀)" : lepCondition
                                          } · ${lepSolveFor === "wall_stability" ? "wall stability" : "earth thrust"}`,
                                        ],
                                        ["Wall & backfill", `H ${lepH} m · γ ${lepGamma} kN/m³`],
                                        [
                                          "Strength",
                                          lepCondition === "at_rest" && lepK0 > 0
                                            ? `K₀ ${lepK0} (given)${lepC > 0 ? ` · c′ ${lepC} kPa` : ""}`
                                            : `φ′ ${lepPhi}°${lepC > 0 ? ` · c′ ${lepC} kPa` : ""}${
                                                lepCondition === "at_rest" ? ` · OCR ${lepOCR}` : ""
                                              }`,
                                        ],
                                        ...(lepBeta > 0 ? [["Backfill slope", `β ${lepBeta}°`]] : []),
                                        ...(lepMethod === "coulomb"
                                          ? [
                                              [
                                                "Wall interface",
                                                `δ ${lepDelta}°${lepWallBatter !== 0 ? ` · batter θ ${lepWallBatter}°` : ""}`,
                                              ],
                                            ]
                                          : []),
                                        ...(lepSurcharge > 0 ? [["Surcharge", `q ${lepSurcharge} kPa`]] : []),
                                        ...(lepWaterTableDepth >= 0
                                          ? [["Water table", `d_w ${lepWaterTableDepth} m · γ_sat ${lepGammaSat} kN/m³`]]
                                          : []),
                                        ...(lepSolveFor === "wall_stability"
                                          ? [
                                              [
                                                "Gravity wall",
                                                `B ${lepBaseWidth} m · γ_wall ${lepWallUnitWeight} kN/m³${
                                                  lepBaseFriction >= 0 ? ` · δ_b ${lepBaseFriction}°` : " · δ_b = φ′"
                                                }${lepBaseAdhesion > 0 ? ` · c_b ${lepBaseAdhesion} kPa` : ""}${
                                                  lepPassiveToeDepth > 0 ? ` · D_p ${lepPassiveToeDepth} m` : ""
                                                }`,
                                              ],
                                            ]
                                          : []),
                                        [
                                          "Result",
                                          lepSolveFor === "wall_stability"
                                            ? "coefficient K, thrust P & line of action ȳ, then FoS overturning/sliding, eccentricity e, toe/heel bearing pressures"
                                            : `coefficient ${
                                                lepCondition === "at_rest"
                                                  ? "K₀"
                                                  : lepCondition === "passive"
                                                  ? "K_p"
                                                  : "K_a"
                                              }, pressure profile σ_h down the wall, resultant thrust P & line of action ȳ${
                                                lepCondition === "active" && lepC > 0 ? ", tension-crack depth z_c" : ""
                                              }`,
                                        ],
                                      ]
                                    : method === "slope-stability"
                                    ? [
                                        ["Domain", cfg.domainName],
                                        ["Method", `${cfg.name} · ${cfg.moduleKey} v${cfg.version}`],
                                        ["Standard", standard],
                                        [
                                          "Method · solve for",
                                          `${
                                            ssMethod === "planar"
                                              ? "Culmann planar wedge"
                                              : ssMethod === "slices"
                                              ? "Method of slices (Bishop & Fellenius)"
                                              : "Infinite slope"
                                          } · ${
                                            ssSolveFor === "critical_height"
                                              ? ssMethod === "infinite"
                                                ? "critical slip depth"
                                                : "critical height"
                                              : "factor of safety"
                                          }`,
                                        ],
                                        ["Slope", `β ${ssSlopeAngleDeg}° · γ ${ssGamma} kN/m³`],
                                        [
                                          "Strength",
                                          `φ′ ${ssPhi}°${ssC > 0 ? ` · c′ ${ssC} kPa` : " (cohesionless)"}`,
                                        ],
                                        ssMethod === "infinite"
                                          ? ["Slip depth", `z ${ssZ} m`]
                                          : ["Slope height", `H ${ssH} m`],
                                        ...(ssMethod === "slices"
                                          ? [
                                              [
                                                "Trial circle",
                                                `centre (${ssCircleX}, ${ssCircleY}) · R ${ssCircleR} m · ${ssNSlices} slices`,
                                              ],
                                            ]
                                          : []),
                                        ...(ssRu > 0 ? [["Pore pressure", `rᵤ ${ssRu}`]] : []),
                                        ...(ssSeepageParallel
                                          ? [["Seepage", `parallel · γ_sat ${ssGammaSat} kN/m³`]]
                                          : []),
                                        ...(ssSurcharge > 0 ? [["Surcharge", `q ${ssSurcharge} kPa`]] : []),
                                        ...(ssSolveFor === "critical_height" && ssMethod !== "slices"
                                          ? [["Target FS", `${ssTargetFs}`]]
                                          : []),
                                        [
                                          "Result",
                                          ssMethod === "slices"
                                            ? "Fellenius & Bishop factors of safety, driving moment ΣW·sinα, the trial circle & slice table"
                                            : ssSolveFor === "critical_height"
                                            ? `the critical ${ssMethod === "infinite" ? "slip depth z_c" : "height H_c"} at FS = ${ssTargetFs}, with the FS-vs-angle curve`
                                            : `factor of safety FS${
                                                ssMethod === "infinite"
                                                  ? ", σ_n, u, τ, τ_f"
                                                  : ", critical plane θ_cr, driving/resisting forces"
                                              }, swept over the angle`,
                                        ],
                                      ]
                                    : method === "circular-curve"
                                    ? [
                                        ["Domain", cfg.domainName],
                                        ["Method", `${cfg.name} · ${cfg.moduleKey} v${cfg.version}`],
                                        ["Standard", standard],
                                        ["Deflection angle Δ", `${ccDelta}°`],
                                        ["Radius R", `${ccRadius} m`],
                                        ["PI chainage", `${ccPiStation} m`],
                                        ["Peg interval", `${ccInterval} m`],
                                      ]
                                    : method === "horizontal-curve"
                                    ? [
                                        ["Domain", cfg.domainName],
                                        ["Method", `${cfg.name} · ${cfg.moduleKey} v${cfg.version}`],
                                        ["Standard", standard],
                                        [
                                          "Units",
                                          hcUnitSystem === "metric"
                                            ? "Metric — km/h, m (K = 127)"
                                            : "US customary — mph, ft (K = 15)",
                                        ],
                                        [
                                          "Solve for",
                                          hcSolveFor === "min_radius"
                                            ? "Minimum radius R_min (+ super-elevation to build)"
                                            : hcSolveFor === "superelevation"
                                            ? "Required super-elevation e"
                                            : hcSolveFor === "safe_speed"
                                            ? "Greatest safe speed V_safe"
                                            : "Side-friction check (demand f vs f_max)",
                                        ],
                                        ...(hcSolveFor !== "safe_speed"
                                          ? [["Design speed V", `${hcDesignSpeed} ${hcUnitSystem === "metric" ? "km/h" : "mph"}`]]
                                          : []),
                                        ...(hcSolveFor !== "min_radius"
                                          ? [["Curve radius R", `${hcRadius} ${hcUnitSystem === "metric" ? "m" : "ft"}`]]
                                          : []),
                                        ...(hcSolveFor === "safe_speed" || hcSolveFor === "side_friction"
                                          ? [["Built super-elevation e", `${hcSuperelevation}`]]
                                          : []),
                                        [
                                          "Design limits",
                                          `e_max ${hcEMax}${
                                            hcSideFrictionMax > 0
                                              ? ` · f_max ${hcSideFrictionMax}`
                                              : " · f_max from AASHTO speed table"
                                          }`,
                                        ],
                                        ...(hcSightDistance > 0
                                          ? [["Sight distance S", `${hcSightDistance} ${hcUnitSystem === "metric" ? "m" : "ft"}`]]
                                          : []),
                                        ...(hcLaneWidth > 0 && hcRelativeGradient > 0
                                          ? [
                                              [
                                                "Runoff",
                                                `w ${hcLaneWidth} ${hcUnitSystem === "metric" ? "m" : "ft"} · ${hcNumLanesRotated} lane(s) · Δ ${hcRelativeGradient}`,
                                              ],
                                            ]
                                          : []),
                                        [
                                          "Result",
                                          `${
                                            hcSolveFor === "min_radius"
                                              ? "minimum radius R_min, the super-elevation e to build there and the no-super-elevation radius R_nc"
                                              : hcSolveFor === "superelevation"
                                              ? "required super-elevation e (with the side friction f mobilised) and R_nc"
                                              : hcSolveFor === "safe_speed"
                                              ? "greatest safe speed V_safe the built curve can carry"
                                              : "side-friction demand f and its utilisation against f_max — is the curve safe at speed?"
                                          }, with the e-vs-R design chart${
                                            hcSightDistance > 0 ? "; sight-line clearance M" : ""
                                          }${
                                            hcLaneWidth > 0 && hcRelativeGradient > 0 ? "; super-elevation runoff length L_r" : ""
                                          }`,
                                        ],
                                      ]
                                    : method === "pipe-flow"
                                    ? [
                                        ["Domain", cfg.domainName],
                                        ["Method", `${cfg.name} · ${cfg.moduleKey} v${cfg.version}`],
                                        ["Standard", standard],
                                        [
                                          "Head-loss law",
                                          pfMethod === "darcy"
                                            ? `Darcy–Weisbach (${pfFrictionModel === "swamee_jain" ? "Swamee–Jain" : "Colebrook–White"})`
                                            : "Hazen–Williams",
                                        ],
                                        [
                                          "Solve for",
                                          pfSolveFor === "head_loss"
                                            ? "Friction (+ minor) head loss hf"
                                            : pfSolveFor === "flow"
                                            ? "Discharge Q the available head drives"
                                            : "Smallest diameter D within the head budget",
                                        ],
                                        ["Length L", `${pfLength} m`],
                                        ...(pfSolveFor !== "diameter"
                                          ? [["Diameter D", `${pfDiameter} m`]]
                                          : []),
                                        ...(pfSolveFor === "head_loss"
                                          ? [
                                              [
                                                "Flow",
                                                pfFlowInput === "Q"
                                                  ? `Q = ${pfDischarge} m³/s`
                                                  : `V = ${pfVelocity} m/s`,
                                              ],
                                            ]
                                          : []),
                                        ...(pfSolveFor === "diameter"
                                          ? [["Required discharge Q", `${pfDischarge} m³/s`]]
                                          : []),
                                        ...(pfSolveFor !== "head_loss"
                                          ? [["Available head hf", `${pfHfAvailable} m`]]
                                          : []),
                                        ...(pfMethod === "darcy"
                                          ? [
                                              ["Roughness ε", `${pfRoughness} mm`],
                                              ["Viscosity ν", `${pfNu} m²/s`],
                                            ]
                                          : [["Coefficient C", `${pfHwC}`]]),
                                        ...(pfMinorK > 0 ? [["Minor losses ΣK", `${pfMinorK}`]] : []),
                                        [
                                          "Result",
                                          pfSolveFor === "head_loss"
                                            ? "friction head loss hf (total head with minor losses), velocity V, Reynolds number Re and friction factor f, on the Moody chart"
                                            : pfSolveFor === "flow"
                                            ? "the discharge Q the head drives, with V, Re and f, on the system head–discharge curve"
                                            : "the smallest bore D that holds the loss within the available head, with V, Re and f",
                                        ],
                                      ]
                                    : method === "sedimentation"
                                    ? [
                                        ["Domain", cfg.domainName],
                                        ["Method", `${cfg.name} · ${cfg.moduleKey} v${cfg.version}`],
                                        ["Standard", standard],
                                        [
                                          "Solve for",
                                          sedSolveFor === "efficiency"
                                            ? "Removal efficiency of a given particle in a given basin"
                                            : sedSolveFor === "velocity"
                                            ? "Terminal settling velocity v_s of a particle"
                                            : sedSolveFor === "area"
                                            ? "Surface area / overflow rate to fully remove a design particle"
                                            : "Smallest particle d* the basin fully removes",
                                        ],
                                        [
                                          "Drag law",
                                          sedDragLaw === "stokes"
                                            ? "Force Stokes' law (flagged if Re_p > 1)"
                                            : "Auto — Stokes / transitional / Newton by Re_p",
                                        ],
                                        ...(sedSolveFor !== "diameter"
                                          ? [["Particle diameter d", `${sedDiameter} mm`]]
                                          : []),
                                        ["Particle density ρp", `${sedParticleDensity} kg/m³`],
                                        [
                                          "Fluid",
                                          sedFluidDensity > 0 || sedFluidViscosity > 0
                                            ? `${sedFluidDensity > 0 ? `ρ = ${sedFluidDensity} kg/m³` : `ρ from ${sedTemperature} °C`} · ${sedFluidViscosity > 0 ? `μ = ${sedFluidViscosity} Pa·s` : `μ from ${sedTemperature} °C`}`
                                            : `water at ${sedTemperature} °C`,
                                        ],
                                        ...(sedSolveFor !== "velocity"
                                          ? [["Design flow Q", `${sedFlow} m³/d`]]
                                          : []),
                                        ...(sedSolveFor === "efficiency" || sedSolveFor === "diameter"
                                          ? [
                                              [
                                                "Basin plan area",
                                                sedAreaInput === "area"
                                                  ? `A = ${sedSurfaceArea} m²`
                                                  : `${sedLength} × ${sedWidth} m (A = ${sedLength * sedWidth} m²)`,
                                              ],
                                            ]
                                          : []),
                                        ...(sedSolveFor !== "velocity" && sedDepth > 0
                                          ? [["Side water depth H", `${sedDepth} m`]]
                                          : []),
                                        [
                                          "Result",
                                          sedSolveFor === "efficiency"
                                            ? "removal % with v_s, overflow rate v_o, Re_p and (with a depth) detention time, on the v_s–d settling curve"
                                            : sedSolveFor === "velocity"
                                            ? "terminal settling velocity v_s with Re_p, the drag regime and C_D, on the v_s–d settling curve"
                                            : sedSolveFor === "area"
                                            ? "required surface area A and overflow rate v_o (design v_o = v_s) with Re_p and detention time"
                                            : "the smallest fully-removed particle d* with v_o, v_s and Re_p, on the settling curve",
                                        ],
                                      ]
                                    : method === "truss-joints"
                                    ? [["Method", cfg.name], ["Standard", standard], ...trussReviewRows(trussValues)]
                                    : method === "frame-2d"
                                    ? [["Method", cfg.name], ["Standard", standard], ...frameReviewRows(frameValues)]
                                    : method === "levelling"
                                    ? [
                                        ["Domain", cfg.domainName],
                                        ["Method", `${cfg.name} · ${cfg.moduleKey} v${cfg.version}`],
                                        ["Standard", standard],
                                        [
                                          "Reduction method",
                                          lvlMethod === "both"
                                            ? "Both — rise-and-fall + height of collimation (cross-checked)"
                                            : lvlMethod === "rise_fall"
                                            ? "Rise & fall"
                                            : "Height of collimation",
                                        ],
                                        ["Datum RL₀", `${lvlDatum} m`],
                                        [
                                          "Level book",
                                          `${lvlRows.length} stations · ${lvlRows.filter((r) => r.bs != null).length} instrument set-up(s)`,
                                        ],
                                        lvlRows.every((r) => r.distance != null)
                                          ? [
                                              "Chainage",
                                              `${lvlRows[0].distance} → ${lvlRows[lvlRows.length - 1].distance} m (misclosure spread by distance)`,
                                            ]
                                          : ["Chainage", "not given (misclosure spread equally per set-up)"],
                                        ...(lvlHasClosing
                                          ? [
                                              ["Closing benchmark RL", `${lvlClosingRl} m`],
                                              ...(lvlPermissibleMm > 0
                                                ? [["Permissible misclosure", `${lvlPermissibleMm} mm`]]
                                                : []),
                                              [
                                                "Adjust",
                                                lvlAdjust
                                                  ? "Yes — distribute the misclosure to close exactly"
                                                  : "No — report the misclosure only",
                                              ],
                                            ]
                                          : [["Closing", "open run (reduce and check only)"]]),
                                        [
                                          "Result",
                                          `every reduced level${lvlMethod === "both" ? " by both methods" : ""}, the arithmetic${
                                            lvlMethod !== "rise_fall" ? " / collimation" : ""
                                          } check${
                                            lvlHasClosing
                                              ? lvlAdjust
                                                ? ", the misclosure and adjusted levels that close on the benchmark"
                                                : ", the misclosure against the permissible tolerance"
                                              : ""
                                          }, on the reduced-level profile`,
                                        ],
                                      ]
                                    : method === "consolidation"
                                    ? [
                                        ["Domain", cfg.domainName],
                                        ["Method", `${cfg.name} · ${cfg.moduleKey} v${cfg.version}`],
                                        ["Standard", standard],
                                        [
                                          "Solve for",
                                          consSolveFor === "settlement"
                                            ? "Primary consolidation settlement Sc"
                                            : consSolveFor === "time"
                                            ? "Time to reach a target degree U"
                                            : consSolveFor === "degree"
                                            ? "Degree U at an elapsed time (with S(t) = U·Sc)"
                                            : "cv back-figured from an oedometer test",
                                        ],
                                        ...(consSolveFor === "settlement"
                                          ? [
                                              [
                                                "Compressibility model",
                                                consMethod === "index"
                                                  ? "indices Cc / Cr on the e–log σ' line"
                                                  : "volume compressibility mv",
                                              ],
                                              ["Layer thickness H₀", `${consH0} m`],
                                              [
                                                "Loading",
                                                consSigmaF > 0
                                                  ? `σ'₀ ${consSigma0} kPa → σ'f ${consSigmaF} kPa`
                                                  : `σ'₀ ${consSigma0} kPa + Δσ' ${consDeltaSigma} kPa`,
                                              ],
                                              ...(consMethod === "index"
                                                ? [
                                                    [
                                                      "Soil compressibility",
                                                      `e₀ ${consE0} · Cc ${consCc}${consCr > 0 ? ` · Cr ${consCr}` : " · Cr = Cc/10"}`,
                                                    ],
                                                    consSigmaP > 0
                                                      ? ["Preconsolidation σ'p", `${consSigmaP} kPa (over-consolidated)`]
                                                      : ["Stress history", "normally consolidated (σ'p not set)"],
                                                  ]
                                                : [["Soil compressibility", `mv ${consMv} m²/MN`]]),
                                            ]
                                          : []),
                                        ...(consSolveFor === "time" || consSolveFor === "degree"
                                          ? [
                                              ["Layer thickness H₀", `${consH0} m`],
                                              ["Coefficient cv", `${consCv} m²/yr`],
                                              [
                                                "Drainage",
                                                consDrainage === "double"
                                                  ? "double (H_dr = H₀/2)"
                                                  : "single (H_dr = H₀)",
                                              ],
                                              consSolveFor === "time"
                                                ? ["Target degree U", `${consTargetU} %`]
                                                : ["Elapsed time t", `${consTimeT} yr`],
                                              ...(consE0 > 0 &&
                                              consSigma0 > 0 &&
                                              consCc > 0 &&
                                              (consDeltaSigma > 0 || consSigmaF > 0)
                                                ? [
                                                    [
                                                      "S(t) soil",
                                                      `e₀ ${consE0} · Cc ${consCc} · ${
                                                        consSigmaF > 0
                                                          ? `σ'₀ ${consSigma0}→σ'f ${consSigmaF} kPa`
                                                          : `σ'₀ ${consSigma0} + Δσ' ${consDeltaSigma} kPa`
                                                      }`,
                                                    ],
                                                  ]
                                                : []),
                                            ]
                                          : []),
                                        ...(consSolveFor === "cv"
                                          ? [
                                              ["Specimen height", `${consSpecHeight} mm`],
                                              [
                                                "Fitting point",
                                                consFitU === 90
                                                  ? "t₉₀ (Taylor √-time, T = 0.848)"
                                                  : "t₅₀ (Casagrande log-time, T = 0.197)",
                                              ],
                                              ["Fitting time", `${consFitTime} min`],
                                              [
                                                "Specimen drainage",
                                                consSpecDrainage === "double" ? "double (H/2)" : "single (H)",
                                              ],
                                            ]
                                          : []),
                                        [
                                          "Result",
                                          consSolveFor === "settlement"
                                            ? "primary settlement Sc, vertical strain ε_v, void-ratio change Δe, final stress σ'f and OCR, with the e–log σ' compression curve"
                                            : consSolveFor === "time"
                                            ? "the time t to reach U, its time factor T_v and drainage path H_dr, on the U–T_v curve"
                                            : consSolveFor === "degree"
                                            ? "the degree U at t (with S(t) = U·Sc when soil is given), its T_v and H_dr, on the U–T_v curve"
                                            : "the coefficient of consolidation cv from the oedometer fitting, on the U–T_v curve",
                                        ],
                                      ]
                                    : [
                                        ["Domain", cfg.domainName],
                                        ["Method", `${cfg.name} · ${cfg.moduleKey} v${cfg.version}`],
                                        ["Standard", standard],
                                        [
                                          "Grades",
                                          `g₁ = ${vcG1} % · g₂ = ${vcG2} % (${vcG1 > vcG2 ? "crest" : "sag"})`,
                                        ],
                                        ["Curve length L", `${vcLength} m`],
                                        ["PVI", `station ${vcPviSta} m · elevation ${vcPviElev} m`],
                                      ]
              ).map(([k, v]) => (
                <div key={k} className="flex items-center justify-between gap-4 px-4 py-2.5 text-sm">
                  <dt className="text-muted">{k}</dt>
                  <dd className="text-right font-medium">{v}</dd>
                </div>
              ))}
            </dl>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-xs font-medium text-faint">Assumptions to be applied</span>
              {reviewAssumptions.map((a) => (
                <Chip key={a} variant="assumption">{a}</Chip>
              ))}
            </div>
            <p className="flex items-start gap-2 rounded-lg bg-surface-2 p-3 text-xs text-muted">
              <Icon name="shield" size={16} className="mt-px shrink-0 text-accent" />
              On run, a deterministic Python module computes the result and returns a step-by-step
              Worked Calculation you can re-check by hand — no black-box math.
            </p>
          </div>
        )}

        {/* Step 6 — Run */}
        {step === 5 && (
          <div>
            {!ran ? (
              <div className="flex flex-col items-center py-8 text-center">
                <span className="grid h-14 w-14 place-items-center rounded-full bg-primary-soft text-primary">
                  <Icon name={loading ? "activity" : "cpu"} size={26} className={loading ? "animate-spin" : ""} />
                </span>
                <h2 className="mt-4 text-lg font-semibold">
                  {loading ? (waking ? "Waking the engine…" : "Computing…") : "Ready to compute"}
                </h2>
                <p className="mt-1 max-w-md text-sm text-muted">
                  {loading ? (
                    waking ? (
                      <>The engine sleeps when idle — it takes up to a minute to wake. Your inputs are queued; nothing to click.</>
                    ) : (
                      <>Running <span className="mono">{cfg.moduleKey}</span> in the sandboxed engine and building the Worked Calculation.</>
                    )
                  ) : (
                    <>Runs <span className="mono">{cfg.moduleKey}</span> against your inputs. The result is deterministic and fully cited to {standard}.</>
                  )}
                </p>
                <button
                  type="button"
                  onClick={run}
                  disabled={loading || !inputsValid}
                  className="btn btn-primary mt-5 h-11 px-6 disabled:opacity-60"
                >
                  <Icon name="activity" size={18} className={loading ? "animate-spin" : ""} />
                  {loading ? "Running…" : "Run analysis"}
                </button>
                {queueCard ? <div className="mt-5 w-full max-w-md text-left">{queueCard}</div> : null}
              </div>
            ) : source === "engine" && result ? (
              <div className="space-y-4 fade-in">
                <Chip variant="verified" icon="cpu">Computed live by the Python engine</Chip>
                {guided ? (
                  <GuidedSolvePanel example={result} onExit={() => setGuided(false)} />
                ) : (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-surface-2/40 p-3">
                      <p className="text-sm text-muted">
                        <span className="font-medium text-text">Solve it yourself?</span> Walk
                        through each worked step — pick the formula or the value, checked against
                        the engine&apos;s own numbers.
                      </p>
                      <button
                        type="button"
                        onClick={() => setGuided(true)}
                        className="btn btn-soft h-10"
                      >
                        <Icon name="target" size={16} /> Solve it step by step
                      </button>
                    </div>
                    <VerifiablePanel example={result} unitPreferences={unitPreferences} />
                  </>
                )}

                {/* Save to project — persists the analysis + all its provenance */}
                <SaveToProject
                  projects={projects}
                  projectSlug={projectSlug}
                  onProjectChange={setProjectSlug}
                  onSave={save}
                  onSaveToNew={saveToNew}
                  saving={saving}
                  saveState={saveState}
                  saveAttempt={saveAttempt}
                />

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setRan(false);
                      setSaveState({ kind: "idle" });
                      setStep(3);
                    }}
                    className="btn btn-ghost h-10"
                  >
                    Edit inputs
                  </button>
                </div>
              </div>
            ) : (
              /* Honest failure — the engine did NOT compute the entered inputs.
                 We never present a bundled example as the user's result. */
              <div className="space-y-4 fade-in">
                {unavailable?.reason === "unreachable" ? (
                  /* Cold-start: the engine is asleep/unreachable. Auto-wake it,
                     count down, and rerun automatically once it's live. */
                  <>
                  <EngineWakePanel
                    message={
                      unavailable.message ??
                      "The compute engine couldn't be reached, so your inputs weren't calculated."
                    }
                    detail={unavailable.detail}
                    rerunning={loading}
                    onRerun={run}
                    onEditInputs={() => {
                      setRan(false);
                      setSaveState({ kind: "idle" });
                      setStep(3);
                    }}
                    onToggleExample={() => setShowExample((v) => !v)}
                    showingExample={showExample}
                  />
                  {queueCard}
                  </>
                ) : (
                <div className="rounded-lg border border-danger bg-danger-soft/50 p-4">
                  <div className="flex items-start gap-3">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-danger-soft text-danger">
                      <Icon name="x" size={20} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <h2 className="text-base font-semibold text-text">Analysis didn&apos;t run</h2>
                      <p className="mt-1 text-sm text-muted">
                        {unavailable?.message ??
                          "The compute engine didn't return a result for these inputs."}
                      </p>
                      {unavailable?.detail ? (
                        <details className="mt-2">
                          <summary className="cursor-pointer text-xs font-medium text-faint hover:text-muted">
                            Technical detail
                          </summary>
                          <pre className="mono mt-1 max-h-40 overflow-auto rounded-md bg-surface-2 p-2 text-[0.7rem] leading-relaxed text-muted">
                            {unavailable.detail}
                          </pre>
                        </details>
                      ) : null}
                      <p className="mt-2 text-xs text-faint">
                        Your inputs weren&apos;t changed. OmniCiv won&apos;t show made-up numbers — rerun once
                        the engine is available, or open a worked example to see what this method produces
                        for standard reference inputs.
                      </p>
                    </div>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <button type="button" onClick={run} disabled={loading} className="btn btn-primary h-10">
                      <Icon name="refresh" size={16} className={loading ? "animate-spin" : ""} />
                      {loading ? "Rerunning…" : "Rerun analysis"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowExample((v) => !v)}
                      className="btn btn-soft h-10"
                    >
                      <Icon name="book" size={16} />
                      {showExample ? "Hide worked example" : "View a worked example"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setRan(false);
                        setSaveState({ kind: "idle" });
                        setStep(3);
                      }}
                      className="btn btn-ghost h-10"
                    >
                      Edit inputs
                    </button>
                  </div>
                </div>
                )}

                {/* Opt-in, clearly-labelled worked example — NOT the user's result */}
                {showExample ? (
                  <div className="space-y-2 fade-in">
                    <div className="flex items-start gap-2 rounded-lg border border-info bg-info-soft/60 p-3 text-xs text-muted">
                      <Icon name="book" size={15} className="mt-px shrink-0 text-info" />
                      <span>
                        This is a bundled, <strong className="text-text">hand-verified worked example</strong> for{" "}
                        {cfg.name} using standard reference inputs — <strong className="text-text">not</strong> a
                        calculation of the values you entered. It shows the exact steps, figure and citations this
                        method produces when the engine runs.
                      </span>
                    </div>
                    <VerifiablePanel example={fallbackExample} unitPreferences={unitPreferences} />
                  </div>
                ) : null}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Wizard nav — pinned so Back/Continue are always reachable without
          scrolling past a long test list. `sticky` keeps it near the bottom of
          the viewport while its container is in view (html uses overflow-x:clip,
          not a scroll container, so sticky descendants work). On < lg it rides
          above the fixed bottom TabBar (lg:hidden, ~56px + safe-area); on lg+ the
          TabBar is gone so it sits closer to the edge. Enable/disable logic is
          unchanged: Back off on step 0, Continue off on Inputs when invalid. */}
      {!(step === 5 && ran) && (
        <div className="sticky bottom-[calc(4rem+env(safe-area-inset-bottom))] z-20 mt-4 flex items-center justify-between gap-3 rounded-xl border border-border bg-surface/90 px-3 py-2.5 shadow-md backdrop-blur lg:bottom-4">
          <button type="button" onClick={back} disabled={step === 0} className="btn btn-ghost h-10 disabled:opacity-40">
            <Icon name="arrow-right" size={16} className="rotate-180" /> Back
          </button>
          {step < STEPS.length - 1 ? (
            <button
              type="button"
              onClick={next}
              disabled={step === 3 && !inputsValid}
              className="btn btn-primary h-10 disabled:opacity-40"
            >
              Continue <Icon name="arrow-right" size={16} />
            </button>
          ) : null}
        </div>
      )}
    </div>
  );
}

/** The save-to-project control shown under a computed result. Saves into an
 *  existing project, or names a brand-new one inline (no detour to /projects). */
function SaveToProject({
  projects,
  projectSlug,
  onProjectChange,
  onSave,
  onSaveToNew,
  saving,
  saveState,
  saveAttempt,
}: {
  projects: WizardProject[];
  projectSlug: string;
  onProjectChange: (slug: string) => void;
  onSave: (rearm?: boolean) => void;
  onSaveToNew: (name: string, rearm?: boolean) => void;
  saving: boolean;
  saveState: SaveState;
  saveAttempt: number;
}) {
  // With no projects yet, the only option is to name a new one.
  const [mode, setMode] = useState<"existing" | "new">(
    projects.length === 0 ? "new" : "existing",
  );
  const [newName, setNewName] = useState("");

  // Retry the save exactly as the user last set it up — used by the cold-start
  // wake strip to auto-save the moment the engine is back. rearm:false so the
  // strip doesn't remount itself mid-retry (which would double-fire the save).
  const retrySave = () => {
    if (mode === "existing" && projectSlug) onSave(false);
    else if (newName.trim()) onSaveToNew(newName, false);
  };

  if (saveState.kind === "saved") {
    return (
      <div className="flex flex-col gap-2 rounded-lg border border-accent bg-accent-soft/50 p-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="flex items-center gap-2 text-sm font-medium text-accent">
          <Icon name="check" size={17} /> Saved to {saveState.projectName}
        </p>
        <div className="flex flex-wrap gap-2">
          <Link
            href={`/projects/${saveState.projectSlug}/analyses` as Route}
            className="btn btn-primary h-9"
          >
            <Icon name="beaker" size={15} /> View analyses
          </Link>
          <AddToReportMenu
            projectSlug={saveState.projectSlug}
            analysisSlug={saveState.analysisSlug}
            size="sm"
            tone="soft"
          />
        </div>
      </div>
    );
  }

  const inputCls =
    "h-10 flex-1 rounded-md border border-border bg-surface px-3 text-sm outline-none focus:border-primary";

  return (
    <div className="rounded-lg border border-border p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Icon name="folder" size={16} className="text-primary" />
          <p className="text-sm font-medium">Save to a project</p>
        </div>
        {projects.length > 0 ? (
          <div className="flex rounded-md border border-border p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setMode("existing")}
              className={`rounded px-2.5 py-1 font-medium transition-colors ${mode === "existing" ? "bg-primary text-primary-fg" : "text-muted hover:text-text"}`}
            >
              Existing
            </button>
            <button
              type="button"
              onClick={() => setMode("new")}
              className={`rounded px-2.5 py-1 font-medium transition-colors ${mode === "new" ? "bg-primary text-primary-fg" : "text-muted hover:text-text"}`}
            >
              ＋ New project
            </button>
          </div>
        ) : null}
      </div>
      <p className="mt-1 text-xs text-muted">
        Persists this result with its inputs, every worked step, the citation and the input hash — recomputed
        server-side so the stored numbers are the engine&apos;s, not the browser&apos;s.
      </p>

      {mode === "existing" && projects.length > 0 ? (
        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
          <select
            value={projectSlug}
            onChange={(e) => onProjectChange(e.target.value)}
            className={inputCls}
            aria-label="Project"
          >
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => onSave()}
            disabled={saving || !projectSlug}
            className="btn btn-primary h-10 px-5 disabled:opacity-60"
          >
            <Icon name={saving ? "activity" : "upload"} size={16} className={saving ? "animate-spin" : ""} />
            {saving ? "Saving…" : "Save analysis"}
          </button>
        </div>
      ) : (
        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
          <input
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="New project name — e.g. Riverside Bridge"
            aria-label="New project name"
            className={inputCls}
            onKeyDown={(e) => {
              if (e.key === "Enter" && newName.trim() && !saving) onSaveToNew(newName);
            }}
          />
          <button
            type="button"
            onClick={() => onSaveToNew(newName)}
            disabled={saving || !newName.trim()}
            className="btn btn-primary h-10 px-5 disabled:opacity-60"
          >
            <Icon name={saving ? "activity" : "plus"} size={16} className={saving ? "animate-spin" : ""} />
            {saving ? "Creating…" : "Create & save"}
          </button>
        </div>
      )}

      {saveState.kind === "error" ? (
        saveState.canWake ? (
          // Cold start on save: the run succeeded earlier but the engine slept
          // before this save re-ran it. Auto-wake and retry the save on boot,
          // mirroring the run-failure panel — no dead error line.
          <EngineWakeInline
            key={saveAttempt}
            onReady={retrySave}
            busy={saving}
            busyLabel={mode === "new" ? "Creating…" : "Saving…"}
            retryLabel={mode === "new" ? "Create & save now" : "Save now"}
          />
        ) : (
          <p className="mt-2 flex items-start gap-2 text-xs text-danger">
            <Icon name="shield" size={14} className="mt-px shrink-0" /> {saveState.message}
          </p>
        )
      ) : null}
    </div>
  );
}
