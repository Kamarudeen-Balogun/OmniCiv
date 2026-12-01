# OmniCiv — API Specification

**Version:** 0.1 (Foundation, draft contracts)
**Last updated:** 2026-08-23

Contracts between the **web client**, **API gateway/BFF**, **orchestrator**, and **compute engine**. Shapes are illustrative and will be formalized as OpenAPI + shared TypeScript/Pydantic types in `packages/shared-types` and `services/compute`.

Conventions: JSON over HTTPS; `snake_case` fields; ISO-8601 timestamps; auth via Supabase JWT (`Authorization: Bearer`); errors as `{ error: { code, message, details } }`.

---

## 1. Surfaces

| Surface | Base | Consumer |
|---------|------|----------|
| Gateway/BFF | `/api/*` (Next.js) | Web client |
| Orchestrator | internal `orchestrator:8080` | Gateway |
| Compute engine | internal `compute:8000` | Orchestrator, Gateway |

The web client talks **only** to the gateway.

## 2. Gateway (public) endpoints

### Projects & analyses
```
GET    /api/projects
POST   /api/projects                      { name, description, domain_tags }
GET    /api/projects/:id
POST   /api/projects/:id/datasets         (multipart CSV/XLSX)  -> validation preview
GET    /api/analyses/:id
POST   /api/analyses                       { project_id, domain, method_key, standard_id, input_payload }
GET    /api/analyses/:id/results
GET    /api/analyses/:id/provenance
GET    /api/analyses/:id/steps            -> Worked Calculation trace (viewable derivation per result)
```

### Knowledge / RAG
```
GET    /api/knowledge/search?q=...&standard=BS+1377-8&domain=geotech
GET    /api/standards?family=eurocode
GET    /api/formulas/:id
```

### Reports
```
POST   /api/reports                        { project_id, title, template_key }
GET    /api/reports/:id
PATCH  /api/reports/:id                     { status }          (draft|in_review|approved|sealed)
POST   /api/reports/:id/render              -> { pdf_url, docx_url }
```

### Learn
```
GET    /api/learn/paths
GET    /api/learn/lessons/:id
POST   /api/learn/lessons/:id/run           { block_id, inputs }  -> live compute result
POST   /api/learn/progress                  { lesson_id, status, score }
```

## 3. Orchestrator endpoint (wired 2026-11-30)

```
POST /orchestrate
Request (compute mode — the orchestrator calls the engine):
{
  "goal": "Explain this beam result.",
  "module_key": "struct.beam_simply_supported",
  "inputs": { "span": {"value": 8, "unit": "m"}, "...": "..." },
  "standard_citation": "..."   # optional
}
Request (narrate mode — a stored engine result, as the web tier stores it;
refused without provenance):
{
  "goal": "Explain this beam result.",
  "compute_result": { "title": "...", "results": [...], "steps": [...],
                      "checks": [...], "provenance": {"moduleKey": "...",
                      "moduleVersion": "...", "standard": "..."} }
}
Response:
{
  "plan": ["classify","retrieve_formula","validate_inputs","compute","verify","draft"],
  "selected": "struct.beam_simply_supported",
  "citations": ["Ghilani, Elementary Structural Analysis", "Ghilani, ch. 5"],
  "compute_calls": [{"module_key": "struct.beam_simply_supported", "status": "ok"}],
  "narrative": "...plain-language summary, engine numbers only...",
  "narrated_by": {"provider": "groq", "model": "openai/gpt-oss-120b"},
  "guarded": false,   // true when the LLM draft failed the number guard
                       // and was replaced by the template narrative
  "goal": "Explain this beam result.",
  "unavailable": null // reason string when nothing could be narrated
}
```
The orchestrator **never** returns computed engineering numbers of its own — only values echoed from compute results, each tagged with provenance. The language model writes words only, through the fallback chain Groq → Gemini → OpenRouter → NVIDIA → Z.ai; with no provider key set the service answers with a template built purely from engine data. `GET /health` and `GET /providers` list configured providers (names and models only, never keys).

```
POST /pick-method
Request: { "problem": "Size a beam for a 6 m span carrying a wall",
           "methods": [ { "key": "...", "name": "...", "params": [...] } ],
           "methodKey": null, "known": {}, "questionParam": null,
           "answer": null, "asked": [] }
  Turn 1 (classify): methodKey omitted — the orchestrator picks the method
  from the vocabulary, extracts any parameters the description states, and
  asks for the missing inputs one question at a time. It never guesses a
  missing parameter — it asks — and a problem that matches no method comes
  back as methodKey "unknown". Turn N: methodKey + known + questionParam +
  answer — the answer is parsed and the next missing parameter asked, or
  the pick completes.
Response: { "methodKey": "struct.beam_simply_supported" | "unknown" | null,
            "known": { "span": 6 }, "nextQuestion": { "param": "udl",
            "question": "..." } | null, "complete": false,
            "reason": "...", "unclear": "...", "blocked": false,
            "unavailable": null }
```

