import type { TheoryQuestion, CalculationQuestion } from "@/lib/data/learn";

/**
 * Track-exam question bank — Structures & Concrete track.
 *
 * Theory questions are grounded in each course's own lessons. Calculation
 * questions use ONLY values from the worked examples in each course's
 * lessons (see `source`: course id + worked-example reference); no value
 * here was computed for the exam itself. Where a course's worked examples
 * are hand-verified rather than engine runs (stated in that course's file),
 * the exam values are those hand-verified values. Steel-design calc-7–13
 * come from the steel-beam engine example (struct.steel_beam):
 * calc-7–11 are the BS 5950 check of the worked beam, calc-12 the EC3
 * buckling resistance and calc-13 the AISC design flexural strength on
 * the same beam. Reinforced-concrete-beam calc-7–12 come from the
 * rc_slab engine examples (struct.rc_slab): calc-7–10 are the BS 8110
 * design of the worked slab, calc-11 the EC2 steel and calc-12 the ACI
 * minimum-governed steel on the same slab. Calc-13–14 are the punching
 * goldens from the struct.rc_slab engine test (check mode, L = 5000 mm,
 * N_Ed = 500 kN on a 400 × 400 mm column, d = 250 mm) — the same
 * scenario the slab lesson teaches; no separate worked-example object
 * exists for the check-mode run.
 */
