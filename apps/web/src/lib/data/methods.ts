import type { IconName } from "@/components/ui/Icon";

/**
 * The Methods & Tests catalog — OmniCiv's backbone. Civil engineering is broad,
 * so this is broad on purpose: every department carries MANY methods, not one.
 *
 * Honesty rule (docs/GUARDRAILS.md, [[worked-calculation-requirement]]): a
 * method is only "live" when it is backed by a deterministic, unit-safe,
 * tested engine module that shows its full working. Everything else is
 * "planned" — visible so the catalog reflects the true intended scope, but
 * clearly labelled and never presented as if it computes. The live set grows
 * one verified module at a time.
 */

export type MethodStatus = "live" | "planned";

export type Domain = {
  key: string;
  name: string;
  icon: IconName;
  blurb: string;
};

export type Method = {
  id: string; // url slug, unique across the catalog
  domain: string; // Domain.key
  category: string; // sub-group within the domain (e.g. "Shear strength")
  name: string;
  abbrev?: string;
  standards: string[]; // governing code(s)/reference(s) — cited before any number
  summary: string;
  outputs: string[]; // headline quantities it returns
  status: MethodStatus;
  moduleKey?: string; // engine module key when live
  href?: string; // where "Run" goes when live
};

export const DOMAINS: Domain[] = [
  { key: "geotechnical", name: "Geotechnical", icon: "layers", blurb: "Soil & rock: classification, strength, consolidation, seepage, foundations, slopes." },
  { key: "structural", name: "Structural", icon: "cube", blurb: "Analysis & design of beams, columns, frames, connections in RC and steel." },
  { key: "hydraulics", name: "Water & Hydraulics", icon: "activity", blurb: "Open-channel & pipe flow, hydrology, hydraulic structures, pumps." },
  { key: "transportation", name: "Transportation", icon: "grid", blurb: "Pavement design, highway geometry, materials, traffic & capacity." },
  { key: "materials", name: "Materials", icon: "beaker", blurb: "Concrete, steel, aggregates, bitumen — mix design and acceptance testing." },
  { key: "surveying", name: "Surveying & Geomatics", icon: "target", blurb: "Traverse & levelling reduction, areas, volumes, setting-out." },
  { key: "environmental", name: "Environmental", icon: "sparkle", blurb: "Water supply, wastewater, treatment units, dispersion, solid waste." },
];

/**
 * The catalog. Standards are real and attached to the analysis before results
 * are shown. Two methods are live today (triaxial CD, simply-supported beam);
 * the rest are the honest roadmap.
 */
