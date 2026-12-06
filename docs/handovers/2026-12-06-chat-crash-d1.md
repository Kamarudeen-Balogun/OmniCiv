# Handover — D1: /chat page crash on first flexure solve (2026-12-06)

## What was wrong

During the live test pass (2026-12-06 ~06:11 WAT), the first flexure solve in
/chat crashed to the full-page "Something went wrong" error right after the
"Finding the right calculation…" status. "Try again" recovered the page but
the question stayed unanswered; the same question in a NEW chat passed
(disambiguation → form → solve → A_s 1247.9 mm²). Evidence:
`~/workspace/omniciv-diagnosis/test-pass-20261206-section2.md`.

## Root cause — pinned and proven live

Not a stale chunk, not a race, not a bad render of a result. The crash is a
missing field in the orchestrator's family choice, dereferenced unguarded
by the chat renderer:

1. The question names a beam but no calculation type. `_type_stated` in
   `services/orchestrator/src/pick.py` checks the rc-beam-flexure keywords
   ("moment capacity", "reinforcement", "flexure", "sagging",
   "design the beam", "size the reinforcement") against the problem text —
   none match ("reinforced" ≠ "reinforcement", "design moment" ≠
   "design the beam") — so a confident route that picks rc-beam-flexure
   must answer with a family choice, not a direct pick.
2. The orchestrator's `_build_choice` (pick.py) builds each option as
   `{methodKey, name, recommended, reason, code}` — NO `fits`, NO `blurb`.
3. The web's `callPickMethod` (`apps/web/src/lib/orchestrator/pick.ts`)
   passed `choice` through unvalidated (object check only).
4. The chat renders a choice turn with `<ClauseText text={o.fits} />`
   (`ChatThread.tsx:3255`), and ClauseText does `text.split("\n")` —
   `undefined.split` throws during render, straight into the
   `(app)/error.tsx` boundary.
5. The retry passed because routing was NOT confident that time, so
   `lowConfidenceChoice` built the choice locally with `fits: m.blurb` —
   well-formed. Routing confidence varies run to run, so the same
   question can take either path. Any confident-route family choice
   crashed the chat — this was a whole class of questions, not a one-off.

Live proof: a direct POST to the deployed orchestrator's /pick-method
with the exact question returned `methodKey: null`, `choice.family:
"beam"`, and all three options with keys
`[methodKey,name,recommended,reason,code]`, `fits=undefined`,
`blurb=undefined`. Repro script (scratch, not committed):
`/tmp/d1-repro.mts`.

Also ruled out: `submitProblem` catches everything and appends an
error turn, so the crash could only come from a render; the crashed
thread (`8c455740-…`, 2 turns: greeting + question) proves the choice
turn was never persisted; `codeLabel` is total and `o.reason`/`o.code`
are safe — `o.fits` is the only crashing field. The stale-chunk
hypothesis fails: the error page appeared (loadChunk would have
reloaded instead), and the session had loaded fresh after the deploy.

## The fix (web only — minimal, at the trust boundary)

New pure module `apps/web/src/lib/orchestrator/pick-choice.ts`:

- `normalizeChoice(raw, code)` — validates the untrusted orchestrator
  choice at the single entry point. Drops options with no methodKey;
  drops a choice with no usable options (the caller then declines
  honestly); `fits` falls back to the option's blurb, then its reason
  (which `_build_choice` fills from the family option's own fits text);
  `factors` defaults to `[]`; `code` falls back to the request code.
  Never throws.
- `sortChoiceRecommendedFirst` moved here and hardened (non-array
  options sorts to `[]`).
- `PickChoice` type moved here; `pick.ts` re-exports it, so existing
  imports (`ChatThread.tsx`, `MethodPicker.tsx`) are unchanged.

`pick.ts` `callPickMethod` now uses `choice: normalizeChoice(body.choice, code)`
instead of the blind cast. No other behaviour changes; the low-confidence
choice path is untouched (already well-formed).

## Regression test

New smoke `apps/web/scripts/smoke-pick-choice.mts` (30 checks):
- Part 1 (pure): the live crash shape verbatim normalises to 3 options
  with non-empty string `fits` (the family text), plus degenerate-input
  cases (null / string / array choice, non-array or empty options,
  keyless options, missing factors/question/code/name, fits-present
  kept, blurb-beats-reason) and ranking cases.
- Part 2 (render): the normalised fits render through the REAL
  ClauseText (renderToString), and the pre-fix shape (fits undefined)
  still throws there — the mechanism, pinned.
- Invocation (from apps/web):
  `npx tsx --tsconfig ./scripts/smoke-tsconfig.json --import ./scripts/smoke-render-register.mjs scripts/smoke-pick-choice.mts`
  (note: `--tsconfig` BEFORE `--import`; the reverse order fails with
  `node: bad option: --tsconfig`).
- The smoke caught one real bug in the first draft of the normaliser
  (`??` on an empty-string blurb skipped the reason fallback — fixed
  to `blurb || reason`).

## Verification

- Smoke `smoke-pick-choice.mts`: 30/30 PASS.
- Typecheck `./node_modules/.bin/tsc --noEmit --incremental false`
  (apps/web): exit 0.
- Build `./node_modules/.bin/next build` (apps/web, dummy Supabase
  env): exit 0.
- `node scripts/generate-sw.mjs`: not re-run — no service-worker
  change in this batch (no public/ asset touched).
- Live verification after deploy (parent): ask the flexure question in
  /chat until the confident route answers with the beam family choice
  (route confidence varies — the low-confidence 5-option choice also
  passes, but the fix is only proven by the orchestrator-built choice);
  the choice must render with its fits lines and no crash. The crashed
  thread `8c455740-…` still holds the unanswered 06:12 question — a
  leftover of the defect, not a defect itself.

## Follow-ups (not done in this batch)

- Orchestrator one-liner (optional, needs a manual Render deploy):
  `_build_choice` in `services/orchestrator/src/pick.py` should send
  `"fits": o.get("fits", "")` and `"blurb": o.get("fits", "")` per
  option, so the data is correct at source too. Not required — the web
  normaliser already makes the crash impossible for any malformed
  choice, present or future, and the display keeps the family text via
  the reason fallback.
- The digest for this crash was never captured (error.tsx only logs to
  console, no telemetry backend) — nothing to recover from logs.

## Files changed (local tree, NOT pushed — parent verifies + pushes)

- NEW `apps/web/src/lib/orchestrator/pick-choice.ts`
- `apps/web/src/lib/orchestrator/pick.ts` (choice type moved out,
  normaliser wired into `callPickMethod`)
- NEW `apps/web/scripts/smoke-pick-choice.mts`
- `docs/handovers/2026-12-06-chat-crash-d1.md` (this file)
