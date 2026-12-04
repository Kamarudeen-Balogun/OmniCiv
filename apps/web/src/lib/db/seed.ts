import { TRUSS_EXAMPLE } from "@/lib/compute/truss-example";
import "server-only";
import { LEVELLING_FIELD_EXAMPLES } from "@/lib/data/levelling-field-content";
import { TRAVERSE_FIELD_EXAMPLES } from "@/lib/data/traverse-field-content";
import { getAdminClient } from "@/lib/supabase/admin";
import { DEMO_USER_ID, DEMO_WORKSPACE_ID } from "@/lib/demo";
import type { Json, TablesInsert } from "@/lib/db/database.types";
import { MATERIALS } from "@/lib/data/materials";
import { DOMAINS, METHODS } from "@/lib/data/methods";
import { PROJECTS, getDatasets, getReports } from "@/lib/data/projects";
import { COURSES, type LessonBlock } from "@/lib/data/learn";
import { REFERENCES } from "@/lib/data/references";
import { TRIAXIAL_EXAMPLE } from "@/lib/compute/triaxial-example";
import { BEAM_EXAMPLE } from "@/lib/compute/beam-example";
import { ATTERBERG_EXAMPLE } from "@/lib/compute/atterberg-example";
import { COMPACTION_EXAMPLE } from "@/lib/compute/compaction-example";
import { PARTICLE_SIZE_EXAMPLE } from "@/lib/compute/particle-size-example";
import { DIRECT_SHEAR_EXAMPLE } from "@/lib/compute/direct-shear-example";
import { MANNING_EXAMPLE, MANNING_CIRCULAR_EXAMPLE } from "@/lib/compute/manning-example";
import { HYDRAULIC_JUMP_EXAMPLE } from "@/lib/compute/hydraulic-jump-example";
import {
  RC_BEAM_FLEXURE_EXAMPLE,
  RC_BEAM_FLEXURE_DESIGN_EXAMPLE,
  RC_BEAM_FLEXURE_ACI_EXAMPLE,
} from "@/lib/compute/rc-beam-flexure-example";
import {
  RC_BEAM_SHEAR_EXAMPLE,
  RC_BEAM_SHEAR_CAPACITY_EXAMPLE,
  RC_BEAM_SHEAR_ACI_EXAMPLE,
} from "@/lib/compute/rc-beam-shear-example";
import { CONCRETE_STRENGTH_EXAMPLE } from "@/lib/compute/concrete-strength-example";
import { FLEXURAL_STRENGTH_EXAMPLE } from "@/lib/compute/flexural-strength-example";
import {
  COLUMN_BUCKLING_EXAMPLE,
  COLUMN_BUCKLING_EC3_EXAMPLE,
  COLUMN_BUCKLING_AISC_EXAMPLE,
} from "@/lib/compute/column-buckling-example";
import { RC_COLUMN_EXAMPLE } from "@/lib/compute/rc-column-example";
import { BEARING_CAPACITY_EXAMPLE } from "@/lib/compute/bearing-capacity-example";
import { LATERAL_EARTH_PRESSURE_EXAMPLE } from "@/lib/compute/lateral-earth-pressure-example";
import { SLOPE_STABILITY_EXAMPLE } from "@/lib/compute/slope-stability-example";
import { TRAVERSE_BOWDITCH_EXAMPLE } from "@/lib/compute/traverse-bowditch-example";
import { CIRCULAR_CURVE_EXAMPLE } from "@/lib/compute/circular-curve-example";
import { VERTICAL_CURVE_EXAMPLE } from "@/lib/compute/vertical-curve-example";
import { HORIZONTAL_CURVE_EXAMPLE } from "@/lib/compute/horizontal-curve-example";
import { CONSOLIDATION_EXAMPLE } from "@/lib/compute/consolidation-example";
import { PIPE_FLOW_EXAMPLE } from "@/lib/compute/pipe-flow-example";
import { SEDIMENTATION_EXAMPLE } from "@/lib/compute/sedimentation-example";
import { LEVELLING_EXAMPLE } from "@/lib/compute/levelling-example";
import { FRAME_EXAMPLE } from "@/lib/compute/frame-example";
import {
  MATHS_BEAM_CALCULUS_EXAMPLE,
  MATHS_BEAM_ODE_EXAMPLE,
  MATHS_MATRIX_EXAMPLE,
} from "@/lib/compute/engineering-maths-examples";
import {
  SOM_AXIAL_EXAMPLE,
  SOM_BENDING_EXAMPLE,
  SOM_SHEAR_EXAMPLE,
  SOM_TORSION_EXAMPLE,
} from "@/lib/compute/strength-of-materials-examples";
import {
  FLUID_PRESSURE_EXAMPLE,
  FLUID_VENTURI_EXAMPLE,
} from "@/lib/compute/fluid-mechanics-examples";
import { SOIL_PHASE_EXAMPLE } from "@/lib/compute/soil-index-examples";
import { AGGREGATE_GRADING_EXAMPLE } from "@/lib/compute/aggregate-grading-example";
import { STEEL_TENSILE_EXAMPLE } from "@/lib/compute/steel-tensile-example";
import { SLUMP_EXAMPLE } from "@/lib/compute/slump-example";
import {
  HYDRO_FLOOD_EXAMPLE,
  HYDRO_HYDROGRAPH_EXAMPLE,
  HYDRO_INFILTRATION_EXAMPLE,
  HYDRO_RATIONAL_EXAMPLE,
} from "@/lib/compute/hydrology-examples";
import {
  STEEL_TENSION_AISC_EXAMPLE,
  STEEL_TENSION_BS5950_EXAMPLE,
  STEEL_TENSION_EXAMPLE,
} from "@/lib/compute/steel-design-examples";
import {
  STEEL_CONNECTION_AISC_EXAMPLE,
  STEEL_CONNECTION_BS5950_EXAMPLE,
  STEEL_CONNECTION_EXAMPLE,
} from "@/lib/compute/steel-design-examples";
import {
  STEEL_BEAM_AISC_EXAMPLE,
  STEEL_BEAM_EC3_EXAMPLE,
  STEEL_BEAM_EXAMPLE,
} from "@/lib/compute/steel-beam-example";
import {
  PILE_EXAMPLE,
  PILE_GROUP_EXAMPLE,
  PAD_EXAMPLE,
  PAD_EC2_EXAMPLE,
  PAD_ACI_EXAMPLE,
  STRIP_EXAMPLE,
  STRIP_EC2_EXAMPLE,
  STRIP_ACI_EXAMPLE,
  RAFT_EXAMPLE,
  RAFT_EC2_EXAMPLE,
  RAFT_ACI_EXAMPLE,
  COMBINED_EXAMPLE,
  COMBINED_EC2_EXAMPLE,
  COMBINED_ACI_EXAMPLE,
} from "@/lib/compute/deep-foundations-examples";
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
import { BAR_BENDING_SCHEDULE_EXAMPLE } from "@/lib/compute/bar-bending-schedule-example";
import { CONCRETE_MIX_DESIGN_EXAMPLE } from "@/lib/compute/concrete-mix-design-example";
import { EARTHWORK_VOLUMES_EXAMPLE } from "@/lib/compute/earthwork-volumes-example";
import { BEAM_DEFLECTION_EXAMPLE } from "@/lib/compute/beam-deflection-example";
import {
  RC_SLAB_EXAMPLE,
  RC_SLAB_EC2_EXAMPLE,
  RC_SLAB_ACI_EXAMPLE,
} from "@/lib/compute/rc-slab-example";
import { RC_SLAB_TWO_WAY_EXAMPLE } from "@/lib/compute/rc-slab-two-way-example";
import { RC_SLAB_DDM_EXAMPLE } from "@/lib/compute/rc-slab-ddm-example";
import {
  PAVEMENT_FLEXIBLE_EXAMPLE,
  PAVEMENT_RIGID_EXAMPLE,
  PAVEMENT_TRAFFIC_EXAMPLE,
} from "@/lib/compute/pavement-design-examples";
import { SIGHT_DISTANCE_EXAMPLE } from "@/lib/compute/sight-distance-example";
import { HIGHWAY_CAPACITY_EXAMPLE } from "@/lib/compute/highway-capacity-example";
import { SIGNAL_TIMING_EXAMPLE } from "@/lib/compute/signal-timing-example";
import {
  WATER_DISINFECTION_EXAMPLE,
  WATER_FILTRATION_EXAMPLE,
} from "@/lib/compute/water-treatment-examples";
import { DO_SAG_EXAMPLE } from "@/lib/compute/do-sag-example";
import { PUMP_SIZING_EXAMPLE } from "@/lib/compute/pump-sizing-example";
import { WATER_DEMAND_EXAMPLE } from "@/lib/compute/water-demand-example";
import { SEWER_DESIGN_EXAMPLE } from "@/lib/compute/sewer-design-example";
import {
  SETTLEMENT_EXAMPLE,
  SETTLEMENT_SCHMERTMANN_EXAMPLE,
  SETTLEMENT_TOTAL_EXAMPLE,
} from "@/lib/compute/settlement-example";
import {
  WIND_LOAD_EC1_EXAMPLE,
  WIND_LOAD_EXAMPLE,
} from "@/lib/compute/wind-load-example";
import {
  SEISMIC_BASE_SHEAR_EC8_EXAMPLE,
  SEISMIC_BASE_SHEAR_EXAMPLE,
} from "@/lib/compute/seismic-base-shear-example";
import { STEEL_COLUMN_EXAMPLE } from "@/lib/compute/steel-column-example";
import { RC_COLUMN_BS8110_BIAXIAL_EXAMPLE } from "@/lib/compute/rc-column-example";
import { runCompute, type ComputeBody } from "@/lib/compute/run";
import { persistAnalysis } from "@/lib/db/analyses";

