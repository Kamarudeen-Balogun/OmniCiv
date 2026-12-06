# Handover — Chat prefill from the question's numbers (D2)

Date: 2026-12-06. Defect from the live test pass, section 2
(`~/workspace/omniciv-diagnosis/test-pass-20261206-section2.md`).
Remote HEAD at the time of this work: `fb970a6c` (D1 fix). **Not pushed —
the parent verifies and pushes.**

## The defect, as observed live

When a student asked in plain words, the input form opened without the
numbers they had already stated, and they had to retype every number:

- Solve 1, flexure exam case — *"Design the tension steel for a singly
  reinforced concrete beam, b = 250 mm, d = 450 mm, f_cu = 25 MPa,
  f_y = 460 MPa, design moment M_Ed = 180 kN m, to BS 8110."* The form
  pre-filled ONLY f_cu 25 / f_y 460 (the code defaults). b, d, M_Ed blank.
- Solve 2, standard beam — *"An 8 m simply supported beam carries
  10 kN/m over the whole span and a 40 kN point load at 4 m from the
  left support."* The form pre-filled NOTHING (L blank, w 0, P 0, x blank).

Against the classroom vision: the teacher already heard the numbers.

## The differing code paths (traced, with file:line evidence)

The D1 live verification (same flexure question, ~07:31) took the
confident-route family choice, and tapping "RC beam in flexure" opened
the form pre-filled with ALL FIVE numbers. That path already carried
numbers — the other two did not. The three paths through
`apps/web/src/components/orchestrator/ChatThread.tsx`:

1. **Confident-route family choice — numbers carried.** `submitProblem`
   calls the orchestrator `/pick-method`; `pick.py classify` extracts
   `known` with the LLM and `_build_choice` returns it in the choice
   options' `factors`/`params`. `chooseChoice` builds the form from
   `turn.known` (which holds that extracted `known`) plus the code
   defaults. The D1 verification proved this path works end to end.
2. **Low-confidence choice — numbers dropped.** `pick.ts pickMethod`
   short-circuits when routing is not confident: it returns
   `lowConfidenceChoice(methods, code, region)` WITHOUT calling
   `/pick-method` at all, and `lowConfidenceChoice` returns
   `known: {}`. The choice turn stores that empty known, so
   `chooseChoice` built the form from an empty known plus the code
   defaults — only f_cu/f_y. That is solve 1: the 5-option "Which
   calculation did you mean?" choice was the low-confidence path.
3. **Direct pick — numbers dropped.** Routing confident, no choice
   offered: `submitProblem` → `applyPick` opens the form straight from
   `data.known`/`data.assumed`. In solve 2 the LLM's `classify`
   extraction returned an empty `known` for the prose beam question
   (the small free model missed numbers the question states plainly),
   so the form opened with nothing but the defaults. The `join`
   (`joinRoutedMethods`) does attach the photo spec's parameters to the
   routed method, so the vocabulary was fine — the extraction itself
   missed.

So the numbers were available in the question text in paths 2 and 3,
but neither path ever read them from the text: path 2 never asked the
orchestrator to extract, and path 3 trusted the model's extraction
alone.

## The fix (one mechanism, no orchestrator change, no extra LLM call)

A deterministic text extractor on the web, run as a SUPPLEMENT to the
model's `known` at both places a picker form opens. It does not call
`classify` on the low-confidence path — the extractor covers it. The
photo path is untouched (vision extraction already works); the wizard
is untouched; `submitAnswer` is untouched.

**Merge semantics (locked):** the model's `known` is never overridden;
a stated value always beats an assumed one (extracted keys are deleted
from `assumed`, so a stated f_cu = 30 replaces the assumed BS 8110
default 25); a stated 0 is never assigned (0 means "none") but settles
the parameter so it stops competing for another number; ambiguous
stays blank — a blank the student fills beats a wrong prefill; units
convert within a dimension (mm↔m, kN·m↔N·m, MPa↔N/mm²) and reject
across dimensions ("M_Ed = 180 kN" is never assigned); a bare number
with no unit is only taken from an explicit `=` assignment.

**Extractor rules, in order** (`apps/web/src/lib/orchestrator/extract-text.ts`,
pure, no server-only import):

- A. Explicit assignment `SYMBOL = NUMBER [UNIT]` — the symbol is the
  param name, an alias, or a label token. A symbol claimed by two
  params of the spec is dropped; two different values for one symbol
  is a contradiction — blank.
- A2. Symbol adjacent to the value, without the `=`: "dead load
  5 kN/m", "span 6 m". Same symbol map as A, but the unit is required.
- B. Unit-unique: a number carrying a unit belonging to exactly one
  still-unfilled param, which has exactly one such number.
- C. "at N UNIT": the number after "at" belongs to the param whose
  label names a position ("Point load at x").
- D. Keyword proximity: a remaining number within ±45 chars of one
  param's label words; a word claimed by two params ("load") is
  dropped first, the same as rule A's symbols. The span gets extra
  keywords span/beam/long/length/clear.

