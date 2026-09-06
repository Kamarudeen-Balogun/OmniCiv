/**
 * Shared shapes for compute-engine output as the UI consumes it. These mirror
 * the deterministic Python engine's response (services/compute) — the UI never
 * derives numbers, it only renders what the engine returns, including the
 * step-by-step Worked Calculation that makes every result cross-checkable.
 */

export type CalcStep = {
  label: string;
  expression: string; // symbolic form (LaTeX-ish source)
  substituted?: string; // same formula with actual values + units
  value?: number | null;
  unit?: string | null;
  citation?: string | null; // e.g. "BS 1377-8, cl. 4.2"
  formulaId?: string | null;
  note?: string | null; // rounding / assumption
};

export type ComputeCheck = {
  name: string;
  passed: boolean;
  detail: string;
};

export type ResultValue = {
  key: string; // engine key, e.g. "phi_prime"
  symbol: string; // display symbol, e.g. "φ′"
  label: string; // human label, e.g. "Effective friction angle"
  value: number;
  unit: string;
  classification: "result" | "intermediate";
};

/**
 * A declared quantity in the analysis — the nomenclature. Every symbol used in
 * the worked steps is defined here first (correct engineering notation, its
 * meaning, and its value), so the derivation reads like a proper hand
 * calculation: state the parameters, then compute.
 */
export type Parameter = {
  symbol: string; // LaTeX source, e.g. "\\sigma_3", "\\varphi'"
  name: string; // "Confining (cell) pressure"
  value?: string | number | null; // given or derived value (string allows "100, 200" across tests)
  unit?: string | null;
  role: "given" | "derived"; // measured/assumed input vs. computed quantity
  note?: string | null;
};

/**
 * Plot data emitted by the engine for a result. A discriminated union (on
 * `kind`) so the UI can render the right diagram; grows as modules add more.
 */
export type MohrPlot = {
  kind: "mohr_circles";
  unit: string; // stress unit, e.g. "kPa"
  circles: { sigma3: number; sigma1: number; label?: string }[];
  phi: number; // (primary) friction angle, degrees — effective φ′ for a CU test
  cohesion: number; // (primary) cohesion, in `unit` — effective c′ for a CU test
  // Optional second envelope. A CU triaxial reduces to BOTH an effective (σ′)
  // envelope — the primary layer above — and a total (σ) envelope; when these
  // are present the renderer overlays the total circles + envelope on the same
  // axes. Absent for a single-envelope test, so older plots render unchanged.
  totalCircles?: { sigma3: number; sigma1: number; label?: string }[];
  phiTotal?: number; // total (CU) friction angle φ_cu, degrees
  cohesionTotal?: number; // total (CU) cohesion c_cu, in `unit`
  primaryLabel?: string; // legend for the primary layer, e.g. "Effective (σ′)"
  secondaryLabel?: string; // legend for the secondary layer, e.g. "Total (σ)"
};

/** Shear-force & bending-moment diagram for a 1-D beam.
 *
 * Generalised to ANY prismatic beam — determinate (simply-supported, overhang,
 * cantilever) or indeterminate (continuous, propped-cantilever, fixed-fixed) —
 * under point loads, partial/trapezoidal distributed bands and applied couples.
 * When flexural rigidity EI is supplied the engine also returns the deflected
 * shape. Older fields (`udl`, reactions without `moment`) are kept so
 * previously-stored results still render; the renderer prefers `distributedLoads`
 * and falls back to `udl` only when the band list is empty. */
export type BeamPlot = {
  kind: "beam_diagram";
  length: number; // span L
  lengthUnit: string; // "m"
  forceUnit: string; // "kN"
  momentUnit: string; // "kN·m"
  supports: { position: number; kind: "pin" | "roller" | "fixed" }[];
  pointLoads: { position: number; magnitude: number }[];
  // Distributed-load bands: uniform when wStart === wEnd, else trapezoidal/triangular.
  distributedLoads?: { start: number; end: number; wStart: number; wEnd: number }[];
  udl?: { w: number; from: number; to: number } | null; // legacy single full-span UDL
  appliedMoments?: { position: number; magnitude: number }[]; // couples, CCW +
  // `moment` present (a fixing moment, CCW +) on a fixed-support reaction.
  reactions: { position: number; value: number; label: string; moment?: number | null }[];
  shear: { x: number; v: number }[]; // sampled V(x); duplicate x = a jump
  moment: { x: number; m: number }[]; // sampled M(x); duplicate x = a couple step
  maxMoment: { x: number; m: number }; // governing extreme (signed; negative = hogging)
  maxHogging?: { x: number; m: number } | null; // hogging peak when both regions exist
  contraflexure?: number[]; // interior x where M = 0
  // Deflected shape δ(x), present only when flexural rigidity EI resolves (given
  // directly, as E·I, or from a section). `y` is downward-positive in `deflectionUnit`.
  deflection?: { x: number; y: number }[];
  maxDeflection?: { x: number; y: number } | null; // signed peak (downward +)
  deflectionUnit?: string; // "mm"
};

