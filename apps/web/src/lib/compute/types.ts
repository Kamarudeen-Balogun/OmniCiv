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
  /**
   * Advisory step — a design note the engine reports but that never drives
   * the result's status (e.g. the slope design-target check: below target
   * but above FS = 1 still stands). The UI renders it as a design-advice
   * callout (blue), distinct from the amber note every step carries. Absent on
   * old stored examples — those render as ordinary steps.
   */
  advisory?: boolean;
  /**
   * Knowledge-page href for the citation (e.g. "/knowledge/bs-8110-1"),
   * resolved server-side at solve time through the standards catalogue
   * (resolveCitationHrefs). Absent or null — old stored examples, the
   * hand-written examples, an uncatalogued code — the citation renders
   * as plain text, never a link to a guessed page.
   */
  citationHref?: string | null;
  formulaId?: string | null;
  note?: string | null; // rounding / assumption
};

export type ComputeCheck = {
  name: string;
  passed: boolean;
  detail: string;
  /** "advisory" checks are reported like any check but never drive the
   *  result's status — e.g. a slope below its design target but above
   *  FS = 1 still stands. Render them as design advice (blue info
   *  treatment), never as a failure (red). Absent means a required check. */
  level?: "advisory";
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
 * Stirrup arrangement for struct.rc_beam_shear under BS 8110 §3.4.5.
 * BS 8110 has no truss — no strut angle θ, no lever arm z — so the
 * renderer draws the beam elevation with vertical links at spacing s
 * over the effective depth d, the concrete carrying v_c (Table 3.8)
 * and the links V_s. `s` is the spacing drawn: the input spacing in
 * capacity mode (sSource "input"), or a display spacing in design
 * mode (sSource "display": 2-leg H10 links, A_sw 157 mm², at
 * s = 157 / (A_sw/s) — the design solves only A_sw/s, so no spacing
 * exists to draw, and the caption must say the link size is a display
 * choice). sMax is the §3.4.5.5 maximum 0.75d; sExceedsMax flags a
 * display spacing wider than it.
 */
export type ShearStirrupsPlot = {
  kind: "shear_stirrups";
  code: string; // "BS8110"
  shape: string; // "rectangular" | "T" | "L"
  bw: number; // web width (governs shear)
  d: number; // effective depth
  VRd?: number | null; // shear resistance (kN)
  VEd?: number | null; // design shear demand (kN; design mode)
  aswS?: number | null; // link intensity A_sw/s (mm²/mm)
  vc?: number | null; // design concrete shear stress v_c (N/mm², Table 3.8)
  Vc?: number | null; // concrete shear contribution V_c (kN)
  Vs?: number | null; // link shear contribution V_s (kN)
  VRdMax?: number | null; // shear-stress limit V_Rd,max (kN)
  s?: number | null; // link spacing drawn (mm)
  sSource: string; // "input" (capacity) | "display" (design)
  asw?: number | null; // link area per set A_sw (mm²)
  sMax: number; // maximum spacing 0.75d (mm)
  sExceedsMax: boolean;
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
 * Strip-footing section for struct.strip_footing. Cross-section of the
 * 1 m run: wall thickness t centred on the strip width B, overall depth
 * h (null when not supplied — the 3D view falls back to d, with the
 * disclosure), cantilever l_c past the wall face each side, one-way shear
 * section at d from the face (drawn only when it falls inside the
 * footing, l_v = l_c − d > 0 — `onewayInside`), uniform pressure q, the
 * face moment and the required steel. No punching perimeter: a continuous
 * strip under a uniform line load has no two-way action.
 */
export type StripFootingPlot = {
  kind: "strip_footing";
  code: string;
  mode: string;
  B: number;
  t: number;
  d: number;
  h: number | null;
  unit: string;
  cantilever: number; // l_c past the wall face each side, mm
  onewayOffset: number; // = d, mm
  onewayInside: boolean;
  qApplied: number; // kPa
  mFace: number; // kN·m/m
  asReq: number; // mm²/m
  vEd: number; // kN/m
  vRd: number; // kN/m
  utilisation: number;
};

/**
 * Raft plan for struct.raft_foundation. Plan of the B×L raft with the
 * governing column drawn at the corner its edge distances describe
 * (face edge_B from one edge, edge_L from the adjacent edge — the loaded
 * corner, where q_max acts), the one-way shear sections at d from the
 * face (drawn only where edge − d > 0), and the punching perimeter at
 * the code's offset (BS 8110 1.5d, EC2 2d rounded, ACI d/2). The
 * punching perimeter is the full interior-column perimeter the checks
 * used, drawn at its computed size even where it leaves the raft edge.
 * No other column is drawn: the module carries no column grid.
 * `mB`/`mL` are the edge-strip moments per metre in each direction.
 */
export type RaftPlanPlot = {
  kind: "raft_plan";
  code: string;
  mode: string;
  B: number;
  L: number;
  bc: number;
  hc: number;
  d: number;
  h: number | null;
  unit: string;
  edgeB: number; // mm, column face to raft edge along B
  edgeL: number; // mm, column face to raft edge along L
  onewayOffset: number;
  onewayInsideB: boolean;
  onewayInsideL: boolean;
  punchOffset: number;
  punchPerimeter: number;
  punchCornerRadius: number;
  punchWidth: number;
  punchLength: number;
  qAvg: number; // kPa
  qMax: number; // kPa
  qMin: number; // kPa
  mB: number; // kN·m/m
  mL: number; // kN·m/m
  asReq: number; // mm²/m
  utilisation: number;
};

/**
 * Combined footing for struct.combined_footing. Plan + longitudinal
 * bending-moment diagram: the footing outline (rectangular B, or
 * trapezoidal B1 → B2), the two columns at a1/a2, the resultant at
 * xResultant, the sagging/hogging maxima at xPos/xNeg, each column's
 * punching perimeter (clipped to the footing outline where it runs past
 * an end, exactly as the checks used — `punchClipped`), and the moment
 * diagram sampled from the run's own moment(x) at 25 points along L.
 */
export type CombinedFootingPlot = {
  kind: "combined_footing";
  code: string;
  shape: string; // "rectangular" | "trapezoidal"
  mode: string;
  B: number; // mean width, mm
  L: number; // mm
  B1: number; // mm, width at the left end (under column 1)
  B2: number; // mm, width at the right end (under column 2)
  d: number;
  h: number | null;
  unit: string;
  a1: number; // mm, column 1 centre from the left end
  a2: number; // mm, column 2 centre from the left end
  xResultant: number; // mm from the left end
  columns: {
    cx: number;
    bc: number;
    hc: number;
    N: number; // kN
    punchOffset: number;
    punchPerimeter: number;
    punchCornerRadius: number;
    punchWidth: number; // clipped width, mm
    punchLength: number; // clipped length, mm
    punchX0: number; // mm from the left end (clipped)
    punchX1: number; // mm from the left end (clipped)
    punchClipped: boolean;
  }[];
  xPos: number; // mm, sagging maximum
  mPos: number; // kN·m
  xNeg: number; // mm, hogging maximum
  mNeg: number; // kN·m
  moment: { x: number; m: number }[]; // sampled M(x), x in mm
  qApplied: number; // kPa
  asLongReq: number; // mm²
  asTransReq: number; // mm²/m
  utilisation: number;
};

/**
 * One-way slab section for struct.rc_slab. Longitudinal section of the
 * 1 m strip: effective span L, support condition, overall depth h (null
 * when not supplied), effective depth d, span (sagging) and support
 * (hogging) moments, required main and distribution steel, shear at the
 * support and the required depth. `column` (punching column, when
 * supplied) is carried for the caption only — its position along the
 * span is not an input, so no column is drawn.
 */
export type SlabOnewayPlot = {
  kind: "slab_oneway";
  code: string;
  mode: string;
  support: string;
  L: number; // mm
  w: number; // kN/m²
  d: number;
  h: number | null;
  unit: string;
  mSpan: number; // kN·m/m
  mSup: number; // kN·m/m
  asReq: number; // mm²/m
  asDist: number | null; // mm²/m
  vEd: number; // kN/m
  vRd: number; // kN/m
  dReq: number; // mm
  column: { N: number; bc: number; hc: number } | null;
  utilisation: number;
};

/**
 * Two-way slab panel for struct.rc_slab_two_way. Plan of the l_x × l_y
 * panel: edge condition, the four middle-strip moments (support hogging
 * at the continuous edges, span sagging at midspan, in both directions
 * — a zero support moment means no continuous edge in that direction),
 * the governing steel per direction, shear and required depth. The
 * middle strip is the central 3/4 of the width each way (BS 8110-1
 * §3.5.3.5); edge strips are the outer 1/8 each side.
 */
export type SlabTwowayPlot = {
  kind: "slab_twoway";
  code: string; // "BS8110"
  edge: string;
  lx: number; // mm, short span
  ly: number; // mm, long span
  d: number;
  dy: number;
  h: number | null;
  unit: string;
  mSxSup: number; // kN·m/m
  mSxSpan: number; // kN·m/m
  mSySup: number; // kN·m/m
  mSySpan: number; // kN·m/m
  asxReq: number; // mm²/m
  asyReq: number; // mm²/m
  vEd: number; // kN/m
  vRd: number; // kN/m
  dReq: number; // mm
  utilisation: number;
};

/**
 * Direct Design Method strip for struct.rc_slab_ddm (ACI 318 §8.10).
 * Plan of the design strip (l2 wide) over one end span and one interior
 * span along l1: columns c1 × c2 at x = 0, l1, 2·l1, the column strip
 * b_col centred across l2 with the middle strip b_mid beside it, and
 * the five total strip moments at their locations, split into
 * column- and middle-strip shares. Only two spans are drawn (end +
 * interior) although the floor has spans_1 × spans_2 — the DDM
 * distribution repeats span by span.
 */
export type SlabDdmPlot = {
  kind: "slab_ddm";
  code: string; // "ACI"
  l1: number; // mm
  l2: number; // mm
  ln: number; // mm, clear span
  c1: number; // mm
  c2: number; // mm
  spans1: number;
  spans2: number;
  bCol: number; // mm
  bMid: number; // mm
  h: number;
  d: number;
  unit: string;
  M0: number; // kN·m
  moments: Record<string, number>; // ext_neg, pos_end, int_neg, neg_int, pos_int — kN·m
  colMoments: Record<string, number>;
  midMoments: Record<string, number>;
  asReq: number; // mm²
  utilisation: number;
};

/**
 * Bar bending schedule for general.bar_bending_schedule. One row per
 * mark: the bar drawn as its segment lengths laid end to end (the
 * segments ARE the geometry — shape codes are labels only), with the
 * hook allowance, cutting length, diameter, count and mark weight.
 * 2D only: a developed length is a 1-D quantity with no 3D geometry,
 * so no 3D view exists for this kind.
 */
export type BbsSchedulePlot = {
  kind: "bbs_schedule";
  rows: {
    mark: string;
    diameterMm: number;
    shapeCode: string | null;
    segmentsMm: number[];
    hookAllowanceMm: number;
    cuttingLengthMm: number;
    unitWeightKgM: number;
    weightPerBarKg: number;
    count: number;
    weightKg: number;
  }[];
  totalWeightKg: number;
  totalWeightWithWasteKg: number;
  totalLengthM: number;
  totalBars: number;
  wastePct: number;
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

/**
 * Axial bar in tension/compression (struct.axial_stress). The bar's
 * section shape is NOT an input — only its area A — so the 3D view draws
 * a square of side sideMm = √A (stated in the caption), never a shape the
 * run did not supply. P, sigma and delta are signed (tension +ve).
 */
export type AxialBarPlot = {
  kind: "axial_bar";
  P: number; // kN, signed
  A: number; // mm²
  E: number; // GPa
  L: number; // m
  sigma: number; // MPa
  epsilon: number;
  delta: number; // mm, signed (extension +ve)
  sideMm: number; // 3D square side = √A, mm — schematic
  tension: boolean;
  lengthUnit: string; // "m"
  forceUnit: string; // "kN"
  stressUnit: string; // "MPa"
};

/**
 * Stress distribution across a section (struct.bending_stress,
 * struct.shear_stress, struct.torsion). One sampled profile, drawn
 * straight from the points: x is y from the neutral axis (rectangular,
 * mm, positive toward the bottom fibre) or r from the centre (circular,
 * mm); value is σ or τ in MPa. The stress axis is a display scale —
 * the maximum maps to ~0.75× the section depth — never a result.
 */
export type StressProfilePlot = {
  kind: "stress_profile";
  distribution: "linear" | "parabolic" | "radial";
  shape: "rectangular" | "circular";
  b?: number | null; // rectangular width, mm
  d: number; // rectangular depth / circular diameter, mm
  moment?: number | null; // bending moment M, kN·m (linear)
  sigmaMax?: number | null; // MPa (linear)
  V?: number | null; // shear force, kN (parabolic)
  tauAvg?: number | null; // MPa (parabolic)
  tauMax?: number | null; // MPa (parabolic, radial)
  T?: number | null; // torque, kN·m (radial)
  L?: number | null; // shaft length, m (radial)
  phiDeg?: number | null; // twist angle, deg (radial)
  profile: { x: number; value: number }[];
  lengthUnit: string; // "mm" (rect) or "m" (radial length)
  stressUnit: string; // "MPa"
  momentUnit?: string; // "kN·m"
  forceUnit?: string; // "kN"
};

/**
 * Flat bar in tension with one line of holes (struct.steel_tension).
 * The bar length is NOT an input — the diagram draws a nominal length
 * of 3× the width (lengthMm), and the holes evenly spaced across the
 * width; both are display choices, stated in the caption.
 */
export type TensionBarPlot = {
  kind: "tension_bar";
  b: number; // mm
  t: number; // mm
  nHoles: number;
  d0: number; // mm (0 when no holes)
  A: number; // mm²
  ANet: number; // mm²
  ntRd: number; // kN
  governing: string; // e.g. "net section"
  lengthMm: number; // nominal display length = 3×b
  lengthUnit: string; // "mm"
  forceUnit: string; // "kN"
};

/**
 * Column elevation (struct.steel_column, BS 5950-1 §4.7). Height is the
 * governing effective length (the longer of L_ex, L_ey). The 3D view
 * draws an I-section when flange/web dims are supplied (bf, D, tf, tw)
 * and a nominal 200 mm square prism without them — either way the
 * outline is a display aid, stated in the caption.
 */
export type SteelColumnPlot = {
  kind: "steel_column";
  heightMm: number; // max(L_ex, L_ey)
  lEx: number; // mm
  lEy: number; // mm
  lambdaX: number;
  lambdaY: number;
  governingAxis: string; // "x" | "y"
  pC: number; // kN
  axialLoad?: number | null; // kN
  utilisation?: number | null;
  bf?: number | null; // mm
  D?: number | null; // mm
  tf?: number | null; // mm
  tw?: number | null; // mm
  lengthUnit: string; // "mm"
  forceUnit: string; // "kN"
};

/**
 * Bolted plate in plan (struct.steel_bolted_connection). The group is
 * two lines of two bolts (two across the width at gauge p2, rows at
 * pitch p1) — the module's own layout assumption; an odd bolt count
 * carries no plot. Plate length = e1 + (rows−1)·p1 + e1.
 */
export type BoltedConnectionPlot = {
  kind: "bolted_connection";
  nBolts: number;
  rows: number;
  cols: number;
  d: number; // mm
  d0: number; // mm
  t: number; // mm
  b: number; // mm
  e1: number; // mm
  e2: number; // mm
  p1: number; // mm
  p2: number; // mm
  lengthMm: number; // mm
  fVRd: number; // kN per bolt
  fBRd: number; // kN per bolt
  fRd: number; // kN group
  governing: string; // "shear" | "bearing"
  memberResistance?: number | null; // kN
  lengthUnit: string; // "mm"
  forceUnit: string; // "kN"
};

/**
 * Wind on one rectangular face (struct.wind_load). The face is B×H
 * with the uniform net pressures of the run; the 3D block's depth is
 * H/(h/d) for EC1 and a nominal depth equal to B for ASCE 7 (no depth
 * input — stated in the caption).
 */
export type WindLoadPlot = {
  kind: "wind_load";
  B: number; // m
  H: number; // m
  depth: number; // m
  pWindward: number; // kPa
  pLeeward: number; // kPa
  fWind: number; // kN
  fExternal: number; // kN
  code: string; // "ASCE7" | "EC1"
  lengthUnit: string; // "m"
  pressureUnit: string; // "kPa"
  forceUnit: string; // "kN"
};

/**
 * Seismic elevation (struct.seismic_base_shear). Height H is the
 * tallest storey, else the hn/height the period was estimated from.
 * The 3D block stands on a nominal square footprint of side H/2 — no
 * plan width is an input (stated in the caption).
 */
export type SeismicLoadPlot = {
  kind: "seismic_load";
  H: number; // m
  V: number; // kN base shear
  T: number; // s
  code: string; // "ASCE7" | "EC8"
  storeys?: { height: number; force: number }[] | null;
  lengthUnit: string; // "m"
  forceUnit: string; // "kN"
};

/**
 * Load-combination bar chart (struct.load_combinations). A chart, not
 * geometry — 2D-only by design (there is no 3D view to fake). One bar
 * per combination, grouped by limit state; exactly one governing bar
 * (the group's maximum) per group. Negative values (uplift cases)
 * draw left of the zero line.
 */
export type LoadCombinationsPlot = {
  kind: "load_combinations";
  code: string; // "EC0" | "BS8110" | "ASCE7"
  effectLabel: string;
  effectUnit: string;
  groups: {
    label: string;
    bars: { label: string; value: number; governing: boolean }[];
  }[];
};

/**
 * Permeability test apparatus (geotech.permeability). Head-test modes
 * carry the specimen (length, area, equivalent circular diameter) and
 * the head(s) — constant-head: volume collected under head h;
 * falling-head: standpipe area with the head falling h1 → h2. The
 * Hazen mode carries only D10 and C: no test was run, so its figure
 * is the D10 position on the 0.1–3.0 mm range, 2D-only.
 */
export type PermeabilityPlot = {
  kind: "permeability_test";
  mode: "constant_head" | "falling_head" | "hazen";
  kMs: number; // m/s
  kCmS: number; // cm/s
  band: string; // indicative typical-material band
  lengthMm?: number | null;
  areaMm2?: number | null;
  diameterMm?: number | null; // √(4A/π), the equivalent circular diameter
  timeS?: number | null;
  volumeCm3?: number | null; // constant-head only
  headMm?: number | null; // constant-head only
  standpipeAreaMm2?: number | null; // falling-head only
  standpipeDiameterMm?: number | null; // falling-head only
  h1Mm?: number | null; // falling-head only
  h2Mm?: number | null; // falling-head only
  d10Mm?: number | null; // hazen only
  hazenC?: number | null; // hazen only
};

/**
 * CBR load–penetration curve (geotech.cbr). The test line runs through
 * the two measured points (2.5 mm, 5.0 mm); the standard line is the
 * standard crushed-rock load for the test standard (BS 1377-4: 13.2 kN at 2.5 mm, 20.0 kN at 5.0 mm; ASTM D1883: 13.34/20.02 kN).
 * A chart, not geometry — 2D-only by design.
 */
export type CbrCurvePlot = {
  kind: "cbr_curve";
  testPoints: { penetrationMm: number; loadKN: number }[];
  standardPoints: { penetrationMm: number; loadKN: number }[];
  cbr25: number; // %
  cbr50: number; // %
  governing: number; // %
  governingAt: string; // "2.5 mm" | "5.0 mm"
  mr?: number | null; // MPa, Heukelom & Klomp — null when CBR > 10
  description: string; // indicative subgrade description
};

/**
 * Settlement of a shallow footing (geotech.settlement). The footing
 * (B × L, founding depth Df, contact pressure q) over the layered
 * profile below its base; Schmertmann runs also carry the sampled
 * I_z profile (peak I_zp at depth z_p, zero at z_inf) and the layer
 * stack the sum ran over. Elastic runs carry one homogeneous layer
 * drawn to a display depth of 2B (the method names no influence
 * depth — stated in the caption) and no I_z profile. S_c is null
 * when no consolidation settlement was supplied.
 */
export type SettlementPlot = {
  kind: "settlement_profile";
  method: "elastic" | "schmertmann";
  shape: string; // "strip" | "square" | "circular" | "rectangular"
  B: number; // m
  L: number; // m
  Df: number; // m
  q: number; // kPa
  position?: string | null; // elastic only
  IFactor?: number | null; // elastic only
  sIMm: number; // mm
  sCMm?: number | null; // mm
  sTotalMm: number; // mm
  sAllowMm: number; // mm
  utilisation: number;
  layers: { topM: number; bottomM: number; EMPa: number }[]; // depths below the base
  izPoints?: { zM: number; iz: number }[] | null; // Schmertmann only
  izp?: number | null;
  zpM?: number | null;
  zinfM?: number | null;
};

/**
 * The classic three-phase soil diagram (geotech.phase_relationships).
 * Volumes per unit volume of solids (V_s = 1, V_w = w·G_s,
 * V_a = V_v − V_w, V_v = e) and masses per unit mass of solids
 * (M_s = 1, M_w = w). V_a goes negative when the inputs are
 * inconsistent (S_r > 100%) — the figure draws no air block then.
 */
export type PhaseDiagramPlot = {
  kind: "phase_diagram";
  e: number;
  wPct: number; // %
  Gs: number;
  gammaW: number; // kN/m³
  nPct: number; // %
  srPct: number; // %
  gammaD: number; // kN/m³
  gamma: number; // kN/m³
  Vs: number;
  Vw: number;
  Va: number;
  Vv: number;
  Vt: number;
  Ms: number;
  Mw: number;
};

/**
 * SPT corrections / CPT interpretation (geotech.spt_cpt_correlation),
 * one module, two modes. SPT: the correction chain N → N60 → (N1)60
 * with each factor, plus φ′ and D_r where the correlations apply
 * (null outside their stated ranges). CPT: the sounding (q_t against
 * σ_v and σ′_v) with φ′ or s_u, and — when sleeve friction was
 * measured — the Robertson (1990) behaviour-type point (Q_t, F_r,
 * I_c, zone). Charts and a schematic, not geometry — 2D-only.
 */
export type SptCptPlot = {
  kind: "spt_cpt";
  mode: "spt" | "cpt";
  // SPT
  N?: number | null;
  N60?: number | null;
  N1_60?: number | null;
  CE?: number | null;
  CR?: number | null;
  CS?: number | null;
  CB?: number | null;
  Cn?: number | null;
  // CPT
  soil?: string | null; // "sand" | "clay"
  qt?: number | null; // kPa
  sigmaV?: number | null; // kPa
  sigmaVEff?: number | null; // kPa
  fs?: number | null; // kPa
  // correlations (either mode)
  phi?: number | null; // °
  Dr?: number | null; // % (SPT only)
  su?: number | null; // kPa (CPT clay only)
  Ic?: number | null;
  Fr?: number | null; // %
  Qt?: number | null;
  zone?: string | null;
};

/**
 * Single-pile axial capacity (geotech.pile_capacity). The pile
 * (diameter D, length L) with its shaft and base resistances and the
 * allowable / design resistance; the resistance-vs-depth curve is
 * the module's own capacity function re-evaluated at shorter
 * lengths (13 points, 0 → L). The cap block is present only when
 * the cap was checked (dims in m; one pile of the grid is drawn).
 */
export type PileCapacityPlot = {
  kind: "pile_capacity";
  D: number; // m
  L: number; // m
  soil: string; // "clay" | "sand"
  code: string; // "BS8004" | "EC7" | "ACI"
  Q?: number | null; // kN applied load
  Qs: number; // kN
  Qb: number; // kN
  Qult: number; // kN
  allowable?: number | null; // kN (Q_a, or R_c;d for EC7)
  allowableLabel: string; // "Q_a" | "R_{c;d}"
  fs: number; // kPa
  qb: number; // kPa
  utilisation?: number | null;
  curve: { zM: number; QsKN: number; QbKN: number; QultKN: number }[];
  cap?: {
    Bm: number;
    Lm: number;
    bcM: number;
    hcM: number;
    dM: number;
    hM?: number | null; // overall depth; null when h was not supplied (draw to d)
    nPiles: number;
    spacingM: number;
    MFace: number; // kN·m/m
    AsReq: number; // mm²/m
    VEd: number; // kN
    VRd?: number | null; // kN
    vEd: number; // MPa
    vRd: number; // MPa
    UCap: number;
  } | null;
};

/**
 * Pile group, individual vs block (geotech.pile_group). The rows ×
 * cols grid at spacing s inside the block rectangle B_x × B_y, and
 * the two capacities the group is the smaller of.
 */
export type PileGroupPlot = {
  kind: "pile_group";
  rows: number;
  cols: number;
  n: number;
  spacing: number; // m
  D: number; // m
  L: number; // m
  Bx: number; // m
  By: number; // m
  QuSingle: number; // kN
  QuInd: number; // kN
  QsBlock: number; // kN
  QbBlock: number; // kN
  QuBlock: number; // kN
  QuGroup: number; // kN
  governs: string; // "individual" | "block"
  fs: number; // kPa
  qb: number; // kPa
};

/**
 * Hydrostatic pressure on a vertical gate (hyd.hydrostatic_pressure).
 * Carries the gate geometry and the gauge pressures the engine solved —
 * zero at the free surface, p_top at the gate's top edge, p_bottom at its
 * bottom edge, p_centroid at the centroid depth — plus the total force,
 * so the renderer draws the pressure triangle on the gate and the force
 * acting at the centroid without deriving anything itself.
 */
export type HydrostaticPressurePlot = {
  kind: "hydrostatic_pressure";
  rho: number; // kg/m³
  g: number; // m/s²
  depth: number; // reported depth h (m)
  topDepth: number; // gate top edge below the surface (m)
  gateHeight: number; // m
  gateWidth: number; // m
  area: number; // gate area (m²)
  pTop: number; // gauge pressure at the gate top (kPa)
  pBottom: number; // gauge pressure at the gate bottom (kPa)
  pCentroid: number; // gauge pressure at the centroid (kPa)
  centroidDepth: number; // m
  force: number; // total hydrostatic force F (kN)
  pGauge: number; // gauge pressure at the reported depth (kPa)
  pAbs: number; // absolute pressure at the reported depth (kPa)
  head: number; // pressure head (m)
  lengthUnit: string; // "m"
  pressureUnit: string; // "kPa"
  forceUnit: string; // "kN"
};

/**
 * Venturi meter (hyd.venturi_meter). Carries the two diameters, the
 * discharge, the continuity velocities and the Bernoulli pressure drop
 * and head difference, so the renderer draws the contracting meter, the
 * two velocities and the standpipe levels whose difference is Δh without
 * deriving anything itself. The cone lengths are not inputs — the
 * drawing keeps them nominal and says so.
 */
export type VenturiMeterPlot = {
  kind: "venturi_meter";
  D1: number; // upstream diameter (m)
  D2: number; // throat diameter (m)
  Q: number; // discharge (m³/s)
  A1: number; // upstream area (m²)
  A2: number; // throat area (m²)
  V1: number; // upstream velocity (m/s)
  V2: number; // throat velocity (m/s)
  dp: number; // pressure drop Δp (kPa)
  dh: number; // head difference Δh (m)
  lengthUnit: string; // "m"
  velocityUnit: string; // "m/s"
  pressureUnit: string; // "kPa"
};

/**
 * Rational-method catchment profile (hyd.rational_runoff). Carries the
 * flow path, the uniform slope and its fall (L·S), the Kirpich time of
 * concentration and the peak discharge, so the renderer draws the
 * straight profile from the farthest point to the outlet — the profile
 * the module's single-slope model already assumes — without deriving
 * anything itself. 2D only: a profile has no 3D geometry.
 */
export type RationalProfilePlot = {
  kind: "rational_profile";
  areaKm2: number; // km²
  runoffCoefficient: number; // C
  flowPathM: number; // L (m)
  slope: number; // S (m/m)
  dropM: number; // elevation fall L·S (m)
  TcMin: number; // min
  intensityMmHr: number; // mm/hr
  Qp: number; // m³/s
  q: number; // m³/s/km²
  lengthUnit: string; // "m"
  dischargeUnit: string; // "m³/s"
};

/**
 * Pump system (hyd.pump_sizing). Carries the duty's elevations — source
 * surface (datum), suction static head (negative = suction lift) and
 * static lift — the delivery pipe, the head stack that sums to the total
 * dynamic head, and the NPSH pair, so the renderer draws the system
 * elevation and the head stack without deriving anything itself. The
 * delivery-pipe length L runs along the pipe, not horizontally — the
 * drawing keeps horizontal distances nominal and says so. Refused
 * (cavitating) duties carry no plot at all.
 */
export type PumpSystemPlot = {
  kind: "pump_system";
  Q: number; // m³/s
  HStatic: number; // m
  HResidual: number; // m
  hf: number; // friction head loss (m)
  hMinor: number; // minor head loss (m)
  H: number; // total dynamic head (m)
  V: number; // mean velocity (m/s)
  D: number; // delivery-pipe diameter (m)
  L: number; // delivery-pipe length (m)
  suctionStatic: number; // m (negative = suction lift)
  hFSuction: number; // suction-line loss (m)
  NPSHa: number; // m
  NPSHr: number | null; // m (null when not supplied — no NPSH check made)
  NPSHMargin: number | null; // m
  PWater: number; // kW
  PShaft: number; // kW
  efficiency: number; // η
  lengthUnit: string; // "m"
  powerUnit: string; // "kW"
};

/**
 * Triangular unit hydrograph (hyd.unit_hydrograph). Carries the storm,
 * the runoff volume, the base time and the peak and average flows, so
 * the renderer draws the triangle whose area is the runoff volume
 * without deriving anything itself. The module states the triangle's
 * base and peak but not the time-to-peak: the peak is drawn at mid-base
 * (`peakTimeHr` = T_b/2), a drawing choice the figure discloses.
 * 2D only: a hydrograph is a curve, not geometry.
 */
export type UnitHydrographPlot = {
  kind: "unit_hydrograph";
  rainfallMm: number; // mm
  lossesMm: number; // mm
  rainfallExcessMm: number; // mm
  areaKm2: number; // km²
  baseTimeHr: number; // hr
  peakTimeHr: number; // hr (mid-base drawing choice)
  runoffVolumeM3: number; // m³
  Qp: number; // m³/s
  Qavg: number; // m³/s
  dischargeUnit: string; // "m³/s"
};

/**
 * Gumbel flood-frequency curve (hyd.flood_frequency). Carries the
 * record, the fitted parameters and the T-year flood, plus the curve
 * Q(T) sampled at the standard return periods (and the requested T when
 * it is not one of them), so the renderer draws the frequency curve and
 * marks the design point without deriving anything itself. 2D only: a
 * frequency curve has no 3D geometry.
 */
export type FloodFrequencyPlot = {
  kind: "flood_frequency";
  mean: number; // m³/s
  stdDev: number; // m³/s
  nYears: number; // years
  returnPeriod: number; // years
  beta: number; // m³/s
  location: number; // u (m³/s)
  yT: number; // reduced variate
  QT: number; // m³/s
  curve: { T: number; Q: number }[]; // ascending in T
  dischargeUnit: string; // "m³/s"
};

/**
 * Infiltration water balance (hyd.infiltration). Carries the storm total,
 * the measured runoff and the losses, plus the Φ-index and the duration,
 * so the renderer draws the stacked balance P = R + L and the steady
 * loss rate it accumulates at without deriving anything itself. 2D only:
 * a balance bar has no 3D geometry.
 */
export type InfiltrationBalancePlot = {
  kind: "infiltration_balance";
  rainfallMm: number; // mm
  runoffMm: number; // mm
  lossesMm: number; // mm
  phiMmHr: number; // mm/hr
  durationHr: number; // hr
};

/**
 * Water demand ladder and storage stack (hyd.water_demand). Carries the
 * average, grossed-up, peak-day and peak-hour demands (all m³/day) and
 * the storage split (days of peak-day demand plus the fire reserve), so
 * the renderer draws the demand ladder and the storage stack without
 * deriving anything itself. 2D only: scalar demands have no geometry.
 */
export type WaterDemandPlot = {
  kind: "water_demand";
  ADDm3d: number; // m³/day
  ADDGrossM3d: number; // m³/day
  peakDayM3d: number; // m³/day
  peakHourM3d: number; // m³/day
  storageBalanceM3: number; // m³
  fireM3: number; // m³
  storageM3: number; // m³
  storageDays: number; // days
  demandUnit: string; // "m³/day"
  volumeUnit: string; // "m³"
};

/**
 * Rapid-sand filter beds (env.water_filtration). Carries the bed count
 * and the areas the engine sized — total, per bed and provided — plus
 * the design and actual rates, the one-bed-out rate and the backwash
 * share, so the renderer draws the bed plan without deriving anything
 * itself. The module sizes area only, not bed shape: each bed is drawn
 * square, side √A_f (a disclosed schematic); bed depth is outside the
 * module, so the 3D blocks use a nominal 1 m height.
 */
export type FilterBedsPlot = {
  kind: "filter_beds";
  nBeds: number;
  bedArea: number; // m²
  bedSideM: number; // m (√A_f)
  totalArea: number; // m²
  areaProvided: number; // m²
  filtrationRate: number; // m/h
  vActual: number; // m/h
  vOneOut: number | null; // m/h (null with a single bed)
  Qm3h: number; // m³/h
  backwashM3Day: number; // m³/day
  backwashPct: number; // %
  lengthUnit: string; // "m"
};

/**
 * Chlorine CT (env.water_disinfection). Carries the dose split (demand +
 * residual), the contact time, the achieved and required CT, the margin
 * and utilisation, the daily chlorine use and the CT(t) = C·t curve
 * sampled from the module's own formula — C is the residual at the
 * contact-tank outlet, not the applied dose — so the renderer draws the
 * accumulating CT against the requirement and the dose stack without
 * deriving anything itself. 2D only: a CT line and a dose bar have no
 * 3D geometry.
 */
export type DisinfectionCtPlot = {
  kind: "disinfection_ct";
  dose: number; // mg/L
  demand: number; // mg/L
  residual: number; // mg/L
  contactTimeMin: number; // min
  ct: number; // mg·min/L
  ctRequired: number; // mg·min/L
  ctMargin: number; // mg·min/L
  utilisation: number; // CT / CT_req
  dailyKg: number; // kg/day
  flowM3Day: number; // m³/day
  tRequiredMin: number | null; // min (null when the residual is zero)
  curve: { tMin: number; ct: number }[]; // CT accumulating at the residual
};


/**
 * Sight-distance profile (trn.sight_distance). Carries the design speed
 * and grade, the perception–reaction and braking distances that sum to
 * the SSD, and — when supplied — the decision and passing distances
 * (the passing four-part split) and the sight distance available, so
 * the renderer draws the road profile with the distance segments and
 * the provided-distance check without deriving anything itself.
 * 2D profile + 3D road strip (nominal 7.3 m two-lane width, car and
 * object blocks nominal — the module carries no carriageway width).
 */
export type SightDistancePlot = {
  kind: "sight_distance";
  speed: number; // km/h or mph
  speedUnit: string;
  lengthUnit: string; // "m" or "ft"
  gradePercent: number; // % (signed, + uphill)
  dReaction: number; // m or ft
  dBraking: number; // m or ft
  ssd: number; // m or ft
  dsd: number | null;
  psd: number | null;
  psdParts: { d1: number; d2: number; d3: number; d4: number } | null;
  provided: number | null; // m or ft
};

/**
 * Pavement traffic (transport.pavement_traffic). Carries the waterfall
 * steps (AADT reduced factor by factor to daily ESALs) and the
 * cumulative design traffic by year, so the renderer draws the funnel
 * and the growth curve without deriving anything itself. 2D only: a
 * funnel and a curve have no 3D geometry.
 */
export type TrafficWaterfallPlot = {
  kind: "traffic_waterfall";
  funnel: { label: string; value: number }[]; // veh/day → ESALs/day
  growthCurve: { year: number; cumMillions: number }[]; // ×10⁶ ESALs
  esalDay: number; // ESALs/day
  growthFactor: number; // G
  w18: number; // ESALs
  w18Millions: number; // ×10⁶ ESALs
  designLife: number; // years
  growthRatePct: number; // %/year
};

/**
 * Flexible pavement layers (transport.pavement_flexible). Carries each
 * layer's thickness and the structural number it contributes, plus the
 * required and provided SN, so the renderer draws the layer
 * cross-section and the SN comparison without deriving anything itself.
 * The 3D blocks are 1 m × 1 m in plan (stated nominal — the module
 * sizes thickness only, not plan dimensions).
 */
export type PavementLayersPlot = {
  kind: "pavement_layers";
  layers: { name: string; thicknessMm: number; sn: number }[];
  snReq: number;
  snProv: number;
  margin: number;
  utilisation: number | null;
  mrMpa: number; // MPa
};

/**
 * Rigid pavement slab (transport.pavement_rigid). Carries the slab
 * thickness, the computed radii of relative stiffness and resisting
 * section, the contact radius and wheel load, and the three Westergaard
 * stresses with their ratios, so the renderer draws the slab plan with
 * the interior/edge/corner load positions and the stress bars without
 * deriving anything itself. The plan is drawn 2l × 2l (the radius of
 * relative stiffness is the slab's influence size, not a plan input).
 */
export type RigidSlabPlot = {
  kind: "rigid_slab";
  hMm: number; // slab thickness (mm)
  lMm: number; // radius of relative stiffness (mm)
  bMm: number; // equivalent radius of resisting section (mm)
  aMm: number; // contact radius (mm)
  loadKn: number; // kN
  sigmaI: number; // MPa
  sigmaE: number; // MPa
  sigmaC: number; // MPa
  sigmaMax: number; // MPa
  srI: number;
  srE: number;
  srC: number;
  fR: number; // MPa
  governing: string; // "interior" | "edge" | "corner"
  utilisation: number;
};

/**
 * Highway segment (trn.highway_capacity). Carries the lane count, the
 * demand and capacity per lane, the v/c ratio, the density and the LOS,
 * plus the mean vehicle spacing the engine derives from the density, so
 * the renderer draws the lane plan with cars at that spacing and the
 * LOS scale without deriving anything itself. The lane width (3.65 m,
 * a standard 12 ft lane) is nominal — the module carries none.
 */
export type HighwaySegmentPlot = {
  kind: "highway_segment";
  facility: string; // "freeway" | "multilane"
  numLanes: number;
  vp: number; // pc/h/ln
  capLane: number; // pc/h/ln
  capTotal: number; // pc/h
  vcRatio: number;
  density: number; // pc/mi/ln
  los: string; // A–F
  ffs: number; // mph
  fHv: number;
  spacingM: number | null; // m between vehicles in a lane
  lengthM: number | null; // m drawn (three spacings)
  laneWidthM: number; // m (nominal 3.65)
};

/**
 * Signal timing (trn.signal_timing). Carries the practical and optimum
 * cycle lengths, the total lost time, each phase's flow ratio, green
 * and Webster delay, and the pedestrian minimum green, so the renderer
 * draws the cycle timeline and the delay bars without deriving anything
 * itself. 2D only: a timing diagram has no 3D geometry. Oversaturated
 * intersections carry no plot at all.
 */
export type SignalTimingPlot = {
  kind: "signal_timing";
  cycle: number; // s
  optimumCycle: number; // s
  lostTime: number; // s
  phases: { name: string; y: number; green: number; delay: number | null }[];
  ped: { phase: string; minGreen: number } | null;
};

/**
 * Concrete mix proportions (mat.concrete_mix_design). Carries the
 * masses and absolute volumes of cement, water, fine and coarse
 * aggregate (plus air volume), the total mass and the mix ratio, so the
 * renderer draws the 1 m³ mass and volume stacks without deriving
 * anything itself. The 3D columns are 1 m × 1 m in plan (stated
 * nominal — the payload carries relative masses and volumes).
 */
export type MixProportionsPlot = {
  kind: "mix_proportions";
  masses: { cement: number; water: number; fine: number; coarse: number }; // kg/m³
  volumes: { cement: number; water: number; air: number; fine: number; coarse: number }; // m³
  totalMass: number; // kg/m³
  fCr: number; // MPa
  wcRatio: number;
  ratioFine: number;
  ratioCoarse: number;
};

/**
 * Slump test (mat.slump). Carries the measured and reported slumps,
 * the BS EN 206 class (or "below S1") and the class table itself, so
 * the renderer draws the cone before/after subsidence and the class
 * scale without deriving anything itself. The cone is the standard
 * BS EN 12350-2 mould (300 mm high, 100 mm top, 200 mm bottom).
 * A shear/collapse slump carries no plot at all.
 */
export type SlumpTestPlot = {
  kind: "slump_test";
  measured: number; // mm
  reported: number; // mm
  classLabel: string; // "S1"–"S5" or "below S1"
  classNo: number; // 0 below S1, else 1–5
  specified: string | null; // "S1"–"S5" or null
  classes: { label: string; lo: number; hi: number | null; desc: string }[];
};

/**
 * Steel tensile test (mat.steel_tensile). Carries the coupon shape and
 * size, the gauge lengths before and after fracture, the strengths and
 * elongation, and the engine's own elastic (σ, ε) readings, so the
 * renderer draws the coupon and the elastic stress–strain line without
 * deriving anything itself. Nothing is drawn beyond the elastic range:
 * the test never measured a post-yield curve, so f_u is shown as a
 * level only, never as a curve point.
 */
export type TensileTestPlot = {
  kind: "tensile_test";
  shape: string; // "round" | "flat"
  diameterMm: number | null;
  widthMm: number | null;
  thicknessMm: number | null;
  gaugeLengthMm: number; // mm
  finalLengthMm: number; // mm
  areaMm2: number;
  fY: number; // MPa
  fU: number; // MPa
  E: number | null; // MPa (null when no elastic readings)
  elongationPct: number; // %
  fuFyRatio: number;
  elasticPoints: { sigma: number; eps: number }[]; // MPa, mm/mm
};

/**
 * Flexural prism (mat.flexural_strength). Carries the prism geometry,
 * the loading configuration and each specimen's failure load with its
 * modulus of rupture, plus the mean, characteristic and minimum values,
 * so the renderer draws the prism under its loads and the specimen
 * bars without deriving anything itself.
 */
export type FlexuralPrismPlot = {
  kind: "flexural_prism";
  loading: string; // "third_point" | "centre_point"
  spanMm: number;
  widthMm: number;
  depthMm: number;
  specimens: { loadKn: number; fR: number }[]; // kN, MPa
  fRm: number; // MPa
  fRk: number | null; // MPa (null with one specimen)
  s: number | null; // MPa
  fRMin: number; // MPa
  specified: number | null; // MPa
};

/**
 * Earthwork volumes (general.earthwork_volumes). Carries each segment's
 * end-area and (where mid-sections were supplied) prismoidal cut and
 * fill, plus the totals, so the renderer draws the per-segment and
 * totals bars without deriving anything itself. 2D only: section areas
 * are volumes per segment, not a cross-section shape. A segment without
 * mid-sections carries null prismoidal values and the totals flag is set.
 */
export type EarthworkVolumesPlot = {
  kind: "earthwork_volumes";
  segments: {
    index: number;
    lengthM: number;
    cutEa: number;
    fillEa: number;
    cutPr: number | null;
    fillPr: number | null;
  }[];
  cutEa: number; // m³
  fillEa: number; // m³
  netEa: number; // m³
  cutPr: number; // m³
  fillPr: number; // m³
  netPr: number; // m³
  prismoidalPartial: boolean;
};

/**
 * Two simultaneous equations (math.linear_system_2x2). Carries each
 * line's drawn endpoints (from the equation itself — a line with b = 0
 * is vertical, x = c/a), the solution and the determinant, plus the
 * window the lines are drawn over, so the renderer draws the two lines
 * meeting at the solution without deriving anything itself. 2D only: a
 * graph has no 3D geometry.
 */
export type LinearSystemPlot = {
  kind: "linear_system";
  lines: { eq: number; x0: number; y0: number; x1: number; y1: number }[];
  xSol: number;
  ySol: number;
  det: number;
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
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
  | AxialBarPlot
  | StressProfilePlot
  | TensionBarPlot
  | SteelColumnPlot
  | BoltedConnectionPlot
  | WindLoadPlot
  | SeismicLoadPlot
  | LoadCombinationsPlot
  | PermeabilityPlot
  | CbrCurvePlot
  | SettlementPlot
  | PhaseDiagramPlot
  | SptCptPlot
  | PileCapacityPlot
  | PileGroupPlot
  | PlasticityPlot
  | CompactionPlot
  | GradingPlot
  | ShearEnvelopePlot
  | RcSectionPlot
  | ShearTrussPlot
  | ShearStirrupsPlot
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
  | StripFootingPlot
  | RaftPlanPlot
  | CombinedFootingPlot
  | SlabOnewayPlot
  | SlabTwowayPlot
  | SlabDdmPlot
  | BbsSchedulePlot
  | EarthPressurePlot
  | SlopeStabilityPlot
  | HorizontalCurvePlot
  | ConsolidationPlot
  | PipeFlowPlot
  | SedimentationPlot
  | LevelProfilePlot
  | HydrostaticPressurePlot
  | VenturiMeterPlot
  | RationalProfilePlot
  | PumpSystemPlot
  | UnitHydrographPlot
  | FloodFrequencyPlot
  | InfiltrationBalancePlot
  | WaterDemandPlot
  | FilterBedsPlot
  | DisinfectionCtPlot
  | SightDistancePlot
  | TrafficWaterfallPlot
  | PavementLayersPlot
  | RigidSlabPlot
  | HighwaySegmentPlot
  | SignalTimingPlot
  | MixProportionsPlot
  | SlumpTestPlot
  | TensileTestPlot
  | FlexuralPrismPlot
  | EarthworkVolumesPlot
  | LinearSystemPlot;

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
  /**
   * What the engine did NOT evaluate — scope limits, enhancements that
   * need inputs the module does not take (the flexure minimum/maximum
   * steel needs the overall depth h; shear enhancement needs a_v).
   * Carried from the engine response by mapEngine and rendered with
   * their table mentions linked, in the chat card and on the analysis
   * page. Absent on old stored examples and the hand-written examples
   * that predate the field — those simply show no Limitations section.
   */
  limitations?: string[];
  provenance: Provenance;
};

/**
 * Advisory design-target steps, derived from their check (2026-12-06,
 * polish P2 visual fix).
 *
 * The engine builds the design-target step and its check together
 * (_design_target_check in slope_stability.py) and current engine code
 * marks the step `advisory: true` — but the DEPLOYED engine predates
 * that flag (Render auto-deploy is off), so a live solve returns the
 * step without it while the check still carries level "advisory". The
 * bundled fallback JSON (verified-testing-examples.json, regenerated
 * from that engine) has the same gap. Without this derivation the
 * worked panel renders the design note with the same amber note as
 * every other step — the live failure of 2026-12-06 (infinite slope,
 * FS = 1.094, permanent).
 *
 * The derivation is safe: it only fires when an advisory check exists
 * AND a step carries the engine's own design-target label
 * ("Design-target check — …", built by the same engine function as the
 * check). It never touches wording, numbers or verdicts, and it is a
 * no-op once the step already carries the flag. Remove it once the
 * deployed engine returns advisory on its steps — probe:
 * POST /compute/geotech.slope_stability with the INF_RU inputs and
 * confirm the "Design-target check" step carries advisory: true.
 */
export function applyAdvisoryDesignTargetSteps(ex: WorkedExample): WorkedExample {
  if (!ex.checks.some((c) => c.level === "advisory")) return ex;
  let changed = false;
  const steps = ex.steps.map((s) => {
    if (!s.advisory && s.label.startsWith("Design-target check")) {
      changed = true;
      return { ...s, advisory: true };
    }
    return s;
  });
  return changed ? { ...ex, steps } : ex;
}
