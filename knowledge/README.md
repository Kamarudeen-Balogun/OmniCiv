# knowledge/ — Knowledge Archive source content

Pre-ingestion source for the RAG Knowledge Archive (docs/KNOWLEDGE_BASE.md).
Organized so nothing is ever blended across standards.

```
knowledge/
├── standards/   # citations + (where licensed) clause excerpts, by family
│   ├── eurocode/  british-standards/  aci/  astm/  aashto/  is-codes/  local-africa/
└── formulas/    # machine-readable Formula Registry (YAML), by domain
    ├── geotechnical/  structural/  materials/  hydraulics/  ...
```

## What lives here vs. what doesn't

- **Do** store: machine-readable formulas (LaTeX + variables + units), citations
  (standard, clause, page, edition), and short excerpts where licensing permits.
- **Don't** store: full copyrighted standards PDFs redistributed wholesale.
  Each standard records a `license_note`; link to licensed sources instead.

## The Formula Registry is the bridge

Each formula entry maps a clause to the compute module that implements it
(`implemented_by`). This is what makes citations exact and the Worked Calculation
traceable to a clause. See `formulas/geotechnical/triaxial.yaml` for the shape.

Ingestion (chunk → extract formulas → embed → tag by standard×domain) is
documented in docs/KNOWLEDGE_BASE.md §4.
