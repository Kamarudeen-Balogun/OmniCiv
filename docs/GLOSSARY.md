# OmniCiv — Glossary

Shared terminology so docs, code, and UI copy stay consistent.

| Term | Definition |
|------|------------|
| **Orchestrator** | The LLM-driven agent that plans workflows, selects methods, and writes narrative. It never computes numbers. |
| **Verifiable Compute Engine** | The sandboxed Python service that performs all deterministic calculations ("zero-hallucination zone"). |
| **Module** | A registered deterministic calculation (e.g. `geotech.triaxial`) with a fixed input/output contract. |
| **Formula Registry** | Machine-readable formulas (LaTeX + variables + citation) mapped to the compute module that implements each. |
| **Knowledge Archive** | The multi-standard, vectorized library of standards/clauses/formulas, divided by standard family × domain. |
| **Provenance** | The chain linking a value to its inputs, formula, module version, engine version, and standard citation — answers *"where did this come from?"* |
| **Worked Calculation** (Calculation Ledger) | The engine-generated, step-by-step derivation (formula → substituted values → intermediate steps → result) that a user can follow by hand to confirm accuracy — answers *"how, exactly, was this computed?"* |
| **Trace** | The UI action that reveals a value's Provenance and Worked Calculation. |
| **Sanity check / validator** | A physical-plausibility test run by the engine (e.g. σ1 ≥ σ3); anomalies are flagged, not corrected. |
| **Standard family** | A body of standards (Eurocode, BS, ACI, ASTM, AASHTO, IS, local/Africa). |
| **Domain** | An engineering category (geotechnical, structural, materials, hydraulics, transportation, surveying, quantities). |
| **Practice mode** | The professional workspace: automate reports, calcs, review, sign-off. |
| **Learn mode** | The education layer: lessons/sandboxes running on the same engine. |
| **Report Studio** | The tool that assembles cited, standards-compliant reports (PDF/DOCX/HTML). |
| **Sealed** | A report state: reviewed and approved by an authorized role; immutable in the audit log. |
| **Unit-safe** | Every quantity carries a unit (`pint`); dimensionally invalid operations fail loudly. |
| **Reproducible** | Same inputs + same module/engine version ⇒ identical output. |
| **Module SDK** | The four-artifact pattern (schema + module + formula pack + template) for adding a domain without core changes. |
| **PWA** | Progressive Web App — installable, offline-capable web client. |
| **Pyodide** | In-browser Python runtime used for offline/low-bandwidth core calcs. |
