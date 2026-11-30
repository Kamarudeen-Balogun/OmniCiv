# OmniCiv — Compute Modules Catalog

**Version:** 0.1 (Foundation)
**Service:** `services/compute` (Python, FastAPI, sandboxed)
**Last updated:** 2026-08-23

This catalogs the deterministic calculation modules — the **zero-hallucination zone**. Every module is unit-safe (`pint`), validated (Pydantic), reproducible (versioned + hashed), self-checking (physical validators), and **fully transparent** (emits a Worked Calculation `steps[]` trace, per [GUARDRAILS.md](GUARDRAILS.md) §4).

---

## 1. Universal module contract

Every module, regardless of domain, conforms to the same contract:

```
Input   →  Pydantic schema  (units required on every quantity)
Compute →  deterministic Python (NumPy/SciPy/Pandas/SymPy), no network
Output  →  {
             results:     [ { key, value, unit, classification } ],
             assumptions: [ string ],
             steps:       [ { label, expression, substituted, value, unit, formula_id, note } ],
             plots:       [ { kind, format, storage_path, spec } ],
             checks:      [ { name, passed, detail } ],
             provenance:  { input_hash, module_key, module_version, engine_version, citation }
           }
```

- `steps[]` is **mandatory** — it is the viewable Worked Calculation the user cross-checks against.
- `plots[].spec` includes the underlying data so a plot can be independently re-drawn.
- `checks[]` are the physical sanity validators; any failure is surfaced, never hidden.

Modules are addressed by `key` (e.g. `geotech.triaxial`) and registered in the module registry, which auto-exposes them to the API, the analysis wizard, and the RAG formula mapping.

## 2. Module registry (by domain)

Legend: **✅ planned MVP** · **◻ backlog**. Each module links to one or more `formulas` in the registry and to the standard(s) it implements.

### 2.1 Geotechnical & Foundations (`geotech.*`)
| Key | Computes | Typical standards |
|-----|----------|-------------------|
| `geotech.triaxial` ✅ | Effective stress, Mohr circles, Mohr-Coulomb envelope, c′ & φ′ | BS 1377-8, ASTM D4767 |
| `geotech.atterberg` ✅ | Liquid/plastic limits, plasticity index, classification | BS 1377-2, ASTM D4318 |
| `geotech.compaction` ✅ | Proctor curve, max dry density, OMC | BS 1377-4, ASTM D698/D1557 |
| `geotech.cbr` ◻ | California Bearing Ratio | BS 1377-4, ASTM D1883 |
| `geotech.consolidation` ◻ | Settlement, Cc, Cv, time-rate | BS 1377-5, ASTM D2435 |
| `geotech.bearing_capacity` ◻ | Terzaghi/Meyerhof ultimate & allowable bearing | Eurocode 7, local |
| `geotech.slope_stability` ◻ | Factor of safety (method of slices) | Eurocode 7 |
| `geotech.pile_capacity` ◻ | Axial capacity (skin + end bearing) | Eurocode 7 |
| `geotech.permeability` ◻ | Hydraulic conductivity (constant/falling head) | BS 1377-5 |

### 2.2 Structural (`struct.*`)

`struct.truss` is implemented: planar pin-jointed trusses with reaction and member
forces, a joint-equilibrium trace, and an optional section check. See
[Truss module](TRUSS.md) for its scope, verification and database setup.

`struct.frame_2d` is implemented (v0.1.0): planar rigid-jointed frames by the
direct stiffness method (PyNite). Joints with pin/roller/fixed supports, members
with explicit E/A/I or a Blueprints steel profile (IPE, HEA, HEB, HEM, CHS, RHS,
SHS), joint loads, member UDLs and point loads. Outputs: support reactions,
member end forces, SFD/BMD/deflection arrays, joint displacements, and a
handcalcs-style equilibrium check (ΣF_x, ΣF_y, ΣM_O must close for status ok).
Linear static only, no internal hinges, no self-weight (stated as assumptions).
Golden tests in `services/compute/tests/test_frame.py` pin a simply-supported
beam and a portal frame to hand-checked values (slope-deflection, ~1–2% tol;
the beam case is exact). See the module docstring in
`services/compute/omniciv_compute/modules/structural/frame.py`.
| Key | Computes | Typical standards |
|-----|----------|-------------------|
| `struct.beam` ✅ | Bending moment, shear, deflection diagrams | Eurocode 2/3, BS |
| `struct.rc_beam_design` ◻ | Reinforcement design/checks (RC) | Eurocode 2, ACI 318 |
| `struct.column` ◻ | Axial + moment capacity | Eurocode 2/3, ACI 318 |
| `struct.slab` ◻ | One/two-way slab design | Eurocode 2, ACI 318 |
| `struct.foundation` ◻ | Pad/strip/raft/pile-cap design | Eurocode 2/7 |
| `struct.box_culvert` ◻ | Load analysis + detailing metrics | AASHTO, BS |
| `struct.u_drain` ◻ | Section analysis + detailing | Local, BS |
| `struct.retaining_wall` ◻ | Stability (overturning/sliding/bearing) + stem | Eurocode 7 |
| `struct.load_combinations` ◻ | ULS/SLS combinations | Eurocode 0, ASCE 7 |

