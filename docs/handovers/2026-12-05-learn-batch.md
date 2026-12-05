# Handover — Learn batch (2026-12-05)

Two parts, both web-only (engine untouched). Nothing pushed by this batch;
remote HEAD is still `273b8eb2` (γ_Rd 3/3). Push as ONE bulk push with
`[skip ci] [skip render]` — the engine is not deployed yet, so the workflow
must NOT run. Manifest: `~/workspace/omniciv-diagnosis/learn-batch-web-manifest.txt`.

## Part 1 — Quiz expansion (user's ask, 2026-12-05 ~13:38)

The user found Q5 (centre) and Q7 (radius) on the triaxial/Mohr–Coulomb test
using the same test data (σ₃ = 200, σ₁ = 560 kPa). He confirmed the questions
are different and fine as-is — but the bank was too thin, so repeat attempts
kept serving the same questions.

- Expanded every course's bank: **484 → 665 questions (+181)**. All 37 courses
  now have ≥ 16 questions and ask 10 per attempt (was 5–6 on the thin banks).
  Per-course counts in `~/workspace/omniciv-diagnosis/learn-batch-evidence.md`.
- Sampler rotation (`lib/learn/quiz.ts`): core questions rotate (hard floor =
  60% of asked, at least 4, capped by distinct core scenario groups) instead
  of all appearing every attempt; at most one question per `scenario` per
  attempt. The mohr trio is tagged `triaxial-200-560`; the new 150/450 pair
  `triaxial-150-450`; the open-channel velocity/discharge pair `oc-rect-2x1`.
  Pass mark (70%), checkpoints, topic coverage unchanged.
- `mc-radius` wording tidied ("radius t" → "the t-value, (σ₁−σ₃)/2").
- Every new numeric answer hand-verified by independent recomputation:
  `/tmp/learn-batch-verify.py`, **236 checks, 0 failures** (answers and
  computed distractors both checked).
- Sampler simulation (200 seeds/course): **SIM OK, 0 failures**; distinct
  attempt sets worst 125/200 (concrete-strength-quality) vs 3/200 before;
  minHard 5–6 in every attempt; baseline in
  `/tmp/learn-sampler-sim-before.txt`.
- Points normalisation (found by the smoke): ground-investigation and
  water-supply-drainage originals were all 10 points, site-quantities originals
  all 1 point; new questions were 20, breaking the smoke's uniformity check.
  Normalised all three banks to 20 (33 values). Pass ratio unchanged (uniform
  scaling within a course); badge points from those courses now match the
  other 34.

## Part 2 — Continue-banner fix (user's report, 2026-12-05 ~13:44)

The Learn hub banner showed the Mohr–Coulomb course although he had passed
its test: it picked the first started-but-not-passed course in path order,
falling back to the first available course, with no last-visited tracking.

- Migration (FILE ONLY — NOT applied; parent applies migrations):
  `supabase/migrations/20261205150000_course_progress_last_visited_at.sql`
  (adds `last_visited_at timestamptz`, backfills from `updated_at`).
  `database.types.ts` hand-edited to match — regenerate types after applying.
- `touchCourseVisit(courseSlug)` in `lib/db/learn-progress.ts` (best-effort,
  silent no-op pre-migration); course + lesson pages call it alongside reads;
  `actions.ts` carries the stamp on progress writes.
- New `lib/learn/featured-course.ts` `pickFeaturedCourse` implements the
  user's rule exactly: show ONLY the last-visited qualifying course (started
  but incomplete, or lessons done but test not taken); NEVER a test-taken
  course (attempts > 0 OR bestScorePct != null — the two move together, either
  one counts); HIDE the banner when nothing qualifies. Grid Passed/Review
  state unchanged.
- Banner selection test: **10/10** (`/tmp/learn-featured-test.mts`).
- Typecheck fix during verification: the lesson page's `Promise.all` had
  `touchCourseVisit` 4th, ahead of the settled references read, so the
  destructured `referencesResult` bound to `void` (2 errors). Moved the visit
  call to the end of the array; course page already had it last.

## Verification (all green)

- Typecheck `./node_modules/.bin/tsc --noEmit --incremental false` (alone): 0.
- Web build `./node_modules/.bin/next build` + `node scripts/generate-sw.mjs`:
  exit 0 (twice — before and after the points normalisation).
- Course smoke: **2,068 checks, 0 failures** (baseline 2,031).
- Sampler sim: SIM OK. Banner test: 10/10. Numeric verify: 236 checks, 0 fails.
- Engine suite not re-run (web-only batch).

## Flagged, not fixed

- Class-test attempts don't write `course_progress`, so a course passed only
  via a class test could still appear in the banner. Needs a class-test →
  course-progress write path.
- Minimum-steel prompt tightening (f_y = 460 qualifier) and manual re-ingest
  (POST /ingest-knowledge) still owed, untouched here.
- Bookmark cloud sync, 26-vs-27 guide-count copy, IStructE WorldCat link
  still owed from earlier batches.

## Still owed after this push (parent / owner)

- Deploy the engine (S6 + γ_Rd code) and the assistant, then
  `refresh-testing-account --apply`, end-to-end verify, then delete old
  services (hosting-move checklist).
- Next batch in queue: audit rest — S7 (EC2 α_cc), then S14–S17 (steel),
  then S8 + W1–W7 + C1–C7 + G1–G3.
