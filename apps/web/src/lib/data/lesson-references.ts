import { REFERENCES, type Reference } from "./references";

/**
 * Lesson → knowledge-base mapping — the textbook link.
 *
 * Every Learn lesson names the reference entries that genuinely cover the
 * same topic, so a student opening the lesson (from Learn, or from a class
 * assignment) sees "From the knowledge base" and can read deeper. Keys are
 * namespaced `course:lesson` — bare lesson ids collide across courses
 * (`hydraulic-jump` is taught in both fluid-mechanics and open-channel;
 * `field-decisions` in both levelling-reduction and traverse-surveying).
 *
 * Rules for this table (do not weaken them when adding rows):
 * - Every code must exist in REFERENCES. The smoke pins this.
 * - Most specific first: the code the lesson itself cites, then the code
 *   that governs the method, then the textbook that teaches it.
 * - At most 4 entries, and only where the lesson genuinely teaches all of
 *   them (the four footing lessons cite four codes in their own text).
 * - A lesson with no genuine match gets NO row: the section simply does
 *   not render, rather than linking to something that does not cover it.
 *   (professional-practice:final-year-project and
 *   professional-practice:career-cpd have no standard or textbook behind
 *   them in this library, so they are deliberately unmapped.)
 * - The six `bearing-capacity` / `slope-stability` rows marked STALE below
 *   are lessons that live in the database but were renamed out of the
 *   bundle (publish is upsert-only, so the rows linger). They still render
 *   when opened, so they are mapped by topic like any other lesson; the
 *   rows are a cleanup candidate, not a reason to leave live lessons
 *   unlinked.
 *
 * This table is the authoring source. It is seeded into the database
 * (`lesson_references`) by `syncReferenceCatalog` on Publish, and the
 * lesson page reads it back from there — never from this file at render
 * time. `referencesForLesson` below is the bundle-side resolver the smoke
 * and the seed use to turn codes into Reference objects.
 */

