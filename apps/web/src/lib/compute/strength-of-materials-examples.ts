/**
 * Worked examples for the strength-of-materials course.
 *
 * All four examples are the engine's own output — modules
 * struct.axial_stress, struct.bending_stress, struct.shear_stress and
 * struct.torsion (Gere & Goodno — Mechanics of Materials) — imported
 * verbatim from the compute library, so the course teaches the exact
 * numbers the platform computes. No hand-verified example remains for
 * this course: the numbers match the old hand examples exactly
 * (σ 200 MPa, ε 0.001, δ 2.0 mm; I 66,666,666.67 mm⁴, Z 666,667 mm³,
 * σ_max 30 MPa; τ_avg 1.5 MPa, τ_max 2.25 MPa; J 613,592 mm⁴,
 * τ_max 40.7 MPa, φ 1.77°). The buckling lesson already reuses the
 * engine's own COLUMN_BUCKLING_EXAMPLE.
 *
 * Two honest differences from the hand examples they replace: the
 * axial example takes f_y = 275 MPa (S275 steel) as a given input so
 * the "below yield" check is a real engine check, and the shear
 * example carries a fourth step — a VQ/Ib check at the neutral axis
 * showing where the 1.5 factor comes from.
 */

// Axial load — engine-driven (struct.axial_stress).
export { SOM_AXIAL_ENGINE_EXAMPLE as SOM_AXIAL_EXAMPLE } from "./strength-axial-example";

// Bending stress — engine-driven (struct.bending_stress).
export { SOM_BENDING_ENGINE_EXAMPLE as SOM_BENDING_EXAMPLE } from "./strength-bending-example";

// Shear stress in a rectangular beam — engine-driven (struct.shear_stress).
export { SOM_SHEAR_ENGINE_EXAMPLE as SOM_SHEAR_EXAMPLE } from "./strength-shear-example";

// Torsion — engine-driven (struct.torsion).
export { SOM_TORSION_ENGINE_EXAMPLE as SOM_TORSION_EXAMPLE } from "./strength-torsion-example";
