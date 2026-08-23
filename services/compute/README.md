# services/compute — Verifiable Compute Engine

The **zero-hallucination zone**. A sandboxed FastAPI service that performs *all*
engineering calculations deterministically. The LLM never computes; it calls
these modules. See `docs/COMPUTE_MODULES.md`, `docs/ARCHITECTURE.md` §3.5, and
`docs/GUARDRAILS.md`.

## Non-negotiable contract (every module)

- **Validated inputs** — Pydantic schema, units required on every quantity.
- **Unit-safe** — `pint` throughout; dimensional errors fail loudly.
- **Deterministic & reproducible** — same inputs + same version ⇒ same output.
- **Self-checking** — physical sanity validators; anomalies flagged, not hidden.
- **Transparent** — returns a `steps[]` Worked Calculation trace sufficient to
  reproduce each result by hand.
- **Provenance** — input hash, module@version, engine version, standard citation.

## Run (dev)

```bash
cd services/compute
python -m venv .venv && . .venv/bin/activate    # Windows: .venv\Scripts\activate
pip install -r requirements.txt
uvicorn omniciv_compute.main:app --reload --port 8000
# GET  /modules                       list registered methods
# POST /compute/geotech.triaxial      run a computation
# POST /validate/geotech.triaxial     dry-run validation
```

## Layout

```
omniciv_compute/
├── main.py            # FastAPI app, dynamic routes from the registry
├── core/
│   ├── units.py       # shared pint UnitRegistry + quantity helpers
│   ├── provenance.py  # input hashing + provenance record builder
│   ├── validation.py  # physical sanity-check helpers
│   └── registry.py    # module registry (key → callable + metadata)
├── schemas/           # Pydantic input models per method (units required)
└── modules/           # deterministic compute functions per domain
tests/                 # golden tests vs textbook/standard worked examples
```

## Sandboxing

Runs with no network egress, read-only FS (scratch in tmpfs), and CPU/mem/time
limits. Prod uses a hardened sandbox (gVisor/Firecracker). Inputs are validated
before entering the sandbox; outputs are schema-checked on exit.
