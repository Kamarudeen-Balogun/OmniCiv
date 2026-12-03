# OmniCiv — Compute Modules Catalog

**Version:** 0.1 (Foundation)
**Service:** `services/compute` (Python, FastAPI, sandboxed)
**Last updated:** 2026-12-03

This catalogs the deterministic calculation modules — the **zero-hallucination zone**. Every module is unit-safe (`pint`), validated (Pydantic), reproducible (versioned + hashed), self-checking (physical validators), and **fully transparent** (emits a Worked Calculation `steps[]` trace, per [GUARDRAILS.md](GUARDRAILS.md) §4).

> **Reconciled 2026-12-03 against the live engine registry** (`services/compute/omniciv_compute/core/registry.py` + `modules/__init__.py`): **57 live modules across 9 domains**; engine suite **808 tests passing** (`python -m pytest services/compute/tests -q`). Every key below marked ✅ was read from the registry on that date; every ◻ key is planned and is **not** in the registry. Earlier versions of this file listed 28 modules, old keys (`struct.beam`, `materials.concrete_mix`, `hydro.epanet_network` as live, `transport.flexible_pavement` …) and a pre-v0.2.0 triaxial example — all corrected here.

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

Legend: **✅ live** (in the engine registry today) · **◻ planned** (not yet in the registry — roadmap only, never presented as computing). Each live module links to one or more `formulas` in the registry and to the standard(s) it implements. Standards below are the ones the Methods catalog (`apps/web/src/lib/data/methods.ts`) attaches to each live method.

