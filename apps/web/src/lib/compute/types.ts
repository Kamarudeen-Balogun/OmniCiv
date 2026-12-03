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
 * When the adjustment is withheld (`withheld: true`, e.g. the raw closure
 * failed the project limit), `adjusted` is null and only the raw ring is drawn.
 */
export type TraversePlot = {
  kind: "traverse";
  unit: string; // length unit, e.g. "m"
  adjusted: { e: number; n: number; label: string }[] | null; // closed polygon vertices, in order; null when withheld
  raw: { e: number; n: number }[]; // open ring: start + each leg end; last is the non-closing return
  start: { e: number; n: number };
  misclosure: number; // length of the closing gap, in `unit`
  withheld?: boolean; // true when no Bowditch adjustment was performed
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

/**
 * Bearing-capacity design chart for geotech.bearing_capacity. Carries the
 * ultimate bearing pressure q_ult swept against the footing width B (so the
 * renderer draws how capacity grows with size), a marker at the analysed /
 * required width, and the three-term split of q_ult at that point (cohesion +
 * surcharge + self-weight) for a stacked-bar breakdown — enough to draw the
 * whole picture without the UI deriving anything. `method`/`shape`/`mode` label
 * the run (Terzaghi/Meyerhof/EC7; strip/square/circular/rectangular;
 * capacity/footing_size).
 */
export type BearingCapacityPlot = {
  kind: "bearing_capacity";
  method: string; // "terzaghi" | "meyerhof" | "ec7"
  shape: string; // "strip" | "square" | "circular" | "rectangular"
  mode: string; // solve_for: "capacity" | "footing_size"
  B: number; // analysed / required footing width (diameter for circular)
  Df: number | null; // founding depth (null on pre-change stored runs / fallbacks)
  L: number | null; // footing length (rectangular) — B for square, B for strip stand-in; null when unknown
  curve: { b: number; qUlt: number }[]; // q_ult(B) sweep, ascending in b
  marker: { b: number; qUlt: number; label: string }; // operating point
  terms: { cohesion: number; surcharge: number; selfWeight: number }; // q_ult split at B
  qUnit: string; // "kPa"
  bUnit: string; // "m"
};

/**
 * Footing plan for struct.pad_footing. One plan view: the footing outline
 * B×L, the column, the bending section at the column face (the column
 * outline itself), the one-way shear section at d from the face, and the
 * punching perimeter at the code's offset — BS 8110 1.5d (square-cornered),
 * EC2 2d (rounded corners of radius 2d), ACI d/2 (square-cornered). Every
 * dimension is a value the engine run already computed; the renderer draws
 * them and derives nothing. `onewayInsideB/L` say whether that direction's
 * d-offset section falls inside the footing at all (a short cantilever can
 * put it outside — the renderer omits that direction's lines, never draws
 * them as if they were there). `qApplied`/`mFace`/`asReq`/`utilisation`
 * are the run's own results, carried so the caption can cite them.
 * `h` is the overall depth the run was supplied (null when it was not —
 * design mode may omit it); the 3D view draws the block to h when present
 * and falls back to d, with the disclosure, when it is null. The 2D plan
 * has no depth and ignores h.
 */
export type FootingPlanPlot = {
  kind: "footing_plan";
  code: string; // "BS8110" | "EC2" | "ACI"
  mode: string; // solve_for: "design" | "check"
  B: number; // footing width, mm
  L: number; // footing length, mm
  bc: number; // column width, mm
  hc: number; // column depth, mm
  d: number; // effective depth, mm
  h: number | null; // overall depth, mm — null when not supplied
  unit: string; // "mm"
  cantileverB: number; // overhang past the column face, B-direction, mm
  cantileverL: number; // overhang past the column face, L-direction, mm
  onewayOffset: number; // one-way shear section at this distance from the face, mm (= d)
  onewayInsideB: boolean;
  onewayInsideL: boolean;
  punchOffset: number; // punching perimeter offset from the column face, mm
  punchPerimeter: number; // mm — the perimeter the checks used
  punchCornerRadius: number; // mm (2d for EC2, 0 for BS 8110 / ACI)
  punchWidth: number; // mm (bc + 2·offset)
  punchLength: number; // mm (hc + 2·offset)
  qApplied: number; // kPa
  mFace: number; // kN·m/m
  asReq: number; // mm²/m
  utilisation: number;
};

/**
 * Lateral earth-pressure distribution for geotech.lateral_earth_pressure.
 * Carries the pressure-vs-depth profile (split into the effective earth pressure
 * and the hydrostatic water pressure, plus their sum) so the renderer draws the
 * classic triangular/trapezoidal pressure diagram down the back of the wall, the
 * resultant thrust with its line of action and inclination, the active
 * tension-crack depth (when cohesion opens one), and — for a wall-stability run —
 * the gravity wall's factors of safety and base bearing pressures, without the UI
 * deriving anything itself. `method`/`condition`/`mode` label the run
 * (Rankine/Coulomb; active/passive/at-rest; thrust/wall_stability).
 */
export type EarthPressurePlot = {
  kind: "earth_pressure";
  method: string; // "rankine" | "coulomb"
  condition: string; // "active" | "passive" | "at_rest"
  mode: string; // solve_for: "thrust" | "wall_stability"
  H: number; // retained height
  profile: { z: number; earth: number; water: number; total: number }[]; // top → base
  resultant: { P: number; Ph: number; Pv: number; yBar: number; inclDeg: number };
  zCrack: number | null; // active tension-crack depth (null when none)
  components: { soil: number; water: number }; // thrust split
  wall?: {
    B: number;
    H: number;
    W: number;
    fsOverturning: number | null;
    fsSliding: number | null;
    e: number; // resultant eccentricity
    qToe: number;
    qHeel: number;
  } | null;
  pressureUnit: string; // "kPa"
  depthUnit: string; // "m"
  thrustUnit: string; // "kN/m"
};

/**
 * Slope-stability analysis for geotech.slope_stability. One shape covers the
 * three methods (a `method` discriminant selects which fields are populated), so
 * the renderer draws the right picture without the UI deriving anything:
 *   • infinite — the FS-vs-slope-angle curve with the operating slope marked;
 *   • planar   — the FS-vs-trial-plane-angle curve with the critical plane, plus
 *                the wedge geometry (height and horizontal run);
 *   • slices   — the slope polyline, the trial slip circle and its daylighting
 *                arc, and the vertical slices, with both the Fellenius and Bishop
 *                factors of safety.
 * For a critical-height run the limiting height/depth `Hc` and the target FS are
 * also carried so the renderer can annotate the solved dimension.
 */
export type SlopeStabilityPlot = {
  kind: "slope_stability";
  method: "infinite" | "planar" | "slices";
  mode: string; // solve_for: "fos" | "critical_height"
  slopeAngleDeg: number;
  // infinite
  fsVsAngle?: { angleDeg: number; FS: number }[];
  z?: number | null; // slip depth
  operating?: { angleDeg?: number | null; FS: number | null };
  // planar
  fsVsTheta?: { thetaDeg: number; FS: number }[];
  thetaCritDeg?: number | null;
  // slices
  ground?: { x: number; y: number }[];
  circle?: { cx: number; cy: number; R: number };
  slices?: { x: number; alphaDeg: number; h: number; W: number; u: number }[];
  geom?: { cx: number; cy: number; R: number; xEntry: number; xExit: number; H: number; run: number };
  fsFellenius?: number | null;
  fsBishop?: number | null;
  // planar / slices share these
  H?: number | null; // slope height
  run?: number | null; // horizontal run of the face
  // critical-height run
  targetFs?: number | null;
  Hc?: number | null; // solved critical height / depth
  given?: number | null; // the height/depth as configured
  lengthUnit?: string; // "m"
};

/**
 * Horizontal-curve design chart for trn.horizontal_curve. Carries the required
 * super-elevation swept against radius at the reference speed (so the renderer
 * draws how the banking demand e = V²/(KR) − f_max falls as the curve opens out),
 * the e_max ceiling and the two key radii (R_min where e = e_max, R_nc beyond
 * which side friction alone suffices), plus a marker at the operating point — the
 * whole design picture without the UI deriving anything. `mode` labels the run
 * (min_radius / superelevation / safe_speed / side_friction) and `unitSystem`
 * selects km/h·m (127) vs mph·ft (15).
 */
export type HorizontalCurvePlot = {
  kind: "horizontal_curve";
  unitSystem: string; // "metric" | "us_customary"
  mode: string; // solve_for
  speed: number; // reference speed V (the design/solved speed the chart is drawn for)
  speedUnit: string; // "km/h" | "mph"
  lengthUnit: string; // "m" | "ft"
  eMax: number; // maximum super-elevation ceiling
  fMax: number; // allowable side friction at the reference speed
  rMin: number | null; // minimum radius (e = e_max, f = f_max)
  rNc: number | null; // radius beyond which no super-elevation is needed
  curve: { R: number; eReq: number; ef: number }[]; // required e vs radius, ascending in R
  operating: { R: number; e: number; label: string }; // the analysed curve
};

/**
 * One-dimensional primary consolidation chart for geotech.consolidation. One
 * shape covers every question (`mode` = solve_for), so the renderer draws the
 * right picture without deriving anything:
 *   • settlement — the e–log σ' compression path (recompression slope Cr up to
 *     σ'p, then virgin slope Cc) with σ'₀ / σ'p / σ'f marked (index method);
 *   • layer      — a settlement schematic H₀ → H₀−Sc (mv method);
 *   • time / degree / cv — Terzaghi's average degree of consolidation U against
 *     the time factor Tv, with the operating point (Tv, U, t) marked.
 * Stresses in kPa (log axis), settlement in m.
 */
export type ConsolidationPlot = {
  kind: "consolidation";
  mode: string; // "settlement" | "layer" | "time" | "degree" | "cv"
  // settlement (index): e–log σ' compression path + stress markers
  compression?: { sigma: number; e: number }[];
  markers?: { label: string; sigma: number; e: number }[];
  Cc?: number | null;
  Cr?: number | null;
  e0?: number | null;
  case?: string | null; // "normally consolidated" | "over-consolidated …"
  // layer (mv): settlement schematic
  H0?: number | null;
  strain?: number | null; // vertical strain (%)
  sigma0?: number | null;
  sigmaF?: number | null;
  deltaSigma?: number | null;
  // time / degree / cv: Terzaghi U–Tv rate curve with the operating point
  rate?: { Tv: number; U: number }[];
  operating?: { Tv: number; U: number; t: number };
  Hdr?: number | null; // drainage path
  cv?: number | null;
  fitU?: number | null; // 50 or 90 (cv back-calc fitting degree)
  // shared
  Sc?: number | null; // ultimate primary settlement (m)
  stressUnit?: string; // "kPa"
  lengthUnit?: string; // "m"
};

/**
 * Pressurised (full-bore) pipe-flow chart for hyd.pipe_flow. One shape covers
 * both head-loss laws (`mode` = the plot the run needs), so the renderer draws
 * the right picture without deriving anything:
 *   • moody  (Darcy–Weisbach) — the friction factor f against Reynolds number Re
 *     on log–log axes: the laminar line f = 64/Re, the turbulent Colebrook curve
 *     for this pipe's relative roughness, and the operating point (Re, f);
 *   • system (Hazen–Williams) — the pipe system curve, head loss h against
 *     discharge Q, with the operating point (Q, h) marked.
 * Reynolds number and f are dimensionless; Q in m³/s, head loss in m.
 */
export type PipeFlowPlot = {
  kind: "pipe_flow";
  mode: string; // "moody" | "system"
  method: string; // "darcy" | "hazen_williams"
  regime: string; // "laminar" | "transitional" | "turbulent"
  lengthUnit: string; // "m"
  // moody (Darcy): friction factor vs Reynolds number, log–log
  laminar?: { Re: number; f: number }[];
  turbulent?: { Re: number; f: number }[];
  relRough?: number | null; // relative roughness ε/D of the turbulent curve
  // system (Hazen–Williams): head loss vs discharge
  curve?: { Q: number; hf: number }[];
  // operating point — (Re, f) in moody mode, (Q, hf) in system mode
  operating: { Re?: number; f?: number; Q?: number; hf?: number };
};

export type SedimentationPlot = {
  kind: "sedimentation";
  mode: string; // "basin" (efficiency / area / diameter) | "particle" (velocity only)
  solveFor: string; // "efficiency" | "velocity" | "area" | "diameter"
  lengthUnit: string; // "mm"
  velocityUnit: string; // "mm/s"
  // settling velocity vs particle diameter, log–log (d in mm, vs in mm/s)
  curve: { d: number; vs: number }[];
  // operating particle: diameter, settling velocity and drag regime
  operating: { d?: number; vs?: number; regime?: string };
  // regime boundaries — diameters where Re_p = 1 (Stokes↑) and Re_p = 1000 (Newton↓)
  reStokesD?: number | null;
  reNewtonD?: number | null;
  // basin cut-offs (null in a pure velocity/particle plot)
  vo?: number | null; // surface overflow rate (m/d) — label value
  voMmS?: number | null; // the same cut-off in mm/s — where the line is drawn
  dCrit?: number | null; // smallest fully-removed particle d* (mm)
};

export type LevelProfilePlot = {
  kind: "level_profile";
  unit: string; // reduced-level unit, e.g. "m"
  xLabel: string; // "Chainage" when distances given, else "Station"
  xUnit: string; // distance unit when plotting chainage, else ""
  // reduced-level profile along the run, one point per staff station
  points: {
    x: number; // chainage (or station index when no distances)
    label: string; // station name
    rl: number; // computed reduced level
    adjustedRl?: number | null; // adjusted reduced level (present when adjusted)
    kind: string; // "datum" | "IS" | "CP" | "FS"
  }[];
  datumRl: number; // reduced level of the first (datum) station
  closingRl?: number | null; // known closing benchmark RL (null when not a closed run)
  adjusted: boolean; // whether an adjusted profile is available
};

export type FramePlot = {
  kind: "frame_diagram";
  lengthUnit: string; // "m"
  forceUnit: string; // "kN" (or "N")
  joints: {
    name: string;
    x: number;
    y: number;
    support: "free" | "pin" | "roller" | "fixed";
    rollerNormalDeg: number; // reaction-line direction for a roller (90 = vertical)
  }[];
  members: {
    start: string;
    end: string;
    length: number;
    /** Local +y unit vector in global coordinates (-cy, cx): the tension side
     *  is the local -y side when the moment is positive (sagging +ve). */
    ny: [number, number];
    x: number[]; // distance along the member from its start, m
    N: number[]; // axial force, tension +ve, in forceUnit
    V: number[]; // shear force, in forceUnit
    M: number[]; // bending moment, sagging +ve, in forceUnit·m
    d: number[]; // deflection, mm, +ve upward
    N_i: number;
    N_j: number;
    V_i: number;
    V_j: number;
    M_i: number;
    M_j: number;
    M_max: number;
    M_min: number;
    V_max: number;
    delta_max: number;
  }[];
  loads: { joint: string; fx: number; fy: number; mz: number }[]; // applied joint loads
  /** Member loads as entered: distributed (w_start/w_end, optional x_start/x_end)
   *  or point (magnitude at a position), in forceUnit. */
  memberLoads: (
    | { member: [string, string]; w_start: number; w_end: number; direction: "Fy" | "Fx"; x_start: number; x_end: number | null }
    | { member: [string, string]; magnitude: number; position: number; direction: "Fy" | "Fx" }
  )[];
  reactions: { joint: string; fx: number; fy: number; mz: number }[]; // solved support reactions
  displacements: Record<string, { dx: number; dy: number; rz: number }>; // mm, mm, rad
  maxMoment: number; // largest bending moment by magnitude, in forceUnit·m
  maxShear: number; // largest shear by magnitude, in forceUnit
  maxDeflection: number; // largest deflection by magnitude, mm
};

/**
 * Planar pin-jointed truss diagram for struct.truss. Carries the joint
 * coordinates (with supports), every member with its solved axial force and
 * state (tension / compression / zero), the applied joint loads and the solved
 * support reactions, plus the max force (for colour/width scaling) and — when the
 * method of sections was run — the cut it isolated (the members crossed and the
 * free-body side), so the renderer draws the loaded, colour-coded truss with its
 * reactions and (optionally) the section cut without deriving anything itself.
 */
export type TrussPlot = {
  kind: "truss_diagram";
  lengthUnit: string; // "m"
  forceUnit: string; // "kN"
  joints: {
    name: string;
    x: number;
    y: number;
    support: "free" | "pin" | "roller";
    rollerNormalDeg: number; // reaction-line direction for a roller (90 = vertical)
  }[];
  members: {
    start: string;
    end: string;
    force: number; // axial force (tension +ve, compression −ve)
    state: "tension" | "compression" | "zero";
    length: number;
  }[];
  loads: { joint: string; fx: number; fy: number }[]; // applied joint loads
  reactions: { joint: string; fx: number; fy: number }[]; // solved support reactions
  maxForce: number; // largest |axial force| — for scaling member thickness/shading
  section: { cut: [string, string][]; side: string[]; line?: { x: number; y: number }[] } | null;
};

export type PlotSpec =
  | MohrPlot
  | BeamPlot
  | TrussPlot
  | FramePlot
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
  | RcInteractionPlot
  | BearingCapacityPlot
  | FootingPlanPlot
  | EarthPressurePlot
  | SlopeStabilityPlot
  | HorizontalCurvePlot
  | ConsolidationPlot
  | PipeFlowPlot
  | SedimentationPlot
  | LevelProfilePlot;

export type Provenance = {
  moduleKey: string;
  moduleVersion: string;
  formulaId: string;
  formulaLatex: string;
  standard: string;
};

/** A complete, self-contained worked analysis result. */
export type AssumptionImpactHeadroom = {
  label: string;
  param: string;
  boundary: number;
  unit: string;
  pct_change: number;
  headline: { label: string; value: number; unit: string } | null;
};

/**
 * One engine assumption with its impact checked by the compute service
 * (POST /assumption-impact/:module): the baseline run is re-run with the
 * governing input pushed until the assumption's check flips, so the line
 * says whether the assumption holds, how far the inputs could move before
 * it breaks, and what the headline result would be at that boundary.
 * `not_quantifiable` means the assumption has no computable relaxation —
 * it is stated, not checked, and never given a fake number. A module with
 * no declarations has no `assumptionImpacts` on its example at all.
 */
export type AssumptionImpact = {
  assumption: string;
  check: string;
  verdict: "holds" | "breaks" | "not_quantifiable";
  detail: string;
  headroom: AssumptionImpactHeadroom[];
  impact_line: string;
};

export type WorkedExample = {
  title: string;
  summary: string;
  status: "ok" | "anomaly" | "validation_error";
  inputs: { label: string; value: string }[];
  parameters?: Parameter[];
  results: ResultValue[];
  assumptions: string[];
  /** Per-assumption impact lines from the compute service, when the module declares them. */
  assumptionImpacts?: AssumptionImpact[];
  steps: CalcStep[];
  plot?: PlotSpec | null;
  checks: ComputeCheck[];
  provenance: Provenance;
};