export const METHODS: Method[] = [
  // ── Geotechnical ─────────────────────────────────────────────────────────
  {
    id: "triaxial-cd",
    domain: "geotechnical",
    category: "Shear strength",
    name: "Triaxial shear strength (CD)",
    abbrev: "CD triaxial",
    standards: ["BS 1377-8", "ASTM D7181"],
    summary: "Fits a Mohr–Coulomb envelope to consolidated-drained triaxial tests to recover the effective strength parameters.",
    outputs: ["φ′", "c′", "Mohr circles + envelope"],
    status: "live",
    moduleKey: "geotech.triaxial",
    href: "/analyses/new?method=triaxial",
  },
  {
    id: "atterberg-limits",
    domain: "geotechnical",
    category: "Classification",
    name: "Atterberg limits & plasticity",
    abbrev: "LL · PL · PI",
    standards: ["BS 1377-2", "ASTM D4318"],
    summary: "Liquid limit, plastic limit and plasticity index, then fines classification on the Casagrande plasticity chart (A-line / U-line).",
    outputs: ["LL", "PL", "PI", "USCS group"],
    status: "planned",
  },
  {
    id: "particle-size",
    domain: "geotechnical",
    category: "Classification",
    name: "Particle-size distribution",
    abbrev: "Sieve + hydrometer",
    standards: ["BS 1377-2", "ASTM D6913", "ASTM D7928"],
    summary: "Grading curve from sieve and hydrometer data, with the characteristic sizes and grading coefficients.",
    outputs: ["D₁₀ D₃₀ D₆₀", "Cᵤ", "C𝒸"],
    status: "planned",
  },
  {
    id: "proctor-compaction",
    domain: "geotechnical",
    category: "Compaction",
    name: "Proctor compaction",
    abbrev: "Standard / Modified",
    standards: ["BS 1377-4", "ASTM D698", "ASTM D1557"],
    summary: "Fits the dry-density vs moisture curve to find the maximum dry density and optimum moisture content.",
    outputs: ["γd,max", "OMC", "Compaction curve"],
    status: "planned",
  },
  {
    id: "triaxial-cu",
    domain: "geotechnical",
    category: "Shear strength",
    name: "Triaxial shear strength (CU)",
    abbrev: "CU triaxial",
    standards: ["BS 1377-8", "ASTM D4767"],
    summary: "Consolidated-undrained triaxial with pore-pressure to get effective and total stress parameters.",
    outputs: ["φ′", "c′", "A-parameter"],
    status: "planned",
  },
  {
    id: "direct-shear",
    domain: "geotechnical",
    category: "Shear strength",
    name: "Direct shear box",
    standards: ["BS 1377-7", "ASTM D3080"],
    summary: "Peak and residual shear strength from a direct shear box across several normal stresses.",
    outputs: ["φ", "c", "τ–σ line"],
    status: "planned",
  },
  {
    id: "oedometer",
    domain: "geotechnical",
    category: "Consolidation",
    name: "Oedometer consolidation",
    standards: ["BS 1377-5", "ASTM D2435"],
    summary: "One-dimensional consolidation: compression indices and the coefficient of consolidation.",
    outputs: ["C𝒸", "Cᵥ", "mᵥ"],
    status: "planned",
  },
  {
    id: "permeability",
    domain: "geotechnical",
    category: "Seepage",
    name: "Permeability (head tests)",
    abbrev: "Constant / falling head",
    standards: ["BS 1377-5", "ASTM D2434"],
    summary: "Hydraulic conductivity from constant-head or falling-head laboratory tests.",
    outputs: ["k"],
    status: "planned",
  },
  {
    id: "cbr",
    domain: "geotechnical",
    category: "Compaction",
    name: "California Bearing Ratio",
    abbrev: "CBR",
    standards: ["BS 1377-4", "ASTM D1883"],
    summary: "Penetration resistance relative to a standard crushed rock, for subgrade and pavement design.",
    outputs: ["CBR %"],
    status: "planned",
  },
  {
    id: "bearing-capacity",
    domain: "geotechnical",
    category: "Foundations",
    name: "Bearing capacity (Terzaghi / Meyerhof)",
    standards: ["Terzaghi 1943", "BS EN 1997-1"],
    summary: "Ultimate and allowable bearing capacity of shallow foundations with bearing-capacity factors.",
    outputs: ["qu", "qall"],
    status: "planned",
  },
  {
    id: "settlement",
    domain: "geotechnical",
    category: "Foundations",
    name: "Foundation settlement",
    standards: ["Boussinesq", "BS EN 1997-1"],
    summary: "Immediate (elastic) plus primary consolidation settlement under a footing.",
    outputs: ["sᵢ", "s𝒸", "s_total"],
    status: "planned",
  },
  {
    id: "slope-stability",
    domain: "geotechnical",
    category: "Slopes",
    name: "Slope stability (Bishop)",
    standards: ["Bishop 1955", "BS 6031"],
    summary: "Factor of safety of a circular slip by the simplified Bishop method of slices.",
    outputs: ["FoS", "Critical circle"],
    status: "planned",
  },

  // ── Structural ───────────────────────────────────────────────────────────
  {
    id: "beam-simply-supported",
    domain: "structural",
    category: "Statics",
    name: "Simply-supported beam (SFD / BMD)",
    abbrev: "Beam statics",
    standards: ["Static equilibrium"],
    summary: "Reactions, shear-force and bending-moment diagrams of a simply-supported beam under point loads and a UDL, from equilibrium alone.",
    outputs: ["R_A R_B", "V(x) diagram", "M(x) diagram", "M_max"],
    status: "live",
    moduleKey: "struct.beam_simply_supported",
    href: "/analyses/new?method=beam",
  },
  {
    id: "continuous-beam",
    domain: "structural",
    category: "Statics",
    name: "Continuous beam (moment distribution)",
    standards: ["Hardy Cross"],
    summary: "Support moments of an indeterminate continuous beam by the moment-distribution method.",
    outputs: ["Support moments", "V, M diagrams"],
    status: "planned",
  },
  {
    id: "rc-beam-flexure",
    domain: "structural",
    category: "RC design",
    name: "RC beam — flexural design",
    standards: ["BS EN 1992-1-1", "ACI 318"],
    summary: "Area of tension (and compression) steel for a rectangular RC section at the ultimate limit state.",
    outputs: ["As", "M_Rd", "x/d"],
    status: "planned",
  },
  {
    id: "rc-beam-shear",
    domain: "structural",
    category: "RC design",
    name: "RC beam — shear design",
    standards: ["BS EN 1992-1-1"],
    summary: "Shear resistance and required links using the variable-strut-inclination method.",
    outputs: ["V_Rd", "Asw/s"],
    status: "planned",
  },
  {
    id: "rc-column",
    domain: "structural",
    category: "RC design",
    name: "RC column (N–M interaction)",
    standards: ["BS EN 1992-1-1", "ACI 318"],
    summary: "Axial-moment interaction capacity of a short rectangular RC column.",
    outputs: ["N_Rd", "M_Rd", "Interaction curve"],
    status: "planned",
  },
  {
    id: "steel-beam",
    domain: "structural",
    category: "Steel design",
    name: "Steel beam (bending & buckling)",
    standards: ["BS EN 1993-1-1", "AISC 360"],
    summary: "Cross-section and lateral-torsional buckling resistance of a hot-rolled steel beam.",
    outputs: ["M_c,Rd", "M_b,Rd"],
    status: "planned",
  },
  {
    id: "steel-column",
    domain: "structural",
    category: "Steel design",
    name: "Steel column (flexural buckling)",
    standards: ["BS EN 1993-1-1"],
    summary: "Compression resistance of a steel column using the buckling reduction curves.",
    outputs: ["N_b,Rd", "λ̄"],
    status: "planned",
  },
  {
    id: "truss-joints",
    domain: "structural",
    category: "Statics",
    name: "Pin-jointed truss",
    abbrev: "Method of joints",
    standards: ["Static equilibrium"],
    summary: "Axial member forces of a statically-determinate truss by resolving at each joint.",
    outputs: ["Member forces", "Reactions"],
    status: "planned",
  },
  {
    id: "beam-deflection",
    domain: "structural",
    category: "Statics",
    name: "Beam deflection (Macaulay)",
    standards: ["Euler–Bernoulli"],
    summary: "Slope and deflection along a beam by double integration with Macaulay brackets.",
    outputs: ["δ(x)", "δ_max"],
    status: "planned",
  },

  // ── Water & Hydraulics ─────────────────────────────────────────────────────
  {
    id: "manning-open-channel",
    domain: "hydraulics",
    category: "Open channel",
    name: "Uniform flow (Manning)",
    standards: ["Manning equation"],
    summary: "Normal depth, velocity and discharge for uniform flow in an open channel of any common section.",
    outputs: ["Q", "v", "y_n"],
    status: "planned",
  },
  {
    id: "specific-energy",
    domain: "hydraulics",
    category: "Open channel",
    name: "Critical flow & specific energy",
    standards: ["Froude / energy"],
    summary: "Critical depth, specific-energy curve and flow regime (sub/supercritical).",
    outputs: ["y_c", "Fr", "E–y curve"],
    status: "planned",
  },
  {
    id: "pipe-flow",
    domain: "hydraulics",
    category: "Pipe flow",
    name: "Pipe head loss (Darcy / Hazen-Williams)",
    standards: ["Darcy–Weisbach", "Colebrook–White"],
    summary: "Friction and minor losses along a pressure pipe, with the friction factor from the Moody/Colebrook relation.",
    outputs: ["h_f", "f", "v"],
    status: "planned",
  },
  {
    id: "rational-runoff",
    domain: "hydraulics",
    category: "Hydrology",
    name: "Peak runoff (Rational method)",
    standards: ["Q = C·i·A"],
    summary: "Peak stormwater flow from catchment area, runoff coefficient and design rainfall intensity.",
    outputs: ["Q_peak"],
    status: "planned",
  },
  {
    id: "weir-orifice",
    domain: "hydraulics",
    category: "Structures",
    name: "Weir & orifice discharge",
    standards: ["BS 3680", "ISO 1438"],
    summary: "Discharge over rectangular/V-notch weirs and through orifices from head and coefficients.",
    outputs: ["Q"],
    status: "planned",
  },
  {
    id: "pump-sizing",
    domain: "hydraulics",
    category: "Structures",
    name: "Pump & system curve",
    standards: ["Affinity laws"],
    summary: "Operating point from the pump and system head curves, plus power and NPSH check.",
    outputs: ["H", "Q_op", "P"],
    status: "planned",
  },

  // ── Transportation ──────────────────────────────────────────────────────
  {
    id: "flexible-pavement",
    domain: "transportation",
    category: "Pavement",
    name: "Flexible pavement (AASHTO 93)",
    standards: ["AASHTO 1993"],
    summary: "Structural number and layer thicknesses for a flexible pavement from traffic (ESALs) and subgrade.",
    outputs: ["SN", "Layer depths"],
    status: "planned",
  },
  {
    id: "rigid-pavement",
    domain: "transportation",
    category: "Pavement",
    name: "Rigid pavement (PCA)",
    standards: ["PCA", "AASHTO 1993"],
    summary: "Concrete slab thickness for a rigid pavement from traffic and support conditions.",
    outputs: ["Slab thickness"],
    status: "planned",
  },
  {
    id: "marshall-mix",
    domain: "transportation",
    category: "Asphalt",
    name: "Marshall asphalt mix design",
    standards: ["ASTM D6927", "Asphalt Institute MS-2"],
    summary: "Optimum bitumen content from stability, flow, air voids and VMA of Marshall specimens.",
    outputs: ["OBC", "Stability", "VMA / VFA"],
    status: "planned",
  },
  {
    id: "sight-distance",
    domain: "transportation",
    category: "Geometry",
    name: "Stopping sight distance",
    standards: ["AASHTO GDHS"],
    summary: "Required stopping sight distance from design speed, grade and driver reaction.",
    outputs: ["SSD"],
    status: "planned",
  },
  {
    id: "horizontal-curve",
    domain: "transportation",
    category: "Geometry",
    name: "Horizontal curve & superelevation",
    standards: ["AASHTO GDHS"],
    summary: "Minimum radius, superelevation and setting-out data for a highway horizontal curve.",
    outputs: ["R_min", "e", "Chainages"],
    status: "planned",
  },
  {
    id: "vertical-curve",
    domain: "transportation",
    category: "Geometry",
    name: "Vertical curve (crest / sag)",
    standards: ["AASHTO GDHS"],
    summary: "Curve length and elevations for a crest or sag vertical curve meeting sight-distance criteria.",
    outputs: ["L", "K", "Elevations"],
    status: "planned",
  },

  // ── Materials ─────────────────────────────────────────────────────────────
  {
    id: "concrete-mix-design",
    domain: "materials",
    category: "Concrete",
    name: "Concrete mix design",
    standards: ["BS 8500", "ACI 211.1"],
    summary: "Cement, water, aggregate and admixture proportions for a target strength and workability.",
    outputs: ["Mix proportions", "w/c"],
    status: "planned",
  },
  {
    id: "concrete-strength",
    domain: "materials",
    category: "Concrete",
    name: "Compressive strength (cube / cylinder)",
    standards: ["BS EN 12390-3", "ASTM C39"],
    summary: "Characteristic compressive strength with statistical acceptance from a set of specimens.",
    outputs: ["f_ck", "Std dev"],
    status: "planned",
  },
  {
    id: "slump-workability",
    domain: "materials",
    category: "Concrete",
    name: "Slump & workability class",
    standards: ["BS EN 12350-2", "ASTM C143"],
    summary: "Slump measurement mapped to the consistence class for the specified concrete.",
    outputs: ["Slump", "Class"],
    status: "planned",
  },
  {
    id: "aggregate-grading",
    domain: "materials",
    category: "Aggregate",
    name: "Aggregate grading & properties",
    standards: ["BS EN 933", "ASTM C136"],
    summary: "Grading, fineness modulus and physical properties of fine and coarse aggregate.",
    outputs: ["Grading", "FM"],
    status: "planned",
  },
  {
    id: "steel-tensile",
    domain: "materials",
    category: "Steel",
    name: "Steel tensile test",
    standards: ["BS EN ISO 6892-1", "ASTM E8"],
    summary: "Yield, ultimate strength and ductility from a tensile coupon.",
    outputs: ["f_y", "f_u", "Elongation"],
    status: "planned",
  },

  // ── Surveying & Geomatics ────────────────────────────────────────────────
  {
    id: "traverse-adjustment",
    domain: "surveying",
    category: "Control",
    name: "Traverse (Bowditch adjustment)",
    standards: ["Bowditch rule"],
    summary: "Closes and adjusts a traverse, distributing the misclosure to give adjusted coordinates.",
    outputs: ["Coordinates", "Misclosure"],
    status: "planned",
  },
  {
    id: "level-reduction",
    domain: "surveying",
    category: "Levelling",
    name: "Levelling reduction",
    abbrev: "Rise & fall / HPC",
    standards: ["Rise-and-fall", "HPC"],
    summary: "Reduces a level book to reduced levels with the arithmetic checks.",
    outputs: ["Reduced levels", "Checks"],
    status: "planned",
  },
  {
    id: "area-coordinates",
    domain: "surveying",
    category: "Computation",
    name: "Area by coordinates",
    standards: ["Cross-product / Simpson"],
    summary: "Area of a closed figure from coordinates, or of an irregular boundary by Simpson's rule.",
    outputs: ["Area"],
    status: "planned",
  },
  {
    id: "earthwork-volumes",
    domain: "surveying",
    category: "Computation",
    name: "Earthwork volumes",
    abbrev: "End-area / prismoidal",
    standards: ["End-area", "Prismoidal"],
    summary: "Cut-and-fill volumes between cross-sections by the end-area and prismoidal formulae.",
    outputs: ["Volume", "Mass haul"],
    status: "planned",
  },
  {
    id: "curve-setting-out",
    domain: "surveying",
    category: "Setting-out",
    name: "Circular curve setting-out",
    standards: ["Deflection angles"],
    summary: "Tangent, curve data and deflection angles to set out a circular horizontal curve.",
    outputs: ["T, L", "Deflection angles"],
    status: "planned",
  },

  // ── Environmental ─────────────────────────────────────────────────────────
  {
    id: "water-demand",
    domain: "environmental",
    category: "Water supply",
    name: "Water demand & storage",
    standards: ["Design manuals"],
    summary: "Population-based demand, peak factors and service-reservoir storage sizing.",
    outputs: ["Demand", "Storage"],
    status: "planned",
  },
  {
    id: "sewer-design",
    domain: "environmental",
    category: "Wastewater",
    name: "Sewer design (self-cleansing)",
    standards: ["Manning", "Sewers for Adoption"],
    summary: "Diameter and gradient for a gravity sewer meeting self-cleansing velocity at design flow.",
    outputs: ["Diameter", "Gradient", "v"],
    status: "planned",
  },
  {
    id: "activated-sludge",
    domain: "environmental",
    category: "Treatment",
    name: "Activated sludge sizing",
    standards: ["Metcalf & Eddy"],
    summary: "Aeration-tank volume, sludge age and oxygen demand from BOD loading.",
    outputs: ["Volume", "SRT", "O₂ demand"],
    status: "planned",
  },
  {
    id: "sedimentation-tank",
    domain: "environmental",
    category: "Treatment",
    name: "Sedimentation tank",
    standards: ["Overflow rate"],
    summary: "Surface area and dimensions of a settling tank from the design overflow rate.",
    outputs: ["Area", "Dimensions"],
    status: "planned",
  },
  {
    id: "gaussian-plume",
    domain: "environmental",
    category: "Air",
    name: "Air dispersion (Gaussian plume)",
    standards: ["Pasquill–Gifford"],
    summary: "Ground-level pollutant concentration downwind of a stack under a stability class.",
    outputs: ["Concentration"],
    status: "planned",
  },
];

// ── Selectors ────────────────────────────────────────────────────────────────

export function getDomain(key: string): Domain | undefined {
  return DOMAINS.find((d) => d.key === key);
}

export function getMethod(id: string): Method | undefined {
  return METHODS.find((m) => m.id === id);
}

export function methodsByDomain(key: string): Method[] {
  return METHODS.filter((m) => m.domain === key);
}

export function liveMethods(): Method[] {
  return METHODS.filter((m) => m.status === "live");
}

export const CATALOG_STATS = {
  total: METHODS.length,
  live: METHODS.filter((m) => m.status === "live").length,
  domains: DOMAINS.length,
};

/** Live-method lookup by engine module key (used by the analysis wizard). */
export function methodByModuleKey(moduleKey: string): Method | undefined {
  return METHODS.find((m) => m.moduleKey === moduleKey);
}
