/**
 * Smoke: chat prefill from the question's numbers (D2).
 *
 * The live defect, 2026-12-06 test-pass section 2: a student asked the
 * flexure exam case in plain words and the form pre-filled only f_cu /
 * f_y (the code defaults) — b, d, M_Ed blank; an 8 m beam question
 * pre-filled NOTHING (L blank, w 0, P 0, x blank). Two mechanisms:
 * the low-confidence choice never asks the orchestrator to extract
 * (known: {}), and the direct pick's model extraction returned empty
 * for the prose beam question.
 *
 * The fix (src/lib/orchestrator/extract-text.ts): a deterministic
 * extractor reads the numbers straight from the question text against
 * the chosen spec's parameters and fills only what the model's `known`
 * lacks — a stated value beats an assumed one, the model's values are
 * never overridden, and anything ambiguous stays blank. It runs at
 * both places a picker form opens (applyPick's direct branch and
 * chooseChoice).
 *
 * Part 1 — the two live cases, verbatim, with an empty model `known`.
 * Part 2 — the merge contract: model wins, stated beats assumed.
 * Part 3 — negatives: ambiguity, wrong units, and prose the extractor
 * must not guess at stay blank. Part 4 — the wiring proof: the
 * supplemented known flows through valuesFromExtraction into the exact
 * form values the live form showed missing.
 *
 * Run from apps/web:
 *   npx tsx --tsconfig ./scripts/smoke-tsconfig.json scripts/smoke-chat-prefill.mts
 * Exit 1 on any failed case.
 */
import {
  extractStatedValues,
  supplementKnown,
} from "../src/lib/orchestrator/extract-text";
import {
  photoMethod,
  valuesFromExtraction,
} from "../src/lib/solve-from-photo/methods";

let failures = 0;
// Order-insensitive deep equality: the extractor returns a map, and
// insertion order is a rule artefact, not a result.
function canon(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canon);
  if (value !== null && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>)
        .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
        .map(([k, v]) => [k, canon(v)]),
    );
  }
  return value;
}
function check(name: string, actual: unknown, expected: unknown): void {
  const ok = JSON.stringify(canon(actual)) === JSON.stringify(canon(expected));
  if (!ok) failures += 1;
  console.log(
    `${ok ? "PASS" : "FAIL"} ${name}: got ${JSON.stringify(actual)}, want ${JSON.stringify(expected)}`,
  );
}

const flexure = photoMethod("rc-beam-flexure");
const beam = photoMethod("beam");
const mix = photoMethod("concrete-mix-design");
const beamDeflection = photoMethod("beam-deflection");
const cbr = photoMethod("cbr");
if (!flexure || !beam || !mix || !beamDeflection || !cbr) {
  console.log("FAIL specs missing: rc-beam-flexure, beam, concrete-mix-design, beam-deflection and cbr specs must exist");
  process.exit(1);
}

// ── Part 1 — the two live cases, verbatim ───────────────────────────────────
// Section 2, solve 1 (low-confidence 5-option choice, model known {}):
// "Design the tension steel for a singly reinforced concrete beam,
// b = 250 mm, d = 450 mm, f_cu = 25 MPa, f_y = 460 MPa, design moment
// M_Ed = 180 kN m, to BS 8110." — the form showed only f_cu/f_y.
const FLEXURE_Q =
  "Design the tension steel for a singly reinforced concrete beam, b = 250 mm, d = 450 mm, f_cu = 25 MPa, f_y = 460 MPa, design moment M_Ed = 180 kN m, to BS 8110.";
check(
  "flexure: all five stated numbers extracted",
  extractStatedValues(flexure, FLEXURE_Q, {}),
  { b: 250, d: 450, fck: 25, fyk: 460, M_Ed: 180 },
);
// Section 2, solve 2 (direct pick, model known {}): "An 8 m simply
// supported beam carries 10 kN/m over the whole span and a 40 kN point
// load at 4 m from the left support. Find the reactions, maximum
// bending moment and maximum shear." — the form showed nothing.
const BEAM_Q =
  "An 8 m simply supported beam carries 10 kN/m over the whole span and a 40 kN point load at 4 m from the left support. Find the reactions, maximum bending moment and maximum shear.";
check(
  "beam: span, udl, point load and position extracted",
  extractStatedValues(beam, BEAM_Q, {}),
  { span: 8, udl: 10, pointLoad: 40, pointAt: 4 },
);

// ── Part 2 — the merge contract ─────────────────────────────────────────────
// The model's values are never overridden — even when the text says
// otherwise, the model wins (its extraction is the primary source).
check(
  "model known wins over the text",
  extractStatedValues(flexure, "b = 300 mm, d = 450 mm", { b: 250 }),
  { d: 450 },
);
// A stated value stops being an assumption: the question states
// f_cu = 30 while the code default assumed 25.
check(
  "stated beats assumed",
  supplementKnown(flexure, "f_cu = 30 MPa", {}, { fck: 25, fyk: 460 }),
  { known: { fck: 30 }, assumed: { fyk: 460 } },
);
// The low-confidence shape: empty model known + code defaults assumed.
// The form must end up with all five stated, and nothing assumed.
check(
  "low-confidence merge: five stated, none assumed",
  supplementKnown(flexure, FLEXURE_Q, {}, { fck: 25, fyk: 460 }),
  {
    known: { b: 250, d: 450, fck: 25, fyk: 460, M_Ed: 180 },
    assumed: {},
  },
);