/**
 * Casagrande plasticity chart for Atterberg limits. Carries the plotted soil
 * point (w_L, I_P), the two reference lines (A-line, U-line) as slope/intercept
 * so the renderer draws them itself, and the flow-line sub-plot (the LL trials
 * in w–log₁₀N space plus the least-squares fit) so both diagrams are verifiable.
 */
export type PlasticityPlot = {
  kind: "plasticity_chart";
  unit: string; // "%"
  point: { ll: number; pi: number }; // the classified soil at (w_L, I_P)
  classification: string; // USCS group symbol, e.g. "CL"
  description: string; // plain-language name, e.g. "lean clay"
  aLine: { slope: number; ll0: number }; // I_P = slope·(w_L − ll0)
  uLine: { slope: number; ll0: number };
  flow: {
    points: { blows: number; water: number }[];
    fit: { slope: number; intercept: number }; // w = slope·log₁₀N + intercept
    ll: number; // liquid limit read at N = 25
  };
};

/**
 * Proctor compaction curve for module geotech.compaction. Carries the measured
 * points (dry density derived per trial), the fitted parabola ρd = a·w² + b·w + c,
 * its peak (OMC, MDD), and the zero-air-voids parameters (Gs, ρw) so the renderer
 * draws the ρd,zav = Gs·ρw/(1 + Gs·w/100) ceiling itself — every curve verifiable.
 */
export type CompactionPlot = {
  kind: "compaction_curve";
  unit: string; // dry-density unit, e.g. "Mg/m³"
  points: { water: number; dryDensity: number }[];
  fit: { a: number; b: number; c: number }; // ρd = a·w² + b·w + c (a < 0)
  peak: { omc: number; mdd: number }; // vertex of the parabola
  zav: { gs: number; waterDensity: number }; // zero-air-voids line inputs
};

/**
 * Particle-size distribution (grading) curve for geotech.particle_size. Carries
 * the measured (size, percent-passing) points for a semi-log plot, the read-off
 * characteristic sizes D10/D30/D60 (for crosshairs), the gravel/sand/fines split,
 * and the boundary apertures so the renderer can draw the fraction dividers.
 */
export type GradingPlot = {
  kind: "grading_curve";
  unit: string; // aperture unit, e.g. "mm"
  points: { size: number; passing: number }[]; // ascending by size
  dValues: { d10: number | null; d30: number | null; d60: number | null };
  fractions: { gravel: number; sand: number; fines: number };
  boundaries: { fines: number; sandGravel: number };
};

/**
 * Direct-shear failure envelope for geotech.direct_shear. Carries the measured
 * (σₙ, τ) stress points and the fitted straight Coulomb envelope τ = m·σₙ + b as
 * slope/intercept, so the renderer draws the line itself over the tested range —
 * the friction angle (slope) and cohesion (intercept) are read straight off it.
 */
export type ShearEnvelopePlot = {
  kind: "shear_envelope";
  unit: string; // stress unit, e.g. "kPa"
  points: { sigma: number; tau: number }[];
  fit: { slope: number; intercept: number }; // τ = slope·σₙ + intercept
};

/**
 * Reinforced-concrete flexural section for struct.rc_beam_flexure. Carries the
 * section shape (rectangular or T/L flanged) and design code (EC2 or ACI), the
 * geometry (b, d — plus b_f/h_f/b_w for flanged sections), the solved
 * neutral-axis depth x and stress-block depth λx (a = β₁x for ACI), the lever
 * arm z, the concrete stress-block intensity (η·f_cd, or 0.85f′_c), the internal
 * force couple (F_c, F_s — plus F_sc for a doubly-reinforced section) and the
 * ultimate/steel strains — enough for the renderer to draw the section, the
 * rectangular stress block, the compression steel and the couple without
 * deriving anything itself.
 */
