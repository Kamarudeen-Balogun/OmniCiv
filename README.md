# OmniCiv

**The verifiable civil-engineering platform — AI orchestrates, math stays deterministic, every number is traceable to a code.**

OmniCiv turns raw lab data, design inputs, and engineering questions into **cited, reproducible reports and lessons**. A large language model plans and narrates, but it *never* does the arithmetic. All calculations run in a sandboxed, unit-aware Python engine; all formulas are retrieved from digitized engineering standards; and every result carries a provenance trail linking it back to the exact input, equation, and clause it came from.

> **Core directive:** LLMs hallucinate math. So the model orchestrates deterministic scripts and synthesizes narrative — it does not compute, derive, or plot numbers itself.

---

## Two modes, one engine

| Mode               | For                                         | What it does                                                                                                                            |
| ------------------ | ------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| **Practice** | Practicing engineers, technicians, firms    | Automate lab reports, structural/hydraulic/geotech calcs, BOQs — with review, sign-off, and audit trails.                              |
| **Learn**    | Students, educators, early-career engineers | Interactive worked examples that run on the *same* verified compute engine, linking concept → formula → code clause → live result. |

Both modes are powered by the same **Verifiable Compute Engine** and the same **Knowledge Archive**, so what you learn is exactly how the professional tool works.

---

## Why it's different

- **Zero-hallucination math.** Numbers come from deterministic Python (NumPy / SciPy / Pandas / SymPy), never from the LLM.
- **Unit-safe by construction.** Every quantity carries units (via `pint`); dimensionally invalid operations fail loudly.
- **Traceable to the clause.** Click any number to see the input data, the formula, the standard, and the clause/page it came from.
- **Reproducible forever.** Pinned script version + input hash → identical output, every time.
- **Multi-standard, cleanly divided.** Eurocode, BS, ACI, ASTM, AASHTO, IS, and local/African standards — organized by *standard × domain*, never mixed.
- **Mobile and desktop first.** A responsive, accessible UI that works on a phone at a site visit and a workstation in the office.

---

## Repository layout

```
OmniCiv/
├── docs/            # Project brief, UI design, architecture, data model, API, roadmap
├── apps/web/        # Next.js + Tailwind frontend (Practice + Learn)
├── services/
│   ├── compute/     # Python FastAPI deterministic compute engine (the "zero-hallucination zone")
│   └── orchestrator/# LLM + RAG orchestration, agent prompts, guardrails
├── packages/        # Shared types / contracts across apps & services
├── supabase/        # Postgres + pgvector schema, migrations, seed
├── knowledge/       # Source standards & machine-readable formula registry (pre-ingestion)
├── n8n/             # Ingestion & automation workflows
└── infra/           # Docker, compose, scripts
```

See **[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)** for the full picture.

---

## Quick start

Two processes: the **Python compute engine** (`:8000`) and the **Next.js web
app** (`:3000`). Run both in development.

```bash
# 0. Prerequisites: Node >=20, pnpm 9, Python >=3.11

# 1. Install JS deps + Python deps
pnpm install
python -m pip install -r services/compute/requirements.txt

# 2. Configure the web app's env (git-ignored; fill in your Supabase keys)
cp apps/web/.env.local.example apps/web/.env.local

# 3. Run — in two terminals
pnpm compute:dev     # compute engine  → http://localhost:8000
pnpm dev             # web app         → http://localhost:3000
```