/**
 * One-shot, idempotent seed that turns the curated static catalogs into real
 * database rows for the demo workspace. This is the bridge from "hardcoded" to
 * "live data": after this runs once, every page reads from Postgres and the TS
 * arrays are only the authoring source, no longer what the UI renders.
 *
 * Design points:
 *  - Runs as the service-role admin client (bypasses RLS) and writes ONLY the
 *    seeded demo workspace/user — the same identity the app reads as while auth
 *    is off, so nothing has to be re-seeded when auth is switched back on.
 *  - Idempotent: every table upserts on a stable natural key (slug / key / id),
 *    so re-running updates in place instead of duplicating. Lesson blocks are
 *    replaced per lesson (delete-then-insert) since their count/order can change.
 *  - Real analyses: the two LIVE modules are seeded through the exact wizard
 *    write-path — `runCompute` (engine, or the bundled verified example when it
 *    isn't reachable) → `persistAnalysis` — using the golden inputs, so a fresh
 *    workspace already shows genuine, cross-checkable results. The fabricated
 *    static analyses in the TS catalog (and the not-yet-built modules they name:
 *    geotech.bearing / consolidation / slope) are still deliberately ignored.
 *  - Worked examples & figures are stored as REFERENCES ("triaxial" | "beam"),
 *    not copies — the reader re-hydrates the live compute object so a lesson
 *    always shows the engine's real numbers.
 */

// ── Write-direction status maps (UI label → canonical DB value / CHECK) ───────
const PROJECT_STATUS_DB = { Active: "active", Draft: "draft", Archived: "archived" } as const;
const DATASET_STATUS_DB = { Validated: "valid", Pending: "pending", Failed: "invalid" } as const;
const REPORT_STATUS_DB = { Final: "approved", Draft: "draft", "In review": "in_review" } as const;
const LEVEL_DB = { Beginner: "intro", Intermediate: "core", Advanced: "advanced" } as const;

