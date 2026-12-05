import type { Course } from "./learn";
import { WIND_LOAD_EXAMPLE, WIND_LOAD_EC1_EXAMPLE } from "@/lib/compute/wind-load-example";
import {
  SEISMIC_BASE_SHEAR_EXAMPLE,
  SEISMIC_BASE_SHEAR_EC8_EXAMPLE,
} from "@/lib/compute/seismic-base-shear-example";
import { STEEL_COLUMN_EXAMPLE } from "@/lib/compute/steel-column-example";

/** Structural safety: wind, earthquakes and steel columns (400 level,
 *  Structures track).
 *
 *  The loads a building must stand up to, and the column that carries
 *  them down. Wind load (module struct.wind_load) runs the same face
 *  through ASCE 7-16 and BS EN 1991-1-4 so the two codes can be compared
 *  side by side; seismic base shear (module struct.seismic_base_shear)
 *  runs the same 4-storey building through ASCE 7-10 and BS EN 1998-1
 *  the same way — both by the equivalent-static method only, with the
 *  method's scope limits stated where it refuses. The steel column
 *  lesson (module struct.steel_column) is the BS 5950-1:2000 route:
 *  the Perry–Robertson strut formula about both axes plus the Table 11
 *  section classification. The EC3 / AISC axial resistances already
 *  live under Column buckling (struct.column_buckling) — a column is
 *  checked to one code at a time, and the two must not be mixed.
 *  Track-exam values in exam-questions-structures.ts come from this
 *  course's worked examples (see the wiring spec).
 *  Checkpoints sit at the end of each lesson's blocks array (after the
 *  worked block), against the safety-* example refs in
 *  CheckpointExampleRef (learn.ts) / exampleByRef (checkpoints.ts).
 */
