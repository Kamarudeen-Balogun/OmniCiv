# Learn Mode & the Lesson Page

> **Handoff reference.** How OmniCiv's Learn system (courses → lessons → test) is
> built, and exactly how to add or edit lesson content **without breaking anything**.
> If you read one section, read [Data flow](#data-flow-the-one-thing-to-understand).

---

## TL;DR — the mental model

- A **lesson page renders data, not prose.** It fetches a `Course` (with its
  `lessons`) from the database, picks one lesson by id, and renders that lesson's
  array of typed **blocks** through shared components. Adding content = adding
  **data**, not writing page code.
- There are **two layers**: the authored TypeScript in `lib/data/learn.ts` (the
  **source of truth**) and the **database** (`learning_paths` / `lessons` /
  `lesson_blocks`) that the pages actually read. **They only match after you
  re-seed.** Editing the TS file alone changes nothing on the live site.
- **Nothing in a lesson re-derives a number.** Worked calculations and diagrams
  are the *live compute results*, reused verbatim from the compute library. Blocks
  store only a *reference* to them.

---

## Routes

All under the authenticated `(app)` route group.

| Route | File | Role |
|---|---|---|
| `/learn` | `apps/web/src/app/(app)/learn/page.tsx` | Course catalog |
| `/learn/[courseId]` | `apps/web/src/app/(app)/learn/[courseId]/page.tsx` | Course overview (outcomes, lesson list, test CTA) |
| `/learn/[courseId]/lessons/[lessonId]` | `apps/web/src/app/(app)/learn/[courseId]/lessons/[lessonId]/page.tsx` | **The lesson page** |
| `/learn/[courseId]/test` | `apps/web/src/app/(app)/learn/[courseId]/test/page.tsx` | End-of-course test |

`courseId` and `lessonId` in the URL are the **public, per-course** ids
(e.g. `mohr-coulomb` / `effective-stress`) — not database UUIDs.

---

## Anatomy of the lesson page

`apps/web/src/app/(app)/learn/[courseId]/lessons/[lessonId]/page.tsx` — a
`force-dynamic` **async server component**. It:

1. Fetches `fetchCourse(courseId)` + `fetchCourseProgress(courseId)` in parallel.
2. `notFound()` if the course is missing or `status !== "available"`.
3. Finds the lesson by index → derives `prev`, `next`, `isLast`, and `done`
   (from saved progress).
4. Renders, top to bottom:
   - breadcrumb back to the course + "Lesson _n_ of _N_"
   - a step-dot progress rail
   - header: `minutes` read-time, `title`, `summary`, and the `objectives[]` list
   - **`<LessonContent blocks={lesson.blocks} />`** — the body
   - **`<LessonFooterNav />`** — mark-complete + next/prev

The page ships almost no client JS. The only client component is
`apps/web/src/components/learn/LessonFooterNav.tsx`, which calls the
`completeLessonAction` server action, toasts on a *new* completion, and routes to
the next lesson (or to the test after the last lesson).

Body rendering lives in `apps/web/src/components/learn/LessonContent.tsx`: a
`switch` over each block's `kind`, mapping to the **same components used for
production compute results** — `Math` (KaTeX, server-rendered), `ParametersTable`,
`MohrCircle`, `BeamDiagram`, and `VerifiablePanel`.

---

## The content model (block types)

Everything is authored in **`apps/web/src/lib/data/learn.ts`**.

### Lesson & Course shapes

```ts
type Lesson = {
  id: string;          // public per-course id, used in the URL
  title: string;
  minutes: number;     // read-time shown in the header
  summary: string;
  objectives: string[];
  blocks: LessonBlock[];
};

type Course = {
  id: string;          // slug, e.g. "mohr-coulomb"
  title: string;
  level: "Beginner" | "Intermediate" | "Advanced";
  domain: string;      // e.g. "Geotechnical"
  icon: IconName;      // from components/ui/Icon
  summary: string;
  outcomes: string[];
  lessons: Lesson[];
  quiz: QuizQuestion[];
  passPct: number;     // pass mark, e.g. 70
  status: "available" | "soon";
};
```

### The 7 block kinds — the entire authoring vocabulary

A `LessonBlock` is a discriminated union. Each kind and how it renders:

| `kind` | Renders as | Shape |
|---|---|---|
| `prose` | paragraph (`**bold**` supported) | `{ kind: "prose", text }` |
| `heading` | `<h3>` section header | `{ kind: "heading", text }` |
| `callout` | tinted box | `{ kind: "callout", tone, title?, text }` |
| `math` | displayed equation (KaTeX) | `{ kind: "math", latex, caption? }` |
| `params` | nomenclature table | `{ kind: "params", title?, parameters }` |
| `figure` | a real diagram | `{ kind: "figure", title?, caption?, plot }` |
| `worked` | full live `VerifiablePanel` | `{ kind: "worked", example, note? }` |

Details worth knowing:

- **`prose`** — the *only* inline markup is `**double-star**` → bold. No full
  Markdown.
- **`callout` `tone`** — one of `"note"` (💡 "Note"), `"define"` (📖 "Definition"),
  `"warn"` (🛡 "Watch out"). `title` overrides the default label.
- **`math`** — `latex` is a raw LaTeX string; it's typeset on the server.
- **`params.parameters`** — an array of `Parameter` (`{ symbol, name, role, unit }`,
  where `role` is `"given"` / `"derived"` — see `Parameter` in
  `apps/web/src/lib/compute/types`). Symbols are LaTeX.
- **`figure.plot`** — a `PlotSpec`. Currently rendered: `kind: "mohr_circles"` and
  `kind: "beam_diagram"`. In practice figures reuse a compute example's `.plot`
  (see below).
- **`worked.example`** — a full `WorkedExample` (inputs, steps, result, plot).
  This is a **live engine result**, not hand-typed numbers.

### Example: one authored lesson

```ts
{
  id: "effective-stress",
  title: "Effective stress & shear strength",
  minutes: 8,
  summary: "Terzaghi's principle: it is effective stress — not total stress — that controls strength.",
  objectives: [
    "Separate total stress into effective stress and pore pressure",
    "Write the Mohr–Coulomb shear-strength equation with correct symbols",
  ],
  blocks: [
    { kind: "prose", text: "A saturated soil is a two-phase material…" },
    { kind: "params", title: "Nomenclature", parameters: [
      { symbol: "\\sigma",  name: "Total normal stress",     role: "given",   unit: "kPa" },
      { symbol: "u",         name: "Pore water pressure",     role: "given",   unit: "kPa" },
      { symbol: "\\sigma'", name: "Effective normal stress", role: "derived", unit: "kPa" },
    ]},
    { kind: "math", latex: "\\sigma' = \\sigma - u", caption: "Effective = total − pore pressure." },
    { kind: "callout", tone: "define", title: "Mohr–Coulomb criterion",
      text: "Failure occurs when shear stress reaches the available shear strength…" },
    { kind: "math", latex: "\\tau_f = c' + \\sigma'\\,\\tan\\varphi'" },
  ],
}
```

A `worked` block just points at a compute example:

```ts
{ kind: "worked", example: TRIAXIAL_EXAMPLE, note: "The live engine result for two tests…" }
```

### The static catalog

`COURSES` in `learn.ts` is the authored array. Today all five courses are
`status: "available"`: **`mohr-coulomb`** and **`beam-statics`** (geotechnical /
structural fundamentals), plus **`bearing-capacity`**, **`open-channel`**, and
**`slope-stability`** — each with three lessons and a six-question test bank.
New `"soon"` stubs can still be added (empty `lessons`/`quiz`) and flipped to
`"available"` once populated. Helpful selectors also live here: `getCourse`,
`getLesson`, `courseMeta`, `quizAskCount`, `quizAskPoints`, `coursePoints`.

---

## Data flow: the one thing to understand

There are **two copies** of the content, and the pages read the **second** one.

```
apps/web/src/lib/data/learn.ts   ← COURSES: authored TypeScript = SOURCE OF TRUTH
          │
          │  seed.ts serializes each block → {kind, content}
          ▼
Supabase tables:  learning_paths  →  lessons  →  lesson_blocks   ← what the site READS
          │
          │  courses.ts fetchCourse() reconstructs typed Course/Lesson/LessonBlock
          ▼
The lesson page renders
```

- The pages call **`fetchCourse` / `fetchCourseMetas`** from
  `apps/web/src/lib/db/courses.ts` — i.e. they read the **database**, *not* the
  static `COURSES` array.
- **Therefore: editing `learn.ts` is invisible on the live site until you
  re-seed.** `learn.ts` is the source of truth; the DB is a derived cache that
  must be regenerated.
- **Re-seed** by running the seed (GET `/api/dev/seed` while logged in; in
  production the seed route is login-gated — re-run it or apply the equivalent
  writes). Seeding **upserts** paths/lessons on their slug and **replaces** each
  lesson's blocks, so re-seeding reflects your edits exactly.

### Slug/level conventions the seed uses

- **Lesson slugs are namespaced** in the DB: `"mohr-coulomb:effective-stress"`.
  The UI/URL uses the **bare** id (`effective-stress`); conversion is
  `publicLessonId()` in `courses.ts`. Block slugs are `"course:lesson:index"`.
- **Level** is stored as `intro` / `core` / `advanced` and mapped to
  `Beginner` / `Intermediate` / `Advanced` (`LEVEL` in `courses.ts`, `LEVEL_DB`
  in `seed.ts`).
- A course with `workspace_id = null` is **global** (visible to everyone); the
  seeded catalog is global.

---

## Worked examples & diagrams are live, never stored

`worked` and `figure` blocks do **not** persist their numbers. They persist a
short **string reference** only:

- **Write path** (`seed.ts`): `exampleRef(example)` / `plotRef(plot)` turn the
  imported constant into a tag — `"triaxial"`, `"beam"`, `"atterberg"`,
  `"compaction"`, `"particle-size"`, `"direct-shear"`, `"manning"`,
  `"hydraulic-jump"`, or `"do-sag"`.
- **Read path** (`courses.ts`): `exampleByRef(ref)` / `plotByRef(ref)` re-hydrate
  the tag back into the live `WorkedExample` / `PlotSpec` (the matching
  `*_EXAMPLE` constant from the compute library).

⚠️ **If a reference can't be resolved, `toBlock()` returns `null` and the block is
silently dropped from the lesson.** So a new worked example/diagram must be
registered in **both** maps (see recipe below).

This indirection is deliberate — it keeps the promise that a lesson shows exactly
what the engine computes, and never a hand-typed value.

---

## Progress & persistence

Two tables, both scoped to the resolved identity from `getDbContext()` (never the
client), and only for courses the identity can see (global + own workspace):

- **`course_progress`** — the aggregate the UI reads: `completed_lessons[]`,
  `best_score_pct`, `best_points`, `passed`, `attempts`. One row per
  user × learning-path. Shape mirrored by `CourseProgress` in `learn.ts`.
- **`progress`** — normalized per-lesson status (`complete` / `in_progress`),
  mirrored best-effort by the write actions.

Reads: `apps/web/src/lib/db/learn-progress.ts` — `fetchCourseProgress(slug)` and
`fetchCourseProgressMap()` (whole catalog in one round-trip; absent = empty state).

Writes: `apps/web/src/app/(app)/learn/actions.ts` (server actions):

| Action | Effect |
|---|---|
| `completeLessonAction(courseSlug, lessonId)` | Adds the lesson to `completed_lessons` (deduped); mirrors a `complete` row into `progress`. |
| `recordAttemptAction(courseSlug, pct, points, passed)` | Bumps `attempts`; keeps the **best** score/points/pass ever (a worse retake never regresses). Values range-validated/clamped server-side. |
| `retakeCourseAction(courseSlug)` | Clears `completed_lessons` and `passed`; keeps best score/points/attempts; resets this course's per-lesson rows to `in_progress`. |

Every action calls `revalidateLearn(courseSlug)`, which revalidates `/learn`,
`/dashboard`, the course page, the test page, and the lesson reader.

---

## The end-of-course test

`apps/web/src/app/(app)/learn/[courseId]/test/page.tsx` renders `QuizRunner` with
the course's whole question **bank**. Assembly lives in
`apps/web/src/lib/learn/quiz.ts` (`buildQuizAttempt`):

1. always include the `core` fundamentals,
2. guarantee at least one question per `topic`,
3. random-fill up to the asked count,
4. shuffle question order, then
5. shuffle each question's options and remap the answer key.

The asked count is `quizAskCount(bankLength)` — `round(bank × 0.6)`, clamped to
`[5, 10]`, never more than the bank holds. `rand` is injected (client passes
`Math.random`) so the functions stay pure. Scoring is deterministic client-side
arithmetic from the fixed `answer` key; the server validates/clamps the reported
score in `recordAttemptAction`.

A `QuizQuestion`:

```ts
type QuizQuestion = {
  id: string;
  prompt: string;
  promptMath?: string;   // optional displayed equation with the prompt
  choices: string[];
  mathChoices?: boolean; // typeset each choice as LaTeX
  answer: number;        // index into choices
  points: number;
  explanation: string;
  topic?: string;        // concept group (usually a lesson id) → coverage
  core?: boolean;        // a fundamental every attempt must ask
};
```

---

## Recipes

### Add a lesson to an existing course

1. In `learn.ts`, push a `Lesson` onto that course's `lessons[]`, built from the
   7 block kinds.
2. **Re-seed** (GET `/api/dev/seed`, logged in) — otherwise nothing changes live.
3. Prose bold = `**…**`; equations = `math` blocks with LaTeX; nomenclature =
   `params`.

### Add a whole course

1. Add a `Course` to `COURSES` with `status: "available"`, `lessons`, `quiz`,
   `passPct`, a `domain`, and an `icon` from `IconName`.
2. Re-seed. (Or flip one of the existing `"soon"` stubs to `"available"` once it's
   populated.)

### Add a NEW worked example or diagram

1. Create the compute constant (a `WorkedExample`, like `TRIAXIAL_EXAMPLE`).
2. Register it in **both** places, or the block is dropped:
   - **read**: `exampleByRef` / `plotByRef` in `apps/web/src/lib/db/courses.ts`
   - **write**: `exampleRef` / `plotRef` in `apps/web/src/lib/db/seed.ts`
3. Reference it from a `worked` (or `figure`) block, then re-seed.

### Add a new figure diagram *type*

Extend `PlotFigure` in `LessonContent.tsx` with the new `plot.kind`, and make sure
the `PlotSpec` union in `lib/compute/types` includes it.

---

## Gotchas & invariants

- **Re-seed after editing `learn.ts`** — the single most common mistake. Live
  pages read the DB, not the file.
- **`typedRoutes` is on** — build hrefs with `as Route` casts (see the existing
  pages for the pattern).
- **Lesson ids are per-course** in the UI but **namespaced** (`course:lesson`) in
  the DB. Always use the bare id in URLs and progress; let `publicLessonId` /
  `resolveLessonId` bridge.
- **Unresolved `worked`/`figure` refs are dropped silently.** Register both maps.
- **Pages are `force-dynamic` server components.** Keep new lesson rendering
  server-side; push interactivity into small client components like
  `LessonFooterNav`.
- **Never hand-type computed numbers into a lesson.** Reference a live
  `WorkedExample`. This is a product guarantee, not a style preference.
- **Progress identity is server-resolved** (`getDbContext()`); never trust a
  client-supplied user id, and never write progress for a course the identity
  can't see.

---

## File reference

| Concern | File |
|---|---|
| Content types + authored `COURSES` + selectors | `apps/web/src/lib/data/learn.ts` |
| Lesson page (reader) | `apps/web/src/app/(app)/learn/[courseId]/lessons/[lessonId]/page.tsx` |
| Block renderer | `apps/web/src/components/learn/LessonContent.tsx` |
| Mark-complete / next-prev | `apps/web/src/components/learn/LessonFooterNav.tsx` |
| Catalog page + course overview | `apps/web/src/app/(app)/learn/page.tsx`, `.../learn/[courseId]/page.tsx` |
| Test page + runner | `.../learn/[courseId]/test/page.tsx`, `apps/web/src/components/learn/QuizRunner.tsx` |
| Test assembly | `apps/web/src/lib/learn/quiz.ts` |
| DB reads (course/lessons/blocks) | `apps/web/src/lib/db/courses.ts` |
| DB reads (progress) | `apps/web/src/lib/db/learn-progress.ts` |
| Progress write actions | `apps/web/src/app/(app)/learn/actions.ts` |
| Seed (TS → DB) | `apps/web/src/lib/db/seed.ts` |
| Reused compute components | `apps/web/src/components/compute/` (`Math`, `ParametersTable`, `MohrCircle`, `BeamDiagram`, `VerifiablePanel`) |
| DB types | `apps/web/src/lib/db/database.types.ts` |

Tables: `learning_paths`, `lessons`, `lesson_blocks`, `course_progress`,
`progress`.
