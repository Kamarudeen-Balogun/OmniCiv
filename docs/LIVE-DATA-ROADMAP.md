# OmniCiv — Live Data Roadmap

**Goal:** replace every hardcoded/static array in the web app with **live data** read from (and written to) the Supabase Postgres database — so the app reflects real, growing, cross-checkable engineering data, not fixtures.

> Standing directives this serves:
> - "we need to add everything … we must not limit anything on the website — the lessons, the archive referencing many books, in categories, different types." → seed **broad** catalogs, not one-per-category.
> - "make sure we have live data not hardcoded." → no domain data ships as a static array; the DB is the source of truth.
> - Auth is disabled for now (demo mode). The live-data layer is written so it works today **and** when auth returns.

---

## Ground truth (audit 2026-08-24)

- **DB schema:** 22 tables, RLS ON, essentially **empty**. Seeded today: 1 identity (Kamarudeen Balogun + personal workspace + owner membership), 1 `compute_modules` row (`geotech.triaxial`), 1 `standards`, 1 `formulas`. Everything else = 0 rows.
- **Web app:** 100% static TS under `apps/web/src/lib/data/*` (`projects.ts`, `materials.ts`, `methods.ts`, `learn.ts`) + page-local literals. **Zero DB reads** on domain data. React Query provisioned but unused. `learn-progress` lives in `localStorage` only.
- **Demo-mode/RLS tension:** no auth session ⇒ anon+cookie client returns 0 rows under RLS. **Solution:** a **server-only service-role admin client** (`lib/supabase/admin.ts`, bypasses RLS, never `NEXT_PUBLIC_`, never imported client-side) with **every query scoped to the demo workspace/user** (`lib/demo.ts`) so data stays coherent when auth returns.

Demo identity (verified):
- `DEMO_USER_ID = 83783228-84fa-4009-a92d-26ffeef62387`
- `DEMO_WORKSPACE_ID = c9adac0c-3422-4d58-b167-53bc7b3c1eb2`

---

## Phase 0 — Foundation (server-only DB access) ✅ DONE

- [x] Copy server-only Supabase env into `apps/web/.env.local` (`SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_URL`; NOT `NEXT_PUBLIC_`).
- [x] Generate typed DB bindings → `apps/web/src/lib/db/database.types.ts`.
- [x] `lib/supabase/admin.ts` — server-only service-role client (guarded; RLS-bypass; scoped by callers).
- [x] `lib/demo.ts` — demo identity + `currentIdentity()` (real session user when auth on, demo ids when off).
- [x] Restart dev server to load new env.

## Phase 1 — Schema completion (migrations, DDL) ✅ DONE

- [x] `materials` table (+ RLS: workspace-scoped + library-readable).
- [x] `method_domains` + `method_catalog` tables (browsable roadmap of ~50 tests; live rows link to `compute_modules`).
- [x] Quiz storage: stored as `jsonb` on `learning_paths.quiz` (simpler than a per-block row; whole-quiz read in one shot).
- [x] `course_progress` table (course-level points / attempts / passed / best_score) — `progress` stays per-lesson. *(table exists; wiring is Phase 5)*
- [x] Insert `struct.beam_simply_supported` into `compute_modules` (+ beam formula row).
- [~] Public-read RLS for reference tables — **deferred to Phase 8** (demo mode uses the service-role client, so not needed until auth returns).

## Phase 2 — Data-access layer + seed ✅ DONE

- [x] `lib/db/*.ts` server modules: `projects`, `analyses`, `materials`, `methods`, `courses`, `stats`, `workspace`. *(knowledge/progress land in Phase 6/5.)*
- [x] Guarded seed mechanism (`/api/dev/seed`, dev/demo-only + token) that upserts all reference + demo data from `lib/data/*` → DB. Idempotent.
- [x] Run seed; verify row counts. Verified: method_domains 7, method_catalog 48 (live 2), materials 7, projects 4, datasets 12, reports 3, learning_paths 5, lessons 6, lesson_blocks 31.

## Phase 3 — Wire pages to live data (replace static imports) ✅ DONE

