# Guide direct-PDF download — 2026-12-05

WEB-ONLY batch. No engine file touched, no number changed. The owner asked
(2026-12-05 ~12:31) why the guide/knowledge download goes through the print
dialog instead of downloading a PDF directly, then (12:34–12:41) approved the
direct download, the callout-markdown fix, and the 3D view at the end of the
PDF. Pushes as ONE bulk push with the message `[skip ci] [skip render]`
(hosting move still being verified live).

## What changed

### 1. Direct PDF download (the main ask)
- NEW `apps/web/src/lib/knowledge/download-pdf.ts` — client-only DOM→PDF
  render: `html-to-image` `toPng` (pixelRatio 2, white background, cacheBust)
  of the chapter root, then `jsPDF` Letter (612×792 pt, 36 pt margins),
  canvas-sliced into as many pages as the chapter needs. Forces the
  `.pdf-capture` class + light theme during capture and restores both
  afterwards; waits for `document.fonts.ready` + two animation frames so
  KaTeX and webfonts settle. pdfme (the reports' tool) cannot render KaTeX
  or SVG diagrams, which is why the chapter is captured as it looks.
- `apps/web/src/components/knowledge/GuidePdfButton.tsx` — rewritten: no
  more `window.print()`. Props `targetId`, `filename`, `label` (default
  "Download guide as PDF"); busy state "Preparing PDF…"; success/error via
  `useToast`. One tap downloads the file straight into Downloads.
- Guide page (`knowledge/guides/[slug]/page.tsx`): content wrapped in
  `<div id="guide-pdf-root">`; button wired with filename
  `${guide.slug}.pdf` (e.g. `beam-statics.pdf`).
- Deps (installed `npx -y pnpm@9 --filter @omniciv/web add html-to-image
  jspdf`, pnpm v9.15.9): `html-to-image ^1.11.13`, `jspdf ^4.2.1`;
  `pnpm-lock.yaml` (repo root, lockfileVersion 9.0) updated.

### 2. Knowledge pages get a download too
- `knowledge/[slug]/page.tsx`: same button next to the bookmark
  ("Download reference as PDF", filename `${entry.slug}.pdf`, targetId
  `knowledge-pdf-root`); page wrapped in `<div id="knowledge-pdf-root">`.

### 3. Callout markdown bug (one component fix, four callouts)
- `GuideArticle.tsx`: the `callout` case rendered `{block.text}` raw; it now
  renders `richText(block.text)`. `richText()` extended to `*italic*` as
  well as `**bold**` — regex `/(\*\*[^*]+\*\*)|(\*[^*]+\*)/g`, bold matched
  first so `**` is never mistaken for an italic opener; an unmatched `*`
  stays literal (e.g. the symbol `d*` is not emphasis).
- Fixed: beam "Hogging, sagging and contraflexure" (`**negative — hogging**`,
  `*top*`); RC x/d limits (`**0.45 for f_ck ≤ 50 MPa (0.35 above)**`);
  settling tanks (`plan **area**`); column K factors (`**Theoretical**`,
  `**Recommended**`). All four render bold/italic with no asterisks, on
  screen and in print. (`LessonContent.tsx` callout already used `richText`
  — the bug was guide-only.)

### 4. 3D view as a static image at the end (user's pick, 12:41)
- `GuideArticle.tsx`: print-only appendix after the sections
  (`hidden break-before-page print:block`, heading "3D view"): collects 3D
  figures from the figure + worked blocks via `plotFigures`, deduped by id,
  rendered in `PlotFrame` titled "… — 3D view (static)" with caption +
  "Static image — the 3D view cannot be orbited in print." Where a module
  has no 3D view, nothing is added. On-screen toggle unchanged (GUARDRAILS
  §9: one view at a time) — the 3D-at-the-end rendering is PRINT-ONLY.

### 5. Print-chrome leaks
- `print:hidden` added to: `CopyButton.tsx` root (covers both "Copy result"
  and "Copy steps"), `PlotFrame.tsx` download/enlarge buttons div,
  `FigureGroup.tsx` 2D/3D toggle row div. `ReadingProgress` already had it.
- `apps/web/src/styles/globals.css`: `.pdf-capture` block mirroring
  `@media print` (`.print:hidden`→none, `.print:block`→block,
  `[data-reveal]` forced visible, links inherit colour, animations/
  transitions off) — html-to-image captures the SCREEN DOM, where
  `@media print` never applies.

## Verification (all run this batch)
- Typecheck 0 (real binary `./node_modules/.bin/tsc --noEmit
  --incremental false`, ~89 s).
- Production build exit 0 — 171/171 static pages, 0 prerender errors
  (see the env note below; the build ran with dummy Supabase values).
- Course smoke 2,031 checks, 0 failures
  (`npx tsx --tsconfig apps/web/tsconfig.json
  ~/workspace/omniciv-diagnosis/course-build-smoke.mts` from the repo root).
- Served-HTML verification against production `next start` (30/30 checks
  in `/tmp/guide-pdf-test/verify-html.mjs`): all four callouts bold/italic
  with zero literal `**` in visible HTML; "Download guide as PDF" button +
  `guide-pdf-root` on guide pages; 3D appendix present AFTER the worked
  example, labelled static, print-only; Copy result / Copy steps / 2D-3D
  toggle / figure-download icons all inside `print:hidden` containers.
- jsPDF 3-page smoke in Node: OK (3,733 bytes, 3 pages); `html-to-image`
  + `jspdf` both import cleanly in Node.

## NOT verified — honest gaps (see evidence for detail)
- The actual click → PDF download in a real browser was NOT driven:
  headless Chrome at `/opt/meta-chromium/chrome` refuses to start in this
  cell ("Hatch WebGL domain policy is required for browser startup" — the
  policy file format could not be established; 8 candidate shapes all
  rejected by the binary's own validator). The button wiring, capture root,
  filename and both libraries are proven; the end-to-end click still needs
  one real-browser tap after deploy.
- The knowledge-page button was verified in source only, not live: the page
  does a live DB read (`fetchStandardDetail`) which throws "Invalid API key"
  under the dummy local key. It will render on Vercel with the real key;
  one live tap owed after deploy.
- `next build` without ANY Supabase env fails at prerender (the `(app)`
  layout calls `getAdminClient()` via `fetchMyProfileName` in demo mode).
  Pre-existing env gap, not this batch: the build here ran with
  `SUPABASE_URL` + a dummy `SUPABASE_SERVICE_ROLE_KEY`
  (`local-demo-only-not-a-real-key`), under which DB reads degrade to
  null/0 and every page prerenders. The parent's future builds need the
  real key (or the layout's demo path needs to tolerate a missing admin
  client — flagged, not changed here).

## Flagged, not fixed
- Fallback-path citations YES/NO still pending (table-links flag) — out of
  scope for this batch, unchanged.
- Workbox notes during `generate-sw.mjs`: `main.js` (5.2 MB) and `page.js`
  (10.1 MB) exceed the precache size limit and are skipped — pre-existing.
- The download path's quality limits are untested in a real browser:
  very long chapters (many canvas slices), KaTeX edge cases and inline-SVG
  scaling inside html-to-image. First real download after deploy is the
  proof; if a chapter renders badly, the capture (pixelRatio / slicing)
  is the place to tune.

## Files in this push (12)
`pnpm-lock.yaml`, `apps/web/package.json`,
`apps/web/src/lib/knowledge/download-pdf.ts` (new),
`apps/web/src/components/knowledge/GuidePdfButton.tsx`,
`apps/web/src/app/(app)/knowledge/guides/[slug]/page.tsx`,
`apps/web/src/app/(app)/knowledge/[slug]/page.tsx`,
`apps/web/src/components/knowledge/GuideArticle.tsx`,
`apps/web/src/components/compute/CopyButton.tsx`,
`apps/web/src/components/compute/PlotFrame.tsx`,
`apps/web/src/components/compute/FigureGroup.tsx`,
`apps/web/src/styles/globals.css`, plus this handover file.
`AGENTS.md` and `docs/handovers/README.md` were verified already-pushed
(remote diff = one trailing blank line each) and are NOT in this push.
`docs/HANDOVER.md` untouched (frozen).
