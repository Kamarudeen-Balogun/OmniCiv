import type { TheoryQuestion, CalculationQuestion } from "@/lib/data/learn";

/**
 * Track-exam questions for the Water & Hydraulics and Surveying & Highways
 * tracks. Every calculation expected value is copied from a worked example
 * in the course's own lessons (see `source`); nothing is computed here.
 */
export const EXAM_THEORY: Record<string, TheoryQuestion[]> = {
  "fluid-mechanics": [
    {
      id: "fluid-mechanics-theory-1",
      prompt:
        "Explain hydrostatic pressure: how pressure varies with depth, why the pressure distribution on a vertical surface is triangular, and how the total force on the surface is found — including the difference between gauge and absolute pressure.",
      guide: [
        "States p = ρgh and that pressure grows linearly with depth — about 9.81 kPa per metre of water",
        "Explains the triangular distribution: zero at the free surface, maximum at the bottom",
        "States F = p_c·A — the pressure at the centroid times the area",
        "Explains gauge versus absolute pressure and that the atmosphere cancels on the dry side, so the force comes from gauge pressure",
      ],
      points: 1,
    },
    {
      id: "fluid-mechanics-theory-2",
      prompt:
        "Explain continuity and Bernoulli's equation, what each head term means, and how a Venturi meter uses them to measure discharge — including the ideal-flow condition Bernoulli assumes.",
      guide: [
        "States continuity Q = AV: discharge is constant along the pipe",
        "States Bernoulli's equation as pressure head + velocity head + elevation head = constant total head",
        "Explains the Venturi: narrowing the pipe speeds the water up (continuity) and the pressure falls (Bernoulli), and the pressure drop measures the discharge",
        "States that Bernoulli assumes no head loss, so a real meter reads slightly less than the ideal value",
      ],
      points: 1,
    },
    {
      id: "fluid-mechanics-theory-3",
      prompt:
        "Explain the Reynolds number, what decides whether pipe flow is laminar or turbulent, and how the friction factor and head loss follow — including what happens to head loss when the velocity doubles.",
      guide: [
        "States Re = VD/ν and the thresholds: below ~2,000 laminar, above ~4,000 turbulent",
        "Explains that the Darcy friction factor comes from the Colebrook equation, depending on Re and the relative roughness ε/D",
        "States Darcy–Weisbach h_f = f·(L/D)·(V²/2g) and that head loss grows with the square of velocity",
        "Explains that a head loss is energy spent to friction and does not come back",
      ],
      points: 1,
    },
  ],
  "hydrology": [
    {
      id: "hydrology-theory-1",
      prompt:
        "Explain the rational method: what the runoff coefficient means, what the formula Q = C·i·A/3.6 assumes, and when the method is reasonable — including where its largest uncertainty sits.",
      guide: [
        "Defines C as the fraction of rainfall that becomes runoff, giving typical values (near 0.9 for roofs/asphalt, 0.2–0.4 for grass/forest)",
        "States the formula and the 3.6 unit conversion from mm/hr over km² to m³/s",
        "States the assumptions: uniform rainfall at constant intensity over the whole catchment — reasonable only for small catchments (under ~5 km²)",
        "Identifies the runoff coefficient as the largest uncertainty, chosen from tables by land use, soil and slope, and states it must be reported with the result",
      ],
      points: 1,
    },
    {
      id: "hydrology-theory-2",
      prompt:
        "Explain the time of concentration and the IDF curves: what Tc is, why the design storm duration is taken equal to Tc, and how the design intensity is read.",
      guide: [
        "Defines Tc as the travel time from the farthest point of the catchment to the outlet",
        "Explains that at duration Tc the whole catchment contributes at the highest intensity that lasts that long — the worst case",
        "Explains IDF curves (intensity–duration–frequency) as built from the local rain record, read at duration Tc for the chosen return period",
        "Notes that short storms are more intense than long ones for the same return period",
      ],
      points: 1,
    },
    {
      id: "hydrology-theory-3",
      prompt:
        "Explain flood frequency: what a return period means, how a Gumbel fit turns a record of annual maxima into a design flood, and why a short record makes the result uncertain.",
      guide: [
        "States that a 100-year flood has a 1% chance of being equalled or exceeded in any single year — not a schedule",
        "Explains the Gumbel fit: scale and location from the record's mean and standard deviation, quantile from the reduced variate",
        "States that extrapolating a short record (e.g. 20 years) to a 100-year flood is uncertain and must be flagged as an estimate",
        "Distinguishes peak (what drains are sized on) from volume (what reservoirs and flood storage are sized on)",
      ],
      points: 1,
    },
  ],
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
  "water-treatment": [
    {
      id: "water-treatment-theory-1",
      prompt:
        "Explain how raw-water quality decides the treatment train, and what the WHO guideline values require the treated water to meet.",
      guide: [
        "Names the qualities that decide: turbidity, colour, pathogens and chemistry (iron, manganese, hardness, pH)",
        "Explains that a clear upland reservoir needs little more than disinfection while a turbid river needs the full train",
        "States the WHO targets: zero E. coli in 100 mL, turbidity below 1 NTU, free chlorine residual 0.2–0.5 mg/L at the tap",
        "Explains why turbidity is the master variable: it carries pathogens, shields them from disinfectant, and consumes chlorine",
      ],
      points: 1,
    },
    {
      id: "water-treatment-theory-2",
      prompt:
        "Explain coagulation and flocculation: why colloids will not settle on their own, what each step does, and how the jar test sets the dose.",
      guide: [
        "Explains that colloids are held apart by negative surface charge and never settle unaided",
        "States coagulation (alum or ferric chloride) neutralises the charge so particles can stick",
        "States flocculation stirs gently for 20–30 minutes so particles collide and grow into settleable flocs — too fast breaks them, too slow never meets them",
        "Explains the jar test: six beakers, six doses, the lowest dose that gets the turbidity down is the plant's dose, repeated whenever the raw water changes",
      ],
      points: 1,
    },
    {
      id: "water-treatment-theory-3",
      prompt:
        "Explain filtration and disinfection as the final barriers: how a rapid sand filter is sized and run, and how the CT rule sets the chlorine dose.",
      guide: [
        "States filter area = flow ÷ rate, and that the worked plant needs 83.33 m² as four beds of 21 m² (20.83 rounded up, so the real rate is 4.96 m/h)",
        "Explains backwash: clean water up through the bed for ten minutes, taking 4.2% of production — the plant is sized on net production — and with one bed out the rate on the remaining three rises to 6.61 m/h, above the 5 m/h design rate, so the plant runs faster during backwash or carries a standby bed",
        "States the CT rule (concentration × contact time, with C the residual at the tank outlet) and the worked plant's CT = 15 mg·min/L against the 3-log Giardia requirement of 106 at 10 °C and pH 7.0",
        "Notes the requirement is NOT met — short by 91 — and that the plant needs 212 minutes of contact at this residual; a prudent design carries margin",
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
  "pavement-design": [
    {
      id: "pavement-design-theory-1",
      prompt:
        "Explain what an ESAL is, why pavement damage is counted in ESALs rather than vehicles, and how a road's AADT becomes its design ESALs.",
      guide: [
        "Defines an ESAL as one 80 kN standard-axle pass and says a heavy vehicle is worth its truck factor in ESALs, while cars count for almost nothing",
        "Explains the fourth-power law: damage grows with the fourth power of axle load, so a 10% overload is a 46% increase in damage",
        "Walks the chain: AADT × % heavy × directional distribution × lane factor × truck factor gives the daily ESALs in the design lane",
        "Applies the growth factor G = ((1+r)^n − 1)/r to get the design ESALs over the life, and uses the worked road's numbers (240/day, G = 26.87, 2.35 million)",
      ],
      points: 1,
    },
    {
      id: "pavement-design-theory-2",
      prompt:
        "Explain the AASHTO structural number: what each layer contributes, what the drainage coefficients do, and how a section is judged adequate.",
      guide: [
        "States SN = a₁D₁ + a₂D₂m₂ + a₃D₃m₃, with thicknesses in inches and drainage coefficients on the granular layers",
        "Explains the layer coefficients as each material's structural value per inch — asphalt 0.44, base 0.14, subbase 0.11 — and that the design trades expensive asphalt against cheap granular thickness",
        "Says the required SN is solved from the AASHTO 1993 equation (bisection, verified by substitution) — the nomograph reading of 3.40 is superseded by the equation's 3.47",
        "Judges the worked section: SN = 3.56 provided against 3.47 required — adequate, with 0.09 to spare; a 150 mm base would have provided only 3.43 and failed",
      ],
      points: 1,
    },
    {
      id: "pavement-design-theory-3",
      prompt:
        "Explain how a concrete slab carries a wheel load, what Westergaard's stress depends on, and what the stress ratio says about fatigue.",
      guide: [
        "Explains that a rigid pavement works by the slab bending and spreading the load itself, unlike a flexible pavement's layered spread",
        "States Westergaard's interior stress and that it falls with the square of the slab thickness, and that the radius of relative stiffness l is computed from E, h, μ and k — never taken as a given",
        "Distinguishes interior, edge and corner loading, with interior the lowest and edge/corner higher, so all three must be checked — here the edge governs (2.415 MPa)",
        "Interprets the stress ratio: the interior ratio 0.36 is below ~0.45 and effectively never fatigues, but the governing edge ratio 0.54 is above it — a finite fatigue life at the edge, not an overstress (2.415 < 4.5 MPa)",
      ],
      points: 1,
    },
  ],
  "highway-operations": [
    {
      id: "highway-operations-theory-1",
      prompt:
        "Explain what stopping sight distance is, what its two parts are, and why the grade enters the braking distance with its sign.",
      guide: [
        "SSD is the distance a driver needs to see an object, react, and stop: perception–reaction distance plus braking distance.",
        "Reaction distance is steady speed times reaction time (0.278·V·t in metric); braking distance is V²/(254·(f + G)).",
        "The grade is signed, positive uphill: it helps braking uphill (f + G grows) and hurts it downhill (f + G shrinks).",
        "The reaction time (2.5 s) and friction (0.35) are stated AASHTO assumptions, changeable when the project values are known.",
      ],
      points: 1,
    },
    {
      id: "highway-operations-theory-2",
      prompt:
        "Explain how a freeway segment's level of service is found: what the demand flow rate is, where capacity comes from, and what density and v/c each say.",
      guide: [
        "Demand is converted to passenger cars per hour per lane: v_p = V/(PHF·N·f_HV·f_p), with f_HV from the truck/RV shares and terrain.",
        "Capacity per lane comes from the free-flow speed via the HCM capacity table (2,400 pc/h/ln at 70–75 mph).",
        "v/c says how full the road is; density D = v_p/S says how crowded it feels, and LOS follows the density thresholds (A ≤ 11 … E ≤ 45, F above).",
        "Density is computed at the free-flow speed — the HCM speed–flow curve is not modelled, so near capacity the LOS is indicative, not definitive.",
      ],
      points: 1,
    },
    {
      id: "highway-operations-theory-3",
      prompt:
        "Explain Webster's signal timing: what the flow ratios and their sum Y mean, what the optimum cycle is, and what happens when Y reaches 1.",
      guide: [
        "Each phase has a flow ratio y = q/s (demand against saturation flow); Y is the sum of the critical ratios.",
        "Webster's optimum cycle is C_o = (1.5·L + 5)/(1 − Y); the practical cycle rounds it up to the next 5 s.",
        "Greens share C − L in proportion to the flow ratios, and sum to C − L exactly.",
        "At Y ≥ 1 the intersection is oversaturated and no Webster cycle exists — the engine refuses rather than returning a meaningless number.",
      ],
      points: 1,
    },
  ],
  "water-supply-drainage": [
    {
      id: "water-supply-drainage-theory-1",
      prompt:
        "Explain total dynamic head: what its four parts are, how friction head loss is found, and how the head turns into shaft power — including what the pump efficiency does to the answer.",
      guide: [
        "States H = H_static + h_f + h_minor + H_residual and names all four parts",
        "Explains friction loss from Darcy–Weisbach (f from Colebrook–White) and minor losses as ΣK·V²/2g",
        "States P_w = ρgQH and P = P_w/η, and that shaft power scales as 1/η",
        "States that the 0.70 efficiency is an assumption that must be replaced with the manufacturer's figure at the duty flow",
      ],
      points: 1,
    },
    {
      id: "water-supply-drainage-theory-2",
      prompt:
        "Explain NPSH: what NPSH available and NPSH required are, what happens when available falls below required, and the three physical fixes — including why the engine refuses that run instead of passing it.",
      guide: [
        "States NPSHa = H_atm − H_vap + z_suction − h_f,suction and NPSHr as the manufacturer's figure at the duty flow",
        "Explains cavitation: vapour bubbles forming and collapsing at the impeller when NPSHa < NPSHr",
        "Names the fixes: lower the pump, shorten or enlarge the suction line, or pick a pump with a lower NPSHr",
        "States the run is returned as an anomaly because running the pump would damage it — the head and power are still shown as what the duty needs",
      ],
      points: 1,
    },
    {
      id: "water-supply-drainage-theory-3",
      prompt:
        "Explain self-cleansing velocity in a gravity sewer: why a sewer needs a minimum velocity and a maximum velocity, why it runs part-full at its design flow, and how the diameter is chosen from the standard sizes.",
      guide: [
        "States the foul minimum (0.75 m/s at one-third design flow) keeps solids moving, the surface-water minimum is 1.0 m/s at pipe-full flow, and the maximum (≈3.0 m/s) avoids scour of the pipe wall and joints",
        "Explains the pipe is sized on full-bore capacity but runs part-full at the design flow, with the depth found by the Manning normal-depth solve",
        "States the diameter is the smallest standard size whose full-bore capacity carries the design flow",
        "States a velocity below the minimum or a flow no standard size can carry is refused as an anomaly, not silently passed",
      ],
      points: 1,
    },
  ],
};

export const EXAM_CALC: Record<string, CalculationQuestion[]> = {
  "fluid-mechanics": [
    {
      id: "fluid-mechanics-calc-1",
      prompt:
        "Calculate the gauge pressure at a depth of 5 m in water (ρ = 1,000 kg/m³, g = 9.81 m/s²) in kPa, using p = ρgh.",
      expected: 49.05,
      unit: "kPa",
      tolerance: 0.02,
      points: 1,
      source: "fluid-mechanics:fluid-pressure",
    },
    {
      id: "fluid-mechanics-calc-2",
      prompt:
        "A vertical gate 2 m tall × 1 m wide has its top edge 2 m below the water surface and its bottom edge 4 m below. The pressure at the gate's centroid (3 m depth) is 29.43 kPa. Calculate the total hydrostatic force on the gate in kN.",
      expected: 58.86,
      unit: "kN",
      tolerance: 0.02,
      points: 1,
      source: "fluid-mechanics:fluid-pressure",
    },
    {
      id: "fluid-mechanics-calc-3",
      prompt:
        "A Venturi meter narrows from a 0.3 m pipe to a 0.15 m throat and carries Q = 0.1 m³/s. The throat area is A₂ = 0.017671 m². Calculate the throat velocity V₂ in m/s.",
      expected: 5.6588,
      unit: "m/s",
      tolerance: 0.02,
      points: 1,
      source: "fluid-mechanics:fluid-venturi",
    },
    {
      id: "fluid-mechanics-calc-4",
      prompt:
        "In a Venturi meter the upstream velocity is V₁ = 1.4147 m/s and the throat velocity is V₂ = 5.6588 m/s, carrying water (ρ = 1,000 kg/m³). Calculate the pressure drop to the throat in kPa, using Δp = ½ρ(V₂² − V₁²).",
      expected: 15.01,
      unit: "kPa",
      tolerance: 0.02,
      points: 1,
      source: "fluid-mechanics:fluid-venturi",
    },
    {
      id: "fluid-mechanics-calc-5",
      prompt:
        "A 1 km pipe of diameter 0.3 m carries Q = 0.1 m³/s (mean velocity V = 1.4147 m/s). The Darcy friction factor is f = 0.01522. Calculate the friction head loss h_f = f·(L/D)·(V²/2g) in m.",
      expected: 5.1768,
      unit: "m",
      tolerance: 0.02,
      points: 1,
      source: "fluid-mechanics:fluid-pipe",
    },
    {
      id: "fluid-mechanics-calc-6",
      prompt:
        "A trapezoidal channel (bottom width 6 m, depth 2 m, side slopes 2H:1V, Manning n = 0.025, bed slope 0.001) has mean velocity V = 1.536 m/s and flow area A = 20 m². Calculate the discharge Q = VA in m³/s.",
      expected: 30.723,
      unit: "m³/s",
      tolerance: 0.02,
      points: 1,
      source: "fluid-mechanics:fluid-manning",
    },
  ],
  "hydrology": [
    {
      id: "hydrology-calc-1",
      prompt:
        "A 2.5 km² catchment has runoff coefficient C = 0.45 and design intensity i = 80 mm/hr. Calculate the peak discharge Q = C·i·A/3.6 in m³/s.",
      expected: 25.0,
      unit: "m³/s",
      tolerance: 0.02,
      points: 1,
      source: "hydrology:hydro-rational",
    },
    {
      id: "hydrology-calc-2",
      prompt:
        "A catchment has longest flow path L = 800 m and slope S = 0.02. Calculate the Kirpich time of concentration T_c = 0.01947·L^0.77·S^(−0.385) in minutes.",
      expected: 15.1,
      unit: "min",
      tolerance: 0.02,
      points: 1,
      source: "hydrology:hydro-rational",
    },
    {
      id: "hydrology-calc-3",
      prompt:
        "An 80 mm storm loses 30 mm to infiltration over a 2.5 km² catchment. Calculate the runoff volume V = excess × area in m³.",
      expected: 125000,
      unit: "m³",
      tolerance: 0.02,
      points: 1,
      source: "hydrology:hydro-hydrograph",
    },
    {
      id: "hydrology-calc-4",
      prompt:
        "A triangular hydrograph carries a runoff volume V = 125,000 m³ over a base time T_b = 6 hr. Calculate the peak discharge Q_p = 2V/T_b in m³/s.",
      expected: 11.57,
      unit: "m³/s",
      tolerance: 0.02,
      points: 1,
      source: "hydrology:hydro-hydrograph",
    },
    {
      id: "hydrology-calc-5",
      prompt:
        "A record of annual maximum flows has mean 45 m³/s and standard deviation 12 m³/s. The Gumbel scale is β = 9.36 m³/s, the location is u = 39.60 m³/s, and the reduced variate for T = 100 years is y = 4.60. Calculate the 100-year flood Q₁₀₀ = u + β·y in m³/s.",
      expected: 82.6,
      unit: "m³/s",
      tolerance: 0.02,
      points: 1,
      source: "hydrology:hydro-flood",
    },
    {
      id: "hydrology-calc-6",
      prompt:
        "A 60 mm storm over 3 hours produces 24 mm of runoff. Calculate the Φ-index Φ = losses/duration in mm/hr.",
      expected: 12.0,
      unit: "mm/hr",
      tolerance: 0.02,
      points: 1,
      source: "hydrology:hydro-infiltration",
    },
  ],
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
  "water-treatment": [
    {
      id: "water-treatment-calc-1",
      prompt:
        "A 0.02 mm fine-sand particle (density 2650 kg/m³) settles in water at 20 °C (density 998.2 kg/m³, viscosity 1.00175 × 10⁻³ Pa·s). Using Stokes' law v_s = g(ρ_p − ρ)d²/(18μ), calculate its settling velocity in mm/s.",
      expected: 0.3595,
      unit: "mm/s",
      tolerance: 0.02,
      points: 1,
      source: "water-treatment:water-sedimentation",
    },
    {
      id: "water-treatment-calc-2",
      prompt:
        "A sedimentation basin treats Q = 8,000 m³/day over a surface area A = 200 m². Calculate the surface overflow rate v_o = Q/A in m/d.",
      expected: 40,
      unit: "m/d",
      tolerance: 0.02,
      points: 1,
      source: "water-treatment:water-sedimentation",
    },
    {
      id: "water-treatment-calc-3",
      prompt:
        "A sedimentation basin has overflow rate v_o = 40 m/d and a particle settling velocity v_s = 0.3595 mm/s (31.057 m/d). Calculate the removal efficiency E = v_s/v_o in %.",
      expected: 77.64,
      unit: "%",
      tolerance: 0.02,
      points: 1,
      source: "water-treatment:water-sedimentation",
    },
    {
      id: "water-treatment-calc-4",
      prompt:
        "A water treatment plant treats 10,000 m³/day and filters at 5 m/h. Calculate the total filter area needed in m².",
      expected: 83.33,
      unit: "m²",
      tolerance: 0.02,
      points: 1,
      source: "water-treatment:water-filtration",
    },
    {
      id: "water-treatment-calc-5",
      prompt:
        "A plant doses chlorine at 1.5 mg/L with 30 minutes of contact time. Calculate the CT value in mg·min/L.",
      expected: 45,
      unit: "mg·min/L",
      tolerance: 0.02,
      points: 1,
      source: "water-treatment:water-disinfection",
    },
    {
      id: "water-treatment-calc-6",
      prompt:
        "A river has saturation DO 9 mg/L and a critical deficit D_c = 5.556 mg/L at the bottom of the oxygen sag. Calculate the minimum dissolved oxygen DO_min = 9 − 5.556 in mg/L.",
      expected: 3.444,
      unit: "mg/L",
      tolerance: 0.02,
      points: 1,
      source: "water-treatment:water-dosag",
    },
    {
      id: "water-treatment-calc-7",
      prompt:
        "A 10,000 m³/day plant filters at 5 m/h through four beds of 21 m² (84 m² in total). Calculate the actual filtration rate v = Q/A in m/h.",
      expected: 4.96,
      unit: "m/h",
      tolerance: 0.02,
      points: 1,
      source: "water-treatment:water-filtration",
    },
    {
      id: "water-treatment-calc-8",
      prompt:
        "A 10,000 m³/day plant doses chlorine at 1.5 mg/L. Calculate the daily chlorine use M = Q × D in kg/day (1.5 mg/L is 1.5 g per cubic metre).",
      expected: 15,
      unit: "kg/day",
      tolerance: 0.02,
      points: 1,
      source: "water-treatment:water-disinfection",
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
  "pavement-design": [
    {
      id: "pavement-design-calc-1",
      prompt:
        "A road has AADT 5,000, 8% heavy vehicles, directional distribution 0.5, lane factor 0.8 and truck factor 1.5 ESALs/truck. Calculate the daily ESALs in the design lane.",
      expected: 240,
      unit: "ESALs/day",
      tolerance: 0.02,
      points: 1,
      source: "pavement-design:pavement-traffic",
    },
    {
      id: "pavement-design-calc-2",
      prompt:
        "The traffic growth rate is 3% per year and the design life is 20 years. Calculate the growth factor G = ((1 + r)^n − 1)/r.",
      expected: 26.87,
      unit: null,
      tolerance: 0.02,
      points: 1,
      source: "pavement-design:pavement-traffic",
    },
    {
      id: "pavement-design-calc-3",
      prompt:
        "A road carries 240 ESALs/day in the design lane with a growth factor G = 26.87 over 20 years. Calculate the design ESALs W₁₈ = 240 × 365 × 26.87, in millions of ESALs.",
      expected: 2.353845,
      unit: "million ESALs",
      tolerance: 0.02,
      points: 1,
      source: "pavement-design:pavement-traffic",
    },
    {
      id: "pavement-design-calc-4",
      prompt:
        "A flexible pavement has 100 mm asphalt (a₁ = 0.44), 175 mm base (a₂ = 0.14, m₂ = 1.0) and 200 mm subbase (a₃ = 0.11, m₃ = 1.0). Calculate the provided structural number SN = 0.44×3.94 + 0.14×6.89×1.0 + 0.11×7.87×1.0 (thicknesses in inches, converted exactly from mm).",
      expected: 3.56,
      unit: null,
      tolerance: 0.02,
      points: 1,
      source: "pavement-design:pavement-flexible",
    },
    {
      id: "pavement-design-calc-5",
      prompt:
        "A subgrade has CBR 7.5%. Using M_r = 10 × CBR, calculate its resilient modulus in MPa.",
      expected: 75,
      unit: "MPa",
      tolerance: 0.02,
      points: 1,
      source: "pavement-design:pavement-flexible",
    },
    {
      id: "pavement-design-calc-6",
      prompt:
        "A 200 mm concrete slab under a 50 kN wheel load has Westergaard interior stress σ = 1.62 MPa and flexural strength 4.5 MPa. Calculate the stress ratio SR = σ/f_r.",
      expected: 0.36,
      unit: null,
      tolerance: 0.02,
      points: 1,
      source: "pavement-design:pavement-rigid",
    },
    {
      id: "pavement-design-calc-7",
      prompt:
        "A flexible pavement provides SN = 3.56 against a required SN_req = 3.47. Calculate the margin over the required structural number.",
      expected: 0.09,
      unit: null,
      tolerance: 0.02,
      points: 1,
      source: "pavement-design:pavement-flexible",
    },
    {
      id: "pavement-design-calc-8",
      prompt:
        "A 200 mm concrete slab under a 50 kN wheel load has a governing (edge) Westergaard stress of 2.42 MPa and flexural strength 4.5 MPa. Calculate the governing stress ratio SR = σ/f_r.",
      expected: 0.54,
      unit: null,
      tolerance: 0.02,
      points: 1,
      source: "pavement-design:pavement-rigid",
    },
  ],
  "highway-operations": [
    {
      id: "highway-operations-calc-1",
      prompt:
        "A road is designed for 100 km/h with reaction time 2.5 s, braking friction 0.35 and a 4% downgrade. What is the stopping sight distance? (Reaction distance 69.50 m, braking distance 127.00 m.)",
      expected: 196.5,
      unit: "m",
      tolerance: 0.02,
      points: 1,
      source: "highway-operations:sight-distance",
    },
    {
      id: "highway-operations-calc-2",
      prompt:
        "The same road with a decision time of 5.0 s has the same braking distance of 127.00 m. What is the decision sight distance?",
      expected: 266.0,
      unit: "m",
      tolerance: 0.02,
      points: 1,
      source: "highway-operations:sight-distance",
    },
    {
      id: "highway-operations-calc-3",
      prompt:
        "A passing manoeuvre at 100 km/h has d1 = 100.08 m, d2 = 278.00 m, clearance d3 = 30 m and d4 = 222.40 m. What is the passing sight distance?",
      expected: 630.48,
      unit: "m",
      tolerance: 0.02,
      points: 1,
      source: "highway-operations:sight-distance",
    },
    {
      id: "highway-operations-calc-4",
      prompt:
        "A freeway carries 4,500 veh/h with PHF 0.92, 3 lanes and f_HV = 0.9524. What is the demand flow rate v_p?",
      expected: 1711.96,
      unit: "pc/h/ln",
      tolerance: 0.02,
      points: 1,
      source: "highway-operations:highway-capacity",
    },
    {
      id: "highway-operations-calc-5",
      prompt:
        "That segment's flow rate is 1,711.96 pc/h/ln against a capacity of 2,400 pc/h/ln. What is the volume-to-capacity ratio?",
      expected: 0.713,
      unit: null,
      tolerance: 0.02,
      points: 1,
      source: "highway-operations:highway-capacity",
    },
    {
      id: "highway-operations-calc-6",
      prompt:
        "A two-phase intersection has flow ratios y = 0.3333 and y = 0.2500 and total lost time L = 8 s. What is Webster's optimum cycle length C_o?",
      expected: 40.8,
      unit: "s",
      tolerance: 0.02,
      points: 1,
      source: "highway-operations:signal-timing",
    },
  ],
  "water-supply-drainage": [
    {
      id: "water-supply-drainage-calc-1",
      prompt:
        "A pump delivers 0.05 m³/s up a 20 m static lift through a pipe losing 8.965 m to friction and 2.040 m to fittings, and must still deliver 5 m of residual head at the top. Calculate the total dynamic head in m.",
      expected: 36.005,
      unit: "m",
      tolerance: 0.02,
      points: 1,
      source: "water-supply-drainage:pumping-it-there",
    },
    {
      id: "water-supply-drainage-calc-2",
      prompt:
        "The worked pump duty needs 17.661 kW of water power and the pump is 70% efficient. Calculate the shaft power in kW.",
      expected: 25.229,
      unit: "kW",
      tolerance: 0.02,
      points: 1,
      source: "water-supply-drainage:pumping-it-there",
    },
    {
      id: "water-supply-drainage-calc-3",
      prompt:
        "A town of 10,000 people uses 150 L/person/day. Calculate the average daily demand in m³/day.",
      expected: 1500.0,
      unit: "m³/day",
      tolerance: 0.02,
      points: 1,
      source: "water-supply-drainage:how-much-water",
    },
    {
      id: "water-supply-drainage-calc-4",
      prompt:
        "A town's average demand is 1,500 m³/day and its peak-hour factor is 2.5. Calculate the peak-hour demand in L/s (1 m³/day = 1000/86400 L/s).",
      expected: 43.403,
      unit: "L/s",
      tolerance: 0.02,
      points: 1,
      source: "water-supply-drainage:how-much-water",
    },
    {
      id: "water-supply-drainage-calc-5",
      prompt:
        "A town's peak-day demand is 2,250 m³/day. Its service reservoir holds 0.5 days of peak-day demand plus a 100 m³ fire reserve. Calculate the storage volume in m³.",
      expected: 1225.0,
      unit: "m³",
      tolerance: 0.02,
      points: 1,
      source: "water-supply-drainage:how-much-water",
    },
    {
      id: "water-supply-drainage-calc-6",
      prompt:
        "A 300 mm sewer pipe carries 0.0684 m³/s full and must take a design flow of 0.05 m³/s. Calculate the utilisation Q/Q_full at the design flow.",
      expected: 0.731,
      unit: null,
      tolerance: 0.02,
      points: 1,
      source: "water-supply-drainage:sewers-that-clean-themselves",
    },
  ],
};
