# Handover — Symbols audit batch 5: web stragglers (2026-12-06)

Owner's standing symbols instruction (2026-12-04): formulas must use the
correct, standard symbols, never invent a symbol. Audit:
`~/workspace/omniciv-diagnosis/symbols-audit-20261206.md`.
NOT pushed — parent verifies and pushes. Remote HEAD is `7c149c20`
(direct-shear c′ fallbacks, pushed 2026-12-06 ~13:47 WAT).

## Why

Batches 1–4 and the direct-shear c′ follow-up unified the engine, the
Learn banks, the exam banks, and the worked-example copies. The web UI
itself still wrote ASCII apostrophe primes (`'`, U+0027) for the same
quantities — a solve page could show the wizard's ASCII label next to
the engine's Unicode step text. This batch unifies the web surfaces.
Numbers, choices, answers, and arithmetic are EXACTLY unchanged —
prime character only (plus one spelling normalisation, see below).

## What changed (11 files)

Script: `~/workspace/omniciv-diagnosis/web-stragglers-sweep.py`
(literal-char replaces only — LaTeX uses ASCII `\sigma'`/`\varphi'`/
`\gamma'`, so a literal `σ'`/`φ'`/`γ'` replace can never touch a LaTeX
field; `c'` was never blanket-replaced). Replace order: `σ'` → `σ′`,
then `σ′v` → `σ′_v` (batch 3's N4 convention: prime then subscript,
as in `σ′_v0` elsewhere). Occurrence counts below are literal
occurrences, not lines (a line can hold two).