// ── Live-example reference tags (identity → stable string the DB stores) ──────
function exampleRef(example: unknown): "triaxial" | "beam" | "atterberg" | "compaction" | "particle-size" | "direct-shear" | "manning" | "manning-circular" | "hydraulic-jump" | "rc-beam-flexure" | "rc-beam-flexure-design" | "rc-beam-flexure-aci" | "rc-beam-shear" | "rc-beam-shear-capacity" | "rc-beam-shear-aci" | "concrete-strength" | "flexural-strength" | "column-buckling" | "column-buckling-ec3" | "column-buckling-aisc" | "rc-column" | "bearing-capacity" | "lateral-earth-pressure" | "slope-stability" | "traverse-bowditch" | "circular-curve" | "vertical-curve" | "horizontal-curve" | "consolidation" | "pipe-flow" | "sedimentation" | "levelling" | "truss-joints" | "frame" | "maths-calculus" | "maths-matrix" | "maths-ode" | "som-axial" | "som-bending" | "som-shear" | "som-torsion" | "fluid-pressure" | "fluid-venturi" | "soil-phase" | "mat-grading" | "mat-tensile" | "mat-slump" | "hydro-rational" | "hydro-hydrograph" | "hydro-flood" | "hydro-infiltration" | "steel-tension" | "steel-tension-bs5950" | "steel-tension-aisc" | "steel-connection" | "steel-connection-bs5950" | "steel-connection-aisc" | "steel-beam" | "steel-beam-ec3" | "steel-beam-aisc" | "deep-pile" | "deep-group" | "deep-pad" | "deep-strip" | "deep-raft" | "deep-combined" | "gi-spt" | "gi-cpt-sand" | "gi-cpt-clay" | "gi-perm-ch" | "gi-perm-fh" | "gi-perm-hazen" | "gi-cbr" | "gi-cbr-repeat" | "site-bbs" | "site-mix" | "site-earthwork" | "site-deflection" | "rc-slab" | "rc-slab-two-way" | "rc-slab-ddm" | "pavement-traffic" | "pavement-flexible" | "pavement-rigid" | "sight-distance" | "highway-capacity" | "signal-timing" | "water-filtration" | "water-disinfection" | "water-dosag" | "ws-pump" | "ws-demand" | "ws-sewer" | "settlement-elastic" | "settlement-schmertmann" | "settlement-total" | "safety-wind-asce" | "safety-wind-ec" | "safety-seis-asce" | "safety-seis-ec8" | "safety-steel" | "rc-column-biaxial" | "deep-pad-ec2" | "deep-pad-aci" | "deep-strip-ec2" | "deep-strip-aci" | "deep-combined-ec2" | "deep-combined-aci" | "deep-raft-ec2" | "deep-raft-aci" | "rc-slab-ec2" | "rc-slab-aci" | null {
  if (example === TRIAXIAL_EXAMPLE) return "triaxial";
  if (example === BEAM_EXAMPLE) return "beam";
  if (example === ATTERBERG_EXAMPLE) return "atterberg";
  if (example === COMPACTION_EXAMPLE) return "compaction";
  if (example === PARTICLE_SIZE_EXAMPLE) return "particle-size";
  if (example === DIRECT_SHEAR_EXAMPLE) return "direct-shear";
  if (example === MANNING_EXAMPLE) return "manning";
  if (example === MANNING_CIRCULAR_EXAMPLE) return "manning-circular";
  if (example === HYDRAULIC_JUMP_EXAMPLE) return "hydraulic-jump";
  if (example === RC_BEAM_FLEXURE_EXAMPLE) return "rc-beam-flexure";
  if (example === RC_BEAM_FLEXURE_DESIGN_EXAMPLE) return "rc-beam-flexure-design";
  if (example === RC_BEAM_FLEXURE_ACI_EXAMPLE) return "rc-beam-flexure-aci";
  if (example === RC_BEAM_SHEAR_EXAMPLE) return "rc-beam-shear";
  if (example === RC_BEAM_SHEAR_CAPACITY_EXAMPLE) return "rc-beam-shear-capacity";
  if (example === RC_BEAM_SHEAR_ACI_EXAMPLE) return "rc-beam-shear-aci";
  if (example === CONCRETE_STRENGTH_EXAMPLE) return "concrete-strength";
  if (example === FLEXURAL_STRENGTH_EXAMPLE) return "flexural-strength";
  if (example === COLUMN_BUCKLING_EXAMPLE) return "column-buckling";
  if (example === COLUMN_BUCKLING_EC3_EXAMPLE) return "column-buckling-ec3";
  if (example === COLUMN_BUCKLING_AISC_EXAMPLE) return "column-buckling-aisc";
  if (example === RC_COLUMN_EXAMPLE) return "rc-column";
  if (example === BEARING_CAPACITY_EXAMPLE) return "bearing-capacity";
  if (example === LATERAL_EARTH_PRESSURE_EXAMPLE) return "lateral-earth-pressure";
  if (example === SLOPE_STABILITY_EXAMPLE) return "slope-stability";
  if (example === TRAVERSE_BOWDITCH_EXAMPLE) return "traverse-bowditch";
  if (example === CIRCULAR_CURVE_EXAMPLE) return "circular-curve";
  if (example === VERTICAL_CURVE_EXAMPLE) return "vertical-curve";
  if (example === HORIZONTAL_CURVE_EXAMPLE) return "horizontal-curve";
  if (example === CONSOLIDATION_EXAMPLE) return "consolidation";
  if (example === PIPE_FLOW_EXAMPLE) return "pipe-flow";
  if (example === SEDIMENTATION_EXAMPLE) return "sedimentation";
  if (example === TRUSS_EXAMPLE) return "truss-joints";
  if (example === FRAME_EXAMPLE) return "frame";
  if (example === LEVELLING_EXAMPLE) return "levelling";
  // Expansion / gap-course examples — the same refs the checkpoint renderer
  // resolves (lib/learn/checkpoints.ts). Without these, worked blocks on
  // them publish with exampleRef null and the reader drops them (2026-12-04:
  // 82 worked blocks invisible in the live lessons).
  if (example === MATHS_BEAM_CALCULUS_EXAMPLE) return "maths-calculus";
  if (example === MATHS_MATRIX_EXAMPLE) return "maths-matrix";
  if (example === MATHS_BEAM_ODE_EXAMPLE) return "maths-ode";
  if (example === SOM_AXIAL_EXAMPLE) return "som-axial";
  if (example === SOM_BENDING_EXAMPLE) return "som-bending";
  if (example === SOM_SHEAR_EXAMPLE) return "som-shear";
  if (example === SOM_TORSION_EXAMPLE) return "som-torsion";
  if (example === FLUID_PRESSURE_EXAMPLE) return "fluid-pressure";
  if (example === FLUID_VENTURI_EXAMPLE) return "fluid-venturi";
  if (example === SOIL_PHASE_EXAMPLE) return "soil-phase";
  if (example === AGGREGATE_GRADING_EXAMPLE) return "mat-grading";
  if (example === STEEL_TENSILE_EXAMPLE) return "mat-tensile";
  if (example === SLUMP_EXAMPLE) return "mat-slump";
  if (example === HYDRO_RATIONAL_EXAMPLE) return "hydro-rational";
  if (example === HYDRO_HYDROGRAPH_EXAMPLE) return "hydro-hydrograph";
  if (example === HYDRO_FLOOD_EXAMPLE) return "hydro-flood";
  if (example === HYDRO_INFILTRATION_EXAMPLE) return "hydro-infiltration";
  if (example === STEEL_TENSION_EXAMPLE) return "steel-tension";
  if (example === STEEL_TENSION_BS5950_EXAMPLE) return "steel-tension-bs5950";
  if (example === STEEL_TENSION_AISC_EXAMPLE) return "steel-tension-aisc";
  if (example === STEEL_CONNECTION_EXAMPLE) return "steel-connection";
  if (example === STEEL_CONNECTION_BS5950_EXAMPLE) return "steel-connection-bs5950";
  if (example === STEEL_CONNECTION_AISC_EXAMPLE) return "steel-connection-aisc";
  if (example === STEEL_BEAM_EXAMPLE) return "steel-beam";
  if (example === STEEL_BEAM_EC3_EXAMPLE) return "steel-beam-ec3";
  if (example === STEEL_BEAM_AISC_EXAMPLE) return "steel-beam-aisc";
  if (example === PILE_EXAMPLE) return "deep-pile";
  if (example === PILE_GROUP_EXAMPLE) return "deep-group";
  if (example === PAD_EXAMPLE) return "deep-pad";
  if (example === STRIP_EXAMPLE) return "deep-strip";
  if (example === RAFT_EXAMPLE) return "deep-raft";
  if (example === COMBINED_EXAMPLE) return "deep-combined";
  if (example === SPT_CORRELATION_EXAMPLE) return "gi-spt";
  if (example === CPT_SAND_EXAMPLE) return "gi-cpt-sand";
  if (example === CPT_CLAY_EXAMPLE) return "gi-cpt-clay";
  if (example === PERMEABILITY_CONSTANT_HEAD_EXAMPLE) return "gi-perm-ch";
  if (example === PERMEABILITY_FALLING_HEAD_EXAMPLE) return "gi-perm-fh";
  if (example === PERMEABILITY_HAZEN_EXAMPLE) return "gi-perm-hazen";
  if (example === CBR_EXAMPLE) return "gi-cbr";
  if (example === CBR_REPEAT_EXAMPLE) return "gi-cbr-repeat";
  if (example === BAR_BENDING_SCHEDULE_EXAMPLE) return "site-bbs";
  if (example === CONCRETE_MIX_DESIGN_EXAMPLE) return "site-mix";
  if (example === EARTHWORK_VOLUMES_EXAMPLE) return "site-earthwork";
  if (example === BEAM_DEFLECTION_EXAMPLE) return "site-deflection";
  if (example === RC_SLAB_EXAMPLE) return "rc-slab";
  if (example === RC_SLAB_TWO_WAY_EXAMPLE) return "rc-slab-two-way";
  if (example === RC_SLAB_DDM_EXAMPLE) return "rc-slab-ddm";
  if (example === PAVEMENT_TRAFFIC_EXAMPLE) return "pavement-traffic";
  if (example === PAVEMENT_FLEXIBLE_EXAMPLE) return "pavement-flexible";
  if (example === PAVEMENT_RIGID_EXAMPLE) return "pavement-rigid";
  if (example === SIGHT_DISTANCE_EXAMPLE) return "sight-distance";
  if (example === HIGHWAY_CAPACITY_EXAMPLE) return "highway-capacity";
  if (example === SIGNAL_TIMING_EXAMPLE) return "signal-timing";
  if (example === WATER_FILTRATION_EXAMPLE) return "water-filtration";
  if (example === WATER_DISINFECTION_EXAMPLE) return "water-disinfection";
  if (example === DO_SAG_EXAMPLE) return "water-dosag";
  if (example === PUMP_SIZING_EXAMPLE) return "ws-pump";
  if (example === WATER_DEMAND_EXAMPLE) return "ws-demand";
  if (example === SEWER_DESIGN_EXAMPLE) return "ws-sewer";
  if (example === SETTLEMENT_EXAMPLE) return "settlement-elastic";
  if (example === SETTLEMENT_SCHMERTMANN_EXAMPLE) return "settlement-schmertmann";
  if (example === SETTLEMENT_TOTAL_EXAMPLE) return "settlement-total";
  if (example === WIND_LOAD_EXAMPLE) return "safety-wind-asce";
  if (example === WIND_LOAD_EC1_EXAMPLE) return "safety-wind-ec";
  if (example === SEISMIC_BASE_SHEAR_EXAMPLE) return "safety-seis-asce";
  if (example === SEISMIC_BASE_SHEAR_EC8_EXAMPLE) return "safety-seis-ec8";
  if (example === STEEL_COLUMN_EXAMPLE) return "safety-steel";
  if (example === RC_COLUMN_BS8110_BIAXIAL_EXAMPLE) return "rc-column-biaxial";
  // Per-code variants — same member under a different code, different
  // numbers, so each needs its own ref (collapsing them onto the base ref
  // would publish the wrong code's values under the base name).
  if (example === PAD_EC2_EXAMPLE) return "deep-pad-ec2";
  if (example === PAD_ACI_EXAMPLE) return "deep-pad-aci";
  if (example === STRIP_EC2_EXAMPLE) return "deep-strip-ec2";
  if (example === STRIP_ACI_EXAMPLE) return "deep-strip-aci";
  if (example === COMBINED_EC2_EXAMPLE) return "deep-combined-ec2";
  if (example === COMBINED_ACI_EXAMPLE) return "deep-combined-aci";
  if (example === RAFT_EC2_EXAMPLE) return "deep-raft-ec2";
  if (example === RAFT_ACI_EXAMPLE) return "deep-raft-aci";
  if (example === RC_SLAB_EC2_EXAMPLE) return "rc-slab-ec2";
  if (example === RC_SLAB_ACI_EXAMPLE) return "rc-slab-aci";
  return null;
}
function plotRef(plot: unknown): "triaxial" | "beam" | "atterberg" | "compaction" | "particle-size" | "direct-shear" | "manning" | "manning-circular" | "hydraulic-jump" | "rc-beam-flexure" | "rc-beam-flexure-design" | "rc-beam-flexure-aci" | "rc-beam-shear" | "rc-beam-shear-capacity" | "rc-beam-shear-aci" | "concrete-strength" | "flexural-strength" | "column-buckling" | "column-buckling-ec3" | "column-buckling-aisc" | "rc-column" | "bearing-capacity" | "lateral-earth-pressure" | "slope-stability" | "traverse-bowditch" | "circular-curve" | "vertical-curve" | "horizontal-curve" | "consolidation" | "pipe-flow" | "sedimentation" | "levelling" | "truss-joints" | "frame" | "maths-calculus" | "maths-matrix" | "maths-ode" | "som-axial" | "som-bending" | "som-shear" | "som-torsion" | "fluid-pressure" | "fluid-venturi" | "soil-phase" | "mat-grading" | "mat-tensile" | "mat-slump" | "hydro-rational" | "hydro-hydrograph" | "hydro-flood" | "hydro-infiltration" | "steel-tension" | "steel-tension-bs5950" | "steel-tension-aisc" | "steel-connection" | "steel-connection-bs5950" | "steel-connection-aisc" | "steel-beam" | "steel-beam-ec3" | "steel-beam-aisc" | "deep-pile" | "deep-group" | "deep-pad" | "deep-strip" | "deep-raft" | "deep-combined" | "gi-spt" | "gi-cpt-sand" | "gi-cpt-clay" | "gi-perm-ch" | "gi-perm-fh" | "gi-perm-hazen" | "gi-cbr" | "gi-cbr-repeat" | "site-bbs" | "site-mix" | "site-earthwork" | "site-deflection" | "rc-slab" | "rc-slab-two-way" | "rc-slab-ddm" | "pavement-traffic" | "pavement-flexible" | "pavement-rigid" | "sight-distance" | "highway-capacity" | "signal-timing" | "water-filtration" | "water-disinfection" | "water-dosag" | "ws-pump" | "ws-demand" | "ws-sewer" | "settlement-elastic" | "settlement-schmertmann" | "settlement-total" | "safety-wind-asce" | "safety-wind-ec" | "safety-seis-asce" | "safety-seis-ec8" | "safety-steel" | "rc-column-biaxial" | "deep-pad-ec2" | "deep-pad-aci" | "deep-strip-ec2" | "deep-strip-aci" | "deep-combined-ec2" | "deep-combined-aci" | "deep-raft-ec2" | "deep-raft-aci" | "rc-slab-ec2" | "rc-slab-aci" | null {
  if (plot === TRIAXIAL_EXAMPLE.plot) return "triaxial";
  if (plot === BEAM_EXAMPLE.plot) return "beam";
  if (plot === ATTERBERG_EXAMPLE.plot) return "atterberg";
  if (plot === COMPACTION_EXAMPLE.plot) return "compaction";
  if (plot === PARTICLE_SIZE_EXAMPLE.plot) return "particle-size";
  if (plot === DIRECT_SHEAR_EXAMPLE.plot) return "direct-shear";
  if (plot === MANNING_EXAMPLE.plot) return "manning";
  if (plot === MANNING_CIRCULAR_EXAMPLE.plot) return "manning-circular";
  if (plot === HYDRAULIC_JUMP_EXAMPLE.plot) return "hydraulic-jump";
  if (plot === RC_BEAM_FLEXURE_EXAMPLE.plot) return "rc-beam-flexure";
  if (plot === RC_BEAM_FLEXURE_DESIGN_EXAMPLE.plot) return "rc-beam-flexure-design";
  if (plot === RC_BEAM_FLEXURE_ACI_EXAMPLE.plot) return "rc-beam-flexure-aci";
  if (plot === RC_BEAM_SHEAR_EXAMPLE.plot) return "rc-beam-shear";
  if (plot === RC_BEAM_SHEAR_CAPACITY_EXAMPLE.plot) return "rc-beam-shear-capacity";
  if (plot === RC_BEAM_SHEAR_ACI_EXAMPLE.plot) return "rc-beam-shear-aci";
  if (plot === CONCRETE_STRENGTH_EXAMPLE.plot) return "concrete-strength";
  if (plot === FLEXURAL_STRENGTH_EXAMPLE.plot) return "flexural-strength";
  if (plot === COLUMN_BUCKLING_EXAMPLE.plot) return "column-buckling";
  if (plot === COLUMN_BUCKLING_EC3_EXAMPLE.plot) return "column-buckling-ec3";
  if (plot === COLUMN_BUCKLING_AISC_EXAMPLE.plot) return "column-buckling-aisc";
  if (plot === RC_COLUMN_EXAMPLE.plot) return "rc-column";
  if (plot === BEARING_CAPACITY_EXAMPLE.plot) return "bearing-capacity";
  if (plot === LATERAL_EARTH_PRESSURE_EXAMPLE.plot) return "lateral-earth-pressure";
  if (plot === SLOPE_STABILITY_EXAMPLE.plot) return "slope-stability";
  if (plot === TRAVERSE_BOWDITCH_EXAMPLE.plot) return "traverse-bowditch";
  if (plot === CIRCULAR_CURVE_EXAMPLE.plot) return "circular-curve";
  if (plot === VERTICAL_CURVE_EXAMPLE.plot) return "vertical-curve";
  if (plot === HORIZONTAL_CURVE_EXAMPLE.plot) return "horizontal-curve";
  if (plot === CONSOLIDATION_EXAMPLE.plot) return "consolidation";
  if (plot === PIPE_FLOW_EXAMPLE.plot) return "pipe-flow";
  if (plot === SEDIMENTATION_EXAMPLE.plot) return "sedimentation";
  if (plot === TRUSS_EXAMPLE.plot) return "truss-joints";
  if (plot === FRAME_EXAMPLE.plot) return "frame";
  if (plot === LEVELLING_EXAMPLE.plot) return "levelling";
  // Same expansion set as exampleRef — a figure on one of these examples
  // publishes with a real plotRef instead of null (see above).
  if (plot === MATHS_BEAM_CALCULUS_EXAMPLE.plot) return "maths-calculus";
  if (plot === MATHS_MATRIX_EXAMPLE.plot) return "maths-matrix";
  if (plot === MATHS_BEAM_ODE_EXAMPLE.plot) return "maths-ode";
  if (plot === SOM_AXIAL_EXAMPLE.plot) return "som-axial";
  if (plot === SOM_BENDING_EXAMPLE.plot) return "som-bending";
  if (plot === SOM_SHEAR_EXAMPLE.plot) return "som-shear";
  if (plot === SOM_TORSION_EXAMPLE.plot) return "som-torsion";
  if (plot === FLUID_PRESSURE_EXAMPLE.plot) return "fluid-pressure";
  if (plot === FLUID_VENTURI_EXAMPLE.plot) return "fluid-venturi";
  if (plot === SOIL_PHASE_EXAMPLE.plot) return "soil-phase";
  if (plot === AGGREGATE_GRADING_EXAMPLE.plot) return "mat-grading";
  if (plot === STEEL_TENSILE_EXAMPLE.plot) return "mat-tensile";
  if (plot === SLUMP_EXAMPLE.plot) return "mat-slump";
  if (plot === HYDRO_RATIONAL_EXAMPLE.plot) return "hydro-rational";
  if (plot === HYDRO_HYDROGRAPH_EXAMPLE.plot) return "hydro-hydrograph";
  if (plot === HYDRO_FLOOD_EXAMPLE.plot) return "hydro-flood";
  if (plot === HYDRO_INFILTRATION_EXAMPLE.plot) return "hydro-infiltration";
  if (plot === STEEL_TENSION_EXAMPLE.plot) return "steel-tension";
  if (plot === STEEL_TENSION_BS5950_EXAMPLE.plot) return "steel-tension-bs5950";
  if (plot === STEEL_TENSION_AISC_EXAMPLE.plot) return "steel-tension-aisc";
  if (plot === STEEL_CONNECTION_EXAMPLE.plot) return "steel-connection";
  if (plot === STEEL_CONNECTION_BS5950_EXAMPLE.plot) return "steel-connection-bs5950";
  if (plot === STEEL_CONNECTION_AISC_EXAMPLE.plot) return "steel-connection-aisc";
  if (plot === STEEL_BEAM_EXAMPLE.plot) return "steel-beam";
  if (plot === STEEL_BEAM_EC3_EXAMPLE.plot) return "steel-beam-ec3";
  if (plot === STEEL_BEAM_AISC_EXAMPLE.plot) return "steel-beam-aisc";
  if (plot === PILE_EXAMPLE.plot) return "deep-pile";
  if (plot === PILE_GROUP_EXAMPLE.plot) return "deep-group";
  if (plot === PAD_EXAMPLE.plot) return "deep-pad";
  if (plot === STRIP_EXAMPLE.plot) return "deep-strip";
  if (plot === RAFT_EXAMPLE.plot) return "deep-raft";
  if (plot === COMBINED_EXAMPLE.plot) return "deep-combined";
  if (plot === SPT_CORRELATION_EXAMPLE.plot) return "gi-spt";
  if (plot === CPT_SAND_EXAMPLE.plot) return "gi-cpt-sand";
  if (plot === CPT_CLAY_EXAMPLE.plot) return "gi-cpt-clay";
  if (plot === PERMEABILITY_CONSTANT_HEAD_EXAMPLE.plot) return "gi-perm-ch";
  if (plot === PERMEABILITY_FALLING_HEAD_EXAMPLE.plot) return "gi-perm-fh";
  if (plot === PERMEABILITY_HAZEN_EXAMPLE.plot) return "gi-perm-hazen";
  if (plot === CBR_EXAMPLE.plot) return "gi-cbr";
  if (plot === CBR_REPEAT_EXAMPLE.plot) return "gi-cbr-repeat";
  if (plot === BAR_BENDING_SCHEDULE_EXAMPLE.plot) return "site-bbs";
  if (plot === CONCRETE_MIX_DESIGN_EXAMPLE.plot) return "site-mix";
  if (plot === EARTHWORK_VOLUMES_EXAMPLE.plot) return "site-earthwork";
  if (plot === BEAM_DEFLECTION_EXAMPLE.plot) return "site-deflection";
  if (plot === RC_SLAB_EXAMPLE.plot) return "rc-slab";
  if (plot === RC_SLAB_TWO_WAY_EXAMPLE.plot) return "rc-slab-two-way";
  if (plot === RC_SLAB_DDM_EXAMPLE.plot) return "rc-slab-ddm";
  if (plot === PAVEMENT_TRAFFIC_EXAMPLE.plot) return "pavement-traffic";
  if (plot === PAVEMENT_FLEXIBLE_EXAMPLE.plot) return "pavement-flexible";
  if (plot === PAVEMENT_RIGID_EXAMPLE.plot) return "pavement-rigid";
  if (plot === SIGHT_DISTANCE_EXAMPLE.plot) return "sight-distance";
  if (plot === HIGHWAY_CAPACITY_EXAMPLE.plot) return "highway-capacity";
  if (plot === SIGNAL_TIMING_EXAMPLE.plot) return "signal-timing";
  if (plot === WATER_FILTRATION_EXAMPLE.plot) return "water-filtration";
  if (plot === WATER_DISINFECTION_EXAMPLE.plot) return "water-disinfection";
  if (plot === DO_SAG_EXAMPLE.plot) return "water-dosag";
  if (plot === PUMP_SIZING_EXAMPLE.plot) return "ws-pump";
  if (plot === WATER_DEMAND_EXAMPLE.plot) return "ws-demand";
  if (plot === SEWER_DESIGN_EXAMPLE.plot) return "ws-sewer";
  if (plot === SETTLEMENT_EXAMPLE.plot) return "settlement-elastic";
  if (plot === SETTLEMENT_SCHMERTMANN_EXAMPLE.plot) return "settlement-schmertmann";
  if (plot === SETTLEMENT_TOTAL_EXAMPLE.plot) return "settlement-total";
  if (plot === WIND_LOAD_EXAMPLE.plot) return "safety-wind-asce";
  if (plot === WIND_LOAD_EC1_EXAMPLE.plot) return "safety-wind-ec";
  if (plot === SEISMIC_BASE_SHEAR_EXAMPLE.plot) return "safety-seis-asce";
  if (plot === SEISMIC_BASE_SHEAR_EC8_EXAMPLE.plot) return "safety-seis-ec8";
  if (plot === STEEL_COLUMN_EXAMPLE.plot) return "safety-steel";
  if (plot === RC_COLUMN_BS8110_BIAXIAL_EXAMPLE.plot) return "rc-column-biaxial";
  if (plot === PAD_EC2_EXAMPLE.plot) return "deep-pad-ec2";
  if (plot === PAD_ACI_EXAMPLE.plot) return "deep-pad-aci";
  if (plot === STRIP_EC2_EXAMPLE.plot) return "deep-strip-ec2";
  if (plot === STRIP_ACI_EXAMPLE.plot) return "deep-strip-aci";
  if (plot === COMBINED_EC2_EXAMPLE.plot) return "deep-combined-ec2";
  if (plot === COMBINED_ACI_EXAMPLE.plot) return "deep-combined-aci";
  if (plot === RAFT_EC2_EXAMPLE.plot) return "deep-raft-ec2";
  if (plot === RAFT_ACI_EXAMPLE.plot) return "deep-raft-aci";
  if (plot === RC_SLAB_EC2_EXAMPLE.plot) return "rc-slab-ec2";
  if (plot === RC_SLAB_ACI_EXAMPLE.plot) return "rc-slab-aci";
  return null;
}

