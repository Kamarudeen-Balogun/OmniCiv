# Polish P2 visual fix — slope design-target advisory now reads as design advice (2026-12-06)

## What failed live

2026-12-06 ~09:32, as mide85356@gmail.com: infinite slope, permanent class, FS = 1.094
(passes FS ≥ 1, below the 1.5 permanent target). The WORDING was advisory and
correct and the verdict stayed stable — step 5 reads "FS = 1.094 vs 1.5 — stable
(FS ≥ 1) but below the design target (permanent slope, BS 6031:2009)" — but it
rendered in the same amber/orange text as the step-3 and step-4 notes, so a
reader could not tell the advisory apart from an ordinary note.

## Root cause (two parts, both found by reading the renderers, not guessing)

1. **The step-level `advisory` flag never reached the UI on any path the live
   site serves.** `WorkedCalculation.tsx` already had an advisory branch — it
   simply never fired:
   - *Live solve:* the DEPLOYED engine returns the design-target step WITHOUT
     `advisory: true`. Probed live 2026-12-06 ~09:50 —
     `POST https://omniciv-engine.onrender.com/compute/geotech.slope_stability`
     with the INF_RU inputs (infinite, β 18°, γ 20, φ′ 28°, z 4, r_u 0.3,
     permanent): all five steps return `advisory: None`; only the check
     carries `level: "advisory"` (`fs_design_target`, passed false). The local
     engine source already emits the flag (`slope_stability.py`
     `_design_target_check`, `advisory=True`) — the deployed engine predates
     it (Render auto-deploy is off; no engine code change was needed or made).
   - *Bundled worked example* (`SLOPE_STABILITY_EXAMPLE`, hand copy): step 5
     had the note but no `advisory: true`. Only its check carried the level.
   - *Generated fallback* (`verified-testing-examples.json`, regenerated from
     the stale engine): same gap.
   - So `mapEngine` preserved nothing, and every step note fell into the
     amber branch.
2. **Even where the flag was honoured, the check-level rendering was still
   amber.** `VerifiablePanel` and `ChatResultCard` painted advisory checks
   `bg-warning-soft text-warning` with a check icon (a check mark on a
   *failed* advisory check); `report-doc.ts` painted the advisory mark amber
   `#b7791f`; `branded-pdf.ts` used a bare `!` with no distinction. And the
   `WorkedCalculation` callout used the accent (green) tone — the
   "verified/pass" colour, the wrong signal for a below-target note.

## The fix (web only — no engine change, no wording change, no number change)

The advisory now has its own treatment everywhere: the **info (blue) tone**,
an **info icon**, and a **"Design advice" label** — distinct from amber
(ordinary notes), green (passed checks) and red (failures). Wording, FS values
and verdict logic are unchanged; the advisory still states the shortfall and
never flips the verdict.

- `apps/web/src/lib/compute/slope-stability-example.ts` — step 5
  ("Design-target check — …") now carries `advisory: true`.
- `apps/web/src/lib/compute/types.ts` — NEW exported
  `applyAdvisoryDesignTargetSteps(ex)`: derives the step flag from the
  advisory check (fires only when an advisory check exists AND a step
  carries the engine's own "Design-target check — …" label, built by the
  same engine function as the check). No-op once the flag is present;
  never touches wording, numbers or verdicts. The helper lives here (not
  in `run.ts`) so the smoke can import it without the heavy compute
  module. Also updated the two stale comments that said advisory renders
  "amber".
- `apps/web/src/lib/compute/run.ts` — `mapEngine` return wrapped in the
  helper (covers every live solve, and the refresh/regeneration flows,
  which map through `runCompute`); the unreachable-engine fallback return
  also runs through it (covers the generated-JSON path until it is
  regenerated).
- `apps/web/src/components/compute/WorkedCalculation.tsx` — advisory step
  note is now a blue callout (`border-info/40 bg-info-soft`), info icon +
  "Design advice" label. (Was: green accent callout.)
- `apps/web/src/components/orchestrator/ChatResultCard.tsx` — same blue
  callout for advisory step notes (was: plain amber text); check rows as
  below.
- `apps/web/src/components/compute/VerifiablePanel.tsx` — below-target
  advisory check row: blue `bg-info-soft text-info` disc with an info
  icon (not a check mark) + "Design advice" label before the detail.
  A *passed* advisory check still reads as a pass (green check).