export const EXAM_THEORY: Record<string, TheoryQuestion[]> = {
  "concrete-strength-quality": [
    {
      id: "concrete-strength-quality-theory-1",
      prompt:
        "A 150 mm cube and a 150 mm diameter × 300 mm cylinder are cast from the same concrete and crushed at 28 days. Explain why the two tests give different strengths, which one is higher, and what the approximate conversion between them is.",
      guide: [
        "States that the cube result is typically 20–25% higher than the cylinder result for the same concrete",
        "Explains the shape effect: platen restraint confines the squat 1:1 cube far more than the slender 2:1 cylinder",
        "Gives the approximate conversion f′c ≈ 0.8–0.85 × f_cube",
        "Notes that 28 days is the standard test age for acceptance",
      ],
      points: 1,
    },
    {
      id: "concrete-strength-quality-theory-2",
      prompt:
        "Explain what characteristic strength means, how it is calculated from a batch of cube results, and why a single test result is not the characteristic strength. Include the two BS EN 206 conformity checks applied to a batch.",
      guide: [
        "Defines characteristic strength as the value below which no more than 5% of future results are expected to fall",
        "States f_ck = mean − 1.64 × standard deviation (the 5% exclusion level)",
        "Explains that a single result is not the characteristic strength — batch acceptance needs a defined sample set and a statistical derivation",
        "States the EN 206 criteria: the group mean must meet f_ck + margin and every individual result must meet f_ck − 4 MPa",
      ],
      points: 1,
    },
    {
      id: "concrete-strength-quality-theory-3",
      prompt:
        "Cube results from one batch scatter: the same mix can give noticeably different strengths from sample to sample. Explain what causes this variability, how good quality control changes it, and what must happen when a batch result falls below the required characteristic strength.",
      guide: [
        "Names causes of scatter: cement content, water/cement ratio, curing temperature and workmanship",
        "Explains that good quality control reduces scatter while poor control produces large variability and a lower characteristic strength",
        "States that a batch result below the characteristic strength requirement means the concrete is rejected",
        "States that wide scatter must be investigated — curing, water content or material issues may be to blame",
      ],
      points: 1,
    },
  ],
  "materials-lab": [
    {
      id: "materials-lab-theory-1",
      prompt:
        "Explain what the fineness modulus is, which sieves enter it, and why the envelope check — not the FM — is the acceptance test for a grading.",
      guide: [
        "FM is the sum of the cumulative percentages retained on the standard doubling sieve series (150 µm–75 mm), divided by 100; the pan never enters the sum.",
        "The worked fine aggregate gives (1+7+22+50+78+93)/100 = 2.51, inside the ASTM C33 window 2.3–3.1.",
        "Two different gradings can share an FM, so the FM is a summary, not an acceptance test.",
        "Acceptance is the envelope: the percent passing at each sieve must sit inside the specified min–max band, and the envelope comes from the job specification quoted by the user.",
      ],
      points: 1,
    },
    {
      id: "materials-lab-theory-2",
      prompt:
        "Explain what a tensile test measures: what the yield load, the maximum load and the final gauge length each become, and where the yield load itself comes from.",
      guide: [
        "Yield strength f_y = P_y/A and ultimate strength f_u = P_max/A over the coupon's own area; elongation A = (L_u − L_0)/L_0·100.",
        "The worked 12 mm bar gives 486.31 MPa, 601.25 MPa and 15.00% over a 60 mm gauge length.",
        "The modulus is the slope of stress against strain over the elastic readings (least squares through the origin); the worked coupon gives 199,925 MPa, about 200 GPa.",
        "The yield load is the operator's reading (upper yield R_eH, or the 0.2% proof load) — the module does not pick a yield point off a curve it has not seen.",
      ],
      points: 1,
    },
    {
      id: "materials-lab-theory-3",
      prompt:
        "Explain the slump test: what is measured, how it is reported, how it is classified, and what a shear or collapse slump means.",
      guide: [
        "One measurement: the drop of a 300 mm cone of fresh concrete after the mould is lifted (BS EN 12350-2).",
        "It is reported to the nearest 10 mm — a 75 mm slump reports as 80 mm — and mapped to the BS EN 206 classes S1 10–40, S2 50–90, S3 100–150, S4 160–210, S5 ≥ 220 mm.",
        "A slump below 10 mm (reported 0 mm) falls below the S1 range and gets no class.",
        "A shear or collapse slump is not a true slump: no class is assigned and the test is repeated on a fresh sample.",
      ],
      points: 1,
    },
  ],
  "beam-statics": [
    {
      id: "beam-statics-theory-1",
      prompt:
        "A simply-supported beam rests on a pin at one end and a roller at the other and carries only vertical loads. Explain how many reactions there are, which equilibrium equations determine them, and why the beam is statically determinate.",
      guide: [
        "States that a pin provides two reactions and a roller one (vertical), with the horizontal reaction zero under vertical loads only",
        "States the three planar equilibrium equations ΣFx = 0, ΣFy = 0 and ΣM = 0",
        "Explains that the number of unknown reactions equals the number of equilibrium equations, so the beam is solvable by equilibrium alone",
        "Notes that no material properties are needed for the reactions of a determinate beam",
      ],
      points: 1,
    },
    {
      id: "beam-statics-theory-2",
      prompt:
        "A beam has more support restraints than the equilibrium equations can solve (for example a continuous beam, a propped cantilever or a fixed-fixed beam). Explain why equilibrium alone is not enough, what supplies the missing equations, and how the engine solves such a beam.",
      guide: [
        "States the degree of static indeterminacy as restraints minus equations (r − 2 for transverse loading)",
        "Explains that compatibility supplies the missing equations: deflection zero at every support and slope zero at every built-in end",
        "Names the direct-stiffness (matrix displacement) method: nodes at supports and load breaks, two freedoms per node, one linear system K·d = F",
        "Notes that for a prismatic beam the reactions are independent of EI unless there is support settlement, temperature change or fabrication misfit",
      ],
      points: 1,
    },
    {
      id: "beam-statics-theory-3",
      prompt:
        "Explain how the shear-force and bending-moment diagrams of a beam are read and linked: what V(x) and M(x) each mean, where the bending moment is largest, and how the sign convention works.",
      guide: [
        "States that V(x) is the net vertical force to one side of a section and M(x) is the net moment about that section",
        "States the link dM/dx = V: shear is the slope of the moment diagram",
        "States that the bending moment is stationary where the shear is zero — or at a point load, where the shear jumps through zero — and must be evaluated there exactly, never read off the curve",
        "States the sign convention: upward forces and sagging moments are positive, and a sagging moment puts the bottom fibre in tension",
      ],
      points: 1,
    },
  ],
  "strength-of-materials": [
    {
      id: "strength-of-materials-theory-1",
      prompt:
        "Explain what stress and strain are, how Hooke's law links them, and what the modulus of elasticity E means — including the condition under which Hooke's law stops applying.",
      guide: [
        "Defines stress as load per unit area (σ = P/A) and strain as extension per unit length (ε = δ/L), noting strain has no units",
        "States Hooke's law σ = Eε and explains E as the material's stiffness, giving steel ≈ 200 GPa as the reference value",
        "States that Hooke's law holds only in the elastic range and stops applying past the yield strength",
        "Explains that stress is decided by load and area while strain is decided by the material (E)",
      ],
      points: 1,
    },
    {
      id: "strength-of-materials-theory-2",
      prompt:
        "A beam bends under a sagging moment. Explain where the bending stress is largest and where it is zero, what the neutral axis is, and what changes when the moment reverses to hogging.",
      guide: [
        "States that bending stress grows linearly with distance from the neutral axis: zero at the axis, maximum at the outer fibres",
        "States that a sagging moment puts the bottom fibre in tension and the top in compression",
        "Explains that a hogging moment reverses both — tension at the top, compression at the bottom — while the magnitude σ_max = M/Z is unchanged",
        "Notes that for concrete, which face is in tension decides which face needs the steel",
      ],
      points: 1,
    },
    {
      id: "strength-of-materials-theory-3",
      prompt:
        "Explain Euler buckling: why a long slender column fails by buckling sideways at a load below its squash load, what the effective length and slenderness decide, and why Euler's formula cannot be used on a short column.",
      guide: [
        "States P_cr = π²EI/L_e² and explains that buckling, not yielding, governs a slender column",
        "Explains the effective length L_e = K·L and gives K for the common end conditions (1.0 pinned–pinned, 0.5 fixed–fixed, 2.0 fixed–free)",
        "Explains the slenderness check λ against λ₁ = π√(E/f_y): λ ≥ λ₁ means slender and Euler governs",
        "States that a short column (λ < λ₁) squashes first and Euler's formula would overstate its strength, so codes reduce the Euler load for real columns",
      ],
      points: 1,
    },
  ],
  "truss-analysis": [
    {
      id: "truss-analysis-theory-1",
      prompt:
        "State the assumptions of the ideal pin-jointed truss model and explain what the determinacy count m + r = 2j does and does not prove about a truss.",
      guide: [
        "States that members are straight, connected by frictionless pins, loads act only at joints, and each member is a two-force member with forces along its axis",
        "States that a pin supplies two reaction components and a roller one along its surface normal",
        "States the count m + r = 2j matches unknown member forces and reactions to the two equilibrium equations per joint",
        "Explains that the count is necessary but not sufficient: a collinear layout or unsuitable supports can still leave the truss unstable",
      ],
      points: 1,
    },
    {
      id: "truss-analysis-theory-2",
      prompt:
        "Explain how the method of sections checks a member force, including how to choose the moment centre for a three-member cut, and what to do with the result.",
      guide: [
        "Describes an imaginary cut exposing the axial forces in the crossed members, with either portion drawn as a free body",
        "Explains taking moments about the intersection of two cut members so their forces have no moment about that point, isolating the target member",
        "Notes that if the cut members are parallel, resolving perpendicular to them may isolate the target instead",
        "States that the section result must be compared with the force from the joint solution",
      ],
      points: 1,
    },
    {
      id: "truss-analysis-theory-3",
      prompt:
        "Explain the method of joints for solving a determinate truss: where to start, what sign convention to use for the unknown member forces, how the solution moves from joint to joint, and how zero-force members are recognised.",
      guide: [
        "States that you start at a joint with no more than two independent unknown member forces and carry the solved forces to neighbouring joints",
        "States that unknown member forces are assumed to pull away from the joint, so a positive result confirms tension and a negative result means compression",
        "States the zero-force rules: at an unloaded joint with only two non-collinear members both forces are zero, and at an unloaded joint with three members, two collinear, the third is zero",
        "Notes that a member can also be zero because of the wider load balance, and that a zero result in one load case does not mean the member never carries force",
      ],
      points: 1,
    },
  ],
  "indeterminate-structures": [
    {
      id: "indeterminate-structures-theory-1",
      prompt:
        "Explain what makes a structure indeterminate, how the degree of indeterminacy is counted for a frame, and why equilibrium alone cannot solve it.",
      guide: [
        "States that a structure is indeterminate when the unknown reactions and member forces outnumber the equilibrium equations",
        "States the frame count 3m + r − 3j and applies it to the worked portal frame (3 members, 6 reaction components, 4 joints → degree 3)",
        "Explains that equilibrium alone cannot solve it — compatibility of deformations and material stiffness must also be used",
        "States that indeterminate is not unstable: the frame stands, it is simply unsolvable by statics alone",
      ],
      points: 1,
    },
    {
      id: "indeterminate-structures-theory-2",
      prompt:
        "Explain the direct stiffness idea Ku = F: what K, u and F are, how the structure's stiffness is assembled from its members, and what the boundary conditions do.",
      guide: [
        "States K is the structure stiffness matrix, u the joint displacements and F the applied loads",
        "Explains that each member contributes its own stiffness, assembled into the global K by its joints",
        "Explains that supports fix displacements (u = 0 at fixed bases), which makes K solvable",
        "States that solving Ku = F gives the displacements, and member forces follow from the displacements",
      ],
      points: 1,
    },
    {
      id: "indeterminate-structures-theory-3",
      prompt:
        "In the worked portal frame (fixed bases, 10 kN/m on the 6 m beam), the largest bending moment is a hogging −23.94 kN·m at the beam ends, larger than the sagging 21.06 kN·m at midspan, and horizontal reactions of 11.92 kN appear. Explain why.",
      guide: [
        "States that fixed bases restrain rotation, so the beam ends attract hogging moment — the frame carries the load by frame action, not as a simply-supported beam",
        "Explains that the hogging end moments exceed the midspan sagging moment because the fixed ends restrain the beam's rotation",
        "Explains the horizontal reactions as the frame's sidesway resistance: the UDL on the beam pushes the columns out, and the fixed bases push back",
        "Notes that a simply-supported beam under the same load would have zero end moment and a 45 kN·m midspan moment instead",
      ],
      points: 1,
    },
  ],
  "reinforced-concrete-beam": [
    {
      id: "reinforced-concrete-beam-theory-1",
      prompt:
        "Explain how a reinforced-concrete beam resists bending moment: what carries compression, what carries tension, what the lever arm is, and how the moment of resistance is formed from them.",
      guide: [
        "States that concrete carries compression near the top and steel reinforcement carries tension near the bottom in a sagging beam",
        "Defines the lever arm z as the distance between the resultants of the compression and tension forces",
        "States M_R = A_s · f_y · z (steel area × yield strength × lever arm)",
        "Explains that the neutral-axis depth follows from force equilibrium between the steel force and the concrete compression",
      ],
      points: 1,
    },
    {
      id: "reinforced-concrete-beam-theory-2",
      prompt:
        "In the K-method for designing a singly-reinforced section, explain what K and K′ are, what K ≤ K′ tells you, and what must happen when K > K′. Also state how the ACI 318 design strength on the same section differs in format from the Eurocode 2 capacity.",
      guide: [
        "Defines K = M_Ed / (b·d²·f_ck) as the dimensionless demand ratio and K′ as the balanced limit (0.167 in the worked design)",
        "States that K ≤ K′ means a singly-reinforced section is adequate and A_s = M_Ed / (f_yd·z)",
        "States that K > K′ requires compression steel A′_s so the section can carry more moment while staying ductile",
        "States that ACI 318 uses the Whitney block (0.85 f′_c over a = β₁c) and reduces the nominal strength by φ = 0.90 for a tension-controlled section, versus the EC2 M_Rd",
      ],
      points: 1,
    },
    {
      id: "reinforced-concrete-beam-theory-3",
      prompt:
        "Explain what shear reinforcement (stirrups) does in a reinforced-concrete beam, why its spacing is tighter near the supports, and what limits how far apart stirrups may be placed.",
      guide: [
        "States that stirrups — small-diameter vertical bars around the beam perimeter — carry the shear force that concrete alone cannot resist",
        "States that spacing is tighter near the supports, where shear is highest",
        "States the spacing limits: ACI 318 limits spacing to d/2 (and 600 mm) when V_s is low, tightening to d/4 above that, while EC2 allows 0.75d for vertical links",
        "States that spacing must be small enough that a diagonal crack is crossed by a stirrup",
      ],
      points: 1,
    },
    {
      id: "reinforced-concrete-beam-theory-4",
      prompt:
        "Explain how a one-way slab is designed as a 1 m wide strip: how the moment and shear are found, how the main steel is sized, what the minimum and distribution steel are and when the minimum governs, and how deflection is checked — including what governs the worked slab (4000 mm span, 12 kN/m², d = 185 mm, h = 210 mm) and why.",
      guide: [
        "States that a one-way slab is designed as a 1 m wide strip — a beam 1000 mm wide loaded by the design pressure w_Ed, which already includes self-weight",
        "States the simply-supported span moment M_Ed = wL²/8 = 24.000 kN·m/m and shear V_Ed = wL/2 = 24.0 kN/m, and that flexure uses the beam K-method on the strip",
        "States the BS 8110 flexure steel is 311.7 mm²/m against a Table 3.25 minimum of 273.0 mm²/m, so flexure governs — and that the distribution steel is the same Table 3.25 minimum, 273.0 mm²/m",
        "States that one-way shear is carried by the concrete alone (V_Rd = 83.2 kN/m, no stirrups in a slab) and that deflection governs the design: allowable L/d = 28.73 against an actual 21.62, utilisation 0.753, with d_req = 154.5 mm",
      ],
      points: 1,
    },
    {
      id: "reinforced-concrete-beam-theory-5",
      prompt:
        "Explain punching shear where a flat slab meets an internal column: where the critical perimeter sits in each code, what the check compares, and what is out of scope — using the worked check (N_Ed = 500 kN on a 400 × 400 mm column, d = 250 mm, h = 275 mm, A_s,prov = 500 mm²/m each way) to show how close to the limit a slab can run.",
      guide: [
        "States the critical perimeter: 1.5d from the column faces to BS 8110 (square corners), 2d to EC2 (rounded corners, β = 1.15 for a concentric interior load), d/2 to ACI 318 (φ = 0.75)",
        "States the check compares the punching stress with the concrete resistance: BS 8110 v = 0.4210 MPa against v_c = 0.4417 MPa (utilisation 0.953, governing), EC2 v_Ed = 0.4623 MPa against v_Rd,c = 0.4999 MPa (0.925), ACI v_u = 0.7614 MPa against φv_c = 1.3556 MPa (0.562)",
        "States that the ACI run is instead governed by its steel minimum — 495.0 mm²/m against 500 provided, utilisation 0.990 — and that a utilisation near 1.0 needs a thicker slab or a column head, not acceptance",
        "States the scope limits: the check is optional (supply N_Ed and b_c, or the slab is a one-way strip only), and edge/corner columns, moment transfer, prestressing and openings are out of scope",
      ],
      points: 1,
    },
  ],
  "column-buckling": [
    {
      id: "column-buckling-theory-1",
      prompt:
        "Explain why column buckling is a stability problem rather than a crushing failure, state Euler's formula for the critical load, and explain how the end conditions enter it through the effective length factor K.",
      guide: [
        "Explains that a slender column suddenly bows sideways at the critical load instead of crushing like a short stocky column",
        "States P_cr = π²·E·I / (K·L)², depending on bending stiffness E·I and effective length K·L",
        "Gives the K values from the course: fixed–fixed 0.5, pin–pin 1.0, cantilever 2.0",
        "Notes that a larger effective length sharply reduces P_cr because the length is squared",
      ],
      points: 1,
    },
    {
      id: "column-buckling-theory-2",
      prompt:
        "Real columns never reach the Euler load. Explain why, and how Eurocode 3 and AISC 360 each turn the ideal load into a real design resistance.",
      guide: [
        "Names initial crookedness, residual stresses and eccentric loading as reasons real columns buckle below the Euler load",
        "Explains the EC3 reduction: non-dimensional slenderness λ̄ = √(A·f_y/N_cr), buckling-curve factor χ ≤ 1, and N_b,Rd = χ·A·f_y/γ_M1",
        "Explains the AISC approach: the elastic stress F_e is compared with 4.71√(E/F_y) to choose the inelastic or elastic branch for F_cr, and the LRFD strength is φ_c·P_n with φ_c = 0.90",
        "States that the design resistance, not P_cr, is what the applied load is checked against in practice",
      ],
      points: 1,
    },
    {
      id: "column-buckling-theory-3",
      prompt:
        "Explain what the slenderness ratio λ = (K·L)/r tells you about a column, when buckling governs instead of crushing, what practical slenderness limits the codes give, and what to do when buckling governs a design.",
      guide: [
        "Defines the slenderness ratio λ = (K·L)/r with r = √(I/A), comparing effective length to radius of gyration",
        "States that a large λ means the column is slender and buckling governs, while a small λ means crushing governs, with the transition a continuum",
        "States the practical limits: AISC 360 recommends KL/r preferably ≤ 200 for steel compression members, and EC2 treats a column as slender when λ exceeds λ_lim = 20·A·B·C/√n, so second-order effects must then be checked",
        "States the remedies when buckling governs: increase the section size (larger I), reduce the effective length (better end conditions), or switch to a material with higher E, then recalculate",
      ],
      points: 1,
    },
  ],
  "steel-design": [
    {
      id: "steel-design-theory-1",
      prompt:
        "Explain how a tension member is designed to EC3: the two resistances checked, what the net area is and why the 0.9 factor appears, and which check usually governs.",
      guide: [
        "States the plastic resistance N_pl,Rd = A·f_y/γ_M0 for the gross section and the ultimate resistance N_u,Rd = 0.9·A_net·f_u/γ_M2 for the net section",
        "Explains the net area A_net = (b − n·d₀)·t — the gross area minus the bolt holes at the critical section",
        "Explains the 0.9 as the stress-concentration allowance at the holes",
        "States the design resistance is the smaller of the two, and that the holes usually govern",
      ],
      points: 1,
    },
    {
      id: "steel-design-theory-2",
      prompt:
        "Explain the EC3 buckling curves: why Euler alone is not enough, what the five curves represent, what λ̄ and χ are, and how the design buckling resistance is formed.",
      guide: [
        "Names initial bow, residual stresses and load eccentricity as the reasons real columns fall below the Euler load",
        "Explains the five curves (a₀, a, b, c, d) as different imperfection levels for different sections, axes and manufacturing routes",
        "States λ̄ = √(A·f_y/N_cr) and χ from the curve via Φ, with N_b,Rd = χ·A·f_y/γ_M1",
        "Explains that χ = 1.0 for a stocky column and falls as λ̄ rises — the worked column's 0.4213 keeps 42% of the squash load",
      ],
      points: 1,
    },
    {
      id: "steel-design-theory-3",
      prompt:
        "Explain how a bolted connection is checked: the two per-bolt checks, what decides each one, how the group resistance is found, and why the connection — not the member — usually governs the joint.",
      guide: [
        "States shear F_v,Rd = α_v·f_ub·A_s/γ_M2 and bearing F_b,Rd = k₁·α_b·f_u·d·t/γ_M2, checked per bolt",
        "Explains shear grows with bolt grade and area, bearing with plate thickness, bolt diameter and plate strength",
        "States the group resistance is n times the smaller per-bolt value, assuming equal load sharing",
        "Explains that the connection governs when its resistance is below the member's — the worked joint fails at 376.3 kN against a 579.6 kN member",
      ],
      points: 1,
    },
    {
      id: "steel-design-theory-4",
      prompt:
        "Explain the check sequence for a steel beam under a uniformly distributed load: what is classified first, how the moment and shear demands and resistances are found, where deflection fits, and why lateral-torsional buckling governs the worked beam.",
      guide: [
        "States the section is classified first (the worked UB 457×191×67 is Class 1: flange b/T = 7.14 below 9, web d/t = 47.95 below 80), so the plastic modulus S_x = 1,471 cm³ may be used",
        "States the demands M_Ed = wL²/8 = 135.0 kN·m and V_Ed = wL/2 = 90.0 kN, against M_c = p_y·S = 404.5 kN·m and P_v = 0.6·p_y·A_v = 635.9 kN",
        "Explains the shear is low (V_Ed = 90.0 kN below 0.6·P_v = 381.5 kN), so no moment reduction applies, and deflection δ = 5.604 mm passes against L/360 = 16.67 mm",
        "Explains lateral-torsional buckling governs because the unrestrained length is the full 6 m span: M_b,Rd = 167.3 kN·m, less than half the cross-section capacity, utilisation 0.807 against 0.334 for bending — and that restraining the compression flange (slab, bracing, fly bracing) restores the full M_c",
      ],
      points: 1,
    },
    {
      id: "steel-design-theory-5",
      prompt:
        "The same UB 457×191×67 beam under the same 30 kN/m on a 6 m span gives a buckling resistance of 167.3 kN·m to BS 5950, 194.5 kN·m to EC3 and 236.6 kN·m to AISC 360, while its design moment stays 135.0 kN·m in all three. Explain why the resistances differ, and why buckling still sets the answer in each code.",
      guide: [
        "States the demands depend only on the load and the span, so M_Ed = 135.0 kN·m and V_Ed = 90.0 kN are the same in all three codes, and the deflections are nearly the same (5.604 / 5.470 / 5.744 mm, differing only by the E each code uses)",
        "Explains BS 5950 uses the Annex B.2.1 Perry–Robertson bending strength p_b = 105.2 MPa over the Table 18 factor m_LT = 0.925, EC3 uses the SN003a elastic critical moment M_cr = 194.5 kN·m with χ_LT,mod = 0.48079 on curve c, and AISC uses elastic LTB (F2-3) with C_b = 1.136 and F_cr = 202.8 MPa on A992 steel at F_y = 345 MPa",
        "States the three codes' buckling curves and safety formats differ in severity at this slenderness, so the same beam gets three different buckling resistances",
        "States buckling still governs in each — utilisations 0.807 / 0.694 / 0.571, against 0.334 for bending in BS 5950 and EC3 — because the unrestrained length is the full span in every check",
      ],
      points: 1,
    },
    {
      id: "steel-design-theory-6",
      prompt:
        "The same 200 × 12 mm S275 bar with two 22 mm holes resists 579.6 kN to EC3, 617.8 kN to BS 5950 and 594.0 kN to AISC 360. Explain why the three codes differ, and which section governs in each.",
      guide: [
        "States EC3 §6.2.3 gives N_u,Rd = 0.9·A_net·f_u/γ_M2 = 579.6 kN against N_pl,Rd = 660.0 kN, so the holes govern",
        "States BS 5950-1 §4.6 with cl 3.4.3 credits the net section with K_e = 1.2 (S275), giving A_e = 2,246.4 mm² and P_t,net = 617.8 kN against 660.0 kN gross, so the holes govern at the higher value",
        "States AISC 360 Ch. D splits the check into yielding (0.90·F_y·A_g = 594.0 kN) and rupture (0.75·F_u·A_e = 603.7 kN, U = 1.0 for a plate bolted through its full width), so yielding on the gross section governs at 594.0 kN",
        "States the differences are the codes' safety formats for the same physics — a reduction on the net section (EC3), an allowance on it (BS 5950), or separate resistance factors for the two failure modes (AISC)",
      ],
      points: 1,
    },
  ],
  "rc-beam-shear": [
    {
      id: "rc-beam-shear-theory-1",
      prompt:
        "Once a beam cracks diagonally it carries shear as an internal truss. Identify the chords, struts and ties of that truss, and explain why vertical links are needed and where their spacing is tightest.",
      guide: [
        "Identifies the concrete near the top as the compression chord and the longitudinal tension steel as the bottom chord",
        "Identifies the concrete between diagonal cracks as inclined struts and the vertical shear links as the ties",
        "Explains that the links hang the load between the chords once the concrete has cracked diagonally",
        "States that spacing is tighter near the supports, where shear is highest, and must be small enough that a diagonal crack is crossed by a link",
      ],
      points: 1,
    },
    {
      id: "rc-beam-shear-theory-2",
      prompt:
        "In the Eurocode 2 variable-strut method, explain why a flatter strut needs fewer links, what limits how flat the strut can be, and what must be done if the design shear exceeds the web-crushing limit even at θ = 45°.",
      guide: [
        "States that θ may be chosen between 21.8° and 45° (1.0 ≤ cot θ ≤ 2.5) and that a flatter strut crosses more links, so each set shares less shear",
        "States the web-crushing limit V_Rd,max and that the strut must be steepened when V_Ed approaches it",
        "States that if V_Ed exceeds V_Rd,max even at θ = 45° the concrete struts crush before the links yield, so no amount of shear reinforcement helps",
        "Gives the correct remedy: enlarge the section or strengthen the concrete",
      ],
      points: 1,
    },
    {
      id: "rc-beam-shear-theory-3",
      prompt:
        "Explain the ACI 318 approach to beam shear and how it differs from the Eurocode 2 variable-strut method, including how a section with links already provided is checked.",
      guide: [
        "States that ACI 318 fixes the strut at 45° and splits the resistance into a concrete contribution V_c and a stirrup contribution V_s, with V_n = V_c + V_s reduced by φ = 0.75",
        "States V_c = 0.17·λ·√f′_c·b_w·d and that the stirrups make up the balance V_s = V_u/φ − V_c, giving A_v/s = V_s/(f_yt·d)",
        "States that V_s is capped at 0.66√f′_c·b_w·d, ACI's equivalent of the web-crushing limit",
        "States that in a capacity check the shear resistance is the smaller of the link resistance V_Rd,s and the web-crushing limit V_Rd,max, and that whichever governs decides whether the section can be strengthened or is at its concrete ceiling",
      ],
      points: 1,
    },
  ],
  "rc-column": [
    {
      id: "rc-column-theory-1",
      prompt:
        "Explain why a short reinforced-concrete column's strength is an interaction diagram rather than a single axial capacity or a single moment capacity, and how a demand point is judged against it.",
      guide: [
        "States that axial load and moment cannot be checked separately because they are coupled",
        "Explains that moderate axial compression first increases the moment capacity (it closes the tension crack) and then reduces it past the balanced point",
        "States that every point on the envelope is a different neutral-axis depth c, found from plane sections, concrete crushing at ε_cu and elastic–perfectly-plastic steel",
        "States that a demand point (N_Ed, M_Ed) is safe only when it falls inside the (N, M) envelope",
      ],
      points: 1,
    },
    {
      id: "rc-column-theory-2",
      prompt:
        "Name the four anchor points of the N–M interaction diagram, define the balanced point, and explain the difference between compression-controlled and tension-controlled failure.",
      guide: [
        "Names the squash load N₀, the pure-tension capacity N_t, the balanced point and the pure-bending capacity M₀",
        "Defines the balanced point as the state where the extreme tension steel just reaches yield as the concrete crushes",
        "States that above the balanced point (N > N_bal) the concrete crushes before the steel yields — a brittle, compression-controlled failure",
        "States that below it the steel yields first, giving warning by deflection and cracking, and that codes reward this ductile region (ACI 318 raising φ from 0.65 toward 0.90)",
      ],
      points: 1,
    },
    {
      id: "rc-column-theory-3",
      prompt:
        "Compare how Eurocode 2 and ACI 318 model the compression zone of a reinforced-concrete column, state the two questions the column engine answers, and explain what the utilisation from a demand check means.",
      guide: [
        "States that EC2 uses a rectangular block of depth λ·c at uniform stress η·f_cd with f_cd = α_cc·f_ck/γ_c and ε_cu = 0.0035 up to C50/60",
        "States that ACI 318 uses the Whitney block (0.85·f′_c over a = β₁·c, β₁ = 0.85 for f′_c ≤ 28 MPa reducing by 0.05 per 7 MPa above, floor 0.65) with ε_cu = 0.003, φ rising from 0.65 to 0.90, and a tied column's axial strength capped at 0.80·φ·P₀",
        "States that the engine answers two questions: the moment capacity M_Rd at a given N_Ed, or a check of a demand pair (N_Ed, M_Ed)",
        "States that a demand check reports utilisation util = M_Ed/M_Rd and the demand is safe only when util ≤ 1",
      ],
      points: 1,
    },
  ],
  "site-quantities": [
    {
      id: "site-quantities-theory-1",
      prompt:
        "Explain what a bar bending schedule is: what a mark is, how a cutting length is found, where the d²/162 unit weight comes from, and what the schedule total is used for on site.",
      guide: [
        "States a mark groups identical bars (diameter, shape, lengths, count)",
        "States the cutting length is the sum of the segment lengths plus the hook allowance",
        "States w = d²/162 kg/m is the mass of a metre of round bar at 7850 kg/m³",
        "States the schedule total (plus wastage) is the steel order quantity",
      ],
      points: 1,
    },
    {
      id: "site-quantities-theory-2",
      prompt:
        "Explain the ACI 211.1 absolute-volume method: why the mix is designed for a target mean strength above the characteristic strength, how the cement content follows from the water and the w/c ratio, and what the yield check proves.",
      guide: [
        "States the target mean strength covers scatter so only 5% of results fall below the characteristic strength",
        "States f_cr = max(f'_c + 1.34s, f'_c + 2.33s − 3.45)",
        "States cement = water ÷ (w/c)",
        "States the yield check is that the component volumes sum to exactly 1.000 m³",
      ],
      points: 1,
    },
    {
      id: "site-quantities-theory-3",
      prompt:
        "Explain beam deflection as a serviceability check: what EI is, why the deflection limit is stated as a span/deflection ratio rather than a millimetre number, and why the span/250 limit in the worked example is a supplied choice rather than a code clause.",
      guide: [
        "States EI is the flexural rigidity (E × I) and stiffer beams deflect less",
        "States a ratio scales with the span, so the same limit works for any beam length",
        "States the limit is a project serviceability choice, not a code value, and must be supplied",
        "States the check is utilisation = δ / δ_allow and the beam passes when it is ≤ 1",
      ],
      points: 1,
    },
  ],
  "structural-safety": [
    {
      id: "structural-safety-theory-1",
      prompt:
        "Wind pressure acts on both faces of a building. Explain why the total wind force on a face is not just the external pressure times the area, what the internal pressure does, and why the governing internal pressure is different on the windward and leeward faces.",
      guide: [
        "States that the net pressure on a face is external pressure minus internal pressure, so internal pressure changes the net force",
        "Explains that the governing case takes the internal pressure that maximises the net force on each face (suction on the windward face, pressure on the leeward face)",
        "Notes that the external-only force is smaller than the total force and is not the design force",
        "Gives the ASCE 7-16 internal pressure coefficient for an enclosed building, GC_pi = ±0.18, or the EC1 c_pi = +0.2 / −0.3",
      ],
      points: 1,
    },
    {
      id: "structural-safety-theory-2",
      prompt:
        "The equivalent lateral force method gives a single base shear for a building. Explain what it assumes about how the building moves, and name three situations where it must not be used and a more detailed analysis is required.",
      guide: [
        "States that the method assumes the building responds mainly in its first mode, with a regular mass and stiffness distribution",
        "Names irregularity in elevation (the method's scope limit — refused, not computed)",
        "Names a fundamental period beyond the method's limit (ASCE 7 / EC8 T_1 > min(4·T_C, 2.0 s) for the lateral force method)",
        "Names a site needing a site-specific study (ASCE site class F, or EC8 ground types S1/S2)",
      ],
      points: 1,
    },
    {
      id: "structural-safety-theory-3",
      prompt:
        "A steel column can fail by buckling about either axis. Explain why the same column has a different compression resistance about x–x and y–y, what the strut curve accounts for, and why a rolled H-section uses curve b about one axis and curve c about the other.",
      guide: [
        "Explains that the resistance depends on slenderness λ = L_e/r, and r differs between axes, so the governing axis is usually the one with the larger λ",
        "States that the strut curve (Perry–Robertson) accounts for residual stresses and initial out-of-straightness, not just Euler buckling",
        "States the BS 5950 Table 23 rule for rolled H-sections ≤ 40 mm thick: curve b about x–x, curve c about y–y",
        "Notes that the section class (Table 11) can cap the resistance if the flange or web is slender",
      ],
      points: 1,
    },
  ],
};