/** Turn a typed LessonBlock into the {kind, content} row shape. The content
 *  contract here MUST mirror `toBlock()` in lib/db/courses.ts. */
export function serializeBlock(b: LessonBlock): { kind: string; content: Record<string, unknown> } {
  switch (b.kind) {
    case "prose":
      return { kind: "prose", content: { text: b.text } };
    case "heading":
      return { kind: "heading", content: { text: b.text } };
    case "callout":
      return { kind: "callout", content: { tone: b.tone, title: b.title, text: b.text } };
    case "math":
      return { kind: "math", content: { latex: b.latex, caption: b.caption } };
    case "params":
      return { kind: "params", content: { title: b.title, parameters: b.parameters } };
    case "figure":
      return { kind: "figure", content: { title: b.title, caption: b.caption, plotRef: plotRef(b.plot) } };
    case "worked": {
      const fieldRef =
        Object.entries(LEVELLING_FIELD_EXAMPLES).find(([, example]) => example === b.example)?.[0] ??
        Object.entries(TRAVERSE_FIELD_EXAMPLES).find(([, example]) => example === b.example)?.[0];
      return { kind: "worked", content: { exampleRef: fieldRef ?? exampleRef(b.example), note: b.note } };
    }
    case "checkpoint":
      return {
        kind: "checkpoint",
        content: {
          key: b.key,
          type: b.type,
          exampleRef: b.exampleRef,
          stepIndex: b.stepIndex,
          formulaLatex: b.formulaLatex,
          formulaId: b.formulaId,
          prompt: b.prompt,
        },
      };
  }
}

