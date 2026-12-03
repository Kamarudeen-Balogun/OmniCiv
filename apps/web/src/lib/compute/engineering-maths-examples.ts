/**
 * Worked examples for the engineering-mathematics course.
 *
 * All three examples are the engine's own output — modules
 * math.beam_calculus, math.linear_system_2x2 and math.beam_ode (Stewart —
 * Calculus; Kreyszig — Advanced Engineering Mathematics) — imported
 * verbatim from the compute library, so the course teaches the exact
 * numbers the platform computes. No hand-verified example remains for
 * this course: the numbers match the old hand examples exactly (R = 30 kN,
 * M_max = 45 kN·m, ∫V dx = 0, ∫M dx = 180 kN·m², trapezoidal 175,
 * Simpson 180; det −17, x = 2, y = 3; C₁ = −90 kN·m², δ_mid = 8.44 mm,
 * slope_A = −0.0045 rad).
 *
 * Two honest differences from the hand examples they replace: the beam
 * calculus example now carries the trapezoidal (175) and Simpson (180)
 * estimates as intermediate results, not just as steps, and the matrix
 * example's y step is labelled "matrix-substitute" (it IS a substitution
 * from equation (2)) instead of sharing "matrix-solve" with the x step.
 * The beam module (struct.beam_simply_supported) already returns R = 30,
 * M_max = 45 and δ_max = 8.437 mm for the same inputs — the calculus and
 * ODE modules exist because it returns neither the diagram areas nor the
 * integration constants and support slope.
 */

// Beam calculus — engine-driven (math.beam_calculus).
export { MATHS_BEAM_CALCULUS_ENGINE_EXAMPLE as MATHS_BEAM_CALCULUS_EXAMPLE } from "./maths-beam-calculus-example";

// Solving two equations — engine-driven (math.linear_system_2x2).
export { MATHS_MATRIX_ENGINE_EXAMPLE as MATHS_MATRIX_EXAMPLE } from "./maths-linear-system-example";

// The beam equation — engine-driven (math.beam_ode).
export { MATHS_BEAM_ODE_ENGINE_EXAMPLE as MATHS_BEAM_ODE_EXAMPLE } from "./maths-beam-ode-example";