### 2.3 Materials & Sustainable (`materials.*`)
| Key | Computes | Typical standards |
|-----|----------|-------------------|
| `materials.concrete_mix` ✅ | Mix design proportions, w/c, yield | ACI 211, BS 8500 |
| `materials.interlocking_block` ✅ | Block mix optimization (**bamboo fiber ≤ 25 mm** constraint) | local + research refs |
| `materials.soil_cement` ◻ | Laterite/soil-cement stabilization design | local, ASTM |
| `materials.aggregate_grading` ◻ | Sieve analysis, grading curve, fineness modulus | BS 812, ASTM C136 |

### 2.4 Hydraulics & Water (`hydro.*`)
| Key | Computes | Typical standards/tools |
|-----|----------|-------------------------|
| `hydro.epanet_network` ✅ | Multi-node distribution (pressures, flows) via WNTR/EPANET | EPANET |
| `hydro.open_channel` ◻ | Manning's flow, normal/critical depth | standard hydraulics |
| `hydro.culvert_sizing` ◻ | Culvert capacity & sizing | AASHTO, local |
| `hydro.rational_runoff` ◻ | Peak runoff (rational method) | local drainage codes |
| `hydro.pump_selection` ◻ | Duty point, head-flow matching | manufacturer/standard |

### 2.5 Transportation (`transport.*`)
| Key | Computes |
|-----|----------|
| `transport.flexible_pavement` ◻ | Layer thickness design |
| `transport.rigid_pavement` ◻ | Slab thickness design |
| `transport.earthworks` ◻ | Cut/fill volumes, mass haul |
| `transport.traffic` ◻ | Traffic volume / ESAL analysis |

### 2.6 Surveying & Geospatial (`survey.*`)
| Key | Computes |
|-----|----------|
| `survey.traverse` ◻ | Traverse adjustment (Bowditch), closure |
| `survey.leveling` ◻ | Level network reduction |
| `survey.volumes` ◻ | Volumes from cross-sections |

### 2.7 Quantity Surveying (`qs.*`)
| Key | Computes |
|-----|----------|
| `qs.boq` ◻ | Bill of quantities generation |
| `qs.rate_buildup` ◻ | Unit rate build-up |
| `qs.estimate` ◻ | Cost estimate roll-up |

## 3. Example: `geotech.triaxial` worked-calculation trace

For inputs (σ₃, σ₁ at failure across specimens) — e.g. test 1 (σ₃ = 100, σ₁ = 320 kPa) and test 2 (σ₃ = 200, σ₁ = 560 kPa) — the module fits the Kf line through the (s, t) stress points and returns results **and** the exact step trace below. These are the real values emitted by [`geotech.triaxial`](../services/compute/omniciv_compute/modules/geotechnical/triaxial.py) and pinned by its [golden test](../services/compute/tests/test_triaxial.py):

```
steps: [
  { label:"Stress point (test 1)", expression:"s = (σ1+σ3)/2, t = (σ1−σ3)/2",
    substituted:"s = (320 + 100)/2 = 210 kPa; t = (320 − 100)/2 = 110 kPa",
    value:110, unit:"kPa" },
  { label:"Stress point (test 2)", expression:"s = (σ1+σ3)/2, t = (σ1−σ3)/2",
    substituted:"s = (560 + 200)/2 = 380 kPa; t = (560 − 200)/2 = 180 kPa",
    value:180, unit:"kPa" },
  { label:"Failure envelope fit", expression:"t = a + s·tan(α)",
    substituted:"least-squares fit over 2 points → slope tan(α) = 0.4118, intercept a = 23.5294 kPa",
    value:null, unit:null, formula_id:"mohr_coulomb_shear" },
  { label:"Effective friction angle", expression:"φ' = arcsin(tan α)",
    substituted:"φ' = arcsin(0.4118)", value:24.32, unit:"deg", formula_id:"mohr_coulomb_shear" },
  { label:"Effective cohesion", expression:"c' = a / cos(φ')",
    substituted:"c' = 23.5294 / cos(24.32°)", value:25.82, unit:"kPa", formula_id:"mohr_coulomb_shear" }
]
→ results: φ' = 24.32°, c' = 25.82 kPa
```

A user can follow each line with a calculator and confirm the outputs — no number appears that the trace does not derive. The same (s, t) points and fit back the Mohr-circle + envelope plot.

## 4. Adding a module (Module SDK)

A new method needs four artifacts, no core changes:
1. **Pydantic input schema** → `omniciv_compute/schemas/<domain>/<method>.py`
2. **Compute function** (emitting the standard contract incl. `steps[]`) → `omniciv_compute/modules/<domain>/<method>.py`
3. **Formula pack** (LaTeX + citations, machine-readable) → `knowledge/formulas/<domain>/<method>.yaml`
4. **Report template** → studio template referencing the module's `output_keys`

Register it in `omniciv_compute/core/registry.py`; it becomes available to the API, wizard, and RAG automatically.

## 5. Testing requirements per module

- **Golden tests:** known textbook/standard worked examples → exact expected outputs (reproducibility).
- **Unit-safety tests:** wrong units rejected; dimensional mismatch raises.
- **Validator tests:** impossible inputs rejected with correct messages.
- **Trace tests:** `steps[]` reproduces the final result when re-evaluated.

---

*See also: [ARCHITECTURE.md](ARCHITECTURE.md) · [GUARDRAILS.md](GUARDRAILS.md) · [KNOWLEDGE_BASE.md](KNOWLEDGE_BASE.md) · [API_SPEC.md](API_SPEC.md)*
