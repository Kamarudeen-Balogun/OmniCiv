import type { Course } from "./learn";
import type { PlotSpec } from "@/lib/compute/types";
import { COLUMN_BUCKLING_EC3_EXAMPLE } from "@/lib/compute/column-buckling-example";
import {
  STEEL_BEAM_AISC_EXAMPLE,
  STEEL_BEAM_EC3_EXAMPLE,
  STEEL_BEAM_EXAMPLE,
} from "@/lib/compute/steel-beam-example";
import {
  STEEL_CONNECTION_EXAMPLE,
  STEEL_TENSION_EXAMPLE,
} from "@/lib/compute/steel-design-examples";

/** Steel structures design (400 level, Structures & Concrete track).
 *
 *  Tension and compression members, beams, connections and frames to
 *  Eurocode 3 — the steel counterpart to the RC design courses. The
 *  tension and connection examples are hand-verified (no engine module
 *  covers them): every number was checked by hand against the stated
 *  inputs, and each example says so in its summary, assumptions and
 *  provenance. The compression lesson reuses the engine's own
 *  COLUMN_BUCKLING_EC3_EXAMPLE. The beams lesson designs the worked
 *  beam from the engine's own STEEL_BEAM_EXAMPLE (module
 *  struct.steel_beam, BS 5950 default, with EC3 and AISC variants of
 *  the same beam) — lateral-torsional buckling governs the utilisation,
 *  which is why the lesson teaches it first. Track-exam values in
 *  exam-questions-structures.ts come only from this course's worked
 *  examples, hand-verified ones included.
 */
