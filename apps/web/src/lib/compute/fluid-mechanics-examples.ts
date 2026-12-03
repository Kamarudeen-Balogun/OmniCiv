/**
 * Worked examples for the fluid-mechanics course.
 *
 * Both examples are the engine's own output — modules
 * hyd.hydrostatic_pressure and hyd.venturi_meter (White — Fluid
 * Mechanics) — imported verbatim from the compute library, so the
 * course teaches the exact numbers the platform computes. No
 * hand-verified example remains for this course: the numbers match the
 * old hand examples exactly, with ONE honest correction — the hand
 * pressure example printed "49.05 + 101.3 = 150.38 kPa", but that sum
 * is 150.35 kPa (150.38 is what the unrounded standard atmosphere
 * 101.325 kPa gives). The engine reports the sum of the stated
 * inputs, and the lesson + quiz are corrected to match. The pipe-flow,
 * Manning and hydraulic-jump lessons reuse the engine's own
 * PIPE_FLOW_EXAMPLE, MANNING_EXAMPLE and HYDRAULIC_JUMP_EXAMPLE. The
 * Venturi numbers deliberately reuse the pipe example's flow
 * (Q = 0.1 m³/s through a 0.3 m pipe), so the hand work and the engine
 * work meet on the same flow — the upstream velocity 1.4147 m/s is the
 * same number hyd.pipe_flow returns for that pipe.
 */

// Hydrostatic pressure — engine-driven (hyd.hydrostatic_pressure).
export { FLUID_HYDROSTATIC_EXAMPLE as FLUID_PRESSURE_EXAMPLE } from "./fluid-hydrostatic-example";

// The Venturi meter — engine-driven (hyd.venturi_meter).
export { FLUID_VENTURI_EXAMPLE } from "./fluid-venturi-example";
