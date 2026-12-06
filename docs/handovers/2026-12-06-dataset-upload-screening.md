# Handover — Dataset upload: published schema, fuzzy correction, screening, random names (fix-list item 7)

Date: 2026-12-06. Owner's ask (14:21): "the dataset needs a scheme for
direct file upload so users knows what type of file structure the platform
accepts and the platform needs to be smart to be able to accept scheme if
wrong by a little and correct it properly, also this can be a way to hack
into the system so we screen all the files before accepting instead of just
running the files immediately, we make it clean and even rename it to
something random, so users can upload or type dataset."

## What was wrong

The "New dataset" form was paste-only, with a free-text kind and no
schema anywhere in sight; the footer said file upload and validation were
"coming". `createDataset` stored whatever was pasted with no screening,
no size cap, no sanitisation and `storage_path: null`. The fuzzy header
matching already existed — but only in the wizard importer and the
Validate step, never at registration.

## Fix

### 1. Published schema — `NewDatasetForm.tsx`
- Kind is now a select of the 10 import schemas (Triaxial specimens,
  Point loads, Liquid-limit trials, Compaction trials, Sieve stack,
  Direct-shear specimens, Concrete specimens, Concrete prisms, Traverse
  legs, Oedometer curve) + "Other (no schema)" with a free-text kind.
- Picking a kind shows its schema card: title, hint, expected columns
  with units, accepted header spellings (aliases), minimum rows, and a
  **Download template CSV** button (client-side blob from
  `buildTemplateCsv`, NEW in `lib/import/resolver.ts` — header = canonical
  field labels, rows = the schema's sample values).

### 2. Upload OR type — `NewDatasetForm.tsx`
- "Choose file" (`<input type=file accept=.csv,.tsv,.txt>`) reads the file
  as text into the same data state the paste uses; the file name is shown
  and the dataset name is prefilled from it when empty. Pasting still
  works exactly as before. Client-side 1 MB pre-check.

### 3. Screening — NEW `lib/import/screen.ts` (pure, no I/O)
Runs on the server in `createDataset` BEFORE anything is stored, and in
the browser on file pick (same checks, preview only):
- caps: 1 MB, 500 data rows (= DATASET_STORED_ROWS_MAX — what we accept
  is what we store, nothing silently dropped), 50 columns, 200 chars/cell;
- binary refused (NUL / control characters other than tab/CR/LF);
- markup refused (text starting with `<`, `<script`, `javascript:`,
  `<?`, `<%`);
- spreadsheet-formula cells refused (`=…`, `@…`, `+…`/`-…` that are not
  plain numbers — negative numbers pass);
- nothing is ever executed, evaluated or imported — the upload is parsed
  as delimited text only.
- Random stored name: `datasets/<uuid>.csv` (`randomStorageName`); the
  user's filename is never used as a path.

### 4. Fuzzy correction at registration — `lib/db/projects.ts`
- When the kind resolves to a known method, `createDataset` runs the grid
  through that schema's resolver (`resolveDatasetGrid`): near-miss headers
  are corrected to the canonical columns and the corrections travel back
  in the result (the form shows them on a success panel before the user
  opens the dataset); a grid that doesn't fit the declared kind is
  REFUSED with the resolver's reason instead of registering as a pending
  record that can only fail later. The stored grid is the RESOLVED one
  (canonical headers, clean numbers). Kinds with no schema keep the old
  lenient path — screened, stored as pasted.
- `storage_path` now holds the random name; `source` is "upload" for a
  picked file, "manual" for a paste; the validation report records the
  mode, stored name, method, corrections and the new note. The old
  "file upload and automated validation are coming" note is gone.
- `CreateDatasetInput` gains `upload?: boolean`;
  `CreateDatasetResult` gains `corrections?: string[]` and
  `storedAs?: string | null`.
- The sample loader is unaffected in practice: it registers through the
  same strict path, and the smoke proves all four sample grids resolve
  under their own kinds.

## Verification

- Smoke `~/workspace/omniciv-diagnosis/smoke-dataset-screen.mts`: 29/29
  (clean pass + random name; 501 rows / NUL / markup / script / formula
  refused; negatives pass; template header + round-trip resolve; typo
  headers resolve with a "Matched" warning; missing column refused and
  names the field; all 4 samples resolve).
- Typecheck: 0 errors (TSC_EXIT:0).
- Build: BUILD_EXIT:0 (~187 s).
- Push: HEAD c1884624df1a026475226f4901679826db763bcb (5 files).
- Deploy: flipped ~16:25, buildId gEKMjaI1RrBzQM9r1gUDI at first check,
  then g2HyBMgwvhetyjlj8ph9y at ~16:27 — two Vercel builds of the same
  commit (remote HEAD confirmed still c1884624, no other push). Live
  verification must run against the current buildId g2HyBMgwvhetyjlj8ph9y.
- Live: (pending — device browser as the owner: Water check → Data →
  New dataset: kind picker lists the schemas; picking Triaxial shows the
  expected columns + template download; paste a triaxial grid with a
  typo'd header ("Cell presure") and submit — the success panel names the
  correction and the random stored name; then delete the test dataset.)

## Follow-up fix — stored name hidden (2026-12-06 ~19:23, user correction)

The user pointed out the success panel must NOT show the random stored
name — it is internal storage detail, part of security. Fix in
`NewDatasetForm.tsx` only: the "Stored as datasets/<uuid>.csv" line is
gone and the form no longer keeps `storedAs` in state (the server still
records it in `storage_path` / the validation report, which are never
rendered). A grep confirmed no other UI surface shows the stored name.
The panel now shows only the header corrections and the "Open dataset"
button. Typecheck 0; build BUILD_EXIT:0; push 1117f3d7; live buildId
xQ1QIGS05cAZoAm6a3bEc (verified by a cache-busted read ~19:40). The live
check above is now unblocked — but its expectation changes: the panel
names the correction ONLY, no stored name.

## Follow-up (not this batch)

Real object storage (R2 / Supabase Storage) for the file bytes: the
random `storage_path` is reserved and recorded now, but the bytes live in
`data_payload` as before — the code's old "until R2 file storage is
wired" note still applies to the bytes themselves.
