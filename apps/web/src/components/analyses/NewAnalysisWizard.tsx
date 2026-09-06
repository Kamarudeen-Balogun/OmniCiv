"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import type { Route } from "next";
import { useSearchParams } from "next/navigation";
import { Icon, type IconName } from "@/components/ui/Icon";
import { useToast } from "@/components/ui/Toast";
import { Chip } from "@/components/ui/Chip";
import { VerifiablePanel } from "@/components/compute/VerifiablePanel";
import { EngineWakePanel } from "@/components/engine/EngineWakePanel";
import { EngineWakeInline } from "@/components/engine/EngineWakeInline";
import { TRIAXIAL_EXAMPLE } from "@/lib/compute/triaxial-example";
import { BEAM_EXAMPLE } from "@/lib/compute/beam-example";
import { ATTERBERG_EXAMPLE } from "@/lib/compute/atterberg-example";
import { COMPACTION_EXAMPLE } from "@/lib/compute/compaction-example";
import { PARTICLE_SIZE_EXAMPLE } from "@/lib/compute/particle-size-example";
import { DIRECT_SHEAR_EXAMPLE } from "@/lib/compute/direct-shear-example";
import { RC_BEAM_FLEXURE_EXAMPLE } from "@/lib/compute/rc-beam-flexure-example";
import { MANNING_EXAMPLE } from "@/lib/compute/manning-example";
import { CONCRETE_STRENGTH_EXAMPLE } from "@/lib/compute/concrete-strength-example";
import { TRAVERSE_BOWDITCH_EXAMPLE } from "@/lib/compute/traverse-bowditch-example";
import { CIRCULAR_CURVE_EXAMPLE } from "@/lib/compute/circular-curve-example";
import { VERTICAL_CURVE_EXAMPLE } from "@/lib/compute/vertical-curve-example";
import { DO_SAG_EXAMPLE } from "@/lib/compute/do-sag-example";
import { HYDRAULIC_JUMP_EXAMPLE } from "@/lib/compute/hydraulic-jump-example";
import { FLEXURAL_STRENGTH_EXAMPLE } from "@/lib/compute/flexural-strength-example";
import { COLUMN_BUCKLING_EXAMPLE } from "@/lib/compute/column-buckling-example";
import { RC_BEAM_SHEAR_EXAMPLE } from "@/lib/compute/rc-beam-shear-example";
import { RC_COLUMN_EXAMPLE } from "@/lib/compute/rc-column-example";
import type { WorkedExample } from "@/lib/compute/types";
import type { ComputeBody, ComputeUnavailable } from "@/lib/compute/run";
import { DOMAINS, METHODS } from "@/lib/data/methods";
import { ImportTrials } from "@/components/analyses/ImportTrials";
import { AddToReportMenu } from "@/components/reports/AddToReportMenu";
import { saveAnalysisAction, saveAnalysisToNewProjectAction } from "@/app/(app)/analyses/new/actions";

const STEPS = [
  { title: "Domain", desc: "Engineering discipline" },
  { title: "Method", desc: "Compute module" },
  { title: "Standard", desc: "Governing basis" },
  { title: "Inputs", desc: "Measured values" },
  { title: "Review", desc: "Confirm before computing" },
  { title: "Run", desc: "Deterministic result" },
];