Every DB-backed route now builds as `ƒ (Dynamic)` (verified via `next build`), reading through the admin client scoped to the demo workspace. `export const dynamic = "force-dynamic"` on each so nothing is prerendered against the DB at build time.

- [x] Projects: list, detail, datasets/analyses/reports tabs.
- [x] Materials explorer.
- [x] Methods catalog + CommandPalette (palette self-fetches a live index from new `/api/search`).
- [x] Learn: catalog, overview, lesson, test.
- [x] Dashboard: stats + recent projects + continue-learning (all **derived** from DB; no fabricated numbers; the triaxial panel is now honestly labelled "Example verified result").
- [x] Reports list (new `fetchWorkspaceReports()` joins reports→project name+standards, sections from `report_sections`).
- [x] Knowledge browse — **done in Phase 6** (live `standards` archive; browse by department/type/family).
- [x] Settings / more / chrome identity: single-sourced via `getCurrentUserView()` (`lib/auth-server.ts`); settings shows live workspace name/role/members + live registered compute modules.

## Phase 4 — Analysis persistence (write path) ✅ DONE (2026-08-25)

The wizard now writes real, cross-checkable analyses. `saveAnalysisAction` (server action) takes only the INPUTS from the browser, **re-runs `runCompute` server-side** (deterministic → same numbers) and calls `persistAnalysis` — so the server owns stored truth; nothing the client asserts about a result is trusted. `persistAnalysis` records the parent `analyses` row (with a render-ready `result_payload` snapshot) plus its normalized children — `analysis_results`, `calculation_steps`, `provenance_records`, `plots` — idempotently (deterministic slug from project + input hash; re-save REPLACES via FK cascade). The seed dogfoods this exact path with the golden inputs.

- [x] On wizard run/save, persist `analyses` + `analysis_results` + `calculation_steps` + `provenance_records` + `plots`.
- [x] Project analyses tab reads **real saved** analyses (`fetchAnalyses`); dashboard + project overview read `fetchLatestVerifiedResult`.
- [x] "Latest verified result" = real latest analysis (not the static triaxial example).

Verified live (2026-08-25): 2 golden analyses persisted — `riverside-triaxial-*` (φ′ = 24.3° shows on the tab) and `meridian-beam-*` (M_max = 160 kN·m shows on the tab); dashboard renders both projects + the verified result. `/projects/*/analyses`, `/projects/*`, `/dashboard`, `/analyses/new` all HTTP 200.

## Phase 5 — Learn progress live ✅ DONE (2026-08-25)

The last app state living in browser `localStorage` is now DB-backed. The old zustand `localStorage` store (`lib/stores/learn-progress.ts`) is **deleted**. Progress is read on the server (`lib/db/learn-progress.ts` → `fetchCourseProgressMap` / `fetchCourseProgress`) and passed to the (now server-rendered) `CourseCatalog` / `CourseOverview` as props — no hydration flash. Mutations go through server actions (`app/(app)/learn/actions.ts`): `completeLessonAction`, `recordAttemptAction`, `retakeCourseAction`. Identity always comes from `getDbContext()` (never the client); the target course is resolved through the same visibility filter as reads, so a caller can only write their own progress for a course they can see.

- [x] DB-backed progress (server actions) replacing `localStorage`; optimistic-feel UI kept (saving/submitting spinners).
- [x] Points / attempts / retake / passed persist per user — authoritative aggregate in `course_progress` (upsert on `user_id,path_id`), lesson completion mirrored best-effort into per-lesson `progress` (upsert on `user_id,lesson_id`).

Verified live (2026-08-25): typecheck clean; all 5 Learn page types HTTP 200 (hub, course, lesson, test); FK targets (demo profile + workspace) present; both unique constraints match the upsert `onConflict` targets exactly.

## Phase 6 — Knowledge base real ✅ DONE (browse) · retrieval deferred