export type SeedReport = Record<string, number>;

/** Options for a seed run. `analyses: false` skips the section-7 demo-analyses
 *  loop — the only part that talks to the compute engine — so a catalog reseed
 *  (methods, materials, courses, standards, projects, datasets, reports) runs
 *  instantly and succeeds even when the engine is asleep. Defaults to a full
 *  seed so existing callers (the raw endpoint / CI) are unchanged. */
export type SeedOptions = { analyses?: boolean };

export async function runSeed(opts: SeedOptions = {}): Promise<SeedReport> {
  const { analyses: withAnalyses = true } = opts;
  const db = getAdminClient();

  // 1) Method domains (FK target for method_catalog.domain) — upsert on key.
  const domainRows: TablesInsert<"method_domains">[] = DOMAINS.map((d, i) => ({
    key: d.key,
    name: d.name,
    icon: d.icon,
    blurb: d.blurb,
    sort_order: i,
  }));
  {
    const { error } = await db.from("method_domains").upsert(domainRows, { onConflict: "key" });
    if (error) throw new Error(`seed method_domains: ${error.message}`);
  }

  // 2) Method catalog — upsert on id. module_key FK → compute_modules.key
  //    (only the two live keys exist; planned methods carry null).
  const methodRows: TablesInsert<"method_catalog">[] = METHODS.map((m, i) => ({
    id: m.id,
    domain: m.domain,
    category: m.category,
    name: m.name,
    abbrev: m.abbrev ?? null,
    standards: m.standards,
    summary: m.summary,
    outputs: m.outputs,
    status: m.status,
    module_key: m.moduleKey ?? null,
    href: m.href ?? null,
    sort_order: i,
  }));
  {
    const { error } = await db.from("method_catalog").upsert(methodRows, { onConflict: "id" });
    if (error) throw new Error(`seed method_catalog: ${error.message}`);
  }

  // 3) Materials — Library rows are shared (workspace_id null); Project/Custom
  //    belong to the demo workspace. Upsert on slug.
  const materialRows: TablesInsert<"materials">[] = MATERIALS.map((m) => ({
    slug: m.id,
    key: m.key,
    name: m.name,
    category: m.category,
    source: m.source,
    standard: m.standard,
    summary: m.summary,
    params: m.params as unknown as Json,
    sort_order: m.order,
    workspace_id: m.source === "Library" ? null : DEMO_WORKSPACE_ID,
  }));
  {
    const { error } = await db.from("materials").upsert(materialRows, { onConflict: "slug" });
    if (error) throw new Error(`seed materials: ${error.message}`);
  }

  // 4) Projects, then their datasets and reports (need the resolved uuids).
  const projectRows: TablesInsert<"projects">[] = PROJECTS.map((p) => ({
    slug: p.id,
    workspace_id: DEMO_WORKSPACE_ID,
    created_by: DEMO_USER_ID,
    name: p.name,
    client: p.client,
    location: p.location,
    domain_tags: [p.domain],
    status: PROJECT_STATUS_DB[p.status],
    standards: p.standards,
    description: p.description,
    sort_order: p.order,
  }));
  {
    const { error } = await db.from("projects").upsert(projectRows, { onConflict: "slug" });
    if (error) throw new Error(`seed projects: ${error.message}`);
  }
  // Resolve project slug → uuid.
  const { data: projectIds, error: pIdErr } = await db
    .from("projects")
    .select("id,slug")
    .eq("workspace_id", DEMO_WORKSPACE_ID)
    .in("slug", PROJECTS.map((p) => p.id));
  if (pIdErr) throw new Error(`seed resolve project ids: ${pIdErr.message}`);
  const idBySlug = new Map((projectIds ?? []).map((r) => [r.slug as string, r.id]));

  const datasetRows: TablesInsert<"datasets">[] = [];
  const reportRows: TablesInsert<"reports">[] = [];
  for (const p of PROJECTS) {
    const projectId = idBySlug.get(p.id);
    if (!projectId) continue;
    for (const d of getDatasets(p.id)) {
      datasetRows.push({
        slug: d.id,
        project_id: projectId,
        created_by: DEMO_USER_ID,
        name: d.name,
        schema_key: d.kind,
        row_count: d.rows,
        source: "manual",
        validation_status: DATASET_STATUS_DB[d.status],
        standard: d.standard,
        sort_order: d.order,
      });
    }
    for (const r of getReports(p.id)) {
      reportRows.push({
        slug: r.id,
        project_id: projectId,
        created_by: DEMO_USER_ID,
        title: r.name,
        status: REPORT_STATUS_DB[r.status],
        sort_order: r.order,
      });
    }
  }
  if (datasetRows.length) {
    const { error } = await db.from("datasets").upsert(datasetRows, { onConflict: "slug" });
    if (error) throw new Error(`seed datasets: ${error.message}`);
  }
  if (reportRows.length) {
    const { error } = await db.from("reports").upsert(reportRows, { onConflict: "slug" });
    if (error) throw new Error(`seed reports: ${error.message}`);
  }

  // 5) Learn — learning_paths (global catalog, workspace_id null), lessons, and
  //    lesson_blocks (replaced per lesson). Upsert paths/lessons on slug.
  let lessonCount = 0;
  let blockCount = 0;
  for (const [ci, c] of COURSES.entries()) {
    const { data: pathRow, error: lpErr } = await db
      .from("learning_paths")
      .upsert(
        {
          slug: c.id,
          workspace_id: null,
          created_by: DEMO_USER_ID,
          title: c.title,
          level: LEVEL_DB[c.level],
          domain: c.domain,
          icon: c.icon,
          summary: c.summary,
          outcomes: c.outcomes,
          pass_pct: c.passPct,
          quiz: c.quiz as unknown as Json,
          status: c.status,
          sort_order: ci,
        } satisfies TablesInsert<"learning_paths">,
        { onConflict: "slug" },
      )
      .select("id")
      .single();
    if (lpErr) throw new Error(`seed learning_paths(${c.id}): ${lpErr.message}`);
    const pathId = pathRow.id;

    for (const [li, l] of c.lessons.entries()) {
      const { data: lessonRow, error: lErr } = await db
        .from("lessons")
        .upsert(
          {
            slug: `${c.id}:${l.id}`,
            path_id: pathId,
            title: l.title,
            minutes: l.minutes,
            summary: l.summary,
            objectives: l.objectives,
            order: li,
            domain: c.domain,
          } satisfies TablesInsert<"lessons">,
          { onConflict: "slug" },
        )
        .select("id")
        .single();
      if (lErr) throw new Error(`seed lessons(${c.id}:${l.id}): ${lErr.message}`);
      lessonCount++;
      const lessonId = lessonRow.id;

      // Replace this lesson's blocks so re-seeding reflects edits exactly.
      const { error: delErr } = await db.from("lesson_blocks").delete().eq("lesson_id", lessonId);
      if (delErr) throw new Error(`seed clear blocks(${c.id}:${l.id}): ${delErr.message}`);

      const blockRows: TablesInsert<"lesson_blocks">[] = l.blocks.map((b, bi) => {
        const s = serializeBlock(b);
        return {
          slug: `${c.id}:${l.id}:${bi}`,
          lesson_id: lessonId,
          kind: s.kind,
          content: s.content as unknown as Json,
          order: bi,
        };
      });
      if (blockRows.length) {
        const { error: bErr } = await db.from("lesson_blocks").insert(blockRows);
        if (bErr) throw new Error(`seed blocks(${c.id}:${l.id}): ${bErr.message}`);
        blockCount += blockRows.length;
      }
    }
  }

  // 6) Reference library — standards, codes, manuals and textbooks catalogued
  //    by family × domain. This is the browsable archive (metadata only — no
  //    clause text; full-document retrieval is a later phase). Upsert on the
  //    stable natural key `code` (unique index added in migration 0007).
  const referenceRows: TablesInsert<"standards">[] = REFERENCES.map((r, i) => ({
    code: r.code,
    title: r.title,
    family: r.family,
    domain: r.domain,
    kind: r.kind,
    publisher: r.publisher ?? null,
    edition_year: r.year ?? null,
    region: r.region ?? null,
    sort_order: i,
  }));
  {
    const { error } = await db.from("standards").upsert(referenceRows, { onConflict: "code" });
    if (error) throw new Error(`seed standards: ${error.message}`);
  }

  // 7) Real analyses through the exact wizard write-path: compute (engine or the
  //    bundled verified example) → persist with full provenance. The inputs are
  //    the golden inputs, so a seeded analysis reproduces the canonical,
  //    cross-checkable numbers — triaxial (CU) → φ′ = 24.27°, c′ = 25.26 kPa
  //    (and total φ_cu = 19.43°, c_cu = 20.61 kPa); beam → R_A = R_B = 60 kN,
  //    M_max = 160 kN·m. Idempotent: persistAnalysis replaces its deterministic
  //    slug in place, so re-seeding never duplicates.
  const seededAnalyses: { projectSlug: string; body: ComputeBody }[] = [
    {
      projectSlug: "riverside", // Geotechnical — has the BH-04 Triaxial CU dataset
      // Raw CU readings on 50 mm × 100 mm specimens (proving ring 2.5 N/div). The
      // engine derives A₀ = 1963.5 mm², the per-specimen area correction, deviator
      // and principal stresses and the effective stresses, then fits BOTH
      // envelopes: effective φ′ = 24.27°, c′ = 25.26 kPa and total φ_cu = 19.43°,
      // c_cu = 20.61 kPa.
      body: {
        module: "triaxial",
        initialDiameter: 50,
        initialLength: 100,
        provingRing: 2.5,
        specimens: [
          { cellPressure: 160, ringReading: 180, axialDeformation: 5, porePressure: 60 },
          { cellPressure: 300, ringReading: 305, axialDeformation: 8, porePressure: 100 },
        ],
      },
    },
    {
      projectSlug: "meridian", // Meridian Tower — a structural beam check
      body: { module: "beam", span: 8, udl: 10, pointLoads: [{ magnitude: 40, position: 4 }] },
    },
    {
      projectSlug: "riverside", // Geotechnical — Atterberg classification on BH-04
      // Raw tin weighings (empty tin 12 g, 20 g of dry soil). The engine derives
      // LL waters 42/39/36/34 % and PL waters 22/23/21 %, so the fit reads
      // w_L = 36.90 % at 25 blows; PL = 22.0, PI = 14.90, LI = 0.54 → CL (lean clay).
      body: {
        module: "atterberg",
        llTrials: [
          { blows: 15, tinMass: 12, tinWetMass: 40.4, tinDryMass: 32 },
          { blows: 20, tinMass: 12, tinWetMass: 39.8, tinDryMass: 32 },
          { blows: 28, tinMass: 12, tinWetMass: 39.2, tinDryMass: 32 },
          { blows: 33, tinMass: 12, tinWetMass: 38.8, tinDryMass: 32 },
        ],
        plTrials: [
          { tinMass: 12, tinWetMass: 36.4, tinDryMass: 32 },
          { tinMass: 12, tinWetMass: 36.6, tinDryMass: 32 },
          { tinMass: 12, tinWetMass: 36.2, tinDryMass: 32 },
        ],
        naturalSpecimen: { tinMass: 12, tinWetMass: 38.0, tinDryMass: 32 },
      },
    },
    {
      projectSlug: "riverside", // Geotechnical — Proctor compaction on BH-04
      // Raw bench weighings (1 L mould m₁=1875 g; tins tare 20 g holding 50 g dry
      // soil). The engine derives w = 8/10/12/14/16 % and ρ, so the fit peaks at
      // OMC = 12.00 %, MDD = 1.920 Mg/m³; S at OMC = 83.6 %.
      body: {
        module: "compaction",
        mouldMass: 1875,
        mouldVolume: 1000,
        compTrials: [
          { mouldSoilMass: 3845, tinMass: 20, tinWetMass: 74, tinDryMass: 70 },
          { mouldSoilMass: 3961, tinMass: 20, tinWetMass: 75, tinDryMass: 70 },
          { mouldSoilMass: 4025, tinMass: 20, tinWetMass: 76, tinDryMass: 70 },
          { mouldSoilMass: 4036, tinMass: 20, tinWetMass: 77, tinDryMass: 70 },
          { mouldSoilMass: 3991, tinMass: 20, tinWetMass: 78, tinDryMass: 70 },
        ],
        specificGravity: 2.65,
        waterDensity: 1.0,
      },
    },
    {
      projectSlug: "riverside", // Geotechnical — Proctor compaction on the BH-07 borrow sample
      // A SECOND, genuinely different soil in the same 1 L mould (m₁=1875 g; tins
      // tare 18 g holding 50 g dry soil) so the Insights overlay has a real pair to
      // compare. Raw weighings give w = 6/8/9/10/12 % and a denser, drier optimum
      // than BH-04 above — the engine fits a peak near OMC ≈ 9 %, MDD ≈ 2.05 Mg/m³
      // (Gₛ = 2.68), so the two curves separate cleanly (higher + left-shifted).
      // Distinct inputs ⇒ distinct input-hash slug, so this never collides with or
      // replaces the BH-04 compaction row.
      body: {
        module: "compaction",
        mouldMass: 1875,
        mouldVolume: 1000,
        compTrials: [
          { mouldSoilMass: 3975, tinMass: 18, tinWetMass: 71, tinDryMass: 68 },
          { mouldSoilMass: 4065, tinMass: 18, tinWetMass: 72, tinDryMass: 68 },
          { mouldSoilMass: 4110, tinMass: 18, tinWetMass: 72.5, tinDryMass: 68 },
          { mouldSoilMass: 4120, tinMass: 18, tinWetMass: 73, tinDryMass: 68 },
          { mouldSoilMass: 4100, tinMass: 18, tinWetMass: 74, tinDryMass: 68 },
        ],
        specificGravity: 2.68,
        waterDensity: 1.0,
      },
    },
    {
      projectSlug: "riverside", // Geotechnical — sieve analysis / grading on BH-04
      // Retained masses (total 500 g) put the curve exactly on 60 % at 2.0 mm,
      // 30 % at 0.6 mm and 10 % at 0.15 mm, so D₆₀/D₃₀/D₁₀ = 2.0/0.6/0.15 →
      // Cᵤ = 13.33, C𝒸 = 1.20; gravel 40 / sand 56 / fines 4 % → SW (well-graded sand).
      body: {
        module: "particle-size",
        sieves: [
          { size: 10.0, retained: 40 },
          { size: 6.3, retained: 35 },
          { size: 3.35, retained: 75 },
          { size: 2.0, retained: 50 },
          { size: 1.18, retained: 60 },
          { size: 0.6, retained: 90 },
          { size: 0.3, retained: 60 },
          { size: 0.15, retained: 40 },
          { size: 0.063, retained: 30 },
        ],
        panMass: 20,
      },
    },
    {
      projectSlug: "riverside", // Geotechnical — direct shear box on BH-04
      // Raw readings on the 60 mm box (A = 3600 mm²) with a 1.8 N/div ring reduce
      // to peaks exactly on τ = 15 + 0.5·σₙ, so the least-squares envelope is
      // exact: φ = arctan(0.5) = 26.57°, c = 15.0 kPa, R² = 1.0.
      body: {
        module: "direct-shear",
        boxSide: 60,
        provingRing: 1.8,
        shearSpecimens: [
          { normalLoad: 360, shearRingReading: 130 },
          { normalLoad: 720, shearRingReading: 230 },
          { normalLoad: 1080, shearRingReading: 330 },
          { normalLoad: 1440, shearRingReading: 430 },
        ],
      },
    },
    {
      projectSlug: "meridian", // Meridian Tower — RC beam flexural resistance (EC2)
      // Singly-reinforced 300×450 section, A_s = 1470 mm², C30/500. The EC2
      // stress block gives x = 156.65 mm (x/d = 0.348 → ductile), z = 387.34 mm,
      // so M_Rd = A_s·f_yd·z = 247.56 kN·m; ρ = 1.089 %.
      body: { module: "rc-beam-flexure", b: 300, d: 450, As: 1470, fck: 30, fyk: 500 },
    },
    {
      projectSlug: "riverside", // Riverside Bridge — open-channel hydraulics at the crossing
      // Trapezoidal channel b = 6 m, y = 2 m, 2H:1V sides, n = 0.025, S = 0.001:
      // A = 20 m², P = 14.944 m, R = 1.338 m → V = 1.536 m/s, Q = 30.72 m³/s;
      // Fr = 0.41 → subcritical (Chow, Open-Channel Hydraulics).
      body: {
        module: "manning",
        channelWidth: 6,
        flowDepth: 2,
        sideSlope: 2,
        roughness: 0.025,
        bedSlope: 0.001,
      },
    },
    {
      projectSlug: "riverside", // Riverside Bridge — closed-loop control traverse for setting-out
      // A 4-leg closed loop from station 1 (E₀ = N₀ = 1000 m): legs due E/S/W and a
      // short closing leg due N. Raw latitudes sum to −1.0 m and departures to 0.0 m,
      // so the linear misclosure e = 1.000 m over a perimeter P = 599 m → relative
      // precision 1:599. The Bowditch (compass) rule distributes the error in
      // proportion to leg length, closing the traverse exactly; the shoelace area of
      // the adjusted polygon is A = 19,899.83 m² (Ghilani, Elementary Surveying).
      body: {
        module: "traverse-bowditch",
        legs: [
          { bearing: 90, length: 200 },
          { bearing: 180, length: 100 },
          { bearing: 270, length: 200 },
          { bearing: 0, length: 99 },
        ],
        startEasting: 1000,
        startNorthing: 1000,
        lengthUnit: "m",
      },
    },
    {
      projectSlug: "riverside", // Riverside Bridge — crest vertical curve on the approach road
      // An equal-tangent crest joining a +2 % up-grade to a −4 % down-grade over
      // L = 300 m, PVI at station 1000 m / elevation 100.00 m. → A = 6 %, K = 50 m/%,
      // BVC sta 850 / 97.00 m, EVC sta 1150 / 94.00 m, high point at sta 950 / 98.00 m
      // (AASHTO Green Book, equal-tangent parabolic vertical curve).
      body: {
        module: "vertical-curve",
        g1: 2,
        g2: -4,
        curveLength: 300,
        pviStation: 1000,
        pviElevation: 100,
        lengthUnit: "m",
      },
    },
    {
      projectSlug: "riverside", // Riverside Bridge — DO sag downstream of a wastewater outfall
      // A classic Streeter–Phelps reach below a discharge: ultimate BOD L₀ = 20 mg/L,
      // initial deficit D₀ = 2 mg/L, k_d = 0.30 /day, k_r = 0.60 /day, DO_sat = 9 mg/L,
      // stream velocity u = 0.4 m/s. → self-purification ratio f = 2.0, critical time
      // t_c = 1.959 d, critical deficit D_c = 5.556 mg/L, minimum DO = 3.444 mg/L,
      // reached x_c = 67.7 km downstream (Davis, Environmental Engineering).
      body: {
        module: "do-sag",
        l0: 20,
        d0: 2,
        kd: 0.3,
        kr: 0.6,
        doSat: 9,
        velocity: 0.4,
      },
    },
    {
      projectSlug: "riverside", // Riverside Bridge — energy dissipation below a spillway/sluice
      // A textbook hydraulic jump in a wide rectangular channel: approach depth
      // y₁ = 0.5 m, unit discharge q = 3 m²/s, g = 9.81 → V₁ = 6 m/s, Fr₁ = 2.709
      // (supercritical), sequent depth y₂ = 1.682 m, downstream Fr₂ = 0.439,
      // head dissipated ΔE = 0.491 m, critical depth y_c = 0.972 m — an
      // "oscillating jump" (Chow, Open-Channel Hydraulics).
      body: {
        module: "hydraulic-jump",
        y1: 0.5,
        q: 3,
        g: 9.81,
      },
    },
  ];
  // Section 7 is the ONLY part that calls the compute engine. A catalog-only
  // reseed (analyses:false) skips it entirely, so it never waits on a sleeping
  // engine and never fails when the engine is unreachable.
  let analysisCount = 0;
  if (withAnalyses) {
    for (const a of seededAnalyses) {
      if (!idBySlug.get(a.projectSlug)) continue; // project must have been seeded
      const outcome = await runCompute(a.body);
      // Never plant an unverifiable row: a result with no engine version to
      // stamp lands as engine_version NULL and trips the Needs-attention
      // silent-fallback flag — exactly what happened to the Oct 2026
      // example-project beam + triaxial rows (seeded while the fallback
      // carried no version) and the Sep 2026 Riverside/Meridian rows. A
      // fallback WITH a verified golden still persists: its numbers are
      // engine-0.1.0 goldens from verified-testing-examples.json, stamped
      // 0.1.0, so no flag. Fail loudly here so a seeded module missing its
      // golden gets generated instead of seeding silent. (The wizard save
      // path already refuses every fallback; the seed is the only write path
      // that may persist one — and only with golden provenance.)
      if (outcome.engineVersion == null) {
        throw new Error(
          `seed analysis(${a.projectSlug}): refusing to persist ${a.body.module} with no engine version — ${outcome.source === "engine" ? "the live engine returned no version" : "the engine is unavailable and no verified golden exists for this module"}`,
        );
      }
      const res = await persistAnalysis({ projectSlug: a.projectSlug, outcome });
      if (!res.ok) throw new Error(`seed analysis(${a.projectSlug}): ${res.error}`);
      analysisCount++;
    }
  }

  return {
    method_domains: domainRows.length,
    method_catalog: methodRows.length,
    materials: materialRows.length,
    projects: projectRows.length,
    datasets: datasetRows.length,
    reports: reportRows.length,
    learning_paths: COURSES.length,
    lessons: lessonCount,
    lesson_blocks: blockCount,
    standards: referenceRows.length,
    analyses: analysisCount,
  };
}