export const STRUCTURAL_SAFETY_COURSE: Course = {
  id: "structural-safety",
  title: "Structural safety: wind, earthquakes & steel columns",
  level: "Advanced",
  domain: "Structures",
  curriculumLevel: 400,
  prerequisites: ["beam-statics", "column-buckling", "steel-design"],
  icon: "shield",
  summary:
    "Wind pressure and total wind force on a building face, seismic base shear by the equivalent-static method, and axial compression resistance of a steel column — each run through two codes so the methods can be compared.",
  outcomes: [
    "Work out the velocity pressure at roof height from the wind speed, exposure and height, and turn it into windward and leeward pressures",
    "Find the total wind force on a building face, and say why the internal pressure is taken at its worst on each face",
    "Build the design spectrum from mapped accelerations and a site class, and find the seismic response coefficient with all its bounds",
    "Find the seismic base shear by the equivalent-static method and distribute it over the storeys — and say when the method does not apply",
    "Find the compression resistance of a steel column to BS 5950-1 from the strut curves about both axes, and classify the section to Table 11",
    "Compare the ASCE and Eurocode answers for the same building, and say where the difference comes from",
  ],
  passPct: 70,
  status: "available",
  lessons: [
    {
      id: "wind-how-it-pushes",
      title: "Wind — from wind speed to a force on the face",
      minutes: 10,
      summary:
        "Wind grows with height and with open ground. The velocity pressure at roof height, the push on the windward wall and the pull on the leeward wall, and the total force the frame must resist.",
      objectives: [
        "Find the velocity pressure exposure coefficient K_z from the exposure and the height",
        "Work out the velocity pressure q_h and the windward and leeward pressures",
        "Find the total wind force on a face, and explain the internal-pressure signs",
      ],
      blocks: [
        {
          kind: "prose",
          text: "Wind is the only load that grows with height while you watch: the air moves faster the higher you go, and faster still over open ground than through a built-up area. The code turns a single wind speed into a pressure in three steps. First the **exposure**: open country (exposure C) lets the wind through at nearly full speed, while suburbs and trees (exposure B) slow it down — at 10 m the exposure coefficient K_z is 1.001 in exposure C but only about 0.72 in exposure B. Then the **velocity pressure** q_h, which goes with the square of the wind speed — double the speed and the pressure quadruples. Then the **pressure coefficients**: the windward wall is pushed (+0.8) and the leeward wall is pulled (−0.5), and the frame feels the sum of the two.",
        },
        {
          kind: "math",
          latex: "K_z = 2.01\\left(\\frac{z}{z_g}\\right)^{2/\\alpha}, \\qquad q_h = 0.613\\,K_z\\,K_{zt}\\,K_d\\,K_e\\,V^2, \\qquad p = q_h\\,G\\,C_p - q_h\\,(GC_{pi})",
          caption: "Exposure coefficient, velocity pressure (ASCE 7-16 §26.10.2) and design pressure (§27.3.1).",
        },
        {
          kind: "prose",
          text: "The worked face is 20 m wide and 10 m high in a 40 m/s wind, exposure C, on flat ground at sea level. The exposure coefficient is K_z = 1.001, so the velocity pressure at roof height is q_h = 0.613·1.001·1.0·0.85·1.0·40² = 0.834 kPa. With the gust factor G = 0.85 the external pressures are 0.567 kPa pushing the windward wall and −0.355 kPa pulling the leeward wall. The internal pressure is then taken at its worst on each face — suction (−0.18) adding to the windward push, pressure (+0.18) adding to the leeward pull — giving net pressures of 0.718 kPa and −0.505 kPa. The total force is F_w = (0.718 − (−0.505))·200 = 244.5 kN. The leeward suction pulls almost as hard as the windward pressure pushes: ignore it and you lose 40% of the force.",
        },
        {
          kind: "callout",
          tone: "warn",
          title: "One code edition at a time",
          text: "This lesson uses ASCE 7-16, where the directionality factor K_d sits inside q_z. ASCE 7-22 moved K_d into the pressure equation instead — a 7-22 pressure must not apply K_d twice. The engine refuses a building taller than the gradient height z_g (274.32 m in exposure C), and it covers walls only: roof pressures, side-wall zones and local cladding pressures need the full code procedure.",
        },
        {
          kind: "worked",
          example: WIND_LOAD_EXAMPLE,
          note: "Engine example — module struct.wind_load, ASCE 7-16 Ch. 27. The worked face for this lesson.",
        },
        {
          kind: "callout",
          tone: "note",
          title: "Floors and clamps, stated",
          text: "K_z floors at z_min (4.57 m, exposure C) and c_pe clamps outside h/d 0.25–5.0 — the steps now say when the floor or clamp bites and when it doesn't (ASCE F = 244.5 kN, EC F = 330.79 kN on the worked faces).",
        },
        {
          kind: "checkpoint",
          key: "safety-wind-qh",
          type: "fill-value",
          exampleRef: "safety-wind-asce",
          stepIndex: 2,
          prompt: "What is the velocity pressure at roof height, in kPa?",
        },
        {
          kind: "checkpoint",
          key: "safety-wind-force",
          type: "pick-formula",
          exampleRef: "safety-wind-asce",
          stepIndex: 5,
          prompt: "Which formula gives the total wind force on the face?",
        },
      ],
    },
    {
      id: "wind-eurocode",
      title: "Wind the Eurocode way — roughness, turbulence, peak pressure",
      minutes: 10,
      summary:
        "The same face to BS EN 1991-1-4: the terrain builds the mean wind up with height, the turbulence turns it into a peak gust pressure, and Table 7.1 gives the wall coefficients.",
      objectives: [
        "Work out the roughness factor and the mean wind velocity from the terrain category",
        "Find the peak velocity pressure q_p from the turbulence intensity",
        "Compare the Eurocode and ASCE answers for the same face, and say where they differ",
      ],
      blocks: [
        {
          kind: "prose",
          text: "The Eurocode tells the same story in different words. Instead of an exposure coefficient it has a **terrain category** — five of them, from open sea (0) to city centre (IV) — each with a roughness length z_0 and a minimum height z_min. The roughness factor c_r(z) = k_r·ln(z/z_0) grows the mean wind with height: on terrain II (low vegetation, z_0 = 0.05 m) at 10 m it is 1.0067, so a 25 m/s basic wind becomes a 25.167 m/s mean wind. Then the **turbulence intensity** I_v = 0.1887 turns the mean wind into a gust: the peak velocity pressure is q_p = (1 + 7·I_v)·½·ρ·v_m² = 0.919 kPa, which is 2.352 times the basic velocity pressure q_b = 0.391 kPa.",
        },
        {
          kind: "math",
          latex: "c_r(z) = k_r\\,\\ln\\!\\left(\\frac{z}{z_0}\\right), \\qquad I_v(z) = \\frac{1}{\\ln(z/z_0)}, \\qquad q_p(z) = \\left[1 + 7\\,I_v(z)\\right]\\tfrac{1}{2}\\rho\\,v_m(z)^2, \\qquad w_e = q_p\\,c_{pe}",
          caption: "Roughness, turbulence, peak velocity pressure and external pressure (EN 1991-1-4 §§4.3–4.5, 5.2).",
        },
        {
          kind: "prose",
          text: "The wall coefficients come from Table 7.1: at h/d = 1 the windward wall (zone D) takes c_pe = +0.8 and the leeward wall (zone E) takes −0.5 — the same pair as ASCE, for the same reason. The external pressures are 0.735 kPa and −0.459 kPa; with the governing internal pressures (c_pi = −0.3 windward, +0.2 leeward) the net pressures are 1.011 kPa and −0.643 kPa, and the total force is 330.79 kN. That is larger than the ASCE answer (244.5 kN) — but the two runs do not start from the same wind: the ASCE basic speed is a 3-second gust of 40 m/s, the Eurocode basic velocity is a 10-minute mean of 25 m/s, and the Eurocode peak factor (1 + 7·I_v) builds the gust back in. Compare the method, not just the number — and check the National Annex, because the UK annex uses a different method for q_p.",
        },
        {
          kind: "worked",
          example: WIND_LOAD_EC1_EXAMPLE,
          note: "Engine example — module struct.wind_load, BS EN 1991-1-4:2005. The same face as the ASCE lesson, so the two codes can be compared side by side.",
        },
        {
          kind: "checkpoint",
          key: "safety-wind-qp",
          type: "fill-value",
          exampleRef: "safety-wind-ec",
          stepIndex: 4,
          prompt: "What is the peak velocity pressure q_p, in kPa?",
        },
        {
          kind: "checkpoint",
          key: "safety-wind-cpe",
          type: "pick-formula",
          exampleRef: "safety-wind-ec",
          stepIndex: 5,
          prompt: "Which formula gives the external pressure on a wall?",
        },
      ],
    },
    {
      id: "earthquake-base-shear",
      title: "Earthquakes — one static push instead of the shaking",
      minutes: 12,
      summary:
        "The equivalent lateral force method: the mapped ground motion becomes a design spectrum, the response coefficient is checked against all its bounds, and the base shear is distributed up the height.",
      objectives: [
        "Build S_DS and S_D1 from the mapped accelerations and the site class",
        "Estimate the period from the frame type and find C_s with its upper and lower bounds",
        "Find the base shear V and distribute it over the storeys",
      ],
      blocks: [
        {
          kind: "prose",
          text: "An earthquake shakes the ground, and the building answers by swinging at its own natural period. The equivalent lateral force method sidesteps the full dynamics with a deliberately simple idea: replace the shaking with one static sideways push, sized so its total equals what the building's first vibration mode would demand. The size of that push comes from the ground motion where the building stands — the mapped accelerations S_s = 1.0g and S_1 = 0.4g — amplified by the soil under it. On stiff soil (site class D) the site coefficients are F_a = 1.10 and F_v = 1.60, giving design values S_DS = 0.7333g and S_D1 = 0.4267g: the soft ground shakes harder than the rock would.",
        },
        {
          kind: "math",
          latex: "S_{DS} = \\tfrac{2}{3}F_a S_s, \\qquad T_a = C_t\\,h_n^x, \\qquad C_s = \\frac{S_{DS}}{R/I_e} \\le \\frac{S_{D1}}{T\\,(R/I_e)}, \\qquad V = C_s\\,W",
          caption: "Design spectrum, approximate period, response coefficient with its upper bound, and base shear (ASCE 7-10 §12.8).",
        },
        {
          kind: "prose",
          text: "The building is a special steel moment frame, 12 m tall, so its period is estimated as T_a = 0.0724·12^0.8 = 0.5285 s. The response coefficient is C_s = S_DS/(R/I_e) = 0.7333/8 = 0.0917 — the frame's ductility (R = 8) divides the elastic demand by eight, because a frame that can yield safely needs less strength than one that must stay elastic. The upper bound S_D1/(T·(R/I_e)) = 0.1009 does not govern here, and neither does the lower bound max(0.044·S_DS·I_e, 0.01) = 0.0323. The base shear is V = 0.0917·5,000 = 458.3 kN, and the storey forces — 45.2, 91.2, 137.6 and 184.3 kN from the ground floor to the roof — grow with height, because the higher floors swing further. The top storey alone takes 40% of the push.",
        },
        {
          kind: "callout",
          tone: "warn",
          title: "When this method does not apply",
          text: "The equivalent-static method is for regular buildings with a short enough period. The engine refuses an irregular building, a site class F (which needs a site-specific study), a site class E at S_s ≥ 1.0, and — on the Eurocode side — a period beyond min(4·T_C, 2.0 s) or a special ground type. In each case the answer is a modal response spectrum analysis, not a bigger static push. The site coefficients here are the ASCE 7-10 table values — ASCE 7-16/22 revised F_a and F_v, so confirm which edition governs the project.",
        },
        {
          kind: "worked",
          example: SEISMIC_BASE_SHEAR_EXAMPLE,
          note: "Engine example — module struct.seismic_base_shear, ASCE 7-10 Ch. 12. The worked building for this lesson.",
        },
        {
          kind: "callout",
          tone: "warn",
          title: "The caps the codes put on the period",
          text: "ASCE 7 §12.8.2 caps a supplied period at C_u·T_a — the engine applies the cap whenever the height h_n is given (C_u from Table 12.8-1, the next higher tabulated S_D1 row), and says so when h_n is missing and the cap cannot be checked. The EC8 T_1 formula is scoped to buildings up to 40 m and that scope is still not enforced by the engine (audit G3) — the period step says so on every run. EC8 worked case: F_b = 599.3 kN, S_d floor 0.04 g does not bite.",
        },
        {
          kind: "checkpoint",
          key: "safety-seis-v",
          type: "fill-value",
          exampleRef: "safety-seis-asce",
          stepIndex: 4,
          prompt: "What is the seismic base shear V, in kN?",
        },
        {
          kind: "checkpoint",
          key: "safety-seis-cs",
          type: "pick-formula",
          exampleRef: "safety-seis-asce",
          stepIndex: 3,
          prompt: "Which formula gives the seismic response coefficient C_s?",
        },
      ],
    },
    {
      id: "earthquake-eurocode",
      title: "Earthquakes the Eurocode way — the design spectrum",
      minutes: 10,
      summary:
        "The same building to BS EN 1998-1: the ground type shapes the spectrum, the period lands on its flat top, and the behaviour factor and the λ correction set the base shear.",
      objectives: [
        "Read the Type 1 spectrum parameters for a ground type from Table 3.2",
        "Find S_d(T_1) on the right branch of the design spectrum",
        "Find F_b with the λ correction, and distribute it over the storeys",
      ],
      blocks: [
        {
          kind: "prose",
          text: "Eurocode 8 draws the earthquake as a spectrum: a curve of acceleration against period. The ground type shapes it — on ground type C the soil factor is S = 1.15 and the flat top of the spectrum runs from T_B = 0.20 s to T_C = 0.60 s. The building's period is estimated as T_1 = 0.075·12^(3/4) = 0.4836 s, which lands on that flat top, so the design spectral acceleration is S_d = a_g·S·2.5/q = 0.2·1.15·2.5/4 = 0.1437g. The behaviour factor q = 4.0 divides the elastic demand by four — the same job the response modification factor R does in ASCE — and the lower bound β·a_g = 0.04g does not govern.",
        },
        {
          kind: "math",
          latex: "T_1 = C_t\\,H^{3/4}, \\qquad S_d = a_g\\,S\\,\\frac{2.5}{q}\\ \\ (T_B \\le T_1 \\le T_C), \\qquad F_b = S_d(T_1)\\,m\\,\\lambda",
          caption: "Period, design spectrum on the plateau branch, and base shear (EN 1998-1 §§3.2.2.5, 4.3.3.2.2).",
        },
        {
          kind: "prose",
          text: "The correction factor λ = 0.85 applies here, because T_1 = 0.4836 s is below 2·T_C = 1.2 s and the building has more than two storeys — a multi-storey building does not all move with the first mode, so the first-mode mass is only 85% of the total. The base shear is F_b = 0.1437·9.81·500·0.85 = 599.3 kN, distributed by height and mass as 59.9, 119.9, 179.8 and 239.7 kN. It is larger than the ASCE answer (458.3 kN) for the same building, because the two codes start from different ground motions (a_g = 0.2g against S_s = 1.0g / S_1 = 0.4g) and different ductility assumptions (q = 4.0 against R = 8) — again, compare the method, not just the number. And the method's range is strict: T_1 must not exceed min(4·T_C, 2.0 s), or the lateral force method does not apply at all.",
        },
        {
          kind: "worked",
          example: SEISMIC_BASE_SHEAR_EC8_EXAMPLE,
          note: "Engine example — module struct.seismic_base_shear, BS EN 1998-1:2004. The same building as the ASCE lesson, so the two codes can be compared side by side.",
        },
        {
          kind: "checkpoint",
          key: "safety-seis-fb",
          type: "fill-value",
          exampleRef: "safety-seis-ec8",
          stepIndex: 4,
          prompt: "What is the seismic base shear F_b, in kN?",
        },
        {
          kind: "checkpoint",
          key: "safety-seis-sd",
          type: "pick-formula",
          exampleRef: "safety-seis-ec8",
          stepIndex: 2,
          prompt: "Which formula gives the design spectral acceleration S_d(T_1)?",
        },
      ],
    },
    {
      id: "steel-column-bs5950",
      title: "Steel columns to BS 5950 — strut curves and classification",
      minutes: 12,
      summary:
        "The axial compression resistance of a steel column to BS 5950-1:2000: the Perry–Robertson strut formula about both axes, the governing axis, and the Table 11 section classification that decides whether the resistance applies at all.",
      objectives: [
        "Work out the slenderness and the Perry factor about each axis",
        "Find the compressive strength p_c from the strut formula and the resistance P_c = A_g·p_c",
        "Classify the flange and the web to Table 11, and say what a slender section needs instead",
      ],
      blocks: [
        {
          kind: "prose",
          text: "A column does not fail by squashing — it fails by buckling sideways, and it buckles about its weaker axis first. The BS 5950 answer runs the same Perry–Robertson strut formula about both axes and takes the smaller strength. The formula corrects the Euler stress for the imperfections a real column carries: the Perry factor η = a·(λ − λ_0)/1000 grows with slenderness, and the Robertson constant a depends on the strut curve — 2.0, 3.5, 5.5 or 8.0 for curves a, b, c, d. A rolled H-section takes curve b about its major axis and curve c about its minor axis (Table 23), because the residual stresses from rolling hurt the minor axis more.",
        },
        {
          kind: "math",
          latex: "\\lambda_0 = 0.2\\sqrt{\\frac{\\pi^2 E}{p_y}}, \\qquad \\eta = \\frac{a(\\lambda-\\lambda_0)}{1000}, \\qquad p_E = \\frac{\\pi^2 E}{\\lambda^2}, \\qquad p_c = \\frac{p_E\\,p_y}{\\Phi + \\sqrt{\\Phi^2 - p_E p_y}}, \\qquad P_c = A_g\\,p_c",
          caption: "Limiting slenderness, Perry factor, Euler stress, strut strength and resistance (BS 5950-1 Annex C, §4.7.4).",
        },
        {
          kind: "prose",
          text: "The worked column is a UC 254×254×73 in S275, 4,000 mm effective length about both axes. About the major axis λ_x = 36.13, curve b gives η = 0.0664 and p_c = 254.7 MPa; about the minor axis λ_y = 61.73, curve c gives η = 0.2452 and p_c = 197.8 MPa. The minor axis governs — as it usually does — and the resistance is P_c = 9,320·197.8/1000 = 1,843.0 kN. The 1,400 kN load uses 76% of it. Before any of that is trusted, the section is classified: the flange outstand b/T = 8.64 sits inside the 9ε plastic limit, and the web d/t = 23.29 sits inside the 80ε plastic limit, so the section is plastic and the full resistance applies. A slender flange would refuse the run — a slender section needs an effective area (§3.6), which is a different calculation.",
        },
        {
          kind: "callout",
          tone: "warn",
          title: "Withdrawn, but still working",
          text: "BS 5950-1:2000 is withdrawn — BS EN 1993-1-1 superseded it — but it is still the working code in parts of Nigerian practice, which is why it is taught here alongside the EC3 and AISC column resistances (which already live under Column buckling). Check a column to one code at a time, and never mix the codes on the same column. What this lesson does not cover: combined axial load and bending, lateral-torsional buckling, and the rolled-section catalogue — the full member design stays a planned method.",
        },
        {
          kind: "worked",
          example: STEEL_COLUMN_EXAMPLE,
          note: "Engine example — module struct.steel_column, BS 5950-1:2000 §4.7 / Annex C. The worked column for this lesson.",
        },
        {
          kind: "callout",
          tone: "note",
          title: "Short enough that η = 0 — and which axis governs",
          text: "The Perry factor only exists above the limiting slenderness: when λ ≤ λ₀ = 17.15 the step states η = 0 instead of printing the formula with a negative result. And the governing axis is a comparison, not a guess — here p_c,y = 197.8 MPa < p_c,x = 254.7 MPa, so the y–y axis governs the resistance. The classification is stated the same way: the flange at b/T = 8.64 sits below the 9.00 class-1 limit, so it is plastic (class 1).",
        },
        {
          kind: "checkpoint",
          key: "safety-steel-pc",
          type: "fill-value",
          exampleRef: "safety-steel",
          stepIndex: 6,
          prompt: "What is the compression resistance P_c, in kN?",
        },
        {
          kind: "checkpoint",
          key: "safety-steel-pcy",
          type: "pick-formula",
          exampleRef: "safety-steel",
          stepIndex: 5,
          prompt: "Which formula gives the compressive strength about the y–y axis?",
        },
      ],
    },
  ],
  quiz: [
    {
      id: "safety-wind-kz",
      topic: "wind-how-it-pushes",
      prompt: "A 10 m building in exposure C has K_z = 1.001. The same building in exposure B (suburban) would have K_z of about:",
      choices: ["1.40", "1.00", "0.72", "0.50"],
      answer: 2,
      points: 20,
      explanation: "Shelter slows the wind: at 10 m, K_z is about 0.72 in exposure B against 1.001 in exposure C — the suburban building sees roughly a quarter less pressure.",
    },
    {
      id: "safety-wind-square",
      topic: "wind-how-it-pushes",
      prompt: "The basic wind speed doubles from 20 m/s to 40 m/s. The velocity pressure:",
      choices: ["Doubles", "Quadruples — it goes with V²", "Halves", "Stays the same — only the height matters"],
      answer: 1,
      points: 20,
      core: true,
      explanation: "q_h = 0.613·K_z·K_zt·K_d·K_e·V² — the speed is squared, so doubling it quadruples the pressure.",
    },
    {
      id: "safety-wind-leeward",
      topic: "wind-how-it-pushes",
      prompt: "In the worked ASCE face the net windward pressure is 0.718 kPa and the net leeward pressure is −0.505 kPa. The leeward suction matters because:",
      choices: [
        "It cancels the windward pressure",
        "It pulls the face the same way the wind pushes it — the total force is the sum of the two, 244.5 kN",
        "It only affects the roof",
        "It is an internal pressure, so the frame never feels it",
      ],
      answer: 1,
      points: 20,
      core: true,
      explanation: "F_w = (0.718 − (−0.505))·200 = 244.5 kN. Ignore the suction and you lose 40% of the force — the external-only force is just 184.4 kN.",
    },
    {
      id: "safety-wind-gcpi",
      topic: "wind-how-it-pushes",
      prompt: "Why does the windward face use GC_pi = −0.18 while the leeward face uses +0.18?",
      choices: [
        "The two faces have different wind speeds",
        "Each face is checked with the internal pressure that governs that face — suction adds to the push, pressure adds to the pull",
        "The code made a mistake in the table",
        "The leeward face is always open to the air",
      ],
      answer: 1,
      points: 20,
      explanation: "The pressure equation is applied surface by surface, each with its worst internal pressure. It is conservative against the single internal pressure a real building has at any one instant.",
    },
    {
      id: "safety-wind-ec-qp",
      topic: "wind-eurocode",
      prompt: "In the worked Eurocode face (v_b = 25 m/s, terrain II, z = 10 m) the peak velocity pressure is 0.919 kPa and the basic velocity pressure is 0.391 kPa. The ratio q_p/q_b = 2.352 comes from:",
      choices: [
        "The gust factor G = 0.85",
        "The roughness and turbulence with height — c_e = (1 + 7·I_v)·c_r²",
        "The pressure coefficients c_pe",
        "The building slenderness h/d",
      ],
      answer: 1,
      points: 20,
      core: true,
      explanation: "q_p = (1 + 7·I_v)·½·ρ·v_m² and q_b = ½·ρ·v_b², so q_p/q_b = (1 + 7·0.1887)·1.0067² = 2.352 — the terrain builds the mean wind up and the turbulence turns it into a gust.",
    },
    {
      id: "safety-wind-cpe",
      topic: "wind-eurocode",
      prompt: "At h/d = 1 the Eurocode wall coefficients are c_pe,D = +0.8 (windward) and c_pe,E = −0.5 (leeward). At h/d = 5 the leeward coefficient becomes:",
      choices: ["−0.3", "−0.5", "−0.7", "+0.8"],
      answer: 2,
      points: 20,
      explanation: "Table 7.1: the leeward suction deepens as the building gets more slender — −0.3 at h/d ≤ 0.25, −0.5 at h/d = 1, −0.7 at h/d = 5.",
    },
    {
      id: "safety-seis-cs",
      topic: "earthquake-base-shear",
      prompt: "In the worked ASCE building C_s = 0.0917. The upper bound is 0.1009 and the lower bound is 0.0323. C_s is governed by:",
      choices: [
        "The upper bound — the period is too long",
        "The lower bound — the building is too heavy",
        "Neither bound: S_DS/(R/I_e) = 0.7333/8 = 0.0917 sits between them",
        "The 0.5·S_1/(R/I_e) floor, because S_1 ≥ 0.6g",
      ],
      answer: 2,
      points: 20,
      core: true,
      explanation: "0.0917 sits between the upper bound 0.1009 and the lower bound 0.0323, so neither governs. S_1 = 0.4g is below 0.6g, so the extra floor does not apply.",
    },
    {
      id: "safety-seis-dist",
      topic: "earthquake-base-shear",
      prompt: "The worked ASCE building's storey forces are 45.2, 91.2, 137.6 and 184.3 kN from the ground floor to the roof. The top storey takes the most because:",
      choices: [
        "It is the heaviest storey",
        "The distribution weights each storey by w·h^k — height matters, so the higher floors attract more force",
        "The roof has no walls",
        "The base shear is applied at the roof only",
      ],
      answer: 1,
      points: 20,
      explanation: "F_x = V·(w_x·h_x^k)/(Σ w_i·h_i^k) with k = 1.014: equal weights, but the 12 m storey is four times as high as the 3 m one, so it takes 40% of the base shear.",
    },
    {
      id: "safety-seis-scope",
      topic: "earthquake-base-shear",
      prompt: "A building is irregular in elevation. The equivalent-static method:",
      choices: [
        "Still applies — just use a bigger R",
        "Still applies — just use a smaller q",
        "Does not apply — the engine refuses it and a modal response spectrum analysis is required",
        "Still applies if the building is under 12 m",
      ],
      answer: 2,
      points: 20,
      explanation: "The method is for regular buildings only. An irregular building — soft storey, setback, mass or stiffness jump — needs a modal response spectrum analysis.",
    },
    {
      id: "safety-seis-lambda",
      topic: "earthquake-eurocode",
      prompt: "In the worked Eurocode building λ = 0.85. The correction applies because:",
      choices: [
        "The building has more than two storeys and T_1 = 0.4836 s is below 2·T_C = 1.2 s",
        "The ground type is C",
        "The behaviour factor q is 4.0",
        "The building is in a high-seismicity zone",
      ],
      answer: 0,
      points: 20,
      core: true,
      explanation: "λ = 0.85 where T_1 ≤ 2·T_C and the building has more than two storeys — a multi-storey building does not all move with the first mode. With two storeys λ would be 1.0 and F_b would rise to 705.1 kN.",
    },
    {
      id: "safety-steel-governs",
      topic: "steel-column-bs5950",
      prompt: "The worked column has p_c = 254.7 MPa about the x–x axis and 197.8 MPa about the y–y axis. The resistance P_c = 1,843.0 kN is governed by:",
      choices: [
        "The x–x axis — the stronger axis always governs",
        "The y–y axis — the weaker axis governs, because the column buckles about it first",
        "The average of the two axes",
        "The flange classification, not either axis",
      ],
      answer: 1,
      points: 20,
      core: true,
      explanation: "The column buckles about its weaker axis first: P_c = 9,320·197.8/1000 = 1,843.0 kN from the y–y strength. The x–x strength would have allowed 2,374 kN.",
    },
    {
      id: "safety-steel-class",
      topic: "steel-column-bs5950",
      prompt: "The worked column's flange has b/T = 8.64 against rolled limits 9ε / 10ε / 15ε (ε = 1.0). The flange is:",
      choices: [
        "Slender — the resistance does not apply",
        "Semi-compact (class 3)",
        "Compact (class 2)",
        "Plastic (class 1) — 8.64 sits inside the 9ε limit, so the full resistance applies",
      ],
      answer: 3,
      points: 20,
      explanation: "8.64 ≤ 9ε, so the flange is plastic (class 1). A slender flange (b/T above 15ε) would refuse the run — it needs an effective area under §3.6.",
    },
    {
      id: "safety-wind-total",
      topic: "wind-how-it-pushes",
      core: true,
      prompt:
        "The worked ASCE face has net windward pressure 0.718 kPa and net leeward pressure −0.505 kPa over a 200 m² face. What is the total wind force on the frame?",
      choices: ["244.5 kN", "143.6 kN", "101 kN", "489 kN"],
      answer: 0,
      points: 20,
      explanation:
        "Total = (0.718 + 0.505)×200 = 244.6 kN — the leeward suction pulls the same way the windward push pushes, so the two add, they never cancel.",
    },
    {
      id: "safety-wind-qp-num",
      topic: "wind-eurocode",
      prompt:
        "The basic wind speed is v_b = 25 m/s and air density ρ = 1.25 kg/m³. What is the basic velocity pressure q_b?",
      choices: ["0.391 kPa", "0.781 kPa", "0.195 kPa", "0.625 kPa"],
      answer: 0,
      points: 20,
      explanation:
        "q_b = ½·ρ·v_b² = 0.5×1.25×625 = 391 Pa = 0.391 kPa — the pressure the terrain and turbulence then build into the peak q_p = 0.919 kPa.",
    },
    {
      id: "safety-seis-base",
      topic: "earthquake-base-shear",
      prompt:
        "The worked ASCE building's storey forces are 45.2, 91.2, 137.6 and 184.3 kN from the ground floor to the roof. What is the base shear V?",
      choices: ["458.3 kN", "184.3 kN", "229.2 kN", "916.6 kN"],
      answer: 0,
      points: 20,
      explanation:
        "V = 45.2 + 91.2 + 137.6 + 184.3 = 458.3 kN — the base shear is the sum of the storey forces, and the distribution hands it back up the height.",
    },
    {
      id: "safety-steel-pc",
      topic: "steel-column-bs5950",
      core: true,
      prompt:
        "The worked column's governing compressive strength is p_c = 197.8 MPa (y–y axis) on a section of 9,318 mm². What is its resistance P_c?",
      choices: ["1,843 kN", "2,373 kN", "1,184 kN", "3,686 kN"],
      answer: 0,
      points: 20,
      explanation:
        "P_c = p_c·A_g = 197.8×9,318 = 1,843 kN — the y–y axis governs because its p_c (197.8) is lower than the x–x value (254.7).",
    },
    {
      id: "safety-seis-cs-num",
      topic: "earthquake-base-shear",
      core: true,
      prompt:
        "An ASCE building has S_DS = 0.7333g, R = 8 and I_e = 1. What is the seismic response coefficient C_s?",
      choices: ["0.0917", "0.1009", "0.7333", "0.0323"],
      answer: 0,
      points: 20,
      explanation:
        "C_s = S_DS/(R/I_e) = 0.7333/8 = 0.0917 — between the worked building's bounds (0.0323 to 0.1009), so neither bound governs.",
    },
  ],
};