Then open [http://localhost:3000](http://localhost:3000). With the engine down the app still runs;
analyses show an honest *"didn't run"* state (never a fake number) until you
start it.

➡️ **[COMMANDS.md](COMMANDS.md)** — the complete command reference: setup, dev,
tests, a full-stack **smoke test**, build/typecheck/lint, database & catalog
re-seed, Docker, and every HTTP endpoint. (Windows/PowerShell notes included.)

Verify the engine any time:

```bash
# 850 tests across the 59 live modules
python -m pytest services/compute/tests -q
```

---

## Documentation

| Doc                                               | Purpose                                                                |
| ------------------------------------------------- | ---------------------------------------------------------------------- |
| [docs/PROJECT_BRIEF.md](docs/PROJECT_BRIEF.md)     | Vision, audience, product pillars, feature catalog, business model     |
| [docs/UI_DESIGN.md](docs/UI_DESIGN.md)             | Design system, responsive strategy, screens, components, accessibility |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)       | System architecture, data flow, tech stack, deployment                 |
| [docs/DATA_MODEL.md](docs/DATA_MODEL.md)           | Database schema (Postgres + pgvector), entities, relationships         |
| [docs/API_SPEC.md](docs/API_SPEC.md)               | REST/RPC contracts between web, orchestrator, and compute              |
| [docs/COMPUTE_MODULES.md](docs/COMPUTE_MODULES.md) | Catalog of deterministic calculation modules per domain                |
| [docs/KNOWLEDGE_BASE.md](docs/KNOWLEDGE_BASE.md)   | How the multi-standard RAG archive is structured and cited             |
| [docs/GUARDRAILS.md](docs/GUARDRAILS.md)           | Zero-hallucination rules, academic tone, traceability constraints      |
| [docs/ROADMAP.md](docs/ROADMAP.md)                 | Phased delivery plan and milestones                                    |
| [docs/GLOSSARY.md](docs/GLOSSARY.md)               | Shared terminology                                                     |

---

## Status

🟢 **Working platform.** Both **Practice** and **Learn** run on the live engine today:

- **57 deterministic compute modules live across 9 domains** —
  *geotechnical* (12: triaxial CU, Atterberg limits, Proctor compaction,
  particle-size, direct shear, bearing capacity, lateral earth pressure,
  slope stability, consolidation, pile capacity, phase relationships,
  pile group), *structural* (18: simply-supported beam, axial/bending/
  shear stress, torsion, RC beam flexure, RC beam shear, RC column,
  RC section, column buckling, load combinations, pad footing, RC slab,
  steel beam, steel tension, steel bolted connection, truss, planar
  frame by direct stiffness), *hydraulics* (9: Manning open-channel,
  hydraulic jump, pipe flow, rational runoff, unit hydrograph, flood
  frequency, infiltration, hydrostatic pressure, venturi meter),
  *materials* (2: concrete strength, flexural strength),
  *environmental* (4: DO sag, sedimentation, water filtration, water
  disinfection), *surveying* (3: traverse adjustment, levelling,
  circular curve), *transportation* (5: pavement traffic, flexible
  pavement, rigid pavement, vertical curve, horizontal curve),
  *mathematics* (3: beam calculus, linear system 2×2, beam ODE), and
  *general* (1: author-defined custom formula) —
  each backed by **golden tests** (808 passing) against textbook / standard
  worked examples. See [docs/COMPUTE_MODULES.md](docs/COMPUTE_MODULES.md)
  for the full registry.
- **136-method catalog** (58 live; the rest scoped as *planned*),
  browsable across the 8 catalog domains, with a `⌘K` command palette. New users pick
  a practice category at join (Nigeria & West Africa, Europe & Commonwealth,
  or United States) and the catalog puts their pack first; a first-run
  checklist on the dashboard assigns the doing — run an analysis, save a
  project, start a lesson — and ticks itself off from saved data.
- **Every number shows its work** — results carry a Worked Calculation `steps[]`
  trace and provenance (input hash · module@version · standard citation).
- **Reports** compiled from any/all analyses, exportable to **branded PDF,
  Excel (.xlsx) and Word**. The PDF is a proper branded document (cover,
  styled tables, worked calculation, recorded sign-off, verification link);
  the spreadsheet re-runs the analysis's stored inputs in the engine, so it
  always carries the real numbers with their formulas. A report can also
  carry a **Bill of Quantities**: lines priced from engine results of the
  project's saved analyses (quantities re-read live, amounts quantity ×
  rate, total re-summed), rates entered by the author — no price database —
  and cheaper options only from what-if variants the engine re-verified.
- **OmniCiv Guides** — an in-app textbook (Knowledge tab).
- **Live data** on Supabase (Postgres, **87 migrations**) with **auth on**
  (email + password) and row-level security across all tables.
- **Collaboration** — per-project invites (email link, 7 days) with viewer /
  editor roles, managed from the People section on each project page;
  comments on analyses and reports; the report sign-off flow gates review
  and approval so the creator can never approve their own report (solo
  projects excepted).
