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
import {
  PAD_FOOTING_ACI_EXAMPLE,
  PAD_FOOTING_EC2_EXAMPLE,
  PAD_FOOTING_EXAMPLE,
} from "@/lib/compute/pad-footing-example";
import { RC_SLAB_DDM_EXAMPLE } from "@/lib/compute/rc-slab-ddm-example";
import {
  RC_SLAB_ACI_EXAMPLE,
  RC_SLAB_EC2_EXAMPLE,
  RC_SLAB_EXAMPLE,
} from "@/lib/compute/rc-slab-example";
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
import { MANNING_EXAMPLE } from "@/lib/compute/manning-example";
import { CONCRETE_STRENGTH_EXAMPLE } from "@/lib/compute/concrete-strength-example";
import { TRAVERSE_BOWDITCH_EXAMPLE } from "@/lib/compute/traverse-bowditch-example";
import { CIRCULAR_CURVE_EXAMPLE } from "@/lib/compute/circular-curve-example";
import { VERTICAL_CURVE_EXAMPLE } from "@/lib/compute/vertical-curve-example";
import { HORIZONTAL_CURVE_EXAMPLE } from "@/lib/compute/horizontal-curve-example";
import { PAVEMENT_TRAFFIC_EXAMPLE } from "@/lib/compute/pavement-traffic-example";
import { PAVEMENT_FLEXIBLE_EXAMPLE } from "@/lib/compute/pavement-flexible-example";
import { PAVEMENT_RIGID_EXAMPLE } from "@/lib/compute/pavement-rigid-example";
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
import {
  PILE_CAPACITY_ACI_EXAMPLE,
  PILE_CAPACITY_EC7_EXAMPLE,
  PILE_CAPACITY_EXAMPLE,
} from "@/lib/compute/pile-capacity-example";
import { LATERAL_EARTH_PRESSURE_EXAMPLE } from "@/lib/compute/lateral-earth-pressure-example";
import { SLOPE_STABILITY_EXAMPLE } from "@/lib/compute/slope-stability-example";
import { CONSOLIDATION_EXAMPLE } from "@/lib/compute/consolidation-example";
import { SOIL_PHASE_ENGINE_EXAMPLE } from "@/lib/compute/soil-phase-example";
import { PILE_GROUP_ENGINE_EXAMPLE } from "@/lib/compute/pile-group-example";
import { PIPE_FLOW_EXAMPLE } from "@/lib/compute/pipe-flow-example";
import { SEDIMENTATION_EXAMPLE } from "@/lib/compute/sedimentation-example";
import { TRUSS_EXAMPLE } from "@/lib/compute/truss-example";
import { FRAME_EXAMPLE } from "@/lib/compute/frame-example";
import { TrussInputs } from "@/components/analyses/TrussInputs";
import { FrameInputs } from "@/components/analyses/FrameInputs";
import { NumberField } from "@/components/analyses/NumberField";
import {
  isFiniteNum,
  isNonNeg,
  isNonZero,
  isPos,
  numGte,
  numLt,
  numLte,
} from "@/components/analyses/numberInput";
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
  value: number | null;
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
  | "pile-capacity"
  | "phase-relationships"
  | "pile-group"
  | "lateral-earth-pressure"
  | "slope-stability"
  | "consolidation"
  | "rc-beam-flexure"
  | "pad-footing"
  | "rc-slab"
  | "rc-slab-ddm"
  | "steel-beam"
  | "tension-member"
  | "bolted-connection"
  | "manning"
  | "concrete-strength"
  | "traverse-bowditch"
  | "circular-curve"
  | "vertical-curve"
  | "horizontal-curve"
  | "pavement-traffic"
  | "pavement-flexible"
  | "pavement-rigid"
  | "rapid-sand-filter"
  | "disinfection-ct"
  | "rational-runoff"
  | "unit-hydrograph"
  | "flood-frequency"
  | "infiltration"
  | "hydrostatic-pressure"
  | "venturi-meter"
  | "axial-stress"
  | "bending-stress"
  | "shear-stress"
  | "torsion"
  | "beam-calculus"
  | "linear-system-2x2"
  | "beam-ode"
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
  "pile-capacity": {
    alias: "pile-capacity",
    moduleKey: "geotech.pile_capacity",
    version: "0.1.0",
    domainKey: "geotechnical",
    domainName: "Geotechnical",
    domainIcon: "layers",
    name: "Axial pile capacity (single pile, BS 8004 / EC7 / ACI)",
    summary:
      "Shaft friction plus end bearing for a single pile by the α-method in clay or the β-method in sand, factored per code — a global factor of safety under BS 8004 and ACI, partial factors (γ_cu, γ_φ, ξ, γ_t) under Eurocode 7 §7. Solve for the capacity of a given pile, or the least pile length that carries a required load, with utilisation against the applied load. An optional pile-cap check treats the cap as a pad on piles (bending at the column face, one-way shear, punching and face shear to BS 8110-1 §3.11, EC2 §6.4 or ACI 318 Ch. 13). Single pile only — groups, lateral loading, negative skin friction and settlement are out of scope.",
    outputs: "Q_s, Q_b, Q_ult, Q_all / R_c;d, L_req, U, FS_mob, cap U",
    standardHeader: "Governing standard",
    standard: PILE_CAPACITY_EXAMPLE.provenance.standard,
    standardBlurb:
      "BS 8004 for the geotechnical capacity under the Nigerian category (BS 8110-1 §3.11 for the pile-cap check); BS EN 1997-1 §7 with EC2 §6.4 for the European category; ACI 318 Ch. 13 for the US category, with the α/β static methods as in Das, Geotechnical Engineering. The basis is attached to the analysis and cited on every number the engine returns, before any computation runs.",
    example: PILE_CAPACITY_EXAMPLE,
  },
  "phase-relationships": {
    alias: "phase-relationships",
    moduleKey: "geotech.phase_relationships",
    version: "0.1.0",
    domainKey: "geotechnical",
    domainName: "Geotechnical",
    domainIcon: "layers",
    name: "Phase relationships",
    summary:
      "Void ratio, porosity, degree of saturation and unit weights from the mass–volume phase diagram.",
    outputs: "n, S_r, γ_d, γ",
    standardHeader: "Governing standard",
    standard: SOIL_PHASE_ENGINE_EXAMPLE.provenance.standard,
    standardBlurb:
      "Das — Geotechnical Engineering: porosity n = e/(1+e), degree of saturation S_r = w·G_s/e, dry unit weight γ_d = G_s·γ_w/(1+e) and bulk unit weight γ = γ_d·(1+w), from the mass–volume phase diagram. First principles — no code-specific path, so no clause, edition or page number is cited. A degree of saturation above 100% is reported as an anomaly with the inputs flagged inconsistent, never silently corrected; at full saturation γ = γ_sat, so no separate saturated unit weight is reported. The basis is attached to the analysis and cited on every number the engine returns, before any computation runs.",
    example: SOIL_PHASE_ENGINE_EXAMPLE,
  },
  "pile-group": {
    alias: "pile-group",
    moduleKey: "geotech.pile_group",
    version: "0.1.0",
    domainKey: "geotechnical",
    domainName: "Geotechnical",
    domainIcon: "layers",
    name: "Pile group — individuals vs block",
    summary:
      "A pile group checked for individual-pile failure against block failure: n × the single-pile capacity against the block's shaft (outer perimeter × length × f_s) plus its base (block area × q_b), taking the smaller. The single-pile capacity and the unit resistances are given from the single-pile calculation. Group efficiency, settlement and lateral loading are out of scope.",
    outputs: "Q_{u,ind}, Q_{u,block}, Q_{u,group}",
    standardHeader: "Governing standard",
    standard: PILE_GROUP_ENGINE_EXAMPLE.provenance.standard,
    standardBlurb:
      "Das — Geotechnical Engineering: a pile group fails the weaker way — the individuals (n × the single-pile capacity Q_u) or the block (outer perimeter × length × f_s for the shaft, block area × q_b for the base), taking the smaller. The single-pile capacity and the unit resistances are GIVEN from the single-pile calculation, never re-derived here. No factor of safety is applied — Q_u,group is the ultimate group capacity, divide by the project FS for the allowable. The block model assumes the piles and the soil between them move together as one block; group efficiency beyond the min() comparison, group settlement and lateral loading are not computed. First principles — no code-specific path, so no clause, edition or page number is cited. The basis is attached to the analysis and cited on every number the engine returns, before any computation runs.",
    example: PILE_GROUP_ENGINE_EXAMPLE,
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
  "pad-footing": {
    alias: "pad-footing",
    moduleKey: "struct.pad_footing",
    version: "0.1.0",
    domainKey: "structural",
    domainName: "Structural",
    domainIcon: "cube",
    name: "Pad footing design (BS 8110 / EC2 / ACI)",
    summary:
      "Sizes a square pad footing from the column load against the design/allowable bearing pressure, designs the bottom steel for the bending moment at the column face, then checks one-way (beam) shear, punching shear and shear at the column face — or checks a given footing and provided steel. Concentric axial load only, uniform bearing pressure, no moment.",
    outputs: "B, L, q, M, A_s, V_Ed, V_Rd, v_Ed, v_Rd, U",
    standardHeader: "Governing standard",
    standard: PAD_FOOTING_EXAMPLE.provenance.standard,
    standardBlurb:
      "BS 8110-1:1997 §3.11 — bases: the plan from the column load against the allowable bearing pressure, bending at the column face, one-way shear, punching on the 1.5d perimeter and shear at the column face; BS EN 1997-1 §6 with BS EN 1992-1-1 §6.4 for the Eurocode alternative; ACI 318 Chapter 13 for the US alternative. The clause is attached to the analysis and cited on every number the engine returns, before any computation runs.",
    example: PAD_FOOTING_EXAMPLE,
  },
  "rc-slab": {
    alias: "rc-slab",
    moduleKey: "struct.rc_slab",
    version: "0.1.0",
    domainKey: "structural",
    domainName: "Structural",
    domainIcon: "cube",
    name: "RC slab — one-way design & punching check (BS 8110 / EC2 / ACI)",
    summary:
      "Designs a one-way spanning solid RC slab as a 1 m wide strip — moments and shear from the support condition, main steel for the governing moment, the code minimum and distribution steel, one-way shear at the support and the deflection check — or checks a given slab and provided steel. An internal slab–column punching check is included when a column load is supplied. One-way only — two-way slab moments are out of scope.",
    outputs: "M_Ed, A_s, A_s,trans, V_Ed, V_Rd, d_req, v_Ed, v_Rd, U",
    standardHeader: "Governing standard",
    standard: RC_SLAB_EXAMPLE.provenance.standard,
    standardBlurb:
      "BS 8110-1:1997 §3.5 — solid slabs supported by beams or walls: moments and shears by elastic analysis, flexure on the simplified block, the Table 3.25 minimum steel and the §3.5.7 deflection check (Table 3.9 modified by Table 3.10); BS EN 1992-1-1 §§6.1/6.2.2/7.4.2/9.3.1.1 for the Eurocode alternative; ACI 318 Chapter 7 with Table 22.5.5.1 Eq (c) shear and Table 7.3.1.1 minimum thickness for the US alternative. The clause is attached to the analysis and cited on every number the engine returns, before any computation runs.",
    example: RC_SLAB_EXAMPLE,
  },
  "rc-slab-ddm": {
    alias: "rc-slab-ddm",
    moduleKey: "struct.rc_slab_ddm",
    version: "0.1.0",
    domainKey: "structural",
    domainName: "Structural",
    domainIcon: "cube",
    name: "RC slab — two-way design (ACI Direct Design Method)",
    summary:
      "Designs one direction of a two-way flat-plate floor to ACI 318-19 §8.10 by the Direct Design Method — the total factored static moment M_o = q_u·l_2·l_n²/8 is distributed along the span (§8.10.4: interior 0.65/0.35, end span without edge beam 0.26/0.52/0.70) and then across the strip (§8.10.5/§8.10.6: the column strip takes 1.00 of the exterior negative, 0.60 of the positive and 0.75 of the interior negative moments, the middle strip the remainder); the exact Whitney block sizes the steel per strip location, §8.6.1.1 sets the minimum, Table 22.5.5.1(c) checks beam shear, Table 22.6.5.2 checks punching shear at the interior column, and Table 8.3.1.1 sets the minimum thickness. Flat plate without beams, exterior edge without edge beam, at least three continuous spans each direction, panel ratio ≤ 2.0, L/D ≤ 2 — run once per direction, swapping l1/l2.",
    outputs: "M0, M_ext_neg, M_pos_end, M_int_neg, M_neg_int, M_pos_int, A_s_req, V_Ed, V_Rd, Vp_Ed, Vp_Rd, h_min, U",
    standardHeader: "Governing standard",
    standard: RC_SLAB_DDM_EXAMPLE.provenance.standard,
    standardBlurb:
      "ACI 318-19 §8.10 — Direct Design Method for a two-way flat-plate floor without beams, exterior edge without edge beam: the total factored static moment M_o = q_u·l_2·l_n²/8 (§8.10.3.2), distributed along the span (§8.10.4 — interior 0.65/0.35, end span without edge beam Table 8.10.4.2: exterior negative 0.26, positive 0.52, interior negative 0.70) and then across the strip (§8.10.5/§8.10.6 at αf = 0 — the column strip takes 1.00 of the exterior negative, 0.60 of the positive and 0.75 of the interior negative moments, the middle strip the remainder); the exact Whitney block sizes the steel per strip location (φ = 0.90, verified tension-controlled), §8.6.1.1 sets the minimum steel (0.0018·A_g), Table 22.5.5.1(c) checks beam shear, Table 22.6.5.2 checks punching shear at the interior column, and Table 8.3.1.1 sets the minimum thickness (exterior l_n/30, interior l_n/33 at f_y 420). ACI 318 only — EN 1992-1-1 has no coefficient method for two-way slabs, and the BS 8110 single-panel coefficient tables are the sibling RC slab — two-way method. The clause is attached to the analysis and cited on every number the engine returns, before any computation runs.",
    example: RC_SLAB_DDM_EXAMPLE,
  },
  "steel-beam": {
    alias: "steel-beam",
    moduleKey: "struct.steel_beam",
    version: "0.1.0",
    domainKey: "structural",
    domainName: "Structural",
    domainIcon: "cube",
    name: "Steel beam — bending, buckling & deflection (BS 5950-1 / EC3 / AISC 360)",
    summary:
      "Bending, shear and deflection of a hot-rolled I-section beam under a uniformly distributed vertical load — cross-section resistance, lateral-torsional buckling over the unrestrained length, and the deflection check — or the required plastic section modulus and second moment of area to size a section from. Section properties are typed in from the published tables; there is no section database.",
    outputs: "M_Ed, V_Ed, M_Rd, M_b_Rd, V_Rd, S_req, I_req, delta, U",
    standardHeader: "Governing standard",
    standard: STEEL_BEAM_EXAMPLE.provenance.standard,
    standardBlurb:
      "BS 5950-1:2000 §4.2/§4.3.6 — moment capacity M_c = p_y·S (capped at 1.2·p_y·Z for a simply supported beam), shear P_v = 0.6·p_y·A_v, and lateral-torsional buckling by the Annex B.2.1 Perry–Robertson p_b over the Table 18 m_LT; BS EN 1993-1-1 §§6.2.5/6.2.6/6.3.2.3 with the UK National Annex for the Eurocode alternative; AISC 360 Ch. F/G for the US alternative. The clause is attached to the analysis and cited on every number the engine returns, before any computation runs.",
    example: STEEL_BEAM_EXAMPLE,
  },
  "tension-member": {
    alias: "tension-member",
    moduleKey: "struct.steel_tension",
    version: "0.1.0",
    domainKey: "structural",
    domainName: "Structural",
    domainIcon: "cube",
    name: "Steel tension member — gross vs net section (EC3 / BS 5950-1 / AISC 360)",
    summary:
      "Design tension resistance of a flat bar with bolt holes — the gross section yielding against the net section rupturing at the holes, with the smaller governing — by BS 5950-1, EC3 or AISC 360. The holes, the grade and the code decide which section fails first.",
    outputs: "A_gross, A_net, A_eff, N_pl,Rd, N_u,Rd, N_t,Rd",
    standardHeader: "Governing standard",
    standard: STEEL_TENSION_EXAMPLE.provenance.standard,
    standardBlurb:
      "BS EN 1993-1-1:2005 §6.2.3 — tension resistance is the smaller of the plastic resistance of the gross section (N_pl,Rd = A·f_y/γ_M0) and the ultimate resistance of the net section (N_u,Rd = 0.9·A_net·f_u/γ_M2), with γ_M0 = 1.0 and γ_M2 = 1.25; BS 5950-1:2000 §4.6.1 / cl 3.4.3 for the British alternative (P_t = p_y·A_e, K_e = 1.2 for S275 / 1.1 for S355, capped at the gross capacity); AISC 360 Chapter D for the US alternative (yielding 0.90·F_y·A_g against rupture 0.75·F_u·A_e, U = 1.0 for a plate bolted through its full width, Table D3.1 case 7). The clause is attached to the analysis and cited on every number the engine returns, before any computation runs.",
    example: STEEL_TENSION_EXAMPLE,
  },
  "bolted-connection": {
    alias: "bolted-connection",
    moduleKey: "struct.steel_bolted_connection",
    version: "0.1.0",
    domainKey: "structural",
    domainName: "Structural",
    domainIcon: "cube",
    name: "Bolted connection design (EC3 / BS 5950-1 / AISC 360)",
    summary:
      "Shear and bearing resistance of a bolt group — per-bolt shear against per-bolt bearing, the group resistance from the smaller, and the check against the connected member's own tension resistance — by BS 5950-1, EC3 or AISC 360.",
    outputs: "F_v,Rd, F_b,Rd, F_Rd",
    standardHeader: "Governing standard",
    standard: STEEL_CONNECTION_EXAMPLE.provenance.standard,
    standardBlurb:
      "BS EN 1993-1-8:2005 §3.6 / Table 3.4 — shear F_v,Rd = α_v·f_ub·A_s/γ_M2 (α_v = 0.6 for grades 4.6/5.6/8.8 and 0.5 for 4.8/5.8/6.8/10.9 with the threads in the plane, 0.6 for every grade through the unthreaded shank) and bearing F_b,Rd = k_1·α_b·f_u·d·t/γ_M2 (k_1 from e_2 and p_2, α_b from e_1 and p_1); BS 5950-1:2000 §6.3 for the British alternative (P_s = p_s·A_s, Table 30 — p_s = 375 N/mm² for grade 8.8 threads-in-plane; P_bs = k_bs·d·t·p_bs ≤ 0.5·k_bs·e·t·p_bs, k_bs = 1.0, p_bs = 460 N/mm² for S275 / 550 for S355, Table 32); AISC 360 Chapter J for the US alternative (φR_n = 0.75·F_nv·A_b, Table J3.2 — A325-N 372, A325-X 469, A490-N 469, A490-X 579 MPa; bearing/tearout min(1.2·L_c·t·F_u, 2.4·d·t·F_u), φ = 0.75). The clause is attached to the analysis and cited on every number the engine returns, before any computation runs.",
    example: STEEL_CONNECTION_EXAMPLE,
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
  "pavement-traffic": {
    alias: "pavement-traffic",
    moduleKey: "transport.pavement_traffic",
    version: "0.1.0",
    domainKey: "transportation",
    domainName: "Transportation",
    domainIcon: "grid",
    name: "Pavement design traffic — ESALs (AASHTO 1993)",
    summary:
      "Design traffic for a pavement by the AASHTO 1993 ESAL method: AADT, % heavy vehicles, directional and lane distribution and the truck factor give the daily ESALs in the design lane, and the growth factor compounds the growth rate over the design life into the design ESALs W18 — the number the pavement is designed for.",
    outputs: "ESAL_day, G, W18, W18 (millions)",
    standardHeader: "Governing standard",
    standard: PAVEMENT_TRAFFIC_EXAMPLE.provenance.standard,
    standardBlurb:
      "AASHTO 1993 Guide for Design of Pavement Structures — the traffic method: daily ESALs in the design lane from AADT, % heavy vehicles, directional and lane distribution and the truck factor, compounded over the design life by the growth factor into the design ESALs W18. The reference is attached to the analysis and cited on every number the engine returns, before any computation runs.",
    example: PAVEMENT_TRAFFIC_EXAMPLE,
  },
  "pavement-flexible": {
    alias: "pavement-flexible",
    moduleKey: "transport.pavement_flexible",
    version: "0.1.0",
    domainKey: "transportation",
    domainName: "Transportation",
    domainIcon: "grid",
    name: "Flexible pavement — AASHTO structural number",
    summary:
      "Flexible pavement design by the AASHTO 1993 equation: the subgrade modulus from CBR, the REQUIRED structural number solved from the design equation (never taken as a given), and the provided SN from the layer coefficients, thicknesses and drainage coefficients — with the pass/fail margin.",
    outputs: "M_r, SN_req, SN, margin, U",
    standardHeader: "Governing standard",
    standard: PAVEMENT_FLEXIBLE_EXAMPLE.provenance.standard,
    standardBlurb:
      "AASHTO 1993 Guide for Design of Pavement Structures — the flexible-pavement design equation: the subgrade resilient modulus from CBR, the required structural number solved from the design equation, and the provided SN from the layer coefficients, thicknesses and drainage coefficients. The reference is attached to the analysis and cited on every number the engine returns, before any computation runs.",
    example: PAVEMENT_FLEXIBLE_EXAMPLE,
  },
  "pavement-rigid": {
    alias: "pavement-rigid",
    moduleKey: "transport.pavement_rigid",
    version: "0.1.0",
    domainKey: "transportation",
    domainName: "Transportation",
    domainIcon: "grid",
    name: "Rigid pavement — Westergaard stresses",
    summary:
      "Westergaard load stresses in a concrete slab: the radius of relative stiffness is computed from the slab and subgrade stiffness (never taken as a given), then the interior, edge and corner stresses and their ratios against the flexural strength — with the fatigue implication when a ratio passes 0.45.",
    outputs: "l, b, σ_i, σ_e, σ_c, SR, U",
    standardHeader: "Governing standard",
    standard: PAVEMENT_RIGID_EXAMPLE.provenance.standard,
    standardBlurb:
      "AASHTO 1993 Guide for Design of Pavement Structures — Westergaard load stresses in a concrete slab: the radius of relative stiffness from the slab and subgrade stiffness, then the interior, edge and corner stresses and their ratios against the flexural strength. The reference is attached to the analysis and cited on every number the engine returns, before any computation runs.",
    example: PAVEMENT_RIGID_EXAMPLE,
  },
  "rapid-sand-filter": {
    alias: "rapid-sand-filter",
    moduleKey: "env.water_filtration",
    version: "0.1.0",
    domainKey: "environmental",
    domainName: "Environmental",
    domainIcon: "sparkle",
    name: "Rapid sand filter sizing",
    summary:
      "Filter area, number of beds and backwash water from the design flow and filtration rate: the total area is flow divided by rate, the bed area is rounded up to whole square metres so the actual rate stays under the design rate, and the backwash share of production is reported — with the rate on the remaining beds when one is out for backwash. Design mode sizes the beds; check mode verifies beds already sized.",
    outputs: "Area, Area per bed, Actual rate, Backwash",
    standardHeader: "Governing standard",
    standard: WATER_FILTRATION_EXAMPLE.provenance.standard,
    standardBlurb:
      "Ten States Standards — Recommended Standards for Water Works: the filtration rate is a given design input (about 5 m/h for rapid sand), not looked up from a table, and the bed area is rounded up to whole square metres so the actual rate stays at or under the design rate. No clause, edition or table number is cited. The reference is attached to the analysis and cited on every number the engine returns, before any computation runs.",
    example: WATER_FILTRATION_EXAMPLE,
  },
  "disinfection-ct": {
    alias: "disinfection-ct",
    moduleKey: "env.water_disinfection",
    version: "0.1.0",
    domainKey: "environmental",
    domainName: "Environmental",
    domainIcon: "sparkle",
    name: "Disinfection CT / chlorine dose",
    summary:
      "Chlorine dose from demand plus the required residual, the CT achieved from dose × contact time against a GIVEN required CT, and the daily chlorine use — with the margin reported honestly (the worked plant meets its requirement exactly, with zero margin). The CT tables are not reproduced: the required CT is supplied from the applicable table for the target organism, temperature and pH.",
    outputs: "Dose, CT, Margin, Daily chlorine use",
    standardHeader: "Governing standard",
    standard: WATER_DISINFECTION_EXAMPLE.provenance.standard,
    standardBlurb:
      "USEPA Surface Water Treatment Rules (CT tables) and the WHO Guidelines for Drinking-water Quality: the required CT is a given regulatory value taken from the applicable CT table for the target organism, temperature and pH — the tables themselves are not reproduced here — and CT is computed with the applied dose as the concentration, as in the worked example. No clause, edition or table number is cited. The reference is attached to the analysis and cited on every number the engine returns, before any computation runs.",
    example: WATER_DISINFECTION_EXAMPLE,
  },
  "rational-runoff": {
    alias: "rational-runoff",
    moduleKey: "hyd.rational_runoff",
    version: "0.1.0",
    domainKey: "hydraulics",
    domainName: "Hydraulics",
    domainIcon: "activity",
    name: "Peak runoff (Rational method)",
    summary:
      "Peak stormwater flow from catchment area, runoff coefficient and design rainfall intensity (given from the IDF curves at duration Tc), with the time of concentration by Kirpich's formula.",
    outputs: "Q_peak",
    standardHeader: "Governing reference",
    standard: HYDRO_RATIONAL_EXAMPLE.provenance.standard,
    standardBlurb:
      "Chow — Applied Hydrology: the rational method Qp = C·i·A/3.6 with the time of concentration by Kirpich's formula Tc = 0.01947·L^0.77·S^(−0.385). The design intensity is a given input, read from the local IDF curves for a duration equal to Tc — it is not calculated here. No clause, edition or page number is cited. The reference is attached to the analysis and cited on every number the engine returns, before any computation runs.",
    example: HYDRO_RATIONAL_EXAMPLE,
  },
  "unit-hydrograph": {
    alias: "unit-hydrograph",
    moduleKey: "hyd.unit_hydrograph",
    version: "0.1.0",
    domainKey: "hydraulics",
    domainName: "Hydraulics",
    domainIcon: "activity",
    name: "Unit hydrograph & runoff",
    summary:
      "Direct-runoff hydrograph from a design storm: rainfall excess over the catchment, runoff volume, and the peak of a triangular hydrograph (Qp = 2V/Tb).",
    outputs: "Runoff hydrograph, Q_peak",
    standardHeader: "Governing reference",
    standard: HYDRO_HYDROGRAPH_EXAMPLE.provenance.standard,
    standardBlurb:
      "Chow — Applied Hydrology: the triangular unit hydrograph — rainfall excess Pe = P − L over the catchment gives the runoff volume, and the peak of the triangular hydrograph is Qp = 2V/Tb. SCS / Snyder synthetic-UH convolution is not implemented. No clause, edition or page number is cited. The reference is attached to the analysis and cited on every number the engine returns, before any computation runs.",
    example: HYDRO_HYDROGRAPH_EXAMPLE,
  },
  "flood-frequency": {
    alias: "flood-frequency",
    moduleKey: "hyd.flood_frequency",
    version: "0.1.0",
    domainKey: "hydraulics",
    domainName: "Hydraulics",
    domainIcon: "activity",
    name: "Flood frequency analysis",
    summary:
      "Peak discharge for a chosen return period by fitting a Gumbel distribution to an annual-maxima series by the method of moments.",
    outputs: "Q_T, Return period",
    standardHeader: "Governing reference",
    standard: HYDRO_FLOOD_EXAMPLE.provenance.standard,
    standardBlurb:
      "Chow — Applied Hydrology: the Gumbel distribution fitted by the method of moments — scale β = s·√6/π, location u = mean − 0.5772·β, reduced variate y_T = −ln(−ln(1 − 1/T)), and the T-year flood Q_T = u + β·y_T. Log-Pearson III is not implemented. No clause, edition or page number is cited. The reference is attached to the analysis and cited on every number the engine returns, before any computation runs.",
    example: HYDRO_FLOOD_EXAMPLE,
  },
  "infiltration": {
    alias: "infiltration",
    moduleKey: "hyd.infiltration",
    version: "0.1.0",
    domainKey: "hydraulics",
    domainName: "Hydraulics",
    domainIcon: "activity",
    name: "Infiltration — Φ-index of a storm",
    summary:
      "Storm losses and the Φ-index: the water balance (rainfall minus runoff) spread evenly over the storm as a steady loss rate.",
    outputs: "L, Φ",
    standardHeader: "Governing reference",
    standard: HYDRO_INFILTRATION_EXAMPLE.provenance.standard,
    standardBlurb:
      "Chow — Applied Hydrology: the Φ-index of a storm — total losses L = P − R from the water balance, spread evenly over the storm as a steady loss rate Φ = L/t. Time-varying infiltration (Horton decay / Green–Ampt) is not implemented. No clause, edition or page number is cited. The reference is attached to the analysis and cited on every number the engine returns, before any computation runs.",
    example: HYDRO_INFILTRATION_EXAMPLE,
  },
  "hydrostatic-pressure": {
    alias: "hydrostatic-pressure",
    moduleKey: "hyd.hydrostatic_pressure",
    version: "0.1.0",
    domainKey: "hydraulics",
    domainName: "Hydraulics",
    domainIcon: "activity",
    name: "Hydrostatic pressure & gate force",
    summary:
      "Gauge pressure at a depth (p = ρgh), the total force on a vertical submerged gate from the centroid pressure (F = p_c·A), absolute pressure, and the pressure head — still water, gauge pressure driving the force.",
    outputs: "p, p_c, F, p_abs, h",
    standardHeader: "Governing reference",
    standard: FLUID_HYDROSTATIC_EXAMPLE.provenance.standard,
    standardBlurb:
      "White — Fluid Mechanics: gauge pressure p = ρgh growing linearly with depth, the total force on a vertical gate from the pressure at the centroid F = p_c·A, absolute pressure p_abs = p_gauge + p_atm, and the pressure head h = p/ρg. Still water; atmospheric pressure acts on the dry side of the gate, so gauge pressure drives the force. Inclined-surface force (centre of pressure / moment about a hinge) is not implemented. No clause, edition or page number is cited. The reference is attached to the analysis and cited on every number the engine returns, before any computation runs.",
    example: FLUID_HYDROSTATIC_EXAMPLE,
  },
  "venturi-meter": {
    alias: "venturi-meter",
    moduleKey: "hyd.venturi_meter",
    version: "0.1.0",
    domainKey: "hydraulics",
    domainName: "Hydraulics",
    domainIcon: "activity",
    name: "Venturi meter (continuity + Bernoulli)",
    summary:
      "A Venturi meter: continuity through the contraction (A₁V₁ = A₂V₂) and Bernoulli for the pressure drop (Δp = ½ρ(V₂² − V₁²)), with the head difference — horizontal meter, ideal flow with no head loss.",
    outputs: "V_1, V_2, Δp, Δh",
    standardHeader: "Governing reference",
    standard: FLUID_VENTURI_EXAMPLE.provenance.standard,
    standardBlurb:
      "White — Fluid Mechanics: continuity through the contraction A₁V₁ = A₂V₂ and Bernoulli for the pressure drop Δp = ½ρ(V₂² − V₁²), with the head difference Δh = Δp/ρg. Horizontal meter, ideal flow with no head loss — a real meter loses a little head and reads slightly less. Discharge from a measured Δp (the meter used backwards) and a discharge coefficient are not implemented. No clause, edition or page number is cited. The reference is attached to the analysis and cited on every number the engine returns, before any computation runs.",
    example: FLUID_VENTURI_EXAMPLE,
  },
  "axial-stress": {
    alias: "axial-stress",
    moduleKey: "struct.axial_stress",
    version: "0.1.0",
    domainKey: "structural",
    domainName: "Structural",
    domainIcon: "cube",
    name: "Axial stress, strain & extension (Hooke's law)",
    summary:
      "Axial stress from P/A, strain from Hooke's law and extension from PL/AE for a prismatic bar, with the stress checked against the yield strength so the elastic calculation is valid. Tension positive; compression shortens the bar — buckling is not checked here (see Column buckling).",
    outputs: "σ, ε, δ",
    standardHeader: "Governing standard",
    standard: SOM_AXIAL_ENGINE_EXAMPLE.provenance.standard,
    standardBlurb:
      "Gere & Goodno — Mechanics of Materials: axial stress σ = P/A, strain ε = σ/E (Hooke's law) and extension δ = PL/AE for a prismatic bar, with the stress checked against the yield strength f_y so the elastic calculation is valid. Tension is positive; compression (a negative load) shortens the bar and carries a buckling limitation (see Column buckling). No clause, edition or page number is cited. The reference is attached to the analysis and cited on every number the engine returns, before any computation runs.",
    example: SOM_AXIAL_ENGINE_EXAMPLE,
  },
  "bending-stress": {
    alias: "bending-stress",
    moduleKey: "struct.bending_stress",
    version: "0.1.0",
    domainKey: "structural",
    domainName: "Structural",
    domainIcon: "cube",
    name: "Bending stress — the flexure formula",
    summary:
      "Maximum bending stress in a rectangular section by the flexure formula σ = My/I: second moment of area I = bd³/12, section modulus Z = bd²/6, maximum fibre stress M/Z cross-checked by My/I. Rectangular sections only — any other shape needs its own I and Z.",
    outputs: "I, Z, σ_max",
    standardHeader: "Governing standard",
    standard: SOM_BENDING_ENGINE_EXAMPLE.provenance.standard,
    standardBlurb:
      "Gere & Goodno — Mechanics of Materials: the flexure formula σ = My/I for a rectangular section — second moment of area I = bd³/12, section modulus Z = bd²/6, maximum fibre stress M/Z cross-checked by My/I. Sagging is positive, hogging negative, and the sign carries through σ_max. Rectangular sections only. No clause, edition or page number is cited. The reference is attached to the analysis and cited on every number the engine returns, before any computation runs.",
    example: SOM_BENDING_ENGINE_EXAMPLE,
  },
  "shear-stress": {
    alias: "shear-stress",
    moduleKey: "struct.shear_stress",
    version: "0.1.0",
    domainKey: "structural",
    domainName: "Structural",
    domainIcon: "cube",
    name: "Shear stress in a rectangular beam",
    summary:
      "Shear stress in a rectangular beam by τ = VQ/Ib: the average V/A, the maximum 1.5× the average at the neutral axis, zero at the outer fibres, cross-checked by VQ/Ib at the neutral axis. The 1.5 factor is a property of the rectangle — for an I-beam the web carries nearly all the shear and this factor does not apply.",
    outputs: "τ_avg, τ_max",
    standardHeader: "Governing standard",
    standard: SOM_SHEAR_ENGINE_EXAMPLE.provenance.standard,
    standardBlurb:
      "Gere & Goodno — Mechanics of Materials: shear stress in a rectangular beam by τ = VQ/Ib — the average V/A, the maximum 1.5× the average at the neutral axis, zero at the outer fibres, cross-checked by VQ/Ib at the neutral axis (Q 500,000 mm³, I 66,666,666.67 mm⁴ on the golden section). The 1.5 factor is a property of the rectangle's parabolic shear distribution, not a general rule. Rectangular sections only; no shear check against a material allowable (no τ_allow input). No clause, edition or page number is cited. The reference is attached to the analysis and cited on every number the engine returns, before any computation runs.",
    example: SOM_SHEAR_ENGINE_EXAMPLE,
  },
  torsion: {
    alias: "torsion",
    moduleKey: "struct.torsion",
    version: "0.1.0",
    domainKey: "structural",
    domainName: "Structural",
    domainIcon: "cube",
    name: "Torsion — shear stress & angle of twist",
    summary:
      "Torsion of a solid circular shaft: polar second moment J = πd⁴/32, maximum shear stress τ = Tr/J at the outer surface, and the angle of twist φ = TL/GJ. Solid circular shafts only; the elastic range is stated, not numerically verified — no shear yield strength is supplied.",
    outputs: "J, τ_max, φ",
    standardHeader: "Governing standard",
    standard: SOM_TORSION_ENGINE_EXAMPLE.provenance.standard,
    standardBlurb:
      "Gere & Goodno — Mechanics of Materials: torsion of a solid circular shaft — polar second moment J = πd⁴/32, maximum shear stress τ = Tr/J at the outer surface, and the angle of twist φ = TL/GJ. Solid circular shafts only (hollow shafts are not implemented); no numeric shear-yield verification — the elastic range is a stated condition, not a computed check, because no shear yield strength is supplied. No clause, edition or page number is cited. The reference is attached to the analysis and cited on every number the engine returns, before any computation runs.",
    example: SOM_TORSION_ENGINE_EXAMPLE,
  },
  "beam-calculus": {
    alias: "beam-calculus",
    moduleKey: "math.beam_calculus",
    version: "0.1.0",
    domainKey: "mathematics",
    domainName: "Mathematics",
    domainIcon: "book",
    name: "Beam calculus — load, shear, moment, area",
    summary:
      "A simply-supported beam under a full-span UDL, worked by differentiation and integration: shear from moment, the maximum moment where the shear is zero, the net shear area (the beam closes), and the area under the moment diagram — exact, and estimated by the trapezoidal and Simpson rules.",
    outputs: "R_A, M_max, ∫V dx, ∫M dx",
    standardHeader: "Governing standard",
    standard: MATHS_BEAM_CALCULUS_ENGINE_EXAMPLE.provenance.standard,
    standardBlurb:
      "Stewart — Calculus: differentiation and integration as a civil engineer uses them on a beam — shear from moment by differentiation, the maximum moment where the shear is zero, and the areas under the shear and moment diagrams by exact integration, estimated by the trapezoidal and Simpson rules. Simpson's rule needs an even number of intervals, so an odd n is refused honestly. Full-span UDL only. No clause, edition or page number is cited. The reference is attached to the analysis and cited on every number the engine returns, before any computation runs.",
    example: MATHS_BEAM_CALCULUS_ENGINE_EXAMPLE,
  },
  "linear-system-2x2": {
    alias: "linear-system-2x2",
    moduleKey: "math.linear_system_2x2",
    version: "0.1.0",
    domainKey: "mathematics",
    domainName: "Mathematics",
    domainIcon: "book",
    name: "Solving two equations — elimination & matrices",
    summary:
      "A 2×2 system of simultaneous equations: the determinant (non-zero means exactly one solution), x by Cramer's rule, y by substitution, and the answer checked by putting it back into both original equations. A zero determinant is refused — the equations are not independent.",
    outputs: "det A, x, y",
    standardHeader: "Governing standard",
    standard: MATHS_MATRIX_ENGINE_EXAMPLE.provenance.standard,
    standardBlurb:
      "Kreyszig — Advanced Engineering Mathematics (Part B, Ch. 7, linear systems incl. Cramer's rule): a 2×2 system of simultaneous equations — the determinant, x by Cramer's rule, y by substitution, and the answer checked by putting it back into both original equations. Any coefficient may legitimately be zero or negative (a missing term, a reversed sign), so the form checks only that each one is a finite number; a zero determinant — equations that are not independent — is refused honestly by the engine. 2×2 only. No clause, edition or page number is cited. The reference is attached to the analysis and cited on every number the engine returns, before any computation runs.",
    example: MATHS_MATRIX_ENGINE_EXAMPLE,
  },
  "beam-ode": {
    alias: "beam-ode",
    moduleKey: "math.beam_ode",
    version: "0.1.0",
    domainKey: "mathematics",
    domainName: "Mathematics",
    domainIcon: "book",
    name: "The beam equation — integrating to the deflection",
    summary:
      "EI·y″ = M(x), integrated twice with the constants fixed by the supports: the first integration constant, the midspan deflection, and the slope at the left support — cross-checked against 5wL⁴/384EI. Simply-supported beam under a full-span UDL only; EI is an assumed input.",
    outputs: "C_1, δ_mid, y′(0)",
    standardHeader: "Governing standard",
    standard: MATHS_BEAM_ODE_ENGINE_EXAMPLE.provenance.standard,
    standardBlurb:
      "Kreyszig — Advanced Engineering Mathematics (Part A, ODEs): the beam equation EI·y″ = M(x), integrated twice with the constants fixed by the supports — the first integration constant, the midspan deflection, and the slope at the left support, cross-checked against 5wL⁴/384EI. Simply-supported beam under a full-span UDL only; EI is an assumed input, not measured. No clause, edition or page number is cited. The reference is attached to the analysis and cited on every number the engine returns, before any computation runs.",
    example: MATHS_BEAM_ODE_ENGINE_EXAMPLE,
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
  cellPressure: number | null; // cell (confining) pressure σ₃, total (kPa)
  ringReading: number | null; // proving-ring reading R at failure (div)
  axialDeformation: number | null; // axial deformation ΔL at failure (mm)
  porePressure: number | null; // pore-water pressure u at failure (kPa)
};
type BeamLoad = { magnitude: number | null; position: number | null };
// A support and its restraint (TRANSVERSE count — the beam carries vertical
// loads only). Pin/roller carry a vertical reaction (r = 1); a fixed
// (built-in) end also carries a moment (r = 2; 3 in full 2-D, where a pin
// carries 2). Determinacy compares Σr against the two transverse
// equilibrium equations (ΣF_y = 0, ΣM = 0).
type BeamSupportKind = "pin" | "roller" | "fixed";
type BeamSupportRow = { position: number | null; kind: BeamSupportKind };
// A distributed-load band over [start, end]; uniform when wEnd is null (== wStart),
// otherwise a trapezoid/triangle from wStart to wEnd. Adds to any full-span w.
type BeamBandRow = { start: number | null; end: number | null; wStart: number | null; wEnd: number | null };
// An applied couple (moment) at a point; CCW positive.
type BeamMomentRow = { magnitude: number | null; position: number | null };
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
  tinMass: number | null; // empty moisture tin, m_c (g)
  tinWetMass: number | null; // tin + wet soil, m_tw (g)
  tinDryMass: number | null; // tin + oven-dry soil, m_td (g)
};
// A liquid-limit trial is a moisture determination plus its Casagrande blow count.
type LLTrialRow = MoistureRow & { blows: number | null };
// Raw bench weighings for one compaction point — the engine derives ρ, w, ρd.
type CompTrialRow = {
  mouldSoilMass: number | null; // mould + compacted wet soil, m₂ (g)
  tinMass: number | null; // empty moisture tin, m_c (g)
  tinWetMass: number | null; // tin + wet soil, m_tw (g)
  tinDryMass: number | null; // tin + oven-dry soil, m_td (g)
};
type SieveRow = { size: number | null; retained: number | null };
type ShearRow = { normalLoad: number | null; shearRingReading: number | null };
// One concrete specimen as the single raw bench reading — the maximum (failure)
// load it carried; the engine reduces it to a strength f_c = P/A.
type ConcreteSpecimenRow = { failureLoad: number | null };
// One concrete prism as the single raw bench reading — the maximum (failure)
// load it carried in the flexure rig; the engine reduces it to a modulus of
// rupture f_r from the span, width and depth under the chosen loading config.
type FlexuralSpecimenRow = { failureLoad: number | null };
// One traverse leg as surveyed: its whole-circle bearing (azimuth, clockwise
// from north) and horizontal length. The engine derives the latitude/departure,
// misclosure, Bowditch corrections, adjusted coordinates and enclosed area.
type TraverseLegRow = { bearing: number | null; length: number | null };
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
  const [triaxDiameter, setTriaxDiameter] = useState<number | null>(50);
  const [triaxLength, setTriaxLength] = useState<number | null>(100);
  const [triaxRing, setTriaxRing] = useState<number | null>(2.5);
  const [specimens, setSpecimens] = useState<TriaxialSpecimenRow[]>([
    { cellPressure: 160, ringReading: 180, axialDeformation: 5, porePressure: 60 },
    { cellPressure: 300, ringReading: 305, axialDeformation: 8, porePressure: 100 },
  ]);

  // Beam inputs (defaults reproduce the golden example on first run)
  const [span, setSpan] = useState<number | null>(8);
  const [udl, setUdl] = useState<number | null>(10);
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
  const [beamE, setBeamE] = useState<number | null>(200); // Young's modulus E, GPa (steel)
  const [beamIMode, setBeamIMode] = useState<"section" | "direct">("section");
  const [beamSecondMoment, setBeamSecondMoment] = useState<number | null>(1e-4); // I, m⁴ (direct)
  const [beamSectionShape, setBeamSectionShape] = useState<"rectangular" | "circular">("rectangular");
  const [beamSecB, setBeamSecB] = useState<number | null>(0.1); // width b, m
  const [beamSecH, setBeamSecH] = useState<number | null>(0.3); // height h, m
  const [beamSecD, setBeamSecD] = useState<number | null>(0.2); // diameter d, m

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
  const [mouldMass, setMouldMass] = useState<number | null>(1875);
  const [mouldVolume, setMouldVolume] = useState<number | null>(1000);
  const [compTrials, setCompTrials] = useState<CompTrialRow[]>([
    { mouldSoilMass: 3845, tinMass: 20, tinWetMass: 74, tinDryMass: 70 },
    { mouldSoilMass: 3961, tinMass: 20, tinWetMass: 75, tinDryMass: 70 },
    { mouldSoilMass: 4025, tinMass: 20, tinWetMass: 76, tinDryMass: 70 },
    { mouldSoilMass: 4036, tinMass: 20, tinWetMass: 77, tinDryMass: 70 },
    { mouldSoilMass: 3991, tinMass: 20, tinWetMass: 78, tinDryMass: 70 },
  ]);
  const [specificGravity, setSpecificGravity] = useState<number | null>(2.65);
  const [waterDensity, setWaterDensity] = useState<number | null>(1.0);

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
  const [panMass, setPanMass] = useState<number | null>(20);

  // Direct-shear inputs (defaults reproduce the golden example on first run:
  // specimens lie exactly on τ = 15 + 0.5·σₙ, so φ = 26.57°, c = 15 kPa).
  const [boxSide, setBoxSide] = useState<number | null>(60);
  const [provingRing, setProvingRing] = useState<number | null>(1.8);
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
  const [rcB, setRcB] = useState<number | null>(300);
  const [rcD, setRcD] = useState<number | null>(450);
  const [rcAs, setRcAs] = useState<number | null>(1470);
  const [rcFck, setRcFck] = useState<number | null>(standardStrengths(defaultRcCode).fck);
  const [rcFyk, setRcFyk] = useState<number | null>(standardStrengths(defaultRcCode).fyk);
  const [rcBf, setRcBf] = useState<number | null>(1000);
  const [rcHf, setRcHf] = useState<number | null>(150);
  const [rcBw, setRcBw] = useState<number | null>(300);
  const [rcAsPrime, setRcAsPrime] = useState<number | null>(0);
  const [rcDPrime, setRcDPrime] = useState<number | null>(50);
  const [rcMEd, setRcMEd] = useState<number | null>(247.56);

  // Pad footing (struct.pad_footing) inputs — a concentric square/rectangular
  // pad under a square/rectangular column. Defaults reproduce the BS 8110
  // golden example (N_Ed = 1200 kN, q_allow = 150 kPa, column 400 × 400 mm,
  // d = 550 mm, h = 650 mm → 2850 × 2850 mm pad, A_s = 845 mm²/m, U = 0.985)
  // on every code: f_cu/f_ck/f′_c = 30 MPa in all three goldens; the steel
  // follows the code (460 BS 8110, 420 ACI, 500 EC2). Check-mode defaults
  // (B = 2850 mm, A_s,prov = 3000 mm²) are the check golden's footing.
  const [pdCode, setPdCode] = useState<"EC2" | "ACI" | "BS8110">(defaultRcCode);
  const [pdSolveFor, setPdSolveFor] = useState<"design" | "check">("design");
  const [pdNEd, setPdNEd] = useState<number | null>(1200);
  const [pdQAllow, setPdQAllow] = useState<number | null>(150);
  const [pdBc, setPdBc] = useState<number | null>(400);
  const [pdHc, setPdHc] = useState<number | null>(0);
  const [pdD, setPdD] = useState<number | null>(550);
  const [pdH, setPdH] = useState<number | null>(650);
  const [pdB, setPdB] = useState<number | null>(2850);
  const [pdL, setPdL] = useState<number | null>(0);
  const [pdAsProv, setPdAsProv] = useState<number | null>(3000);
  const [pdAsProvL, setPdAsProvL] = useState<number | null>(0);
  const [pdFck, setPdFck] = useState<number | null>(30);
  const [pdFyk, setPdFyk] = useState<number | null>(defaultRcCode === "BS8110" ? 460 : defaultRcCode === "ACI" ? 420 : 500);

  // RC slab (struct.rc_slab) inputs — a one-way solid slab as a 1 m wide
  // strip. Defaults reproduce the BS 8110 golden example (simply supported,
  // L = 4000 mm, w_Ed = 12 kN/m², d = 185 mm, h = 210 mm → M_Ed = 24.0 kN·m/m,
  // A_s = 311.7 mm²/m, V_Rd = 83.2 kN/m, d_req = 154.5 mm, U = 0.753) on every
  // code: f_cu/f_ck/f′_c = 30 MPa in all three goldens; the steel follows the
  // code (460 BS 8110, 420 ACI, 500 EC2). Check-mode steel defaults
  // (A_s,prov = 500 mm²/m both ways) are the punching golden's steel.
  const [slCode, setSlCode] = useState<"EC2" | "ACI" | "BS8110">(defaultRcCode);
  const [slSolveFor, setSlSolveFor] = useState<"design" | "check">("design");
  const [slSupport, setSlSupport] = useState<"simply_supported" | "one_end_continuous" | "both_ends_continuous" | "cantilever">("simply_supported");
  const [slL, setSlL] = useState<number | null>(4000);
  const [slWEd, setSlWEd] = useState<number | null>(12);
  const [slD, setSlD] = useState<number | null>(185);
  const [slH, setSlH] = useState<number | null>(210);
  const [slAsProv, setSlAsProv] = useState<number | null>(500);
  const [slAsProvTrans, setSlAsProvTrans] = useState<number | null>(500);
  const [slNEd, setSlNEd] = useState<number | null>(0);
  const [slBc, setSlBc] = useState<number | null>(0);
  const [slHc, setSlHc] = useState<number | null>(0);
  const [slFck, setSlFck] = useState<number | null>(30);
  const [slFyk, setSlFyk] = useState<number | null>(defaultRcCode === "BS8110" ? 460 : defaultRcCode === "ACI" ? 420 : 500);

  // RC slab DDM (struct.rc_slab_ddm) inputs — one direction of a two-way
  // flat-plate floor by the ACI 318 Direct Design Method (§8.10). Defaults
  // reproduce the SkyCiv golden floor (6.0 × 4.0 m, 500 mm square columns,
  // q_u = 12.56 kN/m², 3 × 3 spans, h = 200 mm, d = 170 mm, f′_c = 25 MPa,
  // f_y = 420 MPa → M_o = 189.97 kN·m, end-span 49.39 / 98.78 / 132.98,
  // governing steel 1629.2 mm², U = 0.917 on the minimum thickness).
  // ACI 318 only — no code selector: EC2 has no coefficient method for
  // two-way slabs and the BS 8110 tables are the sibling method. Spans are
  // whole counts (integers ≥ 3, §8.10.2.1). D must be positive and L ≥ 0
  // (L/D ≤ 2, §8.10.2.6) — the engine refuses D = 0 with or without live
  // load, while L may be zero.
  const [ddmL1, setDdmL1] = useState<number | null>(6000);
  const [ddmL2, setDdmL2] = useState<number | null>(4000);
  const [ddmC1, setDdmC1] = useState<number | null>(500);
  const [ddmC2, setDdmC2] = useState<number | null>(500);
  const [ddmQu, setDdmQu] = useState<number | null>(12.56);
  const [ddmD, setDdmD] = useState<number | null>(7.8);
  const [ddmL, setDdmL] = useState<number | null>(2.0);
  const [ddmSpans1, setDdmSpans1] = useState<number | null>(3);
  const [ddmSpans2, setDdmSpans2] = useState<number | null>(3);
  const [ddmH, setDdmH] = useState<number | null>(200);
  const [ddmDepth, setDdmDepth] = useState<number | null>(170);
  const [ddmFck, setDdmFck] = useState<number | null>(25);
  const [ddmFyk, setDdmFyk] = useState<number | null>(420);

  // Steel beam (struct.steel_beam) inputs — a hot-rolled I-section under a
  // uniform vertical load. Defaults reproduce the BS 5950 golden example
  // (UB 457×191×67 in S275, simply supported, L = L_b = 6000 mm,
  // w_Ed = 30 kN/m, w_SLS = 20 kN/m → M_Ed = 135.0 kN·m, M_c = 404.5 kN·m,
  // M_b/m_LT = 167.3 kN·m, P_v = 635.9 kN, δ = 5.604 mm, U = 0.807).
  // The steel grade follows the code (275 BS 5950/EC3, 345 AISC); the
  // section properties are the published UB values typed in.
  const [sbCode, setSbCode] = useState<"BS5950" | "EC3" | "AISC">("BS5950");
  const [sbSolveFor, setSbSolveFor] = useState<"design" | "check">("check");
  const [sbSupport, setSbSupport] = useState<"simply_supported" | "one_end_continuous" | "both_ends_continuous" | "cantilever">("simply_supported");
  const [sbL, setSbL] = useState<number | null>(6000);
  const [sbLb, setSbLb] = useState<number | null>(6000);
  const [sbWEd, setSbWEd] = useState<number | null>(30);
  const [sbWSLS, setSbWSLS] = useState<number | null>(20);
  const [sbD, setSbD] = useState<number | null>(453.4);
  const [sbBf, setSbBf] = useState<number | null>(189.9);
  const [sbTf, setSbTf] = useState<number | null>(12.7);
  const [sbTw, setSbTw] = useState<number | null>(8.5);
  const [sbR, setSbR] = useState<number | null>(10.2);
  const [sbA, setSbA] = useState<number | null>(8550);
  const [sbIx, setSbIx] = useState<number | null>(293800000);
  const [sbIy, setSbIy] = useState<number | null>(14520000);
  const [sbZx, setSbZx] = useState<number | null>(1296000);
  const [sbSx, setSbSx] = useState<number | null>(1471000);
  const [sbRy, setSbRy] = useState<number | null>(41.2);
  const [sbJ, setSbJ] = useState<number | null>(371000);
  const [sbCw, setSbCw] = useState<number | null>(705000000000);
  const [sbFy, setSbFy] = useState<number | null>(275);
  const [sbE, setSbE] = useState<number | null>(0);
  const [sbGammaM0, setSbGammaM0] = useState<number | null>(1.0);
  const [sbGammaM1, setSbGammaM1] = useState<number | null>(1.0);
  const [sbDeflLimit, setSbDeflLimit] = useState<number | null>(360);
  const [sbRestrained, setSbRestrained] = useState<boolean>(false);
  const [sbLEFactor, setSbLEFactor] = useState<number | null>(1.0);

  // Steel tension member (struct.steel_tension) inputs — a flat bar in
  // tension, gross vs net section. Defaults reproduce the EC3 golden
  // example (200 × 12 mm S275 bar, f_y 275 / f_u 430 MPa, 2 × 22 mm
  // holes → A 2400 mm², A_net 1872 mm², N_pl,Rd 660.0 kN, N_u,Rd
  // 579.6 kN — the holes govern, N_t,Rd 579.6 kN). The EC3 partial
  // factors γ_M0 / γ_M2 are left unset — the engine defaults 1.0 / 1.25
  // apply; the AISC shear-lag factor U is likewise unset (the plate
  // default 1.0 applies), so neither is a form field.
  const [tnCode, setTnCode] = useState<"EC3" | "BS5950" | "AISC">("EC3");
  const [tnB, setTnB] = useState<number | null>(200);
  const [tnT, setTnT] = useState<number | null>(12);
  const [tnFy, setTnFy] = useState<number | null>(275);
  const [tnFu, setTnFu] = useState<number | null>(430);
  const [tnHoles, setTnHoles] = useState<number | null>(2);
  const [tnD0, setTnD0] = useState<number | null>(22);

  // Steel bolted connection (struct.steel_bolted_connection) inputs — one
  // bolt group, shear vs bearing, checked against the member. Defaults
  // reproduce the EC3 golden example (four M20 grade 8.8 bolts, f_ub 800
  // MPa, A_s 245 mm², single shear, threads in the plane, on the 200 × 12
  // mm S275 bar, f_u 430 MPa, e_1 70, e_2 40, p_1 90 mm → F_v,Rd 94.1,
  // F_b,Rd 206.4, F_Rd 376.3 kN — shear governs; the connection governs
  // the joint against the bar's 579.6 kN). The EC3 partial factor γ_M2
  // is left unset — the engine default 1.25 applies — and so is the BS
  // 5950 shear strength p_s (the grade 8.8 default applies).
  const [cnCode, setCnCode] = useState<"EC3" | "BS5950" | "AISC">("EC3");
  const [cnBolts, setCnBolts] = useState<number | null>(4);
  const [cnPlanes, setCnPlanes] = useState<1 | 2>(1);
  const [cnD, setCnD] = useState<number | null>(20);
  const [cnD0, setCnD0] = useState<number | null>(22);
  const [cnAs, setCnAs] = useState<number | null>(245);
  const [cnGrade, setCnGrade] = useState<string>("8.8");
  const [cnFub, setCnFub] = useState<number | null>(800);
  const [cnBoltType, setCnBoltType] = useState<"A325" | "A490">("A325");
  const [cnThreadsInPlane, setCnThreadsInPlane] = useState<boolean>(true);
  const [cnFu, setCnFu] = useState<number | null>(430);
  const [cnPlateFy, setCnPlateFy] = useState<number | null>(275);
  const [cnT, setCnT] = useState<number | null>(12);
  const [cnB, setCnB] = useState<number | null>(200);
  const [cnE1, setCnE1] = useState<number | null>(70);
  const [cnE2, setCnE2] = useState<number | null>(40);
  const [cnP1, setCnP1] = useState<number | null>(90);
  const [cnMemberKn, setCnMemberKn] = useState<number | null>(579.6);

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
  const [rsBw, setRsBw] = useState<number | null>(300);
  const [rsD, setRsD] = useState<number | null>(450);
  const [rsAlphaCc, setRsAlphaCc] = useState<number | null>(0.85); // EC2 α_cc (UK NA); engine default is 1.0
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
  const [rsFck, setRsFck] = useState<number | null>(standardStrengths(defaultRcCode).fck);
  const [rsFywk, setRsFywk] = useState<number | null>(standardStrengths(defaultRcCode).fyk);
  const [rsVEd, setRsVEd] = useState<number | null>(400);
  const [rsAsw, setRsAsw] = useState<number | null>(157);
  const [rsS, setRsS] = useState<number | null>(200);
  const [rsAsl, setRsAsl] = useState<number | null>(1470);

  // Column-buckling (struct.column_buckling) inputs — scalar section properties.
  // Defaults reproduce the golden example: 100×100 solid steel, pinned–pinned,
  // L = 3000 → L_e 3000, r 28.868, λ 103.92, P_cr 1827.70 kN, σ_cr 182.77 MPa
  // (slender: elastic buckling governs against f_y = 275 MPa).
  const [colE, setColE] = useState<number | null>(200);
  const [colI, setColI] = useState<number | null>(8333333.33);
  const [colA, setColA] = useState<number | null>(10000);
  const [colL, setColL] = useState<number | null>(3000);
  const [colEnd, setColEnd] = useState<string>("pinned_pinned");
  const [colYield, setColYield] = useState<number | null>(275);
  // v2 generalization: method (Euler / EC3 / AISC), section shape and the unknown.
  // Defaults reproduce the original Euler + custom + capacity golden byte-for-byte.
  const [colMethod, setColMethod] = useState<"euler" | "ec3" | "aisc">("euler");
  const [colShape, setColShape] = useState<"custom" | "rectangular" | "solid_circular" | "hollow_circular">("custom");
  const [colSolveFor, setColSolveFor] = useState<"capacity" | "max_length">("capacity");
  const [colBucklingCurve, setColBucklingCurve] = useState<"a0" | "a" | "b" | "c" | "d">("c");
  const [colGammaM1, setColGammaM1] = useState<number | null>(1.0);
  const [colB, setColB] = useState<number | null>(100); // rectangle width b (mm)
  const [colH, setColH] = useState<number | null>(100); // rectangle depth h (mm)
  const [colD, setColD] = useState<number | null>(114.3); // outer diameter D (mm, circular)
  const [colT, setColT] = useState<number | null>(6.3); // wall thickness t (mm, hollow)
  const [colAxial, setColAxial] = useState<number | null>(0); // applied N_Ed (kN, optional check)
  const [colTarget, setColTarget] = useState<number | null>(1000); // target load (kN, max-length mode)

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
  const [rcolB, setRcolB] = useState<number | null>(300); // rectangular width b (mm)
  const [rcolH, setRcolH] = useState<number | null>(500); // rectangular depth h (mm)
  const [rcolD, setRcolD] = useState<number | null>(500); // circular diameter D (mm)
  const [rcolCover, setRcolCover] = useState<number | null>(50); // cover to bar centroid (mm)
  const [rcolAs1, setRcolAs1] = useState<number | null>(1470); // tension-face steel (mm²)
  const [rcolAs2, setRcolAs2] = useState<number | null>(1470); // compression-face steel (mm²)
  const [rcolNBars, setRcolNBars] = useState<number | null>(8); // bars on the ring (circular)
  const [rcolAsTotal, setRcolAsTotal] = useState<number | null>(3216); // total steel (mm², circular)
  const [rcolNEd, setRcolNEd] = useState<number | null>(1107.57); // factored axial load (kN)
  const [rcolMEd, setRcolMEd] = useState<number | null>(300); // factored moment (kN·m, check mode)
  const [rcolFck, setRcolFck] = useState<number | null>(standardStrengths(defaultRcCode).fck); // concrete strength f_ck / f'_c / f_cu (MPa)
  const [rcolFyk, setRcolFyk] = useState<number | null>(standardStrengths(defaultRcCode).fyk); // steel yield f_yk / f_y (MPa)

  // RC section analysis (struct.rc_section) — one rectangular section for
  // flexure + shear + N–M together. Defaults use the flexure flagship section
  // (300×500, d 450, As 1470, fck 30, fyk 500; M_Rd = 247.56 kN·m) with
  // 2-leg R10 links at 200 mm (Asw 157 mm²) and no demands, so the run reports
  // capacities and a verdict of adequate with no utilisations.
  const [rcSecCode, setRcSecCode] = useState<"EC2" | "ACI" | "BS8110">(defaultRcCode);
  const [rcSecB, setRcSecB] = useState<number | null>(300);
  const [rcSecH, setRcSecH] = useState<number | null>(500);
  const [rcSecD, setRcSecD] = useState<number | null>(450);
  const [rcSecCover, setRcSecCover] = useState<number | null>(50);
  const [rcSecAs, setRcSecAs] = useState<number | null>(1470);
  const [rcSecAs2, setRcSecAs2] = useState<number | null>(0);
  const [rcSecAsw, setRcSecAsw] = useState<number | null>(157);
  const [rcSecS, setRcSecS] = useState<number | null>(200);
  const [rcSecFck, setRcSecFck] = useState<number | null>(standardStrengths(defaultRcCode).fck);
  const [rcSecFyk, setRcSecFyk] = useState<number | null>(standardStrengths(defaultRcCode).fyk);
  const [rcSecNEd, setRcSecNEd] = useState<number | null>(0);
  const [rcSecMEd, setRcSecMEd] = useState<number | null>(0);
  const [rcSecVEd, setRcSecVEd] = useState<number | null>(0);

  // Bearing capacity (geotech.bearing_capacity) inputs — a shallow footing.
  // Defaults reproduce the flagship example (Meyerhof strip, q_ult = 666.4 kPa).
  const [bcMethod, setBcMethod] = useState<"terzaghi" | "meyerhof" | "ec7">("meyerhof");
  const [bcShape, setBcShape] = useState<"strip" | "square" | "circular" | "rectangular">("strip");
  const [bcDrainage, setBcDrainage] = useState<"drained" | "undrained">("drained");
  const [bcSolveFor, setBcSolveFor] = useState<"capacity" | "footing_size">("capacity");
  const [bcB, setBcB] = useState<number | null>(2); // footing width / diameter B (m)
  const [bcL, setBcL] = useState<number | null>(3); // footing length L (m, rectangular)
  const [bcLBRatio, setBcLBRatio] = useState<number | null>(1.5); // L/B held while sizing (rectangular)
  const [bcDf, setBcDf] = useState<number | null>(1); // founding depth D_f (m)
  const [bcQ, setBcQ] = useState<number | null>(0); // applied / required load Q (kN or kN/m; 0 = none)
  const [bcGamma, setBcGamma] = useState<number | null>(18); // bulk unit weight γ (kN/m³)
  const [bcC, setBcC] = useState<number | null>(0); // cohesion c′ / undrained strength c_u (kPa)
  const [bcPhi, setBcPhi] = useState<number | null>(30); // friction angle φ′ (°)
  const [bcWaterTableDepth, setBcWaterTableDepth] = useState<number | null>(-1); // d_w (m); <0 = deep / none
  const [bcGammaSat, setBcGammaSat] = useState<number | null>(20); // γ_sat below the water table (kN/m³)
  const [bcFS, setBcFS] = useState<number | null>(3); // global factor of safety (Terzaghi / Meyerhof)
  const [bcGammaPhi, setBcGammaPhi] = useState<number | null>(1.25); // EC7 partial factor on tanφ′
  const [bcGammaC, setBcGammaC] = useState<number | null>(1.25); // EC7 partial factor on c′
  const [bcGammaCu, setBcGammaCu] = useState<number | null>(1.4); // EC7 partial factor on c_u
  const [bcAlpha, setBcAlpha] = useState<number | null>(0); // load inclination from vertical α (°)

  // Axial pile capacity (geotech.pile_capacity) — a single pile.
  // Defaults reproduce the BS 8004 clay golden case (D = 0.6 m, L = 15 m,
  // c_u = 60/80 kPa, α = 0.7, N_c = 9, FS = 2.5: Q_s = 1,187.5 kN,
  // Q_b = 203.6 kN, Q_ult = 1,391.1 kN, Q_all = 556.4 kN).
  const [pcCode, setPcCode] = useState<"BS8004" | "EC7" | "ACI">("BS8004");
  const [pcSolveFor, setPcSolveFor] = useState<"capacity" | "pile_length">("capacity");
  const [pcSoil, setPcSoil] = useState<"clay" | "sand">("clay");
  const [pcD, setPcD] = useState<number | null>(0.6); // pile diameter D (m)
  const [pcL, setPcL] = useState<number | null>(15); // pile length L (m) — capacity mode
  const [pcQ, setPcQ] = useState<number | null>(0); // applied axial load Q (kN; 0 = none)
  const [pcCu, setPcCu] = useState<number | null>(60); // undrained strength c_u, shaft average (kPa)
  const [pcCuBase, setPcCuBase] = useState<number | null>(80); // undrained strength c_u at the base (kPa)
  const [pcAlpha, setPcAlpha] = useState<number | null>(0.7); // adhesion factor α
  const [pcNc, setPcNc] = useState<number | null>(9); // end-bearing factor N_c
  const [pcPhi, setPcPhi] = useState<number | null>(32); // friction angle φ′ (°) — sand
  const [pcGammaEff, setPcGammaEff] = useState<number | null>(10); // effective unit weight γ′ (kN/m³) — sand
  const [pcBeta, setPcBeta] = useState<number | null>(0); // shaft coefficient β (0 = Burland default)
  const [pcFS, setPcFS] = useState<number | null>(2.5); // global factor of safety (BS 8004 / ACI)
  const [pcGammaCu, setPcGammaCu] = useState<number | null>(1.4); // EC7 partial factor on c_u
  const [pcGammaPhi, setPcGammaPhi] = useState<number | null>(1.25); // EC7 partial factor on tanφ′
  const [pcXi, setPcXi] = useState<number | null>(1.4); // EC7 correlation factor ξ
  const [pcGammaT, setPcGammaT] = useState<number | null>(1.4); // EC7 total resistance factor γ_t
  // Pile-cap check (optional — all-or-nothing; 0 = not given).
  const [pcCapB, setPcCapB] = useState<number | null>(0); // cap width B (mm)
  const [pcCapL, setPcCapL] = useState<number | null>(0); // cap length L (mm; 0 = square)
  const [pcCapBc, setPcCapBc] = useState<number | null>(0); // column width b_c (mm)
  const [pcCapHc, setPcCapHc] = useState<number | null>(0); // column depth h_c (mm; 0 = square)
  const [pcCapD, setPcCapD] = useState<number | null>(0); // cap effective depth d (mm)
  const [pcCapH, setPcCapH] = useState<number | null>(0); // cap overall depth h (mm)
  const [pcCapAsProv, setPcCapAsProv] = useState<number | null>(0); // cap provided bottom steel, B-direction (mm²)
  const [pcCapAsProvL, setPcCapAsProvL] = useState<number | null>(0); // cap provided bottom steel, L-direction (mm²)
  const [pcCapNPiles, setPcCapNPiles] = useState<number | null>(null); // piles under the cap (square grid) — null until the user picks a grid, so an untouched form never counts as a cap check
  const [pcCapSpacing, setPcCapSpacing] = useState<number | null>(0); // pile centre-to-centre spacing s (mm)
  const [pcCapFck, setPcCapFck] = useState<number | null>(30); // cap concrete strength (MPa)
  const [pcCapFyk, setPcCapFyk] = useState<number | null>(460); // cap steel yield (MPa)

  // Phase relationships (geotech.phase_relationships) — Das, Geotechnical
  // Engineering. Defaults reproduce the golden soil: e 0.85, w 30%,
  // G_s 2.70, γ_w 9.81 kN/m³ → n 45.9%, S_r 95.3%, γ_d 14.32 kN/m³,
  // γ 18.61 kN/m³. Water content may be zero (a dry soil) but never
  // negative; a degree of saturation above 100% is an engine anomaly,
  // not a wizard refusal — the wizard only refuses impossible inputs.
  const [phE, setPhE] = useState<number | null>(0.85);
  const [phW, setPhW] = useState<number | null>(30);
  const [phGs, setPhGs] = useState<number | null>(2.7);
  const [phGammaW, setPhGammaW] = useState<number | null>(9.81);

  // Pile group (geotech.pile_group) — Das, Geotechnical Engineering.
  // Defaults reproduce the golden 3 × 3 group: s 1.8 m, D 0.6 m, L 15 m,
  // single-pile Q_u 1,391.1 kN, f_s 42 kPa, q_b 720 kPa → Q_u,ind 12,519.9 kN,
  // Q_u,block 23,284.8 kN — the individuals govern. Rows and cols are
  // whole piles (integers ≥ 1); the unit resistances may be zero but
  // never negative. Rows/cols are plain number fields, not a grid
  // selector — there is no selector here that could start on a value
  // (cf. pcCapNPiles, which must start null so an untouched cap form
  // never counts as a cap check).
  const [pgRows, setPgRows] = useState<number | null>(3);
  const [pgCols, setPgCols] = useState<number | null>(3);
  const [pgSpacing, setPgSpacing] = useState<number | null>(1.8);
  const [pgDiameter, setPgDiameter] = useState<number | null>(0.6);
  const [pgLength, setPgLength] = useState<number | null>(15);
  const [pgSingleQu, setPgSingleQu] = useState<number | null>(1391.1);
  const [pgFs, setPgFs] = useState<number | null>(42);
  const [pgQb, setPgQb] = useState<number | null>(720);

  // Lateral earth pressure (geotech.lateral_earth_pressure) — a retaining wall.
  // Defaults reproduce the flagship gravity-wall golden case (K_a = 0.333,
  // P = 75 kN/m at ȳ = 1.667 m, FS_ot = 3.0, FS_sl = 2.31).
  const [lepMethod, setLepMethod] = useState<"rankine" | "coulomb">("rankine");
  const [lepCondition, setLepCondition] = useState<"active" | "passive" | "at_rest">("active");
  const [lepSolveFor, setLepSolveFor] = useState<"thrust" | "wall_stability">("wall_stability");
  const [lepH, setLepH] = useState<number | null>(5); // retained height H (m)
  const [lepGamma, setLepGamma] = useState<number | null>(18); // backfill unit weight γ (kN/m³)
  const [lepPhi, setLepPhi] = useState<number | null>(30); // friction angle φ′ (°)
  const [lepC, setLepC] = useState<number | null>(0); // cohesion c′ (kPa)
  const [lepBeta, setLepBeta] = useState<number | null>(0); // backfill slope β (°)
  const [lepDelta, setLepDelta] = useState<number | null>(20); // wall friction δ (°) — Coulomb
  const [lepWallBatter, setLepWallBatter] = useState<number | null>(0); // back-face batter θ (°) — Coulomb
  const [lepSurcharge, setLepSurcharge] = useState<number | null>(0); // surface surcharge q (kPa)
  const [lepWaterTableDepth, setLepWaterTableDepth] = useState<number | null>(-1); // d_w (m); < 0 = deep / none
  const [lepGammaSat, setLepGammaSat] = useState<number | null>(20); // γ_sat below the water table (kN/m³)
  const [lepOCR, setLepOCR] = useState<number | null>(1); // over-consolidation ratio (at-rest Jaky)
  const [lepK0, setLepK0] = useState<number | null>(0); // explicit at-rest K₀ override (0 = none)
  const [lepBaseWidth, setLepBaseWidth] = useState<number | null>(2.5); // gravity-wall base width B (m)
  const [lepWallUnitWeight, setLepWallUnitWeight] = useState<number | null>(24); // wall unit weight γ_wall (kN/m³)
  const [lepBaseFriction, setLepBaseFriction] = useState<number | null>(-1); // base friction δ_b (°); < 0 = use φ′
  const [lepBaseAdhesion, setLepBaseAdhesion] = useState<number | null>(0); // base adhesion c_b (kPa)
  const [lepPassiveToeDepth, setLepPassiveToeDepth] = useState<number | null>(0); // toe embedment D_p (m)

  // Slope stability (geotech.slope_stability) — a soil slope by three methods.
  // Defaults reproduce the flagship infinite-slope golden case with a pore-
  // pressure ratio (β = 18°, γ = 20, φ′ = 28°, z = 4 m, r_u = 0.3 ⇒ FS = 1.094);
  // the slices defaults reproduce the circular golden case (centre (5,12), R 13).
  const [ssMethod, setSsMethod] = useState<"infinite" | "planar" | "slices">("infinite");
  const [ssSolveFor, setSsSolveFor] = useState<"fos" | "critical_height">("fos");
  const [ssGamma, setSsGamma] = useState<number | null>(20); // bulk unit weight γ (kN/m³)
  const [ssPhi, setSsPhi] = useState<number | null>(28); // effective friction angle φ′ (°)
  const [ssC, setSsC] = useState<number | null>(0); // effective cohesion c′ (kPa)
  const [ssSlopeAngleDeg, setSsSlopeAngleDeg] = useState<number | null>(18); // slope face angle β (°)
  const [ssZ, setSsZ] = useState<number | null>(4); // slip-plane depth z (m) — infinite
  const [ssH, setSsH] = useState<number | null>(10); // slope height H (m) — planar / slices
  const [ssRu, setSsRu] = useState<number | null>(0.3); // pore-pressure ratio r_u = u/(γz)
  const [ssSeepageParallel, setSsSeepageParallel] = useState<boolean>(false); // seepage ∥ slope
  const [ssGammaSat, setSsGammaSat] = useState<number | null>(20); // γ_sat below the seepage line (kN/m³)
  const [ssSurcharge, setSsSurcharge] = useState<number | null>(0); // crest surcharge q (kPa)
  const [ssCircleX, setSsCircleX] = useState<number | null>(5); // trial-circle centre x (m) — slices
  const [ssCircleY, setSsCircleY] = useState<number | null>(12); // trial-circle centre y (m) — slices
  const [ssCircleR, setSsCircleR] = useState<number | null>(13); // trial-circle radius R (m) — slices
  const [ssNSlices, setSsNSlices] = useState<number | null>(30); // number of vertical slices — slices
  const [ssTargetFs, setSsTargetFs] = useState<number | null>(1.0); // target FS at critical height

  // Consolidation (geotech.consolidation) — 1-D primary consolidation, Terzaghi.
  // Defaults reproduce the flagship golden case: solve for the settlement
  // magnitude by the index method, a 6 m normally-consolidated clay (e₀ = 0.90,
  // Cc = 0.30) under σ'₀ = 100 kPa raised by Δσ' = 120 kPa → Sc = 0.3244 m,
  // ε_v = 5.41 %. The other three "Solve for" modes (time to a degree, degree at
  // a time, cv from an oedometer test) reuse the layer + their own rate fields.
  const [consSolveFor, setConsSolveFor] = useState<"settlement" | "time" | "degree" | "cv">("settlement");
  const [consMethod, setConsMethod] = useState<"index" | "mv">("index");
  const [consH0, setConsH0] = useState<number | null>(6); // compressible layer thickness H₀ (m)
  const [consE0, setConsE0] = useState<number | null>(0.9); // initial void ratio e₀ (index)
  const [consCc, setConsCc] = useState<number | null>(0.3); // compression index Cc (index)
  const [consCr, setConsCr] = useState<number | null>(0.03); // recompression index Cr (OC; index)
  const [consMv, setConsMv] = useState<number | null>(0.2); // volume compressibility mv (m²/MN)
  const [consSigma0, setConsSigma0] = useState<number | null>(100); // initial effective stress σ'₀ (kPa)
  const [consDeltaSigma, setConsDeltaSigma] = useState<number | null>(120); // stress increment Δσ' (kPa)
  const [consSigmaF, setConsSigmaF] = useState<number | null>(0); // final stress σ'f (kPa; 0 ⇒ use Δσ')
  const [consSigmaP, setConsSigmaP] = useState<number | null>(0); // preconsolidation σ'p (kPa; 0 ⇒ NC)
  const [consCv, setConsCv] = useState<number | null>(2); // coefficient of consolidation cv (m²/yr; time/degree)
  const [consDrainage, setConsDrainage] = useState<"double" | "single">("double"); // layer drainage
  const [consTargetU, setConsTargetU] = useState<number | null>(90); // target degree U (%; time)
  const [consTimeT, setConsTimeT] = useState<number | null>(3); // elapsed time t (yr; degree)
  const [consSpecHeight, setConsSpecHeight] = useState<number | null>(20); // oedometer specimen height (mm; cv)
  const [consFitTime, setConsFitTime] = useState<number | null>(10); // fitting time t₅₀/t₉₀ (min; cv)
  const [consFitU, setConsFitU] = useState<50 | 90>(90); // fitting point 50 or 90 (cv)
  const [consSpecDrainage, setConsSpecDrainage] = useState<"double" | "single">("double"); // specimen drainage

  // Manning open-channel inputs — a single trapezoidal section (scalars).
  // Defaults reproduce the golden example (Q = 30.72 m³/s, Fr = 0.41).
  const [mnShape, setMnShape] = useState<"trapezoidal" | "rectangular" | "triangular" | "circular">("trapezoidal");
  const [mnSolveFor, setMnSolveFor] = useState<"Q" | "normal_depth" | "slope" | "roughness">("Q");
  const [mnB, setMnB] = useState<number | null>(6);
  const [mnY, setMnY] = useState<number | null>(2);
  const [mnZ, setMnZ] = useState<number | null>(2);
  const [mnN, setMnN] = useState<number | null>(0.025);
  const [mnS, setMnS] = useState<number | null>(0.001);
  const [mnDiameter, setMnDiameter] = useState<number | null>(1.2);
  const [mnTargetQ, setMnTargetQ] = useState<number | null>(1.5);

  // Vertical-curve (trn.vertical_curve) geometry — scalar. Defaults reproduce the
  // golden crest example: g₁=+2 %, g₂=−4 %, L=300 m, PVI at sta 1000 / elev 100
  // → A=6 %, K=50, turning point sta 950 / elev 98.
  const [vcG1, setVcG1] = useState<number | null>(2);
  const [vcG2, setVcG2] = useState<number | null>(-4);
  const [vcLength, setVcLength] = useState<number | null>(300);
  const [vcPviSta, setVcPviSta] = useState<number | null>(1000);
  const [vcPviElev, setVcPviElev] = useState<number | null>(100);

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
  const [hcDesignSpeed, setHcDesignSpeed] = useState<number | null>(80); // V (km/h or mph)
  const [hcRadius, setHcRadius] = useState<number | null>(300); // built/target radius R
  const [hcSuperelevation, setHcSuperelevation] = useState<number | null>(0.07); // built e
  const [hcEMax, setHcEMax] = useState<number | null>(0.07); // maximum super-elevation
  const [hcSideFrictionMax, setHcSideFrictionMax] = useState<number | null>(0.15); // f_max (0 ⇒ table)
  const [hcSightDistance, setHcSightDistance] = useState<number | null>(0); // S (0 skips clearance)
  const [hcLaneWidth, setHcLaneWidth] = useState<number | null>(0); // rotated width w (0 skips runoff)
  const [hcNumLanesRotated, setHcNumLanesRotated] = useState<number | null>(1); // lanes rotated n
  const [hcRelativeGradient, setHcRelativeGradient] = useState<number | null>(0); // Δ (0 skips runoff)

  // Pavement design traffic (transport.pavement_traffic) — AASHTO 1993 ESAL
  // method. Defaults reproduce the golden road: AADT 5,000, 8% heavy, DD 0.5,
  // LDF 0.8, TF 1.5, r 3%, n 20 years → 240 ESALs/day, G 26.87,
  // W18 2,353,845 ESALs.
  const [ptAADT, setPtAADT] = useState<number | null>(5000);
  const [ptPctHeavy, setPtPctHeavy] = useState<number | null>(8);
  const [ptDD, setPtDD] = useState<number | null>(0.5);
  const [ptLDF, setPtLDF] = useState<number | null>(0.8);
  const [ptTF, setPtTF] = useState<number | null>(1.5);
  const [ptGrowth, setPtGrowth] = useState<number | null>(3);
  const [ptLife, setPtLife] = useState<number | null>(20);

  // Flexible pavement (transport.pavement_flexible) — AASHTO 1993 design
  // equation. Defaults reproduce the golden pavement: W18 2,353,845, CBR 7.5%,
  // R 90%, S0 0.45, p0 4.2, pt 2.5; 100 mm asphalt (a1 0.44), 175 mm base
  // (a2 0.14, m2 1.0), 200 mm subbase (a3 0.11, m3 1.0) → M_r 75.0 MPa,
  // SN_req 3.47, SN_prov 3.56, margin 0.09, U 0.974. A cleared D2/D3 means
  // no such layer.
  const [pvW18, setPvW18] = useState<number | null>(2353845);
  const [pvCBR, setPvCBR] = useState<number | null>(7.5);
  const [pvReliability, setPvReliability] = useState<number | null>(90);
  const [pvS0, setPvS0] = useState<number | null>(0.45);
  const [pvP0, setPvP0] = useState<number | null>(4.2);
  const [pvPt, setPvPt] = useState<number | null>(2.5);
  const [pvA1, setPvA1] = useState<number | null>(0.44);
  const [pvD1, setPvD1] = useState<number | null>(100);
  const [pvA2, setPvA2] = useState<number | null>(0.14);
  const [pvD2, setPvD2] = useState<number | null>(175);
  const [pvM2, setPvM2] = useState<number | null>(1.0);
  const [pvA3, setPvA3] = useState<number | null>(0.11);
  const [pvD3, setPvD3] = useState<number | null>(200);
  const [pvM3, setPvM3] = useState<number | null>(1.0);

  // Rigid pavement (transport.pavement_rigid) — Westergaard load stresses.
  // Defaults reproduce the golden slab: E 30,000 MPa, h 200 mm, k 0.05 MPa/mm,
  // μ 0.15, P 50 kN, a 150 mm, f_r 4.5 MPa → l 799.81 mm, b 140.68 mm,
  // σ_i 1.615, σ_e 2.415 (edge governs), σ_c 2.059, U 0.537.
  const [prE, setPrE] = useState<number | null>(30000);
  const [prH, setPrH] = useState<number | null>(200);
  const [prK, setPrK] = useState<number | null>(0.05);
  const [prMu, setPrMu] = useState<number | null>(0.15);
  const [prP, setPrP] = useState<number | null>(50);
  const [prA, setPrA] = useState<number | null>(150);
  const [prFr, setPrFr] = useState<number | null>(4.5);

  // Rapid sand filtration (env.water_filtration) — Ten States Standards
  // practice. Defaults reproduce the golden plant: Q 10,000 m³/day, v 5 m/h,
  // n 4 beds, backwash 30 m/h for 10 min, 1 backwash/bed/day → Q_h 416.67 m³/h,
  // A 83.33 m², A_f 21 m² (20.83 rounded up), A_prov 84 m², v_actual 4.96 m/h,
  // V_bw 420 m³/day (4.2%), v_one_out 6.61 m/h (above the design rate — a
  // limitation, not a failure). Bed area is null in design mode (it is the
  // answer); check mode verifies given beds.
  const [wfSolveFor, setWfSolveFor] = useState<"design" | "check">("design");
  const [wfFlow, setWfFlow] = useState<number | null>(10000);
  const [wfRate, setWfRate] = useState<number | null>(5);
  const [wfNBeds, setWfNBeds] = useState<number | null>(4);
  const [wfBedArea, setWfBedArea] = useState<number | null>(null);
  const [wfBackwashRate, setWfBackwashRate] = useState<number | null>(30);
  const [wfBackwashMin, setWfBackwashMin] = useState<number | null>(10);
  const [wfBackwashesPerDay, setWfBackwashesPerDay] = useState<number | null>(1);

  // Disinfection CT / chlorination (env.water_disinfection) — USEPA SWTR CT
  // tables as the source of the GIVEN required CT. Defaults reproduce the
  // golden plant: Q 10,000 m³/day, demand 1.0 mg/L, residual 0.5 mg/L,
  // t 30 min, CT_req 45 mg·min/L → D 1.5 mg/L, CT 45 mg·min/L, margin 0
  // (met exactly, zero margin — a limitation, not a failure), utilisation
  // 1.0, M 15 kg/day.
  const [wdFlow, setWdFlow] = useState<number | null>(10000);
  const [wdDemand, setWdDemand] = useState<number | null>(1.0);
  const [wdResidual, setWdResidual] = useState<number | null>(0.5);
  const [wdContactMin, setWdContactMin] = useState<number | null>(30);
  const [wdCtReq, setWdCtReq] = useState<number | null>(45);

  // Rational method peak runoff (hyd.rational_runoff) — Chow, Applied
  // Hydrology. Defaults reproduce the golden catchment: A 2.5 km², C 0.45,
  // L 800 m, S 0.02, i 80 mm/hr (given from the IDF curves at duration
  // Tc) → Tc 15.1 min, Qp 25.0 m³/s, q 10.0 m³/s/km².
  const [hrArea, setHrArea] = useState<number | null>(2.5);
  const [hrCoeff, setHrCoeff] = useState<number | null>(0.45);
  const [hrFlowPath, setHrFlowPath] = useState<number | null>(800);
  const [hrSlope, setHrSlope] = useState<number | null>(0.02);
  const [hrIntensity, setHrIntensity] = useState<number | null>(80);

  // Triangular unit hydrograph (hyd.unit_hydrograph) — Chow, Applied
  // Hydrology. Defaults reproduce the golden storm on the same catchment:
  // P 80 mm, losses 30 mm, A 2.5 km², T_b 6 hr → P_e 50 mm,
  // V 125,000 m³, Qp 11.57 m³/s, Qavg 5.79 m³/s (exactly half the peak).
  const [hhRainfall, setHhRainfall] = useState<number | null>(80);
  const [hhLosses, setHhLosses] = useState<number | null>(30);
  const [hhArea, setHhArea] = useState<number | null>(2.5);
  const [hhBaseTime, setHhBaseTime] = useState<number | null>(6);

  // Gumbel flood frequency (hyd.flood_frequency) — Chow, Applied
  // Hydrology. Defaults reproduce the golden record: 20 years of annual
  // maxima, mean 45 m³/s, s 12 m³/s, T 100 years → β 9.36 m³/s,
  // u 39.60 m³/s, y_100 4.60, Q100 82.6 m³/s. A 20-year record is short
  // for a 100-year estimate — an extrapolation, with large uncertainty.
  const [hfMean, setHfMean] = useState<number | null>(45);
  const [hfStd, setHfStd] = useState<number | null>(12);
  const [hfReturnPeriod, setHfReturnPeriod] = useState<number | null>(100);
  const [hfNYears, setHfNYears] = useState<number | null>(20);

  // Φ-index losses (hyd.infiltration) — Chow, Applied Hydrology.
  // Defaults reproduce the golden storm: P 60 mm over 3 hr, runoff
  // 24 mm → losses L 36 mm, Φ 12.0 mm/hr. Zero runoff is a real edge
  // (the catchment keeps the whole storm).
  const [hiRainfall, setHiRainfall] = useState<number | null>(60);
  const [hiRunoff, setHiRunoff] = useState<number | null>(24);
  const [hiDuration, setHiDuration] = useState<number | null>(3);

  // Hydrostatic pressure & gate force (hyd.hydrostatic_pressure) — White,
  // Fluid Mechanics. Defaults reproduce the golden gate: water ρ 1000 kg/m³,
  // g 9.81 m/s², gate 2 m tall × 1 m wide, top edge 2 m below the surface,
  // gauge pressure reported at 5 m, p_atm 101.3 kPa → p_gauge 49.05 kPa,
  // p_centroid 29.43 kPa (centroid at 3 m), F 58.86 kN, p_abs 150.35 kPa,
  // head 5.0 m. The gate top may sit at the surface (0) but never above it.
  const [hpRho, setHpRho] = useState<number | null>(1000);
  const [hpG, setHpG] = useState<number | null>(9.81);
  const [hpDepth, setHpDepth] = useState<number | null>(5);
  const [hpTopDepth, setHpTopDepth] = useState<number | null>(2);
  const [hpGateHeight, setHpGateHeight] = useState<number | null>(2);
  const [hpGateWidth, setHpGateWidth] = useState<number | null>(1);
  const [hpPatm, setHpPatm] = useState<number | null>(101.3);

  // Venturi meter (hyd.venturi_meter) — White, Fluid Mechanics. Defaults
  // reproduce the golden meter: 0.3 m pipe narrowing to a 0.15 m throat,
  // Q 0.1 m³/s, water ρ 1000 kg/m³, g 9.81 m/s² → V₁ 1.4147 m/s,
  // V₂ 5.6588 m/s, Δp 15.01 kPa, Δh 1.53 m. The throat must be strictly
  // narrower than the pipe (D₂ < D₁) — a throat as wide as the pipe is
  // no contraction and no Venturi.
  const [vnD1, setVnD1] = useState<number | null>(0.3);
  const [vnD2, setVnD2] = useState<number | null>(0.15);
  const [vnDischarge, setVnDischarge] = useState<number | null>(0.1);
  const [vnRho, setVnRho] = useState<number | null>(1000);
  const [vnG, setVnG] = useState<number | null>(9.81);

  // Axial stress, strain and extension (struct.axial_stress) — Gere &
  // Goodno, Mechanics of Materials. Defaults reproduce the golden bar:
  // P 120 kN tension, A 600 mm², E 200 GPa, L 2 m, f_y 275 MPa (S275)
  // → σ 200 MPa, ε 0.001, δ 2.0 mm. Compression is a negative load —
  // the stress is checked against f_y either way, with a buckling
  // limitation (see Column buckling).
  const [axLoad, setAxLoad] = useState<number | null>(120);
  const [axArea, setAxArea] = useState<number | null>(600);
  const [axModulus, setAxModulus] = useState<number | null>(200);
  const [axLength, setAxLength] = useState<number | null>(2);
  const [axYield, setAxYield] = useState<number | null>(275);

  // Bending stress in a rectangular section (struct.bending_stress) —
  // Gere & Goodno, Mechanics of Materials. Defaults reproduce the
  // golden section: M 20 kN·m sagging, rectangle b 100 mm, d 200 mm
  // → I 66,666,666.67 mm⁴, Z 666,667 mm³, σ_max 30 MPa. Hogging is a
  // negative moment; the sign carries through σ_max. No yield check —
  // the hand example has no f_y input.
  const [bnMoment, setBnMoment] = useState<number | null>(20);
  const [bnWidth, setBnWidth] = useState<number | null>(100);
  const [bnDepth, setBnDepth] = useState<number | null>(200);

  // Shear stress in a rectangular beam (struct.shear_stress) — Gere &
  // Goodno, Mechanics of Materials. Defaults reproduce the golden beam:
  // V 30 kN, rectangle b 100 mm, d 200 mm → τ_avg 1.5 MPa, τ_max
  // 2.25 MPa at the neutral axis, 0 MPa at the outer fibres. The 1.5
  // factor belongs to the rectangle only. Negative shear is legitimate
  // (reversed shear) — the sign carries through.
  const [ssShear, setSsShear] = useState<number | null>(30);
  const [ssWidth, setSsWidth] = useState<number | null>(100);
  const [ssDepth, setSsDepth] = useState<number | null>(200);

  // Torsion of a solid circular shaft (struct.torsion) — Gere & Goodno,
  // Mechanics of Materials. Defaults reproduce the golden shaft: T 1 kN·m,
  // solid shaft d 50 mm, G 79 GPa, L 1.5 m → J 613,592 mm⁴, τ_max 40.7 MPa,
  // τ_mid 20.4 MPa, φ 1.77° (0.0309 rad). Reversed torque is a negative
  // value. Hollow shafts are not implemented; the elastic range is a
  // stated condition, not a computed check.
  const [toTorque, setToTorque] = useState<number | null>(1);
  const [toDiameter, setToDiameter] = useState<number | null>(50);
  const [toShearModulus, setToShearModulus] = useState<number | null>(79);
  const [toLength, setToLength] = useState<number | null>(1.5);

  // Beam calculus (math.beam_calculus) — Stewart, Calculus. Defaults
  // reproduce the golden beam: L 6 m, w 10 kN/m, n 6 intervals of h 1 m →
  // R_A = R_B = 30 kN, M_max 45 kN·m, ∫V dx = 0 kN·m, ∫M dx = 180 kN·m²
  // (exact), trapezoidal 175 kN·m², Simpson 180 kN·m². A negative UDL is
  // a legitimate upward load; intervals must be an even integer ≥ 2
  // (Simpson's rule). Full-span UDL only.
  const [bcSpan, setBcSpan] = useState<number | null>(6);
  const [bcUdl, setBcUdl] = useState<number | null>(10);
  const [bcIntervals, setBcIntervals] = useState<number | null>(6);

  // Two simultaneous equations (math.linear_system_2x2) — Kreyszig,
  // Advanced Engineering Mathematics (Part B, Ch. 7). Defaults reproduce
  // the golden system: 2x + 3y = 13, 5x − y = 7 → det A = −17, x = 2
  // (Cramer's rule), y = 3 (substitution from equation (2)), both
  // equations verified by substitution. Any coefficient may legitimately
  // be zero or negative; a singular system (det = 0) is refused by the
  // engine, not by the form. 2×2 only.
  const [mxA1, setMxA1] = useState<number | null>(2);
  const [mxB1, setMxB1] = useState<number | null>(3);
  const [mxC1, setMxC1] = useState<number | null>(13);
  const [mxA2, setMxA2] = useState<number | null>(5);
  const [mxB2, setMxB2] = useState<number | null>(-1);
  const [mxC2, setMxC2] = useState<number | null>(7);

  // Beam ODE (math.beam_ode) — Kreyszig, Advanced Engineering Mathematics
  // (Part A, ODEs). Defaults reproduce the golden beam: L 6 m, w 10 kN/m,
  // EI 20,000 kN·m² (assumed) → C₁ = −90 kN·m², C₂ = 0, δ_mid 8.44 mm
  // downward (168.75/EI), slope_A −0.0045 rad; 5wL⁴/384EI = 8.44 mm agrees.
  // A negative UDL is a legitimate upward load. Simply-supported full-span
  // UDL only; EI is an assumed input, not measured.
  const [boSpan, setBoSpan] = useState<number | null>(6);
  const [boUdl, setBoUdl] = useState<number | null>(10);
  const [boEI, setBoEI] = useState<number | null>(20000);

  // DO-sag (env.do_sag) inputs — scalar. Defaults reproduce the golden example:
  // L₀=20, D₀=2, k_d=0.30, k_r=0.60, DO_sat=9, u=0.4 m/s → t_c=1.96 d,
  // DO_min=3.44 mg/L, D_c=5.56 mg/L, x_c=67.7 km. Velocity is optional (0 skips
  // the critical distance).
  const [dsL0, setDsL0] = useState<number | null>(20);
  const [dsD0, setDsD0] = useState<number | null>(2);
  const [dsKd, setDsKd] = useState<number | null>(0.3);
  const [dsKr, setDsKr] = useState<number | null>(0.6);
  const [dsDoSat, setDsDoSat] = useState<number | null>(9);
  const [dsVelocity, setDsVelocity] = useState<number | null>(0.4);

  // Hydraulic-jump (hyd.hydraulic_jump) inputs — scalar. Defaults reproduce the
  // golden example: y₁=0.5 m, q=3 m²/s, g=9.81 → V₁=6 m/s, Fr₁=2.71 (super-
  // critical), y₂=1.682 m, ΔE=0.491 m, Fr₂=0.439, y_c=0.972 m, oscillating jump.
  const [hjY1, setHjY1] = useState<number | null>(0.5);
  const [hjQ, setHjQ] = useState<number | null>(3);
  const [hjG, setHjG] = useState<number | null>(9.81);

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
  const [pfLength, setPfLength] = useState<number | null>(1000); // pipe length L (m)
  const [pfDiameter, setPfDiameter] = useState<number | null>(0.3); // internal diameter D (m)
  const [pfDischarge, setPfDischarge] = useState<number | null>(0.1); // discharge Q (m³/s)
  const [pfVelocity, setPfVelocity] = useState<number | null>(1.4147); // mean velocity V (m/s; alt to Q)
  const [pfRoughness, setPfRoughness] = useState<number | null>(0.045); // absolute roughness ε (mm; Darcy)
  const [pfNu, setPfNu] = useState<number | null>(1.004e-6); // kinematic viscosity ν (m²/s; Darcy)
  const [pfHwC, setPfHwC] = useState<number | null>(130); // Hazen–Williams coefficient C
  const [pfMinorK, setPfMinorK] = useState<number | null>(0); // Σ minor-loss coefficients K (fittings)
  const [pfHfAvailable, setPfHfAvailable] = useState<number | null>(5.175); // available head (m; flow / diameter)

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
  const [sedDiameter, setSedDiameter] = useState<number | null>(0.02); // particle diameter d (mm)
  const [sedParticleDensity, setSedParticleDensity] = useState<number | null>(2650); // ρp (kg/m³)
  const [sedTemperature, setSedTemperature] = useState<number | null>(20); // water temperature T (°C)
  const [sedFluidDensity, setSedFluidDensity] = useState<number | null>(0); // ρ override (kg/m³; 0 = from T)
  const [sedFluidViscosity, setSedFluidViscosity] = useState<number | null>(0); // μ override (Pa·s; 0 = from T)
  const [sedFlow, setSedFlow] = useState<number | null>(8000); // design flow Q (m³/d)
  const [sedAreaInput, setSedAreaInput] = useState<"area" | "lw">("area"); // basin plan: area or L×W
  const [sedSurfaceArea, setSedSurfaceArea] = useState<number | null>(200); // plan area A (m²)
  const [sedLength, setSedLength] = useState<number | null>(20); // basin length (m)
  const [sedWidth, setSedWidth] = useState<number | null>(10); // basin width (m)
  const [sedDepth, setSedDepth] = useState<number | null>(3); // side water depth H (m; 0 skips detention time)

  // Concrete compressive-strength inputs — specimen geometry + RAW failure loads.
  // Defaults reproduce the golden example: three 150 mm cubes at 675/742.5/810 kN
  // → f_c 30/33/36, f_cm 33.0, s 3.0, f_ck 28.08; conforms to a specified 25 MPa.
  const [csSpecimen, setCsSpecimen] = useState<string>("cube_150");
  const [csFractileK, setCsFractileK] = useState<number | null>(1.64);
  const [csSpecified, setCsSpecified] = useState<number | null>(25);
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
  const [flexSpan, setFlexSpan] = useState<number | null>(300);
  const [flexWidth, setFlexWidth] = useState<number | null>(100);
  const [flexDepth, setFlexDepth] = useState<number | null>(100);
  const [flexFractileK, setFlexFractileK] = useState<number | null>(1.64);
  const [flexSpecified, setFlexSpecified] = useState<number | null>(4);
  const [flexSpecimens, setFlexSpecimens] = useState<FlexuralSpecimenRow[]>([
    { failureLoad: 15 },
    { failureLoad: 16.5 },
    { failureLoad: 18 },
  ]);

  // Traverse (Bowditch) inputs — repeating legs {bearing°, length} + the start
  // station coordinates (scalars). Defaults reproduce the golden example: a
  // four-leg cardinal loop that closes with e = 1.000 m, precision 1:599 and an
  // enclosed area of 19 899.83 m².
  const [travStartE, setTravStartE] = useState<number | null>(1000);
  const [travStartN, setTravStartN] = useState<number | null>(1000);
  const [travLegs, setTravLegs] = useState<TraverseLegRow[]>([
    { bearing: 90, length: 200 },
    { bearing: 180, length: 100 },
    { bearing: 270, length: 200 },
    { bearing: 0, length: 99 },
  ]);
  // Optional project-specified minimum relative precision (1:X); 0 = not
  // supplied, so the engine reports the precision without an acceptance check.
  const [travMinPrecision, setTravMinPrecision] = useState<number | null>(0);

  // Circular-curve (svy.circular_curve) geometry — scalar. Defaults reproduce the
  // golden example: Δ = 60°, R = 300 m, PI at chainage 1000 m, pegs every 20 m
  // → T = 173.205 m, L = 314.159 m, PC at 826.795, PT at 1140.954, E = 46.410 m,
  // and the deflection schedule closes on Δ/2 = 30°00′00″ at the PT.
  const [ccDelta, setCcDelta] = useState<number | null>(60);
  const [ccRadius, setCcRadius] = useState<number | null>(300);
  const [ccPiStation, setCcPiStation] = useState<number | null>(1000);
  const [ccInterval, setCcInterval] = useState<number | null>(20);

  // Levelling reduction (svy.levelling) — a level book (repeating station rows,
  // each carrying only the columns it fills: BS / IS / FS + optional chainage)
  // plus the datum RL, reduction method and closing-benchmark settings. Defaults
  // reproduce the golden two-set-up run: RLs 100.5 / 101.0 / 101.2 / 101.8 / 100.5,
  // ΣBS−ΣFS = +0.500 = last−first, misclosure +20 mm onto BM 100.480 (within 25 mm),
  // and the distance-weighted adjustment closes the last level exactly.
  const [lvlMethod, setLvlMethod] = useState<"rise_fall" | "collimation" | "both">("both");
  const [lvlDatum, setLvlDatum] = useState<number | null>(100);
  const [lvlRows, setLvlRows] = useState<LevelStationRow[]>([
    { station: "BM", bs: 2.0, is: null, fs: null, distance: 0 },
    { station: "A", bs: null, is: 1.5, fs: null, distance: 30 },
    { station: "B", bs: null, is: 1.0, fs: null, distance: 60 },
    { station: "CP1", bs: 1.8, is: null, fs: 0.8, distance: 100 },
    { station: "C", bs: null, is: 1.2, fs: null, distance: 140 },
    { station: "D", bs: null, is: null, fs: 2.5, distance: 180 },
  ]);
  const [lvlClosingRl, setLvlClosingRl] = useState<number | null>(100.48);
  const [lvlHasClosing, setLvlHasClosing] = useState<boolean>(true);
  const [lvlAdjust, setLvlAdjust] = useState<boolean>(true);
  const [lvlPermissibleMm, setLvlPermissibleMm] = useState<number | null>(25);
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
    method === "steel-beam"
      ? sbCode === "AISC"
        ? STEEL_BEAM_AISC_EXAMPLE
        : sbCode === "EC3"
          ? STEEL_BEAM_EC3_EXAMPLE
          : STEEL_BEAM_EXAMPLE
      : method === "tension-member"
      ? tnCode === "AISC"
        ? STEEL_TENSION_AISC_EXAMPLE
        : tnCode === "BS5950"
          ? STEEL_TENSION_BS5950_EXAMPLE
          : STEEL_TENSION_EXAMPLE
      : method === "bolted-connection"
      ? cnCode === "AISC"
        ? STEEL_CONNECTION_AISC_EXAMPLE
        : cnCode === "BS5950"
          ? STEEL_CONNECTION_BS5950_EXAMPLE
          : STEEL_CONNECTION_EXAMPLE
      : method === "rc-slab"
      ? slCode === "ACI"
        ? RC_SLAB_ACI_EXAMPLE
        : slCode === "EC2"
          ? RC_SLAB_EC2_EXAMPLE
          : RC_SLAB_EXAMPLE
      : method === "pad-footing"
      ? pdCode === "ACI"
        ? PAD_FOOTING_ACI_EXAMPLE
        : pdCode === "EC2"
          ? PAD_FOOTING_EC2_EXAMPLE
          : PAD_FOOTING_EXAMPLE
      : method === "pile-capacity"
      ? pcCode === "ACI"
        ? PILE_CAPACITY_ACI_EXAMPLE
        : pcCode === "EC7"
          ? PILE_CAPACITY_EC7_EXAMPLE
          : PILE_CAPACITY_EXAMPLE
      : method === "rc-beam-shear"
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
    method === "steel-beam"
      ? sbCode === "AISC"
        ? "AISC 360, Ch. F/G"
        : sbCode === "EC3"
          ? "BS EN 1993-1-1:2005, §§6.2/6.3.2"
          : "BS 5950-1:2000, §4.2/§4.3.6"
      : method === "tension-member"
      ? tnCode === "AISC"
        ? "AISC 360, Ch. D"
        : tnCode === "BS5950"
          ? "BS 5950-1:2000, §4.6"
          : "BS EN 1993-1-1:2005, §6.2.3"
      : method === "bolted-connection"
      ? cnCode === "AISC"
        ? "AISC 360, Ch. J"
        : cnCode === "BS5950"
          ? "BS 5950-1:2000, §6.3"
          : "BS EN 1993-1-8:2005, §3.6"
      : method === "rc-slab"
      ? slCode === "ACI"
        ? "ACI 318-19, Ch. 7"
        : slCode === "EC2"
          ? "BS EN 1992-1-1:2004, §9.3"
          : "BS 8110-1:1997, §3.5"
      : method === "pad-footing"
      ? pdCode === "ACI"
        ? "ACI 318-19, Ch. 13"
        : pdCode === "BS8110"
          ? "BS 8110-1:1997, §3.11"
          : cfg.standard
      : method === "pile-capacity"
      ? pcCode === "ACI"
        ? "ACI 318-19, Ch. 13"
        : pcCode === "EC7"
          ? "BS EN 1997-1:2004, §7; BS EN 1992-1-1:2004, §6.4"
          : "BS 8004; BS 8110-1:1997, §3.11"
      : method === "rc-beam-shear"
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

  function setSpecimen(i: number, field: keyof TriaxialSpecimenRow, val: number | null) {
    setSpecimens((prev) => prev.map((t, idx) => (idx === i ? { ...t, [field]: val } : t)));
  }
  function setLoad(i: number, field: keyof BeamLoad, val: number | null) {
    setLoads((prev) => prev.map((l, idx) => (idx === i ? { ...l, [field]: val } : l)));
  }
  function setSupport(i: number, patch: Partial<BeamSupportRow>) {
    setBeamSupports((prev) => prev.map((s, idx) => (idx === i ? { ...s, ...patch } : s)));
  }
  function setBand(i: number, field: keyof BeamBandRow, val: number | null) {
    setBeamBands((prev) => prev.map((b, idx) => (idx === i ? { ...b, [field]: val } : b)));
  }
  function setMoment(i: number, field: keyof BeamMomentRow, val: number | null) {
    setBeamMoments((prev) => prev.map((m, idx) => (idx === i ? { ...m, [field]: val } : m)));
  }
  // Switch support preset. Custom is seeded from the current span so the editor
  // opens with a sensible simply-supported pair to adjust rather than a blank.
  function chooseBeamPreset(p: BeamPreset) {
    setBeamPreset(p);
    if (p === "custom" && beamSupports.length === 0) {
      setBeamSupports([
        { position: 0, kind: "pin" },
        { position: span ?? 0, kind: "roller" },
      ]);
    }
  }
  function setLlTrial(i: number, field: keyof LLTrialRow, val: number | null) {
    setLlTrials((prev) => prev.map((t, idx) => (idx === i ? { ...t, [field]: val } : t)));
  }
  function setPlTrial(i: number, field: keyof MoistureRow, val: number | null) {
    setPlTrials((prev) => prev.map((s, idx) => (idx === i ? { ...s, [field]: val } : s)));
  }
  function setNatural(field: keyof MoistureRow, val: number | null) {
    setNaturalSpecimen((prev) => ({ ...(prev ?? { tinMass: 0, tinWetMass: 0, tinDryMass: 0 }), [field]: val }));
  }
  function setCompTrial(i: number, field: keyof CompTrialRow, val: number | null) {
    setCompTrials((prev) => prev.map((t, idx) => (idx === i ? { ...t, [field]: val } : t)));
  }
  function setSieve(i: number, field: keyof SieveRow, val: number | null) {
    setSieves((prev) => prev.map((t, idx) => (idx === i ? { ...t, [field]: val } : t)));
  }
  function setShear(i: number, field: keyof ShearRow, val: number | null) {
    setShearSpecimens((prev) => prev.map((t, idx) => (idx === i ? { ...t, [field]: val } : t)));
  }
  function setConcreteSpecimen(i: number, val: number | null) {
    setConcreteSpecimens((prev) => prev.map((t, idx) => (idx === i ? { failureLoad: val } : t)));
  }
  function setFlexSpecimen(i: number, val: number | null) {
    setFlexSpecimens((prev) => prev.map((t, idx) => (idx === i ? { failureLoad: val } : t)));
  }
  function setTravLeg(i: number, field: keyof TraverseLegRow, val: number | null) {
    setTravLegs((prev) => prev.map((t, idx) => (idx === i ? { ...t, [field]: val } : t)));
  }
  // A level-book cell edit: NumberField already commits a number or null
  // (empty), so this just stores it — an empty box stays null and is never
  // read as a real 0.000 reading.
  function setLvlCell(i: number, field: "bs" | "is" | "fs" | "distance", val: number | null) {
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
    } else if (targetMethod === "pad-footing") {
      const pdCodePrefill = oneOf(pick("code", "pdCode"), ["EC2", "ACI", "BS8110"] as const, defaultRcCode);
      setPdCode(pdCodePrefill);
      setPdSolveFor(oneOf(pick("solve_for", "pdSolveFor"), ["design", "check"] as const, "design"));
      setPdNEd(num(pick("N_Ed", "pdNEd"), 1200));
      setPdQAllow(num(pick("q_allow", "pdQAllow"), 150));
      setPdBc(num(pick("bc", "pdBc"), 400));
      setPdHc(num(pick("hc", "pdHc"), 0));
      setPdD(num(pick("d", "pdD"), 550));
      setPdH(num(pick("h", "pdH"), 650));
      setPdB(num(pick("B", "pdB"), 2850));
      setPdL(num(pick("L", "pdL"), 0));
      setPdAsProv(num(pick("As_prov", "pdAsProv"), 3000));
      setPdAsProvL(num(pick("As_prov_L", "pdAsProvL"), 0));
      setPdFck(num(pick("fck", "pdFck"), 30));
      setPdFyk(num(pick("fyk", "pdFyk"), pdCodePrefill === "BS8110" ? 460 : pdCodePrefill === "ACI" ? 420 : 500));
    } else if (targetMethod === "rc-slab") {
      const slCodePrefill = oneOf(pick("code", "slCode"), ["EC2", "ACI", "BS8110"] as const, defaultRcCode);
      setSlCode(slCodePrefill);
      setSlSolveFor(oneOf(pick("solve_for", "slSolveFor"), ["design", "check"] as const, "design"));
      setSlSupport(
        oneOf(pick("support", "slSupport"), ["simply_supported", "one_end_continuous", "both_ends_continuous", "cantilever"] as const, "simply_supported"),
      );
      setSlL(num(pick("L", "slL"), 4000));
      setSlWEd(num(pick("w_Ed", "slWEd"), 12));
      setSlD(num(pick("d", "slD"), 185));
      setSlH(num(pick("h", "slH"), 210));
      setSlAsProv(num(pick("As_prov", "slAsProv"), 500));
      setSlAsProvTrans(num(pick("As_prov_trans", "slAsProvTrans"), 500));
      setSlNEd(num(pick("N_Ed", "slNEd"), 0));
      setSlBc(num(pick("bc", "slBc"), 0));
      setSlHc(num(pick("hc", "slHc"), 0));
      setSlFck(num(pick("fck", "slFck"), 30));
      setSlFyk(num(pick("fyk", "slFyk"), slCodePrefill === "BS8110" ? 460 : slCodePrefill === "ACI" ? 420 : 500));
    } else if (targetMethod === "rc-slab-ddm") {
      setDdmL1(num(pick("l1", "ddmL1"), 6000));
      setDdmL2(num(pick("l2", "ddmL2"), 4000));
      setDdmC1(num(pick("c1", "ddmC1"), 500));
      setDdmC2(num(pick("c2", "ddmC2"), 500));
      setDdmQu(num(pick("qu", "ddmQu"), 12.56));
      setDdmD(num(pick("D", "ddmD"), 7.8));
      setDdmL(num(pick("L", "ddmL"), 2.0));
      setDdmSpans1(num(pick("spans_1", "ddmSpans1"), 3));
      setDdmSpans2(num(pick("spans_2", "ddmSpans2"), 3));
      setDdmH(num(pick("h", "ddmH"), 200));
      setDdmDepth(num(pick("d", "ddmDepth"), 170));
      setDdmFck(num(pick("fc", "fck"), 25));
      setDdmFyk(num(pick("fy", "fyk"), 420));
    } else if (targetMethod === "steel-beam") {
      const sbCodePrefill = oneOf(pick("code", "sbCode"), ["BS5950", "EC3", "AISC"] as const, "BS5950");
      setSbCode(sbCodePrefill);
      setSbSolveFor(oneOf(pick("solve_for", "sbSolveFor"), ["design", "check"] as const, "check"));
      setSbSupport(
        oneOf(pick("support", "sbSupport"), ["simply_supported", "one_end_continuous", "both_ends_continuous", "cantilever"] as const, "simply_supported"),
      );
      setSbL(num(pick("L", "sbL"), 6000));
      setSbLb(num(pick("L_b", "sbLb"), 6000));
      setSbWEd(num(pick("w_Ed", "sbWEd"), 30));
      setSbWSLS(num(pick("w_SLS", "sbWSLS"), 20));
      setSbD(num(pick("D", "sbD"), 453.4));
      setSbBf(num(pick("bf", "sbBf"), 189.9));
      setSbTf(num(pick("tf", "sbTf"), 12.7));
      setSbTw(num(pick("tw", "sbTw"), 8.5));
      setSbR(num(pick("r", "sbR"), 10.2));
      setSbA(num(pick("A", "sbA"), 8550));
      setSbIx(num(pick("Ix", "sbIx"), 293800000));
      setSbIy(num(pick("Iy", "sbIy"), 14520000));
      setSbZx(num(pick("Zx", "sbZx"), 1296000));
      setSbSx(num(pick("Sx", "sbSx"), 1471000));
      setSbRy(num(pick("ry", "sbRy"), 41.2));
      setSbJ(num(pick("J", "sbJ"), 371000));
      setSbCw(num(pick("Cw", "sbCw"), 705000000000));
      setSbFy(num(pick("fy", "sbFy"), sbCodePrefill === "AISC" ? 345 : 275));
      setSbE(num(pick("E", "sbE"), 0));
      setSbGammaM0(num(pick("gamma_M0", "sbGammaM0"), 1.0));
      setSbGammaM1(num(pick("gamma_M1", "sbGammaM1"), 1.0));
      setSbDeflLimit(num(pick("defl_limit", "sbDeflLimit"), 360));
      const restrainedPrefill = pick("restrained", "sbRestrained");
      setSbRestrained(restrainedPrefill === true || restrainedPrefill === "true");
      setSbLEFactor(num(pick("LE_factor", "sbLEFactor"), 1.0));
    } else if (targetMethod === "tension-member") {
      setTnCode(oneOf(pick("code", "tnCode"), ["EC3", "BS5950", "AISC"] as const, "EC3"));
      setTnB(num(pick("b", "tnB"), 200));
      setTnT(num(pick("t", "tnT"), 12));
      setTnFy(num(pick("fy", "tnFy"), 275));
      setTnFu(num(pick("fu", "tnFu"), 430));
      setTnHoles(num(pick("n_holes", "tnHoles"), 2));
      setTnD0(num(pick("d0", "tnD0"), 22));
    } else if (targetMethod === "bolted-connection") {
      setCnCode(oneOf(pick("code", "cnCode"), ["EC3", "BS5950", "AISC"] as const, "EC3"));
      setCnBolts(num(pick("n_bolts", "cnBolts"), 4));
      setCnPlanes(num(pick("n_shear_planes", "cnPlanes"), 1) === 2 ? 2 : 1);
      setCnD(num(pick("d", "cnD"), 20));
      setCnD0(num(pick("d0", "cnD0"), 22));
      setCnAs(num(pick("A_s", "cnAs"), 245));
      setCnGrade(str(pick("bolt_grade", "cnGrade"), "8.8"));
      setCnFub(num(pick("f_ub", "cnFub"), 800));
      setCnBoltType(oneOf(pick("bolt_type", "cnBoltType"), ["A325", "A490"] as const, "A325"));
      const cnThreadsPrefill = pick("threads_in_plane", "cnThreadsInPlane");
      setCnThreadsInPlane(cnThreadsPrefill === true || cnThreadsPrefill === "true");
      setCnFu(num(pick("fu", "cnFu"), 430));
      setCnPlateFy(num(pick("plate_fy", "cnPlateFy"), 275));
      setCnT(num(pick("t", "cnT"), 12));
      setCnB(num(pick("b", "cnB"), 200));
      setCnE1(num(pick("e1", "cnE1"), 70));
      setCnE2(num(pick("e2", "cnE2"), 40));
      setCnP1(num(pick("p1", "cnP1"), 90));
      setCnMemberKn(num(pick("member_resistance_kn", "cnMemberKn"), 579.6));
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
    } else if (targetMethod === "pile-capacity") {
      const pcCodePrefill = oneOf(pick("code", "pcCode"), ["BS8004", "EC7", "ACI"] as const, "BS8004");
      setPcCode(pcCodePrefill);
      setPcSolveFor(oneOf(pick("solve_for", "pcSolveFor"), ["capacity", "pile_length"] as const, "capacity"));
      setPcSoil(oneOf(pick("soil", "pcSoil"), ["clay", "sand"] as const, "clay"));
      setPcD(num(pick("D", "pcD"), 0.6));
      setPcL(num(pick("L", "pcL"), 15));
      const pcQ = pick("Q", "pcQ");
      setPcQ(pcQ != null ? num(pcQ, 0) : 0);
      setPcCu(num(pick("cu", "pcCu"), 60));
      setPcCuBase(num(pick("cu_base", "pcCuBase"), 80));
      setPcAlpha(num(pick("alpha", "pcAlpha"), 0.7));
      setPcNc(num(pick("Nc", "pcNc"), 9));
      setPcPhi(num(pick("phi", "pcPhi"), 32));
      setPcGammaEff(num(pick("gamma_eff", "pcGammaEff"), 10));
      const pcBeta = pick("beta", "pcBeta");
      setPcBeta(pcBeta != null ? num(pcBeta, 0) : 0);
      setPcFS(num(pick("FS", "pcFS"), 2.5));
      setPcGammaCu(num(pick("gamma_cu", "pcGammaCu"), 1.4));
      setPcGammaPhi(num(pick("gamma_phi", "pcGammaPhi"), 1.25));
      setPcXi(num(pick("xi", "pcXi"), 1.4));
      setPcGammaT(num(pick("gamma_t", "pcGammaT"), 1.4));
      setPcCapB(num(pick("cap_B", "pcCapB"), 0));
      setPcCapL(num(pick("cap_L", "pcCapL"), 0));
      setPcCapBc(num(pick("cap_bc", "pcCapBc"), 0));
      setPcCapHc(num(pick("cap_hc", "pcCapHc"), 0));
      setPcCapD(num(pick("cap_d", "pcCapD"), 0));
      setPcCapH(num(pick("cap_h", "pcCapH"), 0));
      setPcCapAsProv(num(pick("cap_As_prov", "pcCapAsProv"), 0));
      setPcCapAsProvL(num(pick("cap_As_prov_L", "pcCapAsProvL"), 0));
      setPcCapNPiles(numOrNull(pick("cap_n_piles", "pcCapNPiles"))); // null when the example has no cap — a missing grid must not count as a cap check
      setPcCapSpacing(num(pick("cap_spacing", "pcCapSpacing"), 0));
      setPcCapFck(num(pick("fck", "pcCapFck"), 30));
      setPcCapFyk(
        num(pick("fyk", "pcCapFyk"), pcCodePrefill === "BS8004" ? 460 : pcCodePrefill === "ACI" ? 420 : 500),
      );
    } else if (targetMethod === "phase-relationships") {
      setPhE(num(pick("void_ratio", "phE"), 0.85));
      setPhW(num(pick("water_content_pct", "phW"), 30));
      setPhGs(num(pick("specific_gravity", "phGs"), 2.7));
      setPhGammaW(num(pick("gamma_w", "phGammaW"), 9.81));
    } else if (targetMethod === "pile-group") {
      setPgRows(num(pick("rows", "pgRows"), 3));
      setPgCols(num(pick("cols", "pgCols"), 3));
      setPgSpacing(num(pick("spacing", "pgSpacing"), 1.8));
      setPgDiameter(num(pick("diameter", "pgDiameter"), 0.6));
      setPgLength(num(pick("length", "pgLength"), 15));
      setPgSingleQu(num(pick("single_capacity", "pgSingleQu"), 1391.1));
      setPgFs(num(pick("shaft_friction", "pgFs"), 42));
      setPgQb(num(pick("base_pressure", "pgQb"), 720));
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
    } else if (targetMethod === "pavement-traffic") {
      setPtAADT(num(pick("AADT", "ptAADT"), 5000));
      setPtPctHeavy(num(pick("pct_heavy", "ptPctHeavy"), 8));
      const ptDd = pick("directional_distribution", "ptDD");
      setPtDD(ptDd != null ? num(ptDd, 0.5) : 0.5);
      const ptLdf = pick("lane_distribution", "ptLDF");
      setPtLDF(ptLdf != null ? num(ptLdf, 0.8) : 0.8);
      setPtTF(num(pick("truck_factor", "ptTF"), 1.5));
      setPtGrowth(num(pick("growth_rate", "ptGrowth"), 3));
      setPtLife(num(pick("design_life", "ptLife"), 20));
    } else if (targetMethod === "pavement-flexible") {
      setPvW18(num(pick("W18", "pvW18"), 2353845));
      setPvCBR(num(pick("CBR", "pvCBR"), 7.5));
      const pvRel = pick("reliability", "pvReliability");
      setPvReliability(pvRel != null ? num(pvRel, 90) : 90);
      const pvS = pick("S0", "pvS0");
      setPvS0(pvS != null ? num(pvS, 0.45) : 0.45);
      const pvP = pick("p0", "pvP0");
      setPvP0(pvP != null ? num(pvP, 4.2) : 4.2);
      const pvT = pick("pt", "pvPt");
      setPvPt(pvT != null ? num(pvT, 2.5) : 2.5);
      setPvA1(num(pick("a1", "pvA1"), 0.44));
      setPvD1(num(pick("D1_mm", "pvD1"), 100));
      const pvA2v = pick("a2", "pvA2");
      setPvA2(pvA2v != null ? num(pvA2v, 0.14) : 0.14);
      const pvD2v = pick("D2_mm", "pvD2");
      setPvD2(pvD2v != null ? num(pvD2v, 175) : 175);
      const pvM2v = pick("m2", "pvM2");
      setPvM2(pvM2v != null ? num(pvM2v, 1.0) : 1.0);
      const pvA3v = pick("a3", "pvA3");
      setPvA3(pvA3v != null ? num(pvA3v, 0.11) : 0.11);
      const pvD3v = pick("D3_mm", "pvD3");
      setPvD3(pvD3v != null ? num(pvD3v, 200) : 200);
      const pvM3v = pick("m3", "pvM3");
      setPvM3(pvM3v != null ? num(pvM3v, 1.0) : 1.0);
    } else if (targetMethod === "pavement-rigid") {
      const prEv = pick("E", "prE");
      setPrE(prEv != null ? num(prEv, 30000) : 30000);
      setPrH(num(pick("h", "prH"), 200));
      setPrK(num(pick("k", "prK"), 0.05));
      const prMuv = pick("mu", "prMu");
      setPrMu(prMuv != null ? num(prMuv, 0.15) : 0.15);
      setPrP(num(pick("P", "prP"), 50));
      const prAv = pick("a", "prA");
      setPrA(prAv != null ? num(prAv, 150) : 150);
      setPrFr(num(pick("f_r", "prFr"), 4.5));
    } else if (targetMethod === "rapid-sand-filter") {
      setWfSolveFor(oneOf(pick("solve_for", "wfSolveFor"), ["design", "check"] as const, "design"));
      setWfFlow(num(pick("flow_m3_day", "wfFlow"), 10000));
      setWfRate(num(pick("filtration_rate", "wfRate"), 5));
      setWfNBeds(num(pick("n_beds", "wfNBeds"), 4));
      const wfBed = pick("bed_area", "wfBedArea");
      setWfBedArea(wfBed != null ? num(wfBed, 0) : null);
      const wfBwRate = pick("backwash_rate", "wfBackwashRate");
      setWfBackwashRate(wfBwRate != null ? num(wfBwRate, 30) : 30);
      const wfBwMin = pick("backwash_duration_min", "wfBackwashMin");
      setWfBackwashMin(wfBwMin != null ? num(wfBwMin, 10) : 10);
      const wfBwDay = pick("backwashes_per_day", "wfBackwashesPerDay");
      setWfBackwashesPerDay(wfBwDay != null ? num(wfBwDay, 1) : 1);
    } else if (targetMethod === "disinfection-ct") {
      setWdFlow(num(pick("flow_m3_day", "wdFlow"), 10000));
      setWdDemand(num(pick("chlorine_demand", "wdDemand"), 1.0));
      setWdResidual(num(pick("residual_required", "wdResidual"), 0.5));
      setWdContactMin(num(pick("contact_time_min", "wdContactMin"), 30));
      setWdCtReq(num(pick("ct_required", "wdCtReq"), 45));
    } else if (targetMethod === "rational-runoff") {
      setHrArea(num(pick("area_km2", "hrArea"), 2.5));
      setHrCoeff(num(pick("runoff_coefficient", "hrCoeff"), 0.45));
      setHrFlowPath(num(pick("flow_path_m", "hrFlowPath"), 800));
      setHrSlope(num(pick("slope", "hrSlope"), 0.02));
      setHrIntensity(num(pick("intensity_mm_hr", "hrIntensity"), 80));
    } else if (targetMethod === "unit-hydrograph") {
      setHhRainfall(num(pick("rainfall_mm", "hhRainfall"), 80));
      setHhLosses(num(pick("losses_mm", "hhLosses"), 30));
      setHhArea(num(pick("area_km2", "hhArea"), 2.5));
      setHhBaseTime(num(pick("base_time_hr", "hhBaseTime"), 6));
    } else if (targetMethod === "flood-frequency") {
      setHfMean(num(pick("mean", "hfMean"), 45));
      setHfStd(num(pick("std_dev", "hfStd"), 12));
      setHfReturnPeriod(num(pick("return_period", "hfReturnPeriod"), 100));
      setHfNYears(num(pick("n_years", "hfNYears"), 20));
    } else if (targetMethod === "infiltration") {
      setHiRainfall(num(pick("rainfall_mm", "hiRainfall"), 60));
      setHiRunoff(num(pick("runoff_mm", "hiRunoff"), 24));
      setHiDuration(num(pick("duration_hr", "hiDuration"), 3));
    } else if (targetMethod === "hydrostatic-pressure") {
      setHpRho(num(pick("rho", "hpRho"), 1000));
      setHpG(num(pick("g", "hpG"), 9.81));
      setHpDepth(num(pick("depth", "hpDepth"), 5));
      setHpTopDepth(num(pick("top_depth", "hpTopDepth"), 2));
      setHpGateHeight(num(pick("gate_height", "hpGateHeight"), 2));
      setHpGateWidth(num(pick("gate_width", "hpGateWidth"), 1));
      setHpPatm(num(pick("p_atm", "hpPatm"), 101.3));
    } else if (targetMethod === "venturi-meter") {
      setVnD1(num(pick("D1", "vnD1"), 0.3));
      setVnD2(num(pick("D2", "vnD2"), 0.15));
      setVnDischarge(num(pick("Q", "vnDischarge"), 0.1));
      setVnRho(num(pick("rho", "vnRho"), 1000));
      setVnG(num(pick("g", "vnG"), 9.81));
    } else if (targetMethod === "axial-stress") {
      setAxLoad(num(pick("load_kn", "axLoad"), 120));
      setAxArea(num(pick("area_mm2", "axArea"), 600));
      setAxModulus(num(pick("modulus_gpa", "axModulus"), 200));
      setAxLength(num(pick("length_m", "axLength"), 2));
      setAxYield(num(pick("yield_mpa", "axYield"), 275));
    } else if (targetMethod === "bending-stress") {
      setBnMoment(num(pick("moment_knm", "bnMoment"), 20));
      setBnWidth(num(pick("width_mm", "bnWidth"), 100));
      setBnDepth(num(pick("depth_mm", "bnDepth"), 200));
    } else if (targetMethod === "shear-stress") {
      setSsShear(num(pick("shear_kn", "ssShear"), 30));
      setSsWidth(num(pick("width_mm", "ssWidth"), 100));
      setSsDepth(num(pick("depth_mm", "ssDepth"), 200));
    } else if (targetMethod === "torsion") {
      setToTorque(num(pick("torque_knm", "toTorque"), 1));
      setToDiameter(num(pick("diameter_mm", "toDiameter"), 50));
      setToShearModulus(num(pick("shear_modulus_gpa", "toShearModulus"), 79));
      setToLength(num(pick("length_m", "toLength"), 1.5));
    } else if (targetMethod === "beam-calculus") {
      setBcSpan(num(pick("span_m", "bcSpan"), 6));
      setBcUdl(num(pick("udl_kn_m", "bcUdl"), 10));
      setBcIntervals(num(pick("intervals", "bcIntervals"), 6));
    } else if (targetMethod === "linear-system-2x2") {
      setMxA1(num(pick("a1", "mxA1"), 2));
      setMxB1(num(pick("b1", "mxB1"), 3));
      setMxC1(num(pick("c1", "mxC1"), 13));
      setMxA2(num(pick("a2", "mxA2"), 5));
      setMxB2(num(pick("b2", "mxB2"), -1));
      setMxC2(num(pick("c2", "mxC2"), 7));
    } else if (targetMethod === "beam-ode") {
      setBoSpan(num(pick("span_m", "boSpan"), 6));
      setBoUdl(num(pick("udl_kn_m", "boUdl"), 10));
      setBoEI(num(pick("ei_knm2", "boEI"), 20000));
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
          { position: span ?? 0, kind: "roller" },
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
    (s) => s.kind === "fixed" && (s.position ?? 0) > 1e-6 && (s.position ?? 0) < (span ?? 0) - 1e-6,
  );
  // I from the chosen section (bh³/12 or πd⁴/64), and the resolved EI in kN·m²
  // (E in GPa = 1e6 kN/m², so EI = E·1e6·I). Shown live so every number is checkable.
  const beamSecondMomentPreview =
    beamSectionShape === "rectangular"
      ? ((beamSecB ?? 0) * (beamSecH ?? 0) ** 3) / 12
      : (Math.PI * (beamSecD ?? 0) ** 4) / 64;
  const beamResolvedI = beamIMode === "direct" ? beamSecondMoment : beamSecondMomentPreview;
  const beamResolvedEI =
    beamStiffnessOn && isPos(beamE) && isPos(beamResolvedI) ? beamE * 1e6 * beamResolvedI : null;

  // Enough to compute? (the engine validates strictly; this just guards the UI)
  const inputsValid = useMemo(() => {
    if (method === "triaxial")
      return (
        isPos(triaxDiameter) &&
        isPos(triaxLength) &&
        isPos(triaxRing) &&
        specimens.filter((s) => isPos(s.cellPressure)).length >= 2
      );
    if (method === "beam")
      return (
        isPos(span) &&
        (loads.length > 0 || isPos(udl) || beamBands.length > 0 || beamMoments.length > 0) &&
        beamDet.state !== "mechanism"
      );
    if (method === "compaction") return compTrials.length >= 3;
    if (method === "particle-size") return sieves.filter((s) => isPos(s.size)).length >= 3;
    if (method === "direct-shear")
      return (
        isPos(boxSide) &&
        isPos(provingRing) &&
        shearSpecimens.filter((s) => isPos(s.normalLoad) && isPos(s.shearRingReading)).length >= 2
      );
    if (method === "rc-beam-flexure") {
      const matOk = isPos(rcD) && isPos(rcFck) && isPos(rcFyk);
      const geomOk =
        rcShape === "rectangular" ? isPos(rcB) : isPos(rcBf) && isPos(rcHf) && isPos(rcBw) && numLt(rcHf, rcD) && rcBf >= rcBw;
      // Analysis needs the tension steel; design needs the demand moment instead.
      const demandOk = rcSolveFor === "steel" ? isPos(rcMEd) : isPos(rcAs);
      // Doubly-reinforced analysis needs d' when A_s' is given.
      const compOk = rcSolveFor === "steel" || !(isPos(rcAsPrime)) || isPos(rcDPrime);
      return matOk && geomOk && demandOk && compOk;
    }
    if (method === "pad-footing") {
      // Load, pressure, column and depth plus both material strengths are
      // always required; check mode additionally needs the given footing and
      // the provided steel. (h defaults to a sensible depth; L and h_c
      // default to square when left blank, so they are not required here.)
      const baseOk = isPos(pdNEd) && isPos(pdQAllow) && isPos(pdBc) && isPos(pdD) && isPos(pdFck) && isPos(pdFyk);
      const checkOk = pdSolveFor === "check" ? isPos(pdB) && isPos(pdAsProv) : true;
      return baseOk && checkOk;
    }
    if (method === "rc-slab") {
      // Span, load and depth plus both material strengths are always
      // required; check mode additionally needs the provided steel. The
      // punching check needs both the column load and the column width, or
      // neither (the engine enforces both-or-neither).
      const baseOk = isPos(slL) && isPos(slWEd) && isPos(slD) && isPos(slFck) && isPos(slFyk);
      const checkOk = slSolveFor === "check" ? isPos(slAsProv) : true;
      const punchOk = (isPos(slNEd)) === (isPos(slBc));
      return baseOk && checkOk && punchOk;
    }
    if (method === "rc-slab-ddm") {
      // Geometry, load, section and materials must be positive; D must be
      // positive and L ≥ 0 (L/D ≤ 2, §8.10.2.6 — D = 0 refuses, with or
      // without live load).
      // The DDM limits are wizard refusals, not engine anomalies: at least
      // 3 whole continuous spans each direction (§8.10.2.1), the column
      // smaller than the span, the panel ratio ≤ 2.0 (§8.10.2.3), and the
      // overall thickness deeper than the effective depth.
      const baseOk =
        isPos(ddmL1) &&
        isPos(ddmL2) &&
        isPos(ddmC1) &&
        isPos(ddmC2) &&
        isPos(ddmQu) &&
        isPos(ddmH) &&
        isPos(ddmDepth) &&
        isPos(ddmFck) &&
        isPos(ddmFyk) &&
        ddmD != null &&
        ddmD >= 0 &&
        ddmL != null &&
        ddmL >= 0;
      if (!baseOk) return false;
      const spansOk =
        ddmSpans1 != null &&
        Number.isInteger(ddmSpans1) &&
        ddmSpans1 >= 3 &&
        ddmSpans2 != null &&
        Number.isInteger(ddmSpans2) &&
        ddmSpans2 >= 3;
      if (!spansOk) return false;
      const geomOk =
        (ddmC1 ?? 0) < (ddmL1 ?? 0) &&
        (ddmC2 ?? 0) < (ddmL2 ?? 0) &&
        Math.max(ddmL1 ?? 0, ddmL2 ?? 0) / Math.min(ddmL1 ?? 0, ddmL2 ?? 0) <= 2.0 &&
        (ddmH ?? 0) > (ddmDepth ?? 0);
      if (!geomOk) return false;
      // L/D ≤ 2 needs a positive D behind any live load, and a factored
      // load with no dead or live load behind it has no source — so D must
      // be positive (D = 0 refuses whether L is zero or not) and L ≤ 2D.
      const loadOk = (ddmD ?? 0) > 0 && (ddmL ?? 0) <= 2.0 * (ddmD ?? 0);
      return loadOk;
    }
    if (method === "steel-beam") {
      // Span, load and steel strength are always required; check mode
      // additionally needs the full explicit section (the engine also
      // enforces the published-property consistency). Design mode must NOT
      // be given a section — the engine sizes it from S_req.
      const baseOk = isPos(sbL) && isPos(sbWEd) && isPos(sbFy);
      const checkOk =
        sbSolveFor === "check"
          ? isPos(sbD) && isPos(sbBf) && isPos(sbTf) && isPos(sbTw) && isPos(sbA) && isPos(sbIx) && isPos(sbIy) && isPos(sbZx) && isPos(sbSx) && isPos(sbRy)
          : true;
      return baseOk && checkOk;
    }
    if (method === "tension-member") {
      // Bar size + both strengths are always required; a holed bar needs
      // a hole diameter (a hole-less bar needs none).
      const baseOk = isPos(tnB) && isPos(tnT) && isPos(tnFy) && isPos(tnFu);
      const holesOk = tnHoles == null || tnHoles <= 0 || isPos(tnD0);
      return baseOk && holesOk;
    }
    if (method === "bolted-connection") {
      // Bolt count, sizes, plate and geometry are always required, and the
      // geometry must leave a gauge and clear the holes. Outside AISC the
      // bolt strength is required (and the stress area with the threads in
      // the plane); BS 5950 additionally needs the plate grade; AISC reads
      // the bolt strength from the bolt type. The member resistance is
      // optional — clear it to skip the member check.
      const baseOk =
        numGte(cnBolts, 1) &&
        isPos(cnD) &&
        isPos(cnD0) &&
        (cnD0 ?? 0) > (cnD ?? 0) &&
        isPos(cnT) &&
        isPos(cnB) &&
        (cnE1 ?? 0) > (cnD0 ?? 0) / 2 &&
        2 * (cnE2 ?? 0) < (cnB ?? 0) &&
        (cnP1 ?? 0) > (cnD0 ?? 0) &&
        isPos(cnFu);
      if (!baseOk) return false;
      if (cnCode !== "AISC") {
        if (!isPos(cnFub)) return false;
        if (cnThreadsInPlane && !isPos(cnAs)) return false;
      }
      if (cnCode === "BS5950" && !isPos(cnPlateFy)) return false;
      if (cnCode === "AISC" && !(cnBoltType === "A325" || cnBoltType === "A490")) return false;
      return cnMemberKn == null || isPos(cnMemberKn);
    }
    if (method === "rc-beam-shear") {
      const matOk =
        isPos(rsBw) && isPos(rsD) && isPos(rsFck) && isPos(rsFywk) && (rsCode !== "EC2" || (isPos(rsAlphaCc) && rsAlphaCc <= 1)) &&
        // BS 8110 v_c (Table 3.8) needs the longitudinal steel — the engine
        // rejects a BS 8110 run without it, so the form must ask for it.
        (rsCode !== "BS8110" || isPos(rsAsl));
      // Design (links) needs the demand shear; analysis (capacity) needs the links.
      const demandOk = rsSolveFor === "links" ? isPos(rsVEd) : isPos(rsAsw) && isPos(rsS);
      return matOk && demandOk;
    }
    if (method === "manning") {
      const sectionOk =
        mnShape === "circular"
          ? isPos(mnDiameter)
          : mnShape === "rectangular"
            ? isPos(mnB)
            : mnShape === "triangular"
              ? isPos(mnZ)
              : isPos(mnB) || isPos(mnZ); // trapezoidal
      // The depth is an INPUT for every mode except when we're solving FOR it.
      const depthOk = mnSolveFor === "normal_depth" || (isPos(mnY) && (mnShape !== "circular" || numLte(mnY, mnDiameter)));
      const nOk = mnSolveFor === "roughness" || isPos(mnN); // roughness is the unknown → not required
      const sOk = mnSolveFor === "slope" || isPos(mnS); // slope is the unknown → not required
      const targetOk = mnSolveFor === "Q" || isPos(mnTargetQ); // Q known-forward needs no target
      return sectionOk && depthOk && nOk && sOk && targetOk;
    }
    if (method === "concrete-strength")
      return isPos(csFractileK) && concreteSpecimens.filter((s) => isPos(s.failureLoad)).length >= 1;
    if (method === "flexural-strength")
      return (
        isPos(flexSpan) &&
        isPos(flexWidth) &&
        isPos(flexDepth) &&
        isPos(flexFractileK) &&
        flexSpecimens.filter((s) => isPos(s.failureLoad)).length >= 1
      );
    if (method === "column-buckling") {
      if (!(isPos(colE))) return false;
      // Section adequacy depends on the shape: I & A direct, or real dimensions
      // (a hollow tube needs a positive bore, t < D/2).
      const sectionOk =
        colShape === "custom"
          ? isPos(colI) && isPos(colA)
          : colShape === "rectangular"
            ? isPos(colB) && isPos(colH)
            : colShape === "solid_circular"
              ? isPos(colD)
              : isPos(colD) && isPos(colT) && colT < colD / 2;
      if (!sectionOk) return false;
      // The code methods need a yield strength (EC3 also a positive γ_M1).
      if ((colMethod === "ec3" || colMethod === "aisc") && !(isPos(colYield))) return false;
      if (colMethod === "ec3" && !(isPos(colGammaM1))) return false;
      // The unknown: a target load when solving for the max length, else a length.
      return colSolveFor === "max_length" ? isPos(colTarget) : isPos(colL);
    }
    if (method === "load-combinations") {
      if (lcEffectLabel.trim().length === 0 || lcEffectUnit.trim().length === 0) return false;
      if (lcCases.length < 1) return false;
      // Every case needs a name and a finite value; names must be unique
      // (the engine keys combinations by the leading case's name).
      const names = new Set<string>();
      for (const c of lcCases) {
        const name = c.name.trim();
        if (name.length === 0 || !isFiniteNum(c.value)) return false;
        const key = name.toLowerCase();
        if (names.has(key)) return false;
        names.add(key);
        // EN 1990 and BS 8110 have no combination factors for rain or seismic in this module.
        if ((lcCode === "EC0" || lcCode === "BS8110") && (c.type === "rain" || c.type === "seismic")) return false;
      }
      return true;
    }
    if (method === "rc-column") {
      const matOk = isPos(rcolFck) && isPos(rcolFyk) && isPos(rcolCover);
      // Section adequacy: rectangular by b×h with tension-face steel; circular by
      // D with a bar count on the ring and a total steel area.
      const sectionOk =
        rcolShape === "rectangular"
          ? isPos(rcolB) && isPos(rcolH) && isPos(rcolAs1) && (rcolCover ?? 0) < rcolH / 2
          : isPos(rcolD) && numGte(rcolNBars, 4) && isPos(rcolAsTotal) && (rcolCover ?? 0) < rcolD / 2;
      if (!(matOk && sectionOk)) return false;
      // Capacity mode needs the axial load; check mode also needs the demand moment.
      const demandOk = rcolSolveFor === "check" ? isNonZero(rcolNEd) && isNonNeg(rcolMEd) : isFiniteNum(rcolNEd);
      return demandOk;
    }
    if (method === "rc-section") {
      // One rectangular section: positive geometry with room for the steel,
      // positive materials, tension steel, and links (the shear part cannot
      // run in capacity mode without Asw + s). Demands are optional (0 = not
      // checked) but must be finite and non-negative when given.
      if (!(isPos(rcSecB) && isPos(rcSecH) && isPos(rcSecD) && rcSecD < rcSecH)) return false;
      if (!(isPos(rcSecCover) && rcSecCover < rcSecH / 2)) return false;
      if (!(isPos(rcSecAs) && isNonNeg(rcSecAs2) && isPos(rcSecAsw) && isPos(rcSecS))) return false;
      // The flexure part needs tension steel to exceed compression steel
      // whenever compression steel is given (A_s' ≥ A_s is an engine anomaly).
      if (isPos(rcSecAs2) && !(rcSecAs > rcSecAs2)) return false;
      if (!(isPos(rcSecFck) && isPos(rcSecFyk))) return false;
      return (
        isFiniteNum(rcSecNEd) && isNonNeg(rcSecMEd) && isNonNeg(rcSecVEd) &&
        isFiniteNum(rcSecMEd) && isFiniteNum(rcSecVEd)
      );
    }
    if (method === "bearing-capacity") {
      if (!(isPos(bcGamma))) return false;
      // Strength must be meaningful for the drainage condition (mirrors the schema).
      const strengthOk = bcDrainage === "undrained" ? isPos(bcC) : isPos(bcPhi) || isPos(bcC);
      if (!strengthOk) return false;
      // The chosen question's geometry / load.
      if (bcSolveFor === "capacity") {
        if (!(isPos(bcB))) return false;
        if (bcShape === "rectangular" && !(numGte(bcL, bcB))) return false;
      } else {
        if (!(isPos(bcQ))) return false; // footing_size needs the required load
        if (bcShape === "rectangular" && !(numGte(bcLBRatio, 1)) && !(isPos(bcL))) return false;
      }
      return true;
    }
    if (method === "pile-capacity") {
      if (!(isPos(pcD))) return false;
      // Strength must be meaningful for the soil model (mirrors the schema).
      if (pcSoil === "clay") {
        if (!(isPos(pcCu))) return false;
      } else if (!(isPos(pcPhi) && isPos(pcGammaEff))) {
        return false;
      }
      // The chosen question's geometry / load.
      if (pcSolveFor === "capacity") {
        if (!(isPos(pcL))) return false;
      } else if (!(isPos(pcQ))) {
        return false; // pile_length needs the required load
      }
      // Pile-cap check: all-or-nothing (mirrors the schema) — either no cap
      // field is given, or every required one is, on a square grid, with the
      // cap projecting beyond the column and a load to check against.
      const capFields = [pcCapB, pcCapBc, pcCapD, pcCapAsProv, pcCapNPiles, pcCapSpacing];
      const capGiven = capFields.some((v) => isPos(v));
      if (capGiven) {
        if (!capFields.every((v) => isPos(v))) return false;
        if (![1, 4, 9, 16, 25].includes(pcCapNPiles ?? 0)) return false;
        if (!(isPos(pcCapFck) && isPos(pcCapFyk))) return false;
        if (!((pcCapB ?? 0) > (pcCapBc ?? 0))) return false;
        if (!(isPos(pcQ))) return false;
      }
      return true;
    }
    if (method === "phase-relationships") {
      // Void ratio, specific gravity and the unit weight of water must be
      // positive; water content may be zero (a dry soil) but never
      // negative. Oversaturation (S_r > 100%) is an engine anomaly, not
      // a wizard refusal — the inputs are possible numbers, just
      // inconsistent together.
      return (
        isPos(phE) &&
        phW != null &&
        phW >= 0 &&
        isPos(phGs) &&
        isPos(phGammaW)
      );
    }
    if (method === "pile-group") {
      // The grid must hold whole piles; geometry and the single-pile
      // capacity must be positive; the unit resistances may be zero
      // (a frictionless shaft, a tip in nothing) but never negative.
      return (
        pgRows != null &&
        Number.isInteger(pgRows) &&
        pgRows >= 1 &&
        pgCols != null &&
        Number.isInteger(pgCols) &&
        pgCols >= 1 &&
        isPos(pgSpacing) &&
        isPos(pgDiameter) &&
        isPos(pgLength) &&
        isPos(pgSingleQu) &&
        pgFs != null &&
        pgFs >= 0 &&
        pgQb != null &&
        pgQb >= 0
      );
    }
    if (method === "lateral-earth-pressure") {
      if (!(isPos(lepH)) || !(isPos(lepGamma))) return false;
      // Need a meaningful strength unless at-rest is driven by an explicit K₀.
      const haveK0 = lepCondition === "at_rest" && isPos(lepK0);
      if (!haveK0 && !(isPos(lepPhi) || isPos(lepC))) return false;
      // Gravity-wall stability needs a base to take moments about.
      if (lepSolveFor === "wall_stability" && !(isPos(lepBaseWidth))) return false;
      return true;
    }
    if (method === "slope-stability") {
      if (!(isPos(ssGamma)) || !(isPos(ssSlopeAngleDeg) && ssSlopeAngleDeg < 90)) return false;
      // The critical-height search is undefined for a circular slip.
      if (ssSolveFor === "critical_height" && ssMethod === "slices") return false;
      // A slope needs some shear strength.
      if (!(isPos(ssPhi) || isPos(ssC))) return false;
      // Slip geometry by method.
      if (ssMethod === "infinite") {
        if (!(isPos(ssZ))) return false;
      } else {
        if (!(isPos(ssH))) return false;
        if (ssMethod === "slices") {
          if (!isFiniteNum(ssCircleX) || !isFiniteNum(ssCircleY) || !(isPos(ssCircleR))) return false;
        }
      }
      return true;
    }
    if (method === "consolidation") {
      // Mirrors the engine schema (_well_posed) and buildInputs, which return
      // null (→ honest "unavailable") when a mode's inputs can't pose it.
      const loaded = isPos(consDeltaSigma) || isPos(consSigmaF);
      if (consSolveFor === "cv") {
        // oedometer back-calculation needs a specimen height + a fitting time
        return isPos(consSpecHeight) && isPos(consFitTime);
      }
      // settlement / time / degree all form a drainage path from the layer H₀
      if (!(isPos(consH0))) return false;
      if (consSolveFor === "settlement") {
        if (!loaded) return false; // the layer must actually be loaded
        if (consMethod === "index") return isPos(consE0) && isPos(consSigma0) && isPos(consCc);
        return isPos(consMv); // mv method
      }
      if (consSolveFor === "time") return isPos(consCv) && isPos(consTargetU) && consTargetU < 100;
      return isPos(consCv) && isPos(consTimeT); // degree
    }
    if (method === "traverse-bowditch")
      return travLegs.filter((l) => isPos(l.length)).length >= 3;
    if (method === "circular-curve")
      return (
        isPos(ccDelta) &&
        ccDelta < 180 &&
        isPos(ccRadius) &&
        isPos(ccInterval) &&
        isFiniteNum(ccPiStation)
      );
    if (method === "vertical-curve")
      return (
        isFiniteNum(vcG1) &&
        isFiniteNum(vcG2) &&
        isPos(vcLength) &&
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
      if (needSpeed && !(isPos(hcDesignSpeed))) return false;
      if (needRadius && !(isPos(hcRadius))) return false;
      if (needE && !isFiniteNum(hcSuperelevation)) return false;
      return true;
    }
    if (method === "pavement-traffic") {
      // AADT and the truck factor drive the damage; the growth rate may be
      // zero (no growth) but never negative; % heavy is 0–100 (0 is a real
      // zero-traffic road the engine flags as an anomaly); DD/LDF default
      // in the engine when cleared, so null is valid and a given value must
      // sit in (0, 1].
      const distOk =
        (ptDD == null || (ptDD > 0 && ptDD <= 1)) && (ptLDF == null || (ptLDF > 0 && ptLDF <= 1));
      return (
        isPos(ptAADT) &&
        ptPctHeavy != null &&
        ptPctHeavy >= 0 &&
        ptPctHeavy <= 100 &&
        isPos(ptTF) &&
        ptGrowth != null &&
        ptGrowth >= 0 &&
        isPos(ptLife) &&
        distOk
      );
    }
    if (method === "pavement-flexible") {
      // Traffic, subgrade and the surface layer are always required; the
      // terminal serviceability must sit below the initial one when both
      // are given; a cleared D2/D3 means no such layer.
      const serviceOk = pvP0 == null || pvPt == null || pvPt < pvP0;
      return isPos(pvW18) && isPos(pvCBR) && isPos(pvA1) && isPos(pvD1) && serviceOk;
    }
    if (method === "pavement-rigid") {
      // Slab, subgrade, load and strength are always required; μ sits in
      // [0, 0.5) when given (0.5 is the incompressible limit); E and the
      // contact radius default in the engine when cleared.
      const muOk = prMu == null || (prMu >= 0 && prMu < 0.5);
      return isPos(prH) && isPos(prK) && isPos(prP) && isPos(prFr) && muOk;
    }
    if (method === "rapid-sand-filter") {
      // Flow, rate and bed count are always required (n an integer ≥ 1);
      // check mode needs a bed area to verify; backwash rate/duration must
      // be positive when given (cleared = engine default), backwashes/day
      // zero or more when given (0 = no backwash water that day).
      const bedOk = wfSolveFor !== "check" || isPos(wfBedArea);
      const bwRateOk = wfBackwashRate == null || wfBackwashRate > 0;
      const bwMinOk = wfBackwashMin == null || wfBackwashMin > 0;
      const bwDayOk = wfBackwashesPerDay == null || wfBackwashesPerDay >= 0;
      return (
        isPos(wfFlow) &&
        isPos(wfRate) &&
        wfNBeds != null &&
        Number.isInteger(wfNBeds) &&
        wfNBeds >= 1 &&
        bedOk &&
        bwRateOk &&
        bwMinOk &&
        bwDayOk
      );
    }
    if (method === "disinfection-ct") {
      // Flow, contact time and the required CT must be positive; demand and
      // residual may be zero (a zero dose is refused by the engine), never
      // negative. CT_req is a given regulatory value, never looked up.
      return (
        isPos(wdFlow) &&
        wdDemand != null &&
        wdDemand >= 0 &&
        wdResidual != null &&
        wdResidual >= 0 &&
        isPos(wdContactMin) &&
        isPos(wdCtReq)
      );
    }
    if (method === "rational-runoff") {
      // Area, flow path, slope and intensity must be positive; the runoff
      // coefficient is a fraction in (0, 1] — the engine refuses C > 1.
      return (
        isPos(hrArea) &&
        isPos(hrFlowPath) &&
        isPos(hrSlope) &&
        isPos(hrIntensity) &&
        hrCoeff != null &&
        hrCoeff > 0 &&
        hrCoeff <= 1
      );
    }
    if (method === "unit-hydrograph") {
      // Rainfall, area and base time must be positive; losses may be zero
      // but must stay below the rainfall — the engine refuses a
      // non-positive excess (losses ≥ rainfall).
      return (
        isPos(hhRainfall) &&
        isPos(hhArea) &&
        isPos(hhBaseTime) &&
        hhLosses != null &&
        hhLosses >= 0 &&
        numLt(hhLosses, hhRainfall)
      );
    }
    if (method === "flood-frequency") {
      // Mean and spread must be positive, the return period greater than
      // 1 (T = 1 makes the reduced variate undefined), the record at
      // least 2 whole years.
      return (
        isPos(hfMean) &&
        isPos(hfStd) &&
        hfReturnPeriod != null &&
        hfReturnPeriod > 1 &&
        hfNYears != null &&
        Number.isInteger(hfNYears) &&
        hfNYears >= 2
      );
    }
    if (method === "infiltration") {
      // Rainfall and duration must be positive; runoff may be zero (a
      // catchment can keep the whole storm) but must not exceed the
      // rainfall — the engine refuses a broken water balance.
      return (
        isPos(hiRainfall) &&
        isPos(hiDuration) &&
        hiRunoff != null &&
        hiRunoff >= 0 &&
        numLte(hiRunoff, hiRainfall)
      );
    }
    if (method === "hydrostatic-pressure") {
      // Density, gravity, depth, gate size and the atmosphere must all be
      // positive; the gate top may sit at the surface (0) but never above
      // it — the engine refuses a negative top depth.
      return (
        isPos(hpRho) &&
        isPos(hpG) &&
        isPos(hpDepth) &&
        hpTopDepth != null &&
        hpTopDepth >= 0 &&
        isPos(hpGateHeight) &&
        isPos(hpGateWidth) &&
        isPos(hpPatm)
      );
    }
    if (method === "venturi-meter") {
      // Both diameters and the discharge must be positive, and the throat
      // must be strictly narrower than the pipe — a throat as wide as the
      // pipe (or wider) is no contraction and the engine refuses it.
      return (
        isPos(vnD1) &&
        isPos(vnD2) &&
        numLt(vnD2, vnD1) &&
        isPos(vnDischarge) &&
        isPos(vnRho) &&
        isPos(vnG)
      );
    }
    if (method === "axial-stress") {
      // Load must be non-zero (tension positive, compression negative);
      // area, modulus, length and yield must all be positive.
      return (
        isNonZero(axLoad) &&
        isPos(axArea) &&
        isPos(axModulus) &&
        isPos(axLength) &&
        isPos(axYield)
      );
    }
    if (method === "bending-stress") {
      // Moment must be non-zero (sagging positive, hogging negative);
      // width and depth must be positive (rectangular section only).
      return isNonZero(bnMoment) && isPos(bnWidth) && isPos(bnDepth);
    }
    if (method === "shear-stress") {
      // Shear must be non-zero (reversed shear is a negative value);
      // width and depth must be positive (rectangular section only —
      // the 1.5 factor belongs to rectangles).
      return isNonZero(ssShear) && isPos(ssWidth) && isPos(ssDepth);
    }
    if (method === "torsion") {
      // Torque must be non-zero (reversed torque is a negative value);
      // diameter, shear modulus and length must all be positive
      // (solid circular shaft only).
      return (
        isNonZero(toTorque) &&
        isPos(toDiameter) &&
        isPos(toShearModulus) &&
        isPos(toLength)
      );
    }
    if (method === "beam-calculus") {
      // Span must be positive; the UDL must be non-zero (a negative UDL
      // is a legitimate upward load); intervals must be an even integer
      // ≥ 2 — Simpson's rule needs even n, so an odd n is refused.
      return (
        isPos(bcSpan) &&
        isNonZero(bcUdl) &&
        bcIntervals != null &&
        Number.isInteger(bcIntervals) &&
        bcIntervals % 2 === 0 &&
        bcIntervals >= 2
      );
    }
    if (method === "linear-system-2x2") {
      // All six coefficients must be finite numbers — any of them may
      // legitimately be zero or negative (a missing term, a reversed
      // sign), so the check is finiteness, not truthiness. The singular
      // (det = 0) refusal is the engine's.
      return (
        isFiniteNum(mxA1) &&
        isFiniteNum(mxB1) &&
        isFiniteNum(mxC1) &&
        isFiniteNum(mxA2) &&
        isFiniteNum(mxB2) &&
        isFiniteNum(mxC2)
      );
    }
    if (method === "beam-ode") {
      // Span and EI must be positive; the UDL must be non-zero (a
      // negative UDL is a legitimate upward load).
      return isPos(boSpan) && isNonZero(boUdl) && isPos(boEI);
    }
    if (method === "do-sag")
      return isPos(dsL0) && isPos(dsKd) && isPos(dsKr) && isPos(dsDoSat);
    if (method === "hydraulic-jump") return isPos(hjY1) && isPos(hjQ);
    if (method === "pipe-flow") {
      // Mirrors the engine schema (_well_posed) and buildInputs, which return null
      // (→ honest "unavailable") when a mode's inputs can't pose it.
      if (!(isPos(pfLength))) return false;
      if (pfMethod === "hazen_williams") {
        if (!(isPos(pfHwC))) return false;
      } else if (!(isPos(pfNu))) {
        return false; // Darcy needs a fluid viscosity (roughness 0 = smooth is valid)
      }
      if (pfSolveFor === "head_loss") {
        if (!(isPos(pfDiameter))) return false;
        return pfFlowInput === "V" ? isPos(pfVelocity) : isPos(pfDischarge);
      }
      if (pfSolveFor === "flow") return isPos(pfDiameter) && isPos(pfHfAvailable);
      return isPos(pfDischarge) && isPos(pfHfAvailable); // diameter
    }
    if (method === "sedimentation") {
      // Mirrors the engine schema (_well_posed) and buildInputs: particle density is
      // always required; the given fluid must be lighter than the particle; and which
      // of diameter / flow / basin-area is needed depends on the unknown.
      if (!(isPos(sedParticleDensity))) return false;
      if (isPos(sedFluidDensity) && sedParticleDensity <= sedFluidDensity) return false; // would float
      const hasArea = sedAreaInput === "area" ? isPos(sedSurfaceArea) : isPos(sedLength) && isPos(sedWidth);
      if (sedSolveFor !== "diameter" && !(isPos(sedDiameter))) return false;
      if (sedSolveFor !== "velocity" && !(isPos(sedFlow))) return false;
      if ((sedSolveFor === "efficiency" || sedSolveFor === "diameter") && !hasArea) return false;
      return true;
    }
    if (method === "levelling") {
      // Mirrors the engine schema (_well_posed) and run.ts buildInputs so an
      // incomplete level book gets the honest "insufficient inputs" state rather
      // than a round-trip validation_error.
      if (!isFiniteNum(lvlDatum)) return false;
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
      if (lvlAdjust && !(lvlHasClosing && isFiniteNum(lvlClosingRl))) return false; // adjustment needs a benchmark
      return true;
    }
    if (method === "truss-joints") return trussInputError(trussValues) === null;
    if (method === "frame-2d") return frameInputError(frameValues) === null;
    return llTrials.length >= 2 && plTrials.length >= 1; // atterberg
  }, [method, trussValues, frameValues, triaxDiameter, triaxLength, triaxRing, specimens, span, loads.length, udl, beamBands.length, beamMoments.length, beamDet.state, llTrials.length, plTrials.length, compTrials.length, sieves, shearSpecimens, boxSide, provingRing, rcB, rcD, rcAs, rcFck, rcFyk, pdCode, pdSolveFor, pdNEd, pdQAllow, pdBc, pdD, pdB, pdAsProv, pdFck, pdFyk, slCode, slSolveFor, slSupport, slL, slWEd, slD, slAsProv, slNEd, slBc, slFck, slFyk, ddmL1, ddmL2, ddmC1, ddmC2, ddmQu, ddmD, ddmL, ddmSpans1, ddmSpans2, ddmH, ddmDepth, ddmFck, ddmFyk, sbCode, sbSolveFor, sbSupport, sbL, sbLb, sbWEd, sbWSLS, sbD, sbBf, sbTf, sbTw, sbR, sbA, sbIx, sbIy, sbZx, sbSx, sbRy, sbJ, sbCw, sbFy, sbE, sbGammaM0, sbGammaM1, sbDeflLimit, sbRestrained, sbLEFactor, tnCode, tnB, tnT, tnFy, tnFu, tnHoles, tnD0, cnCode, cnBolts, cnPlanes, cnD, cnD0, cnAs, cnGrade, cnFub, cnBoltType, cnThreadsInPlane, cnFu, cnPlateFy, cnT, cnB, cnE1, cnE2, cnP1, cnMemberKn, mnB, mnY, mnZ, mnN, mnS, csFractileK, concreteSpecimens, flexSpan, flexWidth, flexDepth, flexFractileK, flexSpecimens, colE, colI, colA, colL, lcCode, lcEffectLabel, lcEffectUnit, lcCategory, lcCases, rcSecB, rcSecH, rcSecD, rcSecCover, rcSecAs, rcSecAs2, rcSecAsw, rcSecS, rcSecFck, rcSecFyk, rcSecNEd, rcSecMEd, rcSecVEd, travLegs, travMinPrecision, ccDelta, ccRadius, ccInterval, ccPiStation, vcG1, vcG2, vcLength, dsL0, dsKd, dsKr, dsDoSat, hjY1, hjQ, hcSolveFor, hcDesignSpeed, hcRadius, hcSuperelevation, bcGamma, bcDrainage, bcC, bcPhi, bcSolveFor, bcShape, bcB, bcL, bcLBRatio, bcQ, lepMethod, lepCondition, lepSolveFor, lepH, lepGamma, lepPhi, lepC, lepK0, lepBaseWidth, ssMethod, ssSolveFor, ssGamma, ssSlopeAngleDeg, ssPhi, ssC, ssZ, ssH, ssCircleX, ssCircleY, ssCircleR, consSolveFor, consMethod, consH0, consE0, consSigma0, consCc, consMv, consDeltaSigma, consSigmaF, consCv, consTargetU, consTimeT, consSpecHeight, consFitTime, pfMethod, pfSolveFor, pfFlowInput, pfLength, pfDiameter, pfDischarge, pfVelocity, pfNu, pfHwC, pfHfAvailable, sedSolveFor, sedParticleDensity, sedFluidDensity, sedDiameter, sedFlow, sedAreaInput, sedSurfaceArea, sedLength, sedWidth, lvlMethod, lvlDatum, lvlRows, lvlClosingRl, lvlHasClosing, lvlAdjust, lvlPermissibleMm, rcShape, rcSolveFor, rcMEd, rcBf, rcHf, rcBw, rcAsPrime, rcDPrime, rsCode, rsSolveFor, rsBw, rsD, rsFck, rsFywk, rsAlphaCc, rsAsl, rsVEd, rsAsw, rsS, mnShape, mnDiameter, mnSolveFor, mnTargetQ, colShape, colMethod, colSolveFor, colB, colH, colD, colT, colYield, colGammaM1, colTarget, rcolShape, rcolSolveFor, rcolB, rcolH, rcolD, rcolFck, rcolFyk, rcolCover, rcolAs1, rcolAsTotal, rcolNBars, rcolNEd, rcolMEd, pcSolveFor, pcSoil, pcD, pcL, pcQ, pcCu, pcPhi, pcGammaEff, pcCapB, pcCapBc, pcCapD, pcCapAsProv, pcCapNPiles, pcCapSpacing, pcCapFck, pcCapFyk, phE, phW, phGs, phGammaW, pgRows, pgCols, pgSpacing, pgDiameter, pgLength, pgSingleQu, pgFs, pgQb, ptAADT, ptPctHeavy, ptDD, ptLDF, ptTF, ptGrowth, ptLife, pvW18, pvCBR, pvReliability, pvS0, pvP0, pvPt, pvA1, pvD1, pvA2, pvD2, pvM2, pvA3, pvD3, pvM3, prE, prH, prK, prMu, prP, prA, prFr, wfSolveFor, wfFlow, wfRate, wfNBeds, wfBedArea, wfBackwashRate, wfBackwashMin, wfBackwashesPerDay, wdFlow, wdDemand, wdResidual, wdContactMin, wdCtReq, hrArea, hrCoeff, hrFlowPath, hrSlope, hrIntensity, hhRainfall, hhLosses, hhArea, hhBaseTime, hfMean, hfStd, hfReturnPeriod, hfNYears, hiRainfall, hiRunoff, hiDuration, hpRho, hpG, hpDepth, hpTopDepth, hpGateHeight, hpGateWidth, hpPatm, vnD1, vnD2, vnDischarge, vnRho, vnG, axLoad, axArea, axModulus, axLength, axYield, bnMoment, bnWidth, bnDepth, ssShear, ssWidth, ssDepth, toTorque, toDiameter, toShearModulus, toLength, bcSpan, bcUdl, bcIntervals, mxA1, mxB1, mxC1, mxA2, mxB2, mxC2, boSpan, boUdl, boEI]);

  const next = () => setStep((s) => Math.min(s + 1, STEPS.length - 1));
  const back = () => setStep((s) => Math.max(s - 1, 0));

  function buildBody(): ComputeBody {
    if (method === "truss-joints") return { module: "struct.truss", ...trussValues, standard };
    if (method === "frame-2d") return { module: "struct.frame_2d", ...frameValues, standard };
    if (method === "triaxial")
      return {
        module: "triaxial",
        initialDiameter: triaxDiameter ?? 0,
        initialLength: triaxLength ?? 0,
        provingRing: triaxRing ?? 0,
        specimens: specimens.map((s) => ({ cellPressure: s.cellPressure ?? 0, ringReading: s.ringReading ?? 0, axialDeformation: s.axialDeformation ?? 0, porePressure: s.porePressure ?? 0 })),
        standard,
      };
    if (method === "beam") {
      const body: ComputeBody = {
        module: "beam",
        span: span ?? 0,
        udl: isPos(udl) ? udl : null,
        pointLoads: loads.map((l) => ({ magnitude: l.magnitude ?? 0, position: l.position ?? 0 })),
        supports: effectiveSupports.map((s) => ({ position: s.position ?? 0, kind: s.kind })),
        distributedLoads: beamBands.map((b) => ({ start: b.start ?? 0, end: b.end ?? 0, wStart: b.wStart ?? 0, wEnd: b.wEnd })),
        appliedMoments: beamMoments.map((m) => ({ magnitude: m.magnitude ?? 0, position: m.position ?? 0 })),
        standard,
      };
      // Optional stiffness → deflection. Send E always; I either directly or as a
      // section shape the engine turns into I (shown as a worked step).
      if (beamStiffnessOn && isPos(beamE)) {
        body.beamE = beamE;
        if (beamIMode === "direct") {
          if (isPos(beamSecondMoment)) body.beamSecondMoment = beamSecondMoment;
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
      return { module: "compaction", mouldMass: mouldMass ?? 0, mouldVolume: mouldVolume ?? 0, compTrials: compTrials.map((t) => ({ mouldSoilMass: t.mouldSoilMass ?? 0, tinMass: t.tinMass ?? 0, tinWetMass: t.tinWetMass ?? 0, tinDryMass: t.tinDryMass ?? 0 })), specificGravity: specificGravity ?? 0, waterDensity: waterDensity ?? 0, standard };
    if (method === "particle-size")
      return { module: "particle-size", sieves: sieves.map((s) => ({ size: s.size ?? 0, retained: s.retained ?? 0 })), panMass: isPos(panMass) ? panMass : null, standard };
    if (method === "direct-shear") return { module: "direct-shear", boxSide: boxSide ?? 0, provingRing: provingRing ?? 0, shearSpecimens: shearSpecimens.map((s) => ({ normalLoad: s.normalLoad ?? 0, shearRingReading: s.shearRingReading ?? 0 })), standard };
    if (method === "rc-beam-flexure") {
      const body: ComputeBody = {
        module: "rc-beam-flexure",
        rcCode,
        rcShape,
        rcSolveFor,
        b: rcB ?? 0,
        d: rcD ?? 0,
        fck: rcFck ?? 0,
        fyk: rcFyk ?? 0,
        standard,
      };
      if (rcShape === "T" || rcShape === "L") {
        body.rcBf = rcBf ?? 0;
        body.rcHf = rcHf ?? 0;
        body.rcBw = rcBw ?? 0;
      }
      if (rcSolveFor === "steel") {
        body.rcMEd = rcMEd ?? 0;
        if (isPos(rcDPrime)) body.rcDPrime = rcDPrime; // optional d' for doubly design
      } else {
        body.As = rcAs ?? 0;
        if (isPos(rcAsPrime)) {
          body.rcAsPrime = rcAsPrime;
          body.rcDPrime = rcDPrime ?? 0;
        }
      }
      return body;
    }
    if (method === "pad-footing") {
      const body: ComputeBody = {
        module: "pad-footing",
        pdCode: pdCode,
        pdSolveFor: pdSolveFor,
        pdNEd: pdNEd ?? 0,
        pdQAllow: pdQAllow ?? 0,
        pdBc: pdBc ?? 0,
        pdD: pdD ?? 0,
        fck: pdFck ?? 0,
        fyk: pdFyk ?? 0,
        standard,
      };
      // Optional column depth (square column when omitted) and overall depth
      // (enables the gross-area minima); 0 means "not given".
      if (isPos(pdHc)) body.pdHc = pdHc;
      if (isPos(pdH)) body.pdH = pdH;
      // Check mode needs the given footing and the provided steel; design
      // mode must NOT be given them — the engine sizes them.
      if (pdSolveFor === "check") {
        body.pdB = pdB ?? 0;
        if (isPos(pdL)) body.pdL = pdL;
        body.pdAsProv = pdAsProv ?? 0;
        if (isPos(pdAsProvL)) body.pdAsProvL = pdAsProvL;
      }
      return body;
    }
    if (method === "rc-slab") {
      const body: ComputeBody = {
        module: "rc-slab",
        slCode: slCode,
        slSolveFor: slSolveFor,
        slSupport: slSupport,
        slL: slL ?? 0,
        slWEd: slWEd ?? 0,
        slD: slD ?? 0,
        fck: slFck ?? 0,
        fyk: slFyk ?? 0,
        standard,
      };
      // Overall depth enables the gross-area minima and the ACI minimum-
      // thickness deflection check; 0 means "not given".
      if (isPos(slH)) body.slH = slH;
      // Check mode needs the provided steel; design mode must NOT be given
      // it — the engine sizes it.
      if (slSolveFor === "check") {
        body.slAsProv = slAsProv ?? 0;
        if (isPos(slAsProvTrans)) body.slAsProvTrans = slAsProvTrans;
      }
      // Punching is optional and needs both the column load and the column
      // width; the column depth defaults to the width (square column).
      if (isPos(slNEd) && isPos(slBc)) {
        body.slNEd = slNEd;
        body.slBc = slBc;
        if (isPos(slHc)) body.slHc = slHc;
      }
      return body;
    }
    if (method === "rc-slab-ddm")
      return {
        module: "rc-slab-ddm",
        ddmL1: ddmL1 ?? 0,
        ddmL2: ddmL2 ?? 0,
        ddmC1: ddmC1 ?? 0,
        ddmC2: ddmC2 ?? 0,
        ddmQu: ddmQu ?? 0,
        ddmD: ddmD ?? 0,
        ddmL: ddmL ?? 0,
        ddmSpans1: ddmSpans1 ?? 0,
        ddmSpans2: ddmSpans2 ?? 0,
        ddmH: ddmH ?? 0,
        ddmDepth: ddmDepth ?? 0,
        fck: ddmFck ?? 0,
        fyk: ddmFyk ?? 0,
        standard,
      };
    if (method === "steel-beam") {
      const body: ComputeBody = {
        module: "steel-beam",
        sbCode: sbCode,
        sbSolveFor: sbSolveFor,
        sbSupport: sbSupport,
        sbL: sbL ?? 0,
        sbWEd: sbWEd ?? 0,
        sbFy: sbFy ?? 0,
        standard,
      };
      // Unrestrained length defaults to the span; 0 means "not given".
      if (isPos(sbLb)) body.sbLb = sbLb;
      // Service load enables the deflection check and I_req; 0 skips it.
      if (isPos(sbWSLS)) body.sbWSLS = sbWSLS;
      // Check mode needs the explicit section; design mode must NOT be
      // given it — the engine sizes the section from S_req.
      if (sbSolveFor === "check") {
        body.sbD = sbD ?? 0;
        body.sbBf = sbBf ?? 0;
        body.sbTf = sbTf ?? 0;
        body.sbTw = sbTw ?? 0;
        if (isPos(sbR)) body.sbR = sbR;
        body.sbA = sbA ?? 0;
        body.sbIx = sbIx ?? 0;
        body.sbIy = sbIy ?? 0;
        body.sbZx = sbZx ?? 0;
        body.sbSx = sbSx ?? 0;
        body.sbRy = sbRy ?? 0;
        if (isPos(sbJ)) body.sbJ = sbJ;
        if (isPos(sbCw)) body.sbCw = sbCw;
      }
      // Modulus of elasticity defaults per code (205000 / 210000 / 200000
      // MPa); 0 means "not given". EC3 partial factors default to 1.0.
      if (isPos(sbE)) body.sbE = sbE;
      if (sbCode === "EC3") {
        if (isPos(sbGammaM0)) body.sbGammaM0 = sbGammaM0;
        if (isPos(sbGammaM1)) body.sbGammaM1 = sbGammaM1;
      }
      if (isPos(sbDeflLimit)) body.sbDeflLimit = sbDeflLimit;
      if (sbRestrained) body.sbRestrained = true;
      if (isPos(sbLEFactor)) body.sbLEFactor = sbLEFactor;
      return body;
    }
    if (method === "tension-member") {
      const body: ComputeBody = {
        module: "tension-member",
        tnCode: tnCode,
        tnB: tnB ?? 0,
        tnT: tnT ?? 0,
        tnFy: tnFy ?? 0,
        tnFu: tnFu ?? 0,
        tnHoles: tnHoles ?? 0,
        standard,
      };
      // A hole diameter is only sent for a holed bar; the EC3 partial
      // factors and the AISC shear-lag factor are left unset — the engine
      // defaults (γ_M0 1.0, γ_M2 1.25, U 1.0) apply.
      if ((tnHoles ?? 0) > 0 && isPos(tnD0)) body.tnD0 = tnD0;
      return body;
    }
    if (method === "bolted-connection") {
      const body: ComputeBody = {
        module: "bolted-connection",
        cnCode: cnCode,
        cnBolts: cnBolts ?? 0,
        cnPlanes: cnPlanes,
        cnD: cnD ?? 0,
        cnD0: cnD0 ?? 0,
        cnThreadsInPlane: cnThreadsInPlane,
        cnFu: cnFu ?? 0,
        cnT: cnT ?? 0,
        cnB: cnB ?? 0,
        cnE1: cnE1 ?? 0,
        cnE2: cnE2 ?? 0,
        cnP1: cnP1 ?? 0,
        standard,
      };
      // EC3 / BS 5950 shear needs the bolt strength and, with the threads
      // in the plane, the stress area; AISC reads both from the bolt type.
      if (cnCode !== "AISC") {
        body.cnFub = cnFub ?? 0;
        if (cnThreadsInPlane && isPos(cnAs)) body.cnAs = cnAs;
        if (cnGrade) body.cnGrade = cnGrade;
      } else {
        body.cnBoltType = cnBoltType;
      }
      // BS 5950 bearing needs the plate grade. The EC3 partial factor
      // γ_M2 and the BS 5950 shear strength p_s are left unset — the
      // engine defaults (1.25; grade 8.8) apply.
      if (cnCode === "BS5950" && isPos(cnPlateFy)) body.cnPlateFy = cnPlateFy;
      // The member check is added only when a member resistance is given.
      if (isPos(cnMemberKn)) body.cnMemberKn = cnMemberKn;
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
        b: rsBw ?? 0,
        rsBw: rsBw ?? 0,
        rsD: rsD ?? 0,
        // EC2 only: the worked example uses the UK National Annex α_cc = 0.85;
        // without it the engine falls back to its 1.0 default and the run no
        // longer reproduces the worked example. ACI ignores α_cc.
        ...(rsCode === "EC2" ? { rsAlphaCc: rsAlphaCc ?? 0 } : {}),
        fck: rsFck ?? 0,
        fyk: rsFywk ?? 0,
        standard,
      };
      if (rsSolveFor === "links") {
        body.rsVEd = rsVEd ?? 0;
      } else {
        body.rsAsw = rsAsw ?? 0;
        body.rsS = rsS ?? 0;
      }
      // The longitudinal steel: optional for the EC2 concrete-alone check,
      // required for the BS 8110 v_c (Table 3.8) — the form only lets a
      // BS 8110 run through with A_sl given (see inputsValid).
      if ((rsCode === "EC2" || rsCode === "BS8110") && isPos(rsAsl)) body.rsAsl = rsAsl;
      return body;
    }
    if (method === "column-buckling") {
      const body: ComputeBody = {
        module: "column-buckling",
        colE: colE ?? 0,
        colMethod,
        colShape,
        colSolveFor,
        colEndCondition: colEnd,
        standard,
      };
      // Section — I & A directly, or the dimensions of a real section.
      if (colShape === "custom") {
        body.colI = colI ?? 0;
        body.colA = colA ?? 0;
      } else if (colShape === "rectangular") {
        body.colB = colB ?? 0;
        body.colH = colH ?? 0;
      } else if (colShape === "solid_circular") {
        body.colD = colD ?? 0;
      } else {
        body.colD = colD ?? 0;
        body.colT = colT ?? 0;
      }
      // Material — required for the code methods, optional short-column check for Euler.
      if (colMethod === "ec3" || colMethod === "aisc") {
        body.colYieldStrength = colYield;
      } else if (isPos(colYield)) {
        body.colYieldStrength = colYield;
      }
      if (colMethod === "ec3") {
        body.colBucklingCurve = colBucklingCurve;
        body.colGammaM1 = colGammaM1 ?? 0;
      }
      // The unknown: a target load (max length) or an unbraced length (capacity).
      if (colSolveFor === "max_length") {
        body.colTargetLoad = colTarget;
      } else {
        body.colL = colL ?? 0;
        if (isPos(colAxial)) body.colAxialLoad = colAxial;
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
          value: c.value ?? 0,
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
        rcolCover: rcolCover ?? 0,
        rcolNEd,
        fck: rcolFck ?? 0,
        fyk: rcolFyk ?? 0,
        standard,
      };
      // Section geometry + reinforcement per shape.
      if (rcolShape === "rectangular") {
        body.rcolB = rcolB ?? 0;
        body.rcolH = rcolH ?? 0;
        body.rcolAs1 = rcolAs1 ?? 0;
        body.rcolAs2 = rcolAs2; // compression-face steel (defaults symmetric if equal)
      } else {
        body.rcolD = rcolD ?? 0;
        body.rcolNBars = rcolNBars ?? 0;
        body.rcolAsTotal = rcolAsTotal ?? 0;
      }
      // Check mode also carries the demand moment.
      if (rcolSolveFor === "check") body.rcolMEd = rcolMEd;
      return body;
    }
    if (method === "rc-section") {
      const body: ComputeBody = {
        module: "rc-section",
        rcCode: rcSecCode,
        rcSecB: rcSecB ?? 0,
        rcSecH: rcSecH ?? 0,
        rcSecD: rcSecD ?? 0,
        rcSecCover: rcSecCover ?? 0,
        rcSecAs: rcSecAs ?? 0,
        rcSecAs2: rcSecAs2 ?? 0,
        rcSecAsw: rcSecAsw ?? 0,
        rcSecS: rcSecS ?? 0,
        fck: rcSecFck ?? 0,
        fyk: rcSecFyk ?? 0,
        rcSecNEd: rcSecNEd ?? 0,
        rcSecMEd: rcSecMEd ?? 0,
        rcSecVEd: rcSecVEd ?? 0,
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
        bcGamma: bcGamma ?? 0,
        bcC,
        standard,
      };
      // Drained needs φ′; undrained sets φ = 0 (engine ignores it).
      if (bcDrainage !== "undrained") body.bcPhi = bcPhi;
      // The chosen question's geometry / load.
      if (bcSolveFor === "capacity") {
        body.bcB = bcB;
        if (bcShape === "rectangular") body.bcL = bcL;
        if (isPos(bcQ)) body.bcQ = bcQ; // optional: report utilisation of the given footing
      } else {
        body.bcQ = bcQ; // required load to size the footing for
        if (bcShape === "rectangular") {
          if (numGte(bcLBRatio, 1)) body.bcLBRatio = bcLBRatio;
          else if (isPos(bcL)) body.bcL = bcL;
        }
      }
      // Water table (only when set to a real depth; <0 means deep / no effect).
      if (isNonNeg(bcWaterTableDepth)) {
        body.bcWaterTableDepth = bcWaterTableDepth;
        if (isPos(bcGammaSat)) body.bcGammaSat = bcGammaSat;
      }
      // Safety: EC7 uses partial factors on the ground strength; the others an FS.
      if (bcMethod === "ec7") {
        body.bcGammaPhi = bcGammaPhi;
        body.bcGammaC = bcGammaC;
        body.bcGammaCu = bcGammaCu;
      } else {
        body.bcFS = bcFS;
      }
      if (isPos(bcAlpha)) body.bcAlpha = bcAlpha; // optional inclined load
      return body;
    }
    if (method === "pile-capacity") {
      const body: ComputeBody = {
        module: "pile-capacity",
        pcCode,
        pcSolveFor,
        pcSoil,
        pcD: pcD ?? 0,
        standard,
      };
      // The chosen question's geometry / load.
      if (pcSolveFor === "capacity") {
        body.pcL = pcL;
      }
      if (isPos(pcQ)) body.pcQ = pcQ; // optional in capacity (utilisation), required for pile_length
      if (pcSoil === "clay") {
        body.pcCu = pcCu;
        if (isPos(pcCuBase)) body.pcCuBase = pcCuBase;
        if (isPos(pcAlpha)) body.pcAlpha = pcAlpha;
        if (isPos(pcNc)) body.pcNc = pcNc;
      } else {
        body.pcPhi = pcPhi;
        body.pcGammaEff = pcGammaEff;
        if (isPos(pcBeta)) body.pcBeta = pcBeta; // omitted → Burland default
      }
      // Safety: EC7 uses partial factors; the others a global factor of safety.
      if (pcCode === "EC7") {
        body.pcGammaCu = pcGammaCu;
        body.pcGammaPhi = pcGammaPhi;
        body.pcXi = pcXi;
        body.pcGammaT = pcGammaT;
      } else {
        body.pcFS = pcFS;
      }
      // Pile-cap check (all-or-nothing; the engine enforces it).
      const capGiven = [pcCapB, pcCapBc, pcCapD, pcCapAsProv, pcCapNPiles, pcCapSpacing].some((v) => isPos(v));
      if (capGiven) {
        body.pcCapB = pcCapB;
        if (isPos(pcCapL)) body.pcCapL = pcCapL;
        body.pcCapBc = pcCapBc;
        if (isPos(pcCapHc)) body.pcCapHc = pcCapHc;
        body.pcCapD = pcCapD;
        if (isPos(pcCapH)) body.pcCapH = pcCapH;
        body.pcCapAsProv = pcCapAsProv;
        if (isPos(pcCapAsProvL)) body.pcCapAsProvL = pcCapAsProvL;
        body.pcCapNPiles = pcCapNPiles;
        body.pcCapSpacing = pcCapSpacing;
        body.fck = pcCapFck ?? 0;
        body.fyk = pcCapFyk ?? 0;
      }
      return body;
    }
    if (method === "phase-relationships")
      return {
        module: "phase-relationships",
        phE: phE ?? 0,
        phW: phW ?? 0,
        phGs: phGs ?? 0,
        phGammaW: phGammaW ?? 0,
        standard,
      };
    if (method === "pile-group")
      return {
        module: "pile-group",
        pgRows: pgRows ?? 0,
        pgCols: pgCols ?? 0,
        pgSpacing: pgSpacing ?? 0,
        pgDiameter: pgDiameter ?? 0,
        pgLength: pgLength ?? 0,
        pgSingleQu: pgSingleQu ?? 0,
        pgFs: pgFs ?? 0,
        pgQb: pgQb ?? 0,
        standard,
      };
    if (method === "lateral-earth-pressure") {
      const body: ComputeBody = {
        module: "lateral-earth-pressure",
        lepMethod,
        lepCondition,
        lepSolveFor,
        lepH: lepH ?? 0,
        lepGamma: lepGamma ?? 0,
        lepPhi,
        standard,
      };
      // At-rest may be driven by an explicit K₀, else Jaky from φ′ and the OCR.
      if (lepCondition === "at_rest") {
        if (isPos(lepK0)) body.lepK0 = lepK0;
        else body.lepOCR = lepOCR;
      }
      if (isPos(lepC)) body.lepC = lepC; // cohesive backfill (active tension crack)
      if (isPos(lepBeta)) body.lepBeta = lepBeta; // sloping backfill
      // Coulomb adds wall friction and an optional back-face batter.
      if (lepMethod === "coulomb") {
        body.lepDelta = lepDelta;
        if (isNonZero(lepWallBatter)) body.lepWallBatter = lepWallBatter;
      }
      if (isPos(lepSurcharge)) body.lepSurcharge = lepSurcharge;
      // Water table (only when set to a real depth; < 0 means deep / no effect).
      if (isNonNeg(lepWaterTableDepth)) {
        body.lepWaterTableDepth = lepWaterTableDepth;
        if (isPos(lepGammaSat)) body.lepGammaSat = lepGammaSat;
      }
      // Gravity-wall stability: the block geometry, base friction and any toe passive.
      if (lepSolveFor === "wall_stability") {
        body.lepBaseWidth = lepBaseWidth;
        if (isPos(lepWallUnitWeight)) body.lepWallUnitWeight = lepWallUnitWeight;
        if (isNonNeg(lepBaseFriction)) body.lepBaseFriction = lepBaseFriction; // else engine uses φ′
        if (isPos(lepBaseAdhesion)) body.lepBaseAdhesion = lepBaseAdhesion;
        if (isPos(lepPassiveToeDepth)) body.lepPassiveToeDepth = lepPassiveToeDepth;
      }
      return body;
    }
    if (method === "slope-stability") {
      const body: ComputeBody = {
        module: "slope-stability",
        ssMethod,
        ssSolveFor,
        ssGamma: ssGamma ?? 0,
        ssSlopeAngleDeg: ssSlopeAngleDeg ?? 0,
        ssPhi,
        standard,
      };
      if (isPos(ssC)) body.ssC = ssC; // cohesive soil (else purely frictional)
      // Slip geometry by method: infinite → slip depth z; finite → height H (+ circle for slices).
      if (ssMethod === "infinite") {
        body.ssZ = ssZ;
      } else {
        body.ssH = ssH;
        if (ssMethod === "slices") {
          body.ssCircleX = ssCircleX;
          body.ssCircleY = ssCircleY;
          body.ssCircleR = ssCircleR;
          if (numGte(ssNSlices, 4)) body.ssNSlices = ssNSlices;
        }
      }
      // Water and loading (all optional).
      if (isPos(ssRu)) body.ssRu = ssRu;
      if (ssSeepageParallel) {
        body.ssSeepageParallel = true;
        if (isPos(ssGammaSat)) body.ssGammaSat = ssGammaSat;
      }
      if (isPos(ssSurcharge)) body.ssSurcharge = ssSurcharge;
      if (ssSolveFor === "critical_height" && isPos(ssTargetFs)) body.ssTargetFs = ssTargetFs;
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
      if (isPos(consSigmaF)) body.consSigmaF = consSigmaF;
      else if (isPos(consDeltaSigma)) body.consDeltaSigma = consDeltaSigma;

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
          if (isNonNeg(consCr)) body.consCr = consCr;
          if (isPos(consSigmaP)) body.consSigmaP = consSigmaP; // over-consolidated
        } else {
          body.consMv = consMv;
          if (isPos(consSigma0)) body.consSigma0 = consSigma0;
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
      if (isPos(consE0) && isPos(consSigma0) && isPos(consCc) && (isPos(consDeltaSigma) || isPos(consSigmaF))) {
        body.consE0 = consE0;
        body.consSigma0 = consSigma0;
        body.consCc = consCc;
        if (isNonNeg(consCr)) body.consCr = consCr;
        if (isPos(consSigmaP)) body.consSigmaP = consSigmaP;
      }
      return body;
    }
    if (method === "manning")
      return {
        module: "manning",
        channelShape: mnShape,
        solveFor: mnSolveFor,
        channelWidth: mnB ?? 0,
        flowDepth: mnY ?? 0,
        sideSlope: mnZ ?? 0,
        roughness: mnN ?? 0,
        bedSlope: mnS ?? 0,
        channelDiameter: mnDiameter ?? 0,
        targetQ: mnTargetQ ?? 0,
        standard,
      };
    if (method === "concrete-strength")
      return {
        module: "concrete-strength",
        specimenType: csSpecimen,
        concreteSpecimens: concreteSpecimens.map((s) => ({ failureLoad: s.failureLoad ?? 0 })),
        specifiedStrength: isPos(csSpecified) ? csSpecified : null,
        fractileK: csFractileK ?? 0,
        standard,
      };
    if (method === "flexural-strength")
      return {
        module: "flexural-strength",
        flexLoading,
        flexSpan: flexSpan ?? 0,
        flexWidth: flexWidth ?? 0,
        flexDepth: flexDepth ?? 0,
        flexSpecimens: flexSpecimens.map((s) => ({ failureLoad: s.failureLoad ?? 0 })),
        flexSpecifiedStrength: isPos(flexSpecified) ? flexSpecified : null,
        flexFractileK: flexFractileK ?? 0,
        standard,
      };
    if (method === "traverse-bowditch")
      return {
        module: "traverse-bowditch",
        legs: travLegs.map((l) => ({ bearing: l.bearing ?? 0, length: l.length ?? 0 })),
        startEasting: travStartE ?? 0,
        startNorthing: travStartN ?? 0,
        lengthUnit: "m",
        travMinPrecision: isPos(travMinPrecision) ? travMinPrecision : null,
        standard,
      };
    if (method === "circular-curve")
      return {
        module: "circular-curve",
        deflectionAngle: ccDelta ?? 0,
        radius: ccRadius ?? 0,
        piStation: ccPiStation ?? 0,
        pegInterval: ccInterval ?? 0,
        lengthUnit: "m",
        standard,
      };
    if (method === "vertical-curve")
      return {
        module: "vertical-curve",
        g1: vcG1 ?? 0,
        g2: vcG2 ?? 0,
        curveLength: vcLength ?? 0,
        pviStation: vcPviSta ?? 0,
        pviElevation: vcPviElev ?? 0,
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
        hcEMax: isPos(hcEMax) ? hcEMax : null,
        hcSideFrictionMax: isPos(hcSideFrictionMax) ? hcSideFrictionMax : null,
        hcSightDistance: isPos(hcSightDistance) ? hcSightDistance : null,
        hcLaneWidth: isPos(hcLaneWidth) ? hcLaneWidth : null,
        hcNumLanesRotated: isPos(hcNumLanesRotated) ? hcNumLanesRotated : null,
        hcRelativeGradient: isPos(hcRelativeGradient) ? hcRelativeGradient : null,
        standard,
      };
    if (method === "pavement-traffic")
      return {
        module: "pavement-traffic",
        ptAADT: ptAADT ?? 0,
        ptPctHeavy: ptPctHeavy ?? 0,
        // DD/LDF default in the engine (0.5 / 0.8) when omitted.
        ptDD: isPos(ptDD) ? ptDD : null,
        ptLDF: isPos(ptLDF) ? ptLDF : null,
        ptTF: ptTF ?? 0,
        ptGrowth: ptGrowth ?? 0,
        ptLife: ptLife ?? 0,
        standard,
      };
    if (method === "pavement-flexible")
      return {
        module: "pavement-flexible",
        pvW18: pvW18 ?? 0,
        pvCBR: pvCBR ?? 0,
        pvReliability: isPos(pvReliability) ? pvReliability : null,
        pvS0: isPos(pvS0) ? pvS0 : null,
        pvP0: isPos(pvP0) ? pvP0 : null,
        pvPt: isPos(pvPt) ? pvPt : null,
        pvA1: pvA1 ?? 0,
        pvD1: pvD1 ?? 0,
        // A cleared D2/D3 means no such layer — send the layer only when
        // its thickness is given, with its coefficient and drainage.
        ...(isPos(pvD2)
          ? {
              pvD2,
              pvA2: isPos(pvA2) ? pvA2 : null,
              pvM2: isPos(pvM2) ? pvM2 : null,
            }
          : {}),
        ...(isPos(pvD3)
          ? {
              pvD3,
              pvA3: isPos(pvA3) ? pvA3 : null,
              pvM3: isPos(pvM3) ? pvM3 : null,
            }
          : {}),
        standard,
      };
    if (method === "pavement-rigid")
      return {
        module: "pavement-rigid",
        // E, μ and the contact radius default in the engine (30,000 MPa,
        // 0.15, 150 mm) when omitted.
        prE: isPos(prE) ? prE : null,
        prH: prH ?? 0,
        prK: prK ?? 0,
        prMu: prMu != null ? prMu : null,
        prP: prP ?? 0,
        prA: isPos(prA) ? prA : null,
        prFr: prFr ?? 0,
        standard,
      };
    if (method === "rapid-sand-filter")
      return {
        module: "rapid-sand-filter",
        wfSolveFor,
        wfFlow: wfFlow ?? 0,
        wfRate: wfRate ?? 0,
        wfNBeds: wfNBeds ?? 0,
        // Bed area is the answer in design mode — never sent there (the
        // engine refuses it); in check mode it is the given being verified.
        wfBedArea: wfSolveFor === "check" ? wfBedArea ?? null : null,
        // Backwash rate/duration default in the engine (30 m/h, 10 min)
        // when cleared; backwashes/day defaults to 1.
        wfBackwashRate: isPos(wfBackwashRate) ? wfBackwashRate : null,
        wfBackwashMin: isPos(wfBackwashMin) ? wfBackwashMin : null,
        wfBackwashesPerDay:
          wfBackwashesPerDay != null && wfBackwashesPerDay >= 0 ? wfBackwashesPerDay : null,
        standard,
      };
    if (method === "disinfection-ct")
      return {
        module: "disinfection-ct",
        wdFlow: wdFlow ?? 0,
        wdDemand: wdDemand ?? 0,
        wdResidual: wdResidual ?? 0,
        wdContactMin: wdContactMin ?? 0,
        wdCtReq: wdCtReq ?? 0,
        standard,
      };
    if (method === "rational-runoff")
      return {
        module: "rational-runoff",
        hrArea: hrArea ?? 0,
        hrCoeff: hrCoeff ?? 0,
        hrFlowPath: hrFlowPath ?? 0,
        hrSlope: hrSlope ?? 0,
        hrIntensity: hrIntensity ?? 0,
        standard,
      };
    if (method === "unit-hydrograph")
      return {
        module: "unit-hydrograph",
        hhRainfall: hhRainfall ?? 0,
        hhLosses: hhLosses ?? 0,
        hhArea: hhArea ?? 0,
        hhBaseTime: hhBaseTime ?? 0,
        standard,
      };
    if (method === "flood-frequency")
      return {
        module: "flood-frequency",
        hfMean: hfMean ?? 0,
        hfStd: hfStd ?? 0,
        hfReturnPeriod: hfReturnPeriod ?? 0,
        hfNYears: hfNYears ?? 0,
        standard,
      };
    if (method === "infiltration")
      return {
        module: "infiltration",
        hiRainfall: hiRainfall ?? 0,
        hiRunoff: hiRunoff ?? 0,
        hiDuration: hiDuration ?? 0,
        standard,
      };
    if (method === "hydrostatic-pressure")
      return {
        module: "hydrostatic-pressure",
        hpRho: hpRho ?? 0,
        hpG: hpG ?? 0,
        hpDepth: hpDepth ?? 0,
        hpTopDepth: hpTopDepth ?? 0,
        hpGateHeight: hpGateHeight ?? 0,
        hpGateWidth: hpGateWidth ?? 0,
        hpPatm: hpPatm ?? 0,
        standard,
      };
    if (method === "venturi-meter")
      return {
        module: "venturi-meter",
        vnD1: vnD1 ?? 0,
        vnD2: vnD2 ?? 0,
        vnDischarge: vnDischarge ?? 0,
        vnRho: vnRho ?? 0,
        vnG: vnG ?? 0,
        standard,
      };
    if (method === "axial-stress")
      return {
        module: "axial-stress",
        axLoad: axLoad ?? 0,
        axArea: axArea ?? 0,
        axModulus: axModulus ?? 0,
        axLength: axLength ?? 0,
        axYield: axYield ?? 0,
        standard,
      };
    if (method === "bending-stress")
      return {
        module: "bending-stress",
        bnMoment: bnMoment ?? 0,
        bnWidth: bnWidth ?? 0,
        bnDepth: bnDepth ?? 0,
        standard,
      };
    if (method === "shear-stress")
      return {
        module: "shear-stress",
        ssShear: ssShear ?? 0,
        ssWidth: ssWidth ?? 0,
        ssDepth: ssDepth ?? 0,
        standard,
      };
    if (method === "torsion")
      return {
        module: "torsion",
        toTorque: toTorque ?? 0,
        toDiameter: toDiameter ?? 0,
        toShearModulus: toShearModulus ?? 0,
        toLength: toLength ?? 0,
        standard,
      };
    if (method === "beam-calculus")
      return {
        module: "beam-calculus",
        bcSpan: bcSpan ?? 0,
        bcUdl: bcUdl ?? 0,
        // Cleared intervals fall back to 0, which buildInputs refuses
        // (intervals must be an even integer ≥ 2) — never silently
        // defaulted to 6 behind the form's back.
        bcIntervals: bcIntervals ?? 0,
        standard,
      };
    if (method === "linear-system-2x2")
      return {
        module: "linear-system-2x2",
        mxA1: mxA1 ?? 0,
        mxB1: mxB1 ?? 0,
        mxC1: mxC1 ?? 0,
        mxA2: mxA2 ?? 0,
        mxB2: mxB2 ?? 0,
        mxC2: mxC2 ?? 0,
        standard,
      };
    if (method === "beam-ode")
      return {
        module: "beam-ode",
        boSpan: boSpan ?? 0,
        boUdl: boUdl ?? 0,
        boEI: boEI ?? 0,
        standard,
      };
    if (method === "do-sag")
      return {
        module: "do-sag",
        l0: dsL0 ?? 0,
        d0: dsD0 ?? 0,
        kd: dsKd ?? 0,
        kr: dsKr ?? 0,
        doSat: dsDoSat ?? 0,
        velocity: isPos(dsVelocity) ? dsVelocity : null,
        standard,
      };
    if (method === "hydraulic-jump")
      return {
        module: "hydraulic-jump",
        y1: hjY1 ?? 0,
        q: hjQ ?? 0,
        g: isPos(hjG) ? hjG : 9.81,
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
        pfMinorK: isPos(pfMinorK) ? pfMinorK : null,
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
        sedFluidDensity: isPos(sedFluidDensity) ? sedFluidDensity : null,
        sedFluidViscosity: isPos(sedFluidViscosity) ? sedFluidViscosity : null,
        // Basin: flow is the unknown when solving for settling velocity, so omit
        // it then; the plan area (surface area OR L×W per the toggle) is sent only
        // when a basin solve needs it; depth (for detention time) when given.
        sedFlow: sedSolveFor === "velocity" ? null : sedFlow,
        ...(sedSolveFor === "efficiency" || sedSolveFor === "diameter"
          ? sedAreaInput === "area"
            ? { sedSurfaceArea }
            : { sedLength, sedWidth }
          : {}),
        sedDepth: isPos(sedDepth) ? sedDepth : null,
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
        lvlPermissibleMm: lvlHasClosing && isPos(lvlPermissibleMm) ? lvlPermissibleMm : null,
        lvlLengthUnit: "m",
        standard,
      };
    return {
      module: "atterberg",
      llTrials: llTrials.map((t) => ({ blows: t.blows ?? 0, tinMass: t.tinMass ?? 0, tinWetMass: t.tinWetMass ?? 0, tinDryMass: t.tinDryMass ?? 0 })),
      plTrials: plTrials.map((t) => ({ tinMass: t.tinMass ?? 0, tinWetMass: t.tinWetMass ?? 0, tinDryMass: t.tinDryMass ?? 0 })),
      naturalSpecimen: naturalSpecimen ? { tinMass: naturalSpecimen.tinMass ?? 0, tinWetMass: naturalSpecimen.tinWetMass ?? 0, tinDryMass: naturalSpecimen.tinDryMass ?? 0 } : null,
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
                <NumberField
                  step="0.1"
                  value={triaxDiameter}
                  min={1}
                  onChange={setTriaxDiameter}
                  className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-faint">Initial length L₀ (mm)</span>
                <NumberField
                  step="0.1"
                  value={triaxLength}
                  min={1}
                  onChange={setTriaxLength}
                  className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-faint">Proving-ring calibration C (N/div)</span>
                <NumberField
                  step="0.01"
                  value={triaxRing}
                  min={0}
                  onChange={setTriaxRing}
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
                          <NumberField
                            step="1"
                            value={t.cellPressure}
                            min={0}
                            onChange={(v) => setSpecimen(i, "cellPressure", v)}
                            className="mono h-9 w-24 rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                          />
                        </td>
                        <td className="py-1.5 pr-3">
                          <NumberField
                            step="1"
                            value={t.ringReading}
                            min={0}
                            onChange={(v) => setSpecimen(i, "ringReading", v)}
                            className="mono h-9 w-24 rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                          />
                        </td>
                        <td className="py-1.5 pr-3">
                          <NumberField
                            step="0.1"
                            value={t.axialDeformation}
                            min={0}
                            onChange={(v) => setSpecimen(i, "axialDeformation", v)}
                            className="mono h-9 w-24 rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                          />
                        </td>
                        <td className="py-1.5 pr-3">
                          <NumberField
                            step="1"
                            value={t.porePressure}
                            onChange={(v) => setSpecimen(i, "porePressure", v)}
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
                <NumberField
                  value={span}
                  min={0}
                  onChange={setSpan}
                  className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-faint">Full-span uniform load w (kN/m) — 0 for none</span>
                <NumberField
                  value={udl}
                  min={0}
                  onChange={setUdl}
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
                              <NumberField
                                value={s.position}
                                onChange={(v) => setSupport(i, { position: v })}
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
                        { position: Math.round(((span ?? 0) / 2) * 10) / 10, kind: "roller" },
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
                            <NumberField
                              value={b.start}
                              onChange={(v) => setBand(i, "start", v)}
                              className="mono h-9 w-24 rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                            />
                          </td>
                          <td className="py-1.5 pr-3">
                            <NumberField
                              value={b.end}
                              onChange={(v) => setBand(i, "end", v)}
                              className="mono h-9 w-24 rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                            />
                          </td>
                          <td className="py-1.5 pr-3">
                            <NumberField
                              value={b.wStart}
                              onChange={(v) => setBand(i, "wStart", v)}
                              className="mono h-9 w-24 rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                            />
                          </td>
                          <td className="py-1.5 pr-3">
                            <NumberField
                              value={b.wEnd}
                              placeholder="uniform"
                              onChange={(v) => setBand(i, "wEnd", v)}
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
                      end: Math.round(((span ?? 0) / 2) * 10) / 10,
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
                          <NumberField
                            value={l.magnitude}
                            onChange={(v) => setLoad(i, "magnitude", v)}
                            className="mono h-9 w-32 rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                          />
                        </td>
                        <td className="py-1.5 pr-3">
                          <NumberField
                            value={l.position}
                            onChange={(v) => setLoad(i, "position", v)}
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
                onClick={() => setLoads((prev) => [...prev, { magnitude: 20, position: Math.round(((span ?? 0) / 2) * 10) / 10 }])}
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
                            <NumberField
                              value={m.magnitude}
                              onChange={(v) => setMoment(i, "magnitude", v)}
                              className="mono h-9 w-32 rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                            />
                          </td>
                          <td className="py-1.5 pr-3">
                            <NumberField
                              value={m.position}
                              onChange={(v) => setMoment(i, "position", v)}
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
                    { magnitude: 10, position: Math.round(((span ?? 0) / 2) * 10) / 10 },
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
                      <NumberField
                        value={beamE}
                        onChange={setBeamE}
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
                            Math.abs((beamE ?? 0) - val) < 1e-9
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
                        <NumberField
                          step="any"
                          value={beamSecondMoment}
                          onChange={setBeamSecondMoment}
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
                                <NumberField
                                  step="any"
                                  value={beamSecB}
                                  onChange={setBeamSecB}
                                  className="mono h-9 w-24 rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                                />
                                m
                              </label>
                              <label className="flex items-center gap-1.5 text-xs text-muted">
                                h
                                <NumberField
                                  step="any"
                                  value={beamSecH}
                                  onChange={setBeamSecH}
                                  className="mono h-9 w-24 rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                                />
                                m
                              </label>
                            </>
                          ) : (
                            <label className="flex items-center gap-1.5 text-xs text-muted">
                              d
                              <NumberField
                                step="any"
                                value={beamSecD}
                                onChange={setBeamSecD}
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
                          <NumberField
                            value={t.blows}
                            min={1}
                            onChange={(v) => setLlTrial(i, "blows", v)}
                            className="mono h-9 w-24 rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                          />
                        </td>
                        <td className="py-1.5 pr-3">
                          <NumberField
                            step="0.01"
                            value={t.tinMass}
                            min={0}
                            onChange={(v) => setLlTrial(i, "tinMass", v)}
                            className="mono h-9 w-28 rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                          />
                        </td>
                        <td className="py-1.5 pr-3">
                          <NumberField
                            step="0.01"
                            value={t.tinWetMass}
                            min={0}
                            onChange={(v) => setLlTrial(i, "tinWetMass", v)}
                            className="mono h-9 w-28 rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                          />
                        </td>
                        <td className="py-1.5 pr-3">
                          <NumberField
                            step="0.01"
                            value={t.tinDryMass}
                            min={0}
                            onChange={(v) => setLlTrial(i, "tinDryMass", v)}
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
                          <NumberField
                            step="0.01"
                            value={s.tinMass}
                            min={0}
                            onChange={(v) => setPlTrial(i, "tinMass", v)}
                            className="mono h-9 w-28 rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                          />
                        </td>
                        <td className="py-1.5 pr-3">
                          <NumberField
                            step="0.01"
                            value={s.tinWetMass}
                            min={0}
                            onChange={(v) => setPlTrial(i, "tinWetMass", v)}
                            className="mono h-9 w-28 rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                          />
                        </td>
                        <td className="py-1.5 pr-3">
                          <NumberField
                            step="0.01"
                            value={s.tinDryMass}
                            min={0}
                            onChange={(v) => setPlTrial(i, "tinDryMass", v)}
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
                    <NumberField
                      step="0.01"
                      value={naturalSpecimen.tinMass}
                      min={0}
                      onChange={(v) => setNatural("tinMass", v)}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium text-faint">Tin + wet m_tw (g)</span>
                    <NumberField
                      step="0.01"
                      value={naturalSpecimen.tinWetMass}
                      min={0}
                      onChange={(v) => setNatural("tinWetMass", v)}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium text-faint">Tin + dry m_td (g)</span>
                    <NumberField
                      step="0.01"
                      value={naturalSpecimen.tinDryMass}
                      min={0}
                      onChange={(v) => setNatural("tinDryMass", v)}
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
                <NumberField
                  step="0.1"
                  value={mouldMass}
                  min={0}
                  onChange={setMouldMass}
                  className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-faint">Mould volume V (cm³)</span>
                <NumberField
                  step="1"
                  value={mouldVolume}
                  min={1}
                  onChange={setMouldVolume}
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
                          <NumberField
                            step="0.1"
                            value={t.mouldSoilMass}
                            min={0}
                            onChange={(v) => setCompTrial(i, "mouldSoilMass", v)}
                            className="mono h-9 w-32 rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                          />
                        </td>
                        <td className="py-1.5 pr-3">
                          <NumberField
                            step="0.01"
                            value={t.tinMass}
                            min={0}
                            onChange={(v) => setCompTrial(i, "tinMass", v)}
                            className="mono h-9 w-28 rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                          />
                        </td>
                        <td className="py-1.5 pr-3">
                          <NumberField
                            step="0.01"
                            value={t.tinWetMass}
                            min={0}
                            onChange={(v) => setCompTrial(i, "tinWetMass", v)}
                            className="mono h-9 w-28 rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                          />
                        </td>
                        <td className="py-1.5 pr-3">
                          <NumberField
                            step="0.01"
                            value={t.tinDryMass}
                            min={0}
                            onChange={(v) => setCompTrial(i, "tinDryMass", v)}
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
                <NumberField
                  step="0.01"
                  value={specificGravity}
                  min={1}
                  onChange={setSpecificGravity}
                  className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-faint">Density of water ρ_w (Mg/m³)</span>
                <NumberField
                  step="0.001"
                  value={waterDensity}
                  min={0.9}
                  max={1}
                  onChange={setWaterDensity}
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
                          <NumberField
                            step="0.001"
                            value={t.size}
                            min={0}
                            onChange={(v) => setSieve(i, "size", v)}
                            className="mono h-9 w-28 rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                          />
                        </td>
                        <td className="py-1.5 pr-3">
                          <NumberField
                            step="0.1"
                            value={t.retained}
                            min={0}
                            onChange={(v) => setSieve(i, "retained", v)}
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
              <NumberField
                step="0.1"
                value={panMass}
                min={0}
                onChange={setPanMass}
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
                <NumberField
                  step="1"
                  value={boxSide}
                  min={1}
                  onChange={setBoxSide}
                  className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-faint">Proving-ring calibration C (N/div)</span>
                <NumberField
                  step="0.01"
                  value={provingRing}
                  min={0}
                  onChange={setProvingRing}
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
                          <NumberField
                            step="1"
                            value={t.normalLoad}
                            min={0}
                            onChange={(v) => setShear(i, "normalLoad", v)}
                            className="mono h-9 w-32 rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                          />
                        </td>
                        <td className="py-1.5 pr-3">
                          <NumberField
                            step="1"
                            value={t.shearRingReading}
                            min={0}
                            onChange={(v) => setShear(i, "shearRingReading", v)}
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
                    <NumberField
                      step="10"
                      value={rcB}
                      min={0}
                      onChange={setRcB}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                  </label>
                ) : (
                  <>
                    <label className="block">
                      <span className="text-xs font-medium text-faint">Flange width b_f (mm)</span>
                      <NumberField
                        step="10"
                        value={rcBf}
                        min={0}
                        onChange={setRcBf}
                        className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-medium text-faint">Flange thickness h_f (mm)</span>
                      <NumberField
                        step="10"
                        value={rcHf}
                        min={0}
                        onChange={setRcHf}
                        className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-medium text-faint">Web width b_w (mm)</span>
                      <NumberField
                        step="10"
                        value={rcBw}
                        min={0}
                        onChange={setRcBw}
                        className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                      />
                    </label>
                  </>
                )}
                <label className="block">
                  <span className="text-xs font-medium text-faint">Effective depth d (mm)</span>
                  <NumberField
                    step="10"
                    value={rcD}
                    min={0}
                    onChange={setRcD}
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
                    <NumberField
                      step="10"
                      value={rcMEd}
                      min={0}
                      onChange={setRcMEd}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium text-faint">d′ to compression steel (mm, optional)</span>
                    <NumberField
                      step="5"
                      value={rcDPrime}
                      min={0}
                      onChange={setRcDPrime}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                    <span className="mt-1 block text-[0.65rem] leading-snug text-faint">Used only if the section must be doubly-reinforced; 0.1 d assumed if left blank.</span>
                  </label>
                </div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-3">
                  <label className="block">
                    <span className="text-xs font-medium text-faint">Tension steel A_s (mm²)</span>
                    <NumberField
                      step="10"
                      value={rcAs}
                      min={0}
                      onChange={setRcAs}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium text-faint">Compression steel A_s′ (mm², optional)</span>
                    <NumberField
                      step="10"
                      value={rcAsPrime}
                      min={0}
                      onChange={setRcAsPrime}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                  </label>
                  {isPos(rcAsPrime) && (
                    <label className="block">
                      <span className="text-xs font-medium text-faint">d′ to compression steel (mm)</span>
                      <NumberField
                        step="5"
                        value={rcDPrime}
                        min={0}
                        onChange={setRcDPrime}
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
                  <NumberField
                    step="1"
                    value={rcFck}
                    min={0}
                    onChange={setRcFck}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">{rcCode === "ACI" || rcCode === "BS8110" ? "Steel f_y (MPa)" : "Steel f_yk (MPa)"}</span>
                  <NumberField
                    step="10"
                    value={rcFyk}
                    min={0}
                    onChange={setRcFyk}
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

        {step === 3 && method === "pad-footing" && (
          <div className="space-y-5">
            {/* Design code */}
            <div>
              <p className="mb-1 text-xs font-medium text-faint">Design code</p>
              <p className="mb-2 text-[0.7rem] leading-relaxed text-faint">
                <strong className="font-semibold text-text">BS 8110-1</strong> sizes the plan on the
                allowable bearing pressure and designs the pad to §3.11 (simplified block 0.67f_cu/γ_m over
                0.9x, one-way shear at d, punching on the 1.5d perimeter). <strong className="font-semibold text-text">EC2</strong> designs
                the RC to BS EN 1992-1-1 §§6.1/6.2.2/6.4 (punching on the 2d perimeter, β = 1.15) with the
                bearing resistance under BS EN 1997-1 §6. <strong className="font-semibold text-text">ACI 318</strong> designs
                to Chapter 13 (Whitney block, one-way shear at d, punching on the d/2 perimeter, φ = 0.75).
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
                    onClick={() => setPdCode(c)}
                    className={`h-7 rounded px-2.5 ${pdCode === c ? "bg-primary text-primary-fg" : "text-muted hover:bg-surface-2"}`}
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
                <strong className="font-semibold text-text">Design</strong>: give the column load and the
                bearing pressure, read back the sized square pad and the required bottom steel.{" "}
                <strong className="font-semibold text-text">Check</strong>: give a footing and its provided
                steel, read back the utilisations (bearing, one-way shear, punching, face shear, steel).
              </p>
              <div className="mb-3 inline-flex flex-wrap rounded-md border border-border p-0.5 text-xs">
                {(
                  [
                    ["design", "Design (size plan + steel)"],
                    ["check", "Check a given footing"],
                  ] as const
                ).map(([mode, label]) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setPdSolveFor(mode)}
                    className={`h-7 rounded px-2.5 ${pdSolveFor === mode ? "bg-primary text-primary-fg" : "text-muted hover:bg-surface-2"}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Load and bearing pressure */}
            <div>
              <p className="mb-2 text-xs font-medium text-faint">Load and bearing pressure</p>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="text-xs font-medium text-faint">Column load N_Ed (kN)</span>
                  <NumberField
                    step="10"
                    value={pdNEd}
                    min={0}
                    onChange={setPdNEd}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Allowable bearing pressure q_allow (kPa)</span>
                  <NumberField
                    step="10"
                    value={pdQAllow}
                    min={0}
                    onChange={setPdQAllow}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
              </div>
              <p className="mt-1 text-[0.65rem] leading-snug text-faint">
                One design load is used for both the plan sizing and the RC design. Strictly, BS 8110 sizes
                the plan on service loads (1.0G_k + 1.0Q_k) and designs the RC on ultimate loads
                (1.4G_k + 1.6Q_k); the footing self-weight is not included — add it to N_Ed if it is material.
              </p>
            </div>

            {/* Column and footing geometry */}
            <div>
              <p className="mb-2 text-xs font-medium text-faint">Column and footing geometry</p>
              <div className="grid gap-4 sm:grid-cols-3">
                <label className="block">
                  <span className="text-xs font-medium text-faint">Column width b_c (mm)</span>
                  <NumberField
                    step="10"
                    value={pdBc}
                    min={0}
                    onChange={setPdBc}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Column depth h_c (mm, optional)</span>
                  <NumberField
                    step="10"
                    value={pdHc}
                    min={0}
                    onChange={setPdHc}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                  <span className="mt-1 block text-[0.65rem] leading-snug text-faint">Square column when left blank.</span>
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Effective depth d (mm)</span>
                  <NumberField
                    step="10"
                    value={pdD}
                    min={0}
                    onChange={setPdD}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Overall depth h (mm)</span>
                  <NumberField
                    step="10"
                    value={pdH}
                    min={0}
                    onChange={setPdH}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                  <span className="mt-1 block text-[0.65rem] leading-snug text-faint">Enables the gross-area minimum steel; leave blank to skip it.</span>
                </label>
                {pdSolveFor === "check" && (
                  <>
                    <label className="block">
                      <span className="text-xs font-medium text-faint">Footing width B (mm)</span>
                      <NumberField
                        step="10"
                        value={pdB}
                        min={0}
                        onChange={setPdB}
                        className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-medium text-faint">Footing length L (mm, optional)</span>
                      <NumberField
                        step="10"
                        value={pdL}
                        min={0}
                        onChange={setPdL}
                        className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                      />
                      <span className="mt-1 block text-[0.65rem] leading-snug text-faint">Square footing (L = B) when left blank.</span>
                    </label>
                  </>
                )}
              </div>
            </div>

            {/* Provided steel (check mode) */}
            {pdSolveFor === "check" && (
              <div>
                <p className="mb-2 text-xs font-medium text-faint">Provided bottom steel (total per direction)</p>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block">
                    <span className="text-xs font-medium text-faint">A_s,prov, B-direction (mm²)</span>
                    <NumberField
                      step="10"
                      value={pdAsProv}
                      min={0}
                      onChange={setPdAsProv}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium text-faint">A_s,prov, L-direction (mm², optional)</span>
                    <NumberField
                      step="10"
                      value={pdAsProvL}
                      min={0}
                      onChange={setPdAsProvL}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                    <span className="mt-1 block text-[0.65rem] leading-snug text-faint">Same steel both ways when left blank.</span>
                  </label>
                </div>
              </div>
            )}

            {/* Material strengths */}
            <div>
              <p className="mb-2 text-xs font-medium text-faint">Material strengths (characteristic)</p>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="text-xs font-medium text-faint">{pdCode === "ACI" ? "Concrete f′_c (MPa)" : pdCode === "BS8110" ? "Concrete f_cu (MPa)" : "Concrete f_ck (MPa)"}</span>
                  <NumberField
                    step="1"
                    value={pdFck}
                    min={0}
                    onChange={setPdFck}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">{pdCode === "ACI" || pdCode === "BS8110" ? "Steel f_y (MPa)" : "Steel f_yk (MPa)"}</span>
                  <NumberField
                    step="10"
                    value={pdFyk}
                    min={0}
                    onChange={setPdFyk}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
              </div>
            </div>

            {!inputsValid ? (
              <p className="flex items-start gap-2 text-xs text-danger">
                <Icon name="shield" size={15} className="mt-px shrink-0" />
                Give a positive column load, bearing pressure, column width and depth, and both material
                strengths{pdSolveFor === "check" ? ", plus the footing width and the provided steel." : "."}
              </p>
            ) : (
              <p className="flex items-start gap-2 text-xs text-muted">
                <Icon name="cpu" size={15} className="mt-px shrink-0 text-faint" />
                {pdSolveFor === "design"
                  ? "The plan size from N/q_allow, the moment at the column face, the required bottom steel (flexure vs minimum), the one-way shear, the punching shear and the face shear"
                  : "The bearing pressure, the moment at the column face, the one-way shear, the punching shear, the face shear and the steel utilisation"}{" "}
                are computed inside the sandboxed engine — not here in the browser. Concentric axial load
                only; no moment, no eccentricity, no shear reinforcement.
              </p>
            )}
          </div>
        )}

        {step === 3 && method === "rc-slab" && (
          <div className="space-y-5">
            {/* Design code */}
            <div>
              <p className="mb-1 text-xs font-medium text-faint">Design code</p>
              <p className="mb-2 text-[0.7rem] leading-relaxed text-faint">
                <strong className="font-semibold text-text">BS 8110-1</strong> designs the slab to §3.5
                (simplified block 0.67f_cu/γ_m over 0.9x, Table 3.25 minimum steel, §3.5.7 deflection by
                span/effective-depth ratio). <strong className="font-semibold text-text">EC2</strong> designs
                to BS EN 1992-1-1 §§6.1/6.2.2/7.4.2/9.3.1.1 (transverse steel ≥ 20% of the main steel).{" "}
                <strong className="font-semibold text-text">ACI 318</strong> designs to Chapter 7 (Whitney
                block, Table 22.5.5.1 Eq (c) one-way shear, Table 7.3.1.1 minimum thickness). Under ACI, f_ck
                is read as f′_c and f_yk as f_y; under BS 8110, f_ck is read as the cube strength f_cu and
                f_yk as f_y.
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
                    onClick={() => setSlCode(c)}
                    className={`h-7 rounded px-2.5 ${slCode === c ? "bg-primary text-primary-fg" : "text-muted hover:bg-surface-2"}`}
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
                <strong className="font-semibold text-text">Design</strong>: give the span, the support
                condition and the design load, read back the required depth and steel.{" "}
                <strong className="font-semibold text-text">Check</strong>: give a slab and its provided
                steel, read back the utilisations (flexure, one-way shear, deflection, punching).
              </p>
              <div className="mb-3 inline-flex flex-wrap rounded-md border border-border p-0.5 text-xs">
                {(
                  [
                    ["design", "Design (size depth + steel)"],
                    ["check", "Check a given slab"],
                  ] as const
                ).map(([mode, label]) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setSlSolveFor(mode)}
                    className={`h-7 rounded px-2.5 ${slSolveFor === mode ? "bg-primary text-primary-fg" : "text-muted hover:bg-surface-2"}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Support condition */}
            <div>
              <p className="mb-1 text-xs font-medium text-faint">Support condition</p>
              <p className="mb-2 text-[0.7rem] leading-relaxed text-faint">
                The single-span idealisation that sets the moments and shear: simply supported wL²/8, one end
                continuous (support wL²/8, span 9wL²/128), both ends continuous (support wL²/12, span wL²/24),
                cantilever wL²/2. Continuous multi-span coefficient tables are not applied.
              </p>
              <div className="inline-flex flex-wrap rounded-md border border-border p-0.5 text-xs">
                {(
                  [
                    ["simply_supported", "Simply supported"],
                    ["one_end_continuous", "One end continuous"],
                    ["both_ends_continuous", "Both ends continuous"],
                    ["cantilever", "Cantilever"],
                  ] as const
                ).map(([s, label]) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSlSupport(s)}
                    className={`h-7 rounded px-2.5 ${slSupport === s ? "bg-primary text-primary-fg" : "text-muted hover:bg-surface-2"}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Span and load */}
            <div>
              <p className="mb-2 text-xs font-medium text-faint">Span and load</p>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="text-xs font-medium text-faint">Effective span L (mm)</span>
                  <NumberField
                    step="100"
                    value={slL}
                    min={0}
                    onChange={setSlL}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Total design load w_Ed (kN/m²)</span>
                  <NumberField
                    step="1"
                    value={slWEd}
                    min={0}
                    onChange={setSlWEd}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
              </div>
              <p className="mt-1 text-[0.65rem] leading-snug text-faint">
                w_Ed is the total design load per square metre including the slab self-weight — the engine
                does not add self-weight, because in design mode the depth is part of the answer.
              </p>
            </div>

            {/* Slab geometry */}
            <div>
              <p className="mb-2 text-xs font-medium text-faint">Slab geometry</p>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="text-xs font-medium text-faint">Effective depth d (mm)</span>
                  <NumberField
                    step="5"
                    value={slD}
                    min={0}
                    onChange={setSlD}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Overall depth h (mm)</span>
                  <NumberField
                    step="5"
                    value={slH}
                    min={0}
                    onChange={setSlH}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                  <span className="mt-1 block text-[0.65rem] leading-snug text-faint">
                    Enables the gross-area minimum steel and the ACI minimum-thickness deflection check; leave
                    blank to skip them.
                  </span>
                </label>
              </div>
            </div>

            {/* Provided steel (check mode) */}
            {slSolveFor === "check" && (
              <div>
                <p className="mb-2 text-xs font-medium text-faint">Provided steel (per metre of slab)</p>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block">
                    <span className="text-xs font-medium text-faint">Main steel A_s,prov (mm²/m)</span>
                    <NumberField
                      step="10"
                      value={slAsProv}
                      min={0}
                      onChange={setSlAsProv}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium text-faint">Transverse steel A_s,prov,trans (mm²/m, optional)</span>
                    <NumberField
                      step="10"
                      value={slAsProvTrans}
                      min={0}
                      onChange={setSlAsProvTrans}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                    <span className="mt-1 block text-[0.65rem] leading-snug text-faint">
                      Defaults to the distribution requirement when left blank.
                    </span>
                  </label>
                </div>
                <p className="mt-1 text-[0.65rem] leading-snug text-faint">
                  The same provided steel is assumed top and bottom (span and support).
                </p>
              </div>
            )}

            {/* Punching shear (optional, internal column only) */}
            <div>
              <p className="mb-2 text-xs font-medium text-faint">Punching shear — internal column (optional)</p>
              <div className="grid gap-4 sm:grid-cols-3">
                <label className="block">
                  <span className="text-xs font-medium text-faint">Column load N_Ed (kN)</span>
                  <NumberField
                    step="10"
                    value={slNEd}
                    min={0}
                    onChange={setSlNEd}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Column width b_c (mm)</span>
                  <NumberField
                    step="10"
                    value={slBc}
                    min={0}
                    onChange={setSlBc}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Column depth h_c (mm, optional)</span>
                  <NumberField
                    step="10"
                    value={slHc}
                    min={0}
                    onChange={setSlHc}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                  <span className="mt-1 block text-[0.65rem] leading-snug text-faint">Square column when left blank.</span>
                </label>
              </div>
              <p className="mt-1 text-[0.65rem] leading-snug text-faint">
                Leave both blank to skip the punching check. Internal columns only — edge and corner columns,
                and moment transfer at the connection, are out of scope.
              </p>
            </div>

            {/* Material strengths */}
            <div>
              <p className="mb-2 text-xs font-medium text-faint">Material strengths (characteristic)</p>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="text-xs font-medium text-faint">{slCode === "ACI" ? "Concrete f′_c (MPa)" : slCode === "BS8110" ? "Concrete f_cu (MPa)" : "Concrete f_ck (MPa)"}</span>
                  <NumberField
                    step="1"
                    value={slFck}
                    min={0}
                    onChange={setSlFck}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">{slCode === "ACI" || slCode === "BS8110" ? "Steel f_y (MPa)" : "Steel f_yk (MPa)"}</span>
                  <NumberField
                    step="10"
                    value={slFyk}
                    min={0}
                    onChange={setSlFyk}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
              </div>
            </div>

            {!inputsValid ? (
              <p className="flex items-start gap-2 text-xs text-danger">
                <Icon name="shield" size={15} className="mt-px shrink-0" />
                Give a positive span, load and depth, and both material strengths
                {slSolveFor === "check" ? ", plus the provided steel" : ""}
                {isPos(slNEd) || isPos(slBc) ? "; the punching check needs both the column load and the column width." : "."}
              </p>
            ) : (
              <p className="flex items-start gap-2 text-xs text-muted">
                <Icon name="cpu" size={15} className="mt-px shrink-0 text-faint" />
                {slSolveFor === "design"
                  ? "The moments from the support condition, the required main steel (flexure vs minimum), the distribution steel, the one-way shear, the deflection check and the required depth"
                  : "The moment capacity, the one-way shear, the deflection check and the steel utilisation"}{" "}
                are computed inside the sandboxed engine — not here in the browser. One-way slab as a 1 m wide
                strip; no shear reinforcement, no prestressing, no openings.
              </p>
            )}
          </div>
        )}

        {step === 3 && method === "rc-slab-ddm" && (
          <div className="space-y-5">
            {/* Design code — ACI 318 only, no selector */}
            <div>
              <p className="mb-1 text-xs font-medium text-faint">Design code</p>
              <p className="mb-2 text-[0.7rem] leading-relaxed text-faint">
                <strong className="font-semibold text-text">ACI 318-19 §8.10</strong> only — the Direct
                Design Method for a two-way flat-plate floor without beams, exterior edge without edge beam.
                EC2 has no coefficient method for two-way slabs (EN 1992-1-1 Annex I needs a proven analysis),
                and the BS 8110 single-panel coefficient tables are the sibling RC slab — two-way method.
                One direction per run: design the long direction, then run again with l_1 and l_2 swapped
                for the other direction (with its own, usually smaller, effective depth).
              </p>
            </div>

            {/* Floor geometry */}
            <div>
              <p className="mb-2 text-xs font-medium text-faint">Floor geometry</p>
              <p className="mb-3 text-[0.7rem] leading-relaxed text-faint">
                Spans are centre-to-centre of supports; the clear span l_n is the span less the column
                dimension (floored at 0.65·l_1). The column strip is min(l_1, l_2)/2 wide, the middle strip
                the rest of l_2. Both directions need at least 3 continuous spans, and the longer/shorter
                panel ratio must not exceed 2.0.
              </p>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="text-xs font-medium text-faint">Span in the direction of the moments l_1 (mm)</span>
                  <NumberField
                    step="100"
                    value={ddmL1}
                    min={0}
                    onChange={setDdmL1}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Transverse span l_2 — design-strip width (mm)</span>
                  <NumberField
                    step="100"
                    value={ddmL2}
                    min={0}
                    onChange={setDdmL2}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Column dimension c_1 (mm)</span>
                  <NumberField
                    step="10"
                    value={ddmC1}
                    min={0}
                    onChange={setDdmC1}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Column dimension c_2 (mm)</span>
                  <NumberField
                    step="10"
                    value={ddmC2}
                    min={0}
                    onChange={setDdmC2}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Continuous spans in the l_1 direction</span>
                  <NumberField
                    step="1"
                    value={ddmSpans1}
                    min={1}
                    onChange={setDdmSpans1}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Continuous spans in the l_2 direction</span>
                  <NumberField
                    step="1"
                    value={ddmSpans2}
                    min={1}
                    onChange={setDdmSpans2}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
              </div>
            </div>

            {/* Loads */}
            <div>
              <p className="mb-2 text-xs font-medium text-faint">Loads</p>
              <p className="mb-3 text-[0.7rem] leading-relaxed text-faint">
                q_u is the TOTAL factored uniformly distributed load — the engine does not recompute it from
                D and L. D and L are the unfactored dead and live loads, used only for the L/D ≤ 2 limit
                (§8.10.2.6): D must be positive, and L must not exceed twice D.
              </p>
              <div className="grid gap-4 sm:grid-cols-3">
                <label className="block">
                  <span className="text-xs font-medium text-faint">Total factored load q_u (kN/m²)</span>
                  <NumberField
                    step="0.1"
                    value={ddmQu}
                    min={0}
                    onChange={setDdmQu}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Unfactored dead load D (kN/m²)</span>
                  <NumberField
                    step="0.1"
                    value={ddmD}
                    min={0}
                    onChange={setDdmD}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Unfactored live load L (kN/m²)</span>
                  <NumberField
                    step="0.1"
                    value={ddmL}
                    min={0}
                    onChange={setDdmL}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
              </div>
            </div>

            {/* Section and materials */}
            <div>
              <p className="mb-2 text-xs font-medium text-faint">Section and materials</p>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="text-xs font-medium text-faint">Overall slab thickness h (mm)</span>
                  <NumberField
                    step="5"
                    value={ddmH}
                    min={0}
                    onChange={setDdmH}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Effective depth d (mm)</span>
                  <NumberField
                    step="5"
                    value={ddmDepth}
                    min={0}
                    onChange={setDdmDepth}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Concrete cylinder strength f′_c (MPa)</span>
                  <NumberField
                    step="1"
                    value={ddmFck}
                    min={0}
                    onChange={setDdmFck}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Steel yield strength f_y (MPa)</span>
                  <NumberField
                    step="5"
                    value={ddmFyk}
                    min={0}
                    onChange={setDdmFyk}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
              </div>
              <p className="mt-1 text-[0.65rem] leading-snug text-faint">
                The minimum thickness (Table 8.3.1.1) is tabulated for f_y = 280, 420 and 520 MPa — another
                grade still runs, but h_min is not evaluated for it.
              </p>
            </div>

            {!inputsValid ? (
              <p className="flex items-start gap-2 text-xs text-danger">
                <Icon name="shield" size={15} className="mt-px shrink-0" />
                Give positive spans, column dimensions, factored load, thickness, depth and both material
                strengths, a positive dead load with live load no more than twice it, at least 3 continuous
                spans each direction, columns smaller than their spans, a panel ratio of 2.0 or less, and a
                thickness deeper than the effective depth.
              </p>
            ) : (
              <p className="flex items-start gap-2 text-xs text-muted">
                <Icon name="cpu" size={15} className="mt-px shrink-0 text-faint" />
                The total static moment M_o and its distribution along the span and across the strips, the
                required steel per strip location, the beam and punching shear checks and the minimum
                thickness are computed inside the sandboxed engine — not here in the browser. Flat plate
                without beams or drop panels; no moment transfer to columns, no Equivalent Frame Method.
              </p>
            )}
          </div>
        )}

        {step === 3 && method === "steel-beam" && (
          <div className="space-y-5">
            {/* Design code */}
            <div>
              <p className="mb-1 text-xs font-medium text-faint">Design code</p>
              <p className="mb-2 text-[0.7rem] leading-relaxed text-faint">
                <strong className="font-semibold text-text">BS 5950-1</strong> designs to §4.2/§4.3.6
                (M_c = p_y·S, P_v = 0.6·p_y·A_v, lateral-torsional buckling by the Annex B.2.1 Perry–Robertson
                p_b over the Table 18 m_LT) — the working steel code in Nigerian practice.{" "}
                <strong className="font-semibold text-text">EC3</strong> designs to BS EN 1993-1-1 §§6.2/6.3.2
                (UK National Annex buckling curves, M_cr by NCCI SN003a).{" "}
                <strong className="font-semibold text-text">AISC 360</strong> designs to Chapters F/G
                (F2 lateral-torsional buckling with C_b, F3 flange local buckling, §G2.1 shear). Under AISC the
                usual grade is F_y = 345 MPa (A992); under BS 5950 and EC3 it is 275 MPa (S275).
              </p>
              <div className="inline-flex flex-wrap rounded-md border border-border p-0.5 text-xs">
                {(
                  [
                    ["BS5950", "BS 5950-1"],
                    ["EC3", "EC3 (BS EN 1993-1-1)"],
                    ["AISC", "AISC 360"],
                  ] as const
                ).map(([c, label]) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setSbCode(c)}
                    className={`h-7 rounded px-2.5 ${sbCode === c ? "bg-primary text-primary-fg" : "text-muted hover:bg-surface-2"}`}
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
                <strong className="font-semibold text-text">Check</strong>: give a section from the published
                tables and its span and loads, read back the bending, buckling, shear and deflection
                utilisations. <strong className="font-semibold text-text">Design</strong>: give the span and
                loads, read back the required plastic section modulus S_req and second moment of area I_req,
                then pick a section that meets both and re-run it in check mode.
              </p>
              <div className="mb-3 inline-flex flex-wrap rounded-md border border-border p-0.5 text-xs">
                {(
                  [
                    ["check", "Check a given section"],
                    ["design", "Design (required section)"],
                  ] as const
                ).map(([mode, label]) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setSbSolveFor(mode)}
                    className={`h-7 rounded px-2.5 ${sbSolveFor === mode ? "bg-primary text-primary-fg" : "text-muted hover:bg-surface-2"}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Support condition */}
            <div>
              <p className="mb-1 text-xs font-medium text-faint">Support condition</p>
              <p className="mb-2 text-[0.7rem] leading-relaxed text-faint">
                The single-span idealisation that sets the moments and shear: simply supported wL²/8, one end
                continuous (support wL²/8, span 9wL²/128), both ends continuous (support wL²/12, span wL²/24),
                cantilever wL²/2. The hogging region of a continuous beam needs its own lateral restraint check
                at the supports — the LTB check uses the span moment diagram and the unrestrained length below.
              </p>
              <div className="inline-flex flex-wrap rounded-md border border-border p-0.5 text-xs">
                {(
                  [
                    ["simply_supported", "Simply supported"],
                    ["one_end_continuous", "One end continuous"],
                    ["both_ends_continuous", "Both ends continuous"],
                    ["cantilever", "Cantilever"],
                  ] as const
                ).map(([s, label]) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSbSupport(s)}
                    className={`h-7 rounded px-2.5 ${sbSupport === s ? "bg-primary text-primary-fg" : "text-muted hover:bg-surface-2"}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Span and load */}
            <div>
              <p className="mb-2 text-xs font-medium text-faint">Span and load</p>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="text-xs font-medium text-faint">Span L (mm)</span>
                  <NumberField
                    step="100"
                    value={sbL}
                    min={0}
                    onChange={setSbL}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Unrestrained length L_b (mm)</span>
                  <NumberField
                    step="100"
                    value={sbLb}
                    min={0}
                    onChange={setSbLb}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                  <span className="mt-1 block text-[0.65rem] leading-snug text-faint">
                    Length between points of lateral restraint; defaults to the span.
                  </span>
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Total design load w_Ed (kN/m)</span>
                  <NumberField
                    step="1"
                    value={sbWEd}
                    min={0}
                    onChange={setSbWEd}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Service load w_SLS (kN/m, optional)</span>
                  <NumberField
                    step="1"
                    value={sbWSLS}
                    min={0}
                    onChange={setSbWSLS}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                  <span className="mt-1 block text-[0.65rem] leading-snug text-faint">
                    Enables the deflection check and I_req; leave 0 to skip deflection.
                  </span>
                </label>
              </div>
              <p className="mt-1 text-[0.65rem] leading-snug text-faint">
                w_Ed is the total design load including the beam self-weight — the engine does not add
                self-weight, because in design mode the section is part of the answer.
              </p>
            </div>

            {/* Section properties (check mode) */}
            {sbSolveFor === "check" && (
              <div>
                <p className="mb-2 text-xs font-medium text-faint">Section — published properties (UB 457×191×67 shown)</p>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block">
                    <span className="text-xs font-medium text-faint">Overall depth D (mm)</span>
                    <NumberField
                      step="0.1"
                      value={sbD}
                      min={0}
                      onChange={setSbD}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium text-faint">Flange width b_f (mm)</span>
                    <NumberField
                      step="0.1"
                      value={sbBf}
                      min={0}
                      onChange={setSbBf}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium text-faint">Flange thickness t_f (mm)</span>
                    <NumberField
                      step="0.1"
                      value={sbTf}
                      min={0}
                      onChange={setSbTf}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium text-faint">Web thickness t_w (mm)</span>
                    <NumberField
                      step="0.1"
                      value={sbTw}
                      min={0}
                      onChange={setSbTw}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium text-faint">Root radius r (mm, optional)</span>
                    <NumberField
                      step="0.1"
                      value={sbR}
                      min={0}
                      onChange={setSbR}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                    <span className="mt-1 block text-[0.65rem] leading-snug text-faint">
                      Leave 0 to use the conservative no-fillet web depth D − 2t_f.
                    </span>
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium text-faint">Cross-sectional area A (mm²)</span>
                    <NumberField
                      step="1"
                      value={sbA}
                      min={0}
                      onChange={setSbA}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                  </label>
                </div>
              </div>
            )}

            {/* Section moduli (check mode) */}
            {sbSolveFor === "check" && (
              <div>
                <p className="mb-2 text-xs font-medium text-faint">Section moduli &amp; second moments</p>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block">
                    <span className="text-xs font-medium text-faint">I_x (mm⁴)</span>
                    <NumberField
                      step="1000000"
                      value={sbIx}
                      min={0}
                      onChange={setSbIx}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium text-faint">I_y (mm⁴)</span>
                    <NumberField
                      step="100000"
                      value={sbIy}
                      min={0}
                      onChange={setSbIy}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium text-faint">Elastic modulus Z_x (mm³)</span>
                    <NumberField
                      step="1000"
                      value={sbZx}
                      min={0}
                      onChange={setSbZx}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium text-faint">Plastic modulus S_x (mm³)</span>
                    <NumberField
                      step="1000"
                      value={sbSx}
                      min={0}
                      onChange={setSbSx}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium text-faint">Radius of gyration r_y (mm)</span>
                    <NumberField
                      step="0.1"
                      value={sbRy}
                      min={0}
                      onChange={setSbRy}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                    <span className="mt-1 block text-[0.65rem] leading-snug text-faint">
                      Must agree with √(I_y/A) — the engine rejects inconsistent properties.
                    </span>
                  </label>
                </div>
              </div>
            )}

            {/* Torsion & warping (check mode, optional) */}
            {sbSolveFor === "check" && (
              <div>
                <p className="mb-2 text-xs font-medium text-faint">Torsion &amp; warping — LTB only (optional)</p>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block">
                    <span className="text-xs font-medium text-faint">Torsion constant J (mm⁴)</span>
                    <NumberField
                      step="1000"
                      value={sbJ}
                      min={0}
                      onChange={setSbJ}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                    <span className="mt-1 block text-[0.65rem] leading-snug text-faint">
                      Leave 0 to estimate J ≈ Σbt³/3 (slightly conservative).
                    </span>
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium text-faint">Warping constant C_w (mm⁶)</span>
                    <NumberField
                      step="1000000000"
                      value={sbCw}
                      min={0}
                      onChange={setSbCw}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                    <span className="mt-1 block text-[0.65rem] leading-snug text-faint">
                      Leave 0 to estimate C_w = I_y·h_o²/4 (exact for a doubly symmetric I).
                    </span>
                  </label>
                </div>
                <p className="mt-1 text-[0.65rem] leading-snug text-faint">
                  There is no section database — type the published properties from BS 4-1 / the Blue Book (or
                  the AISC Steel Manual) for the section being checked.
                </p>
              </div>
            )}

            {/* Material strengths & limits */}
            <div>
              <p className="mb-2 text-xs font-medium text-faint">Material &amp; limits</p>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="text-xs font-medium text-faint">{sbCode === "AISC" ? "Steel strength F_y (MPa)" : sbCode === "EC3" ? "Steel strength f_y (MPa)" : "Steel design strength p_y (MPa)"}</span>
                  <NumberField
                    step="5"
                    value={sbFy}
                    min={0}
                    onChange={setSbFy}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                  <span className="mt-1 block text-[0.65rem] leading-snug text-faint">
                    {sbCode === "BS5950" ? "p_y is the BS 5950 Table 9 design strength for the section thickness." : sbCode === "EC3" ? "f_y is the characteristic yield strength (S275 = 275 MPa)." : "F_y is the specified minimum yield stress (A992 = 345 MPa)."}
                  </span>
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Modulus E (MPa, optional)</span>
                  <NumberField
                    step="1000"
                    value={sbE}
                    min={0}
                    onChange={setSbE}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                  <span className="mt-1 block text-[0.65rem] leading-snug text-faint">
                    Leave 0 for the per-code default: 205000 (BS 5950), 210000 (EC3), 200000 (AISC).
                  </span>
                </label>
                {sbCode === "EC3" && (
                  <>
                    <label className="block">
                      <span className="text-xs font-medium text-faint">Partial factor γ_M0</span>
                      <NumberField
                        step="0.05"
                        value={sbGammaM0}
                        min={0}
                        onChange={setSbGammaM0}
                        className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-medium text-faint">Partial factor γ_M1</span>
                      <NumberField
                        step="0.05"
                        value={sbGammaM1}
                        min={0}
                        onChange={setSbGammaM1}
                        className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                      />
                    </label>
                  </>
                )}
                <label className="block">
                  <span className="text-xs font-medium text-faint">Deflection limit (span / deflection)</span>
                  <NumberField
                    step="10"
                    value={sbDeflLimit}
                    min={0}
                    onChange={setSbDeflLimit}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                  <span className="mt-1 block text-[0.65rem] leading-snug text-faint">
                    360 means L/360. BS 5950 Table 8 suggests L/360 for beams carrying plaster or a brittle
                    finish and L/200 otherwise; EC3 §7.2 and AISC Ch. L leave the limit to the project.
                  </span>
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Effective-length factor L_E / L_b</span>
                  <NumberField
                    step="0.05"
                    value={sbLEFactor}
                    min={0}
                    onChange={setSbLEFactor}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                  <span className="mt-1 block text-[0.65rem] leading-snug text-faint">
                    1.0 is both flanges free to rotate on plan, normal loading (BS 5950 Table 13).
                  </span>
                </label>
              </div>
              <label className="mt-4 flex items-start gap-2.5">
                <input
                  type="checkbox"
                  checked={sbRestrained}
                  onChange={(e) => setSbRestrained(e.target.checked)}
                  className="mt-0.5 h-4 w-4 shrink-0 accent-primary"
                />
                <span>
                  <span className="text-sm font-medium">Compression flange fully restrained</span>
                  <span className="mt-0.5 block text-xs text-muted">
                    The compression flange cannot buckle sideways anywhere along the span (for example a slab
                    cast on top of it) — the LTB check is skipped and M_b,Rd = M_Rd.
                  </span>
                </span>
              </label>
            </div>

            {!inputsValid ? (
              <p className="flex items-start gap-2 text-xs text-danger">
                <Icon name="shield" size={15} className="mt-px shrink-0" />
                Give a positive span, load and steel strength
                {sbSolveFor === "check" ? ", plus the full section (depth, flange/web, area, I, moduli, r_y)" : "."}
              </p>
            ) : (
              <p className="flex items-start gap-2 text-xs text-muted">
                <Icon name="cpu" size={15} className="mt-px shrink-0 text-faint" />
                {sbSolveFor === "design"
                  ? "The required plastic section modulus and second moment of area"
                  : "The section class, the moment and shear capacities, the lateral-torsional buckling resistance and the deflection"}{" "}
                are computed inside the sandboxed engine — not here in the browser. Hot-rolled I-section only;
                no connections, axial load, torsion, web openings or fire design.
              </p>
            )}
          </div>
        )}

        {step === 3 && method === "tension-member" && (
          <div className="space-y-5">
            {/* Design code */}
            <div>
              <p className="mb-1 text-xs font-medium text-faint">Design code</p>
              <p className="mb-2 text-[0.7rem] leading-relaxed text-faint">
                <strong className="font-semibold text-text">EC3</strong> designs to BS EN 1993-1-1 §6.2.3 —
                the smaller of the gross-section plastic resistance (N_pl,Rd = A·f_y/γ_M0) and the net-section
                ultimate resistance (N_u,Rd = 0.9·A_net·f_u/γ_M2), with γ_M0 = 1.0 and γ_M2 = 1.25.{" "}
                <strong className="font-semibold text-text">BS 5950-1</strong> designs to §4.6.1 / cl 3.4.3
                (P_t = p_y·A_e, K_e = 1.2 for S275 / 1.1 for S355, capped at the gross capacity).{" "}
                <strong className="font-semibold text-text">AISC 360</strong> designs to Chapter D (LRFD) —
                yielding 0.90·F_y·A_g against rupture 0.75·F_u·A_e, with U = 1.0 for a plate bolted through its
                full width.
              </p>
              <div className="inline-flex flex-wrap rounded-md border border-border p-0.5 text-xs">
                {(
                  [
                    ["EC3", "EC3 (BS EN 1993-1-1)"],
                    ["BS5950", "BS 5950-1"],
                    ["AISC", "AISC 360"],
                  ] as const
                ).map(([c, label]) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setTnCode(c)}
                    className={`h-7 rounded px-2.5 ${tnCode === c ? "bg-primary text-primary-fg" : "text-muted hover:bg-surface-2"}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Bar */}
            <div>
              <p className="mb-2 text-xs font-medium text-faint">Bar</p>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="text-xs font-medium text-faint">Bar width b (mm)</span>
                  <NumberField
                    step="10"
                    value={tnB}
                    min={0}
                    onChange={setTnB}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Bar thickness t (mm)</span>
                  <NumberField
                    step="1"
                    value={tnT}
                    min={0}
                    onChange={setTnT}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">{tnCode === "AISC" ? "Yield strength F_y (MPa)" : tnCode === "BS5950" ? "Yield strength p_y (MPa)" : "Yield strength f_y (MPa)"}</span>
                  <NumberField
                    step="5"
                    value={tnFy}
                    min={0}
                    onChange={setTnFy}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                  <span className="mt-1 block text-[0.65rem] leading-snug text-faint">
                    S275 = 275 MPa (BS 5950 / EC3); A992 = 345 MPa (AISC).
                  </span>
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">{tnCode === "AISC" ? "Ultimate strength F_u (MPa)" : "Ultimate strength f_u (MPa)"}</span>
                  <NumberField
                    step="5"
                    value={tnFu}
                    min={0}
                    onChange={setTnFu}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                  <span className="mt-1 block text-[0.65rem] leading-snug text-faint">
                    S275 = 430 MPa; the engine refuses f_u below f_y.
                  </span>
                </label>
              </div>
            </div>

            {/* Holes */}
            <div>
              <p className="mb-2 text-xs font-medium text-faint">Bolt holes</p>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="text-xs font-medium text-faint">Holes across the section</span>
                  <NumberField
                    step="1"
                    value={tnHoles}
                    min={0}
                    onChange={setTnHoles}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                  <span className="mt-1 block text-[0.65rem] leading-snug text-faint">
                    Holes in one line across the section at the critical cross-section; 0 = no holes.
                  </span>
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Hole diameter d_0 (mm)</span>
                  <NumberField
                    step="1"
                    value={tnD0}
                    min={0}
                    onChange={setTnD0}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                  <span className="mt-1 block text-[0.65rem] leading-snug text-faint">
                    Required when the bar has holes; ignored for a hole-less bar.
                  </span>
                </label>
              </div>
              <p className="mt-1 text-[0.65rem] leading-snug text-faint">
                Staggered holes (the s²/4g addition to the net width) and block shear tearing are not covered —
                the net area is the straight deduction n·d_0·t.
              </p>
            </div>

            {!inputsValid ? (
              <p className="flex items-start gap-2 text-xs text-danger">
                <Icon name="shield" size={15} className="mt-px shrink-0" />
                Give a positive bar width and thickness, positive yield and ultimate strengths, and a hole
                diameter when the bar has holes.
              </p>
            ) : (
              <p className="flex items-start gap-2 text-xs text-muted">
                <Icon name="cpu" size={15} className="mt-px shrink-0 text-faint" />
                The gross-section yielding and net-section rupture resistances — and which one governs — are
                computed inside the sandboxed engine, not here in the browser. Flat bar with one line of holes
                only; no block shear, staggered holes or combined tension and bending.
              </p>
            )}
          </div>
        )}

        {step === 3 && method === "bolted-connection" && (
          <div className="space-y-5">
            {/* Design code */}
            <div>
              <p className="mb-1 text-xs font-medium text-faint">Design code</p>
              <p className="mb-2 text-[0.7rem] leading-relaxed text-faint">
                <strong className="font-semibold text-text">EC3</strong> designs to BS EN 1993-1-8 §3.6 /
                Table 3.4 — shear F_v,Rd = α_v·f_ub·A_s/γ_M2 (α_v = 0.6 for grades 4.6/5.6/8.8, 0.5 for
                4.8/5.8/6.8/10.9 with the threads in the plane, 0.6 for every grade through the shank) and bearing
                F_b,Rd = k_1·α_b·f_u·d·t/γ_M2, with γ_M2 = 1.25.{" "}
                <strong className="font-semibold text-text">BS 5950-1</strong> designs to §6.3 (P_s = p_s·A_s,
                Table 30 — p_s = 375 N/mm² for grade 8.8 threads-in-plane; P_bs from Table 32, p_bs = 460 N/mm²
                for S275 / 550 for S355).{" "}
                <strong className="font-semibold text-text">AISC 360</strong> designs to Chapter J (LRFD) —
                φR_n = 0.75·F_nv·A_b (Table J3.2) against bearing/tearout min(1.2·L_c·t·F_u, 2.4·d·t·F_u).
              </p>
              <div className="inline-flex flex-wrap rounded-md border border-border p-0.5 text-xs">
                {(
                  [
                    ["EC3", "EC3 (BS EN 1993-1-8)"],
                    ["BS5950", "BS 5950-1"],
                    ["AISC", "AISC 360"],
                  ] as const
                ).map(([c, label]) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setCnCode(c)}
                    className={`h-7 rounded px-2.5 ${cnCode === c ? "bg-primary text-primary-fg" : "text-muted hover:bg-surface-2"}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Bolts */}
            <div>
              <p className="mb-2 text-xs font-medium text-faint">Bolts</p>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="text-xs font-medium text-faint">Number of bolts n</span>
                  <NumberField
                    step="1"
                    value={cnBolts}
                    min={0}
                    onChange={setCnBolts}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <div>
                  <p className="mb-1 text-xs font-medium text-faint">Shear planes per bolt</p>
                  <div className="inline-flex flex-wrap rounded-md border border-border p-0.5 text-xs">
                    {(
                      [
                        [1, "1 — single shear"],
                        [2, "2 — double shear"],
                      ] as const
                    ).map(([p, label]) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => setCnPlanes(p)}
                        className={`h-7 rounded px-2.5 ${cnPlanes === p ? "bg-primary text-primary-fg" : "text-muted hover:bg-surface-2"}`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Bolt diameter d (mm)</span>
                  <NumberField
                    step="1"
                    value={cnD}
                    min={0}
                    onChange={setCnD}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Hole diameter d_0 (mm)</span>
                  <NumberField
                    step="1"
                    value={cnD0}
                    min={0}
                    onChange={setCnD0}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                  <span className="mt-1 block text-[0.65rem] leading-snug text-faint">
                    Must be larger than the bolt diameter.
                  </span>
                </label>
                {cnCode !== "AISC" ? (
                  <>
                    <div>
                      <p className="mb-1 text-xs font-medium text-faint">Bolt grade</p>
                      <div className="inline-flex flex-wrap rounded-md border border-border p-0.5 text-xs">
                        {(["4.6", "4.8", "5.6", "5.8", "6.8", "8.8", "10.9"] as const).map((g) => (
                          <button
                            key={g}
                            type="button"
                            onClick={() => setCnGrade(g)}
                            className={`h-7 rounded px-2.5 ${cnGrade === g ? "bg-primary text-primary-fg" : "text-muted hover:bg-surface-2"}`}
                          >
                            {g}
                          </button>
                        ))}
                      </div>
                      <span className="mt-1 block text-[0.65rem] leading-snug text-faint">
                        α_v = 0.6 for 4.6/5.6/8.8, 0.5 for 4.8/5.8/6.8/10.9 (threads in the plane).
                      </span>
                    </div>
                    <label className="block">
                      <span className="text-xs font-medium text-faint">Bolt ultimate strength f_ub (MPa)</span>
                      <NumberField
                        step="10"
                        value={cnFub}
                        min={0}
                        onChange={setCnFub}
                        className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                      />
                      <span className="mt-1 block text-[0.65rem] leading-snug text-faint">
                        Grade 8.8 = 800 MPa; 10.9 = 1000 MPa.
                      </span>
                    </label>
                    {cnThreadsInPlane && (
                      <label className="block">
                        <span className="text-xs font-medium text-faint">Tensile stress area A_s (mm²)</span>
                        <NumberField
                          step="1"
                          value={cnAs}
                          min={0}
                          onChange={setCnAs}
                          className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                        />
                        <span className="mt-1 block text-[0.65rem] leading-snug text-faint">
                          M20 = 245 mm². Only needed with the threads in the shear plane.
                        </span>
                      </label>
                    )}
                  </>
                ) : (
                  <div>
                    <p className="mb-1 text-xs font-medium text-faint">Bolt type</p>
                    <div className="inline-flex flex-wrap rounded-md border border-border p-0.5 text-xs">
                      {(["A325", "A490"] as const).map((t) => (
                        <button
                          key={t}
                          type="button"
                          onClick={() => setCnBoltType(t)}
                          className={`h-7 rounded px-2.5 ${cnBoltType === t ? "bg-primary text-primary-fg" : "text-muted hover:bg-surface-2"}`}
                        >
                          {t}
                        </button>
                      ))}
                    </div>
                    <span className="mt-1 block text-[0.65rem] leading-snug text-faint">
                      Sets F_nv from Table J3.2 (A325-N 372, A325-X 469, A490-N 469, A490-X 579 MPa).
                    </span>
                  </div>
                )}
              </div>
              <label className="mt-4 flex items-start gap-2.5">
                <input
                  type="checkbox"
                  checked={cnThreadsInPlane}
                  onChange={(e) => setCnThreadsInPlane(e.target.checked)}
                  className="mt-0.5 h-4 w-4 shrink-0 accent-primary"
                />
                <span>
                  <span className="text-sm font-medium">Threads in the shear plane</span>
                  <span className="mt-0.5 block text-xs text-muted">
                    With the threads in the plane the shear acts on the stress area A_s (EC3 / BS 5950) or the
                    N-value of F_nv (AISC); with the threads excluded the shank carries the shear (α_v = 0.6 for
                    every grade under EC3, the X-value under AISC) and no A_s is needed.
                  </span>
                </span>
              </label>
            </div>

            {/* Plate */}
            <div>
              <p className="mb-2 text-xs font-medium text-faint">Plate</p>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="text-xs font-medium text-faint">Plate width b (mm)</span>
                  <NumberField
                    step="10"
                    value={cnB}
                    min={0}
                    onChange={setCnB}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Plate thickness t (mm)</span>
                  <NumberField
                    step="1"
                    value={cnT}
                    min={0}
                    onChange={setCnT}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">{cnCode === "AISC" ? "Plate ultimate strength F_u (MPa)" : "Plate ultimate strength f_u (MPa)"}</span>
                  <NumberField
                    step="5"
                    value={cnFu}
                    min={0}
                    onChange={setCnFu}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                  <span className="mt-1 block text-[0.65rem] leading-snug text-faint">
                    S275 = 430 MPa.
                  </span>
                </label>
                {cnCode === "BS5950" && (
                  <label className="block">
                    <span className="text-xs font-medium text-faint">Plate yield strength p_y (MPa)</span>
                    <NumberField
                      step="5"
                      value={cnPlateFy}
                      min={0}
                      onChange={setCnPlateFy}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                    <span className="mt-1 block text-[0.65rem] leading-snug text-faint">
                      Sets the BS 5950 bearing grade (p_bs = 460 N/mm² for S275 / 550 for S355).
                    </span>
                  </label>
                )}
              </div>
            </div>

            {/* Geometry */}
            <div>
              <p className="mb-2 text-xs font-medium text-faint">Geometry</p>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="text-xs font-medium text-faint">End distance e_1 (mm)</span>
                  <NumberField
                    step="1"
                    value={cnE1}
                    min={0}
                    onChange={setCnE1}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                  <span className="mt-1 block text-[0.65rem] leading-snug text-faint">
                    Must exceed d_0/2 — the bolt must clear the plate end.
                  </span>
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Edge distance e_2 (mm)</span>
                  <NumberField
                    step="1"
                    value={cnE2}
                    min={0}
                    onChange={setCnE2}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                  <span className="mt-1 block text-[0.65rem] leading-snug text-faint">
                    2·e_2 must be less than the plate width — the gauge p_2 = b − 2·e_2 must stay positive.
                  </span>
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Pitch along the load p_1 (mm)</span>
                  <NumberField
                    step="1"
                    value={cnP1}
                    min={0}
                    onChange={setCnP1}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                  <span className="mt-1 block text-[0.65rem] leading-snug text-faint">
                    Must exceed the hole diameter d_0.
                  </span>
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Member tension resistance (kN, optional)</span>
                  <NumberField
                    step="1"
                    value={cnMemberKn}
                    min={0}
                    onChange={setCnMemberKn}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                  <span className="mt-1 block text-[0.65rem] leading-snug text-faint">
                    The connected member&apos;s own design tension resistance, to check whether the connection
                    or the member governs the joint. Clear to skip the member check.
                  </span>
                </label>
              </div>
              <p className="mt-1 text-[0.65rem] leading-snug text-faint">
                One bolt group in single or double shear only. Block shear tearing, slip-critical/preloaded
                bolts, combined shear and tension on a bolt, bolt tension capacity and prying are not covered.
              </p>
            </div>

            {!inputsValid ? (
              <p className="flex items-start gap-2 text-xs text-danger">
                <Icon name="shield" size={15} className="mt-px shrink-0" />
                Give at least one bolt, a hole larger than the bolt, a positive plate and plate strength, and
                geometry that clears the holes (e_1 &gt; d_0/2, 2·e_2 &lt; b, p_1 &gt; d_0) — plus f_ub
                {cnThreadsInPlane ? " and A_s " : " "}outside AISC, and a plate grade on BS 5950.
              </p>
            ) : (
              <p className="flex items-start gap-2 text-xs text-muted">
                <Icon name="cpu" size={15} className="mt-px shrink-0 text-faint" />
                The per-bolt shear and bearing resistances, the group resistance and the member check are
                computed inside the sandboxed engine, not here in the browser. One bolt group only; no block
                shear, slip-critical bolts, combined shear and tension, or bolt tension.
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
                  <NumberField
                    step="10"
                    value={rsBw}
                    min={0}
                    onChange={setRsBw}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Effective depth d (mm)</span>
                  <NumberField
                    step="10"
                    value={rsD}
                    min={0}
                    onChange={setRsD}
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
                    <NumberField
                      step="10"
                      value={rsVEd}
                      min={0}
                      onChange={setRsVEd}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                  </label>
                </div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block">
                    <span className="text-xs font-medium text-faint">Link area A_sw (mm², per set)</span>
                    <NumberField
                      step="10"
                      value={rsAsw}
                      min={0}
                      onChange={setRsAsw}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                    <span className="mt-1 block text-[0.65rem] leading-snug text-faint">Two legs of an 8 mm link ≈ 100 mm²; of a 10 mm link ≈ 157 mm².</span>
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium text-faint">Link spacing s (mm)</span>
                    <NumberField
                      step="25"
                      value={rsS}
                      min={0}
                      onChange={setRsS}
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
                  <NumberField
                    step="1"
                    value={rsFck}
                    min={0}
                    onChange={setRsFck}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">{rsCode === "ACI" ? "Stirrup yield f_yt (MPa)" : rsCode === "BS8110" ? "Link yield f_yv (MPa)" : "Link yield f_ywk (MPa)"}</span>
                  <NumberField
                    step="10"
                    value={rsFywk}
                    min={0}
                    onChange={setRsFywk}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                {(rsCode === "EC2" || rsCode === "BS8110") && (
                  <label className="block">
                    <span className="text-xs font-medium text-faint">
                      {rsCode === "BS8110" ? "Longitudinal steel A_sl (mm², required)" : "Longitudinal steel A_sl (mm², optional)"}
                    </span>
                    <NumberField
                      step="10"
                      value={rsAsl}
                      min={0}
                      onChange={setRsAsl}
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
                    <NumberField
                      step="0.05"
                      value={rsAlphaCc == null ? null : healAlphaCc(rsAlphaCc)}
                      min={0}
                      max={1}
                      onChange={(v) => setRsAlphaCc(v == null ? null : healAlphaCc(v))}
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
                  <NumberField
                    step="1"
                    value={colE}
                    min={0}
                    onChange={setColE}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                {colShape === "custom" && (
                  <>
                    <label className="block">
                      <span className="text-xs font-medium text-faint">Second moment of area I (mm⁴)</span>
                      <NumberField
                        step="1000"
                        value={colI}
                        min={0}
                        onChange={setColI}
                        className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-medium text-faint">Cross-sectional area A (mm²)</span>
                      <NumberField
                        step="100"
                        value={colA}
                        min={0}
                        onChange={setColA}
                        className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                      />
                    </label>
                  </>
                )}
                {colShape === "rectangular" && (
                  <>
                    <label className="block">
                      <span className="text-xs font-medium text-faint">Width b (mm)</span>
                      <NumberField
                        step="5"
                        value={colB}
                        min={0}
                        onChange={setColB}
                        className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-medium text-faint">Depth h (mm)</span>
                      <NumberField
                        step="5"
                        value={colH}
                        min={0}
                        onChange={setColH}
                        className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                      />
                    </label>
                  </>
                )}
                {colShape === "solid_circular" && (
                  <label className="block">
                    <span className="text-xs font-medium text-faint">Diameter D (mm)</span>
                    <NumberField
                      step="1"
                      value={colD}
                      min={0}
                      onChange={setColD}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                  </label>
                )}
                {colShape === "hollow_circular" && (
                  <>
                    <label className="block">
                      <span className="text-xs font-medium text-faint">Outer diameter D (mm)</span>
                      <NumberField
                        step="1"
                        value={colD}
                        min={0}
                        onChange={setColD}
                        className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-medium text-faint">Wall thickness t (mm)</span>
                      <NumberField
                        step="0.5"
                        value={colT}
                        min={0}
                        onChange={setColT}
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
                      <NumberField
                        step="100"
                        value={colL}
                        min={0}
                        onChange={setColL}
                        className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-medium text-faint">Applied axial load N_Ed (kN, optional)</span>
                      <NumberField
                        step="10"
                        value={colAxial}
                        min={0}
                        onChange={setColAxial}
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
                    <NumberField
                      step="10"
                      value={colTarget}
                      min={0}
                      onChange={setColTarget}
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
                  <NumberField
                    step="5"
                    value={colYield}
                    min={0}
                    onChange={setColYield}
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
                    <NumberField
                      step="0.05"
                      value={colGammaM1}
                      min={0}
                      onChange={setColGammaM1}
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
                        <NumberField
                          step="1"
                          value={c.value}
                          onChange={(v) =>
                            setLcCases((prev) =>
                              prev.map((p, k) => (k === i ? { ...p, value: v, linkLabel: undefined } : p)),
                            )}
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
                      <NumberField
                        step="5"
                        value={rcolB}
                        min={0}
                        onChange={setRcolB}
                        className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-medium text-faint">Depth h (mm)</span>
                      <NumberField
                        step="5"
                        value={rcolH}
                        min={0}
                        onChange={setRcolH}
                        className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-medium text-faint">Tension-face steel A_s1 (mm²)</span>
                      <NumberField
                        step="50"
                        value={rcolAs1}
                        min={0}
                        onChange={setRcolAs1}
                        className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-medium text-faint">Compression-face steel A_s2 (mm²)</span>
                      <NumberField
                        step="50"
                        value={rcolAs2}
                        min={0}
                        onChange={setRcolAs2}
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
                      <NumberField
                        step="5"
                        value={rcolD}
                        min={0}
                        onChange={setRcolD}
                        className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-medium text-faint">Number of bars on the ring</span>
                      <NumberField
                        step="1"
                        value={rcolNBars}
                        min={4}
                        onChange={setRcolNBars}
                        className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                      />
                      <span className="mt-1 block text-[0.7rem] leading-relaxed text-faint">
                        At least 4, spaced equally around the perimeter.
                      </span>
                    </label>
                    <label className="block">
                      <span className="text-xs font-medium text-faint">Total steel area A_s,tot (mm²)</span>
                      <NumberField
                        step="50"
                        value={rcolAsTotal}
                        min={0}
                        onChange={setRcolAsTotal}
                        className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                      />
                    </label>
                  </>
                )}
                <label className="block">
                  <span className="text-xs font-medium text-faint">Cover to bar centre (mm)</span>
                  <NumberField
                    step="5"
                    value={rcolCover}
                    min={0}
                    onChange={setRcolCover}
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
                  <NumberField
                    step="1"
                    value={rcolFck}
                    min={0}
                    onChange={setRcolFck}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">
                    {rcolCode === "ACI" || rcolCode === "BS8110" ? "Steel yield f_y (MPa)" : "Steel yield f_yk (MPa)"}
                  </span>
                  <NumberField
                    step="10"
                    value={rcolFyk}
                    min={0}
                    onChange={setRcolFyk}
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
                  <NumberField
                    step="10"
                    value={rcolNEd}
                    onChange={setRcolNEd}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                {rcolSolveFor === "check" && (
                  <label className="block">
                    <span className="text-xs font-medium text-faint">Moment demand M_Ed (kN·m)</span>
                    <NumberField
                      step="10"
                      value={rcolMEd}
                      min={0}
                      onChange={setRcolMEd}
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
                  <NumberField
                    step="10"
                    value={rcSecB}
                    min={0}
                    onChange={setRcSecB}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Overall depth h (mm)</span>
                  <NumberField
                    step="10"
                    value={rcSecH}
                    min={0}
                    onChange={setRcSecH}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Effective depth d (mm)</span>
                  <NumberField
                    step="10"
                    value={rcSecD}
                    min={0}
                    onChange={setRcSecD}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                  <span className="mt-1 block text-[0.7rem] leading-relaxed text-faint">
                    Depth to the tension-steel centroid — must be less than h.
                  </span>
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Cover to bar centroid (mm)</span>
                  <NumberField
                    step="5"
                    value={rcSecCover}
                    min={0}
                    onChange={setRcSecCover}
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
                  <NumberField
                    step="10"
                    value={rcSecAs}
                    min={0}
                    onChange={setRcSecAs}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Compression steel A_s′ (mm², 0 = singly reinforced)</span>
                  <NumberField
                    step="10"
                    value={rcSecAs2}
                    min={0}
                    onChange={setRcSecAs2}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                  <span className="mt-1 block text-[0.7rem] leading-relaxed text-faint">
                    When given, must be less than A_s — the flexure part needs tension steel to exceed compression
                    steel.
                  </span>
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Link area per set A_sw (mm², all legs)</span>
                  <NumberField
                    step="1"
                    value={rcSecAsw}
                    min={0}
                    onChange={setRcSecAsw}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                  <span className="mt-1 block text-[0.7rem] leading-relaxed text-faint">
                    Required: the shear part cannot run in capacity mode without links (e.g. 2-leg R10 = 157 mm²).
                  </span>
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Link spacing s (mm)</span>
                  <NumberField
                    step="5"
                    value={rcSecS}
                    min={0}
                    onChange={setRcSecS}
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
                  <NumberField
                    step="5"
                    value={rcSecFck}
                    min={0}
                    onChange={setRcSecFck}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">
                    Steel yield {rcSecCode === "ACI" || rcSecCode === "BS8110" ? "f_y" : "f_yk"} (MPa)
                  </span>
                  <NumberField
                    step="5"
                    value={rcSecFyk}
                    min={0}
                    onChange={setRcSecFyk}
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
                  <NumberField
                    step="10"
                    value={rcSecNEd}
                    onChange={setRcSecNEd}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Moment M_Ed (kN·m)</span>
                  <NumberField
                    step="10"
                    value={rcSecMEd}
                    min={0}
                    onChange={setRcSecMEd}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Shear V_Ed (kN)</span>
                  <NumberField
                    step="10"
                    value={rcSecVEd}
                    min={0}
                    onChange={setRcSecVEd}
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
                      <NumberField
                        step="0.1"
                        value={bcB}
                        min={0}
                        onChange={setBcB}
                        className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                      />
                    </label>
                    {bcShape === "rectangular" && (
                      <label className="block">
                        <span className="text-xs font-medium text-faint">Length L (m)</span>
                        <NumberField
                          step="0.1"
                          value={bcL}
                          min={0}
                          onChange={setBcL}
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
                      <NumberField
                        step="10"
                        value={bcQ}
                        min={0}
                        onChange={setBcQ}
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
                      <NumberField
                        step="10"
                        value={bcQ}
                        min={0}
                        onChange={setBcQ}
                        className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                      />
                    </label>
                    {bcShape === "rectangular" && (
                      <label className="block">
                        <span className="text-xs font-medium text-faint">Aspect ratio L/B</span>
                        <NumberField
                          step="0.1"
                          value={bcLBRatio}
                          min={1}
                          onChange={setBcLBRatio}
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
                  <NumberField
                    step="0.1"
                    value={bcDf}
                    min={0}
                    onChange={setBcDf}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                  <span className="mt-1 block text-[0.7rem] leading-relaxed text-faint">
                    Base below ground level; sets the surcharge q = γ·D_f.
                  </span>
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Unit weight γ (kN/m³)</span>
                  <NumberField
                    step="0.5"
                    value={bcGamma}
                    min={0}
                    onChange={setBcGamma}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">
                    {bcDrainage === "undrained" ? "Undrained strength c_u (kPa)" : "Cohesion c′ (kPa)"}
                  </span>
                  <NumberField
                    step="5"
                    value={bcC}
                    min={0}
                    onChange={setBcC}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                {bcDrainage !== "undrained" && (
                  <label className="block">
                    <span className="text-xs font-medium text-faint">Friction angle φ′ (°)</span>
                    <NumberField
                      step="1"
                      value={bcPhi}
                      min={0}
                      max={50}
                      onChange={setBcPhi}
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
                  <NumberField
                    step="0.5"
                    value={bcWaterTableDepth}
                    onChange={setBcWaterTableDepth}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                {isNonNeg(bcWaterTableDepth) && (
                  <label className="block">
                    <span className="text-xs font-medium text-faint">Saturated unit weight γ_sat (kN/m³)</span>
                    <NumberField
                      step="0.5"
                      value={bcGammaSat}
                      min={0}
                      onChange={setBcGammaSat}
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
                      <NumberField
                        step="0.05"
                        value={bcGammaPhi}
                        min={1}
                        onChange={setBcGammaPhi}
                        className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-medium text-faint">γ_c (on c′)</span>
                      <NumberField
                        step="0.05"
                        value={bcGammaC}
                        min={1}
                        onChange={setBcGammaC}
                        className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-medium text-faint">γ_cu (on c_u)</span>
                      <NumberField
                        step="0.05"
                        value={bcGammaCu}
                        min={1}
                        onChange={setBcGammaCu}
                        className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                      />
                    </label>
                  </>
                ) : (
                  <label className="block">
                    <span className="text-xs font-medium text-faint">Factor of safety</span>
                    <NumberField
                      step="0.5"
                      value={bcFS}
                      min={1}
                      onChange={setBcFS}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                  </label>
                )}
                <label className="block">
                  <span className="text-xs font-medium text-faint">Load inclination α (°), optional</span>
                  <NumberField
                    step="1"
                    value={bcAlpha}
                    min={0}
                    max={89}
                    onChange={setBcAlpha}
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

        {step === 3 && method === "pile-capacity" && (
          <div className="space-y-5">
            {/* Design code */}
            <div>
              <p className="mb-1 text-xs font-medium text-faint">Design code</p>
              <p className="mb-2 text-[0.7rem] leading-relaxed text-faint">
                <strong className="font-semibold text-text">BS 8004</strong> (Nigeria) — the geotechnical capacity with a
                global factor of safety, and BS 8110-1 §3.11 for the pile-cap check.{" "}
                <strong className="font-semibold text-text">Eurocode 7</strong> — partial factors on the ground strength
                (γ_cu, γ_φ), a correlation factor ξ and a total resistance factor γ_t (EC7 §7), and EC2 §6.4 for the
                cap.{" "}
                <strong className="font-semibold text-text">ACI 318</strong> — a global factor of safety on the α/β static
                capacity, and ACI 318 Ch. 13 for the cap.
              </p>
              <div className="inline-flex flex-wrap rounded-md border border-border p-0.5 text-xs">
                {(
                  [
                    ["BS8004", "BS 8004"],
                    ["EC7", "Eurocode 7"],
                    ["ACI", "ACI 318"],
                  ] as const
                ).map(([c, label]) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setPcCode(c)}
                    className={`h-7 rounded px-2.5 ${pcCode === c ? "bg-primary text-primary-fg" : "text-muted hover:bg-surface-2"}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Solve for */}
            <div>
              <p className="mb-1 text-xs font-medium text-faint">Solve for</p>
              <div className="inline-flex flex-wrap rounded-md border border-border p-0.5 text-xs">
                {(
                  [
                    ["capacity", "Capacity of a given pile"],
                    ["pile_length", "Least pile length for a load"],
                  ] as const
                ).map(([s, label]) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setPcSolveFor(s)}
                    className={`h-7 rounded px-2.5 ${pcSolveFor === s ? "bg-primary text-primary-fg" : "text-muted hover:bg-surface-2"}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Soil model */}
            <div>
              <p className="mb-1 text-xs font-medium text-faint">Soil model</p>
              <p className="mb-2 text-[0.7rem] leading-relaxed text-faint">
                <strong className="font-semibold text-text">Undrained clay</strong> uses the α-method: shaft friction f_s
                = α·c_u and end pressure q_b = N_c·c_u.{" "}
                <strong className="font-semibold text-text">Drained sand</strong> uses the β-method: f_s = β·σ′_v and
                q_b = N_q·σ′_v at the base.
              </p>
              <div className="inline-flex flex-wrap rounded-md border border-border p-0.5 text-xs">
                {(
                  [
                    ["clay", "Undrained clay (α-method)"],
                    ["sand", "Drained sand (β-method)"],
                  ] as const
                ).map(([s, label]) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setPcSoil(s)}
                    className={`h-7 rounded px-2.5 ${pcSoil === s ? "bg-primary text-primary-fg" : "text-muted hover:bg-surface-2"}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Pile geometry */}
            <div>
              <p className="mb-2 text-xs font-medium text-faint">Pile geometry and load</p>
              <div className="grid gap-4 sm:grid-cols-3">
                <label className="block">
                  <span className="text-xs font-medium text-faint">Pile diameter D (m)</span>
                  <NumberField
                    step="0.1"
                    value={pcD}
                    min={0}
                    onChange={setPcD}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                {pcSolveFor === "capacity" && (
                  <label className="block">
                    <span className="text-xs font-medium text-faint">Pile length L (m)</span>
                    <NumberField
                      step="1"
                      value={pcL}
                      min={0}
                      onChange={setPcL}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                  </label>
                )}
                <label className="block">
                  <span className="text-xs font-medium text-faint">
                    Applied axial load Q (kN{pcSolveFor === "capacity" ? ", optional" : ""})
                  </span>
                  <NumberField
                    step="10"
                    value={pcQ}
                    min={0}
                    onChange={setPcQ}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                  <span className="mt-1 block text-[0.65rem] leading-snug text-faint">
                    {pcSolveFor === "capacity"
                      ? "Leave 0 to report the capacity only; give Q to report utilisation too."
                      : "The load the pile must carry — the length is solved for it."}
                  </span>
                </label>
              </div>
            </div>

            {/* Soil parameters */}
            <div>
              <p className="mb-2 text-xs font-medium text-faint">Soil parameters</p>
              {pcSoil === "clay" ? (
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block">
                    <span className="text-xs font-medium text-faint">Undrained strength c_u, shaft average (kPa)</span>
                    <NumberField
                      step="5"
                      value={pcCu}
                      min={0}
                      onChange={setPcCu}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium text-faint">Undrained strength c_u at the base (kPa)</span>
                    <NumberField
                      step="5"
                      value={pcCuBase}
                      min={0}
                      onChange={setPcCuBase}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                    <span className="mt-1 block text-[0.65rem] leading-snug text-faint">
                      Defaults to the shaft value when left at 0.
                    </span>
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium text-faint">Adhesion factor α</span>
                    <NumberField
                      step="0.05"
                      value={pcAlpha}
                      min={0}
                      onChange={setPcAlpha}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                    <span className="mt-1 block text-[0.65rem] leading-snug text-faint">
                      0.7 is the bored-pile value for stiff clay; driven piles take a higher α.
                    </span>
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium text-faint">End-bearing factor N_c</span>
                    <NumberField
                      step="1"
                      value={pcNc}
                      min={0}
                      onChange={setPcNc}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                    <span className="mt-1 block text-[0.65rem] leading-snug text-faint">9 for a deep pile base.</span>
                  </label>
                </div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-3">
                  <label className="block">
                    <span className="text-xs font-medium text-faint">Friction angle φ′ (°)</span>
                    <NumberField
                      step="1"
                      value={pcPhi}
                      min={0}
                      onChange={setPcPhi}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium text-faint">Effective unit weight γ′ (kN/m³)</span>
                    <NumberField
                      step="1"
                      value={pcGammaEff}
                      min={0}
                      onChange={setPcGammaEff}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium text-faint">Shaft coefficient β (optional)</span>
                    <NumberField
                      step="0.05"
                      value={pcBeta}
                      min={0}
                      onChange={setPcBeta}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                    <span className="mt-1 block text-[0.65rem] leading-snug text-faint">
                      Leave 0 for Burland&apos;s β = (1 − sinφ′)·tanφ′.
                    </span>
                  </label>
                </div>
              )}
            </div>

            {/* Safety */}
            <div>
              <p className="mb-2 text-xs font-medium text-faint">Safety</p>
              {pcCode === "EC7" ? (
                <div className="grid gap-4 sm:grid-cols-4">
                  <label className="block">
                    <span className="text-xs font-medium text-faint">γ_cu on c_u</span>
                    <NumberField
                      step="0.05"
                      value={pcGammaCu}
                      min={1}
                      onChange={setPcGammaCu}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium text-faint">γ_φ on tanφ′</span>
                    <NumberField
                      step="0.05"
                      value={pcGammaPhi}
                      min={1}
                      onChange={setPcGammaPhi}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium text-faint">Correlation factor ξ</span>
                    <NumberField
                      step="0.05"
                      value={pcXi}
                      min={1}
                      onChange={setPcXi}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium text-faint">Total resistance factor γ_t</span>
                    <NumberField
                      step="0.05"
                      value={pcGammaT}
                      min={1}
                      onChange={setPcGammaT}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                  </label>
                </div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-3">
                  <label className="block">
                    <span className="text-xs font-medium text-faint">Global factor of safety FS</span>
                    <NumberField
                      step="0.1"
                      value={pcFS}
                      min={1}
                      onChange={setPcFS}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                    <span className="mt-1 block text-[0.65rem] leading-snug text-faint">
                      Q_allow = Q_ult / FS. 2.5 is the usual value for a single pile.
                    </span>
                  </label>
                </div>
              )}
            </div>

            {/* Pile cap — optional check */}
            <div>
              <p className="mb-2 text-xs font-medium text-faint">Pile cap — optional check</p>
              <p className="mb-2 text-[0.7rem] leading-relaxed text-faint">
                Leave every cap field at 0 to skip the cap check. Fill them all to check a cap as a pad on piles: bending
                at the column face, one-way shear, punching around the column and shear at the column face, on a square
                pile grid centred on the column. The cap needs the applied load Q above.
              </p>
              <div className="grid gap-4 sm:grid-cols-3">
                <label className="block">
                  <span className="text-xs font-medium text-faint">Cap width B (mm)</span>
                  <NumberField
                    step="10"
                    value={pcCapB}
                    min={0}
                    onChange={setPcCapB}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Cap length L (mm, optional)</span>
                  <NumberField
                    step="10"
                    value={pcCapL}
                    min={0}
                    onChange={setPcCapL}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                  <span className="mt-1 block text-[0.65rem] leading-snug text-faint">Square cap when left blank.</span>
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Column width b_c (mm)</span>
                  <NumberField
                    step="10"
                    value={pcCapBc}
                    min={0}
                    onChange={setPcCapBc}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Column depth h_c (mm, optional)</span>
                  <NumberField
                    step="10"
                    value={pcCapHc}
                    min={0}
                    onChange={setPcCapHc}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                  <span className="mt-1 block text-[0.65rem] leading-snug text-faint">Square column when left blank.</span>
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Effective depth d (mm)</span>
                  <NumberField
                    step="10"
                    value={pcCapD}
                    min={0}
                    onChange={setPcCapD}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Overall depth h (mm, optional)</span>
                  <NumberField
                    step="10"
                    value={pcCapH}
                    min={0}
                    onChange={setPcCapH}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                  <span className="mt-1 block text-[0.65rem] leading-snug text-faint">
                    Enables the gross-area minimum steel; leave blank to skip it.
                  </span>
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Concrete strength f_ck / f_cu / f′_c (MPa)</span>
                  <NumberField
                    step="1"
                    value={pcCapFck}
                    min={0}
                    onChange={setPcCapFck}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Steel yield f_y / f_yk (MPa)</span>
                  <NumberField
                    step="10"
                    value={pcCapFyk}
                    min={0}
                    onChange={setPcCapFyk}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Provided bottom steel A_s,prov (mm², B-direction)</span>
                  <NumberField
                    step="100"
                    value={pcCapAsProv}
                    min={0}
                    onChange={setPcCapAsProv}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Provided bottom steel A_s,prov (mm², L-direction)</span>
                  <NumberField
                    step="100"
                    value={pcCapAsProvL}
                    min={0}
                    onChange={setPcCapAsProvL}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                  <span className="mt-1 block text-[0.65rem] leading-snug text-faint">
                    Same as the B-direction when left blank.
                  </span>
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Pile spacing s (mm, centre to centre)</span>
                  <NumberField
                    step="10"
                    value={pcCapSpacing}
                    min={0}
                    onChange={setPcCapSpacing}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
              </div>
              <div className="mt-4">
                <p className="mb-1 text-xs font-medium text-faint">Piles under the cap (square grid)</p>
                <div className="inline-flex flex-wrap rounded-md border border-border p-0.5 text-xs">
                  {([1, 4, 9, 16, 25] as const).map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setPcCapNPiles(n)}
                      className={`h-7 rounded px-2.5 ${pcCapNPiles === n ? "bg-primary text-primary-fg" : "text-muted hover:bg-surface-2"}`}
                    >
                      {n === 1 ? "1 pile" : `${n} piles`}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {!inputsValid ? (
              <p className="flex items-start gap-2 text-xs text-danger">
                <Icon name="shield" size={15} className="mt-px shrink-0" />
                Give a positive pile diameter D and a strength meaningful for the soil (c_u &gt; 0 for clay; φ′ and γ′
                &gt; 0 for sand), plus{" "}
                {pcSolveFor === "capacity" ? "the pile length L." : "the required load Q."} If any pile-cap field is
                filled, fill them all (cap size, column, depth, steel, pile grid and spacing) and give the applied load
                Q.
              </p>
            ) : (
              <p className="flex items-start gap-2 text-xs text-muted">
                <Icon name="cpu" size={15} className="mt-px shrink-0 text-faint" />
                {pcSolveFor === "capacity"
                  ? `The shaft and end-bearing resistances, the ultimate and ${pcCode === "EC7" ? "design" : "allowable"} capacities and the utilisation against the applied load`
                  : `The least pile length that carries the load, with the shaft and end-bearing resistances and the capacity at that length`}
                {isPos(pcCapB) ? ", plus the pile-cap bending, shear and punching checks" : ""} — all computed inside
                the sandboxed engine, not here in the browser.
              </p>
            )}
          </div>
        )}

        {step === 3 && method === "phase-relationships" && (
          <div className="space-y-5">
            {/* Soil */}
            <div>
              <p className="mb-2 text-xs font-medium text-faint">Soil</p>
              <p className="mb-3 text-[0.7rem] leading-relaxed text-faint">
                One soil, four numbers from the mass–volume phase diagram. The void ratio sets how open the
                structure is, the water content and specific gravity set how much of the voids hold water, and
                the unit weight of water (9.81 kN/m³ for fresh water) scales both unit weights. A degree of
                saturation above 100% means the voids cannot hold that much water — the engine reports it as
                an anomaly, with the inputs flagged inconsistent, rather than silently correcting it.
              </p>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="text-xs font-medium text-faint">Void ratio e</span>
                  <NumberField
                    step="0.05"
                    min={0}
                    value={phE}
                    onChange={setPhE}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Water content w (%)</span>
                  <NumberField
                    step="1"
                    min={0}
                    value={phW}
                    onChange={setPhW}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Specific gravity of solids G_s</span>
                  <NumberField
                    step="0.05"
                    min={0}
                    value={phGs}
                    onChange={setPhGs}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Unit weight of water γ_w (kN/m³)</span>
                  <NumberField
                    step="0.01"
                    min={0}
                    value={phGammaW}
                    onChange={setPhGammaW}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
              </div>
            </div>

            {!inputsValid ? (
              <p className="flex items-start gap-2 text-xs text-danger">
                <Icon name="shield" size={15} className="mt-px shrink-0" />
                Enter a positive void ratio, specific gravity and unit weight of water, and a water content of
                0% or more (0% is a dry soil).
              </p>
            ) : (
              <p className="flex items-start gap-2 text-xs text-muted">
                <Icon name="cpu" size={15} className="mt-px shrink-0 text-faint" />
                The porosity, degree of saturation and both unit weights are computed inside the sandboxed
                engine, not here in the browser.
              </p>
            )}
          </div>
        )}

        {step === 3 && method === "pile-group" && (
          <div className="space-y-5">
            {/* Group */}
            <div>
              <p className="mb-2 text-xs font-medium text-faint">Group</p>
              <p className="mb-3 text-[0.7rem] leading-relaxed text-faint">
                The piles in a rectangular grid, centre to centre. The block the group can drag down with it
                is one spacing wider than the outer piles each way — block width (cols − 1) × spacing +
                diameter, block length (rows − 1) × spacing + diameter. Spacing 3D is the usual minimum:
                closer piles overlap their stress bulbs and lose efficiency.
              </p>
              <div className="grid gap-4 sm:grid-cols-3">
                <label className="block">
                  <span className="text-xs font-medium text-faint">Rows (piles along one side)</span>
                  <NumberField
                    step="1"
                    min={1}
                    value={pgRows}
                    onChange={setPgRows}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Columns (piles along the other side)</span>
                  <NumberField
                    step="1"
                    min={1}
                    value={pgCols}
                    onChange={setPgCols}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Pile spacing s (m)</span>
                  <NumberField
                    step="0.1"
                    min={0}
                    value={pgSpacing}
                    onChange={setPgSpacing}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
              </div>
            </div>

            {/* Single pile & soil */}
            <div>
              <p className="mb-2 text-xs font-medium text-faint">Single pile &amp; soil</p>
              <p className="mb-3 text-[0.7rem] leading-relaxed text-faint">
                The single-pile capacity and the unit resistances are GIVEN from the single-pile calculation —
                this check compares the group modes, it does not re-derive them from c_u. The group capacity
                is the smaller of the individual sum (n × Q_u) and the block (perimeter × length × f_s, plus
                block area × q_b). No factor of safety is applied: Q_u,group is the ultimate group capacity,
                divide by the project FS for the allowable.
              </p>
              <div className="grid gap-4 sm:grid-cols-3">
                <label className="block">
                  <span className="text-xs font-medium text-faint">Pile diameter D (m)</span>
                  <NumberField
                    step="0.05"
                    min={0}
                    value={pgDiameter}
                    onChange={setPgDiameter}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Pile length L (m)</span>
                  <NumberField
                    step="0.5"
                    min={0}
                    value={pgLength}
                    onChange={setPgLength}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Single-pile capacity Q_u (kN, given)</span>
                  <NumberField
                    step="10"
                    min={0}
                    value={pgSingleQu}
                    onChange={setPgSingleQu}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Unit shaft friction f_s (kPa, given)</span>
                  <NumberField
                    step="1"
                    min={0}
                    value={pgFs}
                    onChange={setPgFs}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">End-bearing pressure q_b (kPa, given)</span>
                  <NumberField
                    step="10"
                    min={0}
                    value={pgQb}
                    onChange={setPgQb}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
              </div>
            </div>

            {!inputsValid ? (
              <p className="flex items-start gap-2 text-xs text-danger">
                <Icon name="shield" size={15} className="mt-px shrink-0" />
                Enter whole rows and columns of 1 or more, a positive spacing, diameter, length and
                single-pile capacity, and unit resistances of 0 or more.
              </p>
            ) : (
              <p className="flex items-start gap-2 text-xs text-muted">
                <Icon name="cpu" size={15} className="mt-px shrink-0 text-faint" />
                The individual sum, the block shaft and base resistances and the governing group capacity are
                computed inside the sandboxed engine, not here in the browser.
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
                  <NumberField
                    step="0.5"
                    value={lepH}
                    min={0}
                    onChange={setLepH}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Backfill unit weight γ (kN/m³)</span>
                  <NumberField
                    step="0.5"
                    value={lepGamma}
                    min={0}
                    onChange={setLepGamma}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                {(lepCondition !== "at_rest" || numLte(lepK0, 0)) && (
                  <label className="block">
                    <span className="text-xs font-medium text-faint">Friction angle φ′ (°)</span>
                    <NumberField
                      step="1"
                      value={lepPhi}
                      min={0}
                      max={50}
                      onChange={setLepPhi}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                  </label>
                )}
                <label className="block">
                  <span className="text-xs font-medium text-faint">Cohesion c′ (kPa)</span>
                  <NumberField
                    step="5"
                    value={lepC}
                    min={0}
                    onChange={setLepC}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                  <span className="mt-1 block text-[0.7rem] leading-relaxed text-faint">
                    A cohesive active backfill opens a tension crack over the top z_c = 2c/(γ√K_a).
                  </span>
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Backfill slope β (°)</span>
                  <NumberField
                    step="1"
                    value={lepBeta}
                    min={0}
                    max={isPos(lepPhi) ? lepPhi : 45}
                    onChange={setLepBeta}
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
                    <NumberField
                      step="0.05"
                      value={lepK0}
                      min={0}
                      onChange={setLepK0}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium text-faint">Over-consolidation ratio OCR</span>
                    <NumberField
                      step="0.5"
                      value={lepOCR}
                      min={1}
                      onChange={setLepOCR}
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
                    <NumberField
                      step="1"
                      value={lepDelta}
                      min={0}
                      max={isPos(lepPhi) ? lepPhi : 45}
                      onChange={setLepDelta}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium text-faint">Back-face batter θ (°)</span>
                    <NumberField
                      step="1"
                      value={lepWallBatter}
                      onChange={setLepWallBatter}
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
                  <NumberField
                    step="5"
                    value={lepSurcharge}
                    min={0}
                    onChange={setLepSurcharge}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Water-table depth d_w (m); &lt; 0 = deep</span>
                  <NumberField
                    step="0.5"
                    value={lepWaterTableDepth}
                    onChange={setLepWaterTableDepth}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                {isNonNeg(lepWaterTableDepth) && (
                  <label className="block">
                    <span className="text-xs font-medium text-faint">Saturated unit weight γ_sat (kN/m³)</span>
                    <NumberField
                      step="0.5"
                      value={lepGammaSat}
                      min={0}
                      onChange={setLepGammaSat}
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
                    <NumberField
                      step="0.1"
                      value={lepBaseWidth}
                      min={0}
                      onChange={setLepBaseWidth}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium text-faint">Wall unit weight γ_wall (kN/m³)</span>
                    <NumberField
                      step="0.5"
                      value={lepWallUnitWeight}
                      min={0}
                      onChange={setLepWallUnitWeight}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium text-faint">Base friction δ_b (°); &lt; 0 = use φ′</span>
                    <NumberField
                      step="1"
                      value={lepBaseFriction}
                      onChange={setLepBaseFriction}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium text-faint">Base adhesion c_b (kPa)</span>
                    <NumberField
                      step="5"
                      value={lepBaseAdhesion}
                      min={0}
                      onChange={setLepBaseAdhesion}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium text-faint">Toe embedment D_p (m)</span>
                    <NumberField
                      step="0.1"
                      value={lepPassiveToeDepth}
                      min={0}
                      onChange={setLepPassiveToeDepth}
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
                  <NumberField
                    step="1"
                    value={ssSlopeAngleDeg}
                    min={0}
                    max={89}
                    onChange={setSsSlopeAngleDeg}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Unit weight γ (kN/m³)</span>
                  <NumberField
                    step="0.5"
                    value={ssGamma}
                    min={0}
                    onChange={setSsGamma}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Friction angle φ′ (°)</span>
                  <NumberField
                    step="1"
                    value={ssPhi}
                    min={0}
                    max={50}
                    onChange={setSsPhi}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Cohesion c′ (kPa)</span>
                  <NumberField
                    step="5"
                    value={ssC}
                    min={0}
                    onChange={setSsC}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                  <span className="mt-1 block text-[0.7rem] leading-relaxed text-faint">
                    0 for a cohesionless sand; a slope needs φ′ &gt; 0 and/or c′ &gt; 0.
                  </span>
                </label>
                {ssMethod === "infinite" ? (
                  <label className="block">
                    <span className="text-xs font-medium text-faint">Slip depth z (m)</span>
                    <NumberField
                      step="0.5"
                      value={ssZ}
                      min={0}
                      onChange={setSsZ}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                    <span className="mt-1 block text-[0.7rem] leading-relaxed text-faint">
                      Depth to the slip plane below the surface (often a soil/rock interface).
                    </span>
                  </label>
                ) : (
                  <label className="block">
                    <span className="text-xs font-medium text-faint">Slope height H (m)</span>
                    <NumberField
                      step="0.5"
                      value={ssH}
                      min={0}
                      onChange={setSsH}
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
                    <NumberField
                      step="0.5"
                      value={ssCircleX}
                      onChange={setSsCircleX}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium text-faint">Centre y (m)</span>
                    <NumberField
                      step="0.5"
                      value={ssCircleY}
                      onChange={setSsCircleY}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium text-faint">Radius R (m)</span>
                    <NumberField
                      step="0.5"
                      value={ssCircleR}
                      min={0}
                      onChange={setSsCircleR}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium text-faint">Number of slices</span>
                    <NumberField
                      step="1"
                      value={ssNSlices}
                      min={4}
                      onChange={setSsNSlices}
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
                  <NumberField
                    step="0.05"
                    value={ssRu}
                    min={0}
                    max={1}
                    onChange={setSsRu}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Surcharge q (kPa)</span>
                  <NumberField
                    step="5"
                    value={ssSurcharge}
                    min={0}
                    onChange={setSsSurcharge}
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
                    <NumberField
                      step="0.5"
                      value={ssGammaSat}
                      min={0}
                      onChange={setSsGammaSat}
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
                  <NumberField
                    step="0.1"
                    value={ssTargetFs}
                    min={0}
                    onChange={setSsTargetFs}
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
                    <NumberField
                      step="0.1"
                      value={mnDiameter}
                      min={0}
                      onChange={setMnDiameter}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                  </label>
                ) : (
                  <>
                    {mnShape !== "triangular" && (
                      <label className="block">
                        <span className="text-xs font-medium text-faint">Bottom width b (m)</span>
                        <NumberField
                          step="0.5"
                          value={mnB}
                          min={0}
                          onChange={setMnB}
                          className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                        />
                      </label>
                    )}
                    {mnShape !== "rectangular" && (
                      <label className="block">
                        <span className="text-xs font-medium text-faint">Side slope z (H : 1V)</span>
                        <NumberField
                          step="0.5"
                          value={mnZ}
                          min={0}
                          onChange={setMnZ}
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
                    <NumberField
                      step="0.1"
                      value={mnTargetQ}
                      min={0}
                      onChange={setMnTargetQ}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                  </label>
                )}
                {mnSolveFor !== "normal_depth" && (
                  <label className="block">
                    <span className="text-xs font-medium text-faint">
                      Flow depth y (m){mnShape === "circular" ? " — must be ≤ D" : ""}
                    </span>
                    <NumberField
                      step="0.1"
                      value={mnY}
                      min={0}
                      onChange={setMnY}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                  </label>
                )}
                {mnSolveFor !== "roughness" && (
                  <label className="block">
                    <span className="text-xs font-medium text-faint">Manning roughness n</span>
                    <NumberField
                      step="0.001"
                      value={mnN}
                      min={0}
                      onChange={setMnN}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                  </label>
                )}
                {mnSolveFor !== "slope" && (
                  <label className="block">
                    <span className="text-xs font-medium text-faint">Bed slope S (m/m)</span>
                    <NumberField
                      step="0.0005"
                      value={mnS}
                      min={0}
                      onChange={setMnS}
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
                  <NumberField
                    step="0.1"
                    value={vcG1}
                    onChange={setVcG1}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Outgoing grade g₂ (%)</span>
                  <NumberField
                    step="0.1"
                    value={vcG2}
                    onChange={setVcG2}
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
                  <NumberField
                    step="5"
                    value={vcLength}
                    min={0}
                    onChange={setVcLength}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">PVI station (m)</span>
                  <NumberField
                    step="10"
                    value={vcPviSta}
                    onChange={setVcPviSta}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">PVI elevation (m)</span>
                  <NumberField
                    step="0.5"
                    value={vcPviElev}
                    onChange={setVcPviElev}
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
                      <NumberField
                        step="0.5"
                        min={0}
                        value={consH0}
                        onChange={setConsH0}
                        className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-medium text-faint">Initial effective stress σ'₀ (kPa)</span>
                      <NumberField
                        step="10"
                        min={0}
                        value={consSigma0}
                        onChange={setConsSigma0}
                        className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-medium text-faint">Stress increment Δσ' (kPa)</span>
                      <NumberField
                        step="10"
                        min={0}
                        value={consDeltaSigma}
                        onChange={setConsDeltaSigma}
                        className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-medium text-faint">Final stress σ'f (kPa; 0 ⇒ use Δσ')</span>
                      <NumberField
                        step="10"
                        min={0}
                        value={consSigmaF}
                        onChange={setConsSigmaF}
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
                        <NumberField
                          step="0.05"
                          min={0}
                          value={consE0}
                          onChange={setConsE0}
                          className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                        />
                      </label>
                      <label className="block">
                        <span className="text-xs font-medium text-faint">Compression index Cc</span>
                        <NumberField
                          step="0.01"
                          min={0}
                          value={consCc}
                          onChange={setConsCc}
                          className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                        />
                      </label>
                      <label className="block">
                        <span className="text-xs font-medium text-faint">Recompression index Cr (0 ⇒ Cc/10)</span>
                        <NumberField
                          step="0.005"
                          min={0}
                          value={consCr}
                          onChange={setConsCr}
                          className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                        />
                      </label>
                      <label className="block">
                        <span className="text-xs font-medium text-faint">Preconsolidation σ'p (kPa; 0 ⇒ NC)</span>
                        <NumberField
                          step="10"
                          min={0}
                          value={consSigmaP}
                          onChange={setConsSigmaP}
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
                        <NumberField
                          step="0.05"
                          min={0}
                          value={consMv}
                          onChange={setConsMv}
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
                      <NumberField
                        step="0.5"
                        min={0}
                        value={consH0}
                        onChange={setConsH0}
                        className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-medium text-faint">Coefficient cv (m²/yr)</span>
                      <NumberField
                        step="0.5"
                        min={0}
                        value={consCv}
                        onChange={setConsCv}
                        className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                      />
                    </label>
                    {consSolveFor === "time" ? (
                      <label className="block">
                        <span className="text-xs font-medium text-faint">Target degree U (%)</span>
                        <NumberField
                          step="5"
                          min={0}
                          max={100}
                          value={consTargetU}
                          onChange={setConsTargetU}
                          className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                        />
                      </label>
                    ) : (
                      <label className="block">
                        <span className="text-xs font-medium text-faint">Elapsed time t (yr)</span>
                        <NumberField
                          step="0.5"
                          min={0}
                          value={consTimeT}
                          onChange={setConsTimeT}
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
                      <NumberField
                        step="0.05"
                        min={0}
                        value={consE0}
                        onChange={setConsE0}
                        className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-medium text-faint">Compression index Cc</span>
                      <NumberField
                        step="0.01"
                        min={0}
                        value={consCc}
                        onChange={setConsCc}
                        className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-medium text-faint">Initial effective stress σ'₀ (kPa)</span>
                      <NumberField
                        step="10"
                        min={0}
                        value={consSigma0}
                        onChange={setConsSigma0}
                        className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-medium text-faint">Stress increment Δσ' (kPa)</span>
                      <NumberField
                        step="10"
                        min={0}
                        value={consDeltaSigma}
                        onChange={setConsDeltaSigma}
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
                    <NumberField
                      step="1"
                      min={0}
                      value={consSpecHeight}
                      onChange={setConsSpecHeight}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium text-faint">Fitting time (min)</span>
                    <NumberField
                      step="1"
                      min={0}
                      value={consFitTime}
                      onChange={setConsFitTime}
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
                  <NumberField
                    step="10"
                    min={0}
                    value={pfLength}
                    onChange={setPfLength}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                {pfSolveFor !== "diameter" && (
                  <label className="block">
                    <span className="text-xs font-medium text-faint">Diameter D (m)</span>
                    <NumberField
                      step="0.05"
                      min={0}
                      value={pfDiameter}
                      onChange={setPfDiameter}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                  </label>
                )}
                {pfSolveFor === "diameter" && (
                  <label className="block">
                    <span className="text-xs font-medium text-faint">Required discharge Q (m³/s)</span>
                    <NumberField
                      step="0.01"
                      min={0}
                      value={pfDischarge}
                      onChange={setPfDischarge}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                  </label>
                )}
                {pfSolveFor !== "head_loss" && (
                  <label className="block">
                    <span className="text-xs font-medium text-faint">Available head hf (m)</span>
                    <NumberField
                      step="0.5"
                      min={0}
                      value={pfHfAvailable}
                      onChange={setPfHfAvailable}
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
                        <NumberField
                          step="0.01"
                          min={0}
                          value={pfDischarge}
                          onChange={setPfDischarge}
                          className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                        />
                      </label>
                    ) : (
                      <label className="block">
                        <span className="text-xs font-medium text-faint">Mean velocity V (m/s)</span>
                        <NumberField
                          step="0.1"
                          min={0}
                          value={pfVelocity}
                          onChange={setPfVelocity}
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
                    <NumberField
                      step="0.001"
                      min={0}
                      value={pfRoughness}
                      onChange={setPfRoughness}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium text-faint">Kinematic viscosity ν (m²/s)</span>
                    <NumberField
                      step="any"
                      min={0}
                      value={pfNu}
                      onChange={setPfNu}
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
                    <NumberField
                      step="5"
                      min={0}
                      value={pfHwC}
                      onChange={setPfHwC}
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
                  <NumberField
                    step="0.5"
                    min={0}
                    value={pfMinorK}
                    onChange={setPfMinorK}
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
                    <NumberField
                      step="0.005"
                      min={0}
                      value={sedDiameter}
                      onChange={setSedDiameter}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                  </label>
                )}
                <label className="block">
                  <span className="text-xs font-medium text-faint">Particle density ρp (kg/m³)</span>
                  <NumberField
                    step="10"
                    min={0}
                    value={sedParticleDensity}
                    onChange={setSedParticleDensity}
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
                  <NumberField
                    step="1"
                    min={0}
                    max={100}
                    value={sedTemperature}
                    onChange={setSedTemperature}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Fluid density ρ (kg/m³) — 0 = from T</span>
                  <NumberField
                    step="1"
                    min={0}
                    value={sedFluidDensity}
                    onChange={setSedFluidDensity}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Viscosity μ (Pa·s) — 0 = from T</span>
                  <NumberField
                    step="any"
                    min={0}
                    value={sedFluidViscosity}
                    onChange={setSedFluidViscosity}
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
                    <NumberField
                      step="100"
                      min={0}
                      value={sedFlow}
                      onChange={setSedFlow}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium text-faint">Side water depth H (m) — 0 skips detention time</span>
                    <NumberField
                      step="0.1"
                      min={0}
                      value={sedDepth}
                      onChange={setSedDepth}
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
                          <NumberField
                            step="5"
                            min={0}
                            value={sedSurfaceArea}
                            onChange={setSedSurfaceArea}
                            className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                          />
                        </label>
                      ) : (
                        <>
                          <label className="block">
                            <span className="text-xs font-medium text-faint">Basin length (m)</span>
                            <NumberField
                              step="1"
                              min={0}
                              value={sedLength}
                              onChange={setSedLength}
                              className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                            />
                          </label>
                          <label className="block">
                            <span className="text-xs font-medium text-faint">Basin width (m)</span>
                            <NumberField
                              step="1"
                              min={0}
                              value={sedWidth}
                              onChange={setSedWidth}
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
                <NumberField
                  step="0.001"
                  value={lvlDatum}
                  onChange={setLvlDatum}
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
                          <NumberField
                            step="0.001"
                            value={val}
                            onChange={(v) => setLvlCell(i, field, v)}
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
                            <NumberField
                              step="0.001"
                              value={r.distance}
                              onChange={(v) => setLvlCell(i, "distance", v)}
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
                      <NumberField
                        step="0.001"
                        value={lvlClosingRl}
                        onChange={setLvlClosingRl}
                        className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-medium text-faint">Permissible misclosure (mm) — 0 to skip</span>
                      <NumberField
                        step="1"
                        min={0}
                        value={lvlPermissibleMm}
                        onChange={setLvlPermissibleMm}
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
                    <NumberField
                      step="5"
                      min={0}
                      value={hcDesignSpeed}
                      onChange={setHcDesignSpeed}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                  </label>
                ) : null}
                {hcSolveFor !== "min_radius" ? (
                  <label className="block">
                    <span className="text-xs font-medium text-faint">
                      Curve radius R ({hcUnitSystem === "metric" ? "m" : "ft"})
                    </span>
                    <NumberField
                      step="10"
                      min={0}
                      value={hcRadius}
                      onChange={setHcRadius}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                  </label>
                ) : null}
                {hcSolveFor === "safe_speed" || hcSolveFor === "side_friction" ? (
                  <label className="block">
                    <span className="text-xs font-medium text-faint">Built super-elevation e</span>
                    <NumberField
                      step="0.005"
                      value={hcSuperelevation}
                      onChange={setHcSuperelevation}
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
                  <NumberField
                    step="0.01"
                    min={0}
                    value={hcEMax}
                    onChange={setHcEMax}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Side-friction f_max (0 ⇒ AASHTO table)</span>
                  <NumberField
                    step="0.01"
                    min={0}
                    value={hcSideFrictionMax}
                    onChange={setHcSideFrictionMax}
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
                  <NumberField
                    step="10"
                    min={0}
                    value={hcSightDistance}
                    onChange={setHcSightDistance}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">
                    Rotated width w ({hcUnitSystem === "metric" ? "m" : "ft"})
                  </span>
                  <NumberField
                    step="0.1"
                    min={0}
                    value={hcLaneWidth}
                    onChange={setHcLaneWidth}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Lanes rotated n</span>
                  <NumberField
                    step="1"
                    min={1}
                    value={hcNumLanesRotated}
                    onChange={setHcNumLanesRotated}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Relative gradient Δ</span>
                  <NumberField
                    step="0.001"
                    min={0}
                    value={hcRelativeGradient}
                    onChange={setHcRelativeGradient}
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

        {step === 3 && method === "pavement-traffic" && (
          <div className="space-y-5">
            {/* Traffic */}
            <div>
              <p className="mb-2 text-xs font-medium text-faint">Traffic</p>
              <p className="mb-3 text-[0.7rem] leading-relaxed text-faint">
                Only the heavy vehicles damage the pavement, only half go each way, and only 80% use the design
                lane. The truck factor converts mixed heavy traffic into standard 80 kN axle passes.
              </p>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="text-xs font-medium text-faint">AADT (vehicles/day)</span>
                  <NumberField
                    step="100"
                    min={0}
                    value={ptAADT}
                    onChange={setPtAADT}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Heavy vehicles (% of AADT)</span>
                  <NumberField
                    step="1"
                    min={0}
                    value={ptPctHeavy}
                    onChange={setPtPctHeavy}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Directional distribution DD</span>
                  <NumberField
                    step="0.05"
                    min={0}
                    value={ptDD}
                    onChange={setPtDD}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Lane distribution factor LDF</span>
                  <NumberField
                    step="0.05"
                    min={0}
                    value={ptLDF}
                    onChange={setPtLDF}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Truck factor TF (ESALs per heavy vehicle)</span>
                  <NumberField
                    step="0.1"
                    min={0}
                    value={ptTF}
                    onChange={setPtTF}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
              </div>
            </div>

            {/* Growth & life */}
            <div>
              <p className="mb-2 text-xs font-medium text-faint">Growth &amp; life</p>
              <p className="mb-3 text-[0.7rem] leading-relaxed text-faint">
                The growth factor compounds the growth rate over the design life — 20 years at 3% growth is not 20
                years of today&apos;s traffic, it is 26.87 years&apos; worth.
              </p>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="text-xs font-medium text-faint">Growth rate r (%/year)</span>
                  <NumberField
                    step="0.5"
                    min={0}
                    value={ptGrowth}
                    onChange={setPtGrowth}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Design life n (years)</span>
                  <NumberField
                    step="1"
                    min={0}
                    value={ptLife}
                    onChange={setPtLife}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
              </div>
            </div>

            {!inputsValid ? (
              <p className="flex items-start gap-2 text-xs text-danger">
                <Icon name="shield" size={15} className="mt-px shrink-0" />
                Enter a positive AADT and truck factor, a design life over 0, a growth rate of 0 or more, % heavy
                between 0 and 100, and DD / LDF between 0 and 1.
              </p>
            ) : (
              <p className="flex items-start gap-2 text-xs text-muted">
                <Icon name="cpu" size={15} className="mt-px shrink-0 text-faint" />
                The daily ESALs, growth factor and design ESALs are computed inside the sandboxed engine, not here
                in the browser.
              </p>
            )}
          </div>
        )}

        {step === 3 && method === "pavement-flexible" && (
          <div className="space-y-5">
            {/* Traffic & subgrade */}
            <div>
              <p className="mb-2 text-xs font-medium text-faint">Design traffic &amp; subgrade</p>
              <p className="mb-3 text-[0.7rem] leading-relaxed text-faint">
                The required structural number is solved from the AASHTO design equation — never taken as a given.
                The design ESALs come from the traffic method; the subgrade modulus comes from the CBR.
              </p>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="text-xs font-medium text-faint">Design ESALs W₁₈</span>
                  <NumberField
                    step="1000"
                    min={0}
                    value={pvW18}
                    onChange={setPvW18}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Subgrade CBR (%)</span>
                  <NumberField
                    step="0.5"
                    min={0}
                    value={pvCBR}
                    onChange={setPvCBR}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Reliability R (%)</span>
                  <NumberField
                    step="5"
                    min={0}
                    value={pvReliability}
                    onChange={setPvReliability}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Overall standard deviation S₀</span>
                  <NumberField
                    step="0.05"
                    min={0}
                    value={pvS0}
                    onChange={setPvS0}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Initial serviceability p₀</span>
                  <NumberField
                    step="0.1"
                    min={0}
                    value={pvP0}
                    onChange={setPvP0}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Terminal serviceability p_t</span>
                  <NumberField
                    step="0.1"
                    min={0}
                    value={pvPt}
                    onChange={setPvPt}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
              </div>
            </div>

            {/* Layers */}
            <div>
              <p className="mb-2 text-xs font-medium text-faint">Layers</p>
              <p className="mb-3 text-[0.7rem] leading-relaxed text-faint">
                Leave a base or subbase thickness blank and that layer is omitted entirely. The surface layer is
                always required.
              </p>
              <div className="grid gap-4 sm:grid-cols-3">
                <label className="block">
                  <span className="text-xs font-medium text-faint">Surface coefficient a₁</span>
                  <NumberField
                    step="0.01"
                    min={0}
                    value={pvA1}
                    onChange={setPvA1}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Surface thickness D₁ (mm)</span>
                  <NumberField
                    step="5"
                    min={0}
                    value={pvD1}
                    onChange={setPvD1}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <span className="hidden sm:block" />
                <label className="block">
                  <span className="text-xs font-medium text-faint">Base coefficient a₂</span>
                  <NumberField
                    step="0.01"
                    min={0}
                    value={pvA2}
                    onChange={setPvA2}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Base thickness D₂ (mm)</span>
                  <NumberField
                    step="5"
                    min={0}
                    value={pvD2}
                    onChange={setPvD2}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Base drainage m₂</span>
                  <NumberField
                    step="0.1"
                    min={0}
                    value={pvM2}
                    onChange={setPvM2}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Subbase coefficient a₃</span>
                  <NumberField
                    step="0.01"
                    min={0}
                    value={pvA3}
                    onChange={setPvA3}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Subbase thickness D₃ (mm)</span>
                  <NumberField
                    step="5"
                    min={0}
                    value={pvD3}
                    onChange={setPvD3}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Subbase drainage m₃</span>
                  <NumberField
                    step="0.1"
                    min={0}
                    value={pvM3}
                    onChange={setPvM3}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
              </div>
            </div>

            {!inputsValid ? (
              <p className="flex items-start gap-2 text-xs text-danger">
                <Icon name="shield" size={15} className="mt-px shrink-0" />
                Enter a positive design traffic, CBR, surface coefficient and thickness — and keep the terminal
                serviceability below the initial one.
              </p>
            ) : (
              <p className="flex items-start gap-2 text-xs text-muted">
                <Icon name="cpu" size={15} className="mt-px shrink-0 text-faint" />
                The subgrade modulus, required and provided structural numbers, margin and utilisation are computed
                inside the sandboxed engine, not here in the browser.
              </p>
            )}
          </div>
        )}

        {step === 3 && method === "pavement-rigid" && (
          <div className="space-y-5">
            {/* Slab & subgrade */}
            <div>
              <p className="mb-2 text-xs font-medium text-faint">Slab &amp; subgrade</p>
              <p className="mb-3 text-[0.7rem] leading-relaxed text-faint">
                The radius of relative stiffness is computed from the slab and subgrade stiffness — never taken as a
                given. The edge stress usually governs; a stress ratio above 0.45 means a finite fatigue life, not a
                failure.
              </p>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="text-xs font-medium text-faint">Concrete modulus E (MPa)</span>
                  <NumberField
                    step="1000"
                    min={0}
                    value={prE}
                    onChange={setPrE}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Slab thickness h (mm)</span>
                  <NumberField
                    step="10"
                    min={0}
                    value={prH}
                    onChange={setPrH}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Subgrade reaction k (MPa/mm)</span>
                  <NumberField
                    step="0.01"
                    min={0}
                    value={prK}
                    onChange={setPrK}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Poisson&apos;s ratio μ</span>
                  <NumberField
                    step="0.01"
                    min={0}
                    value={prMu}
                    onChange={setPrMu}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
              </div>
            </div>

            {/* Load */}
            <div>
              <p className="mb-2 text-xs font-medium text-faint">Load</p>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="text-xs font-medium text-faint">Wheel load P (kN)</span>
                  <NumberField
                    step="5"
                    min={0}
                    value={prP}
                    onChange={setPrP}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Contact radius a (mm)</span>
                  <NumberField
                    step="10"
                    min={0}
                    value={prA}
                    onChange={setPrA}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Flexural strength f_r (MPa)</span>
                  <NumberField
                    step="0.1"
                    min={0}
                    value={prFr}
                    onChange={setPrFr}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
              </div>
            </div>

            {!inputsValid ? (
              <p className="flex items-start gap-2 text-xs text-danger">
                <Icon name="shield" size={15} className="mt-px shrink-0" />
                Enter a positive slab thickness, subgrade reaction, wheel load and flexural strength — and keep
                Poisson&apos;s ratio below 0.5.
              </p>
            ) : (
              <p className="flex items-start gap-2 text-xs text-muted">
                <Icon name="cpu" size={15} className="mt-px shrink-0 text-faint" />
                The radius of relative stiffness, the interior, edge and corner stresses and their ratios against
                the flexural strength are computed inside the sandboxed engine, not here in the browser.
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
                  <NumberField
                    step="0.5"
                    value={ccDelta}
                    min={0}
                    max={180}
                    onChange={setCcDelta}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Radius R (m)</span>
                  <NumberField
                    step="10"
                    value={ccRadius}
                    min={0}
                    onChange={setCcRadius}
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
                  <NumberField
                    step="10"
                    value={ccPiStation}
                    onChange={setCcPiStation}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Peg interval (m)</span>
                  <NumberField
                    step="5"
                    value={ccInterval}
                    min={0}
                    onChange={setCcInterval}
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

        {step === 3 && method === "rapid-sand-filter" && (
          <div className="space-y-5">
            {/* Solve for */}
            <div>
              <p className="mb-1 text-xs font-medium text-faint">Solve for</p>
              <p className="mb-2 text-[0.7rem] leading-relaxed text-faint">
                <strong className="font-semibold text-text">Design</strong>: give the design flow and the
                filtration rate, read back the sized beds — the bed area is rounded up to whole square metres so
                the actual rate stays under the design rate.{" "}
                <strong className="font-semibold text-text">Check</strong>: give beds already sized, read back
                whether the actual rate stays under the design rate.
              </p>
              <div className="mb-3 inline-flex flex-wrap rounded-md border border-border p-0.5 text-xs">
                {(
                  [
                    ["design", "Design (size the beds)"],
                    ["check", "Check given beds"],
                  ] as const
                ).map(([mode, label]) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setWfSolveFor(mode)}
                    className={`h-7 rounded px-2.5 ${wfSolveFor === mode ? "bg-primary text-primary-fg" : "text-muted hover:bg-surface-2"}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Flow and rate */}
            <div>
              <p className="mb-2 text-xs font-medium text-faint">Flow &amp; filtration rate</p>
              <p className="mb-3 text-[0.7rem] leading-relaxed text-faint">
                The total filter area is the hourly flow divided by the filtration rate. Slower filtration means
                a bigger plant — the rate is a given design input, about 5 m/h for rapid sand.
              </p>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="text-xs font-medium text-faint">Design flow Q (m³/day)</span>
                  <NumberField
                    step="100"
                    min={0}
                    value={wfFlow}
                    onChange={setWfFlow}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Filtration rate v (m/h)</span>
                  <NumberField
                    step="0.5"
                    min={0}
                    value={wfRate}
                    onChange={setWfRate}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Number of filter beds n</span>
                  <NumberField
                    step="1"
                    min={0}
                    value={wfNBeds}
                    onChange={setWfNBeds}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                {wfSolveFor === "check" && (
                  <label className="block">
                    <span className="text-xs font-medium text-faint">Area per bed A_f (m²)</span>
                    <NumberField
                      step="1"
                      min={0}
                      value={wfBedArea}
                      onChange={setWfBedArea}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                  </label>
                )}
              </div>
            </div>

            {/* Backwash */}
            <div>
              <p className="mb-2 text-xs font-medium text-faint">Backwash</p>
              <p className="mb-3 text-[0.7rem] leading-relaxed text-faint">
                Backwash is not free water: it goes back through the filters, so its share of production is
                reported. Clearing the rate or duration takes the engine default (30 m/h for 10 minutes).
              </p>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="text-xs font-medium text-faint">Backwash rate v_bw (m/h)</span>
                  <NumberField
                    step="5"
                    min={0}
                    value={wfBackwashRate}
                    onChange={setWfBackwashRate}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Backwash duration t_bw (min)</span>
                  <NumberField
                    step="1"
                    min={0}
                    value={wfBackwashMin}
                    onChange={setWfBackwashMin}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Backwashes per bed per day</span>
                  <NumberField
                    step="1"
                    min={0}
                    value={wfBackwashesPerDay}
                    onChange={setWfBackwashesPerDay}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
              </div>
            </div>

            {!inputsValid ? (
              <p className="flex items-start gap-2 text-xs text-danger">
                <Icon name="shield" size={15} className="mt-px shrink-0" />
                Enter a positive flow and filtration rate, a whole number of beds (1 or more)
                {wfSolveFor === "check" ? ", a positive area per bed" : ""}, a positive backwash rate and
                duration when given, and backwashes per day of 0 or more.
              </p>
            ) : (
              <p className="flex items-start gap-2 text-xs text-muted">
                <Icon name="cpu" size={15} className="mt-px shrink-0 text-faint" />
                The filter area, actual rate, one-out rate and backwash water are computed inside the sandboxed
                engine, not here in the browser.
              </p>
            )}
          </div>
        )}

        {step === 3 && method === "disinfection-ct" && (
          <div className="space-y-5">
            {/* Dose */}
            <div>
              <p className="mb-2 text-xs font-medium text-faint">Flow, demand &amp; residual</p>
              <p className="mb-3 text-[0.7rem] leading-relaxed text-faint">
                The dose is what the water consumes plus what must be left at the tap. Dose to the demand alone
                and the residual is zero.
              </p>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="text-xs font-medium text-faint">Design flow Q (m³/day)</span>
                  <NumberField
                    step="100"
                    min={0}
                    value={wdFlow}
                    onChange={setWdFlow}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Chlorine demand (mg/L)</span>
                  <NumberField
                    step="0.1"
                    min={0}
                    value={wdDemand}
                    onChange={setWdDemand}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Required residual (mg/L at the tap)</span>
                  <NumberField
                    step="0.1"
                    min={0}
                    value={wdResidual}
                    onChange={setWdResidual}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
              </div>
            </div>

            {/* Contact time & required CT */}
            <div>
              <p className="mb-2 text-xs font-medium text-faint">Contact time &amp; required CT</p>
              <p className="mb-3 text-[0.7rem] leading-relaxed text-faint">
                Disinfection is concentration times time. The required CT is a given regulatory value from the
                applicable CT table for the target organism, temperature and pH — the tables are not reproduced
                here. CT is computed with the applied dose as the concentration.
              </p>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="text-xs font-medium text-faint">Contact time t (min)</span>
                  <NumberField
                    step="5"
                    min={0}
                    value={wdContactMin}
                    onChange={setWdContactMin}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Required CT (mg·min/L, given)</span>
                  <NumberField
                    step="5"
                    min={0}
                    value={wdCtReq}
                    onChange={setWdCtReq}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
              </div>
            </div>

            {!inputsValid ? (
              <p className="flex items-start gap-2 text-xs text-danger">
                <Icon name="shield" size={15} className="mt-px shrink-0" />
                Enter a positive flow, contact time and required CT, and a chlorine demand and residual of 0 or
                more.
              </p>
            ) : (
              <p className="flex items-start gap-2 text-xs text-muted">
                <Icon name="cpu" size={15} className="mt-px shrink-0 text-faint" />
                The dose, CT, margin and daily chlorine use are computed inside the sandboxed engine, not here in
                the browser.
              </p>
            )}
          </div>
        )}

        {step === 3 && method === "rational-runoff" && (
          <div className="space-y-5">
            {/* Catchment */}
            <div>
              <p className="mb-2 text-xs font-medium text-faint">Catchment</p>
              <p className="mb-3 text-[0.7rem] leading-relaxed text-faint">
                The small catchment the storm falls on. The rational method only applies to small catchments
                (under ~5 km²) with uniform rainfall over the whole catchment — a large catchment carries that
                limitation on the result.
              </p>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="text-xs font-medium text-faint">Catchment area A (km²)</span>
                  <NumberField
                    step="0.1"
                    min={0}
                    value={hrArea}
                    onChange={setHrArea}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Runoff coefficient C (0–1)</span>
                  <NumberField
                    step="0.01"
                    min={0}
                    value={hrCoeff}
                    onChange={setHrCoeff}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
              </div>
            </div>

            {/* Flow path & intensity */}
            <div>
              <p className="mb-2 text-xs font-medium text-faint">Flow path &amp; design intensity</p>
              <p className="mb-3 text-[0.7rem] leading-relaxed text-faint">
                The longest flow path and the catchment slope set the time of concentration by Kirpich&apos;s
                formula — the storm must last that long for the whole catchment to contribute. The design
                intensity is a given input, read from the local IDF curves for a duration equal to Tc — it is
                not calculated here.
              </p>
              <div className="grid gap-4 sm:grid-cols-3">
                <label className="block">
                  <span className="text-xs font-medium text-faint">Longest flow path L (m)</span>
                  <NumberField
                    step="10"
                    min={0}
                    value={hrFlowPath}
                    onChange={setHrFlowPath}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Catchment slope S (m/m)</span>
                  <NumberField
                    step="0.01"
                    min={0}
                    value={hrSlope}
                    onChange={setHrSlope}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Design intensity i (mm/hr, IDF)</span>
                  <NumberField
                    step="5"
                    min={0}
                    value={hrIntensity}
                    onChange={setHrIntensity}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
              </div>
            </div>

            {!inputsValid ? (
              <p className="flex items-start gap-2 text-xs text-danger">
                <Icon name="shield" size={15} className="mt-px shrink-0" />
                Enter a positive area, flow path, slope and intensity, and a runoff coefficient between 0
                (exclusive) and 1.
              </p>
            ) : (
              <p className="flex items-start gap-2 text-xs text-muted">
                <Icon name="cpu" size={15} className="mt-px shrink-0 text-faint" />
                The time of concentration, peak discharge and specific discharge are computed inside the
                sandboxed engine, not here in the browser.
              </p>
            )}
          </div>
        )}

        {step === 3 && method === "unit-hydrograph" && (
          <div className="space-y-5">
            {/* Storm */}
            <div>
              <p className="mb-2 text-xs font-medium text-faint">Storm &amp; losses</p>
              <p className="mb-3 text-[0.7rem] leading-relaxed text-faint">
                The design storm over the catchment and what the catchment keeps. Only the excess becomes
                runoff — the losses (infiltration, interception and storage, taken here as a single lump)
                never reach the channel, so losses must stay below the rainfall.
              </p>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="text-xs font-medium text-faint">Storm rainfall P (mm)</span>
                  <NumberField
                    step="5"
                    min={0}
                    value={hhRainfall}
                    onChange={setHhRainfall}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Losses L (mm)</span>
                  <NumberField
                    step="5"
                    min={0}
                    value={hhLosses}
                    onChange={setHhLosses}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
              </div>
            </div>

            {/* Catchment & base time */}
            <div>
              <p className="mb-2 text-xs font-medium text-faint">Catchment &amp; hydrograph shape</p>
              <p className="mb-3 text-[0.7rem] leading-relaxed text-faint">
                The catchment area turns the excess depth into a runoff volume, and the base time sets the
                triangular hydrograph: a triangle&apos;s area is half base times height, so the peak is twice
                the volume over the base time — and the average flow is exactly half the peak.
              </p>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="text-xs font-medium text-faint">Catchment area A (km²)</span>
                  <NumberField
                    step="0.1"
                    min={0}
                    value={hhArea}
                    onChange={setHhArea}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Hydrograph base time T_b (hr)</span>
                  <NumberField
                    step="0.5"
                    min={0}
                    value={hhBaseTime}
                    onChange={setHhBaseTime}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
              </div>
            </div>

            {!inputsValid ? (
              <p className="flex items-start gap-2 text-xs text-danger">
                <Icon name="shield" size={15} className="mt-px shrink-0" />
                Enter a positive rainfall, area and base time, and losses of 0 or more but less than the
                rainfall.
              </p>
            ) : (
              <p className="flex items-start gap-2 text-xs text-muted">
                <Icon name="cpu" size={15} className="mt-px shrink-0 text-faint" />
                The rainfall excess, runoff volume, peak discharge and average flow are computed inside the
                sandboxed engine, not here in the browser.
              </p>
            )}
          </div>
        )}

        {step === 3 && method === "flood-frequency" && (
          <div className="space-y-5">
            {/* Record */}
            <div>
              <p className="mb-2 text-xs font-medium text-faint">Annual-maxima record</p>
              <p className="mb-3 text-[0.7rem] leading-relaxed text-faint">
                The record of annual maximum flows, summarised by its mean and standard deviation and how many
                years it covers. A short record is a real limitation: 20 years of record is short for a
                100-year estimate — the result is an extrapolation, and its uncertainty is large.
              </p>
              <div className="grid gap-4 sm:grid-cols-3">
                <label className="block">
                  <span className="text-xs font-medium text-faint">Mean annual maximum (m³/s)</span>
                  <NumberField
                    step="1"
                    min={0}
                    value={hfMean}
                    onChange={setHfMean}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Standard deviation (m³/s)</span>
                  <NumberField
                    step="1"
                    min={0}
                    value={hfStd}
                    onChange={setHfStd}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Record length n (years)</span>
                  <NumberField
                    step="1"
                    min={0}
                    value={hfNYears}
                    onChange={setHfNYears}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
              </div>
            </div>

            {/* Return period */}
            <div>
              <p className="mb-2 text-xs font-medium text-faint">Return period</p>
              <p className="mb-3 text-[0.7rem] leading-relaxed text-faint">
                The design event: a 100-year flood has a 1-in-100 chance of being equalled or exceeded in any
                single year — not once in 100 years. A 100-year flood can happen twice in a decade.
              </p>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="text-xs font-medium text-faint">Return period T (years)</span>
                  <NumberField
                    step="10"
                    min={0}
                    value={hfReturnPeriod}
                    onChange={setHfReturnPeriod}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
              </div>
            </div>

            {!inputsValid ? (
              <p className="flex items-start gap-2 text-xs text-danger">
                <Icon name="shield" size={15} className="mt-px shrink-0" />
                Enter a positive mean and standard deviation, a return period greater than 1, and a record of
                at least 2 whole years.
              </p>
            ) : (
              <p className="flex items-start gap-2 text-xs text-muted">
                <Icon name="cpu" size={15} className="mt-px shrink-0 text-faint" />
                The Gumbel scale and location, the reduced variate and the T-year flood are computed inside the
                sandboxed engine, not here in the browser.
              </p>
            )}
          </div>
        )}

        {step === 3 && method === "infiltration" && (
          <div className="space-y-5">
            {/* Storm */}
            <div>
              <p className="mb-2 text-xs font-medium text-faint">Storm &amp; runoff</p>
              <p className="mb-3 text-[0.7rem] leading-relaxed text-faint">
                A storm over a catchment and what the outlet measured as runoff. Rainfall minus runoff is the
                water the catchment kept — infiltration, interception and storage lumped together — so runoff
                can be zero (the catchment keeps the whole storm) but can never exceed the rainfall.
              </p>
              <div className="grid gap-4 sm:grid-cols-3">
                <label className="block">
                  <span className="text-xs font-medium text-faint">Storm rainfall P (mm)</span>
                  <NumberField
                    step="5"
                    min={0}
                    value={hiRainfall}
                    onChange={setHiRainfall}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Runoff depth R (mm)</span>
                  <NumberField
                    step="1"
                    min={0}
                    value={hiRunoff}
                    onChange={setHiRunoff}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Storm duration t (hr)</span>
                  <NumberField
                    step="0.5"
                    min={0}
                    value={hiDuration}
                    onChange={setHiDuration}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
              </div>
            </div>

            {!inputsValid ? (
              <p className="flex items-start gap-2 text-xs text-danger">
                <Icon name="shield" size={15} className="mt-px shrink-0" />
                Enter a positive rainfall and duration, and a runoff of 0 or more but no more than the
                rainfall.
              </p>
            ) : (
              <p className="flex items-start gap-2 text-xs text-muted">
                <Icon name="cpu" size={15} className="mt-px shrink-0 text-faint" />
                The total losses and the Φ-index are computed inside the sandboxed engine, not here in the
                browser.
              </p>
            )}
          </div>
        )}

        {step === 3 && method === "hydrostatic-pressure" && (
          <div className="space-y-5">
            {/* Fluid & depth */}
            <div>
              <p className="mb-2 text-xs font-medium text-faint">Fluid &amp; depth</p>
              <p className="mb-3 text-[0.7rem] leading-relaxed text-faint">
                Still water against a vertical gate. Pressure grows linearly with depth (p = ρgh) — 9.81
                kPa per metre of water — so the gauge pressure at the reported depth, the absolute pressure
                and the pressure head all follow from the same depth.
              </p>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="text-xs font-medium text-faint">Fluid density ρ (kg/m³)</span>
                  <NumberField
                    step="10"
                    min={0}
                    value={hpRho}
                    onChange={setHpRho}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Gravity g (m/s²)</span>
                  <NumberField
                    step="0.01"
                    min={0}
                    value={hpG}
                    onChange={setHpG}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Depth h at which the gauge pressure is reported (m)</span>
                  <NumberField
                    step="0.5"
                    min={0}
                    value={hpDepth}
                    onChange={setHpDepth}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Atmospheric pressure p_atm (kPa)</span>
                  <NumberField
                    step="0.1"
                    min={0}
                    value={hpPatm}
                    onChange={setHpPatm}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
              </div>
            </div>

            {/* Gate */}
            <div>
              <p className="mb-2 text-xs font-medium text-faint">Gate</p>
              <p className="mb-3 text-[0.7rem] leading-relaxed text-faint">
                The total force is the pressure at the gate&apos;s centroid times its area — the pressure
                distribution is a triangle, and its average is the pressure at the middle. The gate top
                may sit at the surface (0 m) but never above it; air presses on the gate&apos;s dry side
                too, so only the gauge pressure drives the force.
              </p>
              <div className="grid gap-4 sm:grid-cols-3">
                <label className="block">
                  <span className="text-xs font-medium text-faint">Gate top depth (m, 0 = at the surface)</span>
                  <NumberField
                    step="0.5"
                    min={0}
                    value={hpTopDepth}
                    onChange={setHpTopDepth}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Gate height (m)</span>
                  <NumberField
                    step="0.5"
                    min={0}
                    value={hpGateHeight}
                    onChange={setHpGateHeight}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Gate width (m)</span>
                  <NumberField
                    step="0.5"
                    min={0}
                    value={hpGateWidth}
                    onChange={setHpGateWidth}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
              </div>
            </div>

            {!inputsValid ? (
              <p className="flex items-start gap-2 text-xs text-danger">
                <Icon name="shield" size={15} className="mt-px shrink-0" />
                Enter a positive density, gravity, depth, gate height, gate width and atmospheric pressure,
                and a gate top depth of 0 or more.
              </p>
            ) : (
              <p className="flex items-start gap-2 text-xs text-muted">
                <Icon name="cpu" size={15} className="mt-px shrink-0 text-faint" />
                The gauge and absolute pressures, the gate force and the pressure head are computed inside
                the sandboxed engine, not here in the browser.
              </p>
            )}
          </div>
        )}

        {step === 3 && method === "venturi-meter" && (
          <div className="space-y-5">
            {/* Meter */}
            <div>
              <p className="mb-2 text-xs font-medium text-faint">Meter</p>
              <p className="mb-3 text-[0.7rem] leading-relaxed text-faint">
                A pipe narrowing to a throat, carrying a steady discharge. Continuity squeezes the same
                flow through a smaller area, so the throat is faster — and Bernoulli turns the speed-up
                into a pressure drop you can read on two standpipes. The throat must be strictly narrower
                than the pipe: a throat as wide as the pipe is no contraction and no Venturi.
              </p>
              <div className="grid gap-4 sm:grid-cols-3">
                <label className="block">
                  <span className="text-xs font-medium text-faint">Upstream diameter D₁ (m)</span>
                  <NumberField
                    step="0.05"
                    min={0}
                    value={vnD1}
                    onChange={setVnD1}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Throat diameter D₂ (m, must be &lt; D₁)</span>
                  <NumberField
                    step="0.05"
                    min={0}
                    value={vnD2}
                    onChange={setVnD2}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Discharge Q (m³/s)</span>
                  <NumberField
                    step="0.01"
                    min={0}
                    value={vnDischarge}
                    onChange={setVnDischarge}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
              </div>
            </div>

            {/* Fluid */}
            <div>
              <p className="mb-2 text-xs font-medium text-faint">Fluid</p>
              <p className="mb-3 text-[0.7rem] leading-relaxed text-faint">
                The density sets the pressure drop (Δp = ½ρ(V₂² − V₁²)) and, with gravity, the head
                difference. Horizontal meter, ideal flow with no head loss — a real meter loses a little
                head and reads slightly less.
              </p>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="text-xs font-medium text-faint">Fluid density ρ (kg/m³)</span>
                  <NumberField
                    step="10"
                    min={0}
                    value={vnRho}
                    onChange={setVnRho}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Gravity g (m/s²)</span>
                  <NumberField
                    step="0.01"
                    min={0}
                    value={vnG}
                    onChange={setVnG}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
              </div>
            </div>

            {!inputsValid ? (
              <p className="flex items-start gap-2 text-xs text-danger">
                <Icon name="shield" size={15} className="mt-px shrink-0" />
                Enter positive diameters, discharge, density and gravity — and a throat diameter strictly
                smaller than the upstream diameter.
              </p>
            ) : (
              <p className="flex items-start gap-2 text-xs text-muted">
                <Icon name="cpu" size={15} className="mt-px shrink-0 text-faint" />
                The upstream and throat velocities, the pressure drop and the head difference are computed
                inside the sandboxed engine, not here in the browser.
              </p>
            )}
          </div>
        )}

        {step === 3 && method === "axial-stress" && (
          <div className="space-y-5">
            {/* Bar & load */}
            <div>
              <p className="mb-2 text-xs font-medium text-faint">Bar &amp; load</p>
              <p className="mb-3 text-[0.7rem] leading-relaxed text-faint">
                A prismatic bar under a single axial load. Tension is positive; a negative load is
                compression — the bar shortens instead of extending, and the stress is checked against the
                yield strength either way. Buckling is not checked here (see Column buckling).
              </p>
              <div className="grid gap-4 sm:grid-cols-3">
                <label className="block">
                  <span className="text-xs font-medium text-faint">Axial load P (kN, + tension / − compression)</span>
                  <NumberField
                    step="10"
                    value={axLoad}
                    onChange={setAxLoad}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Cross-sectional area A (mm²)</span>
                  <NumberField
                    step="10"
                    min={0}
                    value={axArea}
                    onChange={setAxArea}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Bar length L (m)</span>
                  <NumberField
                    step="0.1"
                    min={0}
                    value={axLength}
                    onChange={setAxLength}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
              </div>
            </div>

            {/* Material */}
            <div>
              <p className="mb-2 text-xs font-medium text-faint">Material</p>
              <p className="mb-3 text-[0.7rem] leading-relaxed text-faint">
                The modulus sets the strain and the extension by Hooke&apos;s law; the yield strength is a
                given input (275 MPa is S275 structural steel) that the stress is checked against, so the
                elastic calculation is only valid below yield.
              </p>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="text-xs font-medium text-faint">Modulus of elasticity E (GPa)</span>
                  <NumberField
                    step="10"
                    min={0}
                    value={axModulus}
                    onChange={setAxModulus}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Yield strength f_y (MPa)</span>
                  <NumberField
                    step="5"
                    min={0}
                    value={axYield}
                    onChange={setAxYield}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
              </div>
            </div>

            {!inputsValid ? (
              <p className="flex items-start gap-2 text-xs text-danger">
                <Icon name="shield" size={15} className="mt-px shrink-0" />
                Enter a non-zero load (negative for compression), and a positive area, modulus, length and
                yield strength.
              </p>
            ) : (
              <p className="flex items-start gap-2 text-xs text-muted">
                <Icon name="cpu" size={15} className="mt-px shrink-0 text-faint" />
                The axial stress, strain and extension are computed inside the sandboxed engine, not here in
                the browser.
              </p>
            )}
          </div>
        )}

        {step === 3 && method === "bending-stress" && (
          <div className="space-y-5">
            {/* Moment & section */}
            <div>
              <p className="mb-2 text-xs font-medium text-faint">Moment &amp; section</p>
              <p className="mb-3 text-[0.7rem] leading-relaxed text-faint">
                A rectangular section under a single bending moment, by the flexure formula σ = My/I.
                Sagging is positive; a negative moment is hogging, and the sign carries through the maximum
                stress. Rectangular sections only — any other shape needs its own I and Z.
              </p>
              <div className="grid gap-4 sm:grid-cols-3">
                <label className="block">
                  <span className="text-xs font-medium text-faint">Bending moment M (kN·m, + sagging / − hogging)</span>
                  <NumberField
                    step="5"
                    value={bnMoment}
                    onChange={setBnMoment}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Section width b (mm)</span>
                  <NumberField
                    step="10"
                    min={0}
                    value={bnWidth}
                    onChange={setBnWidth}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Section depth d (mm)</span>
                  <NumberField
                    step="10"
                    min={0}
                    value={bnDepth}
                    onChange={setBnDepth}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
              </div>
            </div>

            {!inputsValid ? (
              <p className="flex items-start gap-2 text-xs text-danger">
                <Icon name="shield" size={15} className="mt-px shrink-0" />
                Enter a non-zero moment (negative for hogging), and a positive width and depth.
              </p>
            ) : (
              <p className="flex items-start gap-2 text-xs text-muted">
                <Icon name="cpu" size={15} className="mt-px shrink-0 text-faint" />
                The second moment of area, section modulus and maximum bending stress are computed inside the
                sandboxed engine, not here in the browser.
              </p>
            )}
          </div>
        )}

        {step === 3 && method === "shear-stress" && (
          <div className="space-y-5">
            {/* Shear & section */}
            <div>
              <p className="mb-2 text-xs font-medium text-faint">Shear &amp; section</p>
              <p className="mb-3 text-[0.7rem] leading-relaxed text-faint">
                A rectangular beam under a single shear force, by τ = VQ/Ib. The maximum is 1.5× the average
                at the neutral axis and zero at the outer fibres — a property of the rectangle&apos;s parabolic
                shear distribution, cross-checked by VQ/Ib. For an I-beam the web carries nearly all the shear
                and this factor does not apply. Negative shear is legitimate (reversed shear).
              </p>
              <div className="grid gap-4 sm:grid-cols-3">
                <label className="block">
                  <span className="text-xs font-medium text-faint">Shear force V (kN, negative if reversed)</span>
                  <NumberField
                    step="5"
                    value={ssShear}
                    onChange={setSsShear}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Section width b (mm)</span>
                  <NumberField
                    step="10"
                    min={0}
                    value={ssWidth}
                    onChange={setSsWidth}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Section depth d (mm)</span>
                  <NumberField
                    step="10"
                    min={0}
                    value={ssDepth}
                    onChange={setSsDepth}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
              </div>
            </div>

            {!inputsValid ? (
              <p className="flex items-start gap-2 text-xs text-danger">
                <Icon name="shield" size={15} className="mt-px shrink-0" />
                Enter a non-zero shear force (negative if reversed), and a positive width and depth.
              </p>
            ) : (
              <p className="flex items-start gap-2 text-xs text-muted">
                <Icon name="cpu" size={15} className="mt-px shrink-0 text-faint" />
                The average and maximum shear stresses are computed inside the sandboxed engine, not here in
                the browser.
              </p>
            )}
          </div>
        )}

        {step === 3 && method === "torsion" && (
          <div className="space-y-5">
            {/* Shaft & torque */}
            <div>
              <p className="mb-2 text-xs font-medium text-faint">Shaft &amp; torque</p>
              <p className="mb-3 text-[0.7rem] leading-relaxed text-faint">
                A solid circular shaft under a single torque. The polar second moment is J = πd⁴/32, the
                maximum shear stress τ = Tr/J at the outer surface, and the angle of twist φ = TL/GJ.
                Reversed torque is a negative value. Hollow shafts are not implemented, and the elastic range
                is a stated condition, not a computed check.
              </p>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="text-xs font-medium text-faint">Torque T (kN·m, negative if reversed)</span>
                  <NumberField
                    step="0.1"
                    value={toTorque}
                    onChange={setToTorque}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Shaft diameter d (mm, solid circular)</span>
                  <NumberField
                    step="5"
                    min={0}
                    value={toDiameter}
                    onChange={setToDiameter}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Shear modulus G (GPa)</span>
                  <NumberField
                    step="1"
                    min={0}
                    value={toShearModulus}
                    onChange={setToShearModulus}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Shaft length L (m)</span>
                  <NumberField
                    step="0.1"
                    min={0}
                    value={toLength}
                    onChange={setToLength}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
              </div>
            </div>

            {!inputsValid ? (
              <p className="flex items-start gap-2 text-xs text-danger">
                <Icon name="shield" size={15} className="mt-px shrink-0" />
                Enter a non-zero torque (negative if reversed), and a positive diameter, shear modulus and
                length.
              </p>
            ) : (
              <p className="flex items-start gap-2 text-xs text-muted">
                <Icon name="cpu" size={15} className="mt-px shrink-0 text-faint" />
                The polar second moment, maximum shear stress and angle of twist are computed inside the
                sandboxed engine, not here in the browser.
              </p>
            )}
          </div>
        )}

        {step === 3 && method === "beam-calculus" && (
          <div className="space-y-5">
            {/* Beam & load */}
            <div>
              <p className="mb-2 text-xs font-medium text-faint">Beam &amp; load</p>
              <p className="mb-3 text-[0.7rem] leading-relaxed text-faint">
                A simply-supported beam under a full-span UDL, worked by differentiation and integration: shear
                from moment, the maximum moment where the shear is zero, and the areas under both diagrams —
                exact, and estimated by the trapezoidal and Simpson rules. A negative UDL is an upward load.
                Simpson&apos;s rule needs an even number of intervals, so an odd n is refused.
              </p>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="text-xs font-medium text-faint">Span L (m)</span>
                  <NumberField
                    step="0.5"
                    min={0}
                    value={bcSpan}
                    onChange={setBcSpan}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Uniform load w (kN/m, negative if upward)</span>
                  <NumberField
                    step="1"
                    value={bcUdl}
                    onChange={setBcUdl}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Equal intervals n (even, ≥ 2)</span>
                  <NumberField
                    step="2"
                    min={0}
                    value={bcIntervals}
                    onChange={setBcIntervals}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
              </div>
            </div>

            {!inputsValid ? (
              <p className="flex items-start gap-2 text-xs text-danger">
                <Icon name="shield" size={15} className="mt-px shrink-0" />
                Enter a positive span, a non-zero UDL (negative if upward), and an even number of intervals
                of at least 2.
              </p>
            ) : (
              <p className="flex items-start gap-2 text-xs text-muted">
                <Icon name="cpu" size={15} className="mt-px shrink-0 text-faint" />
                The reactions, maximum moment and diagram areas are computed inside the sandboxed engine, not
                here in the browser.
              </p>
            )}
          </div>
        )}

        {step === 3 && method === "linear-system-2x2" && (
          <div className="space-y-5">
            {/* Simultaneous equations */}
            <div>
              <p className="mb-2 text-xs font-medium text-faint">Two simultaneous equations</p>
              <p className="mb-3 text-[0.7rem] leading-relaxed text-faint">
                A 2×2 system a₁x + b₁y = c₁ and a₂x + b₂y = c₂: the determinant (non-zero means exactly one
                solution), x by Cramer&apos;s rule, y by substitution, and the answer checked by putting it back
                into both original equations. Any coefficient may be zero or negative — a missing term, a
                reversed sign. A zero determinant is refused: the equations are not independent. 2×2 only.
              </p>
              <div className="grid gap-4 sm:grid-cols-3">
                <label className="block">
                  <span className="text-xs font-medium text-faint">a₁ — x coefficient, equation (1)</span>
                  <NumberField
                    step="1"
                    value={mxA1}
                    onChange={setMxA1}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">b₁ — y coefficient, equation (1)</span>
                  <NumberField
                    step="1"
                    value={mxB1}
                    onChange={setMxB1}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">c₁ — right-hand side, equation (1)</span>
                  <NumberField
                    step="1"
                    value={mxC1}
                    onChange={setMxC1}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">a₂ — x coefficient, equation (2)</span>
                  <NumberField
                    step="1"
                    value={mxA2}
                    onChange={setMxA2}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">b₂ — y coefficient, equation (2)</span>
                  <NumberField
                    step="1"
                    value={mxB2}
                    onChange={setMxB2}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">c₂ — right-hand side, equation (2)</span>
                  <NumberField
                    step="1"
                    value={mxC2}
                    onChange={setMxC2}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
              </div>
            </div>

            {!inputsValid ? (
              <p className="flex items-start gap-2 text-xs text-danger">
                <Icon name="shield" size={15} className="mt-px shrink-0" />
                Enter all six coefficients — each may be zero or negative, but every one must be a number.
              </p>
            ) : (
              <p className="flex items-start gap-2 text-xs text-muted">
                <Icon name="cpu" size={15} className="mt-px shrink-0 text-faint" />
                The determinant and the solution are computed inside the sandboxed engine, not here in the
                browser.
              </p>
            )}
          </div>
        )}

        {step === 3 && method === "beam-ode" && (
          <div className="space-y-5">
            {/* Beam & rigidity */}
            <div>
              <p className="mb-2 text-xs font-medium text-faint">Beam &amp; rigidity</p>
              <p className="mb-3 text-[0.7rem] leading-relaxed text-faint">
                The beam equation EI·y″ = M(x), integrated twice with the constants fixed by the supports: the
                first integration constant, the midspan deflection, and the slope at the left support —
                cross-checked against 5wL⁴/384EI. A negative UDL is an upward load. Simply-supported beam under
                a full-span UDL only; EI is an assumed input, not measured.
              </p>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="text-xs font-medium text-faint">Span L (m)</span>
                  <NumberField
                    step="0.5"
                    min={0}
                    value={boSpan}
                    onChange={setBoSpan}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Uniform load w (kN/m, negative if upward)</span>
                  <NumberField
                    step="1"
                    value={boUdl}
                    onChange={setBoUdl}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Flexural rigidity EI (kN·m², assumed)</span>
                  <NumberField
                    step="1000"
                    min={0}
                    value={boEI}
                    onChange={setBoEI}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
              </div>
            </div>

            {!inputsValid ? (
              <p className="flex items-start gap-2 text-xs text-danger">
                <Icon name="shield" size={15} className="mt-px shrink-0" />
                Enter a positive span, a non-zero UDL (negative if upward), and a positive EI.
              </p>
            ) : (
              <p className="flex items-start gap-2 text-xs text-muted">
                <Icon name="cpu" size={15} className="mt-px shrink-0 text-faint" />
                The integration constants, midspan deflection and support slope are computed inside the
                sandboxed engine, not here in the browser.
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
                  <NumberField
                    step="0.5"
                    value={dsL0}
                    min={0}
                    onChange={setDsL0}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Initial DO deficit D₀ (mg/L)</span>
                  <NumberField
                    step="0.5"
                    value={dsD0}
                    min={0}
                    onChange={setDsD0}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Saturation DO (mg/L)</span>
                  <NumberField
                    step="0.1"
                    value={dsDoSat}
                    min={0}
                    onChange={setDsDoSat}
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
                  <NumberField
                    step="0.01"
                    value={dsKd}
                    min={0}
                    onChange={setDsKd}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Reaeration rate k_r (1/day)</span>
                  <NumberField
                    step="0.01"
                    value={dsKr}
                    min={0}
                    onChange={setDsKr}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Stream velocity u (m/s) — 0 to skip</span>
                  <NumberField
                    step="0.05"
                    value={dsVelocity}
                    min={0}
                    onChange={setDsVelocity}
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
                  <NumberField
                    step="0.1"
                    value={hjY1}
                    min={0}
                    onChange={setHjY1}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Unit discharge q (m²/s)</span>
                  <NumberField
                    step="0.5"
                    value={hjQ}
                    min={0}
                    onChange={setHjQ}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Gravity g (m/s²)</span>
                  <NumberField
                    step="0.01"
                    value={hjG}
                    min={0}
                    onChange={setHjG}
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
                <NumberField
                  step="1"
                  value={csSpecified}
                  min={0}
                  onChange={setCsSpecified}
                  className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-faint">Fractile factor k</span>
                <NumberField
                  step="0.01"
                  value={csFractileK}
                  min={0}
                  onChange={setCsFractileK}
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
                          <NumberField
                            step="1"
                            value={t.failureLoad}
                            min={0}
                            onChange={(v) => setConcreteSpecimen(i, v)}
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
                <NumberField
                  step="10"
                  value={flexSpan}
                  min={0}
                  onChange={setFlexSpan}
                  className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-faint">Prism width b (mm)</span>
                <NumberField
                  step="5"
                  value={flexWidth}
                  min={0}
                  onChange={setFlexWidth}
                  className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-faint">Prism depth d (mm)</span>
                <NumberField
                  step="5"
                  value={flexDepth}
                  min={0}
                  onChange={setFlexDepth}
                  className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-faint">Specified min f_r (MPa)</span>
                <NumberField
                  step="0.5"
                  value={flexSpecified}
                  min={0}
                  onChange={setFlexSpecified}
                  className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-faint">Fractile factor k</span>
                <NumberField
                  step="0.01"
                  value={flexFractileK}
                  min={0}
                  onChange={setFlexFractileK}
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
                          <NumberField
                            step="0.5"
                            value={t.failureLoad}
                            min={0}
                            onChange={(v) => setFlexSpecimen(i, v)}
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
                  <NumberField
                    step="1"
                    value={travStartE}
                    onChange={setTravStartE}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-faint">Northing N₀ (m)</span>
                  <NumberField
                    step="1"
                    value={travStartN}
                    onChange={setTravStartN}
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
                          <NumberField
                            step="0.0001"
                            value={l.bearing}
                            min={0}
                            max={360}
                            onChange={(v) => setTravLeg(i, "bearing", v)}
                            className="mono h-9 w-32 rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                          />
                        </td>
                        <td className="py-1.5 pr-3">
                          <NumberField
                            step="0.001"
                            value={l.length}
                            min={0}
                            onChange={(v) => setTravLeg(i, "length", v)}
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
                <NumberField
                  step="1"
                  min={0}
                  value={travMinPrecision}
                  onChange={setTravMinPrecision}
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
                    ["Specimens", `${specimens.filter((s) => isPos(s.cellPressure)).length} (raw σ₃, R, ΔL, u)`],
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
                          .sort((a, b) => (a.position ?? 0) - (b.position ?? 0))
                          .map((s) => `${s.kind} @ ${s.position ?? 0} m`)
                          .join(", ")} · ${
                          beamDet.state === "determinate"
                            ? "statically determinate (transverse)"
                            : beamDet.state === "indeterminate"
                              ? `indeterminate (degree ${beamDet.r - 2} transverse)`
                              : "unstable (mechanism)"
                        }`,
                      ],
                      ["Span", `${span} m`],
                      ["Uniform load", isPos(udl) ? `${udl} kN/m (full span)` : "none"],
                      [
                        "Distributed bands",
                        beamBands.length
                          ? beamBands
                              .map((b) =>
                                b.wEnd == null || Math.abs(b.wEnd - (b.wStart ?? 0)) < 1e-9
                                  ? `${b.wStart ?? 0} kN/m over ${b.start ?? 0}–${b.end ?? 0} m`
                                  : `${b.wStart ?? 0}→${b.wEnd ?? 0} kN/m over ${b.start ?? 0}–${b.end ?? 0} m`,
                              )
                              .join("; ")
                          : "none",
                      ],
                      [
                        "Point loads",
                        loads.length
                          ? `${loads.length} (${loads.map((l) => `${l.magnitude ?? 0} kN @ ${l.position ?? 0} m`).join(", ")})`
                          : "none",
                      ],
                      [
                        "Applied moments",
                        beamMoments.length
                          ? beamMoments.map((m) => `${m.magnitude ?? 0} kN·m @ ${m.position ?? 0} m`).join(", ")
                          : "none",
                      ],
                      [
                        "Section & deflection",
                        beamResolvedEI != null
                          ? `E ${beamE} GPa · I ${(beamResolvedI ?? 0).toExponential(3)} m⁴${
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
                          ["Mould", `m₁ ${mouldMass ?? 0} g · V ${mouldVolume ?? 0} cm³`],
                          ["Compaction points", `${compTrials.length} raw weighings`],
                          ["Specific gravity Gₛ", `${specificGravity ?? 0}`],
                          ["Density of water ρ_w", `${waterDensity ?? 0} Mg/m³`],
                        ]
                      : method === "particle-size"
                        ? [
                            ["Domain", cfg.domainName],
                            ["Method", `${cfg.name} · ${cfg.moduleKey} v${cfg.version}`],
                            ["Standard", standard],
                            ["Sieves", `${sieves.filter((s) => isPos(s.size)).length} apertures`],
                            ["Pan (fines)", isPos(panMass) ? `${panMass} g` : "none"],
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
                                `${shearSpecimens.filter((s) => isPos(s.normalLoad) && isPos(s.shearRingReading)).length} (raw N, R → peak strength)`,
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
                                    ? `M_Ed = ${rcMEd} kN·m${isPos(rcDPrime) ? ` · d′ = ${rcDPrime} mm` : ""}`
                                    : `A_s = ${rcAs} mm²${isPos(rcAsPrime) ? ` · A_s′ = ${rcAsPrime} mm² @ d′ = ${rcDPrime} mm` : ""}`,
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
                            : method === "pad-footing"
                            ? [
                                ["Domain", cfg.domainName],
                                ["Method", `${cfg.name} · ${cfg.moduleKey} v${cfg.version}`],
                                ["Standard", pdCode === "ACI" ? "ACI 318 (Building Code Requirements for Structural Concrete)" : standard],
                                [
                                  "Code · solve for",
                                  `${rcCodeLabel(pdCode)} · ${pdSolveFor === "check" ? "check a given footing" : "design (size plan + steel)"}`,
                                ],
                                [
                                  "Load · pressure",
                                  `N_Ed = ${pdNEd} kN · q_allow = ${pdQAllow} kPa`,
                                ],
                                [
                                  "Column · depth",
                                  `b_c = ${pdBc} mm${isPos(pdHc) ? ` · h_c = ${pdHc} mm` : " (square)"} · d = ${pdD} mm${isPos(pdH) ? ` · h = ${pdH} mm` : ""}`,
                                ],
                                ...(pdSolveFor === "check"
                                  ? [
                                      [
                                        "Footing · steel",
                                        `${pdB} × ${isPos(pdL) ? pdL : pdB} mm · A_s,prov = ${pdAsProv} mm²${isPos(pdAsProvL) ? ` / ${pdAsProvL} mm²` : ""}`,
                                      ] as [string, string],
                                    ]
                                  : []),
                                [
                                  "Materials",
                                  pdCode === "ACI"
                                    ? `f′_c = ${pdFck} MPa · f_y = ${pdFyk} MPa`
                                    : pdCode === "BS8110"
                                      ? `f_cu = ${pdFck} MPa · f_y = ${pdFyk} MPa`
                                      : `f_ck = ${pdFck} MPa · f_yk = ${pdFyk} MPa`,
                                ],
                              ]
                            : method === "rc-slab"
                            ? [
                                ["Domain", cfg.domainName],
                                ["Method", `${cfg.name} · ${cfg.moduleKey} v${cfg.version}`],
                                ["Standard", slCode === "ACI" ? "ACI 318 (Building Code Requirements for Structural Concrete)" : standard],
                                [
                                  "Code · solve for",
                                  `${rcCodeLabel(slCode)} · ${slSolveFor === "check" ? "check a given slab" : "design (size depth + steel)"}`,
                                ],
                                [
                                  "Support · span · load",
                                  `${slSupport === "one_end_continuous" ? "one end continuous" : slSupport === "both_ends_continuous" ? "both ends continuous" : slSupport === "cantilever" ? "cantilever" : "simply supported"} · L = ${slL} mm · w_Ed = ${slWEd} kN/m²`,
                                ],
                                [
                                  "Depth",
                                  `d = ${slD} mm${isPos(slH) ? ` · h = ${slH} mm` : ""}`,
                                ],
                                ...(slSolveFor === "check"
                                  ? [
                                      [
                                        "Provided steel",
                                        `A_s,prov = ${slAsProv} mm²/m${isPos(slAsProvTrans) ? ` · A_s,prov,trans = ${slAsProvTrans} mm²/m` : ""}`,
                                      ] as [string, string],
                                    ]
                                  : []),
                                ...(isPos(slNEd) && isPos(slBc)
                                  ? [
                                      [
                                        "Punching",
                                        `N_Ed = ${slNEd} kN · b_c = ${slBc} mm${isPos(slHc) ? ` · h_c = ${slHc} mm` : " (square)"}`,
                                      ] as [string, string],
                                    ]
                                  : []),
                                [
                                  "Materials",
                                  slCode === "ACI"
                                    ? `f′_c = ${slFck} MPa · f_y = ${slFyk} MPa`
                                    : slCode === "BS8110"
                                      ? `f_cu = ${slFck} MPa · f_y = ${slFyk} MPa`
                                      : `f_ck = ${slFck} MPa · f_yk = ${slFyk} MPa`,
                                ],
                              ]
                            : method === "rc-slab-ddm"
                            ? [
                                ["Domain", cfg.domainName],
                                ["Method", `${cfg.name} · ${cfg.moduleKey} v${cfg.version}`],
                                ["Standard", standard],
                                [
                                  "Floor",
                                  `l_1 = ${ddmL1} mm · l_2 = ${ddmL2} mm · columns ${ddmC1} × ${ddmC2} mm · ${ddmSpans1} × ${ddmSpans2} spans`,
                                ],
                                [
                                  "Loads",
                                  `q_u = ${ddmQu} kN/m² · D = ${ddmD} kN/m² · L = ${ddmL} kN/m²`,
                                ],
                                [
                                  "Section",
                                  `h = ${ddmH} mm · d = ${ddmDepth} mm`,
                                ],
                                [
                                  "Materials",
                                  `f′_c = ${ddmFck} MPa · f_y = ${ddmFyk} MPa`,
                                ],
                                [
                                  "Result",
                                  "total static moment and its distribution along the span and across the strips, required steel per strip location, beam and punching shear, minimum thickness",
                                ],
                              ]
                            : method === "steel-beam"
                            ? [
                                ["Domain", cfg.domainName],
                                ["Method", `${cfg.name} · ${cfg.moduleKey} v${cfg.version}`],
                                ["Standard", standard],
                                [
                                  "Code · solve for",
                                  `${sbCode === "AISC" ? "AISC 360" : sbCode === "EC3" ? "EC3 (BS EN 1993-1-1)" : "BS 5950-1"} · ${sbSolveFor === "check" ? "check a given section" : "design (required section)"}`,
                                ],
                                [
                                  "Support · span · load",
                                  `${sbSupport === "one_end_continuous" ? "one end continuous" : sbSupport === "both_ends_continuous" ? "both ends continuous" : sbSupport === "cantilever" ? "cantilever" : "simply supported"} · L = ${sbL} mm${isPos(sbLb) && sbLb !== sbL ? ` · L_b = ${sbLb} mm` : ""} · w_Ed = ${sbWEd} kN/m${isPos(sbWSLS) ? ` · w_SLS = ${sbWSLS} kN/m` : ""}`,
                                ],
                                ...(sbSolveFor === "check"
                                  ? [
                                      [
                                        "Section",
                                        `${sbD} × ${sbBf} mm, t_f ${sbTf}, t_w ${sbTw} · S_x = ${sbSx} mm³ · I_x = ${sbIx} mm⁴`,
                                      ] as [string, string],
                                    ]
                                  : []),
                                [
                                  "Materials",
                                  sbCode === "AISC"
                                    ? `F_y = ${sbFy} MPa`
                                    : sbCode === "EC3"
                                      ? `f_y = ${sbFy} MPa`
                                      : `p_y = ${sbFy} MPa`,
                                ],
                                [
                                  "Limits",
                                  `deflection L/${sbDeflLimit ?? 0}${sbRestrained ? " · compression flange restrained (LTB skipped)" : ""}`,
                                ],
                              ]
                            : method === "tension-member"
                            ? [
                                ["Domain", cfg.domainName],
                                ["Method", `${cfg.name} · ${cfg.moduleKey} v${cfg.version}`],
                                ["Standard", standard],
                                [
                                  "Code",
                                  tnCode === "AISC" ? "AISC 360" : tnCode === "BS5950" ? "BS 5950-1" : "EC3 (BS EN 1993-1-1)",
                                ],
                                ["Bar", `${tnB} × ${tnT} mm`],
                                [
                                  "Materials",
                                  tnCode === "AISC"
                                    ? `F_y = ${tnFy} MPa · F_u = ${tnFu} MPa`
                                    : tnCode === "BS5950"
                                      ? `p_y = ${tnFy} MPa · f_u = ${tnFu} MPa`
                                      : `f_y = ${tnFy} MPa · f_u = ${tnFu} MPa`,
                                ],
                                [
                                  "Holes",
                                  (tnHoles ?? 0) > 0 ? `${tnHoles} × ⌀${tnD0} mm` : "none",
                                ],
                              ]
                            : method === "bolted-connection"
                            ? [
                                ["Domain", cfg.domainName],
                                ["Method", `${cfg.name} · ${cfg.moduleKey} v${cfg.version}`],
                                ["Standard", standard],
                                [
                                  "Code",
                                  cnCode === "AISC" ? "AISC 360" : cnCode === "BS5950" ? "BS 5950-1" : "EC3 (BS EN 1993-1-8)",
                                ],
                                [
                                  "Bolts",
                                  cnCode === "AISC"
                                    ? `${cnBolts} × M${cnD} ${cnBoltType}`
                                    : `${cnBolts} × M${cnD} grade ${cnGrade}`,
                                ],
                                [
                                  "Shear planes",
                                  cnPlanes === 2 ? "2 (double shear)" : "1 (single shear)",
                                ],
                                ["Hole", `d_0 = ${cnD0} mm · threads ${cnThreadsInPlane ? "in" : "out of"} the shear plane`],
                                [
                                  "Plate",
                                  `${cnB} × ${cnT} mm, ${cnCode === "AISC" ? "F_u" : "f_u"} ${cnFu} MPa`,
                                ],
                                ["Geometry", `e_1 ${cnE1} mm, e_2 ${cnE2} mm, p_1 ${cnP1} mm`],
                                ...(isPos(cnMemberKn)
                                  ? [["Member tension resistance", `${cnMemberKn} kN`] as [string, string]]
                                  : []),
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
                                      : `f_ck = ${rsFck} MPa · f_ywk = ${rsFywk} MPa · α_cc = ${rsAlphaCc}${isPos(rsAsl) ? ` · A_sl = ${rsAsl} mm²` : ""}`,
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
                                    `${concreteSpecimens.filter((s) => isPos(s.failureLoad)).length} (raw failure loads)`,
                                  ],
                                  [
                                    "Statistics",
                                    `k = ${csFractileK}${isPos(csSpecified) ? ` · specified f_ck ${csSpecified} MPa` : " · no class specified"}`,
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
                                            : `trapezoidal · b = ${mnB ?? 0} m · z = ${mnZ ?? 0}H:1V`,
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
                                    ["Start station", `E₀ ${travStartE ?? 0} m · N₀ ${travStartN ?? 0} m`],
                                    [
                                      "Legs",
                                      `${travLegs.filter((l) => isPos(l.length)).length} (bearing · length, closed loop)`,
                                    ],
                                    [
                                      "Minimum relative precision",
                                      isPos(travMinPrecision) ? `1:${travMinPrecision} (raw closure judged before adjustment)` : "Not supplied — precision reported without an acceptance check",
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
                                          isPos(dsVelocity)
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
                                        ["Gravity g", `${hjG ?? 0} m/s²`],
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
                                          `${flexSpecimens.filter((s) => isPos(s.failureLoad)).length} · k ${flexFractileK}${isPos(flexSpecified) ? ` · min f_r ${flexSpecified} MPa` : ""}`,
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
                                        ...(colSolveFor === "capacity" && isPos(colAxial)
                                          ? [["Applied load", `N_Ed ${colAxial} kN (utilisation check)`]]
                                          : []),
                                        colMethod === "euler"
                                          ? [
                                              "Yield check",
                                              isPos(colYield) ? `f_y ${colYield} MPa` : "not given (elastic only)",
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
                                          `N_Ed ${rcSecNEd} kN · M_Ed ${rcSecMEd} kN·m · V_Ed ${rcSecVEd} kN${(rcSecMEd ?? 0) === 0 && (rcSecVEd ?? 0) === 0 ? " (capacities only — no utilisation check)" : ""}`,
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
                                                ? `Q ${bcQ} kN · L/B ${bcLBRatio ?? 0}`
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
                                            : `c′ ${bcC ?? 0} kPa · φ′ ${bcPhi ?? 0}°`,
                                        ],
                                        ...(isNonNeg(bcWaterTableDepth)
                                          ? [["Water table", `d_w ${bcWaterTableDepth} m · γ_sat ${bcGammaSat ?? 0} kN/m³`]]
                                          : []),
                                        ...(isPos(bcAlpha) ? [["Load inclination", `α ${bcAlpha}° from vertical`]] : []),
                                        [
                                          "Safety",
                                          bcMethod === "ec7"
                                            ? `EC7 · γ_φ ${bcGammaPhi ?? 0} · γ_c ${bcGammaC ?? 0} · γ_cu ${bcGammaCu ?? 0}`
                                            : `FS ${bcFS ?? 0}`,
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
                                    : method === "pile-capacity"
                                    ? [
                                        ["Domain", cfg.domainName],
                                        ["Method", `${cfg.name} · ${cfg.moduleKey} v${cfg.version}`],
                                        [
                                          "Standard",
                                          pcCode === "ACI"
                                            ? "ACI 318 Ch. 13 (cap); α/β static methods (Das)"
                                            : pcCode === "EC7"
                                              ? "BS EN 1997-1 §7; BS EN 1992-1-1 §6.4 (cap)"
                                              : "BS 8004; BS 8110-1 §3.11 (cap)",
                                        ],
                                        [
                                          "Code · solve for",
                                          `${pcCode === "EC7" ? "Eurocode 7" : pcCode === "ACI" ? "ACI 318" : "BS 8004"} · ${pcSoil === "sand" ? "drained sand (β-method)" : "undrained clay (α-method)"} · ${pcSolveFor === "pile_length" ? "least pile length" : "capacity"}`,
                                        ],
                                        [
                                          "Pile",
                                          pcSolveFor === "pile_length"
                                            ? `⌀ ${pcD} m · required load Q ${pcQ} kN`
                                            : `⌀ ${pcD} m · L ${pcL} m${isPos(pcQ) ? ` · applied load Q ${pcQ} kN` : " · no applied load"}`,
                                        ],
                                        [
                                          "Strength",
                                          pcSoil === "sand"
                                            ? `φ′ ${pcPhi ?? 0}° · γ′ ${pcGammaEff ?? 0} kN/m³${isPos(pcBeta) ? ` · β ${pcBeta}` : " · β = Burland"}`
                                            : `c_u ${pcCu} kPa${isPos(pcCuBase) ? ` (base ${pcCuBase} kPa)` : ""} · α ${pcAlpha ?? 0.7} · N_c ${pcNc ?? 9}`,
                                        ],
                                        [
                                          "Safety",
                                          pcCode === "EC7"
                                            ? `EC7 · γ_cu ${pcGammaCu ?? 0} · γ_φ ${pcGammaPhi ?? 0} · ξ ${pcXi ?? 0} · γ_t ${pcGammaT ?? 0}`
                                            : `FS ${pcFS ?? 0}`,
                                        ],
                                        ...(isPos(pcCapB)
                                          ? [
                                              [
                                                "Pile cap",
                                                `${pcCapB} × ${isPos(pcCapL) ? pcCapL : pcCapB} mm on ${pcCapNPiles ?? "?"} piles at ${pcCapSpacing ?? "?"} mm · d ${pcCapD} mm · A_s,prov ${pcCapAsProv} mm²`,
                                              ] as [string, string],
                                            ]
                                          : []),
                                        [
                                          "Result",
                                          pcSolveFor === "pile_length"
                                            ? "least pile length L_req (rounded up to 0.5 m), shaft & end-bearing resistances, capacities at that length"
                                            : pcCode === "EC7"
                                              ? "shaft & end-bearing resistances, design resistance R_c;d, utilisation"
                                              : "shaft & end-bearing resistances, ultimate & allowable capacities, utilisation, mobilised FS",
                                        ],
                                      ]
                                    : method === "phase-relationships"
                                    ? [
                                        ["Domain", cfg.domainName],
                                        ["Method", `${cfg.name} · ${cfg.moduleKey} v${cfg.version}`],
                                        ["Standard", standard],
                                        [
                                          "Soil",
                                          `e = ${phE} · w = ${phW}% · G_s = ${phGs} · γ_w = ${phGammaW} kN/m³`,
                                        ],
                                        [
                                          "Result",
                                          "porosity, degree of saturation, dry and bulk unit weights",
                                        ],
                                      ]
                                    : method === "pile-group"
                                    ? [
                                        ["Domain", cfg.domainName],
                                        ["Method", `${cfg.name} · ${cfg.moduleKey} v${cfg.version}`],
                                        ["Standard", standard],
                                        [
                                          "Group",
                                          `${pgRows} × ${pgCols} = ${(pgRows ?? 0) * (pgCols ?? 0)} piles · spacing s = ${pgSpacing} m · ⌀ ${pgDiameter} m · L ${pgLength} m`,
                                        ],
                                        [
                                          "Single pile · soil",
                                          `Q_u = ${pgSingleQu} kN (given) · f_s = ${pgFs} kPa (given) · q_b = ${pgQb} kPa (given)`,
                                        ],
                                        [
                                          "Result",
                                          "sum of individual capacities, block shaft and base resistances, governing group capacity (ultimate — divide by the project FS for the allowable)",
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
                                          lepCondition === "at_rest" && isPos(lepK0)
                                            ? `K₀ ${lepK0} (given)${isPos(lepC) ? ` · c′ ${lepC} kPa` : ""}`
                                            : `φ′ ${lepPhi ?? 0}°${isPos(lepC) ? ` · c′ ${lepC} kPa` : ""}${
                                                lepCondition === "at_rest" ? ` · OCR ${lepOCR}` : ""
                                              }`,
                                        ],
                                        ...(isPos(lepBeta) ? [["Backfill slope", `β ${lepBeta}°`]] : []),
                                        ...(lepMethod === "coulomb"
                                          ? [
                                              [
                                                "Wall interface",
                                                `δ ${lepDelta ?? 0}°${isNonZero(lepWallBatter) ? ` · batter θ ${lepWallBatter}°` : ""}`,
                                              ],
                                            ]
                                          : []),
                                        ...(isPos(lepSurcharge) ? [["Surcharge", `q ${lepSurcharge} kPa`]] : []),
                                        ...(isNonNeg(lepWaterTableDepth)
                                          ? [["Water table", `d_w ${lepWaterTableDepth} m · γ_sat ${lepGammaSat} kN/m³`]]
                                          : []),
                                        ...(lepSolveFor === "wall_stability"
                                          ? [
                                              [
                                                "Gravity wall",
                                                `B ${lepBaseWidth} m · γ_wall ${lepWallUnitWeight} kN/m³${
                                                  isNonNeg(lepBaseFriction) ? ` · δ_b ${lepBaseFriction}°` : " · δ_b = φ′"
                                                }${isPos(lepBaseAdhesion) ? ` · c_b ${lepBaseAdhesion} kPa` : ""}${
                                                  isPos(lepPassiveToeDepth) ? ` · D_p ${lepPassiveToeDepth} m` : ""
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
                                                lepCondition === "active" && isPos(lepC) ? ", tension-crack depth z_c" : ""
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
                                          `φ′ ${ssPhi ?? 0}°${isPos(ssC) ? ` · c′ ${ssC} kPa` : " (cohesionless)"}`,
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
                                        ...(isPos(ssRu) ? [["Pore pressure", `rᵤ ${ssRu}`]] : []),
                                        ...(ssSeepageParallel
                                          ? [["Seepage", `parallel · γ_sat ${ssGammaSat ?? 0} kN/m³`]]
                                          : []),
                                        ...(isPos(ssSurcharge) ? [["Surcharge", `q ${ssSurcharge} kPa`]] : []),
                                        ...(ssSolveFor === "critical_height" && ssMethod !== "slices"
                                          ? [["Target FS", `${ssTargetFs ?? 0}`]]
                                          : []),
                                        [
                                          "Result",
                                          ssMethod === "slices"
                                            ? "Fellenius & Bishop factors of safety, driving moment ΣW·sinα, the trial circle & slice table"
                                            : ssSolveFor === "critical_height"
                                            ? `the critical ${ssMethod === "infinite" ? "slip depth z_c" : "height H_c"} at FS = ${ssTargetFs ?? 0}, with the FS-vs-angle curve`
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
                                          `e_max ${hcEMax ?? 0}${
                                            isPos(hcSideFrictionMax)
                                              ? ` · f_max ${hcSideFrictionMax}`
                                              : " · f_max from AASHTO speed table"
                                          }`,
                                        ],
                                        ...(isPos(hcSightDistance)
                                          ? [["Sight distance S", `${hcSightDistance} ${hcUnitSystem === "metric" ? "m" : "ft"}`]]
                                          : []),
                                        ...(isPos(hcLaneWidth) && isPos(hcRelativeGradient)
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
                                            isPos(hcSightDistance) ? "; sight-line clearance M" : ""
                                          }${
                                            isPos(hcLaneWidth) && isPos(hcRelativeGradient) ? "; super-elevation runoff length L_r" : ""
                                          }`,
                                        ],
                                      ]
                                    : method === "pavement-traffic"
                                    ? [
                                        ["Domain", cfg.domainName],
                                        ["Method", `${cfg.name} · ${cfg.moduleKey} v${cfg.version}`],
                                        ["Standard", standard],
                                        [
                                          "Traffic",
                                          `AADT = ${ptAADT} veh/day · ${ptPctHeavy}% heavy`,
                                        ],
                                        [
                                          "Distribution",
                                          `DD = ${ptDD ?? 0.5} · LDF = ${ptLDF ?? 0.8} · TF = ${ptTF} ESALs/HV`,
                                        ],
                                        [
                                          "Growth · life",
                                          `r = ${ptGrowth}%/year · n = ${ptLife} years`,
                                        ],
                                        [
                                          "Result",
                                          "daily ESALs in the design lane, growth factor and design ESALs W18",
                                        ],
                                      ]
                                    : method === "pavement-flexible"
                                    ? [
                                        ["Domain", cfg.domainName],
                                        ["Method", `${cfg.name} · ${cfg.moduleKey} v${cfg.version}`],
                                        ["Standard", standard],
                                        [
                                          "Design traffic · subgrade",
                                          `W18 = ${pvW18} ESALs · CBR = ${pvCBR}%`,
                                        ],
                                        [
                                          "Reliability · serviceability",
                                          `R = ${pvReliability ?? 90}% · S0 = ${pvS0 ?? 0.45} · p0/pt = ${pvP0 ?? 4.2}/${pvPt ?? 2.5}`,
                                        ],
                                        [
                                          "Layers",
                                          `surface ${pvD1} mm (a1 = ${pvA1})${
                                            isPos(pvD2)
                                              ? ` · base ${pvD2} mm (a2 = ${pvA2 ?? 0.14}, m2 = ${pvM2 ?? 1.0})`
                                              : ""
                                          }${
                                            isPos(pvD3)
                                              ? ` · subbase ${pvD3} mm (a3 = ${pvA3 ?? 0.11}, m3 = ${pvM3 ?? 1.0})`
                                              : ""
                                          }`,
                                        ],
                                        [
                                          "Result",
                                          "subgrade modulus, required and provided structural numbers, margin and utilisation",
                                        ],
                                      ]
                                    : method === "pavement-rigid"
                                    ? [
                                        ["Domain", cfg.domainName],
                                        ["Method", `${cfg.name} · ${cfg.moduleKey} v${cfg.version}`],
                                        ["Standard", standard],
                                        [
                                          "Slab · subgrade",
                                          `E = ${prE ?? 30000} MPa · h = ${prH} mm · k = ${prK} MPa/mm · μ = ${prMu ?? 0.15}`,
                                        ],
                                        [
                                          "Load",
                                          `P = ${prP} kN · a = ${prA ?? 150} mm · f_r = ${prFr} MPa`,
                                        ],
                                        [
                                          "Result",
                                          "radius of relative stiffness, interior/edge/corner stresses and their ratios against f_r",
                                        ],
                                      ]
                                    : method === "rapid-sand-filter"
                                    ? [
                                        ["Domain", cfg.domainName],
                                        ["Method", `${cfg.name} · ${cfg.moduleKey} v${cfg.version}`],
                                        ["Standard", standard],
                                        [
                                          "Mode",
                                          wfSolveFor === "check"
                                            ? "Check given beds"
                                            : "Design — size the beds",
                                        ],
                                        [
                                          "Flow · rate · beds",
                                          `Q = ${wfFlow} m³/day · v = ${wfRate} m/h · n = ${wfNBeds} beds`,
                                        ],
                                        ...(wfSolveFor === "check"
                                          ? [["Area per bed A_f", `${wfBedArea} m²`]]
                                          : []),
                                        [
                                          "Backwash",
                                          `${wfBackwashRate ?? 30} m/h for ${wfBackwashMin ?? 10} min · ${wfBackwashesPerDay ?? 1} per bed per day`,
                                        ],
                                        [
                                          "Result",
                                          "total filter area, area per bed, actual rate, rate with one bed out and backwash water",
                                        ],
                                      ]
                                    : method === "disinfection-ct"
                                    ? [
                                        ["Domain", cfg.domainName],
                                        ["Method", `${cfg.name} · ${cfg.moduleKey} v${cfg.version}`],
                                        ["Standard", standard],
                                        [
                                          "Flow · dose",
                                          `Q = ${wdFlow} m³/day · demand = ${wdDemand} mg/L · residual = ${wdResidual} mg/L`,
                                        ],
                                        [
                                          "Contact · required CT",
                                          `t = ${wdContactMin} min · CT_req = ${wdCtReq} mg·min/L (given)`,
                                        ],
                                        [
                                          "Result",
                                          "chlorine dose, CT achieved, margin over the requirement and daily chlorine use",
                                        ],
                                      ]
                                    : method === "rational-runoff"
                                    ? [
                                        ["Domain", cfg.domainName],
                                        ["Method", `${cfg.name} · ${cfg.moduleKey} v${cfg.version}`],
                                        ["Standard", standard],
                                        [
                                          "Catchment",
                                          `A = ${hrArea} km² · C = ${hrCoeff}`,
                                        ],
                                        [
                                          "Flow path · slope",
                                          `L = ${hrFlowPath} m · S = ${hrSlope}`,
                                        ],
                                        [
                                          "Design intensity",
                                          `i = ${hrIntensity} mm/hr (IDF, duration = Tc)`,
                                        ],
                                        [
                                          "Result",
                                          "time of concentration, peak discharge and specific discharge",
                                        ],
                                      ]
                                    : method === "unit-hydrograph"
                                    ? [
                                        ["Domain", cfg.domainName],
                                        ["Method", `${cfg.name} · ${cfg.moduleKey} v${cfg.version}`],
                                        ["Standard", standard],
                                        [
                                          "Storm · losses",
                                          `P = ${hhRainfall} mm · L = ${hhLosses} mm`,
                                        ],
                                        [
                                          "Catchment · base time",
                                          `A = ${hhArea} km² · T_b = ${hhBaseTime} hr`,
                                        ],
                                        [
                                          "Result",
                                          "rainfall excess, runoff volume, peak discharge and average flow",
                                        ],
                                      ]
                                    : method === "flood-frequency"
                                    ? [
                                        ["Domain", cfg.domainName],
                                        ["Method", `${cfg.name} · ${cfg.moduleKey} v${cfg.version}`],
                                        ["Standard", standard],
                                        [
                                          "Record",
                                          `mean = ${hfMean} m³/s · s = ${hfStd} m³/s · n = ${hfNYears} years`,
                                        ],
                                        [
                                          "Return period",
                                          `T = ${hfReturnPeriod} years`,
                                        ],
                                        [
                                          "Result",
                                          "Gumbel scale and location, reduced variate and the T-year flood",
                                        ],
                                      ]
                                    : method === "infiltration"
                                    ? [
                                        ["Domain", cfg.domainName],
                                        ["Method", `${cfg.name} · ${cfg.moduleKey} v${cfg.version}`],
                                        ["Standard", standard],
                                        [
                                          "Storm · runoff",
                                          `P = ${hiRainfall} mm over ${hiDuration} hr · R = ${hiRunoff} mm`,
                                        ],
                                        [
                                          "Result",
                                          "total losses and the Φ-index",
                                        ],
                                      ]
                                    : method === "hydrostatic-pressure"
                                    ? [
                                        ["Domain", cfg.domainName],
                                        ["Method", `${cfg.name} · ${cfg.moduleKey} v${cfg.version}`],
                                        ["Standard", standard],
                                        [
                                          "Fluid · depth",
                                          `ρ = ${hpRho} kg/m³ · g = ${hpG} m/s² · h = ${hpDepth} m · p_atm = ${hpPatm} kPa`,
                                        ],
                                        [
                                          "Gate",
                                          `${hpGateHeight} m tall × ${hpGateWidth} m wide, top ${hpTopDepth} m below the surface`,
                                        ],
                                        [
                                          "Result",
                                          "gauge pressure at the depth, centroid pressure, total gate force, absolute pressure and pressure head",
                                        ],
                                      ]
                                    : method === "venturi-meter"
                                    ? [
                                        ["Domain", cfg.domainName],
                                        ["Method", `${cfg.name} · ${cfg.moduleKey} v${cfg.version}`],
                                        ["Standard", standard],
                                        [
                                          "Meter",
                                          `D₁ = ${vnD1} m → D₂ = ${vnD2} m · Q = ${vnDischarge} m³/s`,
                                        ],
                                        [
                                          "Fluid",
                                          `ρ = ${vnRho} kg/m³ · g = ${vnG} m/s²`,
                                        ],
                                        [
                                          "Result",
                                          "upstream and throat velocities, pressure drop and head difference",
                                        ],
                                      ]
                                    : method === "axial-stress"
                                    ? [
                                        ["Domain", cfg.domainName],
                                        ["Method", `${cfg.name} · ${cfg.moduleKey} v${cfg.version}`],
                                        ["Standard", standard],
                                        [
                                          "Bar",
                                          `P = ${axLoad} kN (${Number(axLoad) < 0 ? "compression" : "tension"}) · A = ${axArea} mm² · L = ${axLength} m`,
                                        ],
                                        [
                                          "Material",
                                          `E = ${axModulus} GPa · f_y = ${axYield} MPa (S275 steel)`,
                                        ],
                                        [
                                          "Result",
                                          "axial stress, strain and extension, checked against the yield strength",
                                        ],
                                      ]
                                    : method === "bending-stress"
                                    ? [
                                        ["Domain", cfg.domainName],
                                        ["Method", `${cfg.name} · ${cfg.moduleKey} v${cfg.version}`],
                                        ["Standard", standard],
                                        [
                                          "Moment · section",
                                          `M = ${bnMoment} kN·m (${Number(bnMoment) < 0 ? "hogging" : "sagging"}) · rectangle, b = ${bnWidth} mm, d = ${bnDepth} mm`,
                                        ],
                                        [
                                          "Result",
                                          "second moment of area, section modulus and maximum bending stress",
                                        ],
                                      ]
                                    : method === "shear-stress"
                                    ? [
                                        ["Domain", cfg.domainName],
                                        ["Method", `${cfg.name} · ${cfg.moduleKey} v${cfg.version}`],
                                        ["Standard", standard],
                                        [
                                          "Shear · section",
                                          `V = ${ssShear} kN · rectangle, b = ${ssWidth} mm, d = ${ssDepth} mm`,
                                        ],
                                        [
                                          "Result",
                                          "average and maximum shear stress (1.5× average at the neutral axis)",
                                        ],
                                      ]
                                    : method === "torsion"
                                    ? [
                                        ["Domain", cfg.domainName],
                                        ["Method", `${cfg.name} · ${cfg.moduleKey} v${cfg.version}`],
                                        ["Standard", standard],
                                        [
                                          "Shaft",
                                          `T = ${toTorque} kN·m · solid circular, d = ${toDiameter} mm · L = ${toLength} m`,
                                        ],
                                        ["Material", `G = ${toShearModulus} GPa (steel)`],
                                        [
                                          "Result",
                                          "polar second moment, maximum shear stress and angle of twist",
                                        ],
                                      ]
                                    : method === "beam-calculus"
                                    ? [
                                        ["Domain", cfg.domainName],
                                        ["Method", `${cfg.name} · ${cfg.moduleKey} v${cfg.version}`],
                                        ["Standard", standard],
                                        [
                                          "Beam",
                                          `L = ${bcSpan} m · full-span UDL, w = ${bcUdl} kN/m · n = ${bcIntervals} intervals`,
                                        ],
                                        [
                                          "Result",
                                          "reactions, maximum moment and the areas under the shear and moment diagrams (exact, trapezoidal and Simpson)",
                                        ],
                                      ]
                                    : method === "linear-system-2x2"
                                    ? [
                                        ["Domain", cfg.domainName],
                                        ["Method", `${cfg.name} · ${cfg.moduleKey} v${cfg.version}`],
                                        ["Standard", standard],
                                        [
                                          "Equation (1)",
                                          `${mxA1 === 1 ? "x" : mxA1 === -1 ? "−x" : `${mxA1}x`}${mxB1 === 0 ? "" : mxB1 === 1 ? " + y" : mxB1 === -1 ? " − y" : mxB1 != null && mxB1 > 0 ? ` + ${mxB1}y` : ` − ${-(mxB1 ?? 0)}y`} = ${mxC1}`,
                                        ],
                                        [
                                          "Equation (2)",
                                          `${mxA2 === 1 ? "x" : mxA2 === -1 ? "−x" : `${mxA2}x`}${mxB2 === 0 ? "" : mxB2 === 1 ? " + y" : mxB2 === -1 ? " − y" : mxB2 != null && mxB2 > 0 ? ` + ${mxB2}y` : ` − ${-(mxB2 ?? 0)}y`} = ${mxC2}`,
                                        ],
                                        [
                                          "Result",
                                          "determinant, x by Cramer's rule and y by substitution, checked by substitution in both equations",
                                        ],
                                      ]
                                    : method === "beam-ode"
                                    ? [
                                        ["Domain", cfg.domainName],
                                        ["Method", `${cfg.name} · ${cfg.moduleKey} v${cfg.version}`],
                                        ["Standard", standard],
                                        [
                                          "Beam",
                                          `L = ${boSpan} m · full-span UDL, w = ${boUdl} kN/m · EI = ${boEI} kN·m² (assumed)`,
                                        ],
                                        ["Supports", "Pin (A) + roller (B) — deflection zero at both ends"],
                                        [
                                          "Result",
                                          "first integration constant, midspan deflection and slope at the left support",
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
                                              ["Roughness ε", `${pfRoughness ?? 0} mm`],
                                              ["Viscosity ν", `${pfNu} m²/s`],
                                            ]
                                          : [["Coefficient C", `${pfHwC}`]]),
                                        ...(isPos(pfMinorK) ? [["Minor losses ΣK", `${pfMinorK}`]] : []),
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
                                          isPos(sedFluidDensity) || isPos(sedFluidViscosity)
                                            ? `${isPos(sedFluidDensity) ? `ρ = ${sedFluidDensity} kg/m³` : `ρ from ${sedTemperature ?? 0} °C`} · ${isPos(sedFluidViscosity) ? `μ = ${sedFluidViscosity} Pa·s` : `μ from ${sedTemperature ?? 0} °C`}`
                                            : `water at ${sedTemperature ?? 0} °C`,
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
                                                  : `${sedLength ?? 0} × ${sedWidth ?? 0} m (A = ${(sedLength ?? 0) * (sedWidth ?? 0)} m²)`,
                                              ],
                                            ]
                                          : []),
                                        ...(sedSolveFor !== "velocity" && isPos(sedDepth)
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
                                              ...(isPos(lvlPermissibleMm)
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
                                                isPos(consSigmaF)
                                                  ? `σ'₀ ${consSigma0} kPa → σ'f ${consSigmaF} kPa`
                                                  : `σ'₀ ${consSigma0} kPa + Δσ' ${consDeltaSigma} kPa`,
                                              ],
                                              ...(consMethod === "index"
                                                ? [
                                                    [
                                                      "Soil compressibility",
                                                      `e₀ ${consE0} · Cc ${consCc}${isPos(consCr) ? ` · Cr ${consCr}` : " · Cr = Cc/10"}`,
                                                    ],
                                                    isPos(consSigmaP)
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
                                              ...(isPos(consE0) &&
                                              isPos(consSigma0) &&
                                              isPos(consCc) &&
                                              (isPos(consDeltaSigma) || isPos(consSigmaF))
                                                ? [
                                                    [
                                                      "S(t) soil",
                                                      `e₀ ${consE0} · Cc ${consCc} · ${
                                                        isPos(consSigmaF)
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
                                          `g₁ = ${vcG1} % · g₂ = ${vcG2} % ((vcG1 ?? 0) > (vcG2 ?? 0) ? "crest" : "sag")`,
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