export type RcSectionPlot = {
  kind: "rc_section";
  shape?: string; // "rectangular" | "T" | "L"
  code?: string; // "EC2" | "ACI"
  mode?: string; // solve_for: "moment" (analysis) | "steel" (design)
  b: number;
  d: number;
  bf?: number | null; // effective flange width (T/L)
  hf?: number | null; // flange thickness (T/L)
  bw?: number | null; // web width (T/L)
  x: number; // neutral-axis depth
  lambdaX: number; // stress-block depth (λ·x for EC2, β₁·c for ACI)
  z: number; // lever arm
  dPrime?: number | null; // depth to compression steel d' (doubly-reinforced)
  AsPrime?: number | null; // compression steel area A_s' (doubly-reinforced)
  fcd: number; // design concrete strength
  etaFcd: number; // stress-block intensity η·f_cd (or 0.85 f′_c)
  Fc: number; // concrete compression resultant
  Fs: number; // steel tension resultant
  Fsc?: number | null; // compression-steel resultant (doubly-reinforced)
  phi?: number | null; // ACI strength-reduction factor φ
  epsCu: number; // ultimate concrete strain ε_cu
  epsS: number; // tension-steel strain ε_s (ε_t for ACI)
  epsYd: number; // steel design yield strain ε_yd (ε_ty for ACI)
  lengthUnit: string; // "mm"
  stressUnit: string; // "MPa"
  forceUnit: string; // "kN"
};

/**
 * Strut-and-tie truss for struct.rc_beam_shear. Carries the web geometry (b_w, d,
 * lever arm z), the governing strut angle θ (EC2) and the solved resistances, so
 * the renderer draws the inclined concrete struts, the vertical link ties and the
 * tension/compression chords without deriving anything itself. ACI (no variable
 * strut) leaves θ null and the renderer draws a fixed 45° reference truss.
 */
export type ShearTrussPlot = {
  kind: "shear_truss";
  code: string; // "EC2" | "ACI"
  shape: string; // "rectangular" | "T" | "L"
  bw: number; // web width (governs shear)
  d: number; // effective depth
  z: number; // lever arm (0.9d for EC2, d for ACI)
  thetaDeg?: number | null; // strut inclination θ (EC2; null for ACI)
  VRd?: number | null; // shear resistance (kN)
  VEd?: number | null; // design shear demand (kN; design mode)
  aswS?: number | null; // link intensity A_sw/s (mm²/mm)
  mode: string; // solve_for: "capacity" (analysis) | "links" (design)
  lengthUnit: string; // "mm"
  forceUnit: string; // "kN"
};

/**
 * Open-channel cross-section for hyd.manning. Carries the section shape and its
 * geometry — a trapezoidal family (bottom width b, flow depth y, side slope z)
 * or a circular pipe of given diameter running part-full — plus the solved
 * hydraulic quantities (flow area A, wetted perimeter P, hydraulic radius R, top
 * width T, Froude number and the regime it implies), so the renderer draws the
 * section, the water body and the wetted perimeter without deriving anything.
 */
export type ChannelSectionPlot = {
  kind: "channel_section";
  shape: string; // "trapezoidal" | "rectangular" | "triangular" | "circular"
  b: number; // bottom width (0 for circular/triangular)
  y: number; // flow (normal) depth
  sideSlope: number; // z (horizontal run per unit rise; 0 for circular/rectangular)
  diameter?: number; // pipe diameter D (circular only)
  topWidth: number; // free-surface width T
  area: number; // flow area A
  wettedPerimeter: number; // P
  hydraulicRadius: number; // R = A/P
  froude: number; // Froude number Fr
  regime: string; // "subcritical" | "critical" | "supercritical"
  lengthUnit: string; // "m"
};

/**
 * Concrete compressive-strength result for mat.concrete_strength. Carries each
 * specimen's reduced strength as a bar, plus the sample mean, the estimated
 * characteristic strength and the (optional) specified target — so the renderer
 * draws the strength bars against the mean/characteristic/target reference lines
 * without deriving anything itself.
 */
export type ConcreteStrengthPlot = {
  kind: "concrete_strength";
  unit: string; // "MPa"
  bars: { label: string; strength: number }[];
  mean: number; // sample mean f_cm
  characteristic: number | null; // estimated f_ck (null when n<2)
  target: number | null; // specified f_ck, when a class is given
};

/**
 * Closed-loop traverse plan for svy.traverse_bowditch. Carries both rings so the
 * renderer draws the survey itself: the `raw` (unadjusted) ring, whose last point
 * fails to return to the start by the linear misclosure, and the `adjusted`
 * (Bowditch-corrected) polygon, which closes. Station labels ride on the adjusted
 * vertices. Nothing is derived in the UI — the gap it draws IS the misclosure.
 */