export const STEEL_DESIGN_COURSE: Course = {
  id: "steel-design",
  title: "Steel structures design",
  level: "Advanced",
  domain: "Structural",
  curriculumLevel: 400,
  prerequisites: ["column-buckling", "beam-statics"],
  icon: "layers",
  summary:
    "Tension and compression members, beams, connections and frames to Eurocode 3 — the steel counterpart to the RC design courses.",
  outcomes: [
    "Size a tension member — gross section, net section, and which governs",
    "Find a column's EC3 design buckling resistance from the χ curve",
    "Check a bolted connection in shear and bearing, and find what governs the joint",
    "Check a steel beam in bending, shear and deflection — and say why lateral-torsional buckling governs it",
    "State when lateral-torsional buckling controls a beam",
  ],
  passPct: 70,
  status: "available",
  lessons: [
    {
      id: "steel-grades-sections",
      title: "Steel grades, sections and classification",
      minutes: 8,
      summary:
        "S275 and S355, UBs and UCs, and the four section classes — the vocabulary before the calculations.",
      objectives: [
        "Read a steel grade and a section designation",
        "Explain what section class 1–4 means for a design",
      ],
      blocks: [
        {
          kind: "prose",
          text: "Structural steel is named by its yield strength: **S275** yields at 275 MPa, **S355** at 355 MPa. The higher grade is not automatically better — it costs more, and where stiffness (not strength) governs, the two grades deflect identically, because both have E = 200 GPa. Sections are named by their shape and size: a **UB 457×191×67** is a universal beam 457 mm deep, 191 mm wide, 67 kg/m; a **UC** is a universal column, squarer and heavier per metre; an **RHS** is a rectangular hollow section, good in compression and torsion.",
        },
        {
          kind: "params",
          title: "Nomenclature",
          parameters: [
            { symbol: "f_y", name: "Yield strength (275 MPa for S275, 355 for S355)", role: "given", unit: "MPa" },
            { symbol: "f_u", name: "Ultimate tensile strength (430 MPa for S275, 510 for S355)", role: "given", unit: "MPa" },
            { symbol: "E", name: "Modulus of elasticity", role: "given", unit: "GPa" },
            { symbol: "\\gamma_{M0}", name: "Partial factor for cross-section resistance", role: "given", unit: "—" },
            { symbol: "\\gamma_{M1}", name: "Partial factor for member buckling", role: "given", unit: "—" },
            { symbol: "\\gamma_{M2}", name: "Partial factor for fracture / connections", role: "given", unit: "—" },
          ],
        },
        {
          kind: "prose",
          text: "Every section is classified **Class 1 to 4** by how slender its plates are (flange and web outstand over thickness, against ε = √(235/f_y)). Class 1 can form a plastic hinge and rotate — the section for plastic design. Class 2 can reach the plastic moment but not rotate much. Class 3 reaches yield at the outer fibre but not the full plastic moment. Class 4 buckles locally before it yields, and its resistance uses an effective (reduced) section. The class decides which formulas the rest of this course may use — a Class 4 section designed as Class 2 would be unsafe.",
        },
        {
          kind: "callout",
          tone: "note",
          title: "Grade is strength, not stiffness",
          text: "S355 is 29% stronger than S275 but exactly as stiff — both have E = 200 GPa. Where deflection or buckling governs, the higher grade buys nothing. Spend the grade where the stress governs, not where the movement does.",
        },
      ],
    },
    {
      id: "tension-members",
      title: "Tension members — the holes govern",
      minutes: 10,
      summary:
        "A tension member is checked twice: the gross section yielding, and the net section fracturing at the holes. The smaller governs.",
      objectives: [
        "Calculate gross and net areas",
        "Find the design tension resistance and state which check governs",
      ],
      blocks: [
        {
          kind: "prose",
          text: "A member in tension can fail in two ways: the whole section yielding (ductile, with warning), or the section fracturing at the bolt holes (sudden). EC3 checks both: the **plastic resistance** of the gross section, N_pl,Rd = A·f_y/γ_M0, and the **ultimate resistance** of the net section, N_u,Rd = 0.9·A_net·f_u/γ_M2. The design resistance is the smaller of the two. The 0.9 in the net-section formula accounts for the stress concentration at the holes — the material there never reaches its full ultimate strength evenly.",
        },
        {
          kind: "math",
          latex: "N_{pl,Rd} = \\frac{A\\,f_y}{\\gamma_{M0}}, \\qquad N_{u,Rd} = \\frac{0.9\\,A_{net}\\,f_u}{\\gamma_{M2}}, \\qquad N_{t,Rd} = \\min(N_{pl,Rd},\\,N_{u,Rd})",
          caption: "EC3 §6.2.3 — the tension resistance is the smaller of the two checks.",
        },
        {
          kind: "prose",
          text: "The worked bar is 200 × 12 mm in S275 with two 22 mm holes: gross area 2,400 mm², net area 1,872 mm². The plastic resistance is 660 kN, but the net section only reaches 579.6 kN — the holes govern, and the member's design resistance is 579.6 kN. Every hole drilled into a tension member costs capacity; the connection detail decides the member, not the other way round.",
        },
        {
          kind: "callout",
          tone: "warn",
          title: "Block shear — the third check",
          text: "Where a group of bolts can tear out a block of material — tension on one face, shear on two — EC3 also checks block shear tearing. This lesson's bar, with two holes in one line, is not block-shear critical, but a bolt group with several rows can be, and the check must not be forgotten.",
        },
        {
          kind: "worked",
          example: STEEL_TENSION_EXAMPLE,
          note: "Hand-verified — checked by hand against the stated inputs; not an engine run.",
        },
        {
          kind: "checkpoint",
          key: "tens-nu",
          type: "fill-value",
          exampleRef: "steel-tension",
          stepIndex: 3,
          prompt: "What is the ultimate (net-section) resistance of the bar, in kN?",
        },
        {
          kind: "checkpoint",
          key: "tens-nu-formula",
          type: "pick-formula",
          exampleRef: "steel-tension",
          stepIndex: 3,
          prompt: "Which formula gives the ultimate resistance of the net section?",
        },
      ],
    },
    {
      id: "compression-ec3",
      title: "Compression — the EC3 buckling curves",
      minutes: 10,
      summary:
        "Euler gives the ideal load; EC3 reduces it with the χ curve for real columns — imperfections, residual stress and the right buckling curve.",
      objectives: [
        "Find the non-dimensional slenderness λ̄ and the reduction factor χ",
        "Calculate the EC3 design buckling resistance N_b,Rd",
      ],
      blocks: [
        {
          kind: "prose",
          text: "Euler's critical load is for a perfect column. Real columns have initial bow, residual stresses from rolling and welding, and load eccentricity — so EC3 reduces the Euler load with the **buckling reduction factor χ**, read from a buckling curve. Five curves (a₀, a, b, c, d) cover different section shapes and axes; the worked column uses curve c (α = 0.49), the harshest of the common ones for a rolled section about its weak axis.",
        },
        {
          kind: "figure",
          title: "Buckling curve c — χ against λ̄",
          caption: "The worked column sits at λ̄ = 1.23, χ = 0.42 — the code keeps 42% of the squash load.",
          plot: COLUMN_BUCKLING_EC3_EXAMPLE.plot as PlotSpec,
        },
        {
          kind: "math",
          latex: "\\bar{\\lambda} = \\sqrt{\\frac{A\\,f_y}{N_{cr}}}, \\qquad \\Phi = \\tfrac12\\left[1 + \\alpha(\\bar{\\lambda} - 0.2) + \\bar{\\lambda}^2\\right], \\qquad \\chi = \\frac{1}{\\Phi + \\sqrt{\\Phi^2 - \\bar{\\lambda}^2}}",
          caption: "EC3 §6.3.1 — non-dimensional slenderness, imperfection factor, reduction factor.",
        },
        {
          kind: "prose",
          text: "The worked column — the same 100 × 100 mm, 3 m, pinned–pinned column from the strength-of-materials course — has λ̄ = 1.227 and χ = 0.4213 on curve c, giving N_b,Rd = 1,158.46 kN. Compare the three numbers: the squash load is 2,750 kN, the Euler load 1,827.7 kN, and the design resistance 1,158.46 kN. Each step down is a reality the theory leaves out: Euler removes the squash assumption, EC3 removes the perfection assumption. The column-buckling course's AISC variant gives a different number again — the same physics, a different code's safety format.",
        },
        {
          kind: "worked",
          example: COLUMN_BUCKLING_EC3_EXAMPLE,
          note: "Engine example — module struct.column_buckling v0.2.0, BS EN 1993-1-1 §6.3.1.",
        },
        {
          kind: "checkpoint",
          key: "ec3-nbrd",
          type: "fill-value",
          exampleRef: "steel-ec3",
          stepIndex: 9,
          prompt: "What is the design buckling resistance of the worked column, in kN?",
        },
        {
          kind: "checkpoint",
          key: "ec3-nbrd-formula",
          type: "pick-formula",
          exampleRef: "steel-ec3",
          stepIndex: 9,
          prompt: "Which formula gives the design buckling resistance?",
        },
      ],
    },
    {
      id: "connections",
      title: "Bolted connections — shear against bearing",
      minutes: 10,
      summary:
        "A bolt can shear; the plate can bear. Check both per bolt, multiply by the bolts, and compare with the member — the joint usually governs.",
      objectives: [
        "Calculate a bolt's shear and bearing resistance",
        "Find a bolt group's resistance and state what governs the joint",
      ],
      blocks: [
        {
          kind: "prose",
          text: "A bolted connection is checked bolt by bolt, and each bolt is checked twice: **shear** — the bolt shank cut across — and **bearing** — the plate crushing against the shank. Shear is F_v,Rd = α_v·f_ub·A_s/γ_M2 (α_v = 0.6 with threads in the shear plane, 0.5 for higher grades); bearing is F_b,Rd = k₁·α_b·f_u·d·t/γ_M2, growing with plate thickness and bolt diameter. The bolt's resistance is the smaller of the two, and the group's is n times that — assuming the load shares equally, which is true only for compact, well-fitted joints.",
        },
        {
          kind: "math",
          latex: "F_{v,Rd} = \\frac{\\alpha_v\\,f_{ub}\\,A_s}{\\gamma_{M2}}, \\qquad F_{b,Rd} = \\frac{k_1\\,\\alpha_b\\,f_u\\,d\\,t}{\\gamma_{M2}}",
          caption: "EC3 §3.6 — shear and bearing per bolt.",
        },
        {
          kind: "prose",
          text: "The worked joint has four M20 grade 8.8 bolts in single shear on the same 200 × 12 mm bar: each bolt resists 94.1 kN in shear against 206.4 kN in bearing, so the group gives 376.3 kN. The member could carry 579.6 kN — but the joint fails first, at 376.3 kN. To use the member fully would take more bolts, or double shear. The lesson of both this and the tension lesson is the same: in steel, the connection usually decides the design, and the member is checked last.",
        },
        {
          kind: "worked",
          example: STEEL_CONNECTION_EXAMPLE,
          note: "Hand-verified — checked by hand against the stated inputs; not an engine run.",
        },
        {
          kind: "checkpoint",
          key: "conn-fv",
          type: "fill-value",
          exampleRef: "steel-connection",
          stepIndex: 0,
          prompt: "What is the shear resistance of one M20 grade 8.8 bolt, in kN?",
        },
        {
          kind: "checkpoint",
          key: "conn-fv-formula",
          type: "pick-formula",
          exampleRef: "steel-connection",
          stepIndex: 0,
          prompt: "Which formula gives a bolt's shear resistance?",
        },
      ],
    },
    {
      id: "beams-ltb",
      title: "Beams — bending, buckling, shear and deflection",
      minutes: 12,
      summary:
        "A steel beam is checked four ways — classification, moment, shear, deflection — and on a long unrestrained span a fifth check, lateral-torsional buckling, usually governs. The worked beam shows it: 0.807 against buckling, 0.334 against bending.",
      objectives: [
        "Classify a section and state which modulus its moment capacity uses",
        "Find a beam's design moment, shear, moment capacity and shear capacity",
        "Explain lateral-torsional buckling and why it governs the worked beam",
        "Check deflection against the span limit, and compare the same beam across BS 5950, EC3 and AISC",
      ],
      blocks: [
        {
          kind: "prose",
          text: "A beam is checked four ways. **Classification** decides which modulus the moment capacity may use. **Moment** compares the design moment with the cross-section resistance. **Shear** compares the design shear with the web's resistance — and if the shear is high, it eats into the moment capacity. **Deflection** checks the service-load sag against the span limit. On a long unrestrained span a fifth check joins them: **lateral-torsional buckling** (LTB), where the compression flange buckles sideways and twists the section before the cross-section can reach its full moment. The worked beam is a UB 457×191×67 in S275, simply supported over 6 m, carrying w_Ed = 30 kN/m (total, including its own weight) and w_SLS = 20 kN/m at service — checked to BS 5950 first, then to EC3 and AISC.",
        },
        {
          kind: "math",
          latex: "M_{Ed} = \\frac{w\\,L^{2}}{8}, \\qquad V_{Ed} = \\frac{w\\,L}{2}, \\qquad M_c = p_y\\,S \\ \\text{(BS 5950)}, \\qquad M_{c,Rd} = \\frac{W_{pl}\\,f_y}{\\gamma_{M0}} \\ \\text{(EC3)}",
          caption: "Demand on a simply-supported beam under UDL, and the cross-section moment resistance in two codes.",
        },
        {
          kind: "prose",
          text: "The section is **Class 1** under BS 5950 Table 11: the flange b/T = 7.14 against a Class 1 limit of 9, and the web d/t = 47.95 against 80 — so the full plastic modulus S_x = 1,471 cm³ may be used. The demands are M_Ed = 30 × 6²/8 = 135.0 kN·m and V_Ed = 30 × 6/2 = 90.0 kN. Before any resistance is checked, the beam is also sized: it needs S_req = 490,909 mm³ of plastic modulus and I_req = 98.78 × 10⁶ mm⁴ of stiffness for the deflection limit — but a section picked from those two numbers must still be re-run in check mode, because neither includes lateral-torsional buckling.",
        },
        {
          kind: "prose",
          text: "The moment capacity is M_c = p_y·S = 275 × 1,471 cm³ = 404.5 kN·m (capped at 1.2·p_y·Z = 427.7 kN·m, which does not bind). The shear capacity is P_v = 0.6·p_y·A_v = 0.6 × 275 × 3,854 mm² = 635.9 kN — and the shear is **low**: V_Ed = 90.0 kN is below 0.6·P_v = 381.5 kN, so no moment reduction applies. On cross-section checks alone the beam looks comfortable: flexure utilisation 0.334, shear 0.142. The buckling check tells a different story.",
        },
        {
          kind: "worked",
          example: STEEL_BEAM_EXAMPLE,
          note: "Engine example — module struct.steel_beam v0.1.0, BS 5950-1:2000 §4.2/§4.3.6.",
        },
        {
          kind: "prose",
          text: "Lateral-torsional buckling governs because the unrestrained length is the full 6 m span. The BS 5950 Annex B.2.1 Perry–Robertson route gives λ = 145.63, λ_LT = 112.7 and a bending strength p_b = 105.2 MPa, so M_b = 154.8 kN·m — and with the Table 18 moment-gradient factor m_LT = 0.925, the resistance is M_b/m_LT = 167.3 kN·m, less than half the cross-section capacity of 404.5 kN·m. The utilisation against buckling is 0.807, against 0.334 for bending, 0.142 for shear and 0.336 for deflection. What prevents LTB is **restraint**: a floor slab connected to the top flange, bracing, or fly bracing to the compression flange all stop the sideways movement, and a restrained beam reaches its full M_c. The same logic carries into frames: a frame's beams and columns interact, and the frame buckling check (the subject of the indeterminate-structures course's stiffness method) is the system version of this member check.",
        },
        {
          kind: "prose",
          text: "Deflection is the quiet check: δ = 5.604 mm against L/360 = 16.67 mm, utilisation 0.336 — it passes with room here, but on a longer span, or with a brittle finish, it is the check that sizes the beam. Note the limit is a project input: BS 5950 Table 8 suggests L/360 for beams carrying plaster or a brittle finish and L/200 otherwise, while EC3 §7.2 and AISC Chapter L leave the limit to the National Annex or building code. A beam that passes strength and fails serviceability is still a failed beam — it just fails visibly, with cracked finishes and bouncing floors, instead of suddenly.",
        },
        {
          kind: "callout",
          tone: "warn",
          title: "What this beam check covers — and what it does not",
          text: "The engine checks a hot-rolled I-section under a uniformly distributed vertical load, with the section properties typed in from the published tables — there is no section database, and the design load already includes the beam's self-weight. Connections, combined axial load and bending, torsion, web openings, cold-formed sections and fire are all out of scope: this lesson sizes and checks the beam itself, not the joint that holds it up or the fire that might weaken it.",
        },
        {
          kind: "prose",
          text: "The same beam to the other two codes keeps the same demands — the load and the span do not change — but the resistances move. To **EC3**, the bending resistance is the same 404.5 kN·m (W_pl·f_y/γ_M0 with γ_M0 = 1.0), the shear resistance is 649.9 kN, and the buckling resistance is 194.5 kN·m: the SN003a elastic critical moment M_cr = 194.5 kN·m with λ_LT = 1.4422 on UK National Annex curve c gives χ_LT,mod = 0.48079, capped at 1/λ_LT² — so M_b,Rd equals M_cr here, and the utilisation is 0.694. To **AISC 360**, the steel is A992 at F_y = 345 MPa rather than S275, the section is compact in flange and web, and the 6 m unrestrained length sits past L_r = 4,982.3 mm in elastic LTB (F2-3): with C_b = 1.136 and F_cr = 202.8 MPa, M_n = 262.9 kN·m and φ_b·M_n = 236.6 kN·m, the shear strength is 718.0 kN, and the utilisation is 0.571. The lesson is in the comparison: the demands and the deflection are nearly code-independent, while the buckling resistance — 167.3, 194.5, 236.6 kN·m — is where the codes' safety formats differ, and buckling still sets the answer in each.",
        },
        {
          kind: "worked",
          example: STEEL_BEAM_EC3_EXAMPLE,
          note: "Engine example — module struct.steel_beam v0.1.0, EC3 (BS EN 1993-1-1 §6.3.2.3, UK NA). Same beam as the BS 5950 example.",
        },
        {
          kind: "worked",
          example: STEEL_BEAM_AISC_EXAMPLE,
          note: "Engine example — module struct.steel_beam v0.1.0, AISC 360 Ch. F/G. Same beam as the BS 5950 example, in A992 steel (F_y = 345 MPa).",
        },
        {
          kind: "checkpoint",
          key: "beam-med",
          type: "fill-value",
          exampleRef: "steel-beam",
          stepIndex: 0,
          prompt: "What is the design moment of the worked beam, in kN·m?",
        },
        {
          kind: "checkpoint",
          key: "beam-mc",
          type: "fill-value",
          exampleRef: "steel-beam",
          stepIndex: 5,
          prompt: "What is the moment capacity of the worked beam, in kN·m?",
        },
        {
          kind: "checkpoint",
          key: "beam-mc-formula",
          type: "pick-formula",
          exampleRef: "steel-beam",
          stepIndex: 5,
          prompt: "Which formula gives the moment capacity?",
        },
        {
          kind: "checkpoint",
          key: "beam-ltb",
          type: "fill-value",
          exampleRef: "steel-beam",
          stepIndex: 6,
          prompt: "What is the lateral-torsional buckling resistance of the worked beam, in kN·m?",
        },
        {
          kind: "checkpoint",
          key: "beam-ltb-formula",
          type: "pick-formula",
          exampleRef: "steel-beam",
          stepIndex: 6,
          prompt: "Which formula gives the lateral-torsional buckling resistance?",
        },
        {
          kind: "checkpoint",
          key: "beam-shear",
          type: "fill-value",
          exampleRef: "steel-beam",
          stepIndex: 4,
          prompt: "What is the shear capacity of the worked beam, in kN?",
        },
        {
          kind: "checkpoint",
          key: "beam-defl",
          type: "fill-value",
          exampleRef: "steel-beam",
          stepIndex: 7,
          prompt: "What is the deflection of the worked beam, in mm?",
        },
        {
          kind: "checkpoint",
          key: "beam-util",
          type: "fill-value",
          exampleRef: "steel-beam",
          stepIndex: 8,
          prompt: "What is the governing utilisation of the worked beam? Give it as a plain number.",
        },
        {
          kind: "checkpoint",
          key: "beam-ec3-ltb",
          type: "fill-value",
          exampleRef: "steel-beam-ec3",
          stepIndex: 6,
          prompt: "To EC3, what is the lateral-torsional buckling resistance of the same beam, in kN·m?",
        },
        {
          kind: "checkpoint",
          key: "beam-aisc-ltb",
          type: "fill-value",
          exampleRef: "steel-beam-aisc",
          stepIndex: 5,
          prompt: "To AISC 360, what is the design flexural resistance (φ_b·M_n) of the same beam, in kN·m?",
        },
      ],
    },
  ],
  quiz: [
    {
      id: "steel-grade-meaning",
      topic: "steel-grades-sections",
      core: true,
      prompt: "S355 steel, compared with S275, is:",
      choices: [
        "Stronger and stiffer",
        "Stronger (355 vs 275 MPa yield) but exactly as stiff — both have E = 200 GPa",
        "Stiffer but no stronger",
        "Weaker and less stiff",
      ],
      answer: 1,
      points: 20,
      explanation: "Grade is strength, not stiffness. Where deflection or buckling governs, S355 buys nothing over S275.",
    },
    {
      id: "steel-section-class",
      topic: "steel-grades-sections",
      prompt: "A Class 1 section, compared with a Class 3 section, can:",
      choices: [
        "Reach yield at the outer fibre only",
        "Form a plastic hinge and rotate — it can be used in plastic design",
        "Only be used in tension",
        "Never buckle locally",
      ],
      answer: 1,
      points: 20,
      explanation: "Class 1 sections are stocky enough to hinge and rotate; Class 3 reaches yield but not the plastic moment.",
    },
    {
      id: "steel-ub-reading",
      topic: "steel-grades-sections",
      prompt: "A UB 457×191×67 is:",
      choices: [
        "A universal beam, 457 mm deep, 191 mm wide, 67 kg/m",
        "A universal column, 457 mm deep, 67 mm wide",
        "A 457 kg beam, 191 mm long",
        "A hollow section, 457 × 191 mm, 67 mm thick",
      ],
      answer: 0,
      points: 20,
      explanation: "UB = universal beam; depth × width × mass per metre.",
    },
    {
      id: "steel-tension-governs",
      topic: "tension-members",
      core: true,
      prompt: "A tension member's design resistance is:",
      choices: [
        "Always the plastic resistance of the gross section",
        "Always the ultimate resistance of the net section",
        "The smaller of the plastic (gross) and ultimate (net-section) resistances",
        "The larger of the two",
      ],
      answer: 2,
      points: 20,
      explanation: "EC3 §6.2.3: N_t,Rd = min(N_pl,Rd, N_u,Rd) — the worked bar's holes govern at 579.6 kN.",
    },
    {
      id: "steel-net-area",
      topic: "tension-members",
      prompt: "The net area of a tension member is the gross area:",
      choices: [
        "Plus the area of the bolt holes",
        "Minus the area removed by the bolt holes at the critical section",
        "Times the number of bolts",
        "Divided by the partial factor",
      ],
      answer: 1,
      points: 20,
      explanation: "A_net = (b − n·d₀)·t — the worked bar loses 2 × 22 mm of width to its holes.",
    },
    {
      id: "steel-09-factor",
      topic: "tension-members",
      prompt: "The 0.9 in N_u,Rd = 0.9·A_net·f_u/γ_M2 accounts for:",
      choices: [
        "The bolt holes being drilled, not punched",
        "Stress concentration at the holes — the net section never reaches its full ultimate strength evenly",
        "The weight of the bolts",
        "Corrosion allowance",
      ],
      answer: 1,
      points: 20,
      explanation: "The holes concentrate stress, so the net section fails before the gross section yields everywhere.",
    },
    {
      id: "steel-chi-meaning",
      topic: "compression-ec3",
      core: true,
      prompt: "The EC3 reduction factor χ is:",
      choices: [
        "The ratio of the design buckling resistance to the squash load — 1.0 for a perfect column, less for a real one",
        "The slenderness ratio",
        "The partial factor for buckling",
        "The Euler load divided by the yield load",
      ],
      answer: 0,
      points: 20,
      explanation: "χ = N_b,Rd/(A·f_y): the worked column's 0.4213 keeps 42% of its 2,750 kN squash load.",
    },
    {
      id: "steel-buckling-curves",
      topic: "compression-ec3",
      prompt: "EC3 has five buckling curves (a₀, a, b, c, d) because:",
      choices: [
        "Different steel grades need different curves",
        "Different section shapes, axes and manufacturing routes have different imperfections and residual stresses",
        "Each curve is for a different country",
        "Longer columns need harsher curves",
      ],
      answer: 1,
      points: 20,
      explanation: "Imperfections depend on the section and how it was made — a rolled I-beam about its weak axis (curve c here) is worse than a hollow section.",
    },
    {
      id: "steel-lambda-bar",
      topic: "compression-ec3",
      prompt: "The non-dimensional slenderness λ̄ = 1.227 for the worked column means:",
      choices: [
        "The column is stocky — squash governs",
        "The column is slender — its Euler load is below its squash load, and buckling governs",
        "The column cannot buckle",
        "The column is exactly at the Euler limit",
      ],
      answer: 1,
      points: 20,
      explanation: "λ̄ > 1 means N_cr < A·f_y: Euler governs over squash, and χ = 0.42 applies.",
    },
    {
      id: "steel-bolt-checks",
      topic: "connections",
      core: true,
      prompt: "Each bolt in a connection must be checked for:",
      choices: [
        "Shear only",
        "Bearing only",
        "Both shear (the shank cutting) and bearing (the plate crushing against the shank)",
        "Tension only",
      ],
      answer: 2,
      points: 20,
      explanation: "Shear 94.1 kN and bearing 206.4 kN per bolt in the worked joint — shear governs.",
    },
    {
      id: "steel-double-shear",
      topic: "connections",
      prompt: "Putting a bolt in double shear (two shear planes) instead of single shear:",
      choices: [
        "Halves its shear resistance",
        "Doubles its shear resistance",
        "Does not change it",
        "Doubles its bearing resistance instead",
      ],
      answer: 1,
      points: 20,
      explanation: "Two planes carry the load — F_v,Rd doubles. It is the cheapest way to raise a bolt group's capacity.",
    },
    {
      id: "steel-connection-governs",
      topic: "connections",
      prompt: "The worked joint's four bolts give 376.3 kN while the member resists 579.6 kN. What follows?",
      choices: [
        "The member governs — the joint is over-designed",
        "The connection governs the joint: it fails at 376.3 kN, and more bolts or double shear would be needed to use the member",
        "Both fail together at 579.6 kN",
        "The bolts must be larger",
      ],
      answer: 1,
      points: 20,
      explanation: "The joint is the weakest link. The member's extra capacity cannot be used until the connection catches up.",
    },
    {
      id: "steel-ltb-restraint",
      topic: "beams-ltb",
      prompt: "Lateral-torsional buckling of a beam is prevented by:",
      choices: [
        "Using a higher steel grade",
        "Restraining the compression flange — a floor slab, bracing or fly bracing",
        "Making the beam longer",
        "Painting the beam",
      ],
      answer: 1,
      points: 20,
      explanation: "Restraint stops the flange moving sideways. Grade does not help — LTB is a stability failure, not a strength one.",
    },
    {
      id: "steel-mcrd",
      topic: "beams-ltb",
      prompt: "A beam's cross-section bending resistance is M_c,Rd = W·f_y/γ_M0, where W is:",
      choices: [
        "Always the plastic section modulus",
        "The plastic modulus for Class 1–2, the elastic modulus for Class 3, an effective modulus for Class 4",
        "The second moment of area",
        "The web area",
      ],
      answer: 1,
      points: 20,
      explanation: "Which W depends on the section class — the class decides which formulas may be used.",
    },
    {
      id: "steel-beam-ltb-governs",
      topic: "beams-ltb",
      core: true,
      prompt: "The worked beam's utilisations are 0.334 (bending), 0.807 (lateral-torsional buckling), 0.142 (shear) and 0.336 (deflection). Which check governs the design?",
      choices: [
        "Bending — the cross-section moment capacity",
        "Lateral-torsional buckling — the unrestrained 6 m span buckles before the section can reach its moment capacity",
        "Shear — the web is the weakest part",
        "Deflection — the beam sags too far",
      ],
      answer: 1,
      points: 20,
      explanation: "LTB governs at 0.807: M_b,Rd = 167.3 kN·m against a demand of 135.0 kN·m, less than half the 404.5 kN·m cross-section capacity.",
    },
    {
      id: "steel-beam-mc",
      topic: "beams-ltb",
      prompt: "The worked beam's moment capacity is 404.5 kN·m against a design moment of 135.0 kN·m. Its flexure utilisation is:",
      choices: ["0.142", "0.334", "0.807", "2.996"],
      answer: 1,
      points: 20,
      explanation: "135.0 ÷ 404.5 = 0.334 — the cross-section is comfortable; it is the buckling check that is tight.",
    },
    {
      id: "steel-beam-shear-low",
      topic: "beams-ltb",
      prompt: "The worked beam has V_Ed = 90.0 kN against a shear capacity of 635.9 kN. What follows?",
      choices: [
        "High shear — the moment capacity must be reduced",
        "Low shear — V_Ed is below 0.6·P_v = 381.5 kN, so no moment reduction applies",
        "The beam fails in shear",
        "The web needs stiffeners",
      ],
      answer: 1,
      points: 20,
      explanation: "90.0 kN is well below 0.6 × 635.9 = 381.5 kN, so the full moment capacity stands.",
    },
    {
      id: "steel-beam-deflection",
      topic: "beams-ltb",
      prompt: "The worked beam deflects 5.604 mm under the service load, against a limit of L/360 = 16.67 mm. What follows?",
      choices: [
        "It fails — the deflection exceeds the limit",
        "It passes with utilisation 0.336 — but on a longer span, deflection is the check that sizes the beam",
        "Deflection is not checked for steel beams",
        "The limit should be L/200, so it fails",
      ],
      answer: 1,
      points: 20,
      explanation: "5.604 ÷ 16.67 = 0.336. The limit is a project input — L/360 here for a beam carrying a brittle finish.",
    },
    {
      id: "steel-beam-class",
      topic: "beams-ltb",
      prompt: "The worked UB 457×191×67 is Class 1 because:",
      choices: [
        "Its flange b/T = 7.14 is below the Class 1 limit of 9, and its web d/t = 47.95 is below 80",
        "It is made of S275 steel",
        "It is 6 m long",
        "Its deflection is small",
      ],
      answer: 0,
      points: 20,
      explanation: "Class comes from plate slenderness, not grade or length — so the full plastic modulus S_x = 1,471 cm³ may be used.",
    },
    {
      id: "steel-beam-codes",
      topic: "beams-ltb",
      prompt: "The same beam's buckling resistance is 167.3 kN·m to BS 5950, 194.5 kN·m to EC3 and 236.6 kN·m to AISC 360. What does the comparison show?",
      choices: [
        "The beam changes size between codes",
        "The demands are the same in all three — the codes' safety formats for buckling differ, and buckling still sets the answer in each",
        "AISC is wrong — the three codes must agree",
        "The load is different in each code",
      ],
      answer: 1,
      points: 20,
      explanation: "Same beam, same 135.0 kN·m demand; utilisations 0.807 / 0.694 / 0.571. The buckling curve is where the codes differ.",
    },
    {
      id: "order-steel-beam",
      kind: "order-steps",
      topic: "beams-ltb",
      core: true,
      prompt:
        "Checking a steel beam follows a fixed sequence. Put these steps in the order they are done — first step at the top.",
      steps: STEEL_BEAM_EXAMPLE.steps.map((s) => ({ label: s.label })),
      points: 20,
      explanation:
        "Demands and sizing first, then classification, shear and moment capacity, then lateral-torsional buckling, deflection, and the governing utilisation last.",
    },
    {
      id: "order-steel-ec3",
      kind: "order-steps",
      topic: "compression-ec3",
      core: true,
      prompt:
        "Finding the EC3 design buckling resistance follows a fixed sequence. Put these steps in the order they are done — first step at the top.",
      steps: COLUMN_BUCKLING_EC3_EXAMPLE.steps.map((s) => ({ label: s.label })),
      points: 20,
      explanation:
        "Effective length and slenderness first, then the Euler load, then the non-dimensional slenderness, the imperfection factor and χ, and finally the design resistance.",
    },
    {
      id: "graph-ec3-curve",
      kind: "read-graph",
      topic: "compression-ec3",
      prompt:
        "Read the EC3 buckling curve (curve c) of the worked column: at a non-dimensional slenderness λ̄ of about 1.23, what is the reduction factor χ? Give your answer as a decimal (within 5%).",
      plot: COLUMN_BUCKLING_EC3_EXAMPLE.plot as PlotSpec,
      expected: 0.42,
      unit: "",
      tolerance: 0.05,
      points: 20,
      explanation:
        "The marker sits at λ̄ = 1.23, χ = 0.42 — the code keeps 42% of the squash load for this column.",
    },
  ],
};