**Live archive (2026-08-25):** the last fully-hardcoded page is now live. `standards` seeded with **96 real sources** — standards, codes, design manuals and textbooks — catalogued by **family × domain** across all 7 departments + a cross-cutting "general" bucket (12 families: Eurocode, British Standards, ASTM, AASHTO, ACI, AISC, ASCE, ISO, ICAO/FAA, Design manuals, Textbook, OmniCiv manuals). Authored in `lib/data/references.ts`, upserted idempotently on the natural key `code` (unique index from migration 0007). Page `knowledge/page.tsx` is a server component reading `lib/db/knowledge.ts::fetchReferenceLibrary()`, feeding a client `ReferenceLibrary` island (search + department / type / family filters, grouped by department). Verified live: `/knowledge` HTTP 200 renders all 96 cards; DB shows 96 rows / 96 distinct codes / 12 families / 8 domains.

- [x] Seed `standards` (many books/standards, categorized by family × domain) — **metadata only, honest**.
- [x] Browse by family/domain/type from DB, searchable.
- [ ] `standard_clauses` + `knowledge_chunks` — deferred until real documents are ingested (no fabricated clause text). The page states this plainly instead of faking a grounded answer.
- [ ] Search: Postgres full-text over chunks first; RAG/pgvector embeddings later (root env has OPENAI/OPENROUTER keys).

> **Data-cache fix (2026-08-25, applies to ALL live reads):** the service-role admin client now forces `cache: "no-store"` on its fetch. Next.js was serving stale rows from its persistent Data Cache (`.next/cache`) — `/knowledge` initially rendered only the 2 pre-seed rows despite 96 in the DB. `export const dynamic = "force-dynamic"` covers route rendering but not the inner supabase `fetch`; no-store on the admin client guarantees every server read reflects the current DB.

## Phase 7 — More live compute modules (breadth; parallel track)

> **Catalog breadth done (2026-08-24):** `method_catalog` expanded **48 → 120** tests across all 7 departments (Geotech 25, Structural 14, Hydraulics 18, Transport 17, Materials 18, Surveying 13, Environmental 15), all honestly `planned` with real standards/outputs. This is the browsable menu Phase 7 promotes to `live` one module at a time. Authored in `lib/data/methods.ts`, seeded idempotently (upsert on `id`). Verified live: `/methods` + `/api/search` (120 / 7).

- [x] Atterberg limits, Proctor compaction, sieve/grading — **live** (engine module + register + wizard + catalog `live`). 5 live modules total: `geotech.triaxial`, `struct.beam_simply_supported`, `geotech.atterberg`, `geotech.compaction`, `geotech.particle_size`.
- [ ] Next candidates: moisture content, consolidation, CBR, … (same vertical-slice pattern; next migration **0013**).
- [ ] Each new module flips its `method_catalog` row from `planned` → `live` automatically.

## Phase 7.5 — Wizard reach + project creation + spreadsheet import ✅ DONE (2026-08-25)

Closes the "UI tracks the backend" gap: all 5 live modules are now reachable and drivable from the wizard, a user can name/create a project, and lab data can be imported from a spreadsheet with a smart resolver.