export const LESSON_REFERENCES: Record<string, string[]> = {
  // ── 100 level: foundations ─────────────────────────────────────────────
  "engineering-mathematics:differentiation": ["Stewart — Calculus"],
  "engineering-mathematics:integration": ["Stewart — Calculus"],
  "engineering-mathematics:simultaneous-equations": ["Kreyszig — Advanced Engineering Mathematics"],
  "engineering-mathematics:beam-ode": [
    "Kreyszig — Advanced Engineering Mathematics",
    "Stewart — Calculus",
  ],

  // ── 200 level: the discipline's basics ─────────────────────────────────
  "strength-of-materials:stress-strain": ["Gere & Goodno — Mechanics of Materials"],
  "strength-of-materials:bending-stress": ["Gere & Goodno — Mechanics of Materials"],
  "strength-of-materials:shear-stress": ["Gere & Goodno — Mechanics of Materials"],
  "strength-of-materials:torsion": ["Gere & Goodno — Mechanics of Materials"],
  "strength-of-materials:buckling": ["BS EN 1993-1-1", "Gere & Goodno — Mechanics of Materials"],

  "beam-statics:supports-equilibrium": ["Hibbeler — Structural Analysis", "OMNICIV-STR-01"],
  "beam-statics:reactions": ["Hibbeler — Structural Analysis", "OMNICIV-STR-01"],
  "beam-statics:sfd-bmd": ["Hibbeler — Structural Analysis", "OMNICIV-STR-01"],
  "beam-statics:general-beams": ["Hibbeler — Structural Analysis", "OMNICIV-STR-01"],
  "beam-statics:indeterminate-deflection": ["Hibbeler — Structural Analysis"],

  "truss-analysis:model-and-stability": ["Hibbeler — Structural Analysis"],
  "truss-analysis:method-of-joints": ["Hibbeler — Structural Analysis"],
  "truss-analysis:method-of-sections": ["Hibbeler — Structural Analysis"],

  "indeterminate-structures:when-statics-is-not-enough": ["Hibbeler — Structural Analysis"],
  "indeterminate-structures:the-stiffness-idea": ["Hibbeler — Structural Analysis"],
  "indeterminate-structures:read-the-answer": ["Hibbeler — Structural Analysis"],

  "fluid-mechanics:pressure": ["White — Fluid Mechanics", "Chadwick — Hydraulics"],
  "fluid-mechanics:continuity-bernoulli": ["White — Fluid Mechanics", "Chadwick — Hydraulics"],
  "fluid-mechanics:reynolds-pipe-flow": ["White — Fluid Mechanics", "Chadwick — Hydraulics"],
  "fluid-mechanics:open-channel-manning": ["Chow — Open-Channel Hydraulics", "Chadwick — Hydraulics"],
  "fluid-mechanics:hydraulic-jump": ["Chow — Open-Channel Hydraulics", "Chadwick — Hydraulics"],

  "soil-index-properties:phase-relationships": [
    "Das — Geotechnical Engineering",
    "Craig's Soil Mechanics",
  ],
  "soil-index-properties:atterberg-limits": [
    "BS 1377-2",
    "ASTM D4318",
    "Das — Geotechnical Engineering",
  ],
  "soil-index-properties:particle-size": [
    "BS 1377-2",
    "ASTM D6913",
    "Das — Geotechnical Engineering",
  ],
  "soil-index-properties:compaction": [
    "BS 1377-4",
    "ASTM D698",
    "Das — Geotechnical Engineering",
  ],
  "soil-index-properties:classification": [
    "BS EN ISO 14688-1",
    "ASTM D2487",
    "Craig's Soil Mechanics",
  ],

  "mohr-coulomb:effective-stress": [
    "OMNICIV-GEO-01",
    "BS 1377-8",
    "Terzaghi — Soil Mechanics",
  ],
  "mohr-coulomb:mohr-circle": ["OMNICIV-GEO-01", "Craig's Soil Mechanics"],
  "mohr-coulomb:fit-envelope": ["OMNICIV-GEO-01", "BS 1377-8", "Craig's Soil Mechanics"],

  // ── 300 level: core analysis ───────────────────────────────────────────
  "open-channel:uniform-flow": ["Chow — Open-Channel Hydraulics", "Chadwick — Hydraulics"],
  "open-channel:any-section": ["Chow — Open-Channel Hydraulics", "Chadwick — Hydraulics"],
  "open-channel:critical-flow": ["Chow — Open-Channel Hydraulics", "Chadwick — Hydraulics"],
  "open-channel:hydraulic-jump": ["Chow — Open-Channel Hydraulics", "Chadwick — Hydraulics"],

  "pressure-pipe-flow:darcy-weisbach": ["White — Fluid Mechanics", "Chadwick — Hydraulics"],
  "pressure-pipe-flow:friction-factor": ["White — Fluid Mechanics", "Chadwick — Hydraulics"],
  "pressure-pipe-flow:hazen-williams-unknowns": [
    "White — Fluid Mechanics",
    "Chadwick — Hydraulics",
  ],

  "hydrology:rainfall-runoff": ["Chow — Applied Hydrology", "USDA TR-55"],
  "hydrology:time-of-concentration": ["Chow — Applied Hydrology", "USDA TR-55"],
  "hydrology:hydrographs": ["Chow — Applied Hydrology", "USDA TR-55"],
  "hydrology:flood-frequency": ["Chow — Applied Hydrology"],
  "hydrology:infiltration-losses": ["Chow — Applied Hydrology"],

  "lateral-earth-pressure:states-and-coefficients": [
    "BS EN 1997-1",
    "Craig's Soil Mechanics",
    "Das — Geotechnical Engineering",
  ],
  "lateral-earth-pressure:pressure-profile": ["BS EN 1997-1", "Craig's Soil Mechanics"],
  "lateral-earth-pressure:wall-stability": [
    "BS EN 1997-1",
    "Craig's Soil Mechanics",
    "Das — Geotechnical Engineering",
  ],

  "slope-stability:factor-of-safety": [
    "BS EN 1997-1",
    "Craig's Soil Mechanics",
    "Das — Geotechnical Engineering",
  ],
  "slope-stability:infinite-slope": [
    "Craig's Soil Mechanics",
    "Das — Geotechnical Engineering",
    "BS EN 1997-1",
  ],
  "slope-stability:method-of-slices": ["Craig's Soil Mechanics", "Das — Geotechnical Engineering"],

  "consolidation:compression-law": ["BS 1377-5", "ASTM D2435", "Craig's Soil Mechanics"],
  "consolidation:stress-history": [
    "BS 1377-5",
    "Craig's Soil Mechanics",
    "Das — Geotechnical Engineering",
  ],
  "consolidation:time-rate": [
    "BS 1377-5",
    "Terzaghi — Soil Mechanics",
    "Craig's Soil Mechanics",
  ],

  "bearing-capacity:failure-and-equation": [
    "BS EN 1997-1",
    "BS 8004",
    "Terzaghi — Soil Mechanics",
  ],
  "bearing-capacity:factors-and-drainage": ["BS EN 1997-1", "BS 8004"],
  "bearing-capacity:allowable-and-sizing": ["BS EN 1997-1", "BS 8004"],

  "traverse-surveying:traverse-closure": [
    "Uren — Surveying for Engineers",
    "Schofield — Engineering Surveying",
  ],
  "traverse-surveying:bowditch-adjustment": [
    "Uren — Surveying for Engineers",
    "Schofield — Engineering Surveying",
    "Ghilani — Elementary Surveying",
  ],
  "traverse-surveying:coordinates-area": [
    "Uren — Surveying for Engineers",
    "Ghilani — Elementary Surveying",
  ],
  "traverse-surveying:field-decisions": [
    "RICS Measured Surveys",
    "Uren — Surveying for Engineers",
  ],

  "levelling-reduction:reduced-level": [
    "Uren — Surveying for Engineers",
    "Schofield — Engineering Surveying",
  ],
  "levelling-reduction:collimation-checks": [
    "Uren — Surveying for Engineers",
    "Schofield — Engineering Surveying",
  ],
  "levelling-reduction:misclosure-adjust": ["Uren — Surveying for Engineers", "BS EN ISO 17123-1"],
  "levelling-reduction:field-decisions": [
    "RICS Measured Surveys",
    "Uren — Surveying for Engineers",
  ],

  // ── 400 level: design & application ────────────────────────────────────
  "reinforced-concrete-beam:flexural-reinforcement": [
    "BS 8110-1",
    "BS EN 1992-1-1",
    "Mosley — RC Design",
  ],
  "reinforced-concrete-beam:moment-capacity-check": [
    "BS 8110-1",
    "BS EN 1992-1-1",
    "Mosley — RC Design",
  ],
  "reinforced-concrete-beam:shear-reinforcement": ["BS 8110-1", "BS EN 1992-1-1", "ACI 318"],
  "reinforced-concrete-beam:any-section-codes": ["BS 8110-1", "BS EN 1992-1-1", "ACI 318"],
  "reinforced-concrete-beam:rc-slab-design": ["BS EN 1992-1-1", "BS 8110-1", "ACI 318"],

  "rc-beam-shear:shear-truss": ["BS 8110-1", "BS EN 1992-1-1"],
  "rc-beam-shear:ec2-variable-strut": ["BS EN 1992-1-1", "BS 8110-1"],
  "rc-beam-shear:capacity-and-aci": ["ACI 318", "BS EN 1992-1-1", "BS 8110-1"],

  "rc-column:why-interaction": ["BS EN 1992-1-1", "BS 8110-1", "ACI 318"],
  "rc-column:anchor-points": ["ACI 318", "BS EN 1992-1-1", "BS 8110-1"],
  "rc-column:codes-and-sections": ["BS 8110-1", "ACI 318", "BS EN 1992-1-1"],

  "column-buckling:euler-buckling": [
    "BS EN 1993-1-1",
    "Gere & Goodno — Mechanics of Materials",
  ],
  "column-buckling:slenderness-limits": ["AISC 360", "BS EN 1993-1-1"],
  "column-buckling:buckling-in-design": ["BS EN 1993-1-1", "AISC 360", "BS 5950-1"],
  "column-buckling:code-resistance": ["BS EN 1993-1-1", "AISC 360"],

  "steel-design:steel-grades-sections": [
    "BS EN 1993-1-1",
    "BS 5950-1",
    "Steel Designers' Manual",
  ],
  "steel-design:tension-members": ["BS 5950-1", "BS EN 1993-1-1", "AISC 360"],
  "steel-design:compression-ec3": ["BS EN 1993-1-1", "Steel Designers' Manual"],
  "steel-design:connections": ["BS 5950-1", "BS EN 1993-1-8", "AISC 360"],
  "steel-design:beams-ltb": ["BS 5950-1", "BS EN 1993-1-1", "AISC 360"],

  "structural-safety:wind-how-it-pushes": ["ASCE 7", "BS EN 1991-1-4"],
  "structural-safety:wind-eurocode": ["BS EN 1991-1-4", "ASCE 7"],
  "structural-safety:earthquake-base-shear": ["ASCE 7", "BS EN 1998-1"],
  "structural-safety:earthquake-eurocode": ["BS EN 1998-1", "ASCE 7"],
  "structural-safety:steel-column-bs5950": ["BS 5950-1", "BS EN 1993-1-1"],

  "deep-foundations:when-shallow-fails": ["BS 8004", "BS EN 1997-1"],
  "deep-foundations:pad-footing": [
    "BS EN 1997-1",
    "BS EN 1992-1-1",
    "BS 8110-1",
    "ACI 318",
  ],
  "deep-foundations:strip-footing": [
    "BS EN 1997-1",
    "BS EN 1992-1-1",
    "BS 8110-1",
    "ACI 318",
  ],
  "deep-foundations:combined-footing": [
    "BS EN 1997-1",
    "BS EN 1992-1-1",
    "BS 8110-1",
    "ACI 318",
  ],
  "deep-foundations:single-pile-capacity": ["BS 8004", "BS EN 1997-1"],
  "deep-foundations:pile-groups": [
    "Das — Geotechnical Engineering",
    "BS 8004",
    "BS EN 1997-1",
  ],
  "deep-foundations:pile-types-installation": ["BS 8004", "BS EN 1997-1"],
  "deep-foundations:rafts": ["BS EN 1997-1", "BS EN 1992-1-1", "BS 8110-1", "ACI 318"],

  "foundation-settlement:bearing-is-not-enough": ["BS EN 1997-1", "BS 8004"],
  "foundation-settlement:elastic-settlement": [
    "BS 8004",
    "BS EN 1997-1",
    "Das — Geotechnical Engineering",
  ],
  "foundation-settlement:schmertmann-sands": ["BS 8004", "BS EN 1997-1"],
  "foundation-settlement:total-and-allowable": ["BS EN 1997-1", "BS 8004"],

  "ground-investigation:why-investigate": [
    "BS EN ISO 22476-3",
    "BS EN 1997-2",
    "ASTM D1586",
  ],
  "ground-investigation:spt-correlations": ["BS EN ISO 22476-3", "ASTM D1586"],
  "ground-investigation:cpt-sounding": ["ASTM D5778", "BS EN 1997-2"],
  "ground-investigation:permeability": ["BS 1377-5", "Craig's Soil Mechanics"],
  "ground-investigation:cbr-subgrade": ["BS 1377-4", "Das — Geotechnical Engineering"],

  "materials-lab:aggregate-grading": [
    "BS EN 1097-6",
    "ASTM D4791",
    "Neville — Properties of Concrete",
  ],
  "materials-lab:steel-tensile": ["BS EN ISO 6892-1"],
  "materials-lab:slump-workability": [
    "BS EN 206",
    "BS EN 12350-2",
    "Neville — Properties of Concrete",
  ],
  "materials-lab:when-a-test-fails": ["BS EN 12390-3", "Neville — Properties of Concrete"],

  "concrete-strength-quality:test-procedures": [
    "BS EN 12390-3",
    "ASTM C39",
    "Neville — Properties of Concrete",
  ],
  "concrete-strength-quality:characteristic-strength": [
    "BS EN 206",
    "BS 8500-1",
    "Neville — Properties of Concrete",
  ],
  "concrete-strength-quality:batch-variability": ["BS EN 206", "Neville — Properties of Concrete"],

  "sedimentation-settling:terminal-velocity": [
    "Metcalf & Eddy — Wastewater",
    "Crittenden — Water Treatment",
  ],
  "sedimentation-settling:drag-regimes": [
    "Metcalf & Eddy — Wastewater",
    "Crittenden — Water Treatment",
  ],
  "sedimentation-settling:ideal-basin": [
    "Metcalf & Eddy — Wastewater",
    "Crittenden — Water Treatment",
  ],

  "water-treatment:source-quality": [
    "WHO Drinking-water Guidelines",
    "Davis — Environmental Engineering",
  ],
  "water-treatment:coagulation-flocculation": [
    "Metcalf & Eddy — Wastewater",
    "Crittenden — Water Treatment",
  ],
  "water-treatment:sedimentation": [
    "Metcalf & Eddy — Wastewater",
    "Crittenden — Water Treatment",
  ],
  "water-treatment:filtration-disinfection": [
    "Crittenden — Water Treatment",
    "USEPA SWTR",
    "Metcalf & Eddy — Wastewater",
  ],
  "water-treatment:distribution-wastewater": [
    "Metcalf & Eddy — Wastewater",
    "Davis — Environmental Engineering",
  ],

  "water-supply-drainage:how-much-water": [
    "Metcalf & Eddy — Wastewater",
    "Davis — Environmental Engineering",
  ],
  "water-supply-drainage:pumping-it-there": [
    "Metcalf & Eddy — Wastewater",
    "Crittenden — Water Treatment",
  ],
  "water-supply-drainage:sewers-that-clean-themselves": [
    "FHWA HEC-22",
    "BS EN 752",
    "Metcalf & Eddy — Wastewater",
  ],

  "pavement-design:traffic-loading": ["AASHTO Pavement 1993", "Mannering — Highway Engineering"],
  "pavement-design:flexible-aashto": ["AASHTO Pavement 1993", "Asphalt Institute MS-2"],
  "pavement-design:rigid-pavement": ["AASHTO Pavement 1993", "Mannering — Highway Engineering"],
  "pavement-design:materials-compaction": [
    "AASHTO M323",
    "BS EN 12697-34",
    "Asphalt Institute MS-2",
  ],
  "pavement-design:distress-maintenance": ["ASTM D6433", "AASHTO Pavement 1993"],

  "highway-operations:stopping-sight-distance": [
    "AASHTO Green Book",
    "Mannering — Highway Engineering",
  ],
  "highway-operations:highway-capacity-los": ["HCM", "Roess — Traffic Engineering"],
  "highway-operations:signal-timing-webster": ["HCM", "Roess — Traffic Engineering"],

  "horizontal-vertical-alignment:circular-curves": [
    "AASHTO Green Book",
    "Mannering — Highway Engineering",
  ],
  "horizontal-vertical-alignment:superelevation-radius": [
    "AASHTO Green Book",
    "Mannering — Highway Engineering",
  ],
  "horizontal-vertical-alignment:vertical-curves-sight": [
    "AASHTO Green Book",
    "Mannering — Highway Engineering",
  ],
  "horizontal-vertical-alignment:spiral-superelevation": [
    "AASHTO Green Book",
    "Mannering — Highway Engineering",
  ],

  "site-quantities:bar-bending-schedule": ["BS 8666", "BS 8110-1"],
  "site-quantities:concrete-mix-design": [
    "ACI 211.1",
    "BS EN 206",
    "Neville — Properties of Concrete",
  ],
  "site-quantities:earthwork-volumes": ["CESMM4"],
  "site-quantities:beam-deflection": ["BS EN 1992-1-1", "BS 8110-1"],

  // ── 500 level: capstone & practice ─────────────────────────────────────
  "design-project:brief-site": ["BS EN 1990", "BS EN 1997-1"],
  "design-project:frame-analysis": ["Hibbeler — Structural Analysis", "BS EN 1990"],
  "design-project:beam-column-design": ["BS EN 1992-1-1", "BS 8110-1", "Mosley — RC Design"],
  "design-project:foundations-drainage": ["BS EN 1997-1", "BS 8004", "FHWA HEC-22"],
  "design-project:drawings-report": ["CESMM4", "BS EN 1990"],

  "professional-practice:procurement-contracts": ["FIDIC Red Book", "NEC4 ECC"],
  "professional-practice:site-practice": ["CDM Regulations 2015"],
  "professional-practice:ethics-profession": ["ICE Code of Professional Conduct"],

  // ── STALE database rows (renamed out of the bundle; still render live) ──
  // See the header note. These keys are NOT in COURSES; the smoke allows
  // exactly these six.
  "bearing-capacity:compaction-and-capacity": ["BS 1377-4", "BS 8004", "BS EN 1997-1"],
  "bearing-capacity:settlement-screening": ["BS 8004", "BS EN 1997-1"],
  "bearing-capacity:soil-characterization": [
    "BS EN ISO 14688-1",
    "ASTM D2487",
    "Craig's Soil Mechanics",
  ],
  "slope-stability:effective-stress-slope": [
    "BS 1377-8",
    "Terzaghi — Soil Mechanics",
    "Craig's Soil Mechanics",
  ],
  "slope-stability:failure-mechanisms": [
    "Craig's Soil Mechanics",
    "Das — Geotechnical Engineering",
    "Terzaghi — Soil Mechanics",
  ],
  "slope-stability:slices-and-fs": ["Craig's Soil Mechanics", "Das — Geotechnical Engineering"],
};

/** Lessons that live in the database but not in the bundle (renamed out of
 *  it; publish never deletes rows). The smoke allows exactly these keys. */
export const STALE_LESSON_KEYS: string[] = [
  "bearing-capacity:compaction-and-capacity",
  "bearing-capacity:settlement-screening",
  "bearing-capacity:soil-characterization",
  "slope-stability:effective-stress-slope",
  "slope-stability:failure-mechanisms",
  "slope-stability:slices-and-fs",
];

/** The mapped reference objects for one lesson, in table order. Unknown
 *  codes are dropped (never rendered); an unmapped lesson returns []. */
export function referencesForLesson(courseId: string, lessonId: string): Reference[] {
  const codes = LESSON_REFERENCES[`${courseId}:${lessonId}`] ?? [];
  const byCode = new Map(REFERENCES.map((r) => [r.code, r]));
  return codes
    .map((code) => byCode.get(code))
    .filter((r): r is Reference => r !== undefined);
}