type MethodKey =
  | "triaxial"
  | "beam"
  | "atterberg"
  | "compaction"
  | "particle-size"
  | "direct-shear"
  | "rc-beam-flexure"
  | "manning"
  | "concrete-strength"
  | "traverse-bowditch"
  | "circular-curve"
  | "vertical-curve"
  | "do-sag"
  | "hydraulic-jump"
  | "flexural-strength"
  | "rc-beam-shear"
  | "column-buckling"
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
    version: "0.3.0",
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
  "rc-beam-flexure": {
    alias: "rc-beam-flexure",
    moduleKey: "struct.rc_beam_flexure",
    version: "0.1.0",
    domainKey: "structural",
    domainName: "Structural",
    domainIcon: "cube",
    name: "RC beam flexure (M_Rd, EC2)",
    summary:
      "Solves the ultimate moment of resistance of a singly-reinforced rectangular section with the EC2 rectangular stress block: the neutral-axis depth from equilibrium, a ductility check, and M_Rd as the steel force over the lever arm.",
    outputs: "M_Rd, x, z, x_over_d, rho",
    standardHeader: "Governing standard",
    standard: RC_BEAM_FLEXURE_EXAMPLE.provenance.standard,
    standardBlurb:
      "BS EN 1992-1-1 (Eurocode 2) §6.1 — bending of reinforced-concrete sections at the ultimate limit state. The clause is attached to the analysis and cited on every number the engine returns, before any computation runs.",
    example: RC_BEAM_FLEXURE_EXAMPLE,
  },
  "rc-beam-shear": {
    alias: "rc-beam-shear",
    moduleKey: "struct.rc_beam_shear",
    version: "0.1.0",
    domainKey: "structural",
    domainName: "Structural",
    domainIcon: "cube",
    name: "RC beam shear (any section, EC2 / ACI)",
    summary:
      "Designs or checks the shear reinforcement of any RC section by the EC2 variable-strut-inclination truss or the ACI 318 V_c + V_s model. Solve for the required links A_sw/s given a design shear, or the shear resistance V_Rd given the links — with the strut angle θ, the web-crushing limit and the code minimum all worked through.",
    outputs: "V_Rd, A_sw/s, θ, V_Rd,max, V_c, V_s",
    standardHeader: "Governing standard",
    standard: RC_BEAM_SHEAR_EXAMPLE.provenance.standard,
    standardBlurb:
      "BS EN 1992-1-1 (Eurocode 2) §6.2 — shear, on the variable-strut-inclination truss; ACI 318 §22.5 for the V_c + V_s alternative. The clause is attached to the analysis and cited on every number the engine returns, before any computation runs.",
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
  "rc-column": {
    alias: "rc-column",
    moduleKey: "struct.rc_column",
    version: "0.1.0",
    domainKey: "structural",
    domainName: "Structural",
    domainIcon: "cube",
    name: "RC column N–M interaction (any section, EC2 / ACI)",
    summary:
      "Builds the axial–moment (N–M) interaction diagram of a short RC column from strain compatibility — squash load, balanced point, pure bending and pure tension anchors — for a rectangular or circular section by EC2 or ACI 318. Solve for the moment capacity M_Rd at a given axial load, or check a demand pair (N_Ed, M_Ed) against the envelope.",
    outputs: "M_Rd, N_bal, M_bal, N_0, M_0, utilization",
    standardHeader: "Governing standard",
    standard: RC_COLUMN_EXAMPLE.provenance.standard,
    standardBlurb:
      "BS EN 1992-1-1 (Eurocode 2) §6.1 — combined axial force and bending of RC sections; ACI 318 §22.4 for the US strength-reduction alternative. The clause is attached to the analysis and cited on every number the engine returns, before any computation runs.",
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
// A support and its restraint. Pin/roller carry a vertical reaction (r = 1);
// a fixed (built-in) end also carries a moment (r = 2). Determinacy compares
// Σr against the two planar equilibrium equations.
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
function beamDeterminacy(supports: BeamSupportRow[]): {
  r: number;
  state: "mechanism" | "determinate" | "indeterminate";
} {
  const r = supports.reduce((sum, s) => sum + SUPPORT_R[s.kind], 0);
  return { r, state: r < 2 ? "mechanism" : r === 2 ? "determinate" : "indeterminate" };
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

// Human-readable effective-length labels for the column end restraints, keyed by
// the engine's end_condition values (struct.column_buckling). Shown on the review
// step; the engine owns the actual K factors.
const COL_END_LABELS: Record<string, string> = {
  pinned_pinned: "pinned–pinned (K = 1.0)",
  fixed_fixed: "fixed–fixed (K = 0.5)",
  fixed_pinned: "fixed–pinned (K = 0.7)",
  fixed_free: "fixed–free (K = 2.0)",
};

export type WizardProject = { id: string; name: string };

/** Save-to-project outcome shown inline under the result. */
type SaveState =
  | { kind: "idle" }
  | { kind: "saved"; projectSlug: string; projectName: string; analysisSlug: string }
  | { kind: "error"; message: string; canWake?: boolean };

export function NewAnalysisWizard({ projects }: { projects: WizardProject[] }) {
  const params = useSearchParams();
  const rawMethod = params.get("method") ?? "";
  const initialMethod: MethodKey = rawMethod in METHOD_CONFIGS ? (rawMethod as MethodKey) : "triaxial";

  const [step, setStep] = useState(0);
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
  // Defaults reproduce the golden example (M_Rd = 247.56 kN·m).
  const [rcCode, setRcCode] = useState<"EC2" | "ACI">("EC2");
  const [rcShape, setRcShape] = useState<"rectangular" | "T" | "L">("rectangular");
  const [rcSolveFor, setRcSolveFor] = useState<"moment" | "steel">("moment");
  const [rcB, setRcB] = useState<number>(300);
  const [rcD, setRcD] = useState<number>(450);
  const [rcAs, setRcAs] = useState<number>(1470);
  const [rcFck, setRcFck] = useState<number>(30);
  const [rcFyk, setRcFyk] = useState<number>(500);
  const [rcBf, setRcBf] = useState<number>(1000);
  const [rcHf, setRcHf] = useState<number>(150);
  const [rcBw, setRcBw] = useState<number>(300);
  const [rcAsPrime, setRcAsPrime] = useState<number>(0);
  const [rcDPrime, setRcDPrime] = useState<number>(50);
  const [rcMEd, setRcMEd] = useState<number>(247.56);

  // RC beam shear (struct.rc_beam_shear) inputs — a single section (scalars).
  // Defaults reproduce the EC2 golden example: b_w = 300, d = 500, V_Ed = 400 kN,
  // f_ck = 30, f_ywk = 500, A_sl = 1470 → θ = 21.8°, A_sw/s = 0.8178 mm²/mm,
  // V_Rd = 400 kN (design mode).
  const [rsCode, setRsCode] = useState<"EC2" | "ACI">("EC2");
  const [rsShape, setRsShape] = useState<"rectangular" | "T" | "L">("rectangular");
  const [rsSolveFor, setRsSolveFor] = useState<"links" | "capacity">("links");
  const [rsBw, setRsBw] = useState<number>(300);
  const [rsD, setRsD] = useState<number>(500);
  const [rsFck, setRsFck] = useState<number>(30);
  const [rsFywk, setRsFywk] = useState<number>(500);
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

  // RC column N–M interaction (struct.rc_column) inputs — a single section.
  // Defaults reproduce the flagship EC2 golden: 300×500 rectangular, As1 = As2 =
  // 1470, cover 50, N_Ed = 1107.57 (the balanced point) → M_Rd = 408.0 kN·m.
  const [rcolCode, setRcolCode] = useState<"EC2" | "ACI">("EC2");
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
  const [rcolFck, setRcolFck] = useState<number>(30); // concrete strength f_ck / f'_c (MPa)
  const [rcolFyk, setRcolFyk] = useState<number>(500); // steel yield f_yk / f_y (MPa)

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

  // Circular-curve (svy.circular_curve) geometry — scalar. Defaults reproduce the
  // golden example: Δ = 60°, R = 300 m, PI at chainage 1000 m, pegs every 20 m
  // → T = 173.205 m, L = 314.159 m, PC at 826.795, PT at 1140.954, E = 46.410 m,
  // and the deflection schedule closes on Δ/2 = 30°00′00″ at the PT.
  const [ccDelta, setCcDelta] = useState<number>(60);
  const [ccRadius, setCcRadius] = useState<number>(300);
  const [ccPiStation, setCcPiStation] = useState<number>(1000);
  const [ccInterval, setCcInterval] = useState<number>(20);

  const [ran, setRan] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<WorkedExample | null>(null);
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

  const standard = cfg.standard;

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
      const matOk = rsBw > 0 && rsD > 0 && rsFck > 0 && rsFywk > 0;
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
    if (method === "do-sag")
      return dsL0 > 0 && dsKd > 0 && dsKr > 0 && dsDoSat > 0;
    if (method === "hydraulic-jump") return hjY1 > 0 && hjQ > 0;
    return llTrials.length >= 2 && plTrials.length >= 1; // atterberg
  }, [method, triaxDiameter, triaxLength, triaxRing, specimens, span, loads.length, udl, beamBands.length, beamMoments.length, beamDet.state, llTrials.length, plTrials.length, compTrials.length, sieves, shearSpecimens, boxSide, provingRing, rcB, rcD, rcAs, rcFck, rcFyk, mnB, mnY, mnZ, mnN, mnS, csFractileK, concreteSpecimens, flexSpan, flexWidth, flexDepth, flexFractileK, flexSpecimens, colE, colI, colA, colL, travLegs, ccDelta, ccRadius, ccInterval, ccPiStation, vcG1, vcG2, vcLength, dsL0, dsKd, dsKr, dsDoSat, hjY1, hjQ]);

  const next = () => setStep((s) => Math.min(s + 1, STEPS.length - 1));
  const back = () => setStep((s) => Math.max(s - 1, 0));

  function buildBody(): ComputeBody {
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
      // Optional EC2 concrete-alone check needs the longitudinal steel.
      if (rsCode === "EC2" && rsAsl > 0) body.rsAsl = rsAsl;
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
      const res = await saveAnalysisAction({ projectSlug, body });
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
      const res = await saveAnalysisToNewProjectAction({ name: trimmed, body });
      if (res.ok) {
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
                  "flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-xs font-semibold transition-colors",
                  active
                    ? "border-primary bg-primary text-primary-fg"
                    : done
                      ? "border-accent bg-accent-soft text-accent"
                      : "border-border bg-surface text-faint",
                ].join(" ")}
                aria-current={active ? "step" : undefined}
                title={s.title}
              >
                {done ? <Icon name="check" size={14} /> : i + 1}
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
              const liveCount = (LIVE_BY_DOMAIN[d.key] ?? []).length;
              const ready = liveCount > 0;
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
            <p className="flex items-start gap-2 text-xs text-muted">
              <Icon name="shield" size={15} className="mt-px shrink-0 text-accent" />
              You see the basis first. OmniCiv never presents a result without the standard or
              principle that backs it.
            </p>
          </div>
        )}

        {/* Step 4 — Inputs */}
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
                  fixing moment.
                </p>
              ) : (
                <div className="space-y-2">
                  <p className="text-xs text-muted">
                    Place supports anywhere on the span (measured from the left end, x = 0). Supports
                    <em> inside</em> the span create overhangs. Pin/roller give one restraint; fixed gives two.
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
                                <option value="pin">Pin (r = 1)</option>
                                <option value="roller">Roller (r = 1)</option>
                                <option value="fixed">Fixed (r = 2)</option>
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
                  ? `Mechanism — only r = ${beamDet.r} restraint${beamDet.r === 1 ? "" : "s"} against 2 equilibrium equations. The beam is unstable; add a support or fix an end.`
                  : beamDet.state === "indeterminate"
                    ? `Statically indeterminate to degree ${beamDet.r - 2} (r = ${beamDet.r} > 2) — solved by the compatibility (direct-stiffness) method. Continuous, propped-cantilever and fixed-fixed beams all run.`
                    : `Statically determinate (r = 2) — solvable by static equilibrium alone (ΣF_y = 0, ΣM = 0).`}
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
                ACI 318 uses the Whitney block (0.85 f′_c over β₁c) and a strength-reduction factor φ. Under ACI,
                f_ck is read as f′_c and f_yk as f_y.
              </p>
              <div className="inline-flex flex-wrap rounded-md border border-border p-0.5 text-xs">
                {(
                  [
                    ["EC2", "EC2 (BS EN 1992-1-1)"],
                    ["ACI", "ACI 318"],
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
                  <span className="text-xs font-medium text-faint">{rcCode === "ACI" ? "Concrete f′_c (MPa)" : "Concrete f_ck (MPa)"}</span>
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
                  <span className="text-xs font-medium text-faint">{rcCode === "ACI" ? "Steel f_y (MPa)" : "Steel f_yk (MPa)"}</span>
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
                uses V_n = V_c + V_s with φ = 0.75. Under ACI, f_ck is read as f′_c and f_ywk as f_yt.
              </p>
              <div className="inline-flex flex-wrap rounded-md border border-border p-0.5 text-xs">
                {(
                  [
                    ["EC2", "EC2 (BS EN 1992-1-1)"],
                    ["ACI", "ACI 318"],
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
                  <span className="text-xs font-medium text-faint">{rsCode === "ACI" ? "Concrete f′_c (MPa)" : "Concrete f_ck (MPa)"}</span>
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
                  <span className="text-xs font-medium text-faint">{rsCode === "ACI" ? "Stirrup yield f_yt (MPa)" : "Link yield f_ywk (MPa)"}</span>
                  <input
                    type="number"
                    step="10"
                    value={rsFywk}
                    min={0}
                    onChange={(e) => setRsFywk(Number(e.target.value))}
                    className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                  />
                </label>
                {rsCode === "EC2" && (
                  <label className="block">
                    <span className="text-xs font-medium text-faint">Longitudinal steel A_sl (mm², optional)</span>
                    <input
                      type="number"
                      step="10"
                      value={rsAsl}
                      min={0}
                      onChange={(e) => setRsAsl(Number(e.target.value))}
                      className="mono mt-1 h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                    />
                    <span className="mt-1 block text-[0.65rem] leading-snug text-faint">Drives the concrete-alone check V_Rd,c only; the truss resistance ignores it.</span>
                  </label>
                )}
              </div>
            </div>

            {!inputsValid ? (
              <p className="flex items-start gap-2 text-xs text-danger">
                <Icon name="shield" size={15} className="mt-px shrink-0" />
                Give a positive web width b_w, effective depth d, both material strengths, and{" "}
                {rsSolveFor === "links" ? "a positive design shear V_Ed." : "positive links (A_sw at spacing s)."}
              </p>
            ) : (
              <p className="flex items-start gap-2 text-xs text-muted">
                <Icon name="cpu" size={15} className="mt-px shrink-0 text-faint" />
                {rsSolveFor === "links"
                  ? rsCode === "ACI"
                    ? "The concrete contribution V_c, the required stirrup shear V_s, the stirrup intensity A_v/s and the minimum-steel check"
                    : "The lever arm z, the strut angle θ, the web-crushing limit V_Rd,max, the required link intensity A_sw/s and the minimum-link check"
                  : rsCode === "ACI"
                    ? "The concrete contribution V_c, the stirrup contribution V_s and the shear resistance φV_n"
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
                    <option value="pinned_pinned">Pinned–pinned (K = 1.0)</option>
                    <option value="fixed_fixed">Fixed–fixed (K = 0.5)</option>
                    <option value="fixed_pinned">Fixed–pinned (K = 0.7)</option>
                    <option value="fixed_free">Fixed–free cantilever (K = 2.0)</option>
                  </select>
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

        {step === 3 && method === "rc-column" && (
          <div className="space-y-5">
            {/* Design code */}
            <div>
              <p className="mb-1 text-xs font-medium text-faint">Design code</p>
              <p className="mb-2 text-[0.7rem] leading-relaxed text-faint">
                <strong className="font-semibold text-text">EC2</strong> (BS EN 1992-1-1 §6.1) uses the rectangular
                stress block (depth λ·x, stress η·f_cd) with f_cd = α_cc·f_ck/γ_c and f_yd = f_yk/γ_s.{" "}
                <strong className="font-semibold text-text">ACI 318</strong> uses the Whitney block (depth a = β₁·c,
                stress 0.85·f′_c) with the strength-reduction factor φ and the tied-column axial cap. Both build the
                same N–M interaction envelope by strain compatibility.
              </p>
              <div className="inline-flex flex-wrap rounded-md border border-border p-0.5 text-xs">
                {(
                  [
                    ["EC2", "EC2 (BS EN 1992-1-1)"],
                    ["ACI", "ACI 318"],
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
                    {rcolCode === "ACI" ? "Concrete strength f′_c (MPa)" : "Concrete strength f_ck (MPa)"}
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
                    {rcolCode === "ACI" ? "Steel yield f_y (MPa)" : "Steel yield f_yk (MPa)"}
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
                            ? "statically determinate"
                            : beamDet.state === "indeterminate"
                              ? `indeterminate (degree ${beamDet.r - 2})`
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
                                  `${rcCode === "ACI" ? "ACI 318" : "EC2"} · ${rcSolveFor === "steel" ? "required steel (design)" : "moment capacity (analysis)"}`,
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
                                  `${rsCode === "ACI" ? "ACI 318" : "EC2"} · ${rsSolveFor === "links" ? "required links (design)" : "shear capacity (analysis)"}`,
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
                                    : `f_ck = ${rsFck} MPa · f_ywk = ${rsFywk} MPa${rsAsl > 0 ? ` · A_sl = ${rsAsl} mm²` : ""}`,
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
                                    : method === "rc-column"
                                    ? [
                                        ["Domain", cfg.domainName],
                                        ["Method", `${cfg.name} · ${cfg.moduleKey} v${cfg.version}`],
                                        ["Standard", rcolCode === "ACI" ? "ACI 318 (Building Code Requirements for Structural Concrete)" : standard],
                                        [
                                          "Code · solve for",
                                          `${rcolCode === "ACI" ? "ACI 318" : "EC2"} · ${rcolSolveFor === "check" ? "check demand (utilisation)" : "moment capacity at N_Ed"}`,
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
                                            : `f_ck ${rcolFck} MPa · f_yk ${rcolFyk} MPa`,
                                        ],
                                        [
                                          "Result",
                                          rcolSolveFor === "check"
                                            ? "utilisation of (N_Ed, M_Ed) against the N–M envelope"
                                            : "moment capacity M_Rd at N_Ed + interaction anchors (N₀, balanced, M₀, N_t)",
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
              {cfg.example.assumptions.map((a) => (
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
                  {loading ? "Computing…" : "Ready to compute"}
                </h2>
                <p className="mt-1 max-w-md text-sm text-muted">
                  {loading ? (
                    <>Running <span className="mono">{cfg.moduleKey}</span> in the sandboxed engine and building the Worked Calculation.</>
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
              </div>
            ) : source === "engine" && result ? (
              <div className="space-y-4 fade-in">
                <Chip variant="verified" icon="cpu">Computed live by the Python engine</Chip>
                <VerifiablePanel example={result} />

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
                    <VerifiablePanel example={cfg.example} />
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
