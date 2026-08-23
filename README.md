# OmniCiv

**The verifiable civil-engineering platform — AI orchestrates, math stays deterministic, every number is traceable to a code.**

OmniCiv turns raw lab data, design inputs, and engineering questions into **cited, reproducible reports and lessons**. A large language model plans and narrates, but it *never* does the arithmetic. All calculations run in a sandboxed, unit-aware Python engine; all formulas are retrieved from digitized engineering standards; and every result carries a provenance trail linking it back to the exact input, equation, and clause it came from.

> **Core directive:** LLMs hallucinate math. So the model orchestrates deterministic scripts and synthesizes narrative — it does not compute, derive, or plot numbers itself.

---

## Two modes, one engine

| Mode | For | What it does |
|------|-----|--------------|
| **Practice** | Practicing engineers, technicians, firms | Automate lab reports, structural/hydraulic/geotech calcs, BOQs — with review, sign-off, and audit trails. |
| **Learn** | Students, educators, early-career engineers | Interactive worked examples that run on the *same* verified compute engine, linking concept → formula → code clause → live result. |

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

## Documentation

| Doc | Purpose |
|-----|---------|
| [docs/PROJECT_BRIEF.md](docs/PROJECT_BRIEF.md) | Vision, audience, product pillars, feature catalog, business model |
| [docs/UI_DESIGN.md](docs/UI_DESIGN.md) | Design system, responsive strategy, screens, components, accessibility |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | System architecture, data flow, tech stack, deployment |
| [docs/DATA_MODEL.md](docs/DATA_MODEL.md) | Database schema (Postgres + pgvector), entities, relationships |
| [docs/API_SPEC.md](docs/API_SPEC.md) | REST/RPC contracts between web, orchestrator, and compute |
| [docs/COMPUTE_MODULES.md](docs/COMPUTE_MODULES.md) | Catalog of deterministic calculation modules per domain |
| [docs/KNOWLEDGE_BASE.md](docs/KNOWLEDGE_BASE.md) | How the multi-standard RAG archive is structured and cited |
| [docs/GUARDRAILS.md](docs/GUARDRAILS.md) | Zero-hallucination rules, academic tone, traceability constraints |
| [docs/ROADMAP.md](docs/ROADMAP.md) | Phased delivery plan and milestones |
| [docs/GLOSSARY.md](docs/GLOSSARY.md) | Shared terminology |

---

## Status

🟡 **Foundation / scaffolding.** This repository currently contains the project brief, UI design, architecture docs, and a full folder tree with stub files. See [docs/ROADMAP.md](docs/ROADMAP.md) for what comes next.

## Tech stack (summary)

- **Frontend:** Next.js (App Router), TypeScript, Tailwind CSS, shadcn/ui, TanStack Query, PWA
- **Compute:** Python, FastAPI, NumPy, SciPy, Pandas, SymPy, `pint`, Matplotlib, WNTR/EPANET
- **Orchestration:** LLM via OpenRouter, RAG over pgvector, n8n webhooks
- **Data:** Supabase (PostgreSQL + pgvector + Auth + Storage + Realtime)
- **Infra:** Docker / docker-compose (dev), Vercel + container host + Supabase (prod)

## License

See [LICENSE](LICENSE).