export type TraversePlot = {
  kind: "traverse";
  unit: string; // length unit, e.g. "m"
  adjusted: { e: number; n: number; label: string }[]; // closed polygon vertices, in order
  raw: { e: number; n: number }[]; // open ring: start + each leg end; last is the non-closing return
  start: { e: number; n: number };
  misclosure: number; // length of the closing gap, in `unit`
};

/**
 * Equal-tangent parabolic vertical curve for trn.vertical_curve. Carries the
 * three control points (BVC, PVI, EVC), the two grades, the high/low turning
 * point (with an `interior` flag — false when the grades don't reverse and the
 * extreme is an endpoint), and the sampled elevation profile so the renderer
 * draws the parabola, the incoming/outgoing tangents and the turning point
 * without deriving anything itself.
 */
export type VerticalCurvePlot = {
  kind: "vertical_curve";
  curveType: string; // "crest" | "sag"
  stationUnit: string; // "m"
  elevationUnit: string; // "m"
  g1: number; // incoming grade, percent
  g2: number; // outgoing grade, percent
  bvc: { station: number; elevation: number };
  pvi: { station: number; elevation: number };
  evc: { station: number; elevation: number };
  turning: { station: number; elevation: number; interior: boolean };
  profile: { station: number; elevation: number }[]; // BVC → EVC, ascending
};

/**
 * Streeter–Phelps dissolved-oxygen sag for env.do_sag. Carries the saturation
 * level (the reference line the deficit is measured from), the mix-point (initial)
 * and critical (sag-bottom) states, the sampled DO-vs-time profile, and — when a
 * stream velocity is given — the velocity in km/day and the critical distance, so
 * the renderer can draw the sag curve, the saturation line and the critical point
 * (optionally against a distance axis) without deriving anything itself.
 */
export type DoSagPlot = {
  kind: "do_sag";
  timeUnit: string; // "day"
  doUnit: string; // "mg/L"
  doSat: number; // saturation DO — the reference line
  initial: { t: number; do: number }; // mix point (t = 0)
  critical: { t: number; do: number; deficit: number }; // bottom of the sag
  velocity: number | null; // stream velocity in km/day (null when not given)
  distanceUnit: string; // "km"
  criticalDistance: number | null; // x_c = u·t_c (null when no velocity)
  profile: { t: number; do: number }[]; // mix point → recovery, ascending in t
};

/**
 * Hydraulic-jump specific-energy diagram for hyd.hydraulic_jump. Carries the
 * unit discharge, the E–y curve sampled along both limbs, the critical point
 * (the nose of the curve), and the upstream/downstream states with their Froude
 * numbers and specific energies — so the renderer draws the classic C-shaped
 * specific-energy curve, marks the supercritical y₁ and subcritical y₂ on their
 * respective limbs, and shows the energy loss ΔE as the horizontal gap, without
 * deriving anything itself.
 */
export type HydraulicJumpPlot = {
  kind: "hydraulic_jump";
  depthUnit: string; // "m"
  energyUnit: string; // "m"
  discharge: number; // unit discharge q (m²/s)
  critical: { depth: number; energy: number }; // nose: (E_min, y_c)
  upstream: { depth: number; energy: number; froude: number; label: string }; // y₁ (supercritical)
  downstream: { depth: number; energy: number; froude: number; label: string }; // y₂ (subcritical)
  energyLoss: number; // ΔE = E₁ − E₂
  jumpType: string; // USBR/Chow class, e.g. "oscillating jump"
  curve: { depth: number; energy: number }[]; // E(y) samples, ascending in depth
};

/**
 * Simple circular horizontal curve set out by deflection angles
 * (svy.circular_curve). Carries the plan-frame geometry — the centre, the two
 * tangent points PC and PT, the PI (apex) and the mid-curve point MC, the sampled
 * arc, and the external/mid-ordinate offsets — plus the full setting-out schedule
 * (a peg at each whole chainage with its arc distance, deflection angle in decimal
 * degrees and d°m′s″, chord from PC and plan coordinates), so the renderer draws
 * the plan and tabulates the schedule without deriving anything itself.
 */