```
POST /extract
Request: { "image": "data:image/jpeg;base64,...",
           "methods": [ { "key": "...", "name": "...", "params": [...] } ] }
  A vision model reads the method and the numbers from the photo — it never
  computes and never invents a value. The photo is read for extraction only
  and is never stored.
Response: { "extraction": { "methodKey": "...",
            "parameters": [ { "name": "span", "value": 6, "unit": "m" } ],
            "assumptions": [...], "unclear": [...], "missing": [...] },
            "provider": "gemini", "model": "gemini-3.5-flash-lite",
            "unavailable": null }
```

```
POST /follow-up
Request: { "question": "What if the span were 8 m?",
           "compute_result": { "title": "...", "results": [...],
           "steps": [...], "checks": [...], "provenance": {...} },
           "input_payload": { "span": 6, ... },
           "varyable": [ { "key": "span", "label": "Span", "value": 6 } ] }
  The orchestrator answers in exactly one of three ways: "explain" (narrate
  from the stored trace only), "whatif" (the change is validated in code —
  the key must be varyable, the value a finite number different from the
  current one — then the ENGINE re-runs the modified inputs and the answer
  narrates the comparison, guarded against both runs' numbers), or
  "declined" (the question needs a different method, a value the engine
  cannot vary, a cost, or data the result does not have — the reason is the
  answer, nothing is guessed). A result without provenance is refused.
Response: { "kind": "explain" | "whatif" | "declined",
            "answer": "...plain-language answer, engine numbers only...",
            "answered_by": { "provider": "groq", "model": "..." },
            "guarded": false, "citations": [...],
            "change": { "key": "span", "label": "Span",
                        "oldValue": 6, "newValue": 8 } | null,
            "variant": { "title": "...", "results": [...], ... } | null,
            "unavailable": null }
```

```
POST /narrate-report
Request: { "title": "Beam + channel checks", "project_name": "Culvert crossing",
           "status": "Draft" | "In review" | "Final",
           "sections": [ { "label": "Beam check",
                           "compute_result": { "title": "...", "results": [...],
                           "steps": [...], "checks": [...], "provenance": {...} } } ] }
  One plain-language narration of the whole compiled report, for a
  non-engineer client: what was checked in each section, what the headline
  numbers mean, anything that did not pass, and the report's review status
  stated exactly as given — a Draft is never presented as reviewed or
  approved. The draft is checked against EVERY section's numbers at once;
  a section without provenance, or whose stored run failed validation, is
  skipped (listed in `skipped`) rather than narrated.
Response: { "narrative": "...plain-language summary, engine numbers only...",
            "narrated_by": { "provider": "groq", "model": "..." },
            "guarded": false, "citations": [...],
            "skipped": [ { "label": "Channel check", "reason": "..." } ],
            "unavailable": null }
```

```
POST /ask-standards
Request: { "question": "What does BS 8110 say about minimum cover?",
           "standard_code": "BS 8110-1", "domain": "structures" }
  The orchestrator answers a question about the standards from OmniCiv's
  own reference library only — standards, formulas, lessons and methods
  chunked into knowledge_chunks and retrieved over pgvector (LangChain
  chain: retrieve -> draft -> verify), with a keyword fallback when
  embeddings are unavailable. The answer is guarded against the
  retrieved passages: a number no passage states, or a citation naming
  a source outside the retrieved set, is replaced by a template answer
  quoted from the passages. A question the library does not cover, a
  standard code it does not hold, or an index that has not been built
  yet comes back "declined" — the decline text IS the answer, never
  an answer from general knowledge. The library holds bibliographic
  records, formulas, lesson text and method summaries — NOT the full
  text of the standards themselves.
Response: { "kind": "answered" | "declined",
            "answer": "...plain-language answer, passages only...",
            "answered_by": { "provider": "groq", "model": "..." },
            "guarded": false,
            "citations": [ { "code": "BS 8110-1", "title": "...",
                             "href": "/knowledge/bs-8110-1" } ],
            "retrieved": 3, "retrieval": "vector" | "keyword" | "none",
            "unavailable": null }
```

```
POST /ingest-knowledge
Request: {}
  Rebuild the standards search index from the reference library: one
  chunk per standard / formula / lesson / method, embedded with Gemini
  gemini-embedding-001 (768 dims via outputDimensionality) and upserted
  by a stable chunk key. Content rows are stored even when embedding
  fails, so keyword search keeps working; the counts say so honestly —
  including a sanitised `embedding_error` naming the cause (a provider
  error is redacted before it leaves the service, so it never carries a
  key). The web tier gates this by admin; the orchestrator trusts the
  caller as it does everywhere.
Response: { "ok": true,
            "counts": { "standards": 42, "formulas": 96, "lessons": 104,
                        "methods": 120, "total": 362, "embedded": 362,
                        "removed_stale": 0, "embedding_error": null },
            "unavailable": null }
```

