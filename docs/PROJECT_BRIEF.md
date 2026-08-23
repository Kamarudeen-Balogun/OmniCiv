# OmniCiv — Project Brief

**Version:** 0.1 (Foundation)
**Status:** Draft for build
**Last updated:** 2026-08-23

---

## 1. One-line pitch

> OmniCiv is a verifiable civil-engineering platform where AI orchestrates the workflow and writes the narrative, but every number is computed by deterministic, unit-safe code and traced to a cited engineering standard — usable both as a professional automation tool and as a learning environment.

---

## 2. The problem

Civil engineering runs on numbers that must be **right**, **defensible**, and **traceable**. Yet the day-to-day reality is:

1. **Repetitive, error-prone manual work.** Lab reports, design calcs, and BOQs are re-typed into spreadsheets and Word docs by hand. A misplaced decimal or a copied-forward stale value can be catastrophic — and is hard to catch.
2. **AI tools that hallucinate math.** General LLM assistants confidently produce wrong numbers, invented formulas, and fabricated citations. In a discipline where errors cost lives and money, that makes them unusable for the actual engineering.
3. **Fragmented knowledge.** Formulas, safety factors, and clauses live scattered across PDFs of Eurocode, BS, ACI, ASTM, local standards, university notes, and tribal knowledge. Finding the *right* clause for the *right* context is slow.
4. **A theory–practice gap in education.** Students learn equations in the abstract, disconnected from real data, real codes, and the actual computational workflow they'll use professionally.
5. **Weak provenance.** When a reviewer or examiner asks "where did this number come from?", the answer is often a spreadsheet cell with no trail to inputs, formula, or standard.

## 3. The solution — "Verifiable AI"

OmniCiv is built on a single architectural commitment: **separate generative text from mathematical computation.**

- The **Orchestrator (LLM)** understands the request, plans the workflow, selects the right test/method, and writes the human-readable narrative. It **never** performs arithmetic, derives formulas, or plots data.
- The **Verifiable Compute Engine (Python)** performs *all* calculations deterministically, in a sandbox, with explicit units and physical sanity checks.
- The **Knowledge Archive (RAG)** supplies every formula, coefficient, and safety factor from digitized, versioned engineering standards — returned *with its citation*.
- The **Provenance layer** links every output number to its inputs, its formula, its script version, and the exact clause it derives from.

The result: reports and lessons that are **reproducible**, **auditable**, and **defensible** — the qualities engineering actually requires.

## 4. Who it's for (personas)

| Persona | Mode | Needs | OmniCiv gives them |
|---------|------|-------|--------------------|
| **Ada — Geotechnical Engineer** | Practice | Turn triaxial CSVs into a defensible report fast | Upload → verified calcs → cited PDF in minutes |
| **Kwame — Site/Structural Engineer** | Practice | Quick, correct beam/culvert/drain checks on site (mobile) | Mobile calc wizards with offline-capable results |
| **Dr. Mensah — Lecturer** | Learn | Teach methods with real computation, not just theory | Interactive lessons wired to the live compute engine |
| **Zara — Final-year Student** | Learn | Understand *and* defend her project's numbers | Worked examples + "explain this number" traceability |
| **Reviewer / PE / Principal** | Practice | Trust and sign off on juniors' work | Audit trail, provenance, review & approval workflow |
| **Firm / Lab Owner** | Practice | Standardize output, reduce rework, protect the brand | Templates, team workspaces, consistent cited reports |
| **Developer / Integrator** | API | Automate ingestion from lab instruments | Webhooks (n8n), validated schemas, API access |

## 5. Product pillars

OmniCiv is organized into nine pillars. Pillars 1–4 exist (in seed form) in the original architecture; 5–9 are the expansion.

### Pillar 1 — Verifiable Compute Engine *(the zero-hallucination zone)*
Sandboxed Python that runs deterministic scripts for every domain. Unit-aware (`pint`), reproducible (pinned + hashed), and self-checking (physical plausibility validators). Emits structured JSON + generated plots **and a step-by-step Worked Calculation trace** for every result, so any value can be cross-checked by hand. **This is the heart of the product.** See [COMPUTE_MODULES.md](COMPUTE_MODULES.md).

