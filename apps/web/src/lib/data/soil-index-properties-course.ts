import type { Course } from "./learn";
import type { PlotSpec } from "@/lib/compute/types";
import { ATTERBERG_EXAMPLE } from "@/lib/compute/atterberg-example";
import { PARTICLE_SIZE_EXAMPLE } from "@/lib/compute/particle-size-example";
import { COMPACTION_EXAMPLE } from "@/lib/compute/compaction-example";
import { SOIL_PHASE_EXAMPLE } from "@/lib/compute/soil-index-examples";

/** Soil index properties & classification (300 level, Geotechnical track).
 *
 *  Atterberg limits, particle-size grading, compaction and classification
 *  — what the soil is before you test its strength. The phase-relationship
 *  example is the engine's own output (module geotech.phase_relationships,
 *  Das — Geotechnical Engineering). The Atterberg, grading and compaction
 *  lessons reuse the engine's own ATTERBERG_EXAMPLE, PARTICLE_SIZE_EXAMPLE
 *  and COMPACTION_EXAMPLE. Track-exam values in
 *  exam-questions-geotechnical.ts come only from this course's worked
 *  examples.
 */
export const SOIL_INDEX_PROPERTIES_COURSE: Course = {
  id: "soil-index-properties",
  title: "Soil index properties & classification",
  level: "Intermediate",
  domain: "Geotechnical",
  curriculumLevel: 300,
  prerequisites: [],
  icon: "beaker",
  summary:
    "Atterberg limits, particle-size grading, compaction and classification — what the soil is before you test its strength.",
  outcomes: [
    "Work out porosity, saturation and unit weights from the phase diagram",
    "Find the liquid limit, plastic limit and plasticity index, and read the plasticity chart",
    "Read a grading curve — D10, D30, D60, Cu and Cc — and say whether a soil is well graded",
    "Find the optimum moisture content and maximum dry density from a Proctor curve",
  ],
  passPct: 70,
  status: "available",
  lessons: [
    {
      id: "phase-relationships",
      title: "The soil as three phases",
      minutes: 9,
      summary:
        "Soil is solids, water and air — and four ratios (w, e, n, Sr) describe the whole mixture.",
      objectives: [
        "Define water content, void ratio, porosity and degree of saturation",
        "Calculate unit weights from the phase diagram",
      ],
      blocks: [
        {
          kind: "prose",
          text: "A soil is not a solid block — it is a three-phase mixture: mineral solids, water and air. Everything about its behaviour starts from how much of each there is. **Water content** w is the mass of water over the mass of solids. **Void ratio** e is the volume of voids over the volume of solids. **Porosity** n is the volume of voids over the total volume. **Degree of saturation** S_r is the volume of water over the volume of voids. Four ratios, one diagram — and they are linked: n = e/(1+e), and S_r = w·G_s/e.",
        },
        {
          kind: "params",
          title: "Nomenclature",
          parameters: [
            { symbol: "w", name: "Water content (mass of water / mass of solids)", role: "given", unit: "%" },
            { symbol: "e", name: "Void ratio (volume of voids / volume of solids)", role: "given", unit: "—" },
            { symbol: "n", name: "Porosity (volume of voids / total volume)", role: "derived", unit: "%" },
            { symbol: "S_r", name: "Degree of saturation (volume of water / volume of voids)", role: "derived", unit: "%" },
            { symbol: "G_s", name: "Specific gravity of the solids", role: "given", unit: "—" },
            { symbol: "\\gamma_d", name: "Dry unit weight", role: "derived", unit: "kN/m³" },
          ],
        },
        {
          kind: "math",
          latex: "n = \\frac{e}{1+e}, \\qquad S_r = \\frac{w\\,G_s}{e}, \\qquad \\gamma_d = \\frac{G_s\\,\\gamma_w}{1+e}",
          caption: "The phase relationships — everything follows from e, w and G_s.",
        },
        {
          kind: "prose",
          text: "The worked soil has e = 0.85, w = 30% and G_s = 2.70: nearly half its volume is voids (n = 45.9%), and 95.3% of those voids hold water — nearly saturated, with a little air left. Its dry unit weight is 14.32 kN/m³ and its bulk unit weight 18.61 kN/m³. Two numbers to keep straight: the dry unit weight is what compaction maximises, and the bulk unit weight is what overburden stress uses — a soil's weight in the ground includes its water.",
        },
        {
          kind: "callout",
          tone: "note",
          title: "Saturation has a ceiling",
          text: "S_r cannot exceed 100% — the voids cannot hold more water than their own volume. If a calculation gives S_r above 100%, the inputs are wrong: usually the void ratio or the specific gravity. It is a free sanity check on every phase calculation.",
        },
        {
          kind: "worked",
          example: SOIL_PHASE_EXAMPLE,
          note: "Engine example — module geotech.phase_relationships, Das — Geotechnical Engineering.",
        },
        {
          kind: "checkpoint",
          key: "phase-sr",
          type: "fill-value",
          exampleRef: "soil-phase",
          stepIndex: 1,
          prompt: "What is the degree of saturation of the worked soil, in %?",
        },
        {
          kind: "checkpoint",
          key: "phase-gammad",
          type: "pick-formula",
          exampleRef: "soil-phase",
          stepIndex: 2,
          prompt: "Which formula gives the dry unit weight?",
        },
      ],
    },
    {
      id: "atterberg-limits",
      title: "Atterberg limits — liquid, plastic, and the plasticity chart",
      minutes: 10,
      summary:
        "How wet a clay must be to flow, how dry to crumble — LL, PL, PI and the Casagrande chart.",
      objectives: [
        "Find the liquid limit, plastic limit and plasticity index",
        "Read the plasticity chart and classify the soil",
      ],
      blocks: [
        {
          kind: "prose",
          text: "A clay changes character with water: dry it crumbles, wet it flows, and between the two it can be rolled and moulded. The **liquid limit** LL is the water content at which the soil starts to flow like a liquid — found with the Casagrande cup, as the water content at 25 blows. The **plastic limit** PL is the water content at which it starts to crumble when rolled into a 3 mm thread. Between them lies the plastic range, and its width is the **plasticity index**, PI = LL − PL.",
        },
        {
          kind: "figure",
          title: "Casagrande plasticity chart",
          caption: "LL 36.9%, PI 14.9% — the worked soil plots as CL, a lean clay of low plasticity.",
          plot: ATTERBERG_EXAMPLE.plot as PlotSpec,
        },
        {
          kind: "math",
          latex: "I_P = w_L - w_P, \\qquad I_L = \\frac{w - w_P}{I_P}",
          caption: "Plasticity index, and the liquidity index — where the natural water content sits in the plastic range.",
        },
        {
          kind: "prose",
          text: "The worked soil has LL = 36.9% and PL = 22.0%, so PI = 14.9% — a low-plasticity clay. On the **Casagrande plasticity chart** it plots as CL: lean clay. The **liquidity index** LI = (w − PL)/PI tells where the natural water content sits in the plastic range: at w = 30%, LI = 0.54 — past the middle, soft but still plastic. LI below 0 means the soil is drier than its plastic limit (brittle); above 1 means wetter than its liquid limit (it flows).",
        },
        {
          kind: "callout",
          tone: "warn",
          title: "PI measures the clay, not the soil",
          text: "The plasticity index belongs to the fine fraction — the clay minerals. A sand with a little clay can show a low PI while behaving mostly like sand. Classification always pairs the limits with the grading: this lesson's limits, the next lesson's sieve curve.",
        },
        {
          kind: "worked",
          example: ATTERBERG_EXAMPLE,
          note: "Engine example — module soil.atterberg, BS 1377-2:1990 cl. 4 & 5.",
        },
        {
          kind: "callout",
          tone: "define",
          title: "The 4–7% band decides CL-ML",
          text: "Above the A-line is not enough: I_P = 4.95% sits in the 4–7% band, so the soil is CL-ML, transitional. Below 4% it is ML whatever the A-line says (I_P = 2.35%, above the A-line, still ML).",
        },
        {
          kind: "checkpoint",
          key: "att-pi",
          type: "fill-value",
          exampleRef: "soil-atterberg",
          stepIndex: 5,
          prompt: "What is the plasticity index of the worked soil, in %?",
        },
        {
          kind: "checkpoint",
          key: "att-pi-formula",
          type: "pick-formula",
          exampleRef: "soil-atterberg",
          stepIndex: 5,
          prompt: "Which formula gives the plasticity index?",
        },
      ],
    },
    {
      id: "particle-size",
      title: "Particle-size distribution — the grading curve",
      minutes: 10,
      summary:
        "Shake the soil through sieves, plot what passes each one, and read D10, D30, D60, Cu and Cc off the curve.",
      objectives: [
        "Build a grading curve from sieve data",
        "Calculate Cu and Cc and judge whether a soil is well graded",
      ],
      blocks: [
        {
          kind: "prose",
          text: "Shake a dry soil through a stack of sieves and weigh what stays on each one: the result is the **grading curve**, percent passing against particle size on a log scale. Three sizes are read off it: **D10**, the size 10% of the soil is finer than (the effective size); **D30**; and **D60**. From them come two numbers that summarise the whole curve: the **uniformity coefficient** Cu = D60/D10, and the **coefficient of curvature** Cc = D30²/(D10·D60).",
        },
        {
          kind: "figure",
          title: "Grading curve",
          caption: "D10 = 0.15 mm, D30 = 0.6 mm, D60 = 2.0 mm — Cu = 13.33, Cc = 1.2.",
          plot: PARTICLE_SIZE_EXAMPLE.plot as PlotSpec,
        },
        {
          kind: "math",
          latex: "C_u = \\frac{D_{60}}{D_{10}}, \\qquad C_c = \\frac{D_{30}^2}{D_{10}\\,D_{60}}",
          caption: "Uniformity and curvature — the two numbers that summarise a grading curve.",
        },
        {
          kind: "prose",
          text: "The worked soil has D10 = 0.15 mm, D30 = 0.6 mm and D60 = 2.0 mm, so Cu = 13.33 and Cc = 1.2. A Cu above 6 (for sand) with a Cc between 1 and 3 means **well graded** — a spread of sizes that packs tightly, the kind of soil that compacts well and drains predictably. A Cu near 1 means uniform: every grain nearly the same size, like a beach sand, which packs loosely and is hard to compact. The fractions tell the same story another way: 40% gravel, 56% sand, 4% fines.",
        },
        {
          kind: "worked",
          example: PARTICLE_SIZE_EXAMPLE,
          note: "Engine example — module soil.particle_size, BS 1377-2 cl. 9.",
        },
        {
          kind: "callout",
          tone: "note",
          title: "Fines over 12% need the Atterberg limits",
          text: "A sand-dominant soil with 13% fines and C_u = 62.96, C_c = 3.59 grades SM / SC — the symbol cannot be settled from the sieves alone.",
        },
        {
          kind: "checkpoint",
          key: "psd-cu",
          type: "fill-value",
          exampleRef: "soil-psd",
          stepIndex: 3,
          prompt: "What is the uniformity coefficient Cu of the worked soil?",
        },
        {
          kind: "checkpoint",
          key: "psd-cu-formula",
          type: "pick-formula",
          exampleRef: "soil-psd",
          stepIndex: 3,
          prompt: "Which formula gives the uniformity coefficient?",
        },
      ],
    },
    {
      id: "compaction",
      title: "Compaction — Proctor's optimum",
      minutes: 9,
      summary:
        "Compact a soil at several water contents and the dry density peaks — the optimum moisture content and maximum dry density.",
      objectives: [
        "Read a Proctor compaction curve",
        "Find the optimum moisture content and maximum dry density, and check them against the zero-air-voids line",
      ],
      blocks: [
        {
          kind: "prose",
          text: "Compact the same soil at several water contents and plot dry density against water content: the curve rises, peaks, then falls. The peak is the **maximum dry density** MDD, and the water content there is the **optimum moisture content** OMC. Too dry and the grains cannot slide past each other; too wet and the water takes up space the solids could have occupied. The worked Proctor test peaks at OMC = 12.0% and MDD = 1.92 Mg/m³.",
        },
        {
          kind: "figure",
          title: "Proctor compaction curve",
          caption: "Five points, quadratic fit — peak at 12.0% water, 1.92 Mg/m³ dry density.",
          plot: COMPACTION_EXAMPLE.plot as PlotSpec,
        },
        {
          kind: "math",
          latex: "\\rho_d = \\frac{\\rho}{1 + w}, \\qquad \\rho_{zav} = \\frac{G_s\\,\\rho_w}{1 + w\\,G_s}",
          caption: "Dry density from bulk density, and the zero-air-voids line no compaction curve can cross.",
        },
        {
          kind: "prose",
          text: "No compaction curve can cross the **zero-air-voids line** — the density the soil would have if every void were full of water, with no air at all. At the optimum the worked soil is 83.6% saturated: close to the line, with a little air still left, which is exactly where a well-compacted fill should sit. In the field the target is a percentage of the laboratory MDD — usually 95% — checked with a density test on the compacted layer.",
        },
        {
          kind: "worked",
          example: COMPACTION_EXAMPLE,
          note: "Engine example — module soil.compaction, BS 1377-4:1990 cl. 3.",
        },
        {
          kind: "callout",
          tone: "note",
          title: "The peak must sit below the zero-air-voids line",
          text: "OMC = 12.00%, MDD = 1.92 Mg/m³, and the fitted peak (1.9198) lies below ρ_d,zav = 2.0107 Mg/m³ — some air always remains, so a peak on or above that line is impossible.",
        },
        {
          kind: "checkpoint",
          key: "comp-omc",
          type: "fill-value",
          exampleRef: "soil-compaction",
          stepIndex: 4,
          prompt: "What is the optimum moisture content of the worked soil, in %?",
        },
        {
          kind: "checkpoint",
          key: "comp-mdd",
          type: "pick-formula",
          exampleRef: "soil-compaction",
          stepIndex: 5,
          prompt: "Which formula gives the maximum dry density?",
        },
      ],
    },
    {
      id: "classification",
      title: "Classification — naming the soil",
      minutes: 8,
      summary:
        "Grading plus plasticity gives the soil its name: gravel, sand, silt or clay, and which one governs its behaviour.",
      objectives: [
        "Combine grading and plasticity into a soil classification",
        "Read the plasticity chart and state what a CL, CH, ML or MH means in practice",
      ],
      blocks: [
        {
          kind: "prose",
          text: "Classification is the summary of the last three lessons: the grading curve says how much is gravel, sand and fines, and the Atterberg limits say what the fines do. The boundary between coarse and fine is 0.063 mm (the No. 200 sieve): coarser is gravel and sand, finer is silt and clay. A soil with more than half its mass coarser than 0.063 mm is coarse-grained; otherwise it is fine-grained, and the plasticity chart names it.",
        },
        {
          kind: "prose",
          text: "On the plasticity chart, the A-line divides clays (above) from silts (below), and LL = 50% divides low plasticity (L) from high (H). The worked soil — LL 36.9%, PI 14.9%, above the A-line — is **CL**: a lean clay of low plasticity. CH would be a fat, highly plastic clay that swells and shrinks; ML a low-plasticity silt; MH a high-plasticity silt. The letter is not decoration: a CH swells against a foundation, a CL mostly does not, and the difference decides the foundation type.",
        },
        {
          kind: "callout",
          tone: "note",
          title: "The name is a starting point, not a design",
          text: "Classification tells you what the soil is and how it is likely to behave — it never replaces a strength or consolidation test. The next courses (Mohr–Coulomb, bearing capacity, consolidation) test what the classified soil actually does under load.",
        },
      ],
    },
  ],
  quiz: [
    {
      id: "soil-w-def",
      topic: "phase-relationships",
      core: true,
      prompt: "Water content w is defined as:",
      choices: [
        "The mass of water over the total mass of the soil",
        "The mass of water over the mass of solids",
        "The volume of water over the total volume",
        "The volume of voids over the volume of solids",
      ],
      answer: 1,
      points: 20,
      explanation: "w = mass of water / mass of solids. The worked soil's 30% means 0.30 kg of water per kg of solids.",
    },
    {
      id: "soil-sr-formula",
      topic: "phase-relationships",
      core: true,
      mathChoices: true,
      prompt: "The degree of saturation is:",
      choices: [
        "S_r = \\frac{w\\,G_s}{e}",
        "S_r = \\frac{e}{w\\,G_s}",
        "S_r = \\frac{e}{1+e}",
        "S_r = w + e",
      ],
      answer: 0,
      points: 20,
      explanation: "S_r = w·G_s/e — the worked soil's 0.30 × 2.70 ÷ 0.85 = 95.3%.",
    },
    {
      id: "soil-porosity",
      topic: "phase-relationships",
      prompt: "A soil has void ratio e = 0.85. Its porosity is:",
      choices: ["85%", "45.9% — n = e/(1+e)", "15%", "54.1%"],
      answer: 1,
      points: 20,
      explanation: "n = 0.85/1.85 = 45.9% — nearly half the soil's volume is voids.",
    },
    {
      id: "soil-sr-ceiling",
      topic: "phase-relationships",
      prompt: "A phase calculation gives a degree of saturation of 112%. What follows?",
      choices: [
        "The soil is oversaturated — possible in a very wet clay",
        "The inputs are wrong: S_r cannot exceed 100%",
        "The soil is fully saturated with 12% extra water",
        "Nothing — saturation has no ceiling",
      ],
      answer: 1,
      points: 20,
      explanation: "The voids cannot hold more water than their own volume — S_r above 100% means the void ratio or specific gravity is wrong.",
    },
    {
      id: "soil-pi-formula",
      topic: "atterberg-limits",
      core: true,
      mathChoices: true,
      prompt: "The plasticity index is:",
      choices: [
        "I_P = w_L - w_P",
        "I_P = w_L + w_P",
        "I_P = w_L / w_P",
        "I_P = w - w_P",
      ],
      answer: 0,
      points: 20,
      explanation: "PI = LL − PL = 36.9 − 22.0 = 14.9% for the worked soil.",
    },
    {
      id: "soil-ll-blows",
      topic: "atterberg-limits",
      prompt: "The liquid limit is the water content at which the Casagrande cup closes the groove at:",
      choices: ["10 blows", "25 blows", "50 blows", "100 blows"],
      answer: 1,
      points: 20,
      explanation: "LL is defined at 25 blows — the flow line is read at N = 25.",
    },
    {
      id: "soil-li-meaning",
      topic: "atterberg-limits",
      prompt: "A soil has liquidity index LI = 0.54. Its natural water content sits:",
      choices: [
        "Below the plastic limit — the soil is brittle",
        "Past the middle of the plastic range — soft but still plastic",
        "Above the liquid limit — the soil flows",
        "Exactly at the liquid limit",
      ],
      answer: 1,
      points: 20,
      explanation: "LI = (w − PL)/PI: 0 is the plastic limit, 1 is the liquid limit — 0.54 is past the middle.",
    },
    {
      id: "soil-cl-meaning",
      topic: "atterberg-limits",
      prompt: "The worked soil classifies as CL on the plasticity chart. CL means:",
      choices: [
        "Clean gravel",
        "Lean clay of low plasticity",
        "Fat clay of high plasticity",
        "Low-plasticity silt",
      ],
      answer: 1,
      points: 20,
      explanation: "C = clay, L = low plasticity (LL < 50%). It plots above the A-line, so it is a clay, not a silt.",
    },
    {
      id: "soil-cu-formula",
      topic: "particle-size",
      core: true,
      mathChoices: true,
      prompt: "The uniformity coefficient is:",
      choices: [
        "C_u = \\frac{D_{60}}{D_{10}}",
        "C_u = \\frac{D_{10}}{D_{60}}",
        "C_u = \\frac{D_{30}^2}{D_{10}\\,D_{60}}",
        "C_u = D_{60} - D_{10}",
      ],
      answer: 0,
      points: 20,
      explanation: "Cu = D60/D10 = 2.0/0.15 = 13.33 for the worked soil.",
    },
    {
      id: "soil-d10",
      topic: "particle-size",
      prompt: "D10 — the effective size — is the particle size:",
      choices: [
        "That 10% of the soil is finer than",
        "That 10% of the soil is coarser than",
        "Of the largest 10% of particles",
        "At the peak of the grading curve",
      ],
      answer: 0,
      points: 20,
      explanation: "D10 is the size 10% passes — the worked soil's D10 = 0.15 mm.",
    },
    {
      id: "soil-well-graded",
      topic: "particle-size",
      prompt: "A sand has Cu = 13.33 and Cc = 1.2. It is:",
      choices: [
        "Uniformly graded — every grain nearly the same size",
        "Well graded — a spread of sizes (Cu > 6) with Cc between 1 and 3",
        "Gap graded — a size range is missing",
        "Poorly graded — Cc is outside 1–3",
      ],
      answer: 1,
      points: 20,
      explanation: "Cu > 6 and 1 < Cc < 3 is the well-graded test for sands — the worked soil passes both.",
    },
    {
      id: "soil-omc-meaning",
      topic: "compaction",
      core: true,
      prompt: "The optimum moisture content is the water content at which:",
      choices: [
        "The soil is fully saturated",
        "The dry density is at its maximum on the Proctor curve",
        "The soil first becomes plastic",
        "Compaction becomes impossible",
      ],
      answer: 1,
      points: 20,
      explanation: "OMC is the peak of the compaction curve — 12.0% and 1.92 Mg/m³ for the worked soil.",
    },
    {
      id: "soil-zav",
      topic: "compaction",
      prompt: "The zero-air-voids line on a compaction plot is:",
      choices: [
        "The dry density at zero water content",
        "The density the soil would have if every void were full of water — a line no compaction curve can cross",
        "The optimum moisture content",
        "The line of maximum saturation",
      ],
      answer: 1,
      points: 20,
      explanation: "ZAV is the no-air limit. At its optimum the worked soil is 83.6% saturated — close to, but below, the line.",
    },
    {
      id: "soil-coarse-fine",
      topic: "classification",
      prompt: "The boundary between coarse-grained and fine-grained soil is the particle size:",
      choices: ["2 mm", "0.063 mm (the No. 200 sieve)", "0.002 mm", "20 mm"],
      answer: 1,
      points: 20,
      explanation: "0.063 mm separates sand from silt and clay — coarser is gravel and sand, finer is silt and clay.",
    },
    {
      id: "order-soil-atterberg",
      kind: "order-steps",
      topic: "atterberg-limits",
      core: true,
      prompt:
        "Finding the Atterberg limits follows a fixed sequence. Put these steps in the order they are done — first step at the top.",
      steps: ATTERBERG_EXAMPLE.steps.map((s) => ({ label: s.label })),
      points: 20,
      explanation:
        "Fit the flow line and read the liquid limit, find the plastic limit, then the plasticity index, the classification, and finally the liquidity index.",
    },
    {
      id: "graph-grading-curve",
      kind: "read-graph",
      topic: "particle-size",
      prompt:
        "Read the grading curve of the worked soil: what percentage of the soil passes the 0.6 mm sieve? Give your answer in % (within 5%).",
      plot: PARTICLE_SIZE_EXAMPLE.plot as PlotSpec,
      expected: 30,
      unit: "%",
      tolerance: 0.05,
      points: 20,
      explanation:
        "The curve passes through 30% at 0.6 mm — that is D30, the size 30% of the soil is finer than.",
    },
  ],
};
