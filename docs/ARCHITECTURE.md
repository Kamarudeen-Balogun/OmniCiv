# OmniCiv — System Architecture

**Version:** 0.1 (Foundation)
**Last updated:** 2026-08-23

This document supersedes and expands the seed specs (`agent_architecture_rules.md`, `omniciv-agent-instructions.md`), which now live as orchestrator system prompts under `services/orchestrator/prompts/`.

---

## 1. Architectural thesis

> **Separate generative text from mathematical computation.** The LLM orchestrates and narrates; deterministic Python computes; RAG cites; a provenance layer ties it together.

Everything below serves that thesis. The one inviolable rule: **no engineering number is ever produced by the LLM.**

## 2. High-level diagram

```
                         ┌──────────────────────────────────────────┐
                         │                CLIENTS                    │
                         │  Web (Next.js PWA)  ·  Mobile browser     │
                         │  Practice mode      ·  Learn mode         │
                         └───────────────┬──────────────────────────┘
                                         │ HTTPS / JSON
                         ┌───────────────▼──────────────────────────┐
                         │            API GATEWAY / BFF              │
                         │  Next.js route handlers (auth, RBAC,      │
                         │  rate-limit, request shaping)             │
                         └───┬───────────────┬───────────────┬──────┘
                             │               │               │
             ┌───────────────▼──┐   ┌────────▼────────┐  ┌───▼──────────────┐
             │  ORCHESTRATOR    │   │  KNOWLEDGE /    │  │   SUPABASE       │
             │  (LLM + agent)   │   │  RAG SERVICE    │  │  Postgres +      │
             │  plans, selects, │   │  standard×domain│  │  pgvector, Auth, │
             │  narrates —      │   │  citation-first │  │  Storage, RT     │
             │  NEVER computes  │   │  retrieval      │  └──────────────────┘
             └───────┬──────────┘   └────────┬────────┘
                     │ "run this method       │ formulas + citations
                     │  with these inputs"     │
             ┌───────▼─────────────────────────▼──────────────────────┐
             │            VERIFIABLE COMPUTE ENGINE                    │
             │   (sandboxed Python · the zero-hallucination zone)      │
             │   FastAPI · NumPy/SciPy/Pandas/SymPy · pint · Matplotlib│
             │   Pydantic input validation · physical sanity checks    │
             │   → structured JSON results + plots + provenance record │
             └──────────────────────┬──────────────────────────────────┘
                                    │
                     ┌──────────────▼───────────────┐
                     │   INGESTION / AUTOMATION      │
                     │   n8n webhooks (lab           │
                     │   instruments, batch imports) │
                     └───────────────────────────────┘
```

## 3. Components

### 3.1 Clients (`apps/web`)
Next.js (App Router) + Tailwind PWA serving both Practice and Learn. Talks only to the API Gateway. Renders results, plots, provenance, reports, and lessons. Offline-capable core calcs via Pyodide (Pillar 9).

### 3.2 API Gateway / BFF
Next.js route handlers (or a thin FastAPI edge). Responsibilities: authentication (Supabase Auth/JWT), role-based access, rate limiting, request validation, and fan-out to Orchestrator / RAG / Compute. **Never** contains engineering math.

### 3.3 Orchestrator (`services/orchestrator`)
The LLM-driven agent (via OpenRouter). Given a user goal, it:
1. Classifies domain + test/method.
2. Queries the RAG service for the exact formula, coefficients, and citation.
3. Selects the matching compute module + builds a validated input payload.
4. Calls the Compute Engine (does **not** compute itself).
5. Synthesizes the narrative from the returned JSON + citations, under the guardrails.

Its system prompts are the (expanded) seed specs. See [GUARDRAILS.md](GUARDRAILS.md).

### 3.4 Knowledge / RAG service
Retrieval over `pgvector`. Content is **divided by standard family × domain** (see [KNOWLEDGE_BASE.md](KNOWLEDGE_BASE.md)). Returns clause + page + formula + the id of the compute function that implements it (the **Formula Registry** link). Citation-first: retrieval happens *before* compute.