## 4. Compute engine endpoints (the deterministic core)

### Discovery
```
GET /modules
-> [ { "key":"geotech.triaxial", "version":"1.3.0", "domain":"geotechnical",
       "input_schema": { …json schema… }, "output_keys":["phi_prime","c_prime","envelope"] }, … ]
```

### Run a computation
```
POST /compute/geotech.triaxial
Request:
{
  "inputs": {
    "tests": [
      { "sigma3": {"value": 100, "unit": "kPa"}, "sigma1_failure": {"value": 320, "unit": "kPa"} },
      { "sigma3": {"value": 200, "unit": "kPa"}, "sigma1_failure": {"value": 560, "unit": "kPa"} }
    ]
  },
  "standard_citation": "BS 1377-8, cl. 4.2"
}
Response:
{
  "status": "ok",
  "results": [
    { "key":"phi_prime", "value":24.32, "unit":"deg", "classification":"result" },
    { "key":"c_prime",   "value":25.82, "unit":"kPa", "classification":"result" }
  ],
  "assumptions": ["drained conditions", "saturated specimen"],
  "steps": [
    { "label":"Stress point (test 1)", "expression":"s = (\\sigma_1 + \\sigma_3)/2,\\; t = (\\sigma_1 - \\sigma_3)/2",
      "substituted":"s = (320 + 100)/2 = 210\\,kPa;\\; t = (320 - 100)/2 = 110\\,kPa", "value":110, "unit":"kPa" },
    { "label":"Failure envelope fit", "expression":"t = a + s\\,\\tan(\\alpha)",
      "substituted":"least-squares fit \\rightarrow \\tan(\\alpha) = 0.4118,\\; a = 23.5294\\,kPa",
      "value":null, "unit":null, "formula_id":"mohr_coulomb_shear", "citation":"BS 1377-8, cl. 4.2" },
    { "label":"Effective friction angle", "expression":"\\varphi' = \\arcsin(\\tan\\alpha)",
      "substituted":"\\varphi' = \\arcsin(0.4118)", "value":24.32, "unit":"deg",
      "formula_id":"mohr_coulomb_shear", "citation":"BS 1377-8, cl. 4.2" },
    { "label":"Effective cohesion", "expression":"c' = a / \\cos(\\varphi')",
      "substituted":"c' = 23.5294 / \\cos(24.32°)", "value":25.82, "unit":"kPa",
      "formula_id":"mohr_coulomb_shear", "citation":"BS 1377-8, cl. 4.2" }
  ],
  "plots": [ { "kind":"mohr_envelope", "format":"svg", "storage_path":"…", "spec": { "…data used to draw…": true } } ],
  "checks": [ { "name":"sigma1_ge_sigma3", "passed":true, "detail":"σ1 ≥ σ3 for all tests" } ],
  "provenance": {
    "input_hash":"sha256:…", "module_key":"geotech.triaxial", "module_version":"0.1.0",
    "formula_id":"mohr_coulomb_shear", "standard_citation":"BS 1377-8, cl. 4.2", "engine_version":"0.1.0"
  }
}
```

### Validation-only (dry run)
```
POST /validate/geotech.triaxial   { inputs }
-> { "valid": false, "errors": [ { "path":"tests[1].sigma1_failure", "message":"σ1 must be ≥ σ3" } ] }
```

## 5. Error model & failure semantics

- **Validation failure** → HTTP 422, `error.code = "validation_error"`, per-field `details` (from Pydantic).
- **Physical anomaly** → HTTP 200 with `status:"anomaly"` + flagged results, *or* 422 if inputs are impossible — never silently corrected.
- **Sandbox overrun/timeout** → HTTP 503, `error.code = "compute_timeout"`.
- The gateway maps internal errors to safe, specific client messages (surfaced in the UI's ValidationList).

## 6. Contracts & types

- Compute I/O schemas are Pydantic (source of truth) → exported to JSON Schema → generated into TS types in `packages/shared-types`.
- Every quantity is a `{ value, unit }` pair (unit-safe end to end).
- Versioned: `module_version` and `engine_version` travel with every result for reproducibility.

## 7. Webhooks (ingestion, via n8n)

```
POST /api/webhooks/ingest        (n8n → gateway)
{ "source":"instrument-x", "schema_key":"geotech.triaxial.raw", "rows":[…] }
-> creates dataset, runs validation, optionally auto-queues an analysis
```

---

*See also: [ARCHITECTURE.md](ARCHITECTURE.md) · [DATA_MODEL.md](DATA_MODEL.md) · [COMPUTE_MODULES.md](COMPUTE_MODULES.md)*
