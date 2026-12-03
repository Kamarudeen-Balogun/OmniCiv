/**
 * Worked examples for the water-treatment course.
 *
 * Both examples are the engine's own output — modules env.water_filtration
 * (Ten States Standards practice) and env.water_disinfection (USEPA
 * Surface Water Treatment Rules CT tables as the source of the GIVEN
 * required CT) — imported verbatim from the compute library, so the course
 * teaches the exact numbers the platform computes. No hand-verified
 * example remains for this course: the filtration numbers match the old
 * hand example exactly (83.33 m², four beds of 21 m², 4.96 m/h, backwash
 * 420 m³/day = 4.2%), and the disinfection numbers match it exactly too
 * (dose 1.5 mg/L, CT 45, 15 kg/day) — with two honest additions the hand
 * example glossed over: with one bed out for backwash the rate on the
 * remaining three rises to 6.61 m/h, above the design rate; and the CT
 * requirement is met exactly, with zero margin. The plant is the same one
 * throughout (10,000 m³/day), so the lessons build on each other.
 */

// Rapid sand filtration — engine-driven (env.water_filtration).
export { WATER_FILTRATION_EXAMPLE } from "./water-filtration-example";

// Chlorination — engine-driven (env.water_disinfection).
export { WATER_DISINFECTION_EXAMPLE } from "./water-disinfection-example";
