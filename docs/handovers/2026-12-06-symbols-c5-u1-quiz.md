# Handover — Symbols audit C5 + U1: prime the lateral-earth-pressure quiz questions (2026-12-06)

Audit: `~/workspace/omniciv-diagnosis/symbols-audit-20261206.md`.
NOT pushed yet — parent verifies and pushes. Remote HEAD is `228dd0b5`
(C1–C4 fallbacks, pushed 2026-12-06 ~12:44 WAT).

## Why

C5 is the last certain-wrong symbol in the audit: the tension-crack
question states `c` where its own numbers (K_a = ⅓ ⟹ φ′ = 30° drained)
force the effective cohesion `c′`. U1 primes the two Rankine questions
to φ′ to match the course convention (the worked example says φ′ = 30°
for the same Rankine active case; `lep-atrest` already uses K₀ = 1 −
sinφ′). Numbers, choices, answers, and arithmetic are EXACTLY unchanged
— symbols only.

## What changed

`apps/web/src/lib/data/learn.ts` (3 questions, lateral-earth-pressure
course):

- `lep-crack-num` (C5): prompt "c = 20 kPa" → "c′ = 20 kPa";
  explanation "z_c = 2c/(γ√K_a)" → "z_c = 2c′/(γ√K_a)". Answer
  unchanged (3.85 m). This now matches its sibling theory question
  `lep-crack`, whose explanation already reads "2c′√K_a" and
  "z_c = 2c′/(γ√K_a)".
- `lep-passive` (U1): prompt "For φ = 30°, Rankine gives K_a = ⅓."
  → "For φ′ = 30°, Rankine gives K_a = ⅓."
- `lep-ka-num` (U1): prompt "For φ = 30°, what is the Rankine active
  coefficient K_a?" → "For φ′ = 30°, …"; explanation
  "K_a = tan²(45° − φ/2)" → "K_a = tan²(45° − φ′/2)" (same quantity,
  the drained angle for this dry backfill).

Deliberately untouched: `lep-coulomb` choice "The friction angle φ"
(generic, U2 territory — leave generic per the audit); `lep-k0-num`
"For φ' = 30°" (ASCII apostrophe — notation sweep N1–N7, next batch).

## Verification (this batch)

- Greps: "For φ′ = 30°" ×2 (lep-passive, lep-ka-num); "c′ = 20 kPa" ×1
  (lep-crack-num).
- Learn smokes (absolute --tsconfig from apps/web): result-copy all
  passed; points-delta all passed (needs
  `--import ~/workspace/omniciv-diagnosis/stub-react-register.mjs` —
  plain tsx fails on the server-only import); retake-rotation all passed.
- Web typecheck exit 0. Web build exit 0 (parent run, dummy Supabase
  env); `generate-sw.mjs` runs automatically via postbuild.

## AFTER THE PUSH — parent steps, in order

1. **Re-publish the lateral-earth-pressure quiz to the DB** (publish
   rule: the live test reads `learning_paths.quiz`, not code). Generate
   the quiz JSON from code and UPDATE `learning_paths` WHERE slug =
   'lateral-earth-pressure', then verify the DB row carries the primed
   prompts. Do NOT include `[skip ci]` expectations — the push message
   carries it, so the auto-publish workflow will be skipped; the manual
   publish is required.
2. **Live-verify with one retake** as mide (lateral-earth-pressure
   course): any of the three questions that appears must read primed;
   no prompt should state effective cohesion/friction unprimed.
3. Then start batch 3 (notation sweep N1–N7) — one by one.
