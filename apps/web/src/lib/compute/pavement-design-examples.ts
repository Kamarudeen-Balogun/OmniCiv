import type { WorkedExample } from "./types";

/**
 * Worked examples for the pavement-design course.
 *
 * All three examples are the engine's own output — modules
 * transport.pavement_traffic, transport.pavement_flexible and
 * transport.pavement_rigid (AASHTO 1993) — imported verbatim from the
 * compute library, so the course teaches the exact numbers the platform
 * computes. No hand-verified example remains for this course: the traffic
 * numbers match the old hand example exactly (240 ESALs/day, G = 26.87,
 * W18 = 2,353,845); the flexible example corrects it (the required SN is
 * solved from the AASHTO equation, 3.47 — not the nomograph reading 3.40 —
 * and the base is 175 mm, not 150 mm, because the exact mm→in conversion
 * shows the hand section failing); the rigid example computes the radius
 * of relative stiffness l = 799.81 mm and the contact radius b = 140.68 mm
 * instead of taking them as givens, and checks all three load positions —
 * the edge stress (2.415 MPa) governs, not the interior one. The road is
 * the same one throughout (AADT 5,000, subgrade CBR 7.5%), so the lessons
 * build on each other.
 */

// Design traffic — engine-driven (transport.pavement_traffic, AASHTO 1993).
export { PAVEMENT_TRAFFIC_EXAMPLE } from "./pavement-traffic-example";

// Flexible pavement — engine-driven (transport.pavement_flexible, AASHTO 1993).
export { PAVEMENT_FLEXIBLE_EXAMPLE } from "./pavement-flexible-example";

// Rigid pavement — engine-driven (transport.pavement_rigid, Westergaard / AASHTO 1993).
export { PAVEMENT_RIGID_EXAMPLE } from "./pavement-rigid-example";

export type { WorkedExample };