export type CircularCurvePlot = {
  kind: "circular_curve";
  lengthUnit: string; // "m"
  radius: number;
  deflectionAngle: number; // Δ, degrees
  center: { x: number; y: number };
  pc: { x: number; y: number; station: number }; // point of curvature (back tangent point)
  pt: { x: number; y: number; station: number }; // point of tangency (forward tangent point)
  pi: { x: number; y: number; station: number }; // point of intersection (apex)
  mc: { x: number; y: number; station: number }; // mid-curve point
  chordMid: { x: number; y: number }; // midpoint of the long chord
  arc: { x: number; y: number }[]; // PC → PT along the curve
  pegs: {
    station: number;
    arc: number; // arc distance from PC
    deflection: number; // decimal degrees from the back tangent
    deflectionDms: string; // d°mm′ss″
    chord: number; // straight chord from PC
    x: number;
    y: number;
    kind: string; // "pc" | "peg" | "pt"
  }[];
  external: number; // E — PI to mid-curve
  midOrdinate: number; // M — long chord to mid-curve
};

/**
 * Slenderness / strength curve for struct.column_buckling. Places this column on
 * the buckling envelope: the ideal Euler branch, the yield (squash) cap and — for
 * a code run — the EC3/AISC reduction curve, with a marker at the analysed column.
 * Normalised (χ vs λ̄, with the Euler branch χ = 1/λ̄² and the yield cap χ = 1)
 * whenever a yield strength is known; otherwise the dimensional Euler hyperbola
 * (σ_cr = π²E/λ² vs λ), so the renderer draws the whole picture without deriving
 * anything itself.
 */
export type ColumnCurvePlot = {
  kind: "column_curve";
  title: string;
  curve: "euler" | "ec3" | "aisc"; // which reduction curve the code branch draws
  normalized: boolean; // true → χ-vs-λ̄ axes; false → σ_cr-vs-λ (pure Euler, no f_y)
  xLabel: string;
  yLabel: string;
  eulerCurve: { x: number; y: number }[]; // ideal branch (χ = 1/λ̄² or σ_cr = π²E/λ²)
  codeCurve: { x: number; y: number }[] | null; // EC3/AISC reduction curve (null for pure Euler)
  yieldCut: number | null; // squash cap χ = 1 (normalised only)
  marker: { x: number; y: number; label: string }; // this column's (λ̄, χ) or (λ, σ_cr)
  shape?: string; // "custom" | "rectangular" | "solid_circular" | "hollow_circular"
  diameter?: number | null; // outer diameter D (circular sections)
};

/**
 * RC column axial–moment (N–M) interaction diagram — the strength envelope of a
 * short RC column section. Each point on the curve is a different neutral-axis
 * depth found from strain compatibility; the anchors are the squash load, the
 * balanced point, pure bending and pure tension. The marker is either the
 * demand/capacity point (moment mode) or the demand pair (check mode).
 */
export type RcInteractionPlot = {
  kind: "rc_interaction";
  code: string; // "EC2" | "ACI"
  shape: string; // "rectangular" | "circular"
  mode: string; // "moment" | "check"
  b: number | null;
  h: number | null;
  D: number | null;
  curve: { M: number; N: number }[];
  anchors: {
    squash: { M: number; N: number }; // design squash (ACI: after axial cap)
    squashNominal: { M: number; N: number }; // pure axial N₀ (M = 0)
    balanced: { M: number; N: number }; // extreme steel yields as concrete crushes
    pureBending: { M: number; N: number }; // N = 0
    pureTension: { M: number; N: number }; // M = 0, all steel in tension
  };
  marker: { M: number; N: number; label: string };
  momentUnit: string;
  axialUnit: string;
};

export type PlotSpec =
  | MohrPlot
  | BeamPlot
  | PlasticityPlot
  | CompactionPlot
  | GradingPlot
  | ShearEnvelopePlot
  | RcSectionPlot
  | ShearTrussPlot
  | ChannelSectionPlot
  | ConcreteStrengthPlot
  | TraversePlot
  | VerticalCurvePlot
  | DoSagPlot
  | HydraulicJumpPlot
  | CircularCurvePlot
  | ColumnCurvePlot
  | RcInteractionPlot;

export type Provenance = {
  moduleKey: string;
  moduleVersion: string;
  formulaId: string;
  formulaLatex: string;
  standard: string;
};

/** A complete, self-contained worked analysis result. */
export type WorkedExample = {
  title: string;
  summary: string;
  status: "ok" | "anomaly" | "validation_error";
  inputs: { label: string; value: string }[];
  parameters?: Parameter[];
  results: ResultValue[];
  assumptions: string[];
  steps: CalcStep[];
  plot?: PlotSpec | null;
  checks: ComputeCheck[];
  provenance: Provenance;
};
