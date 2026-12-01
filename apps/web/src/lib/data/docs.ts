/**
 * Platform documentation — the public, crawlable "how OmniCiv works" pages
 * (/docs). Fully static, dependency-free content (no DB, no server-only), so it
 * renders in logged-out chrome and can be indexed. Mirrors the block-based
 * content model of the OmniCiv Guides (lib/data/guides.ts) but simpler: these
 * describe the product and its guarantees rather than teaching engineering.
 *
 * Live numbers (module count, departments) come from CATALOG_STATS so the docs
 * never drift from the real catalog — the same source the app and landing read.
 */
import type { IconName } from "@/components/ui/Icon";
import { slugify } from "@/lib/knowledge-slug";
import { CATALOG_STATS, DOMAINS } from "@/lib/data/methods";

// ── Content model ────────────────────────────────────────────────────────────
// Inline markup supported in every `text`/`a`/`answer` string:
//   **bold**   `code`   [label](/internal/href)   [label](https://external)

export type DocBlock =
  | { kind: "prose"; text: string }
  | { kind: "heading"; text: string }
  | { kind: "list"; ordered?: boolean; items: string[] }
  | { kind: "steps"; items: { title: string; text: string }[] }
  | { kind: "callout"; tone: "note" | "tip" | "warn" | "define"; title?: string; text: string }
  | { kind: "stat"; items: { value: string; label: string }[] }
  | { kind: "faq"; items: { q: string; a: string }[] };

export type Doc = {
  slug: string;
  title: string;
  /** One line — index card + <meta description>. */
  summary: string;
  /** Index grouping. */
  section: string;
  icon: IconName;
  /** Derived read-time in minutes. */
  minutes: number;
  blocks: DocBlock[];
};

const WORDS_PER_MIN = 200;

function words(block: DocBlock): number {
  const count = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;
  switch (block.kind) {
    case "prose":
    case "heading":
      return count(block.text);
    case "callout":
      return count(block.text) + (block.title ? count(block.title) : 0);
    case "list":
      return block.items.reduce((n, i) => n + count(i), 0);
    case "steps":
      return block.items.reduce((n, i) => n + count(i.title) + count(i.text), 0);
    case "stat":
      return block.items.reduce((n, i) => n + count(i.label) + count(i.value), 0);
    case "faq":
      return block.items.reduce((n, i) => n + count(i.q) + count(i.a), 0);
  }
}

function defineDoc(doc: Omit<Doc, "minutes">): Doc {
  const total = doc.blocks.reduce((n, b) => n + words(b), 0);
  return { ...doc, minutes: Math.max(1, Math.round(total / WORDS_PER_MIN)) };
}

/** Section anchor id for a heading block — matches slugify used across Knowledge. */
export function docHeadingId(text: string): string {
  return slugify(text);
}

const DEPARTMENTS = DOMAINS.map((d) => d.name).join(", ");

// ── The docs ─────────────────────────────────────────────────────────────────

