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
  | { kind: "faq"; items: { q: string; a: string }[] }
  /** Labelled code/config box with a copy button. `code` is the raw text. */
  | { kind: "code"; label: string; language?: string; code: string }
  /** Parameter | Type | Description table (API reference). */
  | { kind: "table"; headers: string[]; rows: string[][] }
  /** One API operation: method badge + path + one-line description + auth. */
  | { kind: "endpoint"; method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE"; path: string; summary: string; auth: string };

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
    case "code":
      return count(block.label) + count(block.code);
    case "table":
      return block.headers.reduce((n, h) => n + count(h), 0) +
        block.rows.reduce((n, r) => n + r.reduce((m, c) => m + count(c), 0), 0);
    case "endpoint":
      return count(block.path) + count(block.summary) + count(block.auth);
  }
}

/** Searchable text for one doc — title + summary + every body block's text,
 *  so the sidebar search matches body content (e.g. "beam" finds the
 *  api-compute worked example), not just titles. Entries carry no keywords,
 *  so the body text itself is the index. */
export function docSearchText(doc: Doc): string {
  const parts = [doc.title, doc.summary];
  for (const b of doc.blocks) {
    switch (b.kind) {
      case "prose":
      case "heading":
        parts.push(b.text);
        break;
      case "callout":
        if (b.title) parts.push(b.title);
        parts.push(b.text);
        break;
      case "list":
        parts.push(...b.items);
        break;
      case "steps":
        for (const i of b.items) parts.push(i.title, i.text);
        break;
      case "stat":
        for (const i of b.items) parts.push(i.value, i.label);
        break;
      case "faq":
        for (const i of b.items) parts.push(i.q, i.a);
        break;
      case "code":
        parts.push(b.label, b.code);
        break;
      case "table":
        parts.push(...b.headers, ...b.rows.flat());
        break;
      case "endpoint":
        parts.push(b.method, b.path, b.summary, b.auth);
        break;
    }
  }
  return parts.join(" ");
}

/**
 * Top matches for the as-you-type docs suggestions: title matches first
 * (the query names the page), then body-only matches, in sidebar order
 * within each rank. The sidebar shows the first three under the search
 * box while the full filtered list stays below (shutdown chunk-1
 * improvement: "show the top 3 matches as they type"). Returns the
 * matched entries, so the caller keeps each doc's group.
 */
export function topDocMatches<T extends { doc: Doc; haystack: string }>(
  query: string,
  indexed: T[],
  limit = 3,
): T[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const titleHits: T[] = [];
  const bodyHits: T[] = [];
  for (const entry of indexed) {
    if (!entry.haystack.includes(q)) continue;
    if (entry.doc.title.toLowerCase().includes(q)) titleHits.push(entry);
    else bodyHits.push(entry);
  }
  return [...titleHits, ...bodyHits].slice(0, limit);
}

