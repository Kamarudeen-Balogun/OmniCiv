/**
 * Worked examples for the hydrology course.
 *
 * All four examples are the engine's own output — modules
 * hyd.rational_runoff, hyd.unit_hydrograph, hyd.flood_frequency and
 * hyd.infiltration (Chow — Applied Hydrology) — imported verbatim from
 * the compute library, so the course teaches the exact numbers the
 * platform computes. No hand-verified example remains for this course:
 * the numbers match the old hand examples exactly (Tc 15.1 min, Qp
 * 25.0 m³/s; excess 50 mm, volume 125,000 m³, peak 11.57 m³/s; Q100
 * 82.6 m³/s; losses 36 mm, Φ-index 12 mm/hr). The catchment is the same
 * 2.5 km² throughout, so the lessons build on each other. The intensity
 * stays a given input, read from the local IDF curves — it is never
 * calculated.
 */

// Rational method — engine-driven (hyd.rational_runoff).
export { HYDRO_RATIONAL_EXAMPLE } from "./hydrology-rational-example";

// Triangular hydrograph — engine-driven (hyd.unit_hydrograph).
export { HYDRO_HYDROGRAPH_EXAMPLE } from "./hydrology-hydrograph-example";

// Gumbel 100-year flood — engine-driven (hyd.flood_frequency).
export { HYDRO_FLOOD_EXAMPLE } from "./hydrology-flood-example";

// Φ-index of a storm — engine-driven (hyd.infiltration).
export { HYDRO_INFILTRATION_EXAMPLE } from "./hydrology-infiltration-example";