- `apps/web/src/components/compute/report-doc.ts` (Word) — advisory mark
  is now `ⓘ` in blue `#2563eb` (was `!` in amber); advisory step notes
  render as a blue-bordered "Design advice:" block instead of a plain
  citation line.
- `apps/web/src/components/compute/branded-pdf.ts` (PDF) — advisory
  checks read `ⓘ Design advice: …`; advisory step notes are prefixed
  "Design advice: ".
- `apps/web/scripts/smoke-slope-advisory.mts` — NEW, 31 checks (see below).

What the advisory looks like now vs an amber note: step 5 is a blue box
with an ⓘ icon and a "Design advice" heading, the note text inside it;
steps 3–4 stay plain amber text with no box, icon or label. In the checks
list the design-target row has a blue ⓘ disc + "Design advice" label;
passed checks keep the green ✓ disc, real failures keep the red ✕ disc.

## Verification (sequential, all exit 0)

- Smoke (new): `npx tsx --tsconfig ./scripts/smoke-tsconfig.json --import
  ./scripts/smoke-render-register.mjs scripts/smoke-slope-advisory.mts` —
  **31/31 PASS**. Covers: bundled-example flag + FS 1.094 golden + status
  ok; bridge restores the flag from a stale-shaped fixture, touches only
  the design-target step, leaves wording/values alone, no-ops without an
  advisory check and when the flag is already present; `renderToString`
  on ChatResultCard + WorkedCalculation + VerifiablePanel — "Design
  advice" and `bg-info-soft` present (twice on card/panel: step + check),
  ordinary notes still amber and before the advice callout, advisory note
  text inside the callout, panel verdict chip still "Verified".
- Typecheck: `./node_modules/.bin/tsc --noEmit --incremental false` — exit 0.
- Build: `./node_modules/.bin/next build` (dummy Supabase env) — exit 0.
- `node scripts/generate-sw.mjs` — exit 0, 176 files precached.

Phone width: the callout uses only fluid classes (`px-3 py-2`, no fixed
widths — the smoke asserts the exact class string), so it wraps at card
width at ~390px. The eyeball check at 390px is part of the live
verification below (this agent has no live browser).

## Live-verification steps for the parent (after push + Vercel deploy)

Baseline buildId before this push: `I1ezbJhHRH3xox5yqiLxo` (polish build).

1. Infinite slope, permanent, FS ≈ 1.09 — the method page's worked example
   (β 18°, γ 20 kN/m³, φ′ 28°, z 4 m, r_u 0.3) or a fresh wizard solve with
   the same inputs. Step 5 must read as a BLUE "Design advice" callout
   with an ⓘ icon, clearly distinct from the amber notes on steps 3–4.
2. The "Engine self-checks" list: the design-target row shows a blue ⓘ
   disc + "Design advice" label; the two passed checks keep green ✓.
3. Verdict stays "Verified"/stable; FS still 1.094; wording unchanged.
4. Same check in chat (solve the slope from chat) — the chat card shows
   the same blue step callout + check row.
5. Optional: compile a report containing the slope analysis — the Word
   doc shows a blue ⓘ mark and a blue "Design advice:" block; the PDF
   shows "ⓘ Design advice:" on the check line.

## Follow-ups (not done here)

- **Engine redeploy (manual Render deploy, owner's hand).** The bridge
  makes the live-solve path correct WITHOUT it, but the deployed engine
  should still be redeployed so it emits the step flag natively — then the
  bridge becomes a no-op and can be removed (removal probe is documented
  in the helper's comment). After the redeploy, regenerate the fallbacks
  (`generate-testing-fallbacks.cjs`) so `verified-testing-examples.json`
  carries the flag too; the next `refresh-testing-account --apply` then
  refreshes the Calculation-checks slope snapshot.
- **Old saved snapshots.** Analyses saved before this fix carry steps
  without the flag, so their step-5 note still renders amber until the
  analysis is re-run (their check row already renders blue, since the
  check carries the level). Re-running is the fix; no data migration.
- **P1 untouched.** Retake rotation was not modified. No push made by
  this batch (per brief) — push rides with the parent's next batch.
