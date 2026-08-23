# knowledge/standards — divided by standard family

Each subfolder holds citations and (where licensing permits) clause excerpts for
one standard family. Retrieval always filters by family × domain so standards are
never silently mixed (docs/KNOWLEDGE_BASE.md §1).

Families (create a subfolder per family as content is added):

- `eurocode/` — EN Eurocodes (EC0–EC8)
- `british-standards/` — BS (e.g. BS 1377 soils, BS 8500 concrete)
- `aci/` — American Concrete Institute (ACI 318, ACI 211)
- `astm/` — ASTM test methods
- `aashto/` — AASHTO (transport / bridges)
- `is-codes/` — Indian Standards
- `local-africa/` — regional / national standards & sustainable-materials refs
- `manuals/` — vetted lab manuals & textbooks (labeled as non-code references)

Each entry should carry: standard code, title, edition year, region, clause ref,
page, and a `license_note`. These map to the `standards` / `standard_clauses`
tables (docs/DATA_MODEL.md §4).
