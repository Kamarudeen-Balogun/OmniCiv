import type { TheoryQuestion, CalculationQuestion } from "@/lib/data/learn";

/**
 * Track-exam questions for the Geotechnical track (9 courses).
 *
 * Every calculation `expected` is copied from a worked example in that
 * course's lessons — never invented, never re-computed. Where a course's
 * worked examples are hand-verified rather than engine runs (stated in
 * that course's file), the exam values are those hand-verified values.
 * Most courses have a single worked-example object, referenced from several
 * lessons, so the six calculation questions spread across the example's
 * distinct values (and the lessons that use them) rather than across
 * separate examples. Two courses draw on several: soil-index-properties
 * spreads its six across the phase / Atterberg / particle-size /
 * compaction examples, and deep-foundations across the single-pile,
 * pile-group and pad-footing examples (plus the pile module's EC7/ACI
 * code-path goldens and the pad's EC2/ACI variants — see below). Two lessons carry no numeric engine value at all:
 * slope-stability's method-of-slices lesson (no Fellenius/Bishop FS is
 * bundled in SLOPE_STABILITY_EXAMPLE) and consolidation's time-rate
 * lesson (no Tv / U / cv number is bundled in CONSOLIDATION_EXAMPLE) —
 * their extra questions therefore draw further verified values from the
 * same example instead: slope-stability calc-6 is a point on the bundled
 * FS-vs-angle curve (FS = 1.453 at β = 14°), and consolidation
 * calc-4/5/6 are points on the bundled e–log σ′ compression curve
 * (e = 0.8472 / 0.7569 / 0.6541 at σ′ = 150 / 300 / 660 kPa). A genuine
 * time-rate or Bishop/Fellenius calculation question still needs those
 * numbers added to the engine example first. Deep-foundations
 * calc-10–17 come from the pad-footing engine example
 * (struct.pad_footing): calc-10–15 are the BS 8110 design of the worked
 * pad, calc-16/17 the EC2 and ACI minima on the same footing. Deep-foundations
 * calc-7/8 come from the pile module's other code-path goldens: calc-7 is
 * the EC7 design resistance (228.9 kN) and calc-8 the ACI sand-pile
 * capacity (885.4 kN). Foundation-settlement calc questions come from this
 * course's three worked examples (elastic 10.21 mm / I = 1.1222, Schmertmann
 * 10.57 mm / I_zp = 0.6667, total 55.21 mm / U = 2.208).
 */
