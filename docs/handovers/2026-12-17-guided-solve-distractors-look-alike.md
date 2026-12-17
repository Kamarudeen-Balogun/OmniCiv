# Handover — 2026-12-17 — Guided-solve decoys look alike (same-quantity real formulas)

## What Chief asked

The guided solve already teaches each step before asking (commit `4af48d0f`).
Chief's next point (2026-12-17 ~12:14 WAT): the four formulas a step offers
should look very alike, so picking the right one is a real exercise. Before,
only one choice mentioned the quantity the step was finding (e.g. only one
`f_yd` among four), so the answer was guessable by symbol-matching. And the
decoys must stay meaningful — real formulas, not made-up wrong ones; they
may just not relate to this particular calculation.

## What changed

`buildChoices` in `apps/web/src/lib/learn/checkpoints.ts` now draws
distractors in two passes, both from real engine steps — nothing is invented:

1. **Same quantity, from anywhere.** Steps whose first equation finds the
   same left-hand symbol as the target step (e.g. other standards' `f_yd`,
   other methods' `A_s,min`). These are another code's version, or another
   method's version, of the same quantity — so the student must know which
   one fits THIS calculation, not just which choice mentions the symbol.
   A decoy from another method carries its method's title in its label
   (`"{label} — {method title}"`), so a wrong pick is answered with where
   that formula belongs ("that formula finds the design yield strength —
   RC beam flexure (EC2)"). Same-method is judged by method title, not
   object identity, because a live engine trace has its own step objects.
2. **Same example, different formula (the old behaviour).** Other steps of
   this calculation, for quantities with no same-symbol match anywhere.

The pool is every bundled worked example: the 85 refs in
`CHECKPOINT_EXAMPLE_REFS` via `exampleByRef`, plus 18 alternate-standard
variants that no ref points at (EC2/ACI pad/strip/raft/combined footings,
slab EC2/ACI, beam flexure/shear EC2/ACI/design, pile ACI, column BS8110/
check, RC section) — listed in `VARIANT_EXAMPLES` in the same file, with a
comment to add new standard variants there when a method gains one. The
pool is built once, lazily, per page load; ordering is deterministic
(formulaId, then title, then trace order; final choices hash-sorted as
before, so choice ORDER IS UNCHANGED in mechanism and `answerIndex` is
the same position).

`lib/data/learn.ts`: the `CheckpointExampleRef` union is now a
`CHECKPOINT_EXAMPLE_REFS` const array with the type derived from it
(`typeof CHECKPOINT_EXAMPLE_REFS)[number]`) — one source of truth, and the
runtime list the pool builder iterates. No downstream type change.

Lesson checkpoints (`CheckpointBlock`) share the helper, so they inherit
the harder choices automatically; their own wrong-pick message is
unchanged (it points at the worked calculation above).

## Honest limit

How alike the choices can get depends on how many real forms of that
quantity exist. `f_yd` has only two distinct first equations in the pool
(BS 8110 `f_y/γ_m`, EC2 `f_yk/γ_s`), so 2 of 4 choices share it — the
symbol alone no longer gives it away, but the student still eliminates
the other two by symbol and then must pick the right code's version.
`A_s,min` has four-plus real forms (BS `p·A_c`, EC2 `max(0.26·f_ctm/f_yk,
0.0013)·b·d`, ACI `ρ_min·b·h`, ACI `0.0018·A_g`), so all 4 choices share
it. A variant whose first equation equals the answer's (e.g. the BS
`f_yd` form with an extra `ε_cu` clause) is correctly deduped, not a
separate decoy.

## Verification

- Smoke `apps/web/scripts/smoke-guided-solve-labels.mts` (updated):
  alignment assertions now accept qualified labels ("label — title");
  new `checkLooksAlike` asserts, for the known cases, that the choices
  look alike (pad f_yd 2 of 4, pad A_s,min 4 of 4, flexure f_yd 2 of 4)
  and that at least one decoy comes from another method. All pass.
- Typecheck clean (`./node_modules/.bin/tsc --noEmit --incremental false`).
- Full web build clean (dummy Supabase env, exit 0).

## Push

- Commit: "Guided-solve decoys look alike: same-quantity real formulas [skip ci] [skip render]"
- Files: `apps/web/src/lib/data/learn.ts`,
  `apps/web/src/lib/learn/checkpoints.ts`,
  `apps/web/scripts/smoke-guided-solve-labels.mts`,
  `docs/handovers/2026-12-17-guided-solve-distractors-look-alike.md`
- Remote HEAD before push: `4af48d0f`. Local copies of all three changed
  files diffed against remote HEAD — the ONLY differences were this
  batch's edits.
- No `lib/data/**` change, so no catalog publish is needed.
- Live check after push: homepage buildId must flip from
  `JVrr3u3YctiEk9kx2lnrU` (the 4af48d0f deploy) and serve HTTP 200.
  Owner-phone check owed: run a guided solve (footing f_yd or A_s,min
  step), confirm the four choices look alike and a wrong pick names the
  other method.