- [x] **Every live test selectable per department.** The wizard's domain + method are now interactive state (were URL-only, so only the `?method=` test showed). `LIVE_BY_DOMAIN` is derived from `METHOD_CONFIGS`, so a department offers all its live methods and `planned` ones show as a "coming soon" list — adding a module makes it reachable with no second list to maintain.
- [x] **Name / create a project.** `createProject` (write half of `lib/db/projects.ts`: unique slug within workspace, `sort_order` = max+1 so it sorts newest-first, drafts start with no standards) + `createProjectAction`. Two entry points: dedicated `/projects/new` form, and inline "＋ New project" in the wizard's save step (`saveAnalysisToNewProjectAction` creates + saves in one step). Same server-owns-truth contract — only name + inputs cross the wire; the result is recomputed server-side.
- [x] **Spreadsheet import with a smart data resolver.** On each method's Inputs step, import `.csv` / `.tsv` / `.xlsx` (dependency-free: CSV via an RFC-4180 state machine; `.xlsx` read by hand — ZIP central directory + native `DecompressionStream` `deflate-raw` + `DOMParser`, no `xlsx`/SheetJS so no bundle bloat or its CVEs). `lib/import/resolver.ts` fuzzy-maps arbitrary column headers to each method's expected fields (Greek/subscripts transliterated, units/thousands-separators tolerated, positional fallback when there's no header), shows a full preview (mapping + rows + non-blocking warnings) before applying, and never invents data (unmatched required column → clear error). A per-method "Download CSV template" makes the accepted columns concrete. Applying only fills the editable table — the user still reviews every value and the engine still recomputes on save.

Verified (2026-08-25): typecheck clean; resolver + spreadsheet internals unit-tested (39 assertions — header fuzzy-match, Greek symbols, messy values, junk-row skipping, range warnings, real ZIP round-trip through `deflate-raw`, CSV quoting/CRLF); `/analyses/new`, `/projects/new`, `/projects` all HTTP 200; `createProject`'s columns verified against the live `projects` schema.

## Phase 8 — Deferred

- [ ] R2 file uploads for datasets; report PDF sealing.
- [x] **Auth re-enable (signup/login) — DONE 2026-08-28.** See "Phase 9" below.
- [ ] Orchestrator/LLM narration over verified results.

## Phase 9 — Real authentication turned on ✅ DONE (2026-08-28)

Personal accounts, **email + password only** (no OAuth, no teams, no billing — all explicitly out of scope this pass). The auth system was **already fully built** (login/signup UI, `/auth/callback`, `/auth/signout`, middleware gate, 4 Supabase clients, RLS + policies + `authenticated` grants on all public tables, signup triggers that provision profile + personal workspace + owner membership). Turning it on was therefore a **flip + one security fix + a one-time data re-link**, not a build.

- [x] **Flag off → auth on.** `NEXT_PUBLIC_AUTH_DISABLED=false` in `apps/web/.env.local` (already set) and `.env.local.example`. The `AUTH_DISABLED` flag + its branches are **kept** as a one-variable reversible rollback / demo switch (harmless when `false`).
  - **Production must match:** `NEXT_PUBLIC_AUTH_DISABLED` unset or `false` in the deploy env (Vercel), or the app reverts to single-tenant demo mode.
- [x] **Security hardening — `lib/db/context.ts` fails closed.** The live-auth branch used to fall back to `DEMO_WORKSPACE_ID` when a signed-in user had no membership — a latent cross-tenant leak. It now **throws** ("No workspace provisioned…") instead of ever resolving a foreign workspace. The signup trigger guarantees a membership, so this is unreachable in normal operation.
- [x] **One-time data re-link — DONE 2026-08-28.** The single auth account (`kayb32851@gmail.com`) was deleted and recreated, yielding a **new** id `8c98acce-…`. All app data survived (no FK from `public.profiles` to `auth.users`) but was orphaned under the old id `83783228-…`. Ran a guarded, atomic `execute_sql` `DO` block (self-checking: the final old-profile delete FK-fails and rolls back if any reference was missed) that re-pointed **every** FK column referencing `profiles.id` old→new — `memberships.user_id`, `workspaces.owner_id`, `progress.user_id`, `course_progress.user_id`, `projects/analyses/datasets/learning_paths/reports.created_by`, `reports.reviewed_by`, `reports.approved_by`, `audit_log.actor_id` — deleted the empty starter workspace the recreate-signup made, and dropped the orphaned old profile. Verified: workspace `c9adac0c` now owned by the new id with **5 projects / 15 analyses / 4 reports / 7 materials / 3 progress + 1 course_progress**; `auth.users` = 1. Code half: `lib/demo.ts` `DEMO_USER_ID` re-pointed to the new id (kept `DEMO_WORKSPACE_ID`). Run as a one-off — **not** a committed migration.
- [x] **Vercel deploy guidance** captured (root dir `apps/web`, no start command, env-var table, separately-hosted compute engine, Supabase redirect URLs). See the plan / hand-off notes.
- [ ] **Manual (Supabase config):** enable Leaked-password protection (only `get_advisors` security WARN); confirm email-confirmation posture for new signups; add the deployed domain to Auth → URL Configuration.

---

## Conventions

- **Reads:** server components call `lib/db/*` which use the admin client, scoped to `currentIdentity()`.
- **Writes:** server actions / route handlers only; never from the browser.
- **Provenance stays first-class:** every persisted analysis keeps its steps + input hash + citation (the "every number shows its work" rule).
- **Idempotent seeds:** upsert by stable ids so re-running never duplicates.
