import type { TheoryQuestion, CalculationQuestion } from "@/lib/data/learn";

/**
 * Track-exam questions for the Water & Hydraulics and Surveying & Highways
 * tracks. Every calculation expected value is copied from a worked example
 * in the course's own lessons (see `source`); nothing is computed here.
 */
export const EXAM_THEORY: Record<string, TheoryQuestion[]> = {
  "open-channel": [
    {
      id: "open-channel-theory-1",
      prompt:
        "Explain what the hydraulic radius is and how Manning's equation relates discharge, roughness, area, hydraulic radius and bed slope in uniform flow.",
      guide: [
        "Hydraulic radius R is the flow area A divided by the wetted perimeter P.",
        "Manning's equation is Q = (1/n) A R^(2/3) S^(1/2).",
        "In uniform flow the depth and velocity stay constant along a prismatic channel.",
        "The bed slope supplies the energy lost to resistance, captured through the roughness n.",
      ],
      points: 1,
    },
    {
      id: "open-channel-theory-2",
      prompt:
        "Describe what a hydraulic jump is, why it dissipates energy, and where that dissipation is useful.",
      guide: [
        "A hydraulic jump is a rapid transition from shallow, fast supercritical flow to deeper, slower subcritical flow.",
        "It is governed by momentum, not by conservation of specific energy.",
        "Specific energy decreases across the jump through turbulence and heat.",
        "Its controlled energy dissipation is useful downstream of spillways and outlets.",
      ],
      points: 1,
    },
    {
      id: "open-channel-theory-3",
      prompt:
        "Explain what specific energy is, what critical depth is, and how the Froude number tells you whether flow is subcritical, critical or supercritical.",
      guide: [
        "Specific energy E = y + V^2/2g is the energy per unit weight of water measured from the channel bed.",
        "For a fixed discharge, critical depth y_c is the depth at which specific energy is minimum.",
        "At critical depth the Froude number Fr = 1; for a rectangular channel y_c = (q^2/g)^(1/3) and E_min = 3 y_c / 2.",
        "Fr < 1 is subcritical (deep, slow); Fr > 1 is supercritical (shallow, fast); a hydraulic jump crosses from supercritical to subcritical, straddling y_c.",
      ],
      points: 1,
    },
  ],
  "pressure-pipe-flow": [
    {
      id: "pressure-pipe-flow-theory-1",
      prompt:
        "Explain how to work out the friction head loss in a full-bore pipe running under pressure, starting from the discharge.",
      guide: [
        "Continuity gives the mean velocity V = Q/A, with A = (pi/4) D^2 for a full bore.",
        "The Reynolds number Re = V D / nu decides whether the flow is laminar or turbulent.",
        "Darcy-Weisbach gives the friction head loss h_f = f (L/D) V^2 / 2g.",
        "Friction against the wall dissipates the fall of the energy (hydraulic) grade line.",
      ],
      points: 1,
    },
    {
      id: "pressure-pipe-flow-theory-2",
      prompt:
        "Explain how the Darcy friction factor is chosen in laminar and in turbulent flow, and why the Colebrook-White equation needs iteration.",
      guide: [
        "In laminar flow (Re <= 2300) f = 64/Re exactly, independent of roughness.",
        "In turbulent flow f depends on both Re and the relative roughness epsilon/D through Colebrook-White.",
        "Colebrook-White is implicit: f appears on both sides, so it is solved by iteration.",
        "The explicit Swamee-Jain formula reproduces it to within about 2% and makes a good first guess.",
      ],
      points: 1,
    },
    {
      id: "pressure-pipe-flow-theory-3",
      prompt:
        "Explain when Hazen-Williams is used instead of Darcy-Weisbach, how minor losses are added, and why solving for discharge or diameter needs iteration.",
      guide: [
        "Hazen-Williams is an empirical shortcut for clean water near 15-20 °C in distribution mains; it needs only the roughness coefficient C (higher = smoother, cast iron about 130, PVC about 150).",
        "Unlike Darcy-Weisbach it is dimensional and water-specific, and inaccurate outside ordinary distribution velocities.",
        "Minor losses from bends, valves, entries and exits add as Sigma K V^2/2g on top of the friction loss: h = h_f + Sigma K V^2/2g.",
        "Solving for discharge or diameter is implicit — the friction factor depends on the velocity being solved for — so the engine iterates.",
      ],
      points: 1,
    },
  ],
  "sedimentation-settling": [
    {
      id: "sedimentation-settling-theory-1",
      prompt:
        "Explain how a discrete particle reaches its terminal settling velocity, state Stokes' law, and explain why the particle Reynolds number must be checked.",
      guide: [
        "The particle accelerates until the upward drag balances its net (submerged) weight, then falls at a constant terminal velocity.",
        "In the laminar range Stokes' law gives v_s = g (rho_p - rho) d^2 / 18 mu.",
        "Stokes' law is valid only for creeping flow, Re_p = v_s d / nu <= 1.",
        "For coarse sand and grit Re_p exceeds 1 and Stokes over-predicts the velocity, so the general drag law is needed instead.",
      ],
      points: 1,
    },
    {
      id: "sedimentation-settling-theory-2",
      prompt:
        "Explain the ideal-basin rule for removal in a sedimentation basin: what the surface overflow rate is, how it decides removal, and what role basin depth plays.",
      guide: [
        "The surface overflow rate is v_o = Q/A, the flow over the plan area — a critical settling velocity independent of depth.",
        "A particle with v_s >= v_o is completely removed; a slower one is removed in the fraction v_s/v_o.",
        "Removal efficiency is E = min(v_s/v_o, 1) x 100%.",
        "Depth does not change removal; it appears only in the detention time t_d = A H / Q.",
      ],
      points: 1,
    },
    {
      id: "sedimentation-settling-theory-3",
      prompt:
        "Explain the three drag regimes for a settling particle, how the general drag law covers them, and why the transitional regime must be solved by iteration.",
      guide: [
        "The particle Reynolds number Re_p sorts the regime: Stokes Re_p <= 1, transitional 1 < Re_p < 1000, Newton Re_p >= 1000.",
        "The general drag law C_D = 24/Re_p + 3/sqrt(Re_p) + 0.34 spans all three: the 24/Re_p term is Stokes and the constant 0.34 is the Newton floor.",
        "In Stokes flow v_s is proportional to d^2 (the steep limb of the log-log curve); in Newton flow C_D is nearly constant and v_s is proportional to sqrt(d) (the shallow limb).",
        "Outside Stokes there is no closed form: C_D depends on Re_p, which depends on the velocity being solved for, so the engine iterates v_s to Re_p to C_D to v_s until it converges.",
      ],
      points: 1,
    },
  ],
  "levelling-reduction": [
    {
      id: "levelling-reduction-theory-1",
      prompt:
        "Explain the readings in a level book — backsight, intermediate sight, foresight and change point — and how the rise-and-fall method carries the reduced level forward.",
      guide: [
        "The backsight is the first reading of a set-up, taken on a point of known reduced level.",
        "Intermediate sights lie between the backsight and foresight; the foresight is the last reading before the instrument moves.",
        "A change point is read twice — as a foresight closing one set-up and a backsight opening the next — to carry the level across the move.",
        "Rise/fall = previous reading minus current reading; RL_i = RL_{i-1} + rise - fall.",
      ],
      points: 1,
    },
    {
      id: "levelling-reduction-theory-2",
      prompt:
        "State the three arithmetic checks on a reduced level book and explain which check catches a mis-reduced intermediate sight.",
      guide: [
        "Sum of backsights minus sum of foresights equals the last reduced level minus the first.",
        "Total rise minus total fall equals the last reduced level minus the first.",
        "The collimation check: the sum of all reduced levels equals the sum of each set-up's HPC (once per reduced point in it) minus the sum of every intermediate sight and foresight.",
        "Sigma BS - sigma FS is blind to intermediate sights, so only the collimation check catches a mis-reduced intermediate sight.",
      ],
      points: 1,
    },
    {
      id: "levelling-reduction-theory-3",
      prompt:
        "Explain what a levelling misclosure is, how it is judged against a permissible tolerance, and how it is distributed so the run closes.",
      guide: [
        "The misclosure e = RL_computed - RL_known is the gap between the computed closing level and the known benchmark, reported in millimetres.",
        "It is the accumulated small errors of reading, refraction and collimation over the run.",
        "If |e| exceeds the permissible misclosure the work is rejected and re-levelled; if it is within tolerance the small error is distributed back through the run.",
        "The correction at each station is -e times a weight w_i growing from 0 at the datum to 1 at the close — by chainage when distances are known, per set-up otherwise — so the adjusted last level lands exactly on the benchmark.",
      ],
      points: 1,
    },
  ],
  "traverse-surveying": [
    {
      id: "traverse-surveying-theory-1",
      prompt:
        "Explain what should close in a closed traverse, how the linear misclosure is found from the latitudes and departures, and how it is judged.",
      guide: [
        "The interior angles should sum to (n-2) x 180 degrees, and the east and north components should each sum to zero.",
        "Each leg's latitude is delta N = L cos theta and its departure is delta E = L sin theta.",
        "The linear misclosure is e = sqrt((sum E)^2 + (sum N)^2) from the residuals that fail to sum to zero.",
        "The raw closure is judged against the project's own minimum relative precision (for example 1:5000 for control work).",
      ],
      points: 1,
    },
    {
      id: "traverse-surveying-theory-2",
      prompt:
        "Explain the Bowditch rule for distributing traverse closure error, and when the transit rule is preferred instead.",
      guide: [
        "Bowditch assumes errors are random and proportional to distance: each leg's correction is -(leg length / total perimeter) x total misclosure.",
        "The transit rule corrects by latitude and departure instead, assuming the angles are markedly more precise than the distances.",
        "After corrections are applied the coordinates are recomputed and the loop closes exactly.",
        "When the raw closure fails the project limit the adjustment is withheld — no adjusted coordinates or area are presented as accepted output.",
      ],
      points: 1,
    },
    {
      id: "traverse-surveying-theory-3",
      prompt:
        "Explain how adjusted traverse legs become station coordinates and how the enclosed area is found from them.",
      guide: [
        "Each leg's latitude delta N = L cos theta and departure delta E = L sin theta are accumulated from the start station to give every vertex its coordinates.",
        "Coordinates must come from the adjusted legs — after the Bowditch corrections — so the loop closes exactly on the start station.",
        "The enclosed area comes from the coordinate (shoelace) formula: A = 1/2 |sum(E_i N_{i+1} - E_{i+1} N_i)|.",
        "The sign depends on traversal direction (counterclockwise positive, clockwise negative), so the absolute value is taken; the area is computed from coordinates translated to the start station so a large origin does not distort it, and when the adjustment is withheld no area is reported.",
      ],
      points: 1,
    },
  ],
  "horizontal-vertical-alignment": [
    {
      id: "horizontal-vertical-alignment-theory-1",
      prompt:
        "Explain how the geometry of a circular horizontal curve follows from its radius R and deflection angle Delta, and what sets the radius.",
      guide: [
        "Tangent length T = R tan(Delta/2).",
        "Arc length L = pi R Delta / 180 degrees, and long chord C = 2R sin(Delta/2).",
        "The curve radius is chosen to limit centripetal acceleration for the design speed.",
        "Steeper curves and higher speeds need superelevation (banking) to help vehicles stay on the curve.",
      ],
      points: 1,
    },
    {
      id: "horizontal-vertical-alignment-theory-2",
      prompt:
        "Explain how a vertical curve is designed: what a parabolic vertical curve connects, how its length is set, and what controls crest and sag curves differently.",
      guide: [
        "A vertical curve is a parabola smoothly connecting two grades; its length is L = K x Delta g, where K is the length per percent of grade change.",
        "K is chosen so drivers can see far enough to stop safely, with different formulas for crest and sag curves.",
        "On a crest the control is sight distance (inadequate length blocks sight lines); stopping sight distance must be checked first.",
        "On a sag the controls are headlight range, comfort and drainage.",
      ],
      points: 1,
    },
    {
      id: "horizontal-vertical-alignment-theory-3",
      prompt:
        "Explain why a spiral transition is used between a straight and a circular curve, and how superelevation is ramped along it.",
      guide: [
        "An abrupt straight-to-circular transition produces a sudden lateral acceleration — uncomfortable and potentially unsafe.",
        "A spiral (clothoid) gradually increases curvature from 0 on the tangent to the full circular radius, smoothing the transition; its geometry follows r times s = A^2.",
        "The banking is ramped along the spiral from 0 on the tangent to full superelevation on the circular curve — never applied abruptly.",
        "The runoff length is set by the relative gradient (AASHTO: 1:200 maximum for the design speed); modern standards often require spirals for safety and comfort, though simple low-speed curves sometimes omit them.",
      ],
      points: 1,
    },
  ],
};