export const EXAM_THEORY: Record<string, TheoryQuestion[]> = {
  "soil-index-properties": [
    {
      id: "soil-index-properties-theory-1",
      prompt:
        "Explain the soil phase diagram: what water content, void ratio, porosity and degree of saturation each mean, how they are linked, and why a calculated degree of saturation above 100% must be wrong.",
      guide: [
        "Defines w as mass of water over mass of solids, e as volume of voids over volume of solids, n as volume of voids over total volume, and S_r as volume of water over volume of voids",
        "States the links n = e/(1+e) and S_r = w·G_s/e",
        "Explains that S_r cannot exceed 100% because the voids cannot hold more water than their own volume",
        "Distinguishes dry unit weight (what compaction maximises) from bulk unit weight (what overburden stress uses)",
      ],
      points: 1,
    },
    {
      id: "soil-index-properties-theory-2",
      prompt:
        "Explain the Atterberg limits: what the liquid limit and plastic limit are and how each is found, what the plasticity index and liquidity index mean, and how the Casagrande plasticity chart classifies a soil.",
      guide: [
        "States LL is the water content at 25 blows in the Casagrande cup and PL is where the soil crumbles rolled to a 3 mm thread",
        "States PI = LL − PL and LI = (w − PL)/PI, explaining LI below 0 (brittle) and above 1 (flows)",
        "Explains the plasticity chart: the A-line divides clays from silts, LL = 50% divides low from high plasticity",
        "Notes that PI belongs to the fine fraction and classification must pair the limits with the grading",
      ],
      points: 1,
    },
    {
      id: "soil-index-properties-theory-3",
      prompt:
        "Explain Proctor compaction: what the compaction curve shows, what the optimum moisture content and maximum dry density are, why the curve falls past the optimum, and what the zero-air-voids line means.",
      guide: [
        "States the compaction curve plots dry density against water content and peaks at OMC/MDD",
        "Explains too dry means grains cannot slide past each other and too wet means water displaces solids",
        "States the zero-air-voids line is the density with every void full of water — a line no curve can cross",
        "Notes the field target is usually a percentage of the laboratory MDD (typically 95%), checked by a density test",
      ],
      points: 1,
    },
  ],
  "mohr-coulomb": [
    {
      id: "mohr-coulomb-theory-1",
      prompt:
        "State Terzaghi's principle of effective stress and explain why a rising water table weakens a soil.",
      guide: [
        "Effective stress is total stress minus pore pressure: σ′ = σ − u.",
        "Strength and volume change depend on the effective stress carried by the soil skeleton, not on total stress.",
        "A rising water table raises the pore pressure u while total stress barely changes, so σ′ falls.",
        "Shear strength τ_f = c′ + σ′·tan φ′ therefore falls as σ′ falls.",
      ],
      points: 1,
    },
    {
      id: "mohr-coulomb-theory-2",
      prompt:
        "Explain how the effective strength parameters φ′ and c′ are recovered from a set of triaxial tests.",
      guide: [
        "Each test gives one Mohr circle (σ₃, σ₁) and one stress point (s, t) at the top of its circle.",
        "A straight line t = a + s·tan α is fitted to the stress points.",
        "The failure envelope is tangent to the circles, not the stress-point line, so the fit is converted: sin φ′ = tan α and c′ = a / cos φ′.",
        "The fitted slope angle α is not the friction angle: φ′ is always larger than α, and a fit with tan α > 1 cannot be converted.",
      ],
      points: 1,
    },
    {
      id: "mohr-coulomb-theory-3",
      prompt:
        "Explain what a Mohr circle of stress shows for one triaxial specimen: what its centre and radius are, what a point on the circle means, and where failure appears on it.",
      guide: [
        "The circle is the complete 2-D stress state of the specimen: the confining pressure σ₃ is one end and the axial stress σ₁ the other, and with no shear on those faces they are the two principal stresses.",
        "Its centre is the mean stress s = (σ₁ + σ₃)/2 and its radius is the maximum shear stress t = (σ₁ − σ₃)/2 — half the deviator stress.",
        "Every point on the circle is the (σ, τ) pair acting on some plane through the specimen; the top of the circle is the plane of maximum shear.",
        "Failure is where the circle first touches the Mohr–Coulomb strength envelope — the tangency point is the failure plane, and the envelope fitted tangent to two circles gives φ′ and c′.",
      ],
      points: 1,
    },
  ],
  "slope-stability": [
    {
      id: "slope-stability-theory-1",
      prompt:
        "Define the factor of safety of a slope and explain how pore pressure changes it.",
      guide: [
        "FS is resistance over demand along the slip surface: FS = Σ resisting / Σ driving.",
        "FS > 1 stands with margin, FS = 1 is limiting equilibrium, FS < 1 has already moved.",
        "The platform reports this as a check: FS ≥ 1 passes the stability check; FS < 1 fails it and the result reads anomaly.",
        "A bare pass is not a design pass: the platform also runs an advisory design-target check — FS ≥ 1.5 for a permanent slope, FS ≥ 1.3 for temporary works (BS 6031:2009). A stable slope below its target still reads ok, with the shortfall stated.",
        "Pore pressure u cuts the effective normal stress σ_n − u, so it removes frictional strength τ_f = c′ + (σ_n − u)·tan φ′.",
        "The driving shear is unchanged by u, so a rising water table shrinks the numerator of FS while the demand stays put.",
      ],
      points: 1,
    },
    {
      id: "slope-stability-theory-2",
      prompt:
        "Contrast the Fellenius (ordinary) and simplified Bishop methods for a circular slip.",
      guide: [
        "Both cut the sliding mass into vertical slices and take moments about the circle's centre, each slice driving failure through W·sin α.",
        "Fellenius resolves each slice normal to its base, needs no iteration, and is generally conservative — a quick lower bound.",
        "In Bishop's method FS appears on both sides through m_α, so it is solved by iteration starting from the Fellenius value.",
        "Bishop keeps vertical equilibrium of each slice, comes out a few percent higher than Fellenius, and is the everyday standard.",
      ],
      points: 1,
    },
    {
      id: "slope-stability-theory-3",
      prompt:
        "For a long uniform slope with the slip plane parallel to the surface, explain the dry cohesionless limit of the infinite-slope factor of safety and how pore pressure moves the slope away from it.",
      guide: [
        "With the slip plane parallel to the surface at depth z, one column of unit width captures the whole slope and FS is a closed form in β, γ, z, φ′, c′ and u.",
        "For a dry cohesionless slope (c′ = 0, u = 0) it collapses to FS = tan φ′ / tan β — the slope stands while its angle is below the friction angle, whatever its height.",
        "Pore pressure u = r_u·γz (or γ_w·z·cos²β for slope-parallel seepage) cuts the effective normal stress, so it shrinks the frictional strength in the numerator while the driving shear stays put.",
        "For the worked 18° slope the dry limit is about 1.64, but r_u = 0.3 pulls FS down to 1.094 — marginal — and FS falls to zero near 57°, where the effective normal stress vanishes.",
      ],
      points: 1,
    },
  ],
  "bearing-capacity": [
    {
      id: "bearing-capacity-theory-1",
      prompt:
        "Describe the general shear-failure mechanism under a footing and state the three-term bearing-capacity equation, naming what each term represents.",
      guide: [
        "A rigid wedge of soil under the base is driven down, pushing radial shear fans out to the sides that heave passive wedges up and away.",
        "The ultimate capacity is q_ult = c·N_c + q·N_q + ½·γ·B·N_γ.",
        "The three terms are the cohesion resistance, the surcharge q = γ·D_f beside the footing, and the self-weight of the failing wedge.",
        "The factors N_c, N_q and N_γ depend only on the friction angle φ.",
      ],
      points: 1,
    },
    {
      id: "bearing-capacity-theory-2",
      prompt:
        "Distinguish a drained from an undrained bearing-capacity analysis, and explain what a water table inside the failure zone does to the capacity.",
      guide: [
        "A drained analysis uses effective-stress parameters c′ and φ′ (sand, or the long term).",
        "An undrained analysis is the short-term clay case: φ = 0 collapses the factors to N_c = 5.14, N_q = 1 and N_γ = 0, so the self-weight term vanishes.",
        "A water table inside the failure zone replaces γ with the submerged γ′ ≈ γ − 9.81 kN/m³ in the self-weight term, roughly halving it.",
        "Net capacity q_net = q_ult − q is what settlement and safety are judged on, since the excavated soil already imposed q.",
      ],
      points: 1,
    },
    {
      id: "bearing-capacity-theory-3",
      prompt:
        "Contrast turning q_ult into a safe working value by a global factor of safety with the Eurocode 7 partial-factor approach, and explain why sizing a footing for a load needs iteration.",
      guide: [
        "Working stress divides the whole capacity by one global factor, q_all = q_ult / FS with FS ≈ 3, and the allowable load is Q_all = q_all·A.",
        "Eurocode 7 instead factors the sources of uncertainty: design strengths φ_d = arctan(tan φ′/γ_φ) and c_d = c′/γ_c, from which a design resistance q_Rd is computed and checked directly against the design action.",
        "Sizing asks for the least width B whose allowable capacity carries a required load Q, i.e. q_all(B)·A(B) = Q.",
        "It needs iteration (bisection) because the self-weight term ½γB·N_γ itself grows with the width being solved for; an impossible load is reported rather than fabricated.",
      ],
      points: 1,
    },
  ],
  "lateral-earth-pressure": [
    {
      id: "lateral-earth-pressure-theory-1",
      prompt:
        "Distinguish the active, passive and at-rest earth-pressure states, and contrast the Rankine and Coulomb ways of finding their coefficients.",
      guide: [
        "A wall yielding away from the fill reaches the active state, the minimum push K_a; a wall pushed into the fill reaches the passive state, the maximum K_p; a rigid, unyielding wall carries the larger at-rest pressure K₀.",
        "Jaky's K₀ = 1 − sin φ′ estimates the at-rest coefficient for normally consolidated soil.",
        "Rankine treats the soil as a mass at shear failure against a smooth vertical wall, so K_a and K_p are reciprocals and pure functions of φ.",
        "Coulomb analyses the sliding wedge and can additionally admit wall friction δ, a battered back face and a sloping surface; Rankine is its δ = 0, vertical-wall special case.",
      ],
      points: 1,
    },
    {
      id: "lateral-earth-pressure-theory-2",
      prompt:
        "Explain what cohesion does to the active pressure profile behind a retaining wall, and why water behind the wall is dangerous.",
      guide: [
        "Cohesion shifts the active profile down by 2c′·√K_a, making the computed pressure negative near the top.",
        "Soil cannot pull on the wall, so a tension crack opens to the depth z_c = 2c′ / (γ·√K_a) and only below that does the wall feel pressure.",
        "A surcharge q adds a uniform K·q at every depth.",
        "Below the water table the fill is buoyant so its push nearly halves, but water pushes with a full hydrostatic pressure acting at coefficient 1, not K — the water thrust ½·γ_w·h² can dwarf the earth thrust.",
      ],
      points: 1,
    },
    {
      id: "lateral-earth-pressure-theory-3",
      prompt:
        "A gravity wall resists the earth thrust with its own weight. Explain the three checks that decide whether it stands — overturning, sliding and base bearing — and the limits each must meet.",
      guide: [
        "Overturning: the restoring moment of the weight about the toe, W·x_W, must beat the thrust's overturning moment P_h·ȳ, with FS_ot ≥ 2.",
        "Sliding: base friction W·tan δ_b plus base adhesion and any passive toe resistance must beat the horizontal thrust P_h, with FS_sl ≥ 1.5; passive toe resistance is counted only where the toe soil is certain to remain.",
        "Bearing: the resultant of W and P must land within the middle third of the base, e ≤ B/6, or the heel lifts off.",
        "The base pressure then runs linearly from q_toe to q_heel, q = (ΣV/B)(1 ± 6e/B), and q_toe must stay under the allowable bearing capacity of the founding soil.",
      ],
      points: 1,
    },
  ],
  consolidation: [
    {
      id: "consolidation-theory-1",
      prompt:
        "Explain how the primary consolidation settlement of a normally consolidated clay is formed from the e–log σ′ compression law.",
      guide: [
        "Loading first raises the excess pore pressure; as it bleeds away the load transfers to the skeleton, effective stress rises and the void ratio falls.",
        "On the virgin compression line the void-ratio change is Δe = C_c·log₁₀(σ′_f / σ′_0).",
        "In one dimension all volume change is vertical, so the vertical strain is ε_v = Δe / (1 + e₀).",
        "The settlement is that strain over the layer: S_c = H₀·Δe / (1 + e₀).",
      ],
      points: 1,
    },
    {
      id: "consolidation-theory-2",
      prompt:
        "Explain the preconsolidation stress σ′_p and the over-consolidation ratio, and when to use the m_v shortcut instead of the C_c/C_r method.",
      guide: [
        "σ′_p is the greatest effective stress the clay has ever felt; OCR = σ′_p / σ′_0 classifies it — OCR = 1 is normally consolidated, OCR > 1 over-consolidated.",
        "Below σ′_p the clay recompresses on the much flatter recompression line of slope C_r (roughly C_c/5 to C_c/10), so it settles little; only past σ′_p does it rejoin the steep virgin line.",
        "The m_v shortcut gives S_c = m_v·Δσ′·H₀ with no void ratio and no indices.",
        "m_v falls as stress rises, so the shortcut is valid only over the stress range it was measured on; use C_c/C_r whenever stress history matters.",
      ],
      points: 1,
    },
    {
      id: "consolidation-theory-3",
      prompt:
        "Explain how Terzaghi's time factor links the degree of consolidation to elapsed time, why the drainage path matters so much, and how c_v is read from an oedometer test.",
      guide: [
        "The average degree of consolidation U is tied to the dimensionless time factor T_v = c_v·t / H_dr², and the settlement so far is S(t) = U·S_c.",
        "H_dr is the longest path water must travel to a drained face: double drainage gives H_dr = H₀/2, single drainage the full H₀.",
        "Time scales with H_dr², so a singly drained layer takes four times as long as a doubly drained one to reach the same degree; the final magnitude S_c is unaffected — only the timetable changes.",
        "c_v is back-figured from one oedometer stage as c_v = T·H_dr²/t, using Casagrande's log-time method at t₅₀ (T = 0.197) or Taylor's √-time method at t₉₀ (T = 0.848).",
      ],
      points: 1,
    },
  ],
  "deep-foundations": [
    {
      id: "deep-foundations-theory-1",
      prompt:
        "Explain when a shallow footing cannot work and a deep foundation is needed — the three failure modes and what the numbers look like when the decision tips.",
      guide: [
        "Names the three ways a shallow footing fails: bearing capacity too low, settlement too large, or the ground itself unsuitable (soft clay, loose fill, high water table, scour)",
        "Explains that a footing's allowable load is its pressure times its area, and gives the worked example: 222 kPa ≈ 444 kN per metre of strip footing",
        "States that a heavy column load (e.g. 5,000 kN) would need an impractically long footing — the moment to go deep",
        "Distinguishes piles (load taken down to a strong layer or along a shaft) from rafts (load spread over the whole footprint)",
      ],
      points: 1,
    },
    {
      id: "deep-foundations-theory-2",
      prompt:
        "Explain how a single pile's capacity is calculated in clay: the two mechanisms, the α-method for shaft friction, the end-bearing factor, and what the factor of safety covers.",
      guide: [
        "States Q_u = Q_s + Q_b: shaft resistance plus end-bearing resistance",
        "Explains the α-method f_s = α·c_u, with α below 1 because the clay remoulds against the pile wall, and higher for driven than bored piles",
        "States end bearing q_b = N_c·c_u with N_c = 9 for deep foundations, far above shallow values because the soil at depth is confined",
        "Explains that the factor of safety covers soil variability, α uncertainty and the fact that a load test proves only one pile",
      ],
      points: 1,
    },
    {
      id: "deep-foundations-theory-4",
      prompt:
        "Explain the design sequence for a pad footing under a concentric column load: how the plan is sized, where the bending moment is taken and what it sizes, and the three shear checks that follow — and say which check governs the worked footing.",
      guide: [
        "States the plan area is the load over the allowable pressure, A = N_Ed/q_allow, rounded up to a provided size (2,850 × 2,850 mm for 1,200 kN on 150 kPa)",
        "States the moment is taken at the column face, M = q·l_c²/2 with l_c the overhang, and sizes the bottom steel — 110.849 kN·m/m needing 530.4 mm²/m here",
        "Explains the minimum steel governs instead: BS 8110 Table 3.25 gives 845.0 mm²/m, so that is what is provided",
        "Names the three shear checks — one-way shear at d from the face (284.2 kN vs 520.7 kN), punching on the 1.5d perimeter (0.1284 MPa vs 0.3322 MPa), and face shear at the column (1.364 MPa vs 4.382 MPa) — and states bearing governs the design at utilisation 0.985",
      ],
      points: 1,
    },
    {
      id: "deep-foundations-theory-5",
      prompt:
        "The same pad footing needs 845.0 mm²/m of steel to BS 8110, 828.4 mm²/m to EC2 and 1,170.0 mm²/m to ACI 318, while its plan size and face moment are identical under all three codes. Explain why the steel differs, and why the punching shear stress differs too.",
      guide: [
        "States the plan (2,850 × 2,850 mm) and the face moment (110.849 kN·m/m) depend only on the load, the soil and the geometry, so no code changes them",
        "Explains the moment steel is similar in all three codes (530.4 / 487.9 / 537.5 mm²/m) but the code minima differ — BS 8110 Table 3.25, EC2 §9.2.1.1, ACI §13.3.3.2 — and the minimum governs in each, so the minimum is what is provided",
        "States ACI's minimum (0.0018·b·h = 1,170.0 mm²/m) is the highest of the three, so ACI provides the most steel on this lightly loaded footing",
        "Explains punching is checked on a different perimeter in each code — 1.5d in BS 8110, 2d in EC2, d/2 in ACI — so the same net shear gives different stresses (0.1284 / 0.0494 / 0.5104 MPa) against different resistances",
      ],
      points: 1,
    },
  ],
  "ground-investigation": [
    {
      id: "ground-investigation-theory-1",
      prompt:
        "Explain the five corrections that turn a raw SPT blow count N into (N1)60: what each corrects for, the values the Skempton (1986) corrections take, and what the overburden correction does and is capped at.",
      guide: [
        "Names all five: energy CE = ER/60, rod length CR, sampler CS, borehole diameter CB, overburden Cn",
        "States the Skempton (1986) values: CR 0.75 below 3 m, 0.80 at 3–4 m, 0.85 at 4–6 m, 0.95 at 6–10 m, 1.00 above 10 m; CS 1.00 with liners, 1.20 without; CB 1.00 at 65–115 mm, 1.05 at 150 mm, 1.15 at 200 mm",
        "States Cn = √(pa/σ′_v) with pa = 100 kPa (Liao & Whitman 1986), capped at 2.0, normalising the count to 100 kPa overburden",
        "Explains that the corrections make counts from different hammers, rods and boreholes comparable — the raw count alone is not comparable",
      ],
      points: 1,
    },
    {
      id: "ground-investigation-theory-2",
      prompt:
        "Explain why the SPT and CPT correlations to friction angle and strength are called empirical, what their stated ranges are, and what the engine does outside those ranges.",
      guide: [
        "States that the correlations are fitted curves through laboratory-tested soils, so they estimate a property rather than measuring it",
        "Names the ranges: Wolff (1989) φ′ — fit to Peck et al. (1974) — for (N1)60 = 4–50, Skempton (1986) Dr for (N1)60 ≤ 60 (normally consolidated quartz sands), Robertson & Campanella (1983) φ′ for qt/σ′_v = 10–1000",
        "States that outside the range the correlation is refused, not extrapolated: the measured corrections are still returned, the correlation result is withheld, and the run reports an anomaly",
        "Notes that su from the CPT also depends on the cone factor Nk (usual range 10–20), calibrated against laboratory tests where it matters",
      ],
      points: 1,
    },
    {
      id: "ground-investigation-theory-3",
      prompt:
        "Explain the CBR test and its repeat rule: what is measured, what the standard loads are, which value governs and when, and what the resilient modulus is and where it stops applying.",
      guide: [
        "States a 50 mm plunger is driven into a compacted specimen and the loads at 2.5 mm and 5.0 mm are read",
        "States the standard loads for a standard crushed rock under BS 1377-4: 13.2 kN at 2.5 mm and 20.0 kN at 5.0 mm (ASTM D1883: 13.34 kN and 20.02 kN)",
        "States the 2.5 mm value governs unless the 5.0 mm value is higher and a repeat confirms it — without a confirmed repeat the 2.5 mm value governs and the run is an anomaly",
        "States Mr = 10 × CBR (Heukelom & Klomp, empirical) applies only at CBR ≤ 10 and is withheld above that",
      ],
      points: 1,
    },
  ],
  "foundation-settlement": [
    {
      id: "foundation-settlement-theory-1",
      prompt:
        "Explain why a shallow footing needs two checks — bearing capacity and settlement — what each one asks, which standard frames the settlement (serviceability) check, and why settlement usually governs on compressible ground.",
      guide: [
        "States bearing capacity is the strength check (will the soil fail in shear) and settlement the serviceability check (will the building stay usable)",
        "Names BS EN 1997-1 §6.4 as requiring a settlement analysis at the serviceability limit state, with BS 8004:2015 as the framing standard for foundation settlement",
        "Explains that on compressible ground the allowable pressure is often set by the settlement limit, not by q_ult/FS",
        "States the total S = S_i + S_c and which part dominates on clay (consolidation) versus sand (immediate)",
      ],
      points: 1,
    },
    {
      id: "foundation-settlement-theory-2",
      prompt:
        "Explain Schmertmann's strain-influence method for sands: the I_z profile, what sets its peak and its depth, the C1 and C2 corrections, and how the layers are summed.",
      guide: [
        "Draws the I_z profile: 0.1 at the base (0.2 for a strip — 1978 modification), peak I_zp at B/2 (square) or B (strip), zero at 2B (4B); rectangular footings interpolate",
        "States I_zp = 0.5 + 0.1·√(Δp/σ′_vp) and that σ′_vp is the effective overburden at the peak depth",
        "States C1 = 1 − 0.5·σ′_v0/Δp (≥ 0.5) for embedment and C2 = 1 + 0.2·log₁₀(t/0.1) for creep",
        "States the settlement is C1·C2·Δp·Σ(I_z/E_s·Δz), integrated layer by layer",
      ],
      points: 1,
    },
    {
      id: "foundation-settlement-theory-3",
      prompt:
        "Explain what the module cannot compute: differential settlement, secondary (creep) compression of clay, and the settlement of an eccentrically loaded footing — and what extra information each one needs.",
      guide: [
        "States differential settlement needs two footings' settlements and their spacing (angular distortion)",
        "States secondary compression needs the secondary compression index Cα and a time interval, from long-term oedometer data",
        "States an eccentric load needs the moment/eccentricity and the effective-area treatment, which the single concentric-load model does not carry",
        "States the 25 mm allowable is an assumed default, not a code clause, and must be replaced by the project's limit",
      ],
      points: 1,
    },
  ],
};