### Pillar 2 — Knowledge Archive *(RAG for standards & education)*
A vectorized, **multi-standard** library divided cleanly by *standard family × domain*. Citation-first retrieval returns the clause, page, and formula. A machine-readable **Formula Registry** maps each formula to the compute function that implements it. See [KNOWLEDGE_BASE.md](KNOWLEDGE_BASE.md).

### Pillar 3 — Data Ingestion Gateway
Drag-and-drop CSV/XLSX, downloadable data templates per test, lab-instrument webhooks (via n8n), and Pydantic validation so bad data is rejected at the door with clear messages. Mobile field capture (forms, photos, GPS).

### Pillar 4 — Report Studio
Standards-compliant, branded report layouts rendered to PDF/DOCX/HTML. Embeds plots, tables, and an appended audit trail. Enforces the academic-tone guardrails (no grandiose or absolute phrasing). See [GUARDRAILS.md](GUARDRAILS.md).

### Pillar 5 — Learning Layer *(expansion)*
Interactive lessons and worked examples that execute on the **real** compute engine. Every concept links to its formula, its clause, and a live, editable calculation ("sandbox mode"). Guided learning paths per domain, checkpoints, and a personal portfolio of solved problems.

### Pillar 6 — Collaboration & Workflow *(expansion)*
Projects/workspaces, teams, and roles (Engineer, Reviewer, Educator, Student, Admin). Draft → Review → Approved/Sealed lifecycle with comments, version history, and digital sign-off for professional accountability.

### Pillar 7 — Trust & Governance *(expansion)*
Full provenance graph and audit log. Standard-version pinning. **A viewable Worked Calculation for every value** — the engine shows its work (formula → substituted values → steps → result) so users cross-check accuracy independently — plus "explain this number" tracing. Narrative guardrails and explicit limitation/assumption statements on every report.

### Pillar 8 — Extensibility / Module SDK *(the "No Cap" directive)*
A new domain = a new formula pack + a compute module + a Pydantic input schema + a report template. Domain-agnostic by design; supports a future community/marketplace of modules.

### Pillar 9 — Offline & Low-bandwidth *(expansion, region-aware)*
PWA with offline-first behavior; common calcs run client-side via Pyodide when connectivity is poor; lightweight data capture; sync on reconnect. Important for field and developing-region contexts.

## 6. Domain coverage (multi-standard, cleanly divided)

Each domain is a category with its own modules, schemas, standards, and report templates. See [COMPUTE_MODULES.md](COMPUTE_MODULES.md) for the full module list.

| Domain | Example capabilities |
|--------|----------------------|
| **Geotechnical** | Triaxial stress & Mohr-Coulomb envelopes, consolidation/settlement, bearing capacity (Terzaghi/Meyerhof), Atterberg limits, Proctor compaction, CBR, permeability, pile capacity, slope stability |
| **Structural** | Beam bending/shear/deflection, columns, slabs, foundations (pad/raft/pile cap), box culverts, U-drains, retaining walls, load combinations, RC/steel/timber checks |
| **Materials** | Concrete mix design, interlocking block mix optimization (bamboo fiber capped ≤ 25 mm), laterite/soil-cement stabilization, aggregate grading, sustainable materials |
| **Hydraulics & Water** | EPANET/WNTR multi-node distribution, open-channel flow (Manning), pipe networks, drainage & culvert sizing, hydrology (rational method, runoff), pump selection |
| **Transportation** | Flexible/rigid pavement design, traffic analysis, geometric design, earthworks cut/fill |
| **Surveying & Geospatial** | Traverse adjustment, level networks, volumes from cross-sections, coordinate transforms |
| **Quantity Surveying** | BOQ generation, rate build-up, cost estimation, material take-off |

> **Materials constraint (carried from source spec):** interlocking-block optimization always caps bamboo fiber length at **25 mm** to prevent mould deformation during compaction. Constraints like this live in the module's validation layer, not in prose.

## 7. Differentiators / moat