export const EXAM_CALC: Record<string, CalculationQuestion[]> = {
  "open-channel": [
    {
      id: "open-channel-calc-1",
      prompt:
        "A trapezoidal channel has bottom width b = 6 m, flow depth y = 2 m, side slope z = 2 (2H:1V), Manning roughness n = 0.025 and bed slope S = 0.001. What is the discharge Q?",
      expected: 30.723,
      unit: "m³/s",
      tolerance: 0.02,
      points: 1,
      source: "open-channel:manning",
    },
    {
      id: "open-channel-calc-2",
      prompt:
        "A circular pipe of diameter D = 1.2 m, Manning roughness n = 0.013 and bed slope S = 0.004 carries a discharge Q = 1.5 m³/s running part-full. What is the normal depth y_n?",
      expected: 0.676,
      unit: "m",
      tolerance: 0.02,
      points: 1,
      source: "open-channel:manning-circular",
    },
    {
      id: "open-channel-calc-3",
      prompt:
        "A hydraulic jump in a wide rectangular channel has upstream depth y1 = 0.5 m and unit discharge q = 3 m²/s. What is the sequent depth y2?",
      expected: 1.682,
      unit: "m",
      tolerance: 0.02,
      points: 1,
      source: "open-channel:hydraulic-jump",
    },
    {
      id: "open-channel-calc-4",
      prompt:
        "A trapezoidal channel has bottom width b = 6 m, flow depth y = 2 m, side slope z = 2 (2H:1V), Manning roughness n = 0.025 and bed slope S = 0.001. What is the mean flow velocity V?",
      expected: 1.536,
      unit: "m/s",
      tolerance: 0.02,
      points: 1,
      source: "open-channel:manning",
    },
    {
      id: "open-channel-calc-5",
      prompt:
        "A hydraulic jump in a wide rectangular channel has upstream depth y1 = 0.5 m, unit discharge q = 3 m²/s and sequent depth y2 = 1.682 m. How much specific energy is dissipated across the jump (Delta E)?",
      expected: 0.491,
      unit: "m",
      tolerance: 0.02,
      points: 1,
      source: "open-channel:hydraulic-jump",
    },
    {
      id: "open-channel-calc-6",
      prompt:
        "A wide rectangular channel carries a unit discharge q = 3 m²/s. What is the critical depth y_c?",
      expected: 0.972,
      unit: "m",
      tolerance: 0.02,
      points: 1,
      source: "open-channel:hydraulic-jump",
    },
  ],
  "pressure-pipe-flow": [
    {
      id: "pressure-pipe-flow-calc-1",
      prompt:
        "A 1 km, 300 mm cast-iron main (roughness epsilon = 0.045 mm) carries Q = 0.1 m³/s of water (kinematic viscosity nu = 1.004 x 10^-6 m²/s). The Colebrook-White friction factor is f = 0.015218. What is the friction head loss h_f by Darcy-Weisbach?",
      expected: 5.175,
      unit: "m",
      tolerance: 0.02,
      points: 1,
      source: "pressure-pipe-flow:pipe-flow",
    },
    {
      id: "pressure-pipe-flow-calc-2",
      prompt:
        "A 300 mm diameter pipe carries a discharge Q = 0.1 m³/s running full under pressure. What is the mean velocity V?",
      expected: 1.4147,
      unit: "m/s",
      tolerance: 0.02,
      points: 1,
      source: "pressure-pipe-flow:pipe-flow",
    },
    {
      id: "pressure-pipe-flow-calc-3",
      prompt:
        "A 1 km, 300 mm cast-iron main (roughness epsilon = 0.045 mm) carries Q = 0.1 m³/s of water (kinematic viscosity nu = 1.004 x 10^-6 m²/s), giving a Reynolds number Re = 422724. What is the Darcy friction factor f from Colebrook-White?",
      expected: 0.015218,
      unit: null,
      tolerance: 0.02,
      points: 1,
      source: "pressure-pipe-flow:pipe-flow",
    },
    {
      id: "pressure-pipe-flow-calc-4",
      prompt:
        "A 300 mm diameter pipe runs full under pressure. What is its flow area A?",
      expected: 0.070686,
      unit: "m²",
      tolerance: 0.02,
      points: 1,
      source: "pressure-pipe-flow:pipe-flow",
    },
    {
      id: "pressure-pipe-flow-calc-5",
      prompt:
        "Water flows in a 300 mm diameter pipe at a mean velocity V = 1.4147 m/s (kinematic viscosity nu = 1.004 x 10^-6 m²/s). What is the Reynolds number Re?",
      expected: 422724,
      unit: null,
      tolerance: 0.02,
      points: 1,
      source: "pressure-pipe-flow:pipe-flow",
    },
    {
      id: "pressure-pipe-flow-calc-6",
      prompt:
        "A cast-iron pipe has absolute roughness epsilon = 0.045 mm and diameter D = 300 mm. What is the relative roughness epsilon/D?",
      expected: 0.00015,
      unit: null,
      tolerance: 0.02,
      points: 1,
      source: "pressure-pipe-flow:pipe-flow",
    },
  ],
  "sedimentation-settling": [
    {
      id: "sedimentation-settling-calc-1",
      prompt:
        "Fine sand of density rho_p = 2650 kg/m³ and diameter d = 0.02 mm settles in water at 20 °C (density rho = 998.2 kg/m³, dynamic viscosity mu = 1.00175 x 10^-3 Pa·s). What is its terminal settling velocity v_s by Stokes' law?",
      expected: 0.3595,
      unit: "mm/s",
      tolerance: 0.02,
      points: 1,
      source: "sedimentation-settling:sedimentation",
    },
    {
      id: "sedimentation-settling-calc-2",
      prompt:
        "A sedimentation basin passes a design flow Q = 8000 m³/d over a surface area A = 200 m². What is the surface overflow rate v_o?",
      expected: 40,
      unit: "m/d",
      tolerance: 0.02,
      points: 1,
      source: "sedimentation-settling:sedimentation",
    },
    {
      id: "sedimentation-settling-calc-3",
      prompt:
        "In a sedimentation basin with surface overflow rate v_o = 40 m/d, a fine sand particle settles at v_s = 31.06 m/d (0.3595 mm/s). What is its removal efficiency E in the ideal basin?",
      expected: 77.7,
      unit: "%",
      tolerance: 0.02,
      points: 1,
      source: "sedimentation-settling:sedimentation",
    },
    {
      id: "sedimentation-settling-calc-4",
      prompt:
        "A fine sand particle settles at v_s = 3.595 x 10^-4 m/s and has diameter d = 0.02 mm in water with kinematic viscosity nu = 1.004 x 10^-6 m²/s. What is its particle Reynolds number Re_p?",
      expected: 0.0072,
      unit: null,
      tolerance: 0.02,
      points: 1,
      source: "sedimentation-settling:sedimentation",
    },
    {
      id: "sedimentation-settling-calc-5",
      prompt:
        "A sedimentation basin has surface area A = 200 m² and depth H = 3 m, and passes a design flow Q = 8000 m³/d. What is the detention (retention) time t_d, in hours?",
      expected: 1.8,
      unit: "h",
      tolerance: 0.02,
      points: 1,
      source: "sedimentation-settling:sedimentation",
    },
    {
      id: "sedimentation-settling-calc-6",
      prompt:
        "A sedimentation basin runs at a surface overflow rate v_o = 40 m/d. Fine sand of density rho_p = 2650 kg/m³ settles in water at 20 °C (density rho = 998.2 kg/m³, dynamic viscosity mu = 1.00175 x 10^-3 Pa·s). What is the smallest particle diameter d* that is fully removed (settling velocity equal to the overflow rate)?",
      expected: 0.0227,
      unit: "mm",
      tolerance: 0.02,
      points: 1,
      source: "sedimentation-settling:sedimentation",
    },
  ],
  "levelling-reduction": [
    {
      id: "levelling-reduction-calc-1",
      prompt:
        "A level run starts at a bench mark of RL 100.000 m. Set-up 1: backsight 2.000 m, intermediate sights 1.500 m at A and 1.000 m at B, foresight 0.800 m at change point CP1. Set-up 2: backsight 1.800 m at CP1, intermediate sight 1.200 m at C, foresight 2.500 m at D. What is the reduced level of station C?",
      expected: 101.8,
      unit: "m",
      tolerance: 0.02,
      points: 1,
      source: "levelling-reduction:levelling",
    },
    {
      id: "levelling-reduction-calc-2",
      prompt:
        "In a level run the datum reduced level is 100.000 m and the backsight of the first set-up is 2.000 m. What is the height of the plane of collimation (HPC) for that set-up?",
      expected: 102,
      unit: "m",
      tolerance: 0.02,
      points: 1,
      source: "levelling-reduction:levelling",
    },
    {
      id: "levelling-reduction-calc-3",
      prompt:
        "A levelling run closes on a benchmark of known reduced level 100.480 m, but the computed closing reduced level is 100.500 m. What is the misclosure, in millimetres?",
      expected: 20,
      unit: "mm",
      tolerance: 0.02,
      points: 1,
      source: "levelling-reduction:levelling",
    },
    {
      id: "levelling-reduction-calc-4",
      prompt:
        "In a level run the backsight of set-up 1 is 2.000 m and the backsight of set-up 2 (taken at the change point) is 1.800 m. What is the sum of the backsights, Sigma BS?",
      expected: 3.8,
      unit: "m",
      tolerance: 0.02,
      points: 1,
      source: "levelling-reduction:levelling",
    },
    {
      id: "levelling-reduction-calc-5",
      prompt:
        "In a level run the change point CP1 has reduced level 101.200 m, and the backsight taken on it for set-up 2 is 1.800 m. What is the height of the plane of collimation (HPC) for set-up 2?",
      expected: 103,
      unit: "m",
      tolerance: 0.02,
      points: 1,
      source: "levelling-reduction:levelling",
    },
    {
      id: "levelling-reduction-calc-6",
      prompt:
        "A levelling run has a misclosure of +20 mm (computed closing level 20 mm above the known benchmark) over a total run of 180 m. Station C has unadjusted reduced level 101.800 m at chainage 140 m, and the misclosure is distributed by chainage. What is the adjusted reduced level of station C?",
      expected: 101.7844,
      unit: "m",
      tolerance: 0.02,
      points: 1,
      source: "levelling-reduction:levelling",
    },
  ],
  "traverse-surveying": [
    {
      id: "traverse-surveying-calc-1",
      prompt:
        "A closed traverse has four legs with whole-circle bearings and lengths: 90° / 200 m, 180° / 100 m, 270° / 200 m, 0° / 99 m. What is the linear misclosure e?",
      expected: 1,
      unit: "m",
      tolerance: 0.02,
      points: 1,
      source: "traverse-surveying:traverse-bowditch",
    },
    {
      id: "traverse-surveying-calc-2",
      prompt:
        "A closed traverse has a perimeter of 599 m and a linear misclosure of 1.000 m. What is the relative precision, expressed as 1:x — give the value of x?",
      expected: 599,
      unit: null,
      tolerance: 0.02,
      points: 1,
      source: "traverse-surveying:traverse-bowditch",
    },
    {
      id: "traverse-surveying-calc-3",
      prompt:
        "A closed traverse starts at (E 1000 m, N 1000 m) with legs 90° / 200 m, 180° / 100 m, 270° / 200 m and 0° / 99 m, adjusted by the Bowditch rule. What is the enclosed area by the shoelace (coordinate) method?",
      expected: 19899.83,
      unit: "m²",
      tolerance: 0.02,
      points: 1,
      source: "traverse-surveying:traverse-bowditch",
    },
    {
      id: "traverse-surveying-calc-4",
      prompt:
        "A closed traverse has a closing error in latitude e_N = -1.000 m and a perimeter of 599 m. By the Bowditch rule, what is the latitude correction for leg 1, which is 200 m long?",
      expected: 0.334,
      unit: "m",
      tolerance: 0.02,
      points: 1,
      source: "traverse-surveying:traverse-bowditch",
    },
    {
      id: "traverse-surveying-calc-5",
      prompt:
        "A closed traverse starts at northing N 1000.000 m. After Bowditch adjustment the leg latitudes are: leg 1 Delta N' = +0.334 m, leg 2 Delta N' = -99.833 m. What is the adjusted northing of station 3?",
      expected: 900.501,
      unit: "m",
      tolerance: 0.02,
      points: 1,
      source: "traverse-surveying:traverse-bowditch",
    },
    {
      id: "traverse-surveying-calc-6",
      prompt:
        "A closed traverse starts at northing N 1000.000 m. After Bowditch adjustment the leg latitudes are: leg 1 Delta N' = +0.334 m, leg 2 Delta N' = -99.833 m, leg 3 Delta N' = +0.334 m. What is the adjusted northing of station 4?",
      expected: 900.835,
      unit: "m",
      tolerance: 0.02,
      points: 1,
      source: "traverse-surveying:traverse-bowditch",
    },
  ],
  "horizontal-vertical-alignment": [
    {
      id: "horizontal-vertical-alignment-calc-1",
      prompt:
        "A circular horizontal curve has radius R = 300 m and deflection angle Delta = 60°. What is the tangent length T?",
      expected: 173.205,
      unit: "m",
      tolerance: 0.02,
      points: 1,
      source: "horizontal-vertical-alignment:circular-curve",
    },
    {
      id: "horizontal-vertical-alignment-calc-2",
      prompt:
        "A horizontal curve is designed for V = 80 km/h with maximum super-elevation e_max = 0.07 and maximum side friction f_max = 0.15 (K = 127). What is the minimum radius R_min?",
      expected: 229.062,
      unit: "m",
      tolerance: 0.02,
      points: 1,
      source: "horizontal-vertical-alignment:horizontal-curve",
    },
    {
      id: "horizontal-vertical-alignment-calc-3",
      prompt:
        "A crest vertical curve joins an incoming grade g1 = +2% to an outgoing grade g2 = -4% over a curve length L = 300 m. What is the rate of vertical curvature K (length per percent of grade change)?",
      expected: 50,
      unit: "m/%",
      tolerance: 0.02,
      points: 1,
      source: "horizontal-vertical-alignment:vertical-curve",
    },
    {
      id: "horizontal-vertical-alignment-calc-4",
      prompt:
        "A circular horizontal curve has radius R = 300 m and deflection angle Delta = 60°. What is the arc (curve) length L?",
      expected: 314.159,
      unit: "m",
      tolerance: 0.02,
      points: 1,
      source: "horizontal-vertical-alignment:circular-curve",
    },
    {
      id: "horizontal-vertical-alignment-calc-5",
      prompt:
        "A horizontal curve is designed for V = 80 km/h with maximum side friction f_max = 0.15 (K = 127). Beyond what radius R_nc does the curve need no super-elevation on a flat pavement?",
      expected: 335.958,
      unit: "m",
      tolerance: 0.02,
      points: 1,
      source: "horizontal-vertical-alignment:horizontal-curve",
    },
    {
      id: "horizontal-vertical-alignment-calc-6",
      prompt:
        "A crest vertical curve joins an incoming grade g1 = +2% to an outgoing grade g2 = -4% over a curve length L = 300 m, with the PVI at station 1000 m and elevation 100.000 m. What is the elevation of the high point of the curve?",
      expected: 98,
      unit: "m",
      tolerance: 0.02,
      points: 1,
      source: "horizontal-vertical-alignment:vertical-curve",
    },
  ],
};