export const EXAM_CALC: Record<string, CalculationQuestion[]> = {
  "soil-index-properties": [
    {
      id: "soil-index-properties-calc-1",
      prompt:
        "A soil has water content w = 30%, specific gravity G_s = 2.70 and void ratio e = 0.85. Calculate the degree of saturation S_r = w·G_s/e in %.",
      expected: 95.3,
      unit: "%",
      tolerance: 0.02,
      points: 1,
      source: "soil-index-properties:soil-phase",
    },
    {
      id: "soil-index-properties-calc-2",
      prompt:
        "A soil has specific gravity G_s = 2.70, void ratio e = 0.85 and unit weight of water γ_w = 9.81 kN/m³. Calculate the dry unit weight γ_d = G_s·γ_w/(1+e) in kN/m³.",
      expected: 14.32,
      unit: "kN/m³",
      tolerance: 0.02,
      points: 1,
      source: "soil-index-properties:soil-phase",
    },
    {
      id: "soil-index-properties-calc-3",
      prompt:
        "A soil has liquid limit LL = 36.9% and plastic limit PL = 22.0%. Calculate the plasticity index PI = LL − PL in %.",
      expected: 14.9,
      unit: "%",
      tolerance: 0.02,
      points: 1,
      source: "soil-index-properties:soil-atterberg",
    },
    {
      id: "soil-index-properties-calc-4",
      prompt:
        "A sieve analysis gives D10 = 0.15 mm and D60 = 2.0 mm. Calculate the uniformity coefficient C_u = D60/D10.",
      expected: 13.33,
      unit: null,
      tolerance: 0.02,
      points: 1,
      source: "soil-index-properties:soil-psd",
    },
    {
      id: "soil-index-properties-calc-5",
      prompt:
        "A sieve analysis gives D10 = 0.15 mm, D30 = 0.6 mm and D60 = 2.0 mm. Calculate the coefficient of curvature C_c = D30²/(D10·D60).",
      expected: 1.2,
      unit: null,
      tolerance: 0.02,
      points: 1,
      source: "soil-index-properties:soil-psd",
    },
    {
      id: "soil-index-properties-calc-6",
      prompt:
        "A Proctor compaction test peaks at a dry density of 1.92 Mg/m³. State the optimum moisture content in % at which that peak occurs.",
      expected: 12.0,
      unit: "%",
      tolerance: 0.02,
      points: 1,
      source: "soil-index-properties:soil-compaction",
    },
  ],
  "mohr-coulomb": [
    {
      id: "mohr-coulomb-calc-1",
      prompt:
        "In a consolidated-undrained triaxial test the cell pressure is σ₃ = 160 kPa, the pore-water pressure at failure is u = 60 kPa, and the major principal stress at failure is σ₁ = 377.72 kPa. What is the effective major principal stress σ₁′ at failure?",
      expected: 317.72,
      unit: "kPa",
      tolerance: 0.02,
      points: 1,
      source: "mohr-coulomb:triaxial",
    },
    {
      id: "mohr-coulomb-calc-2",
      prompt:
        "In a triaxial test the proving-ring reading at failure is R = 180 divisions with a calibration of C = 2.5 N/div, and the corrected specimen area is A_c = 2066.84 mm². What is the deviator stress q at failure?",
      expected: 217.72,
      unit: "kPa",
      tolerance: 0.02,
      points: 1,
      source: "mohr-coulomb:triaxial",
    },
    {
      id: "mohr-coulomb-calc-3",
      prompt:
        "Two triaxial tests are fitted on the stress-point (s′, t) plot and the best-fit line has slope tan α = 0.4110. What is the effective friction angle φ′?",
      expected: 24.27,
      unit: "°",
      tolerance: 0.02,
      points: 1,
      source: "mohr-coulomb:triaxial",
    },
    {
      id: "mohr-coulomb-calc-4",
      prompt:
        "In a second consolidated-undrained triaxial specimen the cell pressure is σ₃ = 300 kPa, the proving-ring reading at failure is R = 305 divisions with a calibration of C = 2.5 N/div, and the corrected specimen area is A_c = 2134.23 mm². What is the deviator stress q at failure?",
      expected: 357.27,
      unit: "kPa",
      tolerance: 0.02,
      points: 1,
      source: "mohr-coulomb:triaxial",
    },
    {
      id: "mohr-coulomb-calc-5",
      prompt:
        "Two triaxial tests are fitted on the effective stress-point (s′, t) plot and the best-fit line has intercept a = 23.0239 kPa and effective friction angle φ′ = 24.27°. What is the effective cohesion c′?",
      expected: 25.26,
      unit: "kPa",
      tolerance: 0.02,
      points: 1,
      source: "mohr-coulomb:triaxial",
    },
    {
      id: "mohr-coulomb-calc-6",
      prompt:
        "Two triaxial tests are fitted on the total-stress (s, t) plot and the best-fit line has slope tan α = 0.3326. What is the total (CU) friction angle φ_cu?",
      expected: 19.43,
      unit: "°",
      tolerance: 0.02,
      points: 1,
      source: "mohr-coulomb:triaxial",
    },
  ],
  "slope-stability": [
    {
      id: "slope-stability-calc-1",
      prompt:
        "A long cohesionless slope stands at β = 18° with unit weight γ = 20 kN/m³, friction angle φ′ = 28°, cohesion c′ = 0, slip depth z = 4 m and pore-pressure ratio r_u = 0.3. What is the available shear strength τ_f on the slip plane?",
      expected: 25.71,
      unit: "kPa",
      tolerance: 0.02,
      points: 1,
      source: "slope-stability:slope_stability",
    },
    {
      id: "slope-stability-calc-2",
      prompt:
        "A long cohesionless slope stands at β = 18° with unit weight γ = 20 kN/m³, friction angle φ′ = 28°, cohesion c′ = 0, slip depth z = 4 m and pore-pressure ratio r_u = 0.3. What is the factor of safety FS of the slope?",
      expected: 1.094,
      unit: null,
      tolerance: 0.02,
      points: 1,
      source: "slope-stability:slope_stability",
    },
    {
      id: "slope-stability-calc-3",
      prompt:
        "A long cohesionless slope stands at β = 18° with unit weight γ = 20 kN/m³, friction angle φ′ = 28°, cohesion c′ = 0, slip depth z = 4 m and pore-pressure ratio r_u = 0.3. What is the mobilised (driving) shear stress τ on the slip plane?",
      expected: 23.51,
      unit: "kPa",
      tolerance: 0.02,
      points: 1,
      source: "slope-stability:slope_stability",
    },
    {
      id: "slope-stability-calc-4",
      prompt:
        "A long cohesionless slope stands at β = 18° with unit weight γ = 20 kN/m³, slip depth z = 4 m and pore-pressure ratio r_u = 0.3. What is the total normal stress σ_n on the slip plane?",
      expected: 72.36,
      unit: "kPa",
      tolerance: 0.02,
      points: 1,
      source: "slope-stability:slope_stability",
    },
    {
      id: "slope-stability-calc-5",
      prompt:
        "A long cohesionless slope has unit weight γ = 20 kN/m³, slip depth z = 4 m and pore-pressure ratio r_u = 0.3. What is the pore pressure u on the slip plane?",
      expected: 24,
      unit: "kPa",
      tolerance: 0.02,
      points: 1,
      source: "slope-stability:slope_stability",
    },
    {
      id: "slope-stability-calc-6",
      prompt:
        "A long cohesionless slope with unit weight γ = 20 kN/m³, friction angle φ′ = 28°, cohesion c′ = 0, slip depth z = 4 m and pore-pressure ratio r_u = 0.3 is built at a gentler angle β = 14°. What is its factor of safety FS?",
      expected: 1.453,
      unit: null,
      tolerance: 0.02,
      points: 1,
      source: "slope-stability:slope_stability",
    },
  ],
  "bearing-capacity": [
    {
      id: "bearing-capacity-calc-1",
      prompt:
        "A 2 m wide strip footing is founded 1 m deep in a drained sand with unit weight γ = 18 kN/m³, cohesion c′ = 0 and friction angle φ′ = 30°, analysed by Meyerhof's method. What is the ultimate bearing capacity q_ult?",
      expected: 666.38,
      unit: "kPa",
      tolerance: 0.02,
      points: 1,
      source: "bearing-capacity:bearing_capacity",
    },
    {
      id: "bearing-capacity-calc-2",
      prompt:
        "For a drained sand with friction angle φ′ = 30°, analysed by Meyerhof's method, what is the bearing-capacity factor N_q?",
      expected: 18.4,
      unit: null,
      tolerance: 0.02,
      points: 1,
      source: "bearing-capacity:bearing_capacity",
    },
    {
      id: "bearing-capacity-calc-3",
      prompt:
        "A 2 m wide strip footing founded 1 m deep in a drained sand (γ = 18 kN/m³, c′ = 0, φ′ = 30°, Meyerhof) has an ultimate bearing capacity q_ult = 666.38 kPa. With a global factor of safety FS = 3, what is the allowable bearing pressure q_all?",
      expected: 222.13,
      unit: "kPa",
      tolerance: 0.02,
      points: 1,
      source: "bearing-capacity:bearing_capacity",
    },
    {
      id: "bearing-capacity-calc-4",
      prompt:
        "For a drained sand with friction angle φ′ = 30°, analysed by Meyerhof's method, what is the bearing-capacity factor N_c?",
      expected: 30.14,
      unit: null,
      tolerance: 0.02,
      points: 1,
      source: "bearing-capacity:bearing_capacity",
    },
    {
      id: "bearing-capacity-calc-5",
      prompt:
        "A 2 m wide strip footing founded 1 m deep in a drained sand (γ = 18 kN/m³, c′ = 0, φ′ = 30°, Meyerhof) has an ultimate bearing capacity q_ult = 666.38 kPa and the surcharge at founding level is q = 18 kPa. What is the net ultimate bearing capacity q_net?",
      expected: 648.38,
      unit: "kPa",
      tolerance: 0.02,
      points: 1,
      source: "bearing-capacity:bearing_capacity",
    },
    {
      id: "bearing-capacity-calc-6",
      prompt:
        "A 2 m wide strip footing founded 1 m deep in a drained sand (γ = 18 kN/m³, c′ = 0, φ′ = 30°, Meyerhof) has an ultimate bearing capacity q_ult = 666.38 kPa. With a global factor of safety FS = 3, what is the allowable load Q_all per metre run of footing?",
      expected: 444.25,
      unit: "kN/m",
      tolerance: 0.02,
      points: 1,
      source: "bearing-capacity:bearing_capacity",
    },
  ],
  "lateral-earth-pressure": [
    {
      id: "lateral-earth-pressure-calc-1",
      prompt:
        "A wall retains a level, dry, cohesionless backfill with friction angle φ′ = 30°. By Rankine's theory, what is the active earth-pressure coefficient K_a?",
      expected: 0.3333,
      unit: null,
      tolerance: 0.02,
      points: 1,
      source: "lateral-earth-pressure:lateral_earth_pressure",
    },
    {
      id: "lateral-earth-pressure-calc-2",
      prompt:
        "A 5 m high wall retains a dry cohesionless sand with unit weight γ = 18 kN/m³ and friction angle φ′ = 30°, in the Rankine active state. What is the resultant earth thrust P per metre run of wall?",
      expected: 75,
      unit: "kN/m",
      tolerance: 0.02,
      points: 1,
      source: "lateral-earth-pressure:lateral_earth_pressure",
    },
    {
      id: "lateral-earth-pressure-calc-3",
      prompt:
        "A gravity retaining wall 5 m high with base width B = 2.5 m and unit weight 24 kN/m³ carries a horizontal thrust P_h = 75 kN/m acting at ȳ = 1.667 m above the base. What is the factor of safety against overturning about the toe?",
      expected: 3,
      unit: null,
      tolerance: 0.02,
      points: 1,
      source: "lateral-earth-pressure:lateral_earth_pressure",
    },
    {
      id: "lateral-earth-pressure-calc-4",
      prompt:
        "A 5 m high wall retains a dry cohesionless sand with unit weight γ = 18 kN/m³ and friction angle φ′ = 30°, in the Rankine active state with K_a = 0.3333. What is the lateral earth pressure σ_h at the base of the wall?",
      expected: 30,
      unit: "kPa",
      tolerance: 0.02,
      points: 1,
      source: "lateral-earth-pressure:lateral_earth_pressure",
    },
    {
      id: "lateral-earth-pressure-calc-5",
      prompt:
        "A gravity retaining wall 5 m high with base width B = 2.5 m weighs W = 300 kN/m and carries a horizontal thrust P_h = 75 kN/m. If the base friction angle is δ_b = 30° (the soil friction angle) and there is no base adhesion or passive toe resistance, what is the factor of safety against sliding?",
      expected: 2.31,
      unit: null,
      tolerance: 0.02,
      points: 1,
      source: "lateral-earth-pressure:lateral_earth_pressure",
    },
    {
      id: "lateral-earth-pressure-calc-6",
      prompt:
        "A gravity wall with base width B = 2.5 m carries total vertical load ΣV = 300 kN/m, and the resultant acts at eccentricity e = 0.417 m from the centre of the base (e = B/6, the middle-third limit). What is the bearing pressure at the toe, q_toe?",
      expected: 240,
      unit: "kPa",
      tolerance: 0.02,
      points: 1,
      source: "lateral-earth-pressure:lateral_earth_pressure",
    },
  ],
  consolidation: [
    {
      id: "consolidation-calc-1",
      prompt:
        "A 6 m thick normally consolidated clay layer has initial void ratio e₀ = 0.90 and compression index C_c = 0.30. The effective stress rises from σ′_0 = 100 kPa to σ′_f = 220 kPa. What is the primary consolidation settlement S_c?",
      expected: 0.3244,
      unit: "m",
      tolerance: 0.02,
      points: 1,
      source: "consolidation:consolidation",
    },
    {
      id: "consolidation-calc-2",
      prompt:
        "A normally consolidated clay has initial void ratio e₀ = 0.90 and compression index C_c = 0.30. The effective stress rises from σ′_0 = 100 kPa to σ′_f = 220 kPa. What is the change in void ratio Δe?",
      expected: 0.1027,
      unit: null,
      tolerance: 0.02,
      points: 1,
      source: "consolidation:consolidation",
    },
    {
      id: "consolidation-calc-3",
      prompt:
        "A 6 m thick normally consolidated clay layer (e₀ = 0.90, C_c = 0.30) settles by S_c = 0.3244 m under a stress rise from σ′_0 = 100 kPa to σ′_f = 220 kPa. What is the vertical strain ε_v of the layer, in percent?",
      expected: 5.41,
      unit: "%",
      tolerance: 0.02,
      points: 1,
      source: "consolidation:consolidation",
    },
    {
      id: "consolidation-calc-4",
      prompt:
        "A normally consolidated clay has initial void ratio e₀ = 0.90 at σ′₀ = 100 kPa and compression index C_c = 0.30. Following the virgin compression line, what is the void ratio e when the effective stress reaches σ′ = 150 kPa?",
      expected: 0.8472,
      unit: null,
      tolerance: 0.02,
      points: 1,
      source: "consolidation:consolidation",
    },
    {
      id: "consolidation-calc-5",
      prompt:
        "A normally consolidated clay has initial void ratio e₀ = 0.90 at σ′₀ = 100 kPa and compression index C_c = 0.30. Following the virgin compression line, what is the void ratio e when the effective stress reaches σ′ = 300 kPa?",
      expected: 0.7569,
      unit: null,
      tolerance: 0.02,
      points: 1,
      source: "consolidation:consolidation",
    },
    {
      id: "consolidation-calc-6",
      prompt:
        "A normally consolidated clay has initial void ratio e₀ = 0.90 at σ′₀ = 100 kPa and compression index C_c = 0.30. Following the virgin compression line, what is the void ratio e when the effective stress reaches σ′ = 660 kPa?",
      expected: 0.6541,
      unit: null,
      tolerance: 0.02,
      points: 1,
      source: "consolidation:consolidation",
    },
  ],
  "deep-foundations": [
    {
      id: "deep-foundations-calc-1",
      prompt:
        "A bored pile (D = 0.6 m, L = 15 m) in clay has unit shaft friction f_s = 42 kPa. The shaft area is A_s = 28.27 m². Calculate the shaft resistance Q_s = f_s·A_s in kN.",
      expected: 1187.5,
      unit: "kN",
      tolerance: 0.02,
      points: 1,
      source: "deep-foundations:deep-pile",
    },
    {
      id: "deep-foundations-calc-2",
      prompt:
        "A bored pile (D = 0.6 m) in clay has end-bearing pressure q_b = 720 kPa. The base area is A_b = 0.2827 m². Calculate the end-bearing resistance Q_b = q_b·A_b in kN.",
      expected: 203.6,
      unit: "kN",
      tolerance: 0.02,
      points: 1,
      source: "deep-foundations:deep-pile",
    },
    {
      id: "deep-foundations-calc-3",
      prompt:
        "A bored pile has shaft resistance Q_s = 1,187.5 kN and end-bearing resistance Q_b = 203.6 kN. Calculate its ultimate capacity Q_u = Q_s + Q_b in kN.",
      expected: 1391.1,
      unit: "kN",
      tolerance: 0.02,
      points: 1,
      source: "deep-foundations:deep-pile",
    },
    {
      id: "deep-foundations-calc-4",
      prompt:
        "A pile has ultimate capacity Q_u = 1,391.1 kN and a factor of safety FS = 2.5. Calculate its allowable capacity Q_a = Q_u/FS in kN.",
      expected: 556.4,
      unit: "kN",
      tolerance: 0.02,
      points: 1,
      source: "deep-foundations:deep-pile",
    },
    {
      id: "deep-foundations-calc-5",
      prompt:
        "A 3 × 3 pile group (spacing 1.8 m, pile diameter 0.6 m) has block width B = 4.2 m, shaft friction f_s = 42 kPa and end-bearing pressure q_b = 720 kPa. The block shaft resistance is 10,584 kN and the block base resistance is 12,700.8 kN. Calculate the block-failure capacity in kN.",
      expected: 23284.8,
      unit: "kN",
      tolerance: 0.02,
      points: 1,
      source: "deep-foundations:deep-group",
    },
    {
      id: "deep-foundations-calc-6",
      prompt:
        "A 3 × 3 pile group has nine piles each with ultimate capacity 1,391.1 kN. Calculate the sum of the individual capacities in kN.",
      expected: 12519.9,
      unit: "kN",
      tolerance: 0.02,
      points: 1,
      source: "deep-foundations:deep-group",
    },
    {
      id: "deep-foundations-calc-7",
      prompt:
        "The same bored pile (D = 0.6 m, L = 15 m, c_u = 60 kPa shaft / 80 kPa base, α = 0.7, N_c = 9) is checked to Eurocode 7, Design Approach 1 Combination 2 (UK National Annex) with γ_cu = 1.4, ξ = 1.55 (Table A.NA.10, one ground-test profile), γ_t = 2.0 (Table A.NA.7, bored pile) and γ_Rd = 1.4 (UK NA A.3.3.2). The calculated resistance is R_c;cal = 993.6 kN. Calculate the design resistance R_c;d = R_c;cal / (ξ × γ_t × γ_Rd) in kN.",
      expected: 228.9,
      unit: "kN",
      tolerance: 0.02,
      points: 1,
      source: "deep-foundations:deep-pile",
    },
    {
      id: "deep-foundations-calc-8",
      prompt:
        "A pile (D = 0.5 m, L = 12 m) in sand (φ′ = 32°, γ′ = 10 kN/m³, β = 0.3) has shaft resistance Q_s = 339.3 kN and end-bearing resistance Q_b = 546.1 kN. Calculate its ultimate capacity Q_u = Q_s + Q_b in kN.",
      expected: 885.4,
      unit: "kN",
      tolerance: 0.02,
      points: 1,
      source: "deep-foundations:deep-pile",
    },
    {
      id: "deep-foundations-calc-10",
      prompt:
        "A 400 × 400 mm column brings N_Ed = 1,200 kN to soil with allowable bearing pressure q_allow = 150 kPa. The required plan area is A_req = 8.000 m², so B_req = 2,828 mm. Rounded up to the next 50 mm, what square plan size B = L is provided, in mm?",
      expected: 2850,
      unit: "mm",
      tolerance: 0.02,
      points: 1,
      source: "deep-foundations:deep-pad",
    },
    {
      id: "deep-foundations-calc-11",
      prompt:
        "A 2,850 × 2,850 mm pad footing carries a column load N_Ed = 1,200 kN. Calculate the applied bearing pressure q = N_Ed/A in kPa.",
      expected: 147.74,
      unit: "kPa",
      tolerance: 0.02,
      points: 1,
      source: "deep-foundations:deep-pad",
    },
    {
      id: "deep-foundations-calc-12",
      prompt:
        "A 2,850 mm wide pad footing under a 400 mm column carries bearing pressure q = 147.74 kPa. The overhang from the column face is l_c = (2,850 − 400)/2 = 1,225 mm. Calculate the bending moment at the column face M = q·l_c²/2 in kN·m/m.",
      expected: 110.849,
      unit: "kN·m/m",
      tolerance: 0.02,
      points: 1,
      source: "deep-foundations:deep-pad",
    },
    {
      id: "deep-foundations-calc-13",
      prompt:
        "A pad footing's face moment needs 530.4 mm²/m of bottom steel, but the BS 8110 minimum steel (Table 3.25, 0.13% of the gross section) is 845.0 mm²/m. What bottom steel A_s,req is required, in mm²/m?",
      expected: 845.0,
      unit: "mm²/m",
      tolerance: 0.02,
      points: 1,
      source: "deep-foundations:deep-pad",
    },
    {
      id: "deep-foundations-calc-14",
      prompt:
        "A pad footing (B = 2,850 mm, d = 550 mm, f_cu = 30 MPa) has one-way shear demand V = 284.2 kN at d from the column face, and the concrete shear stress is v_c = 0.3322 MPa. Calculate the one-way shear resistance V_Rd = v_c·B·d in kN.",
      expected: 520.7,
      unit: "kN",
      tolerance: 0.02,
      points: 1,
      source: "deep-foundations:deep-pad",
    },
    {
      id: "deep-foundations-calc-15",
      prompt:
        "Punching shear in a pad footing (d = 550 mm) is checked on the 1.5d perimeter u₁ = 8,200 mm, with net shear V_net = 579.1 kN after deducting the pressure inside the perimeter. Calculate the punching shear stress v = V_net/(u₁·d) in MPa.",
      expected: 0.1284,
      unit: "MPa",
      tolerance: 0.02,
      points: 1,
      source: "deep-foundations:deep-pad",
    },
    {
      id: "deep-foundations-calc-16",
      prompt:
        "The same pad footing designed to EC2: the face moment needs 487.9 mm²/m of bottom steel, but the EC2 §9.2.1.1 minimum is 828.4 mm²/m. What bottom steel A_s,req is required, in mm²/m?",
      expected: 828.4,
      unit: "mm²/m",
      tolerance: 0.02,
      points: 1,
      source: "deep-foundations:deep-pad",
    },
    {
      id: "deep-foundations-calc-17",
      prompt:
        "The same pad footing designed to ACI 318: the face moment needs 537.5 mm²/m of bottom steel, but the §13.3.3.2 minimum (0.0018·b·h) is 1,170.0 mm²/m. What bottom steel A_s,req is required, in mm²/m?",
      expected: 1170.0,
      unit: "mm²/m",
      tolerance: 0.02,
      points: 1,
      source: "deep-foundations:deep-pad",
    },
    {
      id: "deep-foundations-calc-18",
      prompt:
        "A wall brings a line load N_Ed = 180 kN/m to soil with allowable bearing pressure q_allow = 150 kPa. What strip width B is required, in mm?",
      expected: 1200,
      unit: "mm",
      tolerance: 0.02,
      points: 1,
      source: "deep-foundations:deep-strip",
    },
    {
      id: "deep-foundations-calc-19",
      prompt:
        "A strip footing 1,200 mm wide under a 300 mm wall carries bearing pressure q = 150.00 kPa. The overhang from the wall face is l_c = (1,200 − 300)/2 = 450 mm. Calculate the bending moment at the wall face M = q·l_c²/2 in kN·m/m.",
      expected: 15.188,
      unit: "kN·m/m",
      tolerance: 0.02,
      points: 1,
      source: "deep-foundations:deep-strip",
    },
    {
      id: "deep-foundations-calc-20",
      prompt:
        "A strip footing's face moment needs 114.2 mm²/m of bottom steel, but the BS 8110 minimum steel (Table 3.25, 0.13% of the gross section) is 585.0 mm²/m. What bottom steel A_s,req is required, in mm²/m?",
      expected: 585.0,
      unit: "mm²/m",
      tolerance: 0.02,
      points: 1,
      source: "deep-foundations:deep-strip",
    },
    {
      id: "deep-foundations-calc-21",
      prompt:
        "A raft foundation 20,000 × 15,000 mm carries a total vertical load N_total = 6,000 kN. Calculate the average bearing pressure q_avg = N_total/A in kPa.",
      expected: 20.0,
      unit: "kPa",
      tolerance: 0.02,
      points: 1,
      source: "deep-foundations:deep-raft",
    },
    {
      id: "deep-foundations-calc-22",
      prompt:
        "A 20,000 × 15,000 mm raft carries N_total = 6,000 kN with moments M_x = 6,000 kN·m and M_y = 9,000 kN·m. The average pressure is 20.00 kPa and the two moment terms add 8.00 kPa and 9.00 kPa. Calculate the maximum bearing pressure q_max in kPa.",
      expected: 37.0,
      unit: "kPa",
      tolerance: 0.02,
      points: 1,
      source: "deep-foundations:deep-raft",
    },
    {
      id: "deep-foundations-calc-23",
      prompt:
        "The worked raft's edge strip cantilevers e = 1,500 mm past the governing column face under q_max = 20.00 kPa. Calculate the edge-strip moment M = q_max·e²/2 in kN·m/m.",
      expected: 22.5,
      unit: "kN·m/m",
      tolerance: 0.02,
      points: 1,
      source: "deep-foundations:deep-raft",
    },
    {
      id: "deep-foundations-calc-24",
      prompt:
        "Two columns bring N_1 = 900 kN and N_2 = 1,200 kN, 3,000 mm apart. The resultant is R = 2,100 kN. How far from column 1 does the resultant sit, in mm? (x̄ = N_2·s/R.)",
      expected: 1714.3,
      unit: "mm",
      tolerance: 0.02,
      points: 1,
      source: "deep-foundations:deep-combined",
    },
    {
      id: "deep-foundations-calc-25",
      prompt:
        "Two columns bring N_1 = 900 kN and N_2 = 1,200 kN to soil allowing q_allow = 150 kPa. The combined footing length is L = 4,150 mm. The required width is B_req = R/(q_allow·L) = 3,373 mm. Rounded up to the next 50 mm, what width B is provided, in mm?",
      expected: 3400,
      unit: "mm",
      tolerance: 0.02,
      points: 1,
      source: "deep-foundations:deep-combined",
    },
    {
      id: "deep-foundations-calc-26",
      prompt:
        "The worked combined footing's longitudinal bending moment hogs between the columns at −475.7 kN·m and sags at the column faces at +157.6 kN·m. What is the magnitude of the maximum hogging moment, in kN·m?",
      expected: 475.7,
      unit: "kN·m",
      tolerance: 0.02,
      points: 1,
      source: "deep-foundations:deep-combined",
    },
  ],
  "ground-investigation": [
    {
      id: "ground-investigation-calc-1",
      prompt:
        "An SPT gives N = 20 blows/300 mm at σ′_v = 100 kPa with ER = 60%, a 12 m rod, sampler with liners and a 100 mm borehole (all corrections 1.00, Cn = 1.00). Calculate (N1)60.",
      expected: 20.0,
      unit: null,
      tolerance: 0.02,
      points: 1,
      source: "ground-investigation:gi-spt",
    },
    {
      id: "ground-investigation-calc-2",
      prompt:
        "An SPT gives (N1)60 = 20.00. Calculate the friction angle φ′ by Wolff (1989) — the fit to Peck, Hanson & Thornburn (1974): φ′ = 27.1 + 0.3·(N1)60 − 0.00054·(N1)60², in degrees.",
      expected: 32.9,
      unit: "°",
      tolerance: 0.02,
      points: 1,
      source: "ground-investigation:gi-spt",
    },
    {
      id: "ground-investigation-calc-3",
      prompt:
        "A CPT in clay reads qc = 1200 kPa at σv = 150 kPa (no u2 supplied, so qt = qc) with cone factor Nk = 15. Calculate the undrained shear strength su = (qt − σv)/Nk in kPa.",
      expected: 70.0,
      unit: "kPa",
      tolerance: 0.02,
      points: 1,
      source: "ground-investigation:gi-cpt-clay",
    },
    {
      id: "ground-investigation-calc-4",
      prompt:
        "A CPT in sand reads qc = 8000 kPa and fs = 80 kPa at σv = 150 kPa and σ′_v = 100 kPa (no u2 supplied). Qt = 78.50 and Fr = 1.02%. Calculate the soil behaviour type index Ic = √((3.47 − log10 Qt)² + (log10 Fr + 1.22)²).",
      expected: 2.0,
      unit: null,
      tolerance: 0.02,
      points: 1,
      source: "ground-investigation:gi-cpt-sand",
    },
    {
      id: "ground-investigation-calc-5",
      prompt:
        "A constant-head permeability test collects V = 250 cm³ in t = 60 s through a specimen L = 100 mm, A = 1000 mm², under h = 500 mm. Calculate k = V·L/(A·h·t) in m/s (give the value in scientific notation, e.g. 8.333e-04).",
      expected: 0.0008333,
      unit: "m/s",
      tolerance: 0.02,
      points: 1,
      source: "ground-investigation:gi-perm-ch",
    },
    {
      id: "ground-investigation-calc-6",
      prompt:
        "A CBR test to BS 1377-4 gives a plunger load of 1.0 kN at 2.5 mm penetration (standard load 13.2 kN) and 1.4 kN at 5.0 mm (standard load 20.0 kN). Calculate the governing CBR in percent.",
      expected: 7.58,
      unit: "%",
      tolerance: 0.02,
      points: 1,
      source: "ground-investigation:gi-cbr",
    },
  ],
  "foundation-settlement": [
    {
      id: "foundation-settlement-calc-1",
      prompt:
        "A 2 m square footing under a net contact pressure of 100 kPa on ground with E_s = 20 MPa and ν = 0.3 settles immediately (elastic, centre) by how much, in mm?",
      expected: 10.21,
      unit: "mm",
      points: 1,
      source: "foundation-settlement:elastic-settlement (SETTLEMENT_EXAMPLE)",
    },
    {
      id: "foundation-settlement-calc-2",
      prompt:
        "For the same 2 m square footing (q = 100 kPa, E_s = 20 MPa, ν = 0.3), what is the elastic influence factor I at the centre?",
      expected: 1.1222,
      unit: null,
      points: 1,
      source: "foundation-settlement:elastic-settlement (SETTLEMENT_EXAMPLE)",
    },
    {
      id: "foundation-settlement-calc-3",
      prompt:
        "The same square footing analysed by Schmertmann (1970, as modified 1978) — founded 1 m deep in sand (γ = 18 kN/m³), layers 0–2 m at E_s = 10 MPa and 2–4 m at 20 MPa, Δp = 100 kPa — settles immediately by how much, in mm?",
      expected: 10.57,
      unit: "mm",
      points: 1,
      source: "foundation-settlement:schmertmann-sands (SETTLEMENT_SCHMERTMANN_EXAMPLE)",
    },
    {
      id: "foundation-settlement-calc-4",
      prompt:
        "In the Schmertmann analysis above, what is the peak strain-influence factor I_zp?",
      expected: 0.6667,
      unit: null,
      points: 1,
      source: "foundation-settlement:schmertmann-sands (SETTLEMENT_SCHMERTMANN_EXAMPLE)",
    },
    {
      id: "foundation-settlement-calc-5",
      prompt:
        "The square footing (immediate settlement 10.21 mm) sits over a layer consolidating 45 mm. What is its total settlement, in mm?",
      expected: 55.21,
      unit: "mm",
      points: 1,
      source: "foundation-settlement:total-and-allowable (SETTLEMENT_TOTAL_EXAMPLE)",
    },
    {
      id: "foundation-settlement-calc-6",
      prompt:
        "The same footing totals 55.21 mm against the assumed allowable of 25 mm. What is its settlement utilisation?",
      expected: 2.208,
      unit: null,
      points: 1,
      source: "foundation-settlement:total-and-allowable (SETTLEMENT_TOTAL_EXAMPLE)",
    },
  ],
};