export const DOC_GROUPS: { name: string; icon: IconName; blurb: string }[] = [
  { name: "Getting Started", icon: "sparkle", blurb: "What OmniCiv is and why you can trust its numbers." },
  { name: "Guides", icon: "book", blurb: "The day-to-day workflows: compute, projects, Learn, and more." },
  { name: "API Reference", icon: "cpu", blurb: "The public API (v1) and webhooks, endpoint by endpoint." },
  { name: "Support", icon: "chat", blurb: "Questions people ask, and how your account and data work." },
];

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
    section: "Getting Started",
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
          "**Deterministic code computes.** A Python engine runs the actual analysis. Same inputs always give the same outputs — no sampling, and every approximation the engine uses (e.g. z ≈ 0.9d, Swamee–Jain) is labelled where it is used.",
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
    section: "Getting Started",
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
    section: "Guides",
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
    slug: "projects-analyses-reports",
    title: "Projects, analyses & reports",
    summary:
      "The core workflow: create a project, run analyses, then compile, export, and share reports built from your saved, verified results.",
    section: "Guides",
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
      {
        kind: "prose",
        text: "If a number on a saved analysis looks wrong, use **Think a number is wrong?** on that analysis to flag it. An admin reviews the exact calculation, re-runs it against the engine to see whether the stored numbers still match, and resolves it with a note you can read. Reports are private — only you and an admin see them.",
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
    section: "Guides",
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
    slug: "custom-calculations",
    title: "Custom calculations",
    summary:
      "Define your own formula — named inputs with units, a step for each expression, optional checks — and let the engine run it with the units checked at every step.",
    section: "Guides",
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
    section: "Guides",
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
    slug: "live-excel-formulas",
    title: "Live Excel formulas",
    summary:
      "Every Excel export now carries a Live calculation sheet: edit the input values and the formulas recalculate in Excel. Steps that cannot be expressed as a formula keep the exported value and say so.",
    section: "Guides",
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
    slug: "classes",
    title: "Classes — learning together",
    summary:
      "A lecturer runs a class, students join with a six-character code, the lecturer assigns Learn courses and watches each student's progress on the roster. Students see only their own progress.",
    section: "Guides",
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
    section: "Guides",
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
    slug: "api-overview",
    title: "API overview",
    summary:
      "The public API (v1) at a glance: authentication, scopes, rate limits, every endpoint by category, and the error shape every answer shares.",
    section: "API Reference",
    icon: "cpu",
    blocks: [
      {
        kind: "prose",
        text: "OmniCiv has a small public API for scripts and other systems: run a computation through the verified engine, or read back the projects and analyses you already saved. Everything is personal — a key sees only your projects — and keys are managed in [Settings](/settings), in the API access card. If you want events pushed to you instead of polling, see [Webhooks](/docs/api-webhooks).",
      },
      { kind: "heading", text: "Authentication" },
      {
        kind: "prose",
        text: "Create a key in Settings → API access, give it a name and the scopes it needs, and send it as `Authorization: Bearer oc_live_…`. The full key is shown **once** — copy it then, because the server stores only its hash and can never show it again. A revoked key answers 401 immediately.",
      },
      {
        kind: "code",
        label: "REQUEST — list modules",
        language: "bash",
        code: `curl https://omniciv-web.onrender.com/api/v1/modules \\
  -H "Authorization: Bearer oc_live_…"`,
      },
      { kind: "heading", text: "Scopes" },
      {
        kind: "list",
        items: [
          "`compute:run` — run a computation through `POST /api/v1/compute/:module`.",
          "`analyses:read` — read a saved analysis through `GET /api/v1/analyses/:id`.",
          "`projects:read` — list your projects through `GET /api/v1/projects`.",
          "`GET /api/v1/modules` needs any valid key and no scope — the module catalog is public information; the key exists so usage is attributable.",
        ],
      },
      {
        kind: "callout",
        tone: "tip",
        title: "Test a key without a tester app",
        text: "After creating a key, the one-time key box in Settings has **Test this key** (reads your projects) and **Test compute** (runs the beam example on this page) — both use only the key on screen and report the result in plain words.",
      },
      {
        kind: "callout",
        tone: "note",
        title: "Browser testers welcome",
        text: "The API answers CORS preflights, so the examples on these pages also work from browser-based testers (Hoppscotch web, ReqBin, API Post web) — paste the example, add your key as the `Authorization` header, and send. The key is still required on every call.",
      },
      { kind: "heading", text: "Endpoints" },
      {
        kind: "table",
        headers: ["Method", "Path", "Description", "Auth"],
        rows: [
          ["GET", "/api/v1/modules", "List every live module: key, version, title, domain.", "Any valid key"],
          ["POST", "/api/v1/compute/:module", "Run one module and get the worked result.", "compute:run"],
          ["GET", "/api/v1/projects", "List the projects you can see.", "projects:read"],
          ["GET", "/api/v1/analyses/:id", "Read one saved analysis with its worked result.", "analyses:read"],
        ],
      },
      {
        kind: "prose",
        text: "Each endpoint has its own page with a copyable request, a real response, and its error cases: [Modules](/docs/api-modules), [Compute](/docs/api-compute), [Projects](/docs/api-projects), [Analyses](/docs/api-analyses).",
      },
      { kind: "heading", text: "Errors" },
      {
        kind: "prose",
        text: "Every error follows the same shape — an `error` object with a `code`, a human-readable `message`, and `details` when there is more to say:",
      },
      {
        kind: "code",
        label: "RESPONSE — error shape",
        language: "json",
        code: `{
  "error": {
    "code": "unauthorized",
    "message": "Invalid API key."
  }
}`,
      },
      {
        kind: "list",
        items: [
          "**401 `unauthorized` — no key:** `Provide an API key as Authorization: Bearer <redacted>… — create one in Settings → API access.`",
          "**401 `unauthorized` — bad key:** `Invalid API key.`",
          "**401 `unauthorized` — revoked key:** `This API key was revoked.`",
          "**403 `forbidden` — wrong scope:** `This API key does not have the {scope} scope. Create a key with that scope in Settings → API access.`",
          "**404 `unknown_module`:** `No live module named \"X\". See GET /api/v1/modules.`",
          "**404 `not_found`:** `No such analysis.` — an analysis in a project you cannot see answers 404, so the id's existence is never leaked.",
          "**429 `rate_limited`:** `Rate limit exceeded (60 requests/minute for this key). Try again in a minute.` — the answer carries a `Retry-After: 60` header.",
          "**503 `compute_unavailable` — engine asleep or unreachable:** `The compute engine couldn't be reached. Try again in a minute.` Wake it first (More → Compute engine → Wake) and retry — never a substituted example.",
          "**422 `validation_error`:** `Provide the engine inputs as an object under \"inputs\".` — the request body has no `inputs` object at all.",
          "**503 `compute_unavailable` — the engine rejected the inputs:** `The engine rejected these inputs. Review the details and try again.` — `details` carries the engine's own messages, e.g. `Input should be a valid number`. Engine validation failures answer 503; only a malformed body answers 422.",
        ],
      },
      {
        kind: "callout",
        tone: "note",
        text: "Keys are limited to **60 requests a minute** each. Every answer carries `X-RateLimit-Remaining` and `X-RateLimit-Reset` headers, so you can see the budget before you hit it.",
      },
      { kind: "heading", text: "What v1 does not do" },
      {
        kind: "prose",
        text: "Keys cannot write: there is no API for creating projects, saving analyses or changing reports — those stay in the app, where the worked calculation is reviewed. Webhooks fire for your own projects only, and a failed delivery is re-sent manually from Settings, never retried automatically.",
      },
    ],
  }),
  defineDoc({
    slug: "api-modules",
    title: "List modules",
    summary:
      "GET /api/v1/modules — every live module with its key, version, title and domain. Any valid key, no scope; the list never includes input schemas.",
    section: "API Reference",
    icon: "cpu",
    blocks: [
      {
        kind: "endpoint",
        method: "GET",
        path: "/api/v1/modules",
        summary: "List every live module: key, version, title and domain.",
        auth: "Any valid key — no scope required.",
      },
      { kind: "heading", text: "Parameters" },
      {
        kind: "table",
        headers: ["Parameter", "Type", "Required", "Description"],
        rows: [
          [
            "`Authorization`",
            "header · string",
            "Yes",
            "Bearer key — any valid key; no scope needed for this endpoint.",
          ],
        ],
      },
      {
        kind: "prose",
        text: "That is the only parameter — no path parameter, query string or body.",
      },
      {
        kind: "prose",
        text: "One call gives you the whole catalog the engine can run right now — the same 31 modules the [Methods catalog](/methods) shows as live. Use a module's `key` as the `:module` in `POST /api/v1/compute/:module`.",
      },
      {
        kind: "code",
        label: "REQUEST",
        language: "bash",
        code: `curl https://omniciv-web.onrender.com/api/v1/modules \\
  -H "Authorization: Bearer oc_live_…"`,
      },
      {
        kind: "code",
        label: "RESPONSE (200) — first three of 31 modules",
        language: "json",
        code: `{
  "modules": [
    {
      "key": "geotech.triaxial",
      "version": "0.2.0",
      "title": "Triaxial shear strength (CU)",
      "domain": "geotechnical"
    },
    {
      "key": "struct.beam_simply_supported",
      "version": "0.3.1",
      "title": "Beam analysis — reactions, SFD & BMD",
      "domain": "structural"
    },
    {
      "key": "geotech.atterberg",
      "version": "0.1.0",
      "title": "Atterberg limits (LL, PL, PI)",
      "domain": "geotechnical"
    }
  ]
}`,
      },
      {
        kind: "callout",
        tone: "warn",
        title: "No input schemas",
        text: "This endpoint returns `key`, `version`, `title` and `domain` only — it does **not** return input schemas. To learn what a module takes, run it once in the site's wizard (which shows every input with its unit) or start from the worked examples in [Compute](/docs/api-compute). There is no schema endpoint.",
      },
      { kind: "heading", text: "Errors" },
      {
        kind: "list",
        items: [
          "**401 `unauthorized`** — missing, bad or revoked key (see [API overview](/docs/api-overview) for the exact messages).",
        ],
      },
      {
        kind: "prose",
        text: "Next: [Compute](/docs/api-compute) — run a module and read the worked result.",
      },
    ],
  }),
  defineDoc({
    slug: "api-compute",
    title: "Run a computation",
    summary:
      "POST /api/v1/compute/:module — run one module through the verified engine and get the worked result: headline results, steps, checks, assumptions and provenance.",
    section: "API Reference",
    icon: "cpu",
    blocks: [
      {
        kind: "endpoint",
        method: "POST",
        path: "/api/v1/compute/:module",
        summary: "Run one module and get the worked result.",
        auth: "compute:run",
      },
      { kind: "heading", text: "Parameters" },
      {
        kind: "table",
        headers: ["Parameter", "Type", "Required", "Description"],
        rows: [
          ["`Authorization`", "header · string", "Yes", "Bearer key with the `compute:run` scope."],
          ["`Content-Type`", "header · string", "Yes", "`application/json` — the body is JSON."],
          [
            "`:module`",
            "path · string",
            "Yes",
            "The module key, e.g. `struct.beam_simply_supported` — the full list is `GET /api/v1/modules`.",
          ],
          [
            "`inputs`",
            "body · object",
            "Yes",
            "The module's canonical inputs. Beam-family modules take `{ value, unit }` pairs; every other module takes plain numbers (see below). A missing `inputs` object answers 422.",
          ],
          [
            "`standard`",
            "body · string",
            "No",
            "The standard citation or edition the run is checked against. Omit it and the module's default applies.",
          ],
        ],
      },
      { kind: "heading", text: "How to shape the inputs" },
      {
        kind: "prose",
        text: "Send the engine's canonical inputs as an object under `\"inputs\"`. The shape of each input depends on the module — there is one rule, and getting it wrong is the most common 503:",
      },
      {
        kind: "list",
        items: [
          "**Beam-family modules take `{ value, unit }` pairs** — e.g. `\"span\": {\"value\": 8, \"unit\": \"m\"}`. The beam, truss and Manning schemas use quantities.",
          "**Every other module takes plain numbers in the stated unit** — e.g. `\"radius\": 300` means 300 m. Where a schema has one, it also takes `length_unit` / `force_unit` as a plain string.",
          "Sending `{ value, unit }` to a module that takes plain numbers answers 503 with `Input should be a valid number` in `details` (see below).",
        ],
      },
      {
        kind: "prose",
        text: "To learn what a module takes, run it once in the site's wizard — it shows every input with its unit — or start from the worked examples below. `GET /api/v1/modules` does not return input schemas.",
      },
      { kind: "heading", text: "Worked example 1 — beam (quantities)" },
      {
        kind: "prose",
        text: "An 8 m simply-supported beam with a 10 kN/m UDL and a 40 kN point load at midspan:",
      },
      {
        kind: "code",
        label: "REQUEST",
        language: "bash",
        code: `curl -X POST https://omniciv-web.onrender.com/api/v1/compute/struct.beam_simply_supported \\
  -H "Authorization: Bearer oc_live_…" \\
  -H "Content-Type: application/json" \\
  -d '{"inputs": {"span": {"value": 8, "unit": "m"}, "udl": {"value": 10, "unit": "kN/m"}, "point_loads": [{"magnitude": {"value": 40, "unit": "kN"}, "position": {"value": 4, "unit": "m"}}], "distributed_loads": [], "applied_moments": []}}'`,
      },
      {
        kind: "code",
        label: "RESPONSE (200) — results, first step, first check, assumptions, provenance",
        language: "json",
        code: `{
  "status": "ok",
  "module_key": "struct.beam_simply_supported",
  "module_version": "0.3.1",
  "engine_version": "0.1.0",
  "input_hash": "sha256:c5953acb168f44a98e24bd3fb9434ccbadeb57b9956ea2171fb7b0d83e808b25",
  "results": [
    { "key": "R_A", "symbol": "R_A", "label": "Left reaction", "value": 60, "unit": "kN", "classification": "result" },
    { "key": "R_B", "symbol": "R_B", "label": "Right reaction", "value": 60, "unit": "kN", "classification": "result" },
    { "key": "M_max", "symbol": "M_max", "label": "Max bending moment", "value": 160, "unit": "kN·m", "classification": "result" },
    { "key": "V_max", "symbol": "V_max", "label": "Max shear force", "value": 60, "unit": "kN", "classification": "result" }
  ],
  "steps": [
    { "label": "Resultant of distributed load 1 (uniform)", "substituted": "R = ½(10 + 10)(8−0) = 80 kN at x̄ = 4 m" }
  ],
  "checks": [
    { "name": "span_positive", "passed": true, "detail": "span L must be > 0" }
  ],
  "assumptions": [
    "statically determinate (simply-supported / overhanging); solved by equilibrium alone",
    "small deflections; prismatic, linear-elastic beam (constant EI)",
    "downward loads +, upward reactions +; sagging moment +ve; deflection δ downward +",
    "applied/reaction couples counterclockwise +; self-weight excluded unless entered"
  ],
  "provenance": {
    "moduleKey": "struct.beam_simply_supported",
    "moduleVersion": "0.3.1",
    "formulaId": "beam_statics",
    "standard": "Static equilibrium (ΣFy = 0, ΣM = 0)"
  }
}`,
      },
      {
        kind: "prose",
        text: "The full response carries 6 worked steps, 7 checks and the 4 assumptions above, in the same shape as the first step and check shown. `input_hash` is a SHA-256 of the canonical inputs — the same inputs always hash the same.",
      },
      { kind: "heading", text: "Worked example 2 — circular curve (plain numbers)" },
      {
        kind: "prose",
        text: "A 60° deflection angle, 300 m radius, PI at 1000 m, 20 m pegs — plain numbers, no `{ value, unit }` pairs:",
      },
      {
        kind: "code",
        label: "REQUEST",
        language: "bash",
        code: `curl -X POST https://omniciv-web.onrender.com/api/v1/compute/svy.circular_curve \\
  -H "Authorization: Bearer oc_live_…" \\
  -H "Content-Type: application/json" \\
  -d '{"inputs": {"deflection_angle": 60, "radius": 300, "pi_station": 1000, "peg_interval": 20}}'`,
      },
      {
        kind: "code",
        label: "RESPONSE (200) — results",
        language: "json",
        code: `{
  "status": "ok",
  "module_key": "svy.circular_curve",
  "module_version": "0.1.0",
  "engine_version": "0.1.0",
  "input_hash": "sha256:3d225f08eab15480bfe81f0950386d19d8bb9a54b5797cb90a59bb1985c51ca6",
  "results": [
    { "key": "tangent", "symbol": "T", "label": "Tangent length", "value": 173.205, "unit": "m" },
    { "key": "curve_length", "symbol": "L", "label": "Arc (curve) length", "value": 314.159, "unit": "m" },
    { "key": "long_chord", "symbol": "C", "label": "Long chord", "value": 300, "unit": "m" },
    { "key": "external", "symbol": "E", "label": "External distance", "value": 46.41, "unit": "m" },
    { "key": "mid_ordinate", "symbol": "M", "label": "Mid ordinate", "value": 40.192, "unit": "m" },
    { "key": "degree_of_curve", "symbol": "D", "label": "Degree of curve", "value": 19.0986, "unit": "°" },
    { "key": "pc_station", "symbol": "PC", "label": "PC station", "value": 826.795, "unit": "m" },
    { "key": "pt_station", "symbol": "PT", "label": "PT station", "value": 1140.954, "unit": "m" }
  ]
}`,
      },
      { kind: "heading", text: "What a wrong input shape looks like" },
      {
        kind: "prose",
        text: "Sending `{ value, unit }` pairs to the circular curve — which takes plain numbers — answers 503, with the engine's messages in `details`:",
      },
      {
        kind: "code",
        label: "RESPONSE (503) — quantities sent to a plain-number module",
        language: "json",
        code: `{
  "error": {
    "code": "compute_unavailable",
    "message": "The engine rejected these inputs. Review the details and try again.",
    "details": "Input should be a valid number; Input should be a valid number; Input should be a valid number; Input should be a valid number"
  }
}`,
      },
      { kind: "heading", text: "Errors" },
      {
        kind: "list",
        items: [
          "**401 `unauthorized`** — missing, bad or revoked key.",
          "**403 `forbidden`** — the key lacks the `compute:run` scope: `This API key does not have the compute:run scope. Create a key with that scope in Settings → API access.`",
          "**404 `unknown_module`** — `No live module named \"X\". See GET /api/v1/modules.`",
          "**422 `validation_error`** — the body has no `inputs` object: `Provide the engine inputs as an object under \"inputs\".`",
          "**503 `compute_unavailable`** — the engine is asleep or unreachable (wake it first: More → Compute engine → Wake), or it rejected the inputs (see above). It never returns a bundled example as if it were a fresh computation.",
        ],
      },
      {
        kind: "prose",
        text: "Next: [Projects](/docs/api-projects) and [Analyses](/docs/api-analyses) — read back what you saved.",
      },
    ],
  }),
  defineDoc({
    slug: "api-projects",
    title: "List projects",
    summary:
      "GET /api/v1/projects — the projects you can see: your own workspace plus projects shared with you by invite. Needs the projects:read scope.",
    section: "API Reference",
    icon: "cpu",
    blocks: [
      {
        kind: "endpoint",
        method: "GET",
        path: "/api/v1/projects",
        summary: "List the projects you can see.",
        auth: "projects:read",
      },
      { kind: "heading", text: "Parameters" },
      {
        kind: "table",
        headers: ["Parameter", "Type", "Required", "Description"],
        rows: [
          [
            "`Authorization`",
            "header · string",
            "Yes",
            "Bearer key with the `projects:read` scope.",
          ],
        ],
      },
      {
        kind: "prose",
        text: "That is the only parameter — no path parameter, query string or body.",
      },
      {
        kind: "code",
        label: "REQUEST",
        language: "bash",
        code: `curl https://omniciv-web.onrender.com/api/v1/projects \\
  -H "Authorization: Bearer oc_live_…"`,
      },
      {
        kind: "code",
        label: "RESPONSE (200) — two of the projects on the key's account",
        language: "json",
        code: `{
  "projects": [
    {
      "id": "7ccd5679-e193-42de-84c7-158818ec2c8f",
      "name": "Testing",
      "slug": "testing",
      "created_at": "2026-10-14T19:57:08.467957+00:00",
      "shared": false
    },
    {
      "id": "1005a0d7-998c-4786-a880-37b800780bf5",
      "name": "Example project — Riverside Bridge",
      "slug": "example-project",
      "created_at": "2026-10-14T19:46:19.186032+00:00",
      "shared": false
    }
  ]
}`,
      },
      { kind: "heading", text: "Errors" },
      {
        kind: "list",
        items: [
          "**401 `unauthorized`** — missing, bad or revoked key.",
          "**403 `forbidden`** — the key lacks the `projects:read` scope: `This API key does not have the projects:read scope. Create a key with that scope in Settings → API access.`",
        ],
      },
      {
        kind: "prose",
        text: "Next: [Analyses](/docs/api-analyses) — read one saved analysis.",
      },
    ],
  }),
  defineDoc({
    slug: "api-analyses",
    title: "Read an analysis",
    summary:
      "GET /api/v1/analyses/:id — one saved analysis with its worked result, input payload and provenance. Needs the analyses:read scope.",
    section: "API Reference",
    icon: "cpu",
    blocks: [
      {
        kind: "endpoint",
        method: "GET",
        path: "/api/v1/analyses/:id",
        summary: "Read one saved analysis with its worked result.",
        auth: "analyses:read",
      },
      { kind: "heading", text: "Parameters" },
      {
        kind: "table",
        headers: ["Parameter", "Type", "Required", "Description"],
        rows: [
          [
            "`:id`",
            "path · string",
            "Yes",
            "The analysis UUID — the `id` in a response, not the slug.",
          ],
          ["`Authorization`", "header · string", "Yes", "Bearer key with the `analyses:read` scope."],
        ],
      },
      {
        kind: "prose",
        text: "The `:id` is the analysis UUID (the `id` in the response, not the slug). The answer carries the saved inputs and the full worked calculation — the same shape as a live [Compute](/docs/api-compute) response.",
      },
      {
        kind: "code",
        label: "REQUEST",
        language: "bash",
        code: `curl https://omniciv-web.onrender.com/api/v1/analyses/f0375713-2020-4b51-8051-1a06843967d2 \\
  -H "Authorization: Bearer oc_live_…"`,
      },
      {
        kind: "code",
        label: "RESPONSE (200) — trimmed: result carries the full worked calculation",
        language: "json",
        code: `{
  "id": "f0375713-2020-4b51-8051-1a06843967d2",
  "slug": "testing-beam-20749b92e2",
  "method_key": "struct.beam_simply_supported",
  "status": "complete",
  "created_at": "2026-12-01T12:48:39.014292+00:00",
  "project": {
    "id": "7ccd5679-e193-42de-84c7-158818ec2c8f",
    "name": "Testing",
    "slug": "testing"
  },
  "input_payload": {
    "udl": { "unit": "kN/m", "value": 12 },
    "span": { "unit": "m", "value": 8 },
    "supports": [
      { "kind": "pin", "position": { "unit": "m", "value": 0 } },
      { "kind": "roller", "position": { "unit": "m", "value": 8 } }
    ],
    "point_loads": [],
    "applied_moments": [],
    "distributed_loads": []
  },
  "result": {
    "status": "ok",
    "results": [
      { "key": "R_A", "symbol": "R_A", "label": "Left reaction", "value": 48, "unit": "kN" },
      { "key": "R_B", "symbol": "R_B", "label": "Right reaction", "value": 48, "unit": "kN" }
    ]
  }
}`,
      },
      {
        kind: "prose",
        text: "`result` in full holds the headline results, worked steps, checks, assumptions and provenance — and the plot data for the diagrams. It can be large; the two reactions above are the first entries.",
      },
      { kind: "heading", text: "Errors" },
      {
        kind: "list",
        items: [
          "**401 `unauthorized`** — missing, bad or revoked key.",
          "**403 `forbidden`** — the key lacks the `analyses:read` scope.",
          "**404 `not_found`** — `No such analysis.` An analysis in a project you cannot see answers 404 — the id's existence is never leaked to a key that cannot see it.",
        ],
      },
      {
        kind: "prose",
        text: "Next: [Webhooks](/docs/api-webhooks) — hear about events instead of polling.",
      },
    ],
  }),
  defineDoc({
    slug: "api-webhooks",
    title: "Webhooks",
    summary:
      "Outbound events from your projects — signed HMAC-SHA256 deliveries to your own URL, so your system hears about things instead of polling.",
    section: "API Reference",
    icon: "cpu",
    blocks: [
      {
        kind: "prose",
        text: "Webhooks push events out of OmniCiv to a URL you control — when an analysis is saved, a report changes status, or someone joins a project. Add an endpoint URL in Settings → API access and pick the events it receives. An endpoint belongs to you and fires for your own projects only.",
      },
      { kind: "heading", text: "Events" },
      {
        kind: "list",
        items: [
          "`analysis.completed` — an analysis was saved.",
          "`report.status_changed` — a report moved draft → in review → approved.",
          "`project.member_added` — someone accepted an invite.",
        ],
      },
      { kind: "heading", text: "Payload" },
      {
        kind: "prose",
        text: "OmniCiv posts `{ event, delivered_at, data }` — `data` carries the ids, slugs and a real link into the app:",
      },
      {
        kind: "code",
        label: "PAYLOAD — shape",
        language: "json",
        code: `{
  "event": "report.status_changed",
  "delivered_at": "2026-12-01T12:00:00.000Z",
  "data": {
    "report_slug": "verify-2026-12-01-report",
    "project_slug": "testing",
    "title": "Verify 2026-12-01 report",
    "from_status": "in_review",
    "to_status": "approved",
    "url": "https://omniciv-web.onrender.com/projects/testing/reports/verify-2026-12-01-report"
  }
}`,
      },
      { kind: "heading", text: "Delivery headers" },
      {
        kind: "table",
        headers: ["Parameter", "Type", "Required", "Description"],
        rows: [
          ["`X-OmniCiv-Event`", "header · string", "Yes", "The event name, e.g. `report.status_changed`."],
          [
            "`X-OmniCiv-Timestamp`",
            "header · string",
            "Yes",
            "Unix seconds when the delivery was sent — reject timestamps older than 5 minutes as possible replays.",
          ],
          [
            "`X-OmniCiv-Signature`",
            "header · string",
            "Yes",
            "`v1=<hex>` — HMAC-SHA256 over `<timestamp>.<body>` with the endpoint's secret.",
          ],
        ],
      },
      { kind: "heading", text: "Payload fields" },
      {
        kind: "table",
        headers: ["Parameter", "Type", "Required", "Description"],
        rows: [
          [
            "`event`",
            "string",
            "Yes",
            "The event name — one of `analysis.completed`, `report.status_changed`, `project.member_added`.",
          ],
          ["`delivered_at`", "string", "Yes", "ISO timestamp of the delivery."],
          [
            "`data`",
            "object",
            "Yes",
            "The event's data — fields depend on the event (below). Always carries the slugs and a real `url` into the app.",
          ],
        ],
      },
      { kind: "heading", text: "data fields by event" },
      {
        kind: "table",
        headers: ["Event", "data carries"],
        rows: [
          [
            "`analysis.completed`",
            "`analysis_slug`, `project_slug`, `module_key`, `title`, `input_hash`, `engine_version`, `url`",
          ],
          [
            "`report.status_changed`",
            "`report_slug`, `project_slug`, `title`, `from_status`, `to_status`, `url`",
          ],
          ["`project.member_added`", "`project_slug`, `user_id`, `role`, `url`"],
        ],
      },
      { kind: "heading", text: "Verifying the signature" },
      {
        kind: "prose",
        text: "Every delivery is signed HMAC-SHA256 over `<unix-timestamp>.<body>` with the endpoint's secret, sent as `X-OmniCiv-Signature: v1=<hex>` alongside `X-OmniCiv-Event` and `X-OmniCiv-Timestamp`. Recompute the signature and compare it in constant time; reject timestamps older than 5 minutes as possible replays. The secret is shown once at creation — keep it like a password.",
      },
      {
        kind: "code",
        label: "VERIFY — Node.js",
        language: "js",
        code: `import crypto from "node:crypto";

function verify(secret, timestamp, body, signature) {
  if (Math.abs(Date.now() / 1000 - Number(timestamp)) > 300) return false;
  const expected =
    "v1=" +
    crypto.createHmac("sha256", secret).update(timestamp + "." + body).digest("hex");
  return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signature));
}`,
      },
      { kind: "heading", text: "Delivery & retries" },
      {
        kind: "prose",
        text: "Delivery is best-effort: the action that triggers an event never waits on your server, and a failed attempt never fails the save. Your endpoint must answer 2xx within 5 seconds, or the attempt is marked failed.",
      },
      {
        kind: "callout",
        tone: "note",
        text: "Every attempt is logged in Settings with its HTTP status, so a dead endpoint is visible — and a failed delivery can be re-sent from there. Pausing an endpoint stops new deliveries without deleting the subscription. There is no automatic retry beyond the manual re-send.",
      },
      {
        kind: "prose",
        text: "New to the API? Start at the [API overview](/docs/api-overview).",
      },
    ],
  }),

  defineDoc({
    slug: "faq",
    title: "Frequently asked questions",
    summary:
      "Short answers to the questions people ask most — what OmniCiv is, what it costs, how to run, save, share and verify a calculation, and where to get help.",
    section: "Support",
    icon: "chat",
    blocks: [
      {
        kind: "prose",
        text: "Short answers, each linking to the full guide where one exists. If your question isn't here, write to kamarudeen@codeflowx.dev.",
      },
      { kind: "heading", text: "What OmniCiv is" },
      {
        kind: "faq",
        items: [
          {
            q: "What is OmniCiv, and what makes it verifiable?",
            a: "OmniCiv is a civil-engineering workspace where deterministic code does the math — never a language model — and every result shows its formula, substituted values, units and cited standard, so you can re-derive it by hand. See [What is OmniCiv?](/docs/what-is-omniciv) and [How verification works](/docs/how-verification-works).",
          },
          {
            q: "Is OmniCiv free? What costs anything?",
            a: "Yes — everything on OmniCiv is free to use, nothing is paywalled. The only money involved is voluntary: donations pay for always-on hosting ($21 a month keeps all three services awake). See [Supporting OmniCiv](/docs/donate).",
          },
        ],
      },
      { kind: "heading", text: "Running a calculation" },
      {
        kind: "faq",
        items: [
          {
            q: "How do I run a calculation?",
            a: "Pick a method in [New analysis](/analyses/new), enter your inputs and run — the engine returns the worked result with its citation. You can also try one without an account on the [Try it](/try) page, or talk it through in [Chat](/chat). See [Projects, analyses & reports](/docs/projects-analyses-reports).",
          },
          {
            q: "What are the 2D and 3D views?",
            a: "On analyses whose diagrams support them, the result page offers 2D and 3D views of the structure or geometry — the same numbers, drawn so you can check the shape, supports and load paths at a glance. They are views of the verified result, never a separate calculation.",
          },
        ],
      },
      { kind: "heading", text: "Saving, sharing, verifying" },
      {
        kind: "faq",
        items: [
          {
            q: "How do I save, share and verify a result?",
            a: "Save an analysis into a project; compile a report from the project's analyses and export it (PDF, Excel, Word) or share it with a read-only link. Anyone with the link can press Verify to re-run the report's sections against the engine and see whether the stored numbers still match. See [Projects, analyses & reports](/docs/projects-analyses-reports).",
          },
        ],
      },
      { kind: "heading", text: "Classes" },
      {
        kind: "faq",
        items: [
          {
            q: "How do Classes work?",
            a: "A lecturer creates a class and shares its six-character join code; students join with the code and give their full name and matric number. The lecturer assigns Learn courses and watches progress on the roster; students see only their own progress. See [Classes](/docs/classes).",
          },
        ],
      },
      { kind: "heading", text: "Learn mode" },
      {
        kind: "faq",
        items: [
          {
            q: "How do points, streaks, badges and certificates work in Learn?",
            a: "Points come from checkpoints, lessons and tests (best attempt only, never double-counted); a streak counts learning on consecutive days; badges mark milestones. Certificates come last and only for a passed course — they record the accomplishment and carry no accreditation. See [Learn mode](/docs/learn-and-knowledge).",
          },
        ],
      },
      { kind: "heading", text: "Donations" },
      {
        kind: "faq",
        items: [
          {
            q: "How do donations work, and can I give crypto?",
            a: "Donations are coming soon — the donate page shows the $21-a-month hosting goal and what the money goes to, and the Give button appears once the payment link is connected. Crypto (EVM chains and Solana) will be accepted too, with the addresses shown on the page. See [Supporting OmniCiv](/docs/donate).",
          },
        ],
      },
      { kind: "heading", text: "API & webhooks" },
      {
        kind: "faq",
        items: [
          {
            q: "Can I use OmniCiv from my own scripts?",
            a: "Yes — the public API (v1) runs computations and reads your projects and analyses with a personal key from Settings → API access. Webhooks push events to your URL instead. Start at the [API overview](/docs/api-overview).",
          },
        ],
      },
      { kind: "heading", text: "Account" },
      {
        kind: "faq",
        items: [
          {
            q: "How does signup work, and what is the code?",
            a: "Sign up with your email and password and we email you an 8-digit confirmation code (from noreply@send.codeflowx.dev — check spam). Enter the code on the sign-in page to confirm your account. See [Accounts, privacy & your data](/docs/accounts-and-data).",
          },
          {
            q: "How do I reset my password?",
            a: "Use \"Forgot your password?\" on the sign-in page. We email you a reset link; clicking it signs you in so you can choose a new password.",
          },
          {
            q: "Can I delete my data?",
            a: "Yes. You can delete individual analyses, stages, and entire projects from within the app. Deletions are explicit and confirmed — OmniCiv never removes your work on its own.",
          },
          {
            q: "Who can see my work?",
            a: "Only your workspace, unless you create a share link for a specific report. Share links are unguessable and not indexed by search engines. See [Accounts, privacy & your data](/docs/accounts-and-data).",
          },
        ],
      },
      { kind: "heading", text: "Getting help" },
      {
        kind: "faq",
        items: [
          {
            q: "Where do I get help?",
            a: "Write to kamarudeen@codeflowx.dev — or start with the [Documentation](/docs) index, which links every guide.",
          },
        ],
      },
      {
        kind: "callout",
        tone: "note",
        title: "Need more help?",
        text: "Write to kamarudeen@codeflowx.dev with what you were trying to do and what you saw. The more specific you are — which page, which method, which inputs — the faster the answer.",
      },
    ],
  }),
  defineDoc({
    slug: "accounts-and-data",
    title: "Accounts, privacy & your data",
    summary:
      "How accounts work, what OmniCiv stores, how your data is isolated to your workspace, and where to find the terms and privacy policy.",
    section: "Support",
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
  return DOC_GROUPS.map((g) => g.name).filter((name) => DOCS.some((d) => d.section === name));
}

/** Docs grouped in sidebar order: [{ group, docs }] — the sidebar + index read this. */
export function docGroups(): { group: (typeof DOC_GROUPS)[number]; docs: Doc[] }[] {
  return DOC_GROUPS.map((group) => ({
    group,
    docs: DOCS.filter((d) => d.section === group.name),
  })).filter((g) => g.docs.length > 0);
}

/** Previous/next in DOCS order — for footer navigation on a doc page. */
export function docNeighbors(slug: string): { prev?: Doc; next?: Doc } {
  const i = DOCS.findIndex((d) => d.slug === slug);
  if (i === -1) return {};
  return { prev: i > 0 ? DOCS[i - 1] : undefined, next: i < DOCS.length - 1 ? DOCS[i + 1] : undefined };
}
