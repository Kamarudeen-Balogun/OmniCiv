/**
 * Worked examples for the soil-index-properties course.
 *
 * The phase-relationships example is the engine's own output — module
 * geotech.phase_relationships (Das — Geotechnical Engineering),
 * imported verbatim from the compute library, so the course teaches the
 * exact numbers the platform computes. No hand-verified example remains
 * for this course: the numbers match the old hand example exactly,
 * with ONE honest note — the hand example printed
 * "14.32 × 1.30 = 18.61 kN/m³", but 14.32 × 1.30 is 18.62; the hand
 * value 18.61 comes from the unrounded dry unit weight
 * (14.3173 × 1.30 = 18.61), which the engine carries and shows in the
 * substituted line. The Atterberg, particle-size and compaction lessons
 * reuse the engine's own ATTERBERG_EXAMPLE, PARTICLE_SIZE_EXAMPLE and
 * COMPACTION_EXAMPLE instead.
 */

// Phase relationships — engine-driven (geotech.phase_relationships).
export { SOIL_PHASE_ENGINE_EXAMPLE as SOIL_PHASE_EXAMPLE } from "./soil-phase-example";