Counts, verified 2026-12-03: **57 live modules** — geotechnical 12, structural 18, hydraulics 9, materials 2, environmental 4, surveying 3, transportation 5, mathematics 3, general 1. The Methods catalog holds **136 methods (58 live, 78 planned)** across 8 catalog domains (the engine's 9th domain, `general`, has no catalog method — see §2.10). 56 distinct module keys back the 58 live methods: `geotech.consolidation` and `geotech.lateral_earth_pressure` each back two methods, and `custom.formula` backs none.

### 2.1 Geotechnical & Foundations (`geotech.*`) — 12 live
| Key | Computes | Typical standards |
|-----|----------|-------------------|
| `geotech.triaxial` ✅ | CU triaxial from raw bench readings: corrected area, deviator stress, effective + total Mohr–Coulomb envelope (φ′, c′, φ_cu, c_cu) | BS 1377-8, ASTM D4767 |
| `geotech.atterberg` ✅ | Liquid/plastic limits, plasticity index, liquidity index, fines classification | BS 1377-2, ASTM D4318 |
| `geotech.compaction` ✅ | Proctor curve fit: maximum dry density, optimum moisture content | BS 1377-4, ASTM D698/D1557 |
| `geotech.particle_size` ✅ | Sieve grading curve, D₁₀/D₃₀/D₆₀, uniformity + curvature coefficients | BS 1377-2, ASTM D6913/D7928 |
| `geotech.direct_shear` ✅ | Direct shear box from raw readings: φ, c, R² | BS 1377-7, ASTM D3080 |
| `geotech.bearing_capacity` ✅ | Shallow bearing (Terzaghi/Meyerhof/EC7): q_ult, q_net, q_allow/Q_allow; sizes a footing | BS EN 1997-1, BS 8004, Terzaghi 1943, Meyerhof 1963 |
| `geotech.lateral_earth_pressure` ✅ | Rankine/Coulomb earth pressure (K, thrust) + retaining-wall stability (overturning/sliding/bearing) | BS EN 1997-1, BS 8002, BS 8004, Rankine 1857, Coulomb 1776 |
| `geotech.slope_stability` ✅ | Factor of safety: infinite slope, Culmann wedge, Fellenius + Bishop slices | BS EN 1997-1, BS 6031, Fellenius 1936, Bishop 1955, Culmann 1866 |
| `geotech.consolidation` ✅ | 1D consolidation settlement + Terzaghi time-rate (U, T_v, t, c_v) | BS 1377-5, ASTM D2435, Terzaghi 1D theory |
| `geotech.pile_capacity` ✅ | Axial pile capacity: skin + end bearing, Q_ult/Q_all, required length | BS EN 1997-1, BS 8004, ACI 318 |
| `geotech.phase_relationships` ✅ | Phase diagram: porosity, degree of saturation, unit weights | Das — Geotechnical Engineering |
| `geotech.pile_group` ✅ | Pile group: individuals vs block failure, governing Q_u,group | Das — Geotechnical Engineering |
| `geotech.cbr` ◻ | California Bearing Ratio | BS 1377-4, ASTM D1883 |
| `geotech.permeability` ◻ | Hydraulic conductivity (constant/falling head) | BS 1377-5 |

### 2.2 Structural (`struct.*`) — 18 live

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
| `struct.beam_simply_supported` ✅ | Reactions, SFD/BMD, deflection — determinate + indeterminate (direct stiffness) | Static equilibrium, direct stiffness method |
| `struct.truss` ✅ | Pin-jointed truss: reactions, member forces, zero-force members | Hibbeler — Structural Analysis |
| `struct.frame_2d` ✅ | Planar rigid frame by direct stiffness (PyNite), SFD/BMD/deflection | Hibbeler — Structural Analysis |
| `struct.axial_stress` ✅ | Axial stress, strain & extension (Hooke's law) | Gere & Goodno — Mechanics of Materials |
| `struct.bending_stress` ✅ | Flexure formula: I, Z, σ_max | Gere & Goodno — Mechanics of Materials |
| `struct.shear_stress` ✅ | Shear stress in a rectangular beam: τ_avg, τ_max | Gere & Goodno — Mechanics of Materials |
| `struct.torsion` ✅ | Torsion: J, τ_max, angle of twist | Gere & Goodno — Mechanics of Materials |
| `struct.rc_beam_flexure` ✅ | RC beam flexure: M_Rd, A_s design, x, z, x/d, ρ | BS EN 1992-1-1, BS 8110-1, ACI 318 |
| `struct.rc_beam_shear` ✅ | RC beam shear: V_Rd, A_sw/s, θ, V_Rd,max | BS EN 1992-1-1, BS 8110-1, ACI 318 |
| `struct.rc_column` ✅ | RC column N–M interaction: M_Rd, N_bal, M_bal, utilisation; biaxial check (BS 8110 §3.8.4.5 equivalent moment M′, β from Table 3.22) | BS EN 1992-1-1, BS 8110-1, ACI 318 |
| `struct.rc_section` ✅ | RC section check: flexure + shear + axial, governing utilisation | BS EN 1992-1-1, BS 8110-1, ACI 318 |
| `struct.column_buckling` ✅ | Column buckling: Euler P_cr, EC3 N_b,Rd, AISC φP_n; longest length for a load | BS EN 1993-1-1, AISC 360, Euler theory |
| `struct.load_combinations` ✅ | ULS/SLS combinations (EN 1990, BS 8110, ASCE 7 LRFD/ASD) | BS EN 1990, BS 8110-1, ASCE 7 |
| `struct.pad_footing` ✅ | Pad footing design: size, flexure, shear, punching | BS EN 1992-1-1, BS EN 1997-1, BS 8110-1, BS 8004, ACI 318 |
| `struct.rc_slab` ✅ | RC slab one-way design + punching check | BS EN 1992-1-1, BS 8110-1, ACI 318 |
| `struct.rc_slab_two_way` ✅ | RC slab two-way design by coefficient tables (moments, steel, shear, deflection) | BS 8110-1 only |
| `struct.rc_slab_ddm` ✅ | RC slab two-way flat plate by the Direct Design Method (M_o, strip moments, steel per strip, beam/punching shear, minimum thickness) | ACI 318-19 only |
| `struct.steel_beam` ✅ | Steel beam: bending, lateral-torsional buckling, shear, deflection | BS EN 1993-1-1, BS 5950-1, AISC 360 |
| `struct.steel_tension` ✅ | Steel tension member: gross/net/effective area, N_t,Rd | BS EN 1993-1-1, BS 5950-1, AISC 360 |
| `struct.steel_bolted_connection` ✅ | Bolted connection: shear + bearing resistance | BS EN 1993-1-8, BS 5950-1, AISC 360 |
| `struct.box_culvert` ◻ | Load analysis + detailing metrics | AASHTO, BS |
| `struct.u_drain` ◻ | Section analysis + detailing | Local, BS |
| `struct.retaining_wall` ◻ | Stability (overturning/sliding/bearing) + stem | Eurocode 7 |

Note: the old planned keys `struct.rc_beam_design`, `struct.column`, `struct.slab` and `struct.foundation` are now covered by live modules under their real keys — `struct.rc_beam_flexure` + `struct.rc_beam_shear`, `struct.rc_column` + `struct.column_buckling`, `struct.rc_slab`, `struct.pad_footing`. The old live key `struct.beam` is `struct.beam_simply_supported`.

### 2.3 Materials (`mat.*`) — 2 live
| Key | Computes | Typical standards |
|-----|----------|-------------------|
| `mat.concrete_strength` ✅ | Cube/cylinder compressive strength: f_cm, f_ck estimate, conformity | BS EN 12390-3, BS EN 206, ASTM C39 |
| `mat.flexural_strength` ✅ | Modulus of rupture (third/centre-point loading): f_rm, f_rk, spec check | BS EN 12390-5, ASTM C78/C293 |
| `materials.concrete_mix` ◻ | Mix design proportions, w/c, yield | ACI 211, BS 8500 |
| `materials.interlocking_block` ◻ | Block mix optimization (**bamboo fiber ≤ 25 mm** constraint) | local + research refs |
| `materials.soil_cement` ◻ | Laterite/soil-cement stabilization design | local, ASTM |
| `materials.aggregate_grading` ◻ | Sieve analysis, grading curve, fineness modulus | BS 812, ASTM C136 |

### 2.4 Hydraulics & Water (`hyd.*`) — 9 live
| Key | Computes | Typical standards/tools |
|-----|----------|-------------------------|
| `hyd.manning` ✅ | Manning open-channel flow: Q, normal depth, velocity, Froude | Manning equation, Chow — Open-Channel Hydraulics |
| `hyd.hydraulic_jump` ✅ | Sequent depth, energy loss, jump classification | Chow — Open-Channel Hydraulics |
| `hyd.pipe_flow` ✅ | Pipe head loss: Darcy / Colebrook / Hazen–Williams | Darcy–Weisbach, Colebrook–White, Hazen–Williams |
| `hyd.rational_runoff` ✅ | Peak runoff (rational method), time of concentration (Kirpich) | Chow — Applied Hydrology |
| `hyd.unit_hydrograph` ✅ | Direct-runoff hydrograph, runoff volume, peak Qp | Chow — Applied Hydrology |
| `hyd.flood_frequency` ✅ | Gumbel flood frequency: Q_T for a return period | Chow — Applied Hydrology |
| `hyd.infiltration` ✅ | Storm losses, Φ-index | Chow — Applied Hydrology |
| `hyd.hydrostatic_pressure` ✅ | Hydrostatic pressure, centroid force, gate force | White — Fluid Mechanics |
| `hyd.venturi_meter` ✅ | Venturi meter: continuity + Bernoulli | White — Fluid Mechanics |
| `hydro.epanet_network` ◻ | Multi-node distribution (pressures, flows) via WNTR/EPANET | EPANET |
| `hydro.culvert_sizing` ◻ | Culvert capacity & sizing | AASHTO, local |
| `hydro.pump_selection` ◻ | Duty point, head-flow matching | manufacturer/standard |

### 2.5 Transportation (`transport.*` + `trn.*`) — 5 live
| Key | Computes |
|-----|----------|
| `transport.pavement_traffic` ✅ | Design traffic: ESALs/day, growth factor, W18 |
| `transport.pavement_flexible` ✅ | Flexible pavement: resilient modulus, AASHTO structural number |
| `transport.pavement_rigid` ✅ | Rigid pavement: Westergaard stresses, stress ratios |
| `trn.vertical_curve` ✅ | Equal-tangent parabolic vertical curve: K, BVC/EVC, turning point |
| `trn.horizontal_curve` ✅ | Horizontal curve + superelevation: R_min, e, V_safe |
| `transport.earthworks` ◻ | Cut/fill volumes, mass haul |

The live pavement modules cite AASHTO Pavement 1993; the curve modules cite the AASHTO Green Book. The old planned keys `transport.flexible_pavement`, `transport.rigid_pavement` and `transport.traffic` are the same scope under the live `transport.pavement_*` keys.

### 2.6 Surveying & Geospatial (`svy.*`) — 3 live
| Key | Computes |
|-----|----------|
| `svy.traverse_bowditch` ✅ | Traverse adjustment (Bowditch), closure, enclosed area |
| `svy.levelling` ✅ | Level network reduction (rise & fall / height of collimation), misclosure, adjustment |
| `svy.circular_curve` ✅ | Circular curve setting-out (Rankine deflection angles) |
| `survey.volumes` ◻ | Volumes from cross-sections |

### 2.7 Quantity Surveying (`qs.*`) — 0 live
| Key | Computes |
|-----|----------|
| `qs.boq` ◻ | Bill of quantities generation |
| `qs.rate_buildup` ◻ | Unit rate build-up |
| `qs.estimate` ◻ | Cost estimate roll-up |

Note: a Bill of Quantities already exists as a **report feature** — lines priced from engine results of the project's saved analyses — not as a compute module, so no `qs.*` key is live.

### 2.8 Environmental & Water Quality (`env.*`) — 4 live
| Key | Computes | Typical standards |
|-----|----------|-------------------|
| `env.do_sag` ✅ | River DO sag (Streeter–Phelps): DO_min, critical deficit/time/distance | Davis — Environmental Engineering |
| `env.sedimentation` ✅ | Discrete (Type I) settling: removal %, overflow rate, required area | Davis — Environmental Engineering, Stokes / Newton drag |
| `env.water_filtration` ✅ | Rapid sand filter sizing: area, actual rate, backwash | Ten States Standards |
| `env.water_disinfection` ✅ | Disinfection CT / chlorine dose | USEPA SWTR, WHO Drinking-water Guidelines |

### 2.9 Mathematics (`math.*`) — 3 live
| Key | Computes | Typical standards |
|-----|----------|-------------------|
| `math.beam_calculus` ✅ | Beam calculus: reactions, M_max, shear/moment areas | Stewart — Calculus |
| `math.linear_system_2x2` ✅ | Two equations: elimination + matrices, det, x, y | Kreyszig — Advanced Engineering Mathematics |
| `math.beam_ode` ✅ | Beam equation: integrate to deflection, δ_mid, slope | Kreyszig — Advanced Engineering Mathematics |

### 2.10 General (`custom.*`) — 1 live
| Key | Computes |
|-----|----------|
| `custom.formula` ✅ | Author-defined calculation: named inputs (value + unit), ordered arithmetic steps with declared units, optional boolean checks — evaluated by a whitelisted AST walker (never `eval()`), unit-checked by `pint` |

`custom.formula` has no Methods-catalog entry by design: it is the authoring tool, not a fixed calculation.

## 3. Example: `geotech.triaxial` worked-calculation trace

The live module is **v0.2.0** and takes **raw bench readings**, not σ₁ directly: 50 mm × 100 mm specimens, proving-ring 2.5 N/div, two specimens (σ₃ = 160 kPa, R = 180 div, ΔL = 5 mm, u = 60 kPa; σ₃ = 300 kPa, R = 305 div, ΔL = 8 mm, u = 100 kPa). The engine reduces the readings (corrected area, deviator force/stress, effective stresses) and fits **both** the effective and the total-stress Mohr–Coulomb envelopes. These are the real values emitted by [`geotech.triaxial`](../services/compute/omniciv_compute/modules/geotechnical/triaxial.py) and pinned by its [golden test](../services/compute/tests/test_triaxial.py):

```
inputs: initial_diameter 50 mm, initial_length 100 mm, proving_ring 2.5 N/div
  specimen 1: cell_pressure 160 kPa, ring_reading 180 div, axial_deformation 5 mm, pore_pressure 60 kPa
  specimen 2: cell_pressure 300 kPa, ring_reading 305 div, axial_deformation 8 mm, pore_pressure 100 kPa

steps: [
  { label:"Initial specimen area", expression:"A₀ = π·D₀²/4",
    substituted:"A₀ = π·(50)²/4 = 1963.50 mm²", value:1963.50, unit:"mm²" },
  { label:"Axial strain at failure (specimen 1)", expression:"εₐ = ΔL/L₀",
    substituted:"εₐ = 5/100 = 0.0500 (5.00 %)", value:0.05 },
  { label:"Corrected area (specimen 1)", expression:"A_c = A₀/(1 − εₐ)",
    substituted:"A_c = 1963.50/(1 − 0.0500) = 2066.84 mm²", value:2066.84, unit:"mm²" },
  { label:"Deviator force (specimen 1)", expression:"P = R·C",
    substituted:"P = 180 × 2.5 = 450.00 N", value:450.00, unit:"N" },
  { label:"Deviator stress (specimen 1)", expression:"q = P/A_c",
    substituted:"q = 450.00/2066.84 × 1000 = 217.72 kPa", value:217.72, unit:"kPa" },
  { label:"Major principal stress (specimen 1)", expression:"σ₁ = σ₃ + q",
    substituted:"σ₁ = 160 + 217.72 = 377.72 kPa", value:377.72, unit:"kPa" },
  { label:"Effective principal stresses (specimen 1)", expression:"σ′ = σ − u",
    substituted:"σ₃′ = 160 − 60 = 100.00 kPa;  σ₁′ = 377.72 − 60 = 317.72 kPa", value:100.00, unit:"kPa" },
  … same reduction for specimen 2 (σ₁ = 657.27 kPa; σ₃′ = 200.00 kPa, σ₁′ = 557.27 kPa) …
  { label:"Effective failure envelope fit", expression:"t = a + s·tan(α)",
    substituted:"least-squares over 2 effective points → slope tan(α) = 0.4110, intercept a = 23.0239 kPa",
    value:null, unit:null, formula_id:"mohr_coulomb_shear" },
  { label:"Effective friction angle", expression:"φ′ = arcsin(tan α)",
    substituted:"φ′ = arcsin(0.4110) = 24.27°", value:24.27, unit:"deg", formula_id:"mohr_coulomb_shear" },
  { label:"Effective cohesion", expression:"c′ = a / cos(φ′)",
    substituted:"c′ = 23.0239/cos(24.27°) = 25.26 kPa", value:25.26, unit:"kPa", formula_id:"mohr_coulomb_shear" },
  { label:"Total (CU) friction angle", expression:"φ_cu = arcsin(tan α)",
    substituted:"φ_cu = arcsin(0.3326) = 19.43°", value:19.43, unit:"deg", formula_id:"mohr_coulomb_shear" },
  { label:"Total (CU) cohesion", expression:"c_cu = a / cos(φ_cu)",
    substituted:"c_cu = 19.4348/cos(19.43°) = 20.61 kPa", value:20.61, unit:"kPa", formula_id:"mohr_coulomb_shear" }
]
→ results: φ′ = 24.27°, c′ = 25.26 kPa, φ_cu = 19.43°, c_cu = 20.61 kPa
```

A user can follow each line with a calculator and confirm the outputs — no number appears that the trace does not derive. The same (s, t) points and fit back the Mohr-circle + envelope plot.

## 4. Adding a module (Module SDK)

A new method needs four artifacts, no core changes:
1. **Pydantic input schema** → `omniciv_compute/schemas/<domain>/<method>.py`
2. **Compute function** (emitting the standard contract incl. `steps[]`) → `omniciv_compute/modules/<domain>/<method>.py`
3. **Formula pack** (LaTeX + citations, machine-readable) → registered in the reference catalog (`formulas` table, seeded by migration) and surfaced per module via its `formula_ids`
4. **Report template** → studio template referencing the module's `output_keys`

Register it by calling `registry.register(...)` in the module file itself and importing the module in its domain `__init__.py` (`omniciv_compute/modules/<domain>/__init__.py`); the top-level `modules/__init__.py` imports every domain, so registration auto-exposes the module to the API, wizard, and RAG automatically.

## 5. Testing requirements per module

- **Golden tests:** known textbook/standard worked examples → exact expected outputs (reproducibility).
- **Unit-safety tests:** wrong units rejected; dimensional mismatch raises.
- **Validator tests:** impossible inputs rejected with correct messages.
- **Trace tests:** `steps[]` reproduces the final result when re-evaluated.

---

*See also: [ARCHITECTURE.md](ARCHITECTURE.md) · [GUARDRAILS.md](GUARDRAILS.md) · [KNOWLEDGE_BASE.md](KNOWLEDGE_BASE.md) · [API_SPEC.md](API_SPEC.md)*