export const DOCS: Doc[] = [
  defineDoc({
    slug: "what-is-omniciv",
    title: "What is OmniCiv?",
    summary:
      "A civil-engineering platform where deterministic code does the math and every result is cited to a standard and checkable to the last digit.",
    section: "Start here",
    icon: "shield",
    blocks: [
      {
        kind: "prose",
        text: "OmniCiv is a workspace for civil engineering built on one principle: **the software shows its work**. Every quantity it reports comes from deterministic code, is traceable to the inputs and the standard it follows, and can be re-derived by hand. It is a calculator you can audit, a study companion, and a place to keep your projects — not a black box that hands you a number to trust on faith.",
      },
      {
        kind: "callout",
        tone: "define",
        title: "Verify-first",
        text: "A result is only useful if you can check it. So OmniCiv never reports a value without also showing the formula, the substituted numbers, the units, and the reference clause behind it. If the computation can't run, it tells you plainly — it never falls back to a canned example.",
      },
      { kind: "heading", text: "The division of labor" },
      {
        kind: "prose",
        text: "OmniCiv keeps three jobs clearly separated so you always know who is responsible for a number:",
      },
      {
        kind: "list",
        items: [
          "**Deterministic code computes.** A Python engine runs the actual analysis. Same inputs always give the same outputs — no sampling, no approximation you didn't ask for.",
          "**Standards govern.** Each method is attached to the code or reference it follows, so the assumptions and acceptance criteria are explicit.",
          "**You verify.** Every step is laid out for you to cross-check against your own hand calc or an independent tool. OmniCiv's job is to make that check fast, not to replace it.",
        ],
      },
      {
        kind: "prose",
        text: "This is what separates OmniCiv from a spreadsheet you can't see into or an AI that produces plausible-looking arithmetic. Assistive AI features are on the roadmap to help *plan and narrate* work — never to do the arithmetic in place of the verified engine.",
      },
      { kind: "heading", text: "Who it's for" },
      {
        kind: "list",
        items: [
          "**Students** learning to trust methods by seeing every step, then testing themselves.",
          "**Practicing engineers** who want a fast, checkable second opinion with the governing clause attached.",
          "**Educators** who need worked, reproducible examples across many topics.",
        ],
      },
      {
        kind: "prose",
        text: "Next: read [How verification works](/docs/how-verification-works), or jump straight in and [run an analysis](/analyses/new).",
      },
    ],
  }),

  defineDoc({
    slug: "how-verification-works",
    title: "How verification works",
    summary:
      "The worked-calculation guarantee, provenance and reproducibility, standards citations, and what OmniCiv does when a computation can't run.",
    section: "Start here",
    icon: "check",
    blocks: [
      {
        kind: "prose",
        text: "\"Verifiable\" isn't a slogan here — it's a set of concrete guarantees that hold for every analysis you run.",
      },
      { kind: "heading", text: "Every number shows its work" },
      {
        kind: "prose",
        text: "When OmniCiv reports a result it also shows the **formula**, the **substituted values with units**, and the **intermediate steps**. You can follow the calculation from your inputs to the final answer without leaving the page, and reproduce it on paper. Nothing is hidden inside a function that only emits a total.",
      },
      { kind: "heading", text: "Reproducible by construction" },
      {
        kind: "prose",
        text: "The engine is **deterministic**: the same inputs always produce the same outputs, byte for byte. A saved analysis stores the exact inputs alongside the results, so re-opening it later — or handing it to a colleague — yields the identical worked calculation. There is no hidden state and no randomness.",
      },
      {
        kind: "callout",
        tone: "note",
        text: "Because results are stored with their inputs, reports and shared links replay the saved calculation. They don't silently recompute against a changed engine, so a report you exported reads the same next month as it did the day you made it.",
      },
      { kind: "heading", text: "Cited to a standard" },
      {
        kind: "prose",
        text: "Each method is tied to the code or reference it implements, and that citation travels with the result into reports. Where a value depends on an assumption — a factor of safety, a material property, a partial factor — the assumption is shown as an input you set, not buried as a constant.",
      },
      { kind: "heading", text: "Honest failure" },
      {
        kind: "callout",
        tone: "warn",
        title: "When a computation can't run",
        text: "If the compute engine is unreachable or the inputs are out of range, OmniCiv says so and offers to retry — it **never** substitutes a bundled example or a guessed number. A blank or errored result is a truthful result. You can read more in [The compute engine](/docs/compute-engine).",
      },
      { kind: "heading", text: "What verification is not" },
      {
        kind: "prose",
        text: "OmniCiv checks arithmetic and method application. It is **not** a substitute for professional engineering judgment, code interpretation for your jurisdiction, peer review, or a stamped design. Treat every result as a well-documented second opinion that you remain responsible for.",
      },
    ],
  }),

  defineDoc({
    slug: "compute-engine",
    title: "The compute engine & modules",
    summary:
      "How the deterministic Python engine works, what's live today across the seven departments, and how cold starts are handled on the free tier.",
    section: "Using OmniCiv",
    icon: "cpu",
    blocks: [
      {
        kind: "stat",
        items: [
          { value: String(CATALOG_STATS.live), label: "modules live now" },
          { value: String(CATALOG_STATS.domains), label: "departments" },
          { value: String(CATALOG_STATS.total), label: "methods catalogued" },
        ],
      },
      {
        kind: "prose",
        text: `The engine is a separate **Python service** that runs the actual engineering computations. It exposes one verified module per method — each module is unit-safe, deterministic, and covered by golden tests that pin its outputs to hand-checked reference values. The catalog currently spans ${CATALOG_STATS.domains} departments: ${DEPARTMENTS}.`,
      },
      { kind: "heading", text: "What a module is" },
      {
        kind: "list",
        items: [
          "**One method, fully worked** — e.g. a consolidated-drained triaxial reduction, a reinforced-concrete beam flexure check, or a Bowditch traverse adjustment.",
          "**Unit-aware** — inputs carry units and are validated; the module refuses nonsensical ranges rather than returning a wrong number.",
          "**Golden-tested** — every module ships with reference cases whose expected outputs are checked on every change, so a module can't quietly drift.",
        ],
      },
      {
        kind: "prose",
        text: "The methods marked **live** run in the verified engine today. The rest of the catalog is the honest roadmap — visible so you can see where OmniCiv is going, but clearly not yet runnable. Browse everything from the [Methods catalog](/methods).",
      },
      { kind: "heading", text: "Live status & cold starts" },
      {
        kind: "prose",
        text: "OmniCiv runs on a free hosting tier, so the compute service **sleeps after a period of inactivity** to save resources. The first analysis after an idle spell has to wake it, which can take a few extra seconds.",
      },
      {
        kind: "callout",
        tone: "tip",
        text: "You never have to manage this. When the engine is asleep, the app detects it, wakes it from the same screen, shows live status, and continues your run automatically once it's ready. Learn/Test pages and report exports read **stored** results, so they stay instant and don't wake the engine at all.",
      },
      { kind: "heading", text: "Running one" },
      {
        kind: "prose",
        text: "Start from [New analysis](/analyses/new), pick a method, enter your inputs, and run. The result appears with its full worked calculation and citation, ready to save into a project. See [Projects, analyses & reports](/docs/projects-analyses-reports) for the whole flow.",
      },
    ],
  }),

  defineDoc({
    slug: "api-webhooks",
    title: "API & webhooks",
    summary:
      "The public API (v1): run computations and read your projects and analyses with a personal key — and get signed webhook events when things happen in your projects.",
    section: "Using OmniCiv",
    icon: "cpu",
    blocks: [
      {
        kind: "prose",
        text: "OmniCiv has a small public API for scripts and other systems, and outbound webhooks so your system hears about events instead of polling. Both are personal: a key or an endpoint belongs to you and sees only your projects. Everything is managed in [Settings](/settings), in the API access card.",
      },
      { kind: "heading", text: "Authentication" },
      {
        kind: "prose",
        text: "Create a key in Settings → API access, give it a name and scopes, and send it as `Authorization: Bearer oc_live_…`. The full key is shown **once** — copy it then, because the server stores only its hash and can never show it again. A revoked key answers 401 immediately.",
      },
      {
        kind: "list",
        items: [
          "`compute:run` — run a computation through `POST /api/v1/compute/:module`.",
          "`analyses:read` — read a saved analysis through `GET /api/v1/analyses/:id`.",
          "`projects:read` — list your projects through `GET /api/v1/projects`.",
          "`GET /api/v1/modules` needs any valid key (no scope) — the module catalog is public information; the key exists so usage is attributable.",
        ],
      },
      {
        kind: "callout",
        tone: "note",
        text: "Keys are limited to **60 requests a minute** each. An exhausted minute answers 429 with a `Retry-After: 60` header, and every answer carries `X-RateLimit-Remaining` and `X-RateLimit-Reset`. Errors always follow `{ error: { code, message, details } }`.",
      },
      { kind: "heading", text: "Running a computation" },
      {
        kind: "prose",
        text: "Send the engine's canonical inputs — every quantity a `{ value, unit }` pair, exactly as the wizard sends them. The answer is the worked result: headline results, worked steps, checks and provenance (input hash, module and engine versions). For example, an 8 m beam with a 10 kN/m UDL and a 40 kN point load at midspan:",
      },
      {
        kind: "prose",
        text: "`curl -X POST https://omniciv-web.onrender.com/api/v1/compute/struct.beam_simply_supported -H \"Authorization: Bearer oc_live_…\" -H \"Content-Type: application/json\" -d '{\"inputs\": {\"span\": {\"value\": 8, \"unit\": \"m\"}, \"udl\": {\"value\": 10, \"unit\": \"kN/m\"}, \"point_loads\": [{\"magnitude\": {\"value\": 40, \"unit\": \"kN\"}, \"position\": {\"value\": 4, \"unit\": \"m\"}}], \"distributed_loads\": [], \"applied_moments\": []}}'` — R_A 60 kN, R_B 60 kN, M_max 160 kN·m, V_max 60 kN.",
      },
      {
        kind: "callout",
        tone: "warn",
        title: "No substituted results",
        text: "When the engine cannot compute — asleep, unreachable, or invalid inputs — the API answers 503 (or 422 for a validation error) with the honest reason. It never returns a bundled example as if it were a fresh computation.",
      },
      { kind: "heading", text: "Reading saved work" },
      {
        kind: "prose",
        text: "`GET /api/v1/projects` lists your accessible projects (own workspace plus projects shared with you by invite). `GET /api/v1/analyses/:id` returns one saved analysis with its worked result, input payload and provenance. An analysis in a project you cannot see answers 404 — the id's existence is never leaked to a key that cannot see it.",
      },
      { kind: "heading", text: "Webhooks" },
      {
        kind: "prose",
        text: "Add an endpoint URL in Settings → API access and pick the events it receives: `analysis.completed` (an analysis was saved), `report.status_changed` (draft → in review → approved), and `project.member_added` (someone accepted an invite). OmniCiv posts `{ event, delivered_at, data }` — `data` carries the ids, slugs and a real link into the app.",
      },
      {
        kind: "prose",
        text: "Every delivery is signed HMAC-SHA256 over `<unix-timestamp>.<body>` with the endpoint's secret, sent as `X-OmniCiv-Signature: v1=<hex>` alongside `X-OmniCiv-Event` and `X-OmniCiv-Timestamp`. Recompute the signature and compare it in constant time; reject timestamps older than 5 minutes as possible replays. The secret is shown once at creation — keep it like a password.",
      },
      {
        kind: "callout",
        tone: "note",
        text: "Delivery is best-effort: the action that triggers an event never waits on your server, and a failed attempt never fails the save. Your endpoint must answer 2xx within 5 seconds, or the attempt is marked failed. Every attempt is logged in Settings with its HTTP status, so a dead endpoint is visible — and a failed delivery can be re-sent from there. Pausing an endpoint stops new deliveries without deleting the subscription.",
      },
      { kind: "heading", text: "What v1 does not do" },
      {
        kind: "prose",
        text: "Keys cannot write: there is no API for creating projects, saving analyses or changing reports — those stay in the app, where the worked calculation is reviewed. Webhooks fire for your own projects only, and there is no automatic retry beyond the manual re-send. Rate limits beyond the per-minute cap are revisited in the security pass.",
      },
    ],
  }),

  defineDoc({
    slug: "custom-calculations",
    title: "Custom calculations",
    summary:
      "Define your own formula — named inputs with units, a step for each expression, optional checks — and let the engine run it with the units checked at every step.",
    section: "Using OmniCiv",
    icon: "table",
    blocks: [
      {
        kind: "prose",
        text: "Not every calculation you need is one of OmniCiv's built-in methods. A custom calculation is a formula you define yourself: named inputs (a value with a unit), a sequence of steps (each one expression over the inputs and earlier steps, with a declared result unit) and optional checks (true/false comparisons on the results). It lives in your workspace under [Custom calculations](/custom-calcs), reusable across projects.",
      },
      { kind: "heading", text: "What the engine checks" },
      {
        kind: "prose",
        text: "The engine evaluates your formula with a small allowlist of operations — arithmetic, powers, parentheses and sqrt, log, sin, cos, abs, min, max — and pint dimensional checking. A step whose units don't work is refused, not answered wrong: adding a load to a length, or declaring a moment in kN, comes back as a named error. A bare number in a check is read in the compared quantity's units, so `M <= 100` means 100 kN·m when M is in kN·m — and the worked step renders it that way, so the unit is never left implicit.",
      },
      {
        kind: "callout",
        tone: "note",
        text: "The engine checks arithmetic and dimensions only. Whether the formula is the right engineering stays with you — the author — and every result says so. Don't use a custom calculation for a check a built-in method already covers.",
      },
      { kind: "heading", text: "Writing a formula" },
      {
        kind: "list",
        items: [
          "Keys start with a letter and use only letters, digits and `_` — `w`, `L`, `M`, `eta`.",
          "A step can use the inputs and any earlier step, never a later one — so a circular definition is impossible.",
          "Declare each step's result unit, or leave it blank for a plain number (a ratio, an efficiency).",
          "Keep expressions short and readable: `w * L ** 2 / 8`, `sqrt(a ** 2 + b ** 2)`, `P_out / P_in`.",
          "A check must be a comparison, e.g. `M <= 100`, with a message that says what it means when it fails.",
        ],
      },
      { kind: "heading", text: "Running and saving" },
      {
        kind: "prose",
        text: "Saving a calculation runs it through the engine immediately, and the result is the same worked panel as any built-in method: headline results, substituted steps, checks and provenance. From the calculation's page you can save the run as a project analysis — the server re-runs the definition, so nothing stored is ever trusted as a result. Deleting a calculation never deletes the analyses already saved from it.",
      },
      {
        kind: "prose",
        text: "Start from the sample — a simply-supported beam moment, `M = wL²/8` with w = 10 kN/m and L = 8 m, giving M = 80 kN·m and V = 40 kN — then change the inputs, the expressions and the checks to make it yours.",
      },
    ],
  }),

  defineDoc({
    slug: "uncertainty",
    title: "Uncertainty propagation",
    summary:
      "How much can a result be trusted, given how precisely the inputs were measured? State ± for the inputs and the engine re-runs the method 1,000 times to show each result as a range — and which input drives it most.",
    section: "Using OmniCiv",
    icon: "target",
    blocks: [
      {
        kind: "prose",
        text: "Every real measurement carries uncertainty — a span taped to ±20 mm, a load estimated ±10%, a strength from three cubes that didn't agree. A result computed from exact inputs hides that. On any saved analysis, **How certain is this result?** (below Vary & re-run) lets you state ± for the inputs you measured, and the engine re-runs the method 1,000 times with sampled inputs. Each result comes back as nominal, mean ± standard deviation and a p5–p95 range, plus which input drives it most.",
      },
      { kind: "heading", text: "What ± means" },
      {
        kind: "list",
        items: [
          "**95% range (default):** ± is the 95% expanded uncertainty — the true value is inside ± with about 95% confidence. The engine samples a normal distribution with σ = ±/2. Use this for a stated measurement tolerance.",
          "**Anywhere in the range:** ± is the half-width of a uniform distribution — the value is equally likely anywhere in [nominal − ±, nominal + ±]. Use this for a reading taken to the nearest unit (± is half the last digit) or a bound you only know the ends of.",
        ],
      },
      { kind: "heading", text: "Reading the answer" },
      {
        kind: "list",
        items: [
          "**Mean ± sd** is the spread of the result across the 1,000 runs; the % beside it is the relative standard deviation (sd ÷ |mean|). A 2% spread on a moment is a tight result; a 25% spread is a result that needs better measurements, not more decimals.",
          "**p5 – p95** is the central 90% of the runs — the range the result falls in most of the time. The nominal value sits inside it when the method is near-linear over the sampled range.",
          "**Driven most by** names the input whose variation moves that result most (Spearman rank correlation, ρ from −1 to 1). Tighten that measurement first if the spread is too wide — improving the other inputs barely moves the answer.",
        ],
      },
      {
        kind: "callout",
        tone: "note",
        text: "The run is seeded, so the same ± always draws the same 1,000 samples — a run reproduces exactly. It is also exploratory: nothing is saved, and the original analysis is never changed. A sampled span moves the beam's supports with it, so a sampled beam stays simply-supported at the sampled length. Only top-level numeric inputs can carry an uncertainty — specimen rows and load lists need the wizard's full input form, same as what-if.",
      },
      { kind: "heading", text: "When the engine refuses" },
      {
        kind: "prose",
        text: "If the uncertainty pushes inputs outside the method's valid range too often — more than 1 in 10 samples failing — the run is refused with the count, not summarised from the survivors that happened to work. Narrow the ± values and try again. A few failed samples (under 1 in 10) are reported in the footnote and excluded from the statistics.",
      },
    ],
  }),

  defineDoc({
    slug: "classes",
    title: "Classes — learning together",
    summary:
      "A lecturer runs a class, students join with a six-character code, the lecturer assigns Learn courses and watches each student's progress on the roster. Students see only their own progress.",
    section: "Using OmniCiv",
    icon: "users",
    blocks: [
      {
        kind: "prose",
        text: "A class is a group learning together — a university course, a training cohort, a study group with a lead. The lecturer creates the class in [Classes](/classes) and shares its six-character join code (or the join link on the class page). Students join with the code — no email invite, no waiting — and give their full name and matric number when they join, so the lecturer can recognise every student. One matric number can only join a class once, so two accounts cannot claim the same identity. The lecturer then assigns Learn courses to the class, optionally with a due date, and watches the roster.",
      },
      { kind: "heading", text: "What the lecturer sees" },
      {
        kind: "prose",
        text: "For every student and every assigned course: name and matric number, lessons done out of the course total, best test score, and whether the course counts as passed. A course counts as passed only when the score meets the course pass mark **and** every checkpoint in it is passed — the same mastery rule Learn uses for the student themselves. A certificate earned on a course shows on the roster too. A student who never opened a course shows as not started, never as an error.",
      },
      { kind: "heading", text: "What a student sees" },
      {
        kind: "prose",
        text: "Students see the class, its assigned courses with their due dates, and their own progress on each — nothing about anyone else's scores. Other students' names appear on the member list; their progress and matric numbers never do. Your own name and matric number show on the class page, so you can see exactly what your lecturer sees. Joining, leaving or being removed from a class never touches anyone's Learn progress: the class reads the progress Learn already records, it keeps no copy of its own.",
      },
      { kind: "heading", text: "Leaving, removing, deleting" },
      {
        kind: "list",
        items: [
          "A student leaves from the class page. The lecturer who created the class cannot leave it — delete it instead.",
          "The lecturer removes a student from the roster. The student can rejoin with the code.",
          "Deleting a class removes its members and assignments. Students keep everything they did in Learn.",
          "Unassigning a course removes it from the class. Students keep the progress they made in it.",
        ],
      },
      {
        kind: "callout",
        tone: "note",
        text: "Classes are not tied to a workspace: a lecturer's students each keep their own personal workspace, and the class follows the people, not the workspace. Assignments come from the shared Learn catalog. A course that only exists in one workspace can be assigned, but only members of that workspace will show progress on it.",
      },
    ],
  }),

  defineDoc({
    slug: "donate",
    title: "Supporting OmniCiv — donations",
    summary:
      "OmniCiv is free and runs on Render's free tier, which sleeps after 15 minutes idle. Donations pay for always-on hosting — $21 a month keeps all three services awake.",
    section: "Using OmniCiv",
    icon: "star",
    blocks: [
      {
        kind: "prose",
        text: "OmniCiv costs nothing to use. It runs on Render's free tier, which puts each service to sleep after 15 minutes idle — so the first visit after a sleep waits on a cold start, and the platform cannot hold many people at once. The [donate page](/donate) exists so the people who use it can pay for the hosting that keeps it awake. Nothing on OmniCiv is paywalled, and a donation changes nothing about what you can use.",
      },
      { kind: "heading", text: "What $21 a month buys" },
      {
        kind: "prose",
        text: "Three services on Render's Starter instance at $7 a month each — the web app, the compute engine and the orchestrator — always-on instead of sleeping. That is the monthly goal on the donate page: $21 covers one month of always-on hosting for the whole platform. The next step up is $39 a month, with the web app on the Standard instance (1 CPU, 2 GB) for headroom when many people use the platform at once. The prices are Render's published rates, checked late November 2026.",
      },
      { kind: "heading", text: "How giving works" },
      {
        kind: "prose",
        text: "When a payment link is connected, the donate page has a Donate button that opens it. Until then, giving goes through the project owner by email (kamarudeen@codeflowx.dev) — the page says so plainly rather than showing a button that goes nowhere. Every gift is recorded once it is received, under the donor's name or as Anonymous, and shows on the donor wall with the month's running total. Amounts are shown exactly as given, in the currency given; nothing is converted.",
      },
      { kind: "heading", text: "Refunds" },
      {
        kind: "prose",
        text: "A refunded gift leaves the public wall and the monthly total. The record itself is kept, marked refunded — the history stands.",
      },
    ],
  }),

  defineDoc({
    slug: "live-excel-formulas",
    title: "Live Excel formulas",
    summary:
      "Every Excel export now carries a Live calculation sheet: edit the input values and the formulas recalculate in Excel. Steps that cannot be expressed as a formula keep the exported value and say so.",
    section: "Using OmniCiv",
    icon: "download",
    blocks: [
      {
        kind: "prose",
        text: "Download an Excel export from any saved analysis (or from the [Verify the engine](/verify) page) and you get a **Live calculation** sheet beside the worked calculation. Its inputs are editable cells; its calculation rows are real Excel formulas wherever the step can be proven into one. Change the span on a Manning export from 6 m to 10 m and the discharge recalculates — no re-export, no re-running the engine.",
      },
      { kind: "heading", text: "Live, Partial and Static" },
      {
        kind: "list",
        items: [
          "**Live:** the step's formula translated exactly and every value it uses is an editable input or an earlier live step. Editing any input recalculates it.",
          "**Partial:** the formula translated, but it reads a static step — it recalculates except for the part that stays fixed. The status tells you which part is frozen.",
          "**Static:** the step's formula cannot be expressed in Excel — a sum over a load list, a maximum over a range, a multi-equation line — so the row keeps the value the engine exported. It never moves when you edit inputs, and it says so.",
        ],
      },
      { kind: "heading", text: "What is checked before a formula ships" },
      {
        kind: "prose",
        text: "A formula is only emitted when it reproduces the engine's own value at the exported inputs. A worked line can hide a unit conversion the engine applies — a critical stress written as load over area reads kN/mm² while the engine reports MPa, 1000× apart — so a formula that evaluates to the wrong value is refused, not shipped. Where the missing factor is a clean power of ten (a unit conversion, not a coincidence of the numbers), the formula is emitted with the factor shown, e.g. `×1000`, so the conversion is visible in the sheet. A conversion that is not a power of ten stays Static.",
      },
      {
        kind: "callout",
        tone: "note",
        text: "Checks on the Checks sheet reflect the exported run and do not re-evaluate when inputs change — except for custom calculations, whose checks are live TRUE/FALSE formulas. The Results section links each result to the step that produced it, so a live result follows its step.",
      },
      { kind: "heading", text: "Coverage varies by method" },
      {
        kind: "prose",
        text: "Manning's channel flow is mostly live (flow area, wetted perimeter, hydraulic radius, velocity, discharge, top width); its Froude number and specific energy stay static because they use g, which is not an input you enter. Column buckling is live except its limiting slenderness. A simply-supported beam is all static — its steps are sums and maxima over the load list — so the sheet keeps the engine's values and the cover note says 0 live. The cover note on the Live sheet always states the count, so you know before you edit what will move.",
      },
    ],
  }),

  defineDoc({
    slug: "projects-analyses-reports",
    title: "Projects, analyses & reports",
    summary:
      "The core workflow: create a project, run analyses, then compile, export, and share reports built from your saved, verified results.",
    section: "Using OmniCiv",
    icon: "reports",
    blocks: [
      {
        kind: "prose",
        text: "Everything you compute lives inside a **project**, so related analyses stay together and a report can draw from all of them. Here's the end-to-end flow.",
      },
      {
        kind: "steps",
        items: [
          { title: "Create a project", text: "Give it a name and, optionally, organize work into stages. New accounts start with an example project so nothing is empty on day one." },
          { title: "Run an analysis", text: "Pick a method, enter inputs, and run it through the verified engine. The worked result — formula, substitutions, citation — is saved to the project." },
          { title: "Review the verified result", text: "Every saved analysis keeps its inputs and its full worked calculation, so you (or a reviewer) can re-check it any time." },
          { title: "Compile a report", text: "Build a report from any or all analyses in the project. Add branding and a template; the report pulls the stored results." },
          { title: "Export or share", text: "Export to PDF, Excel (.xlsx) or Word, or create a read-only share link for someone without an account." },
        ],
      },
      {
        kind: "callout",
        tone: "tip",
        text: "Reports and share links use the **stored** results — they replay the saved calculation rather than recomputing. That makes export instant, keeps a report stable over time, and means it works even while the compute engine is asleep.",
      },
      { kind: "heading", text: "Verify and sign off" },
      {
        kind: "prose",
        text: "Anyone with a share link can press **Verify** to re-run the report's sections against the engine and see whether the stored numbers still match — the check never changes the report. Reports also move through sign-off: **Draft → In review → Final**, with who reviewed and approved each step recorded on the report, so a Final report is a reviewed one.",
      },
      { kind: "heading", text: "Bill of Quantities (BOQ)" },
      {
        kind: "prose",
        text: "A report can carry one **Bill of Quantities**, added from the report page with **Add bill of quantities**. Every quantity is one numeric result of a saved analysis in the project — you pick the analysis and the result, never type a number in. Rates are entered by you, per line; each amount is quantity × rate, re-derived every time the bill is shown, and the total is the sum of the lines. There is no price database. If a re-run moves a quantity, the bill shows the old value beside the new one; cheaper options are suggested only from the analysis's own what-if variants whose engine checks still pass.",
      },
      { kind: "heading", text: "Insights across a project" },
      {
        kind: "prose",
        text: "A project isn't just a list. OmniCiv surfaces an insights matrix and overlays across its analyses, and flags what needs attention — so a project reads as a coherent body of work, not scattered one-off calculations.",
      },
      { kind: "heading", text: "Working offline (field mode)" },
      {
        kind: "prose",
        text: "On a site with no signal, OmniCiv still works. Pages you've already opened while online open again, and saved results you've viewed are kept on your device, read-only — see them under **Offline & field queue** (More menu). In the wizard, fill in your inputs and **Queue this run**: it is stored on your device and, when you're back online, runs through the engine and saves into your project — the numbers are always engine-computed, never worked out in the browser. Anything that needs the server (signing in, new projects, reports, comments) waits for a connection and says so.",
      },
      { kind: "heading", text: "You're in control of your data" },
      {
        kind: "prose",
        text: "You can delete individual analyses, stages, or whole projects. Deletions are explicit and confirmed — OmniCiv never removes your work on its own. See [Accounts, privacy & your data](/docs/accounts-and-data).",
      },
    ],
  }),

  defineDoc({
    slug: "learn-and-knowledge",
    title: "Learn mode & the Knowledge base",
    summary:
      "Courses, lessons, interactive checkpoints and end-of-course tests, plus the Knowledge base: the OmniCiv Guides and a reference archive of standards and codes.",
    section: "Using OmniCiv",
    icon: "learn",
    blocks: [
      {
        kind: "prose",
        text: "Alongside the calculator, OmniCiv is a place to **learn the methods** — so the numbers mean something to you, not just the machine.",
      },
      { kind: "heading", text: "Learn mode" },
      {
        kind: "list",
        items: [
          "**Courses** group lessons around a topic — bearing capacity, open-channel flow, slope stability, and more — ordered along the NUC BMAS B.Eng path, 100 level foundations to 500 level design, with prerequisites shown on every course.",
          "**Lessons** teach a concept first, with the same worked, cited style as the engine, including rendered math — then interactive checkpoints ask you to pick the next step, the next formula, or the next value, checked against the engine's own trace.",
          "**Tests** at the end of a course check your understanding — multiple choice, ordering the steps of a calculation, and reading values off a graph — with questions drawn in a randomized order so a retake isn't a memorization exercise. A course is passed only when the test is at or above the pass mark **and** every checkpoint is complete.",
          "**Points, streaks and badges** record what you do — points for checkpoints, lessons and tests (best attempt only, never double-counted), a day streak for learning on consecutive days, and badges for milestones. **Certificates** come last and only for a passed course: they record the accomplishment, carry no accreditation, and are verifiable at a public link.",
          "**Progress** is tracked per account, so you can pick up where you left off.",
        ],
      },
      {
        kind: "prose",
        text: "Start from [Learn](/learn) and open any course.",
      },
      { kind: "heading", text: "The Knowledge base" },
      {
        kind: "prose",
        text: "The [Knowledge](/knowledge) area has two parts. The **OmniCiv Guides** are on-site chapters we author — a growing textbook that explains the theory behind the methods in depth. The **reference archive** catalogs the standards, codes, and books each method cites, so you can trace a result back to its source.",
      },
      {
        kind: "callout",
        tone: "note",
        text: "OmniCiv doesn't reproduce copyrighted clause text. The Guides are our own writing, and the archive points you to the authoritative document to consult — it links and cites rather than copying.",
      },
    ],
  }),

  defineDoc({
    slug: "accounts-and-data",
    title: "Accounts, privacy & your data",
    summary:
      "How accounts work, what OmniCiv stores, how your data is isolated to your workspace, and where to find the terms and privacy policy.",
    section: "Trust & data",
    icon: "lock",
    blocks: [
      {
        kind: "prose",
        text: "OmniCiv accounts are **email and password**. When you sign up, we email you a confirmation code — enter it on the sign-in page to confirm your account (the email also carries a confirmation link if you prefer it). The mail arrives from noreply@send.codeflowx.dev; check spam if it doesn't show up in a few minutes. A lightweight human check keeps automated signups out, and your workspace is seeded with an example project so the app is useful immediately. Forgot your password? Use **Forgot your password?** on the sign-in page and we'll email you a reset code.",
      },
      { kind: "heading", text: "What OmniCiv stores" },
      {
        kind: "list",
        items: [
          "Your **profile** — name, email, and role.",
          "Your **workspace** and its members.",
          "Your **projects and analyses** — including the inputs and worked results you compute.",
          "Your **learning progress** — courses started, checkpoints passed and tests taken, plus the points, streaks, badges and certificates you earn along the way.",
        ],
      },
      { kind: "heading", text: "Your data is isolated" },
      {
        kind: "prose",
        text: "Data is scoped to your workspace and enforced at the database with row-level security, so one account cannot read another's projects. A **share link** is the only way a result leaves your workspace, and only for the specific report you choose to share — those links are unguessable and aren't indexed by search engines.",
      },
      { kind: "heading", text: "Terms & privacy" },
      {
        kind: "callout",
        tone: "note",
        text: "OmniCiv's [Terms of Service](/terms) and [Privacy Policy](/privacy) are the binding agreement for using the platform — effective 30 November 2026, operated by CodeFlowX (Nigeria). If anything about your data matters to a decision you're making, check with us first.",
      },
      {
        kind: "faq",
        items: [
          {
            q: "I didn't get the confirmation email. What do I do?",
            a: "Check spam — it arrives from noreply@send.codeflowx.dev. You can also ask for a fresh link: sign in with your email and password and the sign-in page will offer to resend it.",
          },
          {
            q: "How do I reset my password?",
            a: "Use \"Forgot your password?\" on the sign-in page. We'll email you a reset link (it works once and expires after a while); clicking it signs you in so you can choose a new password.",
          },
          {
            q: "Can I delete my data?",
            a: "Yes. You can delete individual analyses, stages, and entire projects from within the app. Deletions are explicit and confirmed.",
          },
          {
            q: "Does OmniCiv use my calculations to train models?",
            a: "No. Your analyses are your data, isolated to your workspace. See the [Privacy Policy](/privacy) for the authoritative statement.",
          },
          {
            q: "Is my work visible to other users?",
            a: "Only if you create a share link for a specific report. Otherwise your projects are private to your workspace.",
          },
        ],
      },
    ],
  }),
];

// ── Selectors ────────────────────────────────────────────────────────────────

export function getDoc(slug: string): Doc | undefined {
  return DOCS.find((d) => d.slug === slug);
}

export function docSlugs(): string[] {
  return DOCS.map((d) => d.slug);
}

/** Ordered, unique section names — for grouping the index. */
export function docSections(): string[] {
  const seen: string[] = [];
  for (const d of DOCS) if (!seen.includes(d.section)) seen.push(d.section);
  return seen;
}

/** Previous/next in DOCS order — for footer navigation on a doc page. */
export function docNeighbors(slug: string): { prev?: Doc; next?: Doc } {
  const i = DOCS.findIndex((d) => d.slug === slug);
  if (i === -1) return {};
  return { prev: i > 0 ? DOCS[i - 1] : undefined, next: i < DOCS.length - 1 ? DOCS[i + 1] : undefined };
}