export const EXAM_CALC: Record<string, CalculationQuestion[]> = {
  "concrete-strength-quality": [
    {
      id: "concrete-strength-quality-calc-1",
      prompt:
        "Three 150 mm cubes are crushed at 28 days. The first cube fails at a maximum load of 675.0 kN. The cube plan area is A = 150² = 22 500 mm². Calculate the compressive strength of the first specimen in MPa.",
      expected: 30,
      unit: "MPa",
      tolerance: 0.02,
      points: 1,
      source: "concrete-strength-quality:concrete-strength",
    },
    {
      id: "concrete-strength-quality-calc-2",
      prompt:
        "Three 150 mm cubes fail at 675.0 kN, 742.5 kN and 810.0 kN, giving strengths of 30, 33 and 36 MPa. The mean strength is 33.00 MPa and the sample standard deviation is 3.000 MPa. Using the lower-fractile factor k = 1.64, calculate the estimated characteristic strength f_ck = f_cm − k·s in MPa.",
      expected: 28.08,
      unit: "MPa",
      tolerance: 0.02,
      points: 1,
      source: "concrete-strength-quality:concrete-strength",
    },
    {
      id: "concrete-strength-quality-calc-3",
      prompt:
        "Three 100 mm × 100 mm prisms are tested in third-point (four-point) bending over a 300 mm span and fail at 15.0 kN, 16.5 kN and 18.0 kN, giving moduli of rupture of 4.50, 4.95 and 5.40 MPa. Calculate the mean modulus of rupture f_rm in MPa.",
      expected: 4.95,
      unit: "MPa",
      tolerance: 0.02,
      points: 1,
      source: "concrete-strength-quality:flexural-strength",
    },
    {
      id: "concrete-strength-quality-calc-4",
      prompt:
        "Three 150 mm cubes fail at 675.0 kN, 742.5 kN and 810.0 kN, giving strengths of 30, 33 and 36 MPa. Calculate the mean compressive strength f_cm in MPa.",
      expected: 33,
      unit: "MPa",
      tolerance: 0.02,
      points: 1,
      source: "concrete-strength-quality:concrete-strength",
    },
    {
      id: "concrete-strength-quality-calc-5",
      prompt:
        "Three 150 mm cubes give strengths of 30, 33 and 36 MPa, and the mean strength is f_cm = 33.00 MPa. Calculate the sample standard deviation s = √[Σ(f_c,i − f_cm)² / (n − 1)] in MPa.",
      expected: 3,
      unit: "MPa",
      tolerance: 0.02,
      points: 1,
      source: "concrete-strength-quality:concrete-strength",
    },
    {
      id: "concrete-strength-quality-calc-6",
      prompt:
        "Three 100 mm × 100 mm prisms tested in third-point bending give moduli of rupture of 4.50, 4.95 and 5.40 MPa. The mean modulus of rupture is f_rm = 4.95 MPa and the sample standard deviation is s = 0.450 MPa. Using the lower-fractile factor k = 1.64, calculate the estimated characteristic modulus of rupture f_rk = f_rm − k·s in MPa.",
      expected: 4.21,
      unit: "MPa",
      tolerance: 0.02,
      points: 1,
      source: "concrete-strength-quality:flexural-strength",
    },
  ],
  "materials-lab": [
    {
      id: "materials-lab-calc-1",
      prompt:
        "A fine-aggregate sample gives cumulative percentages retained of 1, 7, 22, 50, 78 and 93% on the standard FM sieves. Calculate the fineness modulus.",
      expected: 2.51,
      unit: null,
      tolerance: 0.02,
      points: 1,
      source: "materials-lab:aggregate-grading",
    },
    {
      id: "materials-lab-calc-2",
      prompt:
        "A 1,000 g fine-aggregate sample has 500 g retained cumulatively on and above the 0.600 mm sieve. What is the percent passing the 0.600 mm sieve?",
      expected: 50,
      unit: "%",
      tolerance: 0.02,
      points: 1,
      source: "materials-lab:aggregate-grading",
    },
    {
      id: "materials-lab-calc-3",
      prompt:
        "A 12 mm round bar (cross-sectional area 113.10 mm²) yields at a load of 55 kN. Calculate the yield strength f_y in MPa.",
      expected: 486.31,
      unit: "MPa",
      tolerance: 0.02,
      points: 1,
      source: "materials-lab:steel-tensile",
    },
    {
      id: "materials-lab-calc-4",
      prompt:
        "A tensile coupon with an original gauge length of 60 mm measures 69 mm after fracture. Calculate the percentage elongation after fracture.",
      expected: 15,
      unit: "%",
      tolerance: 0.02,
      points: 1,
      source: "materials-lab:steel-tensile",
    },
    {
      id: "materials-lab-calc-5",
      prompt:
        "A true slump of 75 mm is measured on site. What slump is reported (nearest 10 mm, BS EN 12350-2)?",
      expected: 80,
      unit: "mm",
      tolerance: 0.02,
      points: 1,
      source: "materials-lab:slump-workability",
    },
    {
      id: "materials-lab-calc-6",
      prompt:
        "A grading's percent passing is 99% at the 4.75 mm sieve against a specified band of 95–100%. What is the margin to the nearest band edge, in percentage points?",
      expected: 1,
      unit: "%",
      tolerance: 0.02,
      points: 1,
      source: "materials-lab:aggregate-grading",
    },
  ],
  "beam-statics": [
    {
      id: "beam-statics-calc-1",
      prompt:
        "A simply-supported beam spans L = 8 m (pin at A, roller at B) and carries a full-span uniformly distributed load w = 10 kN/m plus a central point load P = 40 kN at x = 4 m. Calculate the left support reaction R_A in kN.",
      expected: 60,
      unit: "kN",
      tolerance: 0.02,
      points: 1,
      source: "beam-statics:beam",
    },
    {
      id: "beam-statics-calc-2",
      prompt:
        "A simply-supported beam spans L = 8 m (pin at A, roller at B) and carries a full-span uniformly distributed load w = 10 kN/m plus a central point load P = 40 kN at x = 4 m. The reactions are 60 kN each. Calculate the maximum sagging bending moment M_max in kN·m.",
      expected: 160,
      unit: "kN·m",
      tolerance: 0.02,
      points: 1,
      source: "beam-statics:beam",
    },
    {
      id: "beam-statics-calc-3",
      prompt:
        "A simply-supported beam spans L = 8 m and carries a full-span uniformly distributed load w = 10 kN/m plus a central point load P = 40 kN at mid-span. Calculate the total applied load W = P + w·L in kN.",
      expected: 120,
      unit: "kN",
      tolerance: 0.02,
      points: 1,
      source: "beam-statics:beam",
    },
    {
      id: "beam-statics-calc-4",
      prompt:
        "A simply-supported beam spans L = 8 m (pin at A, roller at B) and carries a full-span uniformly distributed load w = 10 kN/m plus a central point load P = 40 kN at x = 4 m. The left reaction is R_A = 60 kN. Calculate the bending moment M at x = 2 m from the left support in kN·m, using M(x) = R_A·x − w·x²/2.",
      expected: 100,
      unit: "kN·m",
      tolerance: 0.02,
      points: 1,
      source: "beam-statics:beam",
    },
    {
      id: "beam-statics-calc-5",
      prompt:
        "A simply-supported beam spans L = 8 m (pin at A, roller at B) and carries a full-span uniformly distributed load w = 10 kN/m plus a central point load P = 40 kN at x = 4 m. The left reaction is R_A = 60 kN. Calculate the shear force V at x = 2 m from the left support in kN, using V(x) = R_A − w·x.",
      expected: 40,
      unit: "kN",
      tolerance: 0.02,
      points: 1,
      source: "beam-statics:beam",
    },
    {
      id: "beam-statics-calc-6",
      prompt:
        "A simply-supported beam spans L = 8 m (pin at A, roller at B) and carries a full-span uniformly distributed load w = 10 kN/m plus a central point load P = 40 kN at x = 4 m. The left reaction is R_A = 60 kN. Calculate the shear force V immediately to the right of the 40 kN point load (just past x = 4 m) in kN: the shear just left of the load is V = R_A − w·4, and the point load drops it by a further 40 kN.",
      expected: -20,
      unit: "kN",
      tolerance: 0.02,
      points: 1,
      source: "beam-statics:beam",
    },
  ],
  "strength-of-materials": [
    {
      id: "strength-of-materials-calc-1",
      prompt:
        "A steel bar carries an axial tensile load P = 120 kN over a cross-sectional area A = 600 mm². Calculate the axial stress σ in MPa.",
      expected: 200,
      unit: "MPa",
      tolerance: 0.02,
      points: 1,
      source: "strength-of-materials:som-axial",
    },
    {
      id: "strength-of-materials-calc-2",
      prompt:
        "A steel bar (E = 200 GPa, length L = 2 m) carries an axial tensile load P = 120 kN over a cross-sectional area A = 600 mm². Calculate the extension δ of the bar in mm, using δ = PL/AE.",
      expected: 2.0,
      unit: "mm",
      tolerance: 0.02,
      points: 1,
      source: "strength-of-materials:som-axial",
    },
    {
      id: "strength-of-materials-calc-3",
      prompt:
        "A rectangular section (b = 100 mm, d = 200 mm) carries a sagging bending moment M = 20 kN·m. The section modulus is Z = 666,667 mm³. Calculate the maximum bending stress σ_max in MPa.",
      expected: 30,
      unit: "MPa",
      tolerance: 0.02,
      points: 1,
      source: "strength-of-materials:som-bending",
    },
    {
      id: "strength-of-materials-calc-4",
      prompt:
        "A rectangular section has width b = 100 mm and depth d = 200 mm. Calculate its section modulus Z = bd²/6 in mm³.",
      expected: 666667,
      unit: "mm³",
      tolerance: 0.02,
      points: 1,
      source: "strength-of-materials:som-bending",
    },
    {
      id: "strength-of-materials-calc-5",
      prompt:
        "A solid circular steel shaft of diameter d = 50 mm carries a torque T = 1 kN·m. The polar second moment of area is J = 613,592 mm⁴. Calculate the maximum shear stress τ_max in MPa, using τ = Tr/J with r the outer radius.",
      expected: 40.7,
      unit: "MPa",
      tolerance: 0.02,
      points: 1,
      source: "strength-of-materials:som-torsion",
    },
    {
      id: "strength-of-materials-calc-6",
      prompt:
        "A steel column has second moment of area I = 8,333,333 mm⁴, modulus E = 200 GPa and effective length L_e = 3,000 mm (pinned–pinned). Calculate the Euler critical buckling load P_cr = π²EI/L_e² in kN.",
      expected: 1827.7,
      unit: "kN",
      tolerance: 0.02,
      points: 1,
      source: "strength-of-materials:som-buckling",
    },
  ],
  "truss-analysis": [
    {
      id: "truss-analysis-calc-1",
      prompt:
        "A pin-jointed truss has joints A(0,0), B(4,0), C(8,0), D(0,3) and E(4,3) m, a pin at A, a vertical roller at C, and a single load of 9 kN downward at joint E. Calculate the vertical reaction at the pin, R_Ay, in kN.",
      expected: 4.5,
      unit: "kN",
      tolerance: 0.02,
      points: 1,
      source: "truss-analysis:truss",
    },
    {
      id: "truss-analysis-calc-2",
      prompt:
        "A pin-jointed truss has joints A(0,0), B(4,0), C(8,0), D(0,3) and E(4,3) m, a pin at A, a vertical roller at C, and a single load of 9 kN downward at joint E. Using the tension-positive sign convention (a positive force is tension), calculate the force in diagonal member DB in kN.",
      expected: 7.5,
      unit: "kN",
      tolerance: 0.02,
      points: 1,
      source: "truss-analysis:truss",
    },
    {
      id: "truss-analysis-calc-3",
      prompt:
        "A pin-jointed truss has joints A(0,0), B(4,0), C(8,0), D(0,3) and E(4,3) m, a pin at A, a vertical roller at C, and a single load of 9 kN downward at joint E. A section cut isolates top-chord member DE. Using the tension-positive sign convention (a positive force is tension, a negative force is compression), calculate the signed force in member DE in kN.",
      expected: -6,
      unit: "kN",
      tolerance: 0.02,
      points: 1,
      source: "truss-analysis:truss",
    },
    {
      id: "truss-analysis-calc-4",
      prompt:
        "A pin-jointed truss has joints A(0,0), B(4,0), C(8,0), D(0,3) and E(4,3) m, a pin at A, a vertical roller at C, and a single load of 9 kN downward at joint E. The diagonal DB carries 7.5 kN in tension and runs from D(0,3) to B(4,0), so its direction cosines are (0.8, −0.6). Using the tension-positive sign convention, calculate the force in bottom-chord member BC in kN.",
      expected: 6,
      unit: "kN",
      tolerance: 0.02,
      points: 1,
      source: "truss-analysis:truss",
    },
    {
      id: "truss-analysis-calc-5",
      prompt:
        "A pin-jointed truss has joints A(0,0), B(4,0), C(8,0), D(0,3) and E(4,3) m, a pin at A, a vertical roller at C, and a single load of 9 kN downward at joint E. The vertical reaction at the pin is R_Ay = 4.5 kN upward. Using the tension-positive sign convention (a positive force is tension, a negative force is compression), calculate the force in vertical member AD in kN.",
      expected: -4.5,
      unit: "kN",
      tolerance: 0.02,
      points: 1,
      source: "truss-analysis:truss",
    },
    {
      id: "truss-analysis-calc-6",
      prompt:
        "A pin-jointed truss has joints A(0,0), B(4,0), C(8,0), D(0,3) and E(4,3) m, a pin at A, a vertical roller at C, and a single load of 9 kN downward at joint E. The vertical reaction at the roller is R_C = 4.5 kN upward. Member EC runs from E(4,3) to C(8,0), so its direction cosines from joint C are (−0.8, +0.6). Using the tension-positive sign convention (a positive force is tension, a negative force is compression), calculate the force in diagonal member EC in kN.",
      expected: -7.5,
      unit: "kN",
      tolerance: 0.02,
      points: 1,
      source: "truss-analysis:truss",
    },
  ],
  "indeterminate-structures": [
    {
      id: "indeterminate-structures-calc-1",
      prompt:
        "A portal frame has m = 3 members, r = 6 reaction components and j = 4 joints. Calculate its degree of indeterminacy using 3m + r − 3j.",
      expected: 3,
      unit: null,
      tolerance: 0.02,
      points: 1,
      source: "indeterminate-structures:frame",
    },
    {
      id: "indeterminate-structures-calc-2",
      prompt:
        "A portal frame with fixed bases at A and D carries a 10 kN/m UDL on its 6 m beam. Calculate the vertical reaction at A, R_Ay, in kN.",
      expected: 30.0,
      unit: "kN",
      tolerance: 0.02,
      points: 1,
      source: "indeterminate-structures:frame",
    },
    {
      id: "indeterminate-structures-calc-3",
      prompt:
        "A portal frame with fixed bases at A and D carries a 10 kN/m UDL on its 6 m beam. Calculate the horizontal reaction at A, R_Ax, in kN.",
      expected: 11.921,
      unit: "kN",
      tolerance: 0.02,
      points: 1,
      source: "indeterminate-structures:frame",
    },
    {
      id: "indeterminate-structures-calc-4",
      prompt:
        "A portal frame with fixed bases at A and D carries a 10 kN/m UDL on its 6 m beam. Calculate the fixing moment at A, M_A, in kN·m.",
      expected: -11.821,
      unit: "kN·m",
      tolerance: 0.02,
      points: 1,
      source: "indeterminate-structures:frame",
    },
    {
      id: "indeterminate-structures-calc-5",
      prompt:
        "A portal frame with fixed bases at A and D carries a 10 kN/m UDL on its 6 m beam. The midspan sagging moment is 21.06 kN·m. Calculate the maximum bending moment in the frame (the hogging moment at the beam ends) in kN·m.",
      expected: -23.94,
      unit: "kN·m",
      tolerance: 0.02,
      points: 1,
      source: "indeterminate-structures:frame",
    },
    {
      id: "indeterminate-structures-calc-6",
      prompt:
        "A portal frame with fixed bases at A and D carries a 10 kN/m UDL on its 6 m beam. Calculate the maximum deflection in mm (negative means downward).",
      expected: -0.311,
      unit: "mm",
      tolerance: 0.02,
      points: 1,
      source: "indeterminate-structures:frame",
    },
  ],
  "reinforced-concrete-beam": [
    {
      id: "reinforced-concrete-beam-calc-1",
      prompt:
        "A singly-reinforced rectangular beam section has b = 300 mm, effective depth d = 450 mm, tension steel A_s = 1470 mm², concrete f_ck = 30 MPa and steel f_yk = 500 MPa, designed to Eurocode 2 with α_cc = 0.85 (so f_cd = 17 MPa). Calculate the design moment of resistance M_Rd in kN·m.",
      expected: 247.561,
      unit: "kN·m",
      tolerance: 0.02,
      points: 1,
      source: "reinforced-concrete-beam:rc-beam-flexure",
    },
    {
      id: "reinforced-concrete-beam-calc-2",
      prompt:
        "A singly-reinforced rectangular beam section has b = 300 mm, effective depth d = 450 mm, tension steel A_s = 1470 mm², concrete f_ck = 30 MPa and steel f_yk = 500 MPa, designed to Eurocode 2 with α_cc = 0.85. The neutral-axis depth is x = 156.65 mm. Calculate the lever arm z of the internal stress couple in mm.",
      expected: 387.34,
      unit: "mm",
      tolerance: 0.02,
      points: 1,
      source: "reinforced-concrete-beam:rc-beam-flexure",
    },
    {
      id: "reinforced-concrete-beam-calc-3",
      prompt:
        "The identical section (b = 300 mm, d = 450 mm, A_s = 1470 mm², f′_c = 30 MPa, f_y = 500 MPa) is analysed to ACI 318, with β₁ = 0.836 and the section tension-controlled so φ = 0.90. Calculate the design flexural strength φM_n in kN·m.",
      expected: 265.897,
      unit: "kN·m",
      tolerance: 0.02,
      points: 1,
      source: "reinforced-concrete-beam:rc-beam-flexure-aci",
    },
    {
      id: "reinforced-concrete-beam-calc-4",
      prompt:
        "A singly-reinforced rectangular beam section has concrete f_ck = 30 MPa and steel f_yk = 500 MPa, designed to Eurocode 2 with γ_s = 1.15. Calculate the design yield strength of the reinforcement f_yd = f_yk / γ_s in MPa.",
      expected: 434.783,
      unit: "MPa",
      tolerance: 0.02,
      points: 1,
      source: "reinforced-concrete-beam:rc-beam-flexure",
    },
    {
      id: "reinforced-concrete-beam-calc-5",
      prompt:
        "A singly-reinforced rectangular beam section has b = 300 mm, effective depth d = 450 mm and concrete f_ck = 30 MPa, and must resist a design moment M_Ed = 247.561 kN·m. Calculate the demand ratio K = M_Ed / (b·d²·f_ck). Give the value as a plain number.",
      expected: 0.1358,
      unit: null,
      tolerance: 0.02,
      points: 1,
      source: "reinforced-concrete-beam:rc-beam-flexure-design",
    },
    {
      id: "reinforced-concrete-beam-calc-6",
      prompt:
        "The section (b = 300 mm, d = 450 mm, A_s = 1470 mm², f′_c = 30 MPa, f_y = 500 MPa) is analysed to ACI 318. The Whitney stress-block depth is a = 96.078 mm. Calculate the lever arm z = d − a/2 in mm.",
      expected: 401.961,
      unit: "mm",
      tolerance: 0.02,
      points: 1,
      source: "reinforced-concrete-beam:rc-beam-flexure-aci",
    },
    {
      id: "reinforced-concrete-beam-calc-7",
      prompt:
        "A one-way solid RC slab is simply supported over an effective span L = 4000 mm under a total design load w_Ed = 12 kN/m² (including self-weight), designed to BS 8110-1 §3.5. Calculate the design span moment M_Ed in kN·m/m.",
      expected: 24.0,
      unit: "kN·m/m",
      tolerance: 0.02,
      points: 1,
      source: "reinforced-concrete-beam:rc-slab",
    },
    {
      id: "reinforced-concrete-beam-calc-8",
      prompt:
        "The same slab (L = 4000 mm, w_Ed = 12 kN/m², d = 185 mm, h = 210 mm, f_cu = 30 MPa, f_y = 460 MPa) is designed to BS 8110-1 §3.5. The demand ratio is K = 0.0234 against K′ = 0.1558, so the lever arm is capped at z = 0.95d = 175.75 mm. Calculate the required main steel A_s in mm²/m.",
      expected: 311.7,
      unit: "mm²/m",
      tolerance: 0.02,
      points: 1,
      source: "reinforced-concrete-beam:rc-slab",
    },
    {
      id: "reinforced-concrete-beam-calc-9",
      prompt:
        "The same slab (L = 4000 mm, w_Ed = 12 kN/m², d = 185 mm, h = 210 mm, f_cu = 30 MPa) is checked for one-way shear to BS 8110-1 §3.5. The design shear is V_Ed = 24.0 kN/m and the concrete shear stress is v_c = 0.4498 MPa. Calculate the one-way shear resistance V_Rd in kN/m.",
      expected: 83.2,
      unit: "kN/m",
      tolerance: 0.02,
      points: 1,
      source: "reinforced-concrete-beam:rc-slab",
    },
    {
      id: "reinforced-concrete-beam-calc-10",
      prompt:
        "The same slab (L = 4000 mm, d = 185 mm) is checked for deflection to BS 8110-1 §3.5.7 (Tables 3.9/3.10). The flexure depth needed is 71.7 mm and the deflection depth needed is 154.5 mm. Calculate the required effective depth d_req in mm.",
      expected: 154.5,
      unit: "mm",
      tolerance: 0.02,
      points: 1,
      source: "reinforced-concrete-beam:rc-slab",
    },
    {
      id: "reinforced-concrete-beam-calc-11",
      prompt:
        "The same slab (L = 4000 mm, w_Ed = 12 kN/m², d = 185 mm, h = 210 mm) is designed to Eurocode 2, with f_ck = 30 MPa and f_yk = 500 MPa. The design moment is the same 24.000 kN·m/m. Calculate the required main steel A_s in mm²/m.",
      expected: 314.1,
      unit: "mm²/m",
      tolerance: 0.02,
      points: 1,
      source: "reinforced-concrete-beam:rc-slab-ec2",
    },
    {
      id: "reinforced-concrete-beam-calc-12",
      prompt:
        "The same slab (L = 4000 mm, w_Ed = 12 kN/m², d = 185 mm, h = 210 mm) is designed to ACI 318 Chapter 7, with f′_c = 30 MPa and f_y = 420 MPa. Flexure by the Whitney block needs 348.6 mm²/m, but the §7.6.1.1 minimum is 0.0018·b·h. Calculate the required main steel A_s in mm²/m.",
      expected: 378.0,
      unit: "mm²/m",
      tolerance: 0.02,
      points: 1,
      source: "reinforced-concrete-beam:rc-slab-aci",
    },
    {
      id: "reinforced-concrete-beam-calc-13",
      prompt:
        "A flat slab (d = 250 mm, h = 275 mm) meets an internal 400 × 400 mm column carrying N_Ed = 500 kN, with A_s,prov = 500 mm²/m each way. Punching is checked to BS 8110-1 §3.7.7 on the perimeter at 1.5d from the column faces. Calculate the punching shear stress v in MPa.",
      expected: 0.421,
      unit: "MPa",
      tolerance: 0.02,
      points: 1,
      source: "reinforced-concrete-beam:rc-slab-punching",
    },
    {
      id: "reinforced-concrete-beam-calc-14",
      prompt:
        "The same slab–column connection (N_Ed = 500 kN on a 400 × 400 mm column, d = 250 mm, A_s,prov = 500 mm²/m each way) is checked for punching to ACI 318 §22.6 on the perimeter at d/2 from the column faces. Calculate the punching shear stress v_u in MPa.",
      expected: 0.7614,
      unit: "MPa",
      tolerance: 0.02,
      points: 1,
      source: "reinforced-concrete-beam:rc-slab-punching",
    },
    {
      id: "reinforced-concrete-beam-calc-15",
      prompt:
        "An interior two-way panel, 5000 × 5000 mm, carries a total design load w_Ed = 20 kN/m² to BS 8110-1 §3.5.3. The Table 3.14 coefficients are β_sx,neg = 0.031, β_sx,pos = 0.024, β_sy,neg = 0.032, β_sy,pos = 0.024. Calculate the long-span support moment m_sy,sup in kN·m/m.",
      expected: 16.0,
      unit: "kN·m/m",
      tolerance: 0.02,
      points: 1,
      source: "reinforced-concrete-beam:rc-slab-two-way",
    },
    {
      id: "reinforced-concrete-beam-calc-16",
      prompt:
        "The same interior two-way panel (5000 × 5000 mm, w_Ed = 20 kN/m², d = 150 mm, f_cu = 30 MPa, f_y = 460 MPa) has a governing long-span support moment of 16.0 kN·m/m. The K-method gives K = 0.0237 against K′ = 0.1558, so the lever arm is capped at z = 0.95d = 142.5 mm and f_yd = 460/1.05 = 438.095 MPa. Calculate the required steel in the long direction A_sy in mm²/m.",
      expected: 256.3,
      unit: "mm²/m",
      tolerance: 0.02,
      points: 1,
      source: "reinforced-concrete-beam:rc-slab-two-way",
    },
    {
      id: "reinforced-concrete-beam-calc-17",
      prompt:
        "A two-way flat-plate floor, 6000 × 4000 mm, 500 mm square columns, no beams, carries a total factored load q_u = 12.56 kN/m² to ACI 318-19 §8.10 (Direct Design Method). The clear span in the direction of the moments is l_n = 5500 mm. Calculate the total factored static moment M_o in kN·m.",
      expected: 189.97,
      unit: "kN·m",
      tolerance: 0.02,
      points: 1,
      source: "reinforced-concrete-beam:rc-slab-ddm",
    },
    {
      id: "reinforced-concrete-beam-calc-18",
      prompt:
        "The same flat-plate floor (M_o = 189.97 kN·m) has an end-span interior-negative total of 132.98 kN·m, of which the 2000 mm wide column strip takes 0.75. The column-strip moment is 99.73 kN·m at d = 170 mm, f′c = 25 MPa, f_y = 420 MPa; the Whitney block gives R_n = 1.917 MPa and ρ = 0.00479. Calculate the required steel in that column strip in mm².",
      expected: 1629.2,
      unit: "mm²",
      tolerance: 0.02,
      points: 1,
      source: "reinforced-concrete-beam:rc-slab-ddm",
    },
  ],
  "column-buckling": [
    {
      id: "column-buckling-calc-1",
      prompt:
        "A 100 mm × 100 mm solid steel column has E = 200 GPa, second moment of area I = 8 333 333.33 mm⁴, cross-sectional area A = 10 000 mm² and unbraced length L = 3000 mm, pinned at both ends (K = 1.0). Calculate the Euler critical buckling load P_cr in kN.",
      expected: 1827.7,
      unit: "kN",
      tolerance: 0.02,
      points: 1,
      source: "column-buckling:column-buckling",
    },
    {
      id: "column-buckling-calc-2",
      prompt:
        "A 100 mm × 100 mm solid steel column has second moment of area I = 8 333 333.33 mm⁴, cross-sectional area A = 10 000 mm² and effective length L_e = 3000 mm (pinned–pinned, K = 1.0). Calculate the slenderness ratio λ = L_e / r, where r = √(I/A). Give the value as a plain number.",
      expected: 103.92,
      unit: null,
      tolerance: 0.02,
      points: 1,
      source: "column-buckling:column-buckling",
    },
    {
      id: "column-buckling-calc-3",
      prompt:
        "The same 100 mm × 100 mm steel column (E = 200 GPa, A = 10 000 mm², L = 3000 mm, pinned–pinned, f_y = 275 MPa) is checked to Eurocode 3 §6.3.1 using buckling curve c (α = 0.49) with γ_M1 = 1.0. The non-dimensional slenderness is λ̄ = 1.227 and the reduction factor is χ = 0.4213. Calculate the design buckling resistance N_b,Rd in kN.",
      expected: 1158.46,
      unit: "kN",
      tolerance: 0.02,
      points: 1,
      source: "column-buckling:column-buckling-ec3",
    },
    {
      id: "column-buckling-calc-4",
      prompt:
        "A 100 mm × 100 mm solid steel column has E = 200 GPa, cross-sectional area A = 10 000 mm² and unbraced length L = 3000 mm, pinned at both ends (K = 1.0). The Euler critical buckling load is P_cr = 1827.70 kN. Calculate the critical (Euler) stress σ_cr = P_cr / A in MPa.",
      expected: 182.77,
      unit: "MPa",
      tolerance: 0.02,
      points: 1,
      source: "column-buckling:column-buckling",
    },
    {
      id: "column-buckling-calc-5",
      prompt:
        "The same 100 mm × 100 mm steel column (A = 10 000 mm², f_y = 275 MPa) is checked to Eurocode 3 §6.3.1 using buckling curve c (α = 0.49) with γ_M1 = 1.0. The non-dimensional slenderness is λ̄ = 1.227 and the imperfection factor is Φ = 1.5038. Calculate the reduction factor χ = 1 / (Φ + √(Φ² − λ̄²)). Give the value as a plain number.",
      expected: 0.4213,
      unit: null,
      tolerance: 0.02,
      points: 1,
      source: "column-buckling:column-buckling-ec3",
    },
    {
      id: "column-buckling-calc-6",
      prompt:
        "The same 100 mm × 100 mm steel column (A = 10 000 mm², f_y = 275 MPa) is checked to AISC 360 §E3 (LRFD). The nominal compressive strength is P_n = 1464.98 kN and the resistance factor is φ_c = 0.90. Calculate the design compressive strength φ_c·P_n in kN.",
      expected: 1318.48,
      unit: "kN",
      tolerance: 0.02,
      points: 1,
      source: "column-buckling:column-buckling-aisc",
    },
  ],
  "steel-design": [
    {
      id: "steel-design-calc-1",
      prompt:
        "A flat bar 200 × 12 mm in S275 (f_y = 275 MPa) carries tension. Calculate the plastic resistance N_pl,Rd = A·f_y/γ_M0 (γ_M0 = 1.0) in kN.",
      expected: 660,
      unit: "kN",
      tolerance: 0.02,
      points: 1,
      source: "steel-design:steel-tension",
    },
    {
      id: "steel-design-calc-2",
      prompt:
        "A flat bar 200 × 12 mm in S275 (f_u = 430 MPa) has two 22 mm bolt holes across its section, giving a net area A_net = 1,872 mm². Calculate the ultimate resistance N_u,Rd = 0.9·A_net·f_u/γ_M2 (γ_M2 = 1.25) in kN.",
      expected: 579.6,
      unit: "kN",
      tolerance: 0.02,
      points: 1,
      source: "steel-design:steel-tension",
    },
    {
      id: "steel-design-calc-3",
      prompt:
        "An M20 grade 8.8 bolt (f_ub = 800 MPa, tensile stress area A_s = 245 mm²) is in single shear with the threads in the shear plane (α_v = 0.6). Calculate its shear resistance F_v,Rd = α_v·f_ub·A_s/γ_M2 (γ_M2 = 1.25) in kN.",
      expected: 94.1,
      unit: "kN",
      tolerance: 0.02,
      points: 1,
      source: "steel-design:steel-connection",
    },
    {
      id: "steel-design-calc-4",
      prompt:
        "An M20 bolt bears on a 12 mm S275 plate (f_u = 430 MPa) with k₁ = 2.5 and α_b = 1.0. Calculate the bearing resistance F_b,Rd = k₁·α_b·f_u·d·t/γ_M2 (γ_M2 = 1.25) in kN.",
      expected: 206.4,
      unit: "kN",
      tolerance: 0.02,
      points: 1,
      source: "steel-design:steel-connection",
    },
    {
      id: "steel-design-calc-5",
      prompt:
        "A steel column (A = 10,000 mm², f_y = 275 MPa) has non-dimensional slenderness λ̄ = 1.227 and reduction factor χ = 0.4213 on buckling curve c. Calculate the design buckling resistance N_b,Rd = χ·A·f_y/γ_M1 (γ_M1 = 1.0) in kN.",
      expected: 1158.46,
      unit: "kN",
      tolerance: 0.02,
      points: 1,
      source: "steel-design:steel-ec3",
    },
    {
      id: "steel-design-calc-6",
      prompt:
        "A steel column has squash load A·f_y = 2,750 kN and Euler critical load N_cr = 1,827.7 kN. Calculate its non-dimensional slenderness λ̄ = √(A·f_y/N_cr).",
      expected: 1.227,
      unit: null,
      tolerance: 0.02,
      points: 1,
      source: "steel-design:steel-ec3",
    },
    {
      id: "steel-design-calc-7",
      prompt:
        "A UB 457×191×67 steel beam in S275 is simply supported over a span L = 6 m and carries a total design load w_Ed = 30 kN/m (including self-weight). Calculate the design moment M_Ed = w·L²/8 in kN·m.",
      expected: 135.0,
      unit: "kN·m",
      tolerance: 0.02,
      points: 1,
      source: "steel-design:steel-beam",
    },
    {
      id: "steel-design-calc-8",
      prompt:
        "A UB 457×191×67 steel beam in S275 (design strength p_y = 275 MPa) is Class 1 with plastic section modulus S_x = 1,471 cm³. Calculate the moment capacity M_c = p_y·S_x in kN·m.",
      expected: 404.5,
      unit: "kN·m",
      tolerance: 0.02,
      points: 1,
      source: "steel-design:steel-beam",
    },
    {
      id: "steel-design-calc-9",
      prompt:
        "A UB 457×191×67 steel beam in S275 (p_y = 275 MPa) has web thickness t_w = 8.5 mm and depth D = 453.4 mm. Calculate the shear capacity P_v = 0.6·p_y·t_w·D in kN.",
      expected: 635.9,
      unit: "kN",
      tolerance: 0.02,
      points: 1,
      source: "steel-design:steel-beam",
    },
    {
      id: "steel-design-calc-10",
      prompt:
        "A UB 457×191×67 steel beam in S275 (S_x = 1,471 cm³) has bending strength p_b = 105.2 MPa from the BS 5950 Annex B.2.1 Perry–Robertson curve and a moment-gradient factor m_LT = 0.925 (Table 18). Calculate the lateral-torsional buckling resistance M_b,Rd = p_b·S_x/m_LT in kN·m.",
      expected: 167.3,
      unit: "kN·m",
      tolerance: 0.02,
      points: 1,
      source: "steel-design:steel-beam",
    },
    {
      id: "steel-design-calc-11",
      prompt:
        "A UB 457×191×67 steel beam (E = 205 GPa, I_x = 29,380 cm⁴) is simply supported over L = 6 m and carries a service load w_SLS = 20 kN/m. Calculate the deflection δ = (5/384)·w_SLS·L⁴/(E·I_x) in mm.",
      expected: 5.604,
      unit: "mm",
      tolerance: 0.02,
      points: 1,
      source: "steel-design:steel-beam",
    },
    {
      id: "steel-design-calc-12",
      prompt:
        "The same UB 457×191×67 beam (W_pl = 1,471,000 mm³, f_y = 275 MPa, γ_M0 = 1.0) is checked to EC3 §6.3.2.3: the elastic critical moment is M_cr = 194.5 kN·m and the modified reduction factor is χ_LT,mod = 0.48079 (capped at 1/λ_LT²). Calculate the lateral-torsional buckling resistance M_b,Rd = χ_LT,mod·W_pl·f_y/γ_M0 in kN·m.",
      expected: 194.5,
      unit: "kN·m",
      tolerance: 0.02,
      points: 1,
      source: "steel-design:steel-beam-ec3",
    },
    {
      id: "steel-design-calc-13",
      prompt:
        "The same UB 457×191×67 beam in A992 steel is checked to AISC 360 Ch. F: the unrestrained length L_b = 6,000 mm sits past L_r = 4,982.3 mm, so elastic lateral-torsional buckling (F2-3) gives a nominal flexural strength M_n = 262.9 kN·m, and the resistance factor is φ_b = 0.90. Calculate the design flexural strength φ_b·M_n in kN·m.",
      expected: 236.6,
      unit: "kN·m",
      tolerance: 0.02,
      points: 1,
      source: "steel-design:steel-beam-aisc",
    },
    {
      id: "steel-design-calc-14",
      prompt:
        "The same 200 × 12 mm S275 bar (p_y = 275 MPa) is checked to BS 5950-1 §4.6: with K_e = 1.2 the effective net area is A_e = 2,246.4 mm². Calculate the net-section tension capacity P_t,net = p_y·A_e in kN.",
      expected: 617.8,
      unit: "kN",
      tolerance: 0.02,
      points: 1,
      source: "steel-design:steel-tension-bs5950",
    },
    {
      id: "steel-design-calc-15",
      prompt:
        "The same 200 × 12 mm S275 bar (F_y = 275 MPa, gross area A_g = 2,400 mm²) is checked to AISC 360 Ch. D §D2: the resistance factor for tensile yielding is φ_t = 0.90. Calculate the tensile yielding strength φ_t·P_n = 0.90·F_y·A_g in kN.",
      expected: 594.0,
      unit: "kN",
      tolerance: 0.02,
      points: 1,
      source: "steel-design:steel-tension-aisc",
    },
    {
      id: "steel-design-calc-16",
      prompt:
        "The same four-bolt joint is checked to BS 5950-1 §6.3: each M20 grade 8.8 bolt shears at P_s = 91.9 kN and bears at P_bs = 110.4 kN, and the four bolts share the load equally. Calculate the connection resistance F_Rd = n·min(P_s, P_bs) in kN.",
      expected: 367.5,
      unit: "kN",
      tolerance: 0.02,
      points: 1,
      source: "steel-design:steel-connection-bs5950",
    },
    {
      id: "steel-design-calc-17",
      prompt:
        "The same four-bolt joint is checked to AISC 360 Ch. J (LRFD): each A325 bolt shears at φR_n,v = 87.7 kN and bears at φR_n,b = 185.8 kN, and the four bolts share the load equally. Calculate the connection resistance F_Rd = n·min(φR_n,v, φR_n,b) in kN.",
      expected: 350.6,
      unit: "kN",
      tolerance: 0.02,
      points: 1,
      source: "steel-design:steel-connection-aisc",
    },
  ],
  "rc-beam-shear": [
    {
      id: "rc-beam-shear-calc-1",
      prompt:
        "A 300 × 500 mm beam section (b_w = 300 mm, d = 450 mm, C30, link yield f_ywk = 500 MPa) must resist a design shear V_Ed = 400 kN to Eurocode 2 with α_cc = 0.85 (f_cd = 17 MPa). The strut steepens to θ = 23.59° (cot θ = 2.290) so the web-crushing limit just reaches V_Ed. Calculate the required link intensity A_sw/s in mm²/mm.",
      expected: 0.9921,
      unit: "mm²/mm",
      tolerance: 0.02,
      points: 1,
      source: "rc-beam-shear:rc-beam-shear",
    },
    {
      id: "rc-beam-shear-calc-2",
      prompt:
        "A 300 × 500 mm beam section (b_w = 300 mm, d = 450 mm, C30, α_cc = 0.85 so f_cd = 17 MPa) is checked to Eurocode 2 at the flattest permitted strut angle θ = 21.8° (cot θ = 2.5). Calculate the web-crushing limit V_Rd,max at that angle in kN.",
      expected: 376.06,
      unit: "kN",
      tolerance: 0.02,
      points: 1,
      source: "rc-beam-shear:rc-beam-shear",
    },
    {
      id: "rc-beam-shear-calc-3",
      prompt:
        "The same 300 × 500 mm C30 section is checked for shear to Eurocode 2 with links already provided: A_sw = 157 mm² at a spacing s = 200 mm (f_ywk = 500 MPa). The link resistance is V_Rd,s = 345.60 kN and the web-crushing limit is V_Rd,max = 376.04 kN. Calculate the shear resistance V_Rd = min(V_Rd,s, V_Rd,max) in kN.",
      expected: 345.6,
      unit: "kN",
      tolerance: 0.02,
      points: 1,
      source: "rc-beam-shear:rc-beam-shear-capacity",
    },
    {
      id: "rc-beam-shear-calc-4",
      prompt:
        "A 300 × 500 mm beam section (b_w = 300 mm, d = 450 mm, C30) is checked to Eurocode 2 for the concrete-alone shear resistance. The size-effect factor is k = 1.667, the longitudinal reinforcement ratio is ρ_l = 0.0109, C_Rd,c = 0.12 and there is no axial stress (σ_cp = 0). Calculate V_Rd,c = [C_Rd,c·k·(100·ρ_l·f_ck)^(1/3)]·b_w·d in kN.",
      expected: 86.31,
      unit: "kN",
      tolerance: 0.02,
      points: 1,
      source: "rc-beam-shear:rc-beam-shear",
    },
    {
      id: "rc-beam-shear-calc-5",
      prompt:
        "A 300 × 500 mm beam section (b_w = 300 mm, C30, link yield f_ywk = 500 MPa) is designed to Eurocode 2. Calculate the minimum link intensity (A_sw/s)_min = (0.08·√f_ck / f_ywk)·b_w in mm²/mm.",
      expected: 0.2629,
      unit: "mm²/mm",
      tolerance: 0.02,
      points: 1,
      source: "rc-beam-shear:rc-beam-shear",
    },
    {
      id: "rc-beam-shear-calc-6",
      prompt:
        "The same 300 × 500 mm section (b_w = 300 mm, d = 450 mm, f′_c = 30 MPa) is designed to ACI 318 (§22.5) for a design shear V_u = 400 kN, with λ = 1.0 for normal-weight concrete. Calculate the concrete shear contribution V_c = 0.17·λ·√f′_c·b_w·d in kN.",
      expected: 125.7,
      unit: "kN",
      tolerance: 0.02,
      points: 1,
      source: "rc-beam-shear:rc-beam-shear-aci",
    },
  ],
  "rc-column": [
    {
      id: "rc-column-calc-1",
      prompt:
        "A rectangular column section is 300 × 500 mm (A_g = 150 000 mm²) with total steel A_st = 2940 mm², concrete C30 and steel f_yk = 500 MPa, designed to Eurocode 2 with α_cc = 0.85 (f_cd = 17 MPa, f_yd = 434.783 MPa). Calculate the squash load N₀, the pure axial capacity with all concrete and steel in compression, in kN.",
      expected: 3778.3,
      unit: "kN",
      tolerance: 0.02,
      points: 1,
      source: "rc-column:rc-column",
    },
    {
      id: "rc-column-calc-2",
      prompt:
        "A rectangular column section is 300 × 500 mm with effective depth d = 450 mm, concrete C30 and steel f_yk = 500 MPa to Eurocode 2 (ε_cu = 0.0035, ε_y = 0.00217). Calculate the balanced-point neutral-axis depth c_bal = ε_cu / (ε_cu + ε_y) × d in mm.",
      expected: 277.59,
      unit: "mm",
      tolerance: 0.02,
      points: 1,
      source: "rc-column:rc-column",
    },
    {
      id: "rc-column-calc-3",
      prompt:
        "A rectangular column section is 300 × 500 mm with total steel A_st = 2940 mm², concrete C30 and steel f_yk = 500 MPa to Eurocode 2. With no axial load (N = 0), the neutral-axis depth is c = 76.16 mm. Calculate the pure-bending moment capacity M₀ in kN·m.",
      expected: 261.7,
      unit: "kN·m",
      tolerance: 0.02,
      points: 1,
      source: "rc-column:rc-column",
    },
    {
      id: "rc-column-calc-4",
      prompt:
        "A rectangular column section is 300 × 500 mm with total steel A_st = 2940 mm², concrete C30 and steel f_yk = 500 MPa to Eurocode 2 (f_yd = 434.783 MPa). With the concrete cracked out and all the steel yielding in tension, calculate the pure-tension capacity N_t = −f_yd·A_st in kN.",
      expected: -1278.3,
      unit: "kN",
      tolerance: 0.02,
      points: 1,
      source: "rc-column:rc-column",
    },
    {
      id: "rc-column-calc-5",
      prompt:
        "A rectangular column section is 300 × 500 mm with total steel A_st = 2940 mm², concrete C30 and steel f_yk = 500 MPa to Eurocode 2. At the factored axial load N_Ed = 1107.57 kN the section sits exactly on the balanced point and the moment capacity there is M_Rd = 408.04 kN·m. Calculate the load eccentricity e = M_Rd / N_Ed in mm.",
      expected: 368.4,
      unit: "mm",
      tolerance: 0.02,
      points: 1,
      source: "rc-column:rc-column",
    },
    {
      id: "rc-column-calc-6",
      prompt:
        "A 300 × 500 mm column to BS 8110-1 carries N_Ed = 981.69 kN with M_Edx = 200 kN·m and M_Edy = 100 kN·m. The Table 3.22 coefficient at N/(b·h·f_cu) = 0.218 is β = 0.748, and the effective depths are h' = 450 mm and b' = 250 mm. M_x/h' = 0.444 exceeds M_y/b' = 0.400, so the x-axis governs (eq 40). Calculate the equivalent uniaxial moment M_x' = M_x + β·(h'/b')·M_y in kN·m.",
      expected: 334.68,
      unit: "kN·m",
      tolerance: 0.02,
      points: 1,
      source: "rc-column:rc-column-biaxial",
    },
  ],
  "site-quantities": [
    {
      id: "site-quantities-calc-1",
      prompt:
        "Four Y16 bars are each 6000 mm long. The unit weight of a Y16 bar is 1.5802 kg/m. Calculate the total weight of the four bars in kg.",
      expected: 37.926,
      unit: "kg",
      tolerance: 0.02,
      points: 1,
      source: "site-quantities:bar-bending-schedule",
    },
    {
      id: "site-quantities-calc-2",
      prompt:
        "A bar schedule totals 62.499 kg net and a 5% wastage allowance is applied. Calculate the total weight to order in kg.",
      expected: 65.624,
      unit: "kg",
      tolerance: 0.02,
      points: 1,
      source: "site-quantities:bar-bending-schedule",
    },
    {
      id: "site-quantities-calc-3",
      prompt:
        "A concrete mix is specified at f′_c = 30 MPa with a standard deviation of 4 MPa from past results. Calculate the target mean strength f_cr in MPa.",
      expected: 35.87,
      unit: "MPa",
      tolerance: 0.02,
      points: 1,
      source: "site-quantities:concrete-mix-design",
    },
    {
      id: "site-quantities-calc-4",
      prompt:
        "A mix uses 185 kg/m³ of water at a water–cement ratio of 0.50. Calculate the cement content in kg/m³.",
      expected: 370.0,
      unit: "kg/m³",
      tolerance: 0.02,
      points: 1,
      source: "site-quantities:concrete-mix-design",
    },
    {
      id: "site-quantities-calc-5",
      prompt:
        "A 6 m simply supported beam under 10 kN/m deflects 8.438 mm at midspan. The deflection limit is span/250. Calculate the utilisation (deflection ÷ allowable).",
      expected: 0.352,
      unit: null,
      tolerance: 0.02,
      points: 1,
      source: "site-quantities:beam-deflection",
    },
    {
      id: "site-quantities-calc-6",
      prompt:
        "A cantilever 3 m long carries a 5 kN point load at its free end. E = 200000 MPa and I = 2×10⁸ mm⁴. Calculate the free-end deflection in mm (δ = PL³/3EI).",
      expected: 1.125,
      unit: "mm",
      tolerance: 0.02,
      points: 1,
      source: "site-quantities:beam-deflection",
    },
    {
      id: "site-quantities-calc-7",
      prompt:
        "Two cross-sections 50 m apart have cut areas of 12 m² and 18 m². Calculate the cut volume by the average-end-area rule in m³.",
      expected: 750.0,
      unit: "m³",
      tolerance: 0.02,
      points: 1,
      source: "site-quantities:earthwork-volumes",
    },
    {
      id: "site-quantities-calc-8",
      prompt:
        "Two cross-sections 50 m apart have cut areas of 12 m² and 18 m², with a mid-section cut area of 16 m². Calculate the cut volume by the prismoidal rule in m³.",
      expected: 783.33,
      unit: "m³",
      tolerance: 0.02,
      points: 1,
      source: "site-quantities:earthwork-volumes",
    },
    {
      id: "site-quantities-calc-9",
      prompt:
        "A segment gives 750.00 m³ of cut and 100.00 m³ of fill by the average-end-area rule. Calculate the net volume in m³ (positive = net cut).",
      expected: 650.0,
      unit: "m³",
      tolerance: 0.02,
      points: 1,
      source: "site-quantities:earthwork-volumes",
    },
  ],
  "structural-safety": [
    {
      id: "structural-safety-calc-1",
      prompt:
        "A building face 20 m wide and 10 m high sits in ASCE 7-16 exposure C with a basic wind speed V = 40 m/s. The velocity pressure at the roof is q_h = 0.834 kPa, the windward pressure is p_w = 0.718 kPa and the leeward pressure is p_l = −0.505 kPa (net pressures including internal pressure). Calculate the total wind force F_wind on the face in kN.",
      expected: 244.5,
      unit: "kN",
      tolerance: 0.02,
      points: 1,
      source: "structural-safety:wind-how-it-pushes",
    },
    {
      id: "structural-safety-calc-2",
      prompt:
        "The same building face (20 m × 10 m) is checked to BS EN 1991-1-4 with v_b = 25 m/s, terrain category II. The peak velocity pressure is q_p = 0.919 kPa, the windward net pressure is 1.011 kPa and the leeward net pressure is −0.643 kPa. Calculate the total wind force F_wind on the face in kN.",
      expected: 330.79,
      unit: "kN",
      tolerance: 0.02,
      points: 1,
      source: "structural-safety:wind-eurocode",
    },
    {
      id: "structural-safety-calc-3",
      prompt:
        "A 4-storey steel moment-frame building has S_s = 1.0g, S_1 = 0.4g, site class D, R = 8, I_e = 1.0 and effective seismic weight W = 5000 kN. The design spectral accelerations are S_DS = 0.7333g and S_D1 = 0.4267g, the period is T = 0.5285 s and the seismic response coefficient is C_s = 0.0917. Calculate the design base shear V = C_s·W in kN.",
      expected: 458.3,
      unit: "kN",
      tolerance: 0.02,
      points: 1,
      source: "structural-safety:earthquake-base-shear",
    },
    {
      id: "structural-safety-calc-4",
      prompt:
        "A 4-storey steel moment-frame building has base shear V = 458.3 kN and period T = 0.5285 s. The storeys each weigh 1250 kN at heights 3 m, 6 m, 9 m and 12 m. The distribution exponent is k = 1 + (T − 0.5)/2 ≈ 1.01, and the lateral force at each storey is F_x = V·(w_x·h_x^k)/Σ(w_i·h_i^k). Calculate the first-storey lateral force F_1 in kN.",
      expected: 45.2,
      unit: "kN",
      tolerance: 0.02,
      points: 1,
      source: "structural-safety:earthquake-base-shear",
    },
    {
      id: "structural-safety-calc-5",
      prompt:
        "A 4-storey concrete moment-frame building in ground type C (Type 1 spectrum) has a_g = 0.2g, behaviour factor q = 4, total mass m = 500 t and T_1 = 0.4836 s. The design spectral acceleration is S_d(T_1) = 0.1437g and λ = 0.85. Calculate the design base shear F_b = S_d(T_1)·m·λ in kN (g = 9.81 m/s²).",
      expected: 599.3,
      unit: "kN",
      tolerance: 0.02,
      points: 1,
      source: "structural-safety:earthquake-eurocode",
    },
    {
      id: "structural-safety-calc-6",
      prompt:
        "A UC 254×254×73 column (A_g = 9320 mm², r_x = 110.7 mm, r_y = 64.8 mm) has effective lengths L_ex = L_ey = 4000 mm and design strength p_y = 275 N/mm². The governing slenderness is λ = 61.73 about y–y (curve c) with compressive strength p_c = 197.8 N/mm². Calculate the compression resistance P_c = A_g·p_c in kN, and state whether an applied load of 1400 kN passes (utilisation 0.760).",
      expected: 1843.0,
      unit: "kN",
      tolerance: 0.02,
      points: 1,
      source: "structural-safety:steel-column-bs5950",
    },
  ],
};