1. **Trust architecture** — the deterministic + cited + provenance combination is hard to retrofit onto a "just prompt an LLM" competitor.
2. **Practice ↔ Learn flywheel** — students learn on the exact engine professionals use; graduates arrive already fluent; educators feed real problems back in.
3. **Standard-divided knowledge base** — clean separation by standard family avoids the dangerous cross-code mixing that generic tools produce.
4. **Reproducibility & auditability** — a genuine requirement for professional sign-off and academic defense that generic AI can't offer.
5. **Region-aware** — local/African standards and sustainable materials are first-class, not an afterthought; offline mode fits field realities.

## 8. Non-goals (for now)

- Not a CAD/BIM modeling tool (may *integrate* later; won't replace Revit/AutoCAD).
- Not a replacement for a licensed engineer's judgment or legal sign-off.
- The LLM will not be trusted for numeric results under any circumstance.
- Not chasing every global standard at launch — depth per selected standard over breadth.

## 9. Business model

| Tier | Audience | Includes |
|------|----------|----------|
| **Student / Free** | Learners | Learn hub, limited calcs, watermark on exports |
| **Pro** | Individual engineers | Full compute, report studio, unlimited projects |
| **Team / Firm** | Labs & firms | Workspaces, roles, review/sign-off, branding, higher limits |
| **Enterprise / API** | Integrators, institutions | API access, SSO, instrument webhooks, private modules, SLAs |
| **Education license** | Universities | Cohort seats, instructor tools, curriculum packs |

Secondary revenue: module marketplace, verified template packs, standards-content partnerships.

## 10. Success metrics (KPIs)

- **Trust:** % of report numbers with complete provenance (target: 100%); # of hallucinated-number incidents (target: 0).
- **Speed:** median time from data upload to draft report.
- **Adoption:** weekly active projects; calcs run per user; reports sealed.
- **Learn:** lessons completed; student→pro conversion; educator-authored content.
- **Reliability:** compute reproducibility rate; validation-catch rate on bad inputs.

## 11. Key risks & mitigations

| Risk | Mitigation |
|------|------------|
| Standards content is copyrighted | Store machine-readable formula registry + citations; license or link source text; never redistribute full copyrighted PDFs. |
| Wrong formula retrieved for context | Standard-divided KB, human-selectable standard, citation shown before compute, reviewer sign-off. |
| Sandbox security (running code) | Isolated containers, no network, resource limits, allow-listed libraries. |
| Liability for engineering outcomes | Clear "assistive, requires licensed review" positioning; assumptions/limitations on every report; sign-off workflow. |
| Scope creep across many domains | Module SDK + phased roadmap; one domain fully done before the next. |
| Low-connectivity users | PWA + client-side Pyodide for core calcs; offline capture and sync. |

## 12. Roadmap (summary)

Full detail in [ROADMAP.md](ROADMAP.md).

- **Phase 0 — Foundation:** repo, docs, schema, design system, compute-engine contract. *(this scaffold)*
- **Phase 1 — Vertical slice:** one domain (Geotechnical → triaxial) end-to-end: ingest → compute → cite → report, with provenance.
- **Phase 2 — Practice MVP:** projects, auth, report studio, 2–3 domains, review workflow.
- **Phase 3 — Learn MVP:** lesson engine on the shared compute engine, first learning path.
- **Phase 4 — Scale:** more domains, Module SDK, collaboration, offline mode, API/webhooks.

## 13. Guiding principles

1. **If a number wasn't computed by the engine, it doesn't appear in the report.**
2. **Every number cites its source.**
3. **Every number shows its work** — a viewable, step-by-step Worked Calculation lets any user cross-check and confirm the result by hand.
4. **Units are always explicit.**
5. **Reproducibility is non-negotiable.**
6. **Academic, non-absolute tone** — no "first complete dataset," no "groundbreaking," no unsupported superlatives (see [GUARDRAILS.md](GUARDRAILS.md)).
7. **The tool assists; the licensed engineer decides.**

---

*See also: [ARCHITECTURE.md](ARCHITECTURE.md) · [UI_DESIGN.md](UI_DESIGN.md) · [COMPUTE_MODULES.md](COMPUTE_MODULES.md) · [KNOWLEDGE_BASE.md](KNOWLEDGE_BASE.md)*