// ── Part 3 — negatives: ambiguous or wrong stays blank ─────────────────────
check(
  "contradiction stays blank",
  extractStatedValues(flexure, "b = 250 mm, b = 300 mm", {}),
  {},
);
check(
  "wrong unit stays blank",
  extractStatedValues(flexure, "M_Ed = 180 kN", {}),
  {},
);
check(
  "no numbers, no invention",
  extractStatedValues(beam, "a simply supported beam", {}),
  {},
);
// Two MPa numbers, two MPa parameters — the extractor cannot tell
// which is which, so it assigns neither (the model usually gets
// these; the deterministic path stays silent when unsure).
check(
  "prose strengths stay blank (ambiguous)",
  extractStatedValues(flexure, "concrete 25 MPa, steel 460 MPa", {}),
  {},
);
// A stated 0 means "none", never a value.
check(
  "stated zero is not a value",
  extractStatedValues(beam, "An 8 m beam with no uniform load, w = 0 kN/m", {}),
  { span: 8 },
);
// Units convert within a dimension; across dimensions they reject.
check(
  "unit conversion: 0.25 m is 250 mm",
  extractStatedValues(flexure, "b = 0.25 m", {}),
  { b: 250 },
);
check(
  "unit conversion: 180000 N·m is 180 kN·m",
  extractStatedValues(flexure, "M_Ed = 180000 N·m", {}),
  { M_Ed: 180 },
);
// Component loads, given as words rather than `=` assignments.
check(
  "component loads by name",
  extractStatedValues(
    flexure,
    "A beam with dead load 5 kN/m and imposed load 3 kN/m, span 6 m.",
    {},
  ),
  { dead_load: 5, imposed_load: 3, span: 6000 },
);
// "at 4 m" names the position, not the span.
check(
  "at-phrase is the position, span stays blank",
  extractStatedValues(beam, "A point load at 4 m from the left support.", {}),
  { pointAt: 4 },
);
// Thousands separators read as one number.
check(
  "comma number reads as one value",
  extractStatedValues(beam, "A 1,200 kN point load at midspan.", {}),
  { pointLoad: 1200 },
);

// ── Part 4 — the wiring proof: supplemented known → form values ─────────────
const supplementedFlexure = supplementKnown(flexure, FLEXURE_Q, {}, { fck: 25, fyk: 460 });
const flexureValues = valuesFromExtraction(
  flexure,
  Object.entries({ ...supplementedFlexure.known, ...supplementedFlexure.assumed }).map(
    ([name, value]) => ({ name, value }),
  ),
);
check("flexure form: b pre-filled", flexureValues.b, 250);
check("flexure form: d pre-filled", flexureValues.d, 450);
check("flexure form: fck pre-filled", flexureValues.fck, 25);
check("flexure form: fyk pre-filled", flexureValues.fyk, 460);
check("flexure form: M_Ed pre-filled", flexureValues.M_Ed, 180);
check("flexure form: As stays blank (the answer)", flexureValues.As, "");

const supplementedBeam = supplementKnown(beam, BEAM_Q, {}, {});
const beamValues = valuesFromExtraction(
  beam,
  Object.entries({ ...supplementedBeam.known, ...supplementedBeam.assumed }).map(
    ([name, value]) => ({ name, value }),
  ),
);
check("beam form: span pre-filled", beamValues.span, 8);
check("beam form: udl pre-filled", beamValues.udl, 10);
check("beam form: pointLoad pre-filled", beamValues.pointLoad, 40);
check("beam form: pointAt pre-filled", beamValues.pointAt, 4);

// ── Part 5 — the 2026-12-06 live mis-extractions (expansion item 1) ────────
// The orchestrator's model read both live prompts correctly
// (mix: {fc: 30}; beam: {span: 6, w: 10}; CBR: {load25: 1.0,
// load50: 1.4} — probed live against /pick-method), but the form
// showed s = 30 and a = 6. Both defects were in this extractor:
//  (1) rule B re-used "30 MPa" — already spent by the model's fc —
//      for the standard deviation, because `known` never marked its
//      numbers as claimed; (2) rule A2 read the article "a" in
//      "a 6 m beam" as the load-position parameter named "a".
// A stated value is never assigned to two parameters, and a parameter
// is only filled when its own cue is present.
const MIX_Q = "design a concrete mix for 30 MPa";
const BEAM_DEFLECTION_Q = "beam deflection for a 6 m simply-supported beam under 10 kN/m";
const CBR_Q = "CBR from 1.0 kN at 2.5 mm and 1.4 kN at 5.0 mm";
check(
  "mix: model fc spent, nothing re-assigned to the deviation",
  extractStatedValues(mix, MIX_Q, { fc: 30 }),
  {},
);
check(
  "mix: no model known, no invention either",
  extractStatedValues(mix, MIX_Q, {}),
  {},
);
check(
  "beam deflection: span, not the load position",
  extractStatedValues(beamDeflection, BEAM_DEFLECTION_Q, {}),
  { span: 6, w: 10 },
);
check(
  "beam deflection: model w spent, span still found",
  extractStatedValues(beamDeflection, BEAM_DEFLECTION_Q, { w: 10 }),
  { span: 6 },
);
check(
  "beam deflection: model span + w spent, nothing re-assigned",
  extractStatedValues(beamDeflection, BEAM_DEFLECTION_Q, { span: 6, w: 10 }),
  {},
);
check(
  "beam deflection: bare article never fills the position",
  extractStatedValues(beamDeflection, "a 6 m beam", {}),
  { span: 6 },
);
check(
  "beam deflection: explicit a = still works under rule A",
  extractStatedValues(beamDeflection, "a = 4 m, span = 6 m", {}),
  { a: 4, span: 6 },
);
check(
  "cbr: extractor stays silent, the model supplies the loads",
  extractStatedValues(cbr, CBR_Q, {}),
  {},
);

if (failures > 0) {
  console.log(`\n${failures} chat-prefill check(s) failed.`);
  process.exit(1);
}
console.log("\nAll chat-prefill checks passed.");
