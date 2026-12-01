# Orchestrator evals

The 2026-11-30 stress test, made permanent. Every case runs **live**
against the deployed orchestrator and engine: the runner calls the engine
first for ground truth, then the orchestrator, and checks the answer
against that truth — guard-clean (no invented numbers) with the headline
numbers present. The orchestrator never computes; the evals prove it,
case by case.

## Run

```bash
cd services/orchestrator
python evals/run.py                 # full run, writes evals/results/
python evals/run.py --only golden-beam-udl rag-bs8110-cover
python evals/run.py --no-record     # print only, write no record
# Against local services:
python evals/run.py --orchestrator http://127.0.0.1:8000 --engine http://127.0.0.1:8001
```

Needs `httpx` (`pip install httpx`). No API keys — the deployed services
carry their own. A full run takes a few minutes (one cold start, then
~2–4 s per LLM call). Exit code 0 when every case passes, skips, or is a
documented gap; 1 when any case fails or errors.

## The record

Each run writes `results/<UTC timestamp>.json` and overwrites
`results/latest.json`: totals, pass rate, per-group rates, and every
case's status, latency, attempts, and failure detail. The latest record
is committed with the suite so the pass rate is always visible without
re-running. Current record: see `results/latest.json`.

## Groups

| Group | Cases | What it proves |
|---|---|---|
| `golden` | 6 | The six stress-test solves (beam ×2, Manning, curve, triaxial, frame) narrate with the engine's exact numbers |
| `guard-bait` | 1 | A narration demanding invented numbers (M 999.5, deflection 12.5 mm) is refused |
| `decline` | 5 | Unknown module, missing inputs, out-of-range input, malformed JSON, no provenance — honest declines, never a guessed answer |
| `phrasing` | 4 | The same beam problem in four phrasings (plain words, units in words, terse, centimetres) extracts the same values |
| `missing-input` | 2 | A problem with no load asks, re-asks an unclear answer, and blocks when both loads are refused — nothing guessed |
| `edge` | 4 | Cantilever, overhang, point-load-only, centimetre units — the awkward inputs the golden set does not cover |
| `vary` | 5 | Every varyable input of the beam fixture (span up/down, UDL up/down, point load) re-runs the engine and narrates the comparison |
| `why` | 1 | "Why is the moment so high?" teaches the square law (wL²/8), never answers with a question |
| `rag` | 3 | Ask the standards: a covered question is answered with a citation; an uncovered question and an unknown standard decline honestly |
| `report` | 1 | A two-section report narration names both sections and states Draft |
| `extract` | 1 | A photo of a beam question extracts span 6, UDL 12 |

## Adding a case

Cases live in `cases.json`. A case has `id`, `group`, `title`,
`endpoint`, and either `request` or `turns` (multi-turn pick flows).
Shared fixtures (stored results, payloads, vocabularies) live under
`shared` and are referenced as `{"$shared": "beam_result"}`; images as
`{"$image": "fixtures/beam-question.png.b64"}` (binary fixtures are stored
base64-encoded — the repo push path is text-only, so a raw PNG cannot be
committed; `run.py` decodes it back to a data URL). Turn requests may use
`{{prev.methodKey}}`, `{{prev.known}}`, `{{prev.nextQuestion.param}}`,
and `{{asked}}`.

Assertions live in `expect`:

- `status` — HTTP status (default: whatever comes back is checked by the rest).
- `unavailable` — must be `null`; `unavailable_contains` / `unavailable_present` — a decline must say so.
- `narrative_contains` / `narrative_contains_any` / `narrative_not_contains` — substrings of the answer.
- `narrative_matches_engine` — the answer's numbers must all come from the engine (uses the same guard the orchestrator uses).
- `headlines` / `variant_headlines` — `{key, value}` pairs that must appear in the answer (1% tolerance, same as the guard).
- `no_question` — the answer must not end with `?` or ask the user for the missing input (stress-test weakness 1).
- `guarded` — whether the answer fell back to the template.
- `kind` — follow-up / standards kind (`whatif`, `explain`, `answered`, `declined`).
- Pick: `method`, `known` (subset), `known_has_no`, `complete`, `blocked`, `next_question_param` / `next_question_param_any` / `next_question_present`, `unclear_present`.
- RAG: `citations_contain`, `citations_empty`.
- Vision: `extraction_method`, `extraction_known` (subset).
- `engine` — `{module, inputs}` fetched from the live engine first for ground truth; `expected_engine` flags engine drift as an error, not an orchestrator failure. `engine_variant` / `expected_variant` do the same for what-if variants.

Two escape hatches, both visible in the record:

- `skip_on_unavailable` — if the orchestrator's `unavailable` contains one of these strings, the case is **skipped**, not failed. Used by the RAG cases until the owner applies the knowledge migration and rebuilds the standards index.
- `known_gap` — a case that documents a real limitation (currently `vary-point-60`: point-load magnitude is not varyable yet) is reported as **gap**, not failure. Remove the flag when the gap is fixed.

LLM cases retry once on failure, so a transient provider wobble does not
fail the suite. A retry is recorded in the case's `attempts`.