The two section-2 cases fall out of the rules: the flexure case via
rule A (all five `=` assignments, with the f_cu/f_y aliases); the beam
case via B (udl 10 kN/m unique, pointLoad 40 kN unique), C (pointAt
4 m), D (span 8 m next to "beam").

## Files changed

- **NEW `apps/web/src/lib/orchestrator/extract-text.ts`** —
  `extractStatedValues(spec, problem, known)` +
  `supplementKnown(spec, problem, known, assumed)` + exported
  `normalizeUnit` / `convertValue`. Unit vocabulary longest-first
  (kN·m/m, kN/m³, kN/m², kN/m, kN·m, N/mm², N·m, mm²/mm³/mm⁴/mm⁶,
  m³/s, m²/s, mg/L, kNm, kN, MPa, kPa, GPa, N/m, mm, cm, m², m³, Nm,
  m, N, Pa, °, %, 1/day, m/m, l/s); numbers handle decimals and
  thousands commas ("1,200"); text pre-normalisation joins
  "kN m"→"kN·m" and "N m"→"N·m"; unit boundary `(?![A-Za-z])` so
  "4 more" never reads "m".
- **`apps/web/src/lib/solve-from-photo/methods.ts`** — `aliases:
  ["f_cu"]` on fck and `aliases: ["f_y"]` on fyk in BOTH specs that
  carry them: rc-beam-flexure (lines ~487/489) and rc-beam-shear
  (lines ~628/630). `aliases` is only consumed by
  `valuesFromExtraction` (plus an unrelated import resolver), so the
  addition is safe — and it also lets an LLM-returned "f_cu" map to
  fck. Same quantity, same notation, in both specs.
- **`apps/web/src/components/orchestrator/ChatThread.tsx`** —
  import of `extractStatedValues, supplementKnown`; `applyPick`
  direct branch: `supplementKnown(spec, problem, data.known,
  data.assumed ?? {})`, form built from the supplemented known +
  assumed, `assumedNote` rebuilt from the supplemented assumed, and
  `firstMissing` recomputed as the first `data.missing` entry not in
  known/assumed (so the question and the form never disagree when the
  extractor fills the first-missing param). The merge branch (form
  already open) now merges the supplemented values, so an assumed
  default can never clobber a value the question stated. `chooseChoice`:
  `known2 = {...turn.known, ...extractStatedValues(spec, turn.problem,
  turn.known)}`; the code defaults are built only for what the question
  truly did not state; `setPicker` known becomes `{...known2,
  ...assumed}`, preserving the existing contract (session known includes
  assumed, as `submitAnswer` posts `picker.known` and the orchestrator
  re-derives assumed from it).
- **NEW `apps/web/scripts/smoke-chat-prefill.mts`** — 25 checks (see
  below). Invocation from apps/web:
  `npx tsx --tsconfig ./scripts/smoke-tsconfig.json scripts/smoke-chat-prefill.mts`
  (plain tsx; the render register is not needed — the smoke renders
  nothing).

## Verification (all run 2026-12-06, sequentially)

- Smoke: **25/25 PASS** — both section-2 cases verbatim (flexure →
  b 250, d 450, fck 25, fyk 460, M_Ed 180; beam → span 8, udl 10,
  pointLoad 40, pointAt 4), the merge contract (model known wins;
  stated beats assumed; low-confidence merge leaves nothing assumed),
  the negatives (contradiction blank; wrong unit blank; no numbers,
  no invention; "concrete 25 MPa, steel 460 MPa" prose stays blank;
  stated zero is not a value; unit conversions 0.25 m → 250 mm and
  180000 N·m → 180 kN·m; "at 4 m" is the position, span stays blank;
  comma numbers read as one value), and the wiring proof
  (supplemented known → `valuesFromExtraction` → the exact form
  values, with As staying blank as the answer).
- Typecheck: `./node_modules/.bin/tsc --noEmit --incremental false`
  from apps/web — **exit 0**.
- Build: `./node_modules/.bin/next build` from apps/web (dummy
  Supabase env, dummy only, in no file) — **exit 0**; then
  `node scripts/generate-sw.mjs` — **exit 0** (175 files precached).
  Typecheck and build ran sequentially, never in parallel.

## What this does NOT do (explicitly out of scope)

- D3 (Learn retake "+200 points" wording) — untouched. Polish items —
  untouched.
- The orchestrator one-liner from D1 (`_build_choice` should also send
  `"fits"`/`"blurb"`) — still not done; the web normaliser already
  makes the crash impossible, and this fix does not need it.
- The photo path, the wizard, and `submitAnswer` are untouched.

## Follow-up for the parent (live verification after the push)

1. Verify + push (new HEAD after `fb970a6c`), confirm the Vercel
   deploy via a non-empty changed buildId (the D1 lesson: an empty
   grep is not proof).
2. Live-verify both section-2 cases in the browser as mide: the
   flexure exam question (low-confidence path) → form pre-filled with
   all five numbers; the 8 m beam question (direct path) → form
   pre-filled with L/w/P/x. Nothing needs solving or saving.
3. Report D1 + D2 to the user (the D1 live-verified report is still
   owed).