### 3.5 Verifiable Compute Engine (`services/compute`)
A FastAPI service exposing one endpoint per registered method. Every method:
- Validates inputs with a **Pydantic** schema (units required).
- Runs deterministic Python in a **sandbox** (isolated container, no network, resource + time limits, allow-listed libs).
- Uses **`pint`** so units are explicit and dimensional errors fail loudly.
- Runs **physical sanity checks** (e.g., no negative mass, σ₁ ≥ σ₃, 0 ≤ φ' < 90°).
- Emits **structured JSON** + generated **plots** (PNG/SVG) + a **provenance record** (inputs hash, formula id, script version, standard citation) + a **Worked Calculation** step trace (formula → substituted values → intermediate steps → result) so every value is viewable and cross-checkable by hand.
- Is **reproducible**: same script version + same input hash ⇒ identical output.

### 3.6 Data & orchestration store (Supabase)
PostgreSQL for app data, `pgvector` for embeddings, Auth for users/roles, Storage for uploads/plots/reports, Realtime for live compute/review updates. See [DATA_MODEL.md](DATA_MODEL.md).

### 3.7 Ingestion / automation (`n8n`)
Webhooks receive raw CSV/XLSX from lab instruments or batch jobs, validate against schemas, and enqueue analyses. Also handles scheduled imports and notifications.

## 4. Core data flow (a triaxial example)

```
1. INGEST   User uploads triaxial CSV (or instrument webhook fires).
2. VALIDATE Pydantic schema checks columns, ranges, units → reject with clear errors if bad.
3. RETRIEVE Orchestrator asks RAG: "triaxial shear, BS 1377-8" → formula τ=c'+σ'tanφ', clause, module id.
4. COMPUTE  Compute Engine runs geotechnical/triaxial @ vX.Y with validated inputs (unit-safe).
5. VERIFY   Sanity checks (σ1≥σ3, 0≤φ'<90°). Anomalies flagged, not silently passed.
6. RESULTS  JSON {phi', c', envelope points} + Mohr-circle plot + step-by-step Worked Calculation + provenance record → stored.
7. DRAFT    Orchestrator writes narrative from JSON + citation (no invented numbers).
8. PUBLISH  Report Studio renders cited PDF/DOCX with appended audit trail.
```

## 5. Tech stack

| Layer | Choice | Notes |
|-------|--------|-------|
| Frontend | Next.js (App Router), TypeScript, Tailwind, shadcn/ui, TanStack Query, Zustand | PWA, mobile-first |
| Charts | Recharts / visx (UI), Matplotlib (server-generated report plots) | Interactive vs. print |
| Math render | KaTeX | Formula display only (not computation) |
| Gateway | Next.js route handlers | Auth, RBAC, fan-out |
| Orchestrator | Python (or TS) + OpenRouter | Agent, prompts, guardrails |
| Compute | Python, FastAPI, NumPy, SciPy, Pandas, SymPy, `pint`, Matplotlib, WNTR/EPANET | Sandboxed, deterministic |
| Client compute | Pyodide | Offline core calcs |
| RAG | pgvector + embeddings | Standard×domain divided |
| Data | Supabase (Postgres, Auth, Storage, Realtime) | |
| Automation | n8n | Webhooks, imports |
| Sandbox | Docker (dev), gVisor/Firecracker or hardened container (prod) | No network, limits |
| Infra (dev) | docker-compose | One-command local stack |
| Infra (prod) | Vercel (web) + container host (compute/orch) + Supabase | |

## 6. Sandboxing & security (compute)

- Isolated container per job; **no network egress**; read-only FS except a scratch dir.
- CPU/memory/time limits; killed on overrun (surfaced as a clear error).
- Allow-listed libraries only; no arbitrary package install at runtime.
- Inputs validated *before* entering the sandbox; outputs schema-checked on exit.
- All executions logged with input hash + script version for reproducibility and audit.

## 7. Reproducibility & provenance

Every computed value stores: `input_hash`, `formula_id`, `module@version`, `standard_citation`, `engine_version`, `timestamp`. Re-running with the same inputs and version reproduces the result exactly. The UI "trace" action walks this chain (see [UI_DESIGN.md](UI_DESIGN.md) §8.3).

## 8. Extensibility (Module SDK — the "No Cap" directive)

Adding a domain/method requires four artifacts and no core changes:
1. **Input schema** — Pydantic model (`services/compute/omniciv_compute/schemas/`).
2. **Compute module** — deterministic function(s) registered in the module registry.
3. **Formula pack** — machine-readable formulas + citations (`knowledge/formulas/`).
4. **Report template** — how results render in the studio.

The registry auto-exposes the method to the API, the wizard, and the RAG mapping.

## 9. Environments

- **Local:** `docker-compose up` → web, compute, orchestrator, Supabase (or hosted), n8n.
- **Preview/staging:** per-branch deploys.
- **Production:** managed web + container-hosted services + Supabase; secrets via env, never committed.

## 10. Observability

- Structured logs across services; request tracing through gateway → orchestrator → compute.
- Compute job metrics: duration, validation-catch rate, anomaly rate, reproducibility checks.
- Audit log surfaced in-product for reviewers (Pillar 7).

---

*See also: [DATA_MODEL.md](DATA_MODEL.md) · [API_SPEC.md](API_SPEC.md) · [COMPUTE_MODULES.md](COMPUTE_MODULES.md) · [GUARDRAILS.md](GUARDRAILS.md)*