- `apps/web/src/components/analyses/NewAnalysisWizard.tsx` — σ' ×51
  → 0 (input labels, method descriptions, comments, summary strings;
  incl. the consolidation labels "Initial effective stress σ′₀",
  "Stress increment Δσ′", "Final stress σ′f", "Preconsolidation σ′p"
  and their aria-labels, in both the index and mv modes). σ′v ×10 →
  σ′_v (SPT labels "Effective vertical stress σ′_v", summary rows
  "Effective stress σ′_v" / "Stresses σv · σ′_v", prose "qt/σ′_v =
  10–1000", comments) — the wizard already used σ′_v at :21646/:21647,
  so this makes it uniform. No smoke/e2e test matches the label text
  (verified by grep across apps/web/scripts and src).
- `apps/web/src/lib/compute/run.ts` — σ' ×21 → 0 (comments + the
  input-summary labels: SPT "Effective stress σ′_v" ×2 (:5064/:5068),
  consolidation "Initial stress σ′₀", "Stress increment Δσ′", "Final
  stress σ′f", "Preconsolidation σ′p" (:7737–:7740)). The σ'v ×4
  became σ′_v via the two-step replace.
- `apps/web/src/components/compute/ConsolidationChart.tsx` — σ' ×18
  → 0 (doc comments + the visible chart marker labels "σ′₀"/"σ′f"
  and the visible "Δσ′ = …" text). No test asserts the labels.
- `apps/web/src/components/compute/plot-figures.tsx` — σ' ×1 → 0
  (comment).
- `apps/web/src/components/learn/LessonContent.tsx` — σ' ×1 → 0
  (comment).
- `apps/web/src/app/(app)/analyses/new/page.tsx` — σ' ×1 → 0
  (comment).
- `apps/web/src/lib/compute/dataset-prefill.ts` — σ' ×1 → 0 (comment).
- `apps/web/src/lib/compute/types.ts` — σ' ×6 → 0 (comments).
- `apps/web/src/lib/data/methods.ts` — σ' ×8 → 0: the consolidation
  description (:148, e–log σ′, σ′p, Δσ′, σ′₀, σ′f) and the outputs
  list (:149, `"σ'_f"` → `"σ′_f"`). Outputs render as display chips
  (MethodCard) and search keywords (CommandPalette / MethodsCatalog /
  search route); no reader parses or exact-matches the string
  (verified by grep — no `outputs.includes` / exact-match lookup).
  ⚠️ Changing outputs changes method_catalog content — the parent must
  re-publish the method catalog after the push (see below).
- `apps/web/src/lib/data/sample-datasets.ts` — σ' ×2 → 0: the header
  comment (:12) and the oedometer CSV header (:74, "Effective stress
  σ′,Void ratio e"). Safe: the import resolver normalizes headers
  (σ → "sigma", punctuation dropped), so "Effective stress σ'" and
  "Effective stress σ′" both normalize to "effective stress sigma"
  and match the alias "effective stress" exactly.
- `apps/web/src/lib/import/resolver.ts` (audited extra, beyond the
  brief's file list — found while checking the CSV header's reader) —
  σ' ×5 → 0: the consolidation title (:324, "Oedometer curve (e–log
  σ′)"), hint (:325), field label (:330, "Effective stress σ′"), and
  alias (:332, `"σ′"`). The alias is safe: normalize("σ'") and
  normalize("σ′") are both "sigma", so header matching is unchanged.

## Verification (this batch)

- After-counts (independent re-grep, not just the script): zero literal
  `σ'`/`φ'`/`γ'` in all 11 files. Repo-wide grep over apps/web/src
  confirms the only `σ'` left anywhere is
  `result-meta.ts:365` (deliberately left, see below) plus the LaTeX
  `\\sigma'` forms (correct as-is).
- Web typecheck (`./node_modules/.bin/tsc --noEmit --incremental false`
  from apps/web): exit 0.
- Web build (`./node_modules/.bin/next build` from apps/web, dummy
  SUPABASE_URL + dummy SUPABASE_SERVICE_ROLE_KEY, in no file): exit 0;
  then `node scripts/generate-sw.mjs` — 176 files precached, 0 warnings.
  Sequential, never in parallel.
- Learn smokes (absolute --tsconfig from apps/web): result-copy all
  passed; points-delta all passed (with the stub-react-register import);
  retake-rotation all passed.
- Course-build smoke (repo root): **2,068 checks, 0 failures**.

## Deliberately left alone (with reasons)

- `apps/web/src/lib/compute/result-meta.ts:365` — `sigma_f: {
  symbol: "σ'_f", label: "Final effective stress" }`. A `symbol:`
  field; the batch brief says leave symbol: fields. Note the
  divergence this creates: methods.ts outputs now say `"σ′_f"` while
  this symbol still says `"σ'_f"` (the sibling LaTeX form in
  consolidation-example.ts:90, `symbol: "\\sigma'_f"`, is correct
  as-is). A future audited pass on `symbol:` fields should unify it.
  The `sigma_f` KEY is machine-readable and was not touched anywhere.
- `run.ts:189` — the mohr_coulomb_shear LaTeX formula string
  (`"\\tau_f = c' + \\sigma'\\,\\tan\\varphi'"`): LaTeX, correct as-is.
- `spec's` possessives (NewAnalysisWizard.tsx :4537/:4556, run.ts
  :3317/:3333 — "the spec's st*/sl* prefix"): ordinary English, not
  primes; untouched.
- U2/U3/U4/U5 (generic φ/c, graph-phi σ-axis, _Ed/_Rd); steel φ
  resistance factors; φ_cu; undrained φ = 0; classical formula
  expressions: untouched, correct as-is.
- Engine: already unified in batches 1–4; nothing in services/ was
  touched.

## ⚠️ AFTER THE PARENT PUSHES — two steps, in order

1. **Re-publish the method catalog** — methods.ts changed (description
   + outputs list), and the catalog reads from the database
   (`method_catalog`), not from code. The publish path is
   `syncReferenceCatalog` / Settings Publish / the auto-publish
   workflow — BUT the push message will carry `[skip ci]`, so the
   auto-publish workflow will be skipped; the manual publish is
   required. Verify the DB row for the consolidation method carries
   the primed description and `"σ′_f"` in outputs afterwards.
2. **No Learn re-publish and no fallback regen needed** — this batch
   changes web UI text only: no `learning_paths` quiz/exam/lesson
   content (the Learn banks were already primed in batches 2–3) and no
   engine code or step text (batches 1–4). The wizard labels, summary
   rows, chart labels, and resolver strings go live with the Vercel
   deploy alone.

## Context (not this batch)

- The owner redeployed omniciv-engine on Render ~13:54 and the parent
  verified it live (direct shear c′, bearing φ′, slope advisory flag
  native) — the engine redeploy batches 1/4 were waiting on is DONE.
- The refresh-testing-account run is still owed (needs a working
  legacy service_role JWT; the first key the owner entered did not
  authenticate, 401). Not needed for this batch.