- **Notifications** — an in-app inbox (bell) for review requests, approvals,
  send-backs, comments and mentions, with email via Resend and per-kind
  preferences in Settings.
- **Offline / field mode** — a Workbox service worker caches the app shell,
  static assets and pages already visited, so the app opens with no signal;
  saved results you've viewed are cached read-only on the device, and from
  the wizard's Run step you can queue a run while offline — it computes
  through the engine and saves when you're back online. See
  **Offline & field queue** in the More menu.
- **Try it on the landing page** — a visitor can run one real beam
  calculation without an account (prefilled with the verified worked
  example), see the engine's result with the full worked calculation, and
  get a sign-up prompt after the run. Nothing is saved.
- **Solve from a photo** — snap a question on your phone (or upload a
  screenshot); a vision model extracts the method and the numbers, you
  check and edit everything, and the engine solves it with the full worked
  calculation. The photo is never stored; only confirmed parameters are
  saved. Six calculations in v1: beam, RC beam in flexure, Manning channel,
  circular curve, hydraulic jump, DO sag.
- **Describe a problem (method picker)** — describe a real-life problem in
  plain words ("size a beam for a 6 m span carrying a wall"); the
  orchestrator picks the right calculation from the same six, takes the
  numbers you already gave, and asks for the rest one question at a time.
  It never guesses a missing parameter — it asks. A problem that matches no
  calculation is declined honestly. The completed inputs are reviewed and
  edited, then solved by the engine on the normal path.
- **Chat with OmniCiv** (`/chat`) — the orchestrator front door: one
  conversation where describing a problem, snapping a photo, answering the
  questions, checking the inputs and getting the solved result are turns in
  the same thread, with results rendered inline as cards (headline numbers,
  worked steps, diagrams). Follow-ups are just more turns after a result —
  "why is the moment so high?", "what if the span were 8 m?" — answered
  from the stored trace, or by re-running the engine with one input changed
  and narrating the comparison; anything the engine cannot answer is
  declined, never guessed. The thread lives in the browser only; saving a
  result or a variation makes it durable. The photo and method-picker pages
  keep working as the same flows outside the thread. The chat also answers
  questions about the standards ("Ask about a standard" — retrieval over
  the reference library, answered in-thread with citations, declined
  honestly when the library does not cover the question).

The **AI orchestrator** is wired: `services/orchestrator` narrates engine
results in plain language on the saved-analysis page ("Explained in plain
language"), explains a whole compiled report for a non-engineer client in
the `/chat` thread ("Explain a report in plain language" — one narration
over every section's stored result, guarded against all of them at once,
review status stated exactly as the report holds it), answers questions
about the standards in the thread from the reference library (LangChain
retrieval over Supabase pgvector, citations in code, declines when the
library does not cover the question), and powers the `/chat`
front door plus conversational follow-ups on a result. It never computes — every number comes
from the engine and is checked by a number guard; the language model only
writes the words, through the fallback chain Groq → Gemini → OpenRouter →
NVIDIA → Z.ai. With no provider key set it still answers, with a plain
template built purely from engine data. The orchestrator is a third Render
free-tier service, so it sleeps when idle — the narration card wakes it with
the same countdown + auto-retry behaviour as the compute engine, and never
shows a stale or template narrative while it wakes. See [docs/ROADMAP.md](docs/ROADMAP.md) and
[docs/LIVE-DATA-ROADMAP.md](docs/LIVE-DATA-ROADMAP.md).

## Tech stack (summary)

- **Frontend:** Next.js (App Router), TypeScript, Tailwind CSS, shadcn/ui, TanStack Query, PWA
- **Compute:** Python, FastAPI, NumPy, SciPy, Pandas, SymPy, `pint`, Matplotlib, WNTR/EPANET
- **Orchestration:** LLM narration via Groq → Gemini → OpenRouter → NVIDIA → Z.ai
  (fallback chain), RAG over pgvector, n8n webhooks
- **Data:** Supabase (PostgreSQL + pgvector + Auth + Storage + Realtime)
- **Infra:** Docker / docker-compose (dev), Vercel + container host + Supabase (prod)

## License

See [LICENSE](LICENSE).
