# H13 full rollout — units across all modules (2026-12-05)

## What this batch is

The H6–H13 batch scoped unit mixing (H13) to 5 modules. The owner asked what
the plan was and said fix it now before any testing. This batch rolls the
length (mm/m), force (kN/N) and stress (MPa/kPa) unit fields — plus moment
(kN·m/N·m), UDL (kN/m/N/m) and flow (m³/s, L/s, m³/day) — out to the rest of
the engine's modules, using the converters + pattern in `core/derivations.py`.
Every conversion is explicit in the worked steps ("180,000 N·m ÷ 1000 =
180 kN·m"), never silent; the default unit keeps working exactly as before.

- **245 unit fields across 66 modules.** Engine suite **1,917 passed**
  (1,811 baseline + 106 new).
- Web: run.ts wired for all 66 modules; wizard unit selectors on 233/238
  fields (exam core complete); 80 photo-spec unit params across 14 specs;
  6 Learn quiz questions on unit conversion.
- Fallbacks regenerated: **102/102** (98 + 4 new unit-conversion specs:
  flexure M_Ed in N·m → A_s_req 1,247.9; pad N_Ed in N → B 2850, A_s_req 845;
  slope H in mm and c in MPa → FS 0.778 both). Diff vs remote: 0 payload
  changes, 0 slugBasis changes, 67 inputHash changes (expected — the engine
  hashes the validated dump with defaults; no result changed), 1 benign
  parameters-row addition (pavement_traffic).
- Full evidence: `~/workspace/omniciv-diagnosis/hidden-homework-h13-rollout-evidence.md`.

## Parent's Vercel build fix — rides this push

The H6–H13 push (ffa17adc) broke the Vercel build: `TypeError: J is not a
function` at chunks/4743.js:7:4018, failing "/" + all 25 guide pages. Root
cause: `isCarryable` (a plain function) lived in `CarryForwardButton.tsx`,
which starts with `"use client"` — a server component (VerifiablePanel)
calling it during render gets `undefined` on the server, because only
component exports survive the client reference. Typecheck passed; only the
production build fails.
Fix (parent, verified typecheck 0, local build exit 0, 171/171 static pages,
0 TypeErrors): the CARRYABLE map + `isCarryable` moved to NEW server-safe
`apps/web/src/lib/compute/carry-forward.ts`; `CarryForwardButton.tsx` keeps
only the button; `VerifiablePanel.tsx` imports `isCarryable` from
`@/lib/compute/carry-forward`. The live site was never down — Vercel keeps
the last good deploy live when a build fails. This batch did not touch any
of the three files; the final build on the final tree (with H13) is exit 0,
171/171 static pages, 0 TypeErrors.

## Parent's signup email-identity fix — rides this push

Full record: `docs/handovers/2026-12-05-signup-email-identity.md`. The owner
proved live that `mide85356+1@gmail.com` created a fully confirmed second
account for the `mide85356@gmail.com` inbox (Gmail +aliasing), and
disposable inboxes were also accepted.
Fix: NEW `apps/web/src/lib/auth/canonical-email.ts` (canonicalisation +
disposable-domain blocklist); NEW `apps/web/src/lib/auth/signup-throttle.ts`
(DB-backed 5/hour/IP); `apps/web/src/app/(auth)/login/actions.ts`
(signUpAction: throttle → disposable refusal → canonical registry check
before signUp, fails closed → registry insert after signUp, cleanup on
failure); NEW `supabase/migrations/20261205220000_email_identities.sql` —
ALREADY APPLIED LIVE by the parent (HTTP 201) + backfilled (4 rows) + the
demo duplicate `mide85356+1@gmail.com` fully deleted; the file rides this
push so the repo matches the live DB. Smoke: **30/30 passed** (the parent's
handover says 33; the file contains 30 checks — all pass). Flagged: the
owner's own balogun test-account pair shares one canonical email (do NOT
delete either); enumeration wording choice; leaked-password dashboard toggle.

## Verification (final tree, sequential)

- Engine suite: **1,917 passed, 1 warning**
- Typecheck (real binary, alone): **0 errors**
- Web build (dummy Supabase env) + `generate-sw.mjs`: **exit 0, 171/171 static
  pages, 0 TypeErrors**; 175 files precached, 0 warnings
- Course smoke: **2,068 checks, 0 failures**
- Email-identity smoke: **30/30 passed, 0 failed, exit 0**

## Flagged, not fixed

- Prefill doesn't restore unit selectors from stored runs (same limitation
  as the 6 pre-existing pattern fields) — needs a prefill pass over the new
  unit states.
- Wizard N/A (3): `psApertureUnit`, `rcHUnit` (h only via shared d_from
  `dfH`), `rsNEdUnit` (wizard never sends N_Ed for rc-beam-shear).
- inputsSummary multi-field rows still show hardcoded units (flexure flange
  b_f×h_f, compression-steel d′, rc_column section, pad B×L).
- `:g` formatting wart in conversion steps: "1.2e+06 N ÷ 1000 = 1200 kN" —
  correct, ugly; needs a formatting pass.
- 16 modules left alone with reasons (pure maths, free-form formula,
  already unit-aware, or no converter covers the dimension) — see evidence
  §6. H7 Δσ-via-2:1 + Schmertmann layered overburden still not added; 4
  modules have no photo spec; R3 `email_on_comments` column now dead.

## Push plan (3 pushes, engine first — total ~6.36 MB, over the ~3 MB cap)

1. `hidden-homework-h13-rollout-engine-manifest.txt` — 123 files, 2,462,328 B
2. `hidden-homework-h13-rollout-web-wiring-manifest.txt` — 13 files, 2,827,309 B
   (run.ts, wizard, methods.ts, learn.ts + 3 Vercel-fix files + 6 signup-fix
   files + signup handover)
3. `hidden-homework-h13-rollout-web-data-manifest.txt` — 4 files, 1,070,828 B
   (verified-testing-examples.json, struct/geotech-case-inputs.json, this
   handover)

All `[skip ci] [skip render]`. After these land, the owner deploys Render a
second time (engine + assistant), then refresh-testing-account --apply, then
the full live test pass with the omniciv-bug-spotting skill.
