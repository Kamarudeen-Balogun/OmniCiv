/**
 * Worked examples for the deep-foundations course.
 *
 * The single-pile example is the engine's own output — module
 * geotech.pile_capacity (BS 8004, α-method), imported verbatim from the
 * compute library, so the course teaches the exact numbers the platform
 * computes. The pile-group example is now the engine's own output too —
 * module geotech.pile_group (Das — Geotechnical Engineering): the
 * single-pile capacity and the unit resistances are GIVEN from the
 * single-pile lesson's soil, and the module compares the individual and
 * block failure modes. No hand-verified example remains for this course.
 * The shallow-footing contrast in the first lesson reuses the engine's own
 * BEARING_CAPACITY_EXAMPLE instead. The pad-footing examples are the
 * engine's own output too — module struct.pad_footing (BS 8110 default,
 * with EC2 and ACI variants of the same footing) — and drive the
 * pad-footing lesson.
 */

// Single pile — engine-driven (geotech.pile_capacity, BS 8004).
export { PILE_CAPACITY_EXAMPLE as PILE_EXAMPLE } from "./pile-capacity-example";

// Pile group — engine-driven (geotech.pile_group).
export { PILE_GROUP_ENGINE_EXAMPLE as PILE_GROUP_EXAMPLE } from "./pile-group-example";

// Pad footing — engine-driven (struct.pad_footing, BS 8110 default; EC2/ACI variants).
export {
  PAD_FOOTING_EXAMPLE as PAD_EXAMPLE,
  PAD_FOOTING_EC2_EXAMPLE as PAD_EC2_EXAMPLE,
  PAD_FOOTING_ACI_EXAMPLE as PAD_ACI_EXAMPLE,
} from "./pad-footing-example";

// Strip footing — engine-driven (struct.strip_footing, BS 8110 default; EC2/ACI variants).
export {
  STRIP_FOOTING_EXAMPLE as STRIP_EXAMPLE,
  STRIP_FOOTING_EC2_EXAMPLE as STRIP_EC2_EXAMPLE,
  STRIP_FOOTING_ACI_EXAMPLE as STRIP_ACI_EXAMPLE,
} from "./strip-footing-example";

// Raft foundation — engine-driven (struct.raft_foundation, BS 8110 default; EC2/ACI variants).
export {
  RAFT_FOUNDATION_EXAMPLE as RAFT_EXAMPLE,
  RAFT_FOUNDATION_EC2_EXAMPLE as RAFT_EC2_EXAMPLE,
  RAFT_FOUNDATION_ACI_EXAMPLE as RAFT_ACI_EXAMPLE,
} from "./raft-foundation-example";

// Combined footing — engine-driven (struct.combined_footing, BS 8110 default; EC2/ACI variants).
export {
  COMBINED_FOOTING_EXAMPLE as COMBINED_EXAMPLE,
  COMBINED_FOOTING_EC2_EXAMPLE as COMBINED_EC2_EXAMPLE,
  COMBINED_FOOTING_ACI_EXAMPLE as COMBINED_ACI_EXAMPLE,
} from "./combined-footing-example";
