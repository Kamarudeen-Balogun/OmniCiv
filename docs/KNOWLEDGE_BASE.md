# OmniCiv — Knowledge Archive (RAG)

**Version:** 0.1 (Foundation)
**Store:** Supabase Postgres + `pgvector`
**Last updated:** 2026-08-23

The Knowledge Archive grounds every formula, coefficient, and safety factor in a **cited, versioned standard**, and powers both professional retrieval and the Learn layer. It is **multi-standard and cleanly divided by standard family × domain** — standards are never silently blended.

---

## 1. Organizing principle: standard family × domain

Content is indexed on two axes, and retrieval always filters by both:

**Standard families**
- `eurocode` — EN Eurocodes (EC0–EC8)
- `bs` — British Standards (e.g., BS 1377, BS 8110/8500)
- `aci` — American Concrete Institute (e.g., ACI 318, ACI 211)
- `astm` — ASTM test methods
- `aashto` — AASHTO (transport/bridges)
- `is` — Indian Standards (IS codes)
- `local_africa` — regional/national standards & sustainable-materials references
- `manuals` — vetted lab manuals & textbooks (clearly labeled as non-code references)

**Domains**
- `geotechnical`, `structural`, `materials`, `hydraulics`, `transportation`, `surveying`, `quantities`

A retrieval request carries `{ standard_family | standard_id, domain }`. The vector search filters on these before ranking, so a triaxial query scoped to BS returns BS 1377-8 — not an ASTM or Eurocode near-neighbor.

## 2. What's stored (and what isn't)

| Stored | Not stored |
|--------|------------|
| Machine-readable **formulas** (LaTeX + variable legend + units) | Full copyrighted PDFs redistributed wholesale |
| **Citations** (standard, clause, page, edition year) | |
| **Clause excerpts** where licensing permits, else a pointer/summary | |
| **Embeddings** of clauses/lessons/manuals | |
| Mapping **formula → compute module** (the Formula Registry link) | |

> **Licensing:** standards content is copyrighted. The archive stores machine-readable formulas + citations and (where permitted) short excerpts, and links out to licensed sources. It never redistributes full standards. Each `standards` row has a `license_note`.

## 3. The Formula Registry

The bridge between "what the code says" and "what the engine computes." Each entry:

```yaml
# knowledge/formulas/geotechnical/triaxial.yaml
- id: mohr_coulomb_shear
  name: Mohr-Coulomb shear strength
  standard: "BS 1377-8"
  clause: "4.2"
  edition_year: 1990
  latex: "\\tau = c' + \\sigma' \\tan(\\varphi')"
  variables:
    tau:   { meaning: "shear strength", unit: "kPa" }
    c_prime: { meaning: "effective cohesion", unit: "kPa" }
    sigma_prime: { meaning: "effective normal stress", unit: "kPa" }
    phi_prime: { meaning: "effective friction angle", unit: "deg" }
  implemented_by: "geotech.triaxial"     # ← compute module key
  notes: "Failure envelope fitted to peak deviator stress points."
```

This registry is what makes citations exact and makes the Worked Calculation (see [GUARDRAILS.md](GUARDRAILS.md) §4) traceable to a clause.

## 4. Ingestion pipeline

```
source doc / manual  →  chunk (clause-aware)  →  extract formulas → Formula Registry
                                              →  embed chunks      → knowledge_chunks (pgvector)
                                              →  tag {standard_id, domain, clause_ref, page}
```

Chunking is **clause-aware** (split on clause/section boundaries, not blind fixed windows) so citations stay precise. Ingestion runs via scripts (and optionally n8n) with a human review step for formula extraction accuracy.

## 5. Retrieval (citation-first)

1. Orchestrator determines `{domain, standard}` from the user's context (user may override the standard explicitly).
2. Vector search over `knowledge_chunks` **filtered** by `standard_id`/`domain`.
3. Return: clause excerpt/summary + citation + linked formula(s) + `implemented_by` module key.
4. Compute runs **after** the citation is retrieved and shown — never before.

## 6. Educational directory (Learn layer)

The same archive carries a curated educational overlay, categorized into:
- **Site engineering principles**
- **Quantity surveying guidelines**
- **Structural design references**
- **Geotechnical & materials fundamentals**
- **Hydraulics & water**

Lessons reference the *same* formulas and compute modules, so a student's worked example uses the exact engine a professional uses (see [DATA_MODEL.md](DATA_MODEL.md) §5).

## 7. Governance

- Each standard is **version/edition pinned**; analyses record which edition they used.
- Retrieval quality is monitored (was the returned clause the right one?); mis-retrievals feed corrections.
- Reviewers can see and change the standard used before a report is sealed.

---

*See also: [ARCHITECTURE.md](ARCHITECTURE.md) · [DATA_MODEL.md](DATA_MODEL.md) · [COMPUTE_MODULES.md](COMPUTE_MODULES.md) · [GUARDRAILS.md](GUARDRAILS.md)*
