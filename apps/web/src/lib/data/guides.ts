import { TRUSS_GUIDE } from "./truss-guide";
/**
 * OmniCiv Guides — the on-site textbook.
 *
 * The Knowledge archive catalogues real standards, codes and books but cannot
 * legally reproduce their copyrighted text, and OmniCiv never fabricates clause
 * wording. So "opens like a real textbook" is delivered honestly: these are
 * chapters *we* author, each grounded in a live, verified compute module. The
 * theory and nomenclature are ours; every worked example is the exact object the
 * production engine returns (imported verbatim from the compute library — no
 * number is re-derived here), and every cited code links out to its real source
 * via the existing Knowledge detail page.
 *
 * Content shape mirrors `lib/data/learn.ts`'s `LessonBlock` union so the guide
 * renderer is a light adaptation of `components/learn/LessonContent.tsx`. No MDX
 * pipeline and no DB migration: guides are typed data rendered by a switch.
 */
import type { Parameter, PlotSpec, WorkedExample } from "@/lib/compute/types";
import type { CheckpointExampleRef } from "@/lib/data/learn";
import type { IconName } from "@/components/ui/Icon";
import { slugify } from "@/lib/knowledge-slug";
import { DOMAINS, methodByModuleKey } from "@/lib/data/methods";
import { TRIAXIAL_EXAMPLE } from "@/lib/compute/triaxial-example";
import { ATTERBERG_EXAMPLE } from "@/lib/compute/atterberg-example";
import { COMPACTION_EXAMPLE } from "@/lib/compute/compaction-example";
import { PARTICLE_SIZE_EXAMPLE } from "@/lib/compute/particle-size-example";
import { DIRECT_SHEAR_EXAMPLE } from "@/lib/compute/direct-shear-example";
import { BEAM_EXAMPLE } from "@/lib/compute/beam-example";
import {
  PAD_FOOTING_ACI_EXAMPLE,
  PAD_FOOTING_EC2_EXAMPLE,
  PAD_FOOTING_EXAMPLE,
} from "@/lib/compute/pad-footing-example";
import {
  PILE_CAPACITY_ACI_EXAMPLE,
  PILE_CAPACITY_EC7_EXAMPLE,
  PILE_CAPACITY_EXAMPLE,
} from "@/lib/compute/pile-capacity-example";
import {
  RC_SLAB_ACI_EXAMPLE,
  RC_SLAB_EC2_EXAMPLE,
  RC_SLAB_EXAMPLE,
} from "@/lib/compute/rc-slab-example";
import { RC_SLAB_DDM_EXAMPLE } from "@/lib/compute/rc-slab-ddm-example";
import {
  STEEL_BEAM_AISC_EXAMPLE,
  STEEL_BEAM_EC3_EXAMPLE,
  STEEL_BEAM_EXAMPLE,
} from "@/lib/compute/steel-beam-example";
import {
  RC_BEAM_FLEXURE_EXAMPLE,
  RC_BEAM_FLEXURE_DESIGN_EXAMPLE,
  RC_BEAM_FLEXURE_ACI_EXAMPLE,
} from "@/lib/compute/rc-beam-flexure-example";
import {
  RC_BEAM_SHEAR_EXAMPLE,
  RC_BEAM_SHEAR_CAPACITY_EXAMPLE,
  RC_BEAM_SHEAR_ACI_EXAMPLE,
} from "@/lib/compute/rc-beam-shear-example";
import { MANNING_EXAMPLE, MANNING_CIRCULAR_EXAMPLE } from "@/lib/compute/manning-example";
import { CONCRETE_STRENGTH_EXAMPLE } from "@/lib/compute/concrete-strength-example";
import {
  COLUMN_BUCKLING_EXAMPLE,
  COLUMN_BUCKLING_EC3_EXAMPLE,
  COLUMN_BUCKLING_AISC_EXAMPLE,
} from "@/lib/compute/column-buckling-example";
import { RC_COLUMN_EXAMPLE } from "@/lib/compute/rc-column-example";
import { BEARING_CAPACITY_EXAMPLE } from "@/lib/compute/bearing-capacity-example";
import { LATERAL_EARTH_PRESSURE_EXAMPLE } from "@/lib/compute/lateral-earth-pressure-example";
import { SLOPE_STABILITY_EXAMPLE } from "@/lib/compute/slope-stability-example";
import { CONSOLIDATION_EXAMPLE } from "@/lib/compute/consolidation-example";
import { HORIZONTAL_CURVE_EXAMPLE } from "@/lib/compute/horizontal-curve-example";
import { PIPE_FLOW_EXAMPLE } from "@/lib/compute/pipe-flow-example";
import { SEDIMENTATION_EXAMPLE } from "@/lib/compute/sedimentation-example";
import { LEVELLING_FIELD_BLOCKS } from "./levelling-field-content";
import { LEVELLING_EXAMPLE } from "@/lib/compute/levelling-example";

/**
 * A block of guide content — a small discriminated union so a chapter is
 * structured (prose, headings, math, nomenclature, figures, full worked
 * examples) and can reuse the compute components directly. Mirrors
 * `LessonBlock` but adds a "tip" callout tone for practice notes.
 */
export type GuideBlock =
  | { kind: "prose"; text: string } // paragraph; **double-star** marks bold
  | { kind: "heading"; text: string } // section heading → TOC anchor + reveal boundary
  | { kind: "callout"; tone: "note" | "define" | "warn" | "tip"; title?: string; text: string }
  | { kind: "math"; latex: string; caption?: string } // a displayed equation
  | { kind: "params"; title?: string; parameters: Parameter[] } // nomenclature table
  | { kind: "figure"; title?: string; caption?: string; plot: PlotSpec } // a diagram
  | { kind: "worked"; example: WorkedExample; note?: string } // full live VerifiablePanel
  | {
      kind: "checkpoint";
      key: string;
      type: "fill-value" | "pick-formula";
      exampleRef: CheckpointExampleRef;
      stepIndex: number;
      formulaLatex?: string;
      formulaId?: string;
      prompt?: string;
    }; // lesson-only interactive check — guides skip it (see GuideArticle)

export type Guide = {
  slug: string;
  title: string;
  domain: string; // Domain.key from lib/data/methods
  summary: string;
  minutes: number; // approximate read-time, derived from content length ("~N min")
  icon?: IconName;
  status: "grounded" | "concept"; // grounded = backed by a live module; concept = foundational theory
  standards: string[]; // catalogued codes → /knowledge/[slugify(code)]
  methodKey?: string; // engine module key → "Run this method"
  methodHref?: string; // derived from methodKey (do not hand-set)
  lessonRef?: { courseId: string; lessonId: string }; // "Take the lesson"
  blocks: GuideBlock[];
};

// ── Read-time estimate ───────────────────────────────────────────────────────
// Honest and approximate (labelled "~"). Prose counts by words; dense visual
// blocks carry a fixed reading cost (a worked panel takes real time to follow).
function wordCount(s: string): number {
  const t = s.trim();
  return t ? t.split(/\s+/).length : 0;
}
function estimateMinutes(blocks: GuideBlock[]): number {
  let words = 0;
  for (const b of blocks) {
    switch (b.kind) {
      case "prose":
        words += wordCount(b.text);
        break;
      case "heading":
        words += wordCount(b.text) + 4;
        break;
      case "callout":
        words += wordCount(b.title ?? "") + wordCount(b.text);
        break;
      case "math":
        words += 18 + wordCount(b.caption ?? "");
        break;
      case "params":
        words += b.parameters.length * 6;
        break;
      case "figure":
        words += 30 + wordCount(b.title ?? "") + wordCount(b.caption ?? "");
        break;
      case "worked":
        words += 150; // dense: nomenclature, steps, checks, provenance
        break;
      case "checkpoint":
        words += 30; // a quick interactive check
        break;
    }
  }
  return Math.max(3, Math.round(words / 190));
}

/** Build a Guide, deriving read-time and the "Run this method" href so they
 *  never drift from the source module. */
function defineGuide(g: Omit<Guide, "minutes" | "methodHref">): Guide {
  const method = g.methodKey ? methodByModuleKey(g.methodKey) : undefined;
  return { ...g, methodHref: method?.href, minutes: estimateMinutes(g.blocks) };
}

/* ════════════════════════════════════════════════════════════════════════════
   Concept chapters — foundational theory (source: our own lesson prose).
   ════════════════════════════════════════════════════════════════════════════ */

// Ch. Effective stress (Terzaghi) — geotechnical
const EFFECTIVE_STRESS = defineGuide({
  slug: "effective-stress",
  title: "Effective stress & the strength of soil",
  domain: "geotechnical",
  icon: "layers",
  status: "concept",
  summary:
    "Terzaghi's principle — that it is the stress carried by the soil skeleton, not the total stress, which governs strength and deformation — and the Mohr–Coulomb strength law built on it.",
  standards: ["OMNICIV-GEO-01"],
  lessonRef: { courseId: "mohr-coulomb", lessonId: "effective-stress" },
  blocks: [
    { kind: "heading", text: "Two phases, one load" },
    {
      kind: "prose",
      text: "A saturated soil is a two-phase material: a skeleton of solid grains and water filling the pores between them. When you apply a load, part of it is carried by grain-to-grain contact and part by pressure in the pore water. Terzaghi's principle of **effective stress** says that strength and volume change depend only on the part carried by the skeleton — the effective stress.",
    },
    {
      kind: "params",
      title: "Nomenclature",
      parameters: [
        { symbol: "\\sigma", name: "Total normal stress", role: "given", unit: "kPa" },
        { symbol: "u", name: "Pore water pressure", role: "given", unit: "kPa" },
        { symbol: "\\sigma'", name: "Effective normal stress", role: "derived", unit: "kPa" },
        { symbol: "\\tau_f", name: "Shear strength on the failure plane", role: "derived", unit: "kPa" },
        { symbol: "c'", name: "Effective cohesion", role: "given", unit: "kPa" },
        { symbol: "\\varphi'", name: "Effective angle of shearing resistance", role: "given", unit: "°" },
      ],
    },
    {
      kind: "math",
      latex: "\\sigma' = \\sigma - u",
      caption: "Effective stress = total stress minus pore water pressure.",
    },
    { kind: "heading", text: "The Mohr–Coulomb strength law" },
    {
      kind: "callout",
      tone: "define",
      title: "Mohr–Coulomb criterion",
      text: "Failure occurs on a plane when the shear stress reaches the available shear strength, which grows linearly with the effective normal stress acting on that plane.",
    },
    {
      kind: "math",
      latex: "\\tau_f = c' + \\sigma'\\,\\tan\\varphi'",
      caption: "The strength envelope: a line of slope tan φ′ and intercept c′ in (σ′, τ) space.",
    },
    {
      kind: "callout",
      tone: "note",
      title: "Why effective stress governs",
      text: "Raise the water table and the total stress barely changes, but pore pressure rises, so σ′ falls and the soil weakens. Most slope and foundation failures are, at heart, effective-stress failures.",
    },
    {
      kind: "callout",
      tone: "tip",
      title: "Where this leads",
      text: "The two strength parameters c′ and φ′ are what a triaxial or shear-box test measures. Read the Mohr–Coulomb strength chapter next to see how a Mohr circle turns test pressures into those parameters, then the triaxial chapter for a full live worked example.",
    },
  ],
});

// Ch. Mohr–Coulomb strength — geotechnical
const MOHR_COULOMB_STRENGTH = defineGuide({
  slug: "mohr-coulomb-strength",
  title: "The Mohr circle & the failure envelope",
  domain: "geotechnical",
  icon: "activity",
  status: "concept",
  summary:
    "How the 2-D stress state of a test specimen plots as a single Mohr circle, and how a straight line fitted through a set of tests is converted into the true strength parameters φ′ and c′.",
  standards: ["OMNICIV-GEO-01", "BS 1377-8"],
  lessonRef: { courseId: "mohr-coulomb", lessonId: "mohr-circle" },
  blocks: [
    { kind: "heading", text: "Stress state as a circle" },
    {
      kind: "prose",
      text: "In a triaxial test the confining (cell) pressure acts all around the sample — that is the minor principal stress **σ₃**. The ram adds axial stress until the sample fails; the total axial stress is the major principal stress **σ₁**. With no shear on those faces they are principal planes, so the whole 2-D stress state plots as a single Mohr circle.",
    },
    {
      kind: "params",
      title: "Nomenclature",
      parameters: [
        { symbol: "\\sigma_3", name: "Confining (minor principal) stress", role: "given", unit: "kPa" },
        { symbol: "\\sigma_1", name: "Axial (major principal) stress at failure", role: "given", unit: "kPa" },
        { symbol: "s", name: "Mohr circle centre = mean stress", role: "derived", unit: "kPa" },
        { symbol: "t", name: "Mohr circle radius = maximum shear stress", role: "derived", unit: "kPa" },
        { symbol: "\\alpha", name: "Slope of the fitted stress-point line", role: "derived", unit: "°" },
      ],
    },
    {
      kind: "math",
      latex: "s = \\dfrac{\\sigma_1 + \\sigma_3}{2}, \\qquad t = \\dfrac{\\sigma_1 - \\sigma_3}{2}",
      caption: "Centre on the σ-axis (mean stress) and radius (maximum shear stress).",
    },
    {
      kind: "prose",
      text: "Every point on the circle is the (σ, τ) pair acting on some plane through the sample. The top of the circle is the plane of maximum shear; the failure plane is where the circle first touches the strength envelope.",
    },
    { kind: "heading", text: "From several tests to φ′ and c′" },
    {
      kind: "prose",
      text: "Rather than eyeball a line tangent to several circles, engineers plot one **stress point** (s, t) per test — the top of each circle — and fit a straight line to those points. That line has slope tan α and intercept a. It is not the failure envelope itself: it connects circle tops, while the envelope is tangent to the circles. A little geometry converts one to the other.",
    },
    {
      kind: "math",
      latex: "t = a + s\\,\\tan\\alpha \\qquad\\Longrightarrow\\qquad \\sin\\varphi' = \\tan\\alpha, \\quad c' = \\dfrac{a}{\\cos\\varphi'}",
      caption: "Fit the stress-point line, then convert its slope and intercept into the Mohr–Coulomb parameters.",
    },
    {
      kind: "callout",
      tone: "warn",
      title: "Common mistake",
      text: "Reporting the stress-point slope α as the friction angle. φ′ = arcsin(tan α), which is always larger than α — mixing them up under-predicts strength.",
    },
    {
      kind: "figure",
      title: "Two triaxial tests as Mohr circles",
      caption:
        "Each circle is one test. The larger the deviator stress (σ₁ − σ₃), the larger the radius. The failure envelope is tangent to both — for this dataset the engine recovers φ′ = 24.27° and c′ = 25.26 kPa.",
      plot: TRIAXIAL_EXAMPLE.plot as PlotSpec,
    },
    {
      kind: "callout",
      tone: "tip",
      title: "See it computed",
      text: "The triaxial shear-strength chapter runs this exact fit as a live worked example — every s, t, the regression, and the conversion to φ′ and c′ shown step by step and cross-checkable by hand.",
    },
  ],
});

/* ════════════════════════════════════════════════════════════════════════════
   Grounded chapters — each backed by a live, verified compute module. The
   worked block is the engine's own output object, imported verbatim.
   ════════════════════════════════════════════════════════════════════════════ */

// Ch. Triaxial shear strength — geotech.triaxial — BS 1377-8
const TRIAXIAL = defineGuide({
  slug: "triaxial-shear-strength",
  title: "Triaxial shear strength",
  domain: "geotechnical",
  icon: "layers",
  status: "grounded",
  summary:
    "The definitive laboratory test for soil strength: several specimens are sheared under different confining pressures, and the Mohr–Coulomb envelope fitted to the results yields the strength parameters used in every stability and bearing-capacity calculation.",
  standards: ["BS 1377-8", "OMNICIV-GEO-01"],
  methodKey: "geotech.triaxial",
  lessonRef: { courseId: "mohr-coulomb", lessonId: "fit-envelope" },
  blocks: [
    { kind: "heading", text: "What the test measures" },
    {
      kind: "prose",
      text: "A cylindrical soil specimen is sealed in a membrane, placed in a pressure cell, and confined by a cell pressure σ₃. An axial ram then increases the vertical stress until the specimen fails. Repeating this at several confining pressures gives a family of failure states — one Mohr circle each — from which the strength envelope, and hence **φ′** and **c′**, are recovered.",
    },
    {
      kind: "prose",
      text: "When pore pressure is measured (or the test is drained), the circles can be plotted in terms of effective stress, giving the **effective-stress** parameters that govern long-term stability. The same specimens also define a total-stress (undrained) envelope for short-term analysis.",
    },
    {
      kind: "params",
      title: "Nomenclature",
      parameters: [
        { symbol: "\\sigma_3", name: "Confining (cell) pressure", role: "given", unit: "kPa" },
        { symbol: "\\sigma_1", name: "Axial stress at failure", role: "given", unit: "kPa" },
        { symbol: "s", name: "Stress-point abscissa (circle centre)", role: "derived", unit: "kPa" },
        { symbol: "t", name: "Stress-point ordinate (circle radius)", role: "derived", unit: "kPa" },
        { symbol: "\\varphi'", name: "Effective angle of shearing resistance", role: "derived", unit: "°" },
        { symbol: "c'", name: "Effective cohesion", role: "derived", unit: "kPa" },
      ],
    },
    { kind: "heading", text: "The governing relations" },
    {
      kind: "prose",
      text: "Each test contributes a stress point (s, t) at the top of its Mohr circle. A least-squares line through the points has slope tan α and intercept a, which convert to the strength parameters:",
    },
    {
      kind: "math",
      latex: "s = \\dfrac{\\sigma_1 + \\sigma_3}{2}, \\quad t = \\dfrac{\\sigma_1 - \\sigma_3}{2}, \\quad \\sin\\varphi' = \\tan\\alpha, \\quad c' = \\dfrac{a}{\\cos\\varphi'}",
      caption: "Stress-point coordinates, and the conversion from the fitted line to φ′ and c′.",
    },
    {
      kind: "math",
      latex: "\\tau_f = c' + \\sigma'\\,\\tan\\varphi'",
      caption: "The recovered Mohr–Coulomb envelope — the strength law used downstream.",
    },
    { kind: "heading", text: "Worked example" },
    {
      kind: "prose",
      text: "Two consolidated specimens are sheared at cell pressures of 100 and 200 kPa. The engine forms each Mohr circle, fits the stress-point line, and converts it to the effective and total-stress envelopes — every step below is reproducible by hand.",
    },
    {
      kind: "worked",
      example: TRIAXIAL_EXAMPLE,
      note: "Live output of the geotech.triaxial module. The effective-stress fit gives φ′ = 24.27° and c′ = 25.26 kPa; the total-stress (undrained) fit gives φ = 19.43° and c = 20.61 kPa.",
    },
  ],
});

// Ch. Atterberg limits — geotech.atterberg — BS 1377-2
const ATTERBERG = defineGuide({
  slug: "atterberg-limits",
  title: "Atterberg limits & soil classification",
  domain: "geotechnical",
  icon: "beaker",
  status: "grounded",
  summary:
    "The water contents at which a fine-grained soil changes consistency — the liquid and plastic limits — and how the plasticity index places the soil on the Casagrande chart to classify it.",
  standards: ["BS 1377-2"],
  methodKey: "geotech.atterberg",
  blocks: [
    { kind: "heading", text: "Consistency and water content" },
    {
      kind: "prose",
      text: "A fine-grained soil changes behaviour as it dries: from a liquid, to a mouldable plastic solid, to a brittle solid. The water contents at the boundaries — the **liquid limit** w_L and the **plastic limit** w_P — are index properties that correlate strongly with a soil's engineering behaviour. Their difference, the plasticity index, is the width of the range over which the soil stays plastic.",
    },
    {
      kind: "params",
      title: "Nomenclature",
      parameters: [
        { symbol: "w_L", name: "Liquid limit", role: "given", unit: "%" },
        { symbol: "w_P", name: "Plastic limit", role: "given", unit: "%" },
        { symbol: "w", name: "Natural water content", role: "given", unit: "%" },
        { symbol: "I_P", name: "Plasticity index", role: "derived", unit: "%" },
        { symbol: "I_L", name: "Liquidity index", role: "derived", unit: "" },
      ],
    },
    {
      kind: "math",
      latex: "I_P = w_L - w_P, \\qquad I_L = \\dfrac{w - w_P}{I_P}",
      caption: "Plasticity index (the plastic range) and liquidity index (where the natural state sits within it).",
    },
    { kind: "heading", text: "The plasticity chart" },
    {
      kind: "prose",
      text: "Casagrande's chart plots I_P against w_L. The empirical **A-line** separates clays (above) from silts and organic soils (below); the position along w_L separates low from high plasticity. A soil is classified by the region it plots in.",
    },
    {
      kind: "math",
      latex: "I_P = 0.73\\,(w_L - 20)",
      caption: "The A-line. Points above it are clays (C); points below are silts (M).",
    },
    {
      kind: "callout",
      tone: "note",
      title: "Reading the symbol",
      text: "A two-letter symbol names the fines: the first letter is the type (C = clay, M = silt), the second the plasticity (L = low, H = high). CL is a lean (low-plasticity) clay.",
    },
    { kind: "heading", text: "Worked example" },
    {
      kind: "worked",
      example: ATTERBERG_EXAMPLE,
      note: "Live output of the geotech.atterberg module: w_L = 36.9%, w_P = 22.0% → I_P = 14.9%, plotting above the A-line with w_L < 50%, so the soil classifies as CL (lean clay).",
    },
  ],
});

// Ch. Proctor compaction — geotech.compaction — BS 1377-4
const COMPACTION = defineGuide({
  slug: "proctor-compaction",
  title: "Proctor compaction",
  domain: "geotechnical",
  icon: "layers",
  status: "grounded",
  summary:
    "How compacting a soil at a series of water contents reveals the maximum dry density and the optimum moisture content that field compaction is specified against.",
  standards: ["BS 1377-4"],
  methodKey: "geotech.compaction",
  blocks: [
    { kind: "heading", text: "The compaction curve" },
    {
      kind: "prose",
      text: "Compaction expels air from a soil, packing the grains closer and raising the dry density. For a given compactive effort there is an **optimum moisture content** at which the dry density peaks: too dry and the grains resist rearrangement; too wet and water takes up space that grains would otherwise fill. Plotting dry density against water content traces the compaction curve, whose peak defines the **maximum dry density** (MDD) and the optimum moisture content (OMC).",
    },
    {
      kind: "params",
      title: "Nomenclature",
      parameters: [
        { symbol: "\\rho", name: "Bulk (wet) density", role: "given", unit: "Mg/m³" },
        { symbol: "w", name: "Water content", role: "given", unit: "%" },
        { symbol: "G_s", name: "Specific gravity of solids", role: "given", unit: "" },
        { symbol: "\\rho_d", name: "Dry density", role: "derived", unit: "Mg/m³" },
        { symbol: "\\rho_{d,zav}", name: "Zero-air-voids dry density", role: "derived", unit: "Mg/m³" },
        { symbol: "S", name: "Degree of saturation", role: "derived", unit: "%" },
      ],
    },
    {
      kind: "math",
      latex: "\\rho_d = \\dfrac{\\rho}{1 + w}",
      caption: "Dry density from the measured bulk density and water content.",
    },
    { kind: "heading", text: "The zero-air-voids line" },
    {
      kind: "prose",
      text: "No amount of compaction can drive the degree of saturation past 100%. The **zero-air-voids** curve is the theoretical dry density at full saturation for a given G_s; the real curve must lie below it and runs roughly parallel to it on the wet side of optimum. The gap between them is the air still trapped in the soil.",
    },
    {
      kind: "math",
      latex: "\\rho_{d,zav} = \\dfrac{G_s\\,\\rho_w}{1 + G_s\\,w}",
      caption: "Dry density if all voids were water-filled (S = 100%).",
    },
    {
      kind: "callout",
      tone: "tip",
      title: "Why it matters on site",
      text: "Earthworks specifications call for a percentage of MDD (e.g. 95%) at a water content near OMC. The laboratory curve is the benchmark every field density test is judged against.",
    },
    { kind: "heading", text: "Worked example" },
    {
      kind: "worked",
      example: COMPACTION_EXAMPLE,
      note: "Live output of the geotech.compaction module: the fitted peak gives MDD ≈ 1.92 Mg/m³ at OMC = 12.0%, where the degree of saturation is 83.6% — safely below the zero-air-voids line.",
    },
  ],
});

// Ch. Particle-size analysis — geotech.particle_size — BS 1377-2
const PARTICLE_SIZE = defineGuide({
  slug: "particle-size-analysis",
  title: "Particle-size (sieve) analysis",
  domain: "geotechnical",
  icon: "filter",
  status: "grounded",
  summary:
    "Reading a grading curve: the characteristic sizes D₁₀, D₃₀ and D₆₀, the coefficients of uniformity and curvature, and the well- vs poorly-graded classification they produce.",
  standards: ["BS 1377-2"],
  methodKey: "geotech.particle_size",
  blocks: [
    { kind: "heading", text: "The grading curve" },
    {
      kind: "prose",
      text: "Sieving a soil and weighing what passes each mesh gives the percentage finer at each size. Plotted against a logarithmic size axis, this is the **grading curve**. Its shape — steep or spread out — tells you whether the soil is a narrow range of sizes or a broad mix, which controls how densely it packs and how it drains.",
    },
    {
      kind: "params",
      title: "Nomenclature",
      parameters: [
        { symbol: "D_{10}", name: "Size at 10% finer (effective size)", role: "derived", unit: "mm" },
        { symbol: "D_{30}", name: "Size at 30% finer", role: "derived", unit: "mm" },
        { symbol: "D_{60}", name: "Size at 60% finer", role: "derived", unit: "mm" },
        { symbol: "C_u", name: "Coefficient of uniformity", role: "derived", unit: "" },
        { symbol: "C_c", name: "Coefficient of curvature", role: "derived", unit: "" },
      ],
    },
    {
      kind: "math",
      latex: "C_u = \\dfrac{D_{60}}{D_{10}}, \\qquad C_c = \\dfrac{D_{30}^{\\,2}}{D_{10}\\,D_{60}}",
      caption: "Uniformity (spread of sizes) and curvature (smoothness of the distribution).",
    },
    { kind: "heading", text: "Well graded or poorly graded?" },
    {
      kind: "prose",
      text: "A **well-graded** soil has a wide, smooth range of sizes, so small grains fill the gaps between large ones and it packs densely. For a sand this needs C_u ≥ 6 with C_c between 1 and 3 (for a gravel, C_u ≥ 4). Fail either test and the soil is poorly graded — either uniform (a narrow band of sizes) or gap-graded (a size range missing).",
    },
    {
      kind: "callout",
      tone: "note",
      title: "D₁₀ is more than a size",
      text: "The effective size D₁₀ correlates with permeability — the fine tail of the distribution governs how water threads through the pores, so a small D₁₀ means slow drainage.",
    },
    { kind: "heading", text: "Worked example" },
    {
      kind: "worked",
      example: PARTICLE_SIZE_EXAMPLE,
      note: "Live output of the geotech.particle_size module: D₁₀ = 0.15, D₃₀ = 0.6, D₆₀ = 2.0 mm give C_u = 13.33 and C_c = 1.20 — both criteria met, so this sand classifies as SW (well graded).",
    },
  ],
});

// Ch. Direct shear box — geotech.direct_shear — BS 1377-7
const DIRECT_SHEAR = defineGuide({
  slug: "direct-shear-box",
  title: "Direct shear box",
  domain: "geotechnical",
  icon: "activity",
  status: "grounded",
  summary:
    "The simplest strength test: force a soil to shear on a fixed horizontal plane under several normal stresses, and read the friction angle and cohesion straight off the failure envelope.",
  standards: ["BS 1377-7"],
  methodKey: "geotech.direct_shear",
  blocks: [
    { kind: "heading", text: "Shearing on a fixed plane" },
    {
      kind: "prose",
      text: "A specimen is confined in a split box; the top half is driven horizontally over the bottom half while a normal load presses down. Failure is forced onto the horizontal plane between the halves. Each specimen is tested at a different normal stress, and the peak shear stress is recorded — giving one (σₙ, τ) point per specimen.",
    },
    {
      kind: "params",
      title: "Nomenclature",
      parameters: [
        { symbol: "N", name: "Applied normal load", role: "given", unit: "N" },
        { symbol: "L", name: "Shear-box side length", role: "given", unit: "mm" },
        { symbol: "A", name: "Shear-box plan area (L²)", role: "derived", unit: "mm²" },
        { symbol: "\\sigma_n", name: "Normal stress", role: "derived", unit: "kPa" },
        { symbol: "\\tau", name: "Peak shear stress", role: "derived", unit: "kPa" },
        { symbol: "\\varphi", name: "Angle of shearing resistance", role: "derived", unit: "°" },
        { symbol: "c", name: "Cohesion intercept", role: "derived", unit: "kPa" },
      ],
    },
    {
      kind: "math",
      latex: "\\sigma_n = \\dfrac{N}{A}, \\qquad \\tau = \\dfrac{F}{A}",
      caption: "Normal and shear stresses from the applied load and the measured shear force F over the box area.",
    },
    { kind: "heading", text: "The failure envelope" },
    {
      kind: "prose",
      text: "Plotting the peak points (σₙ, τ) and fitting a straight line by least squares recovers the Mohr–Coulomb envelope directly — no Mohr circles needed, because the test fixes the shear plane. The slope is the friction angle; the intercept is the cohesion.",
    },
    {
      kind: "math",
      latex: "\\tau = c + \\sigma_n\\,\\tan\\varphi \\qquad\\Longrightarrow\\qquad \\varphi = \\arctan(m), \\quad c = b",
      caption: "The fitted line τ = m·σₙ + b converts directly to φ and c.",
    },
    {
      kind: "callout",
      tone: "warn",
      title: "What the box can't do",
      text: "The shear plane is imposed, not free to find the weakest orientation, and drainage cannot be controlled precisely. For critical effective-stress work the triaxial test is preferred; the shear box shines for its speed and simplicity.",
    },
    { kind: "heading", text: "Worked example" },
    {
      kind: "worked",
      example: DIRECT_SHEAR_EXAMPLE,
      note: "Live output of the geotech.direct_shear module: four specimens at σₙ = 100–400 kPa fall exactly on τ = 15 + 0.5·σₙ, so φ = arctan(0.5) = 26.57° and c = 15.0 kPa with R² = 1.00.",
    },
  ],
});

// Ch. Beam statics — struct.beam_simply_supported — OMNICIV-STR-01
const BEAM_STATICS = defineGuide({
  slug: "beam-statics",
  title: "Beam analysis — reactions, SFD, BMD & deflection",
  domain: "structural",
  icon: "activity",
  status: "grounded",
  summary:
    "Solving any prismatic beam — determinate (simply-supported, overhanging, cantilever) or indeterminate (continuous, propped-cantilever, fixed-fixed): the support reactions, the shear-force and bending-moment diagrams, the governing moment, the points of contraflexure, and the deflected shape δ(x) once the flexural rigidity EI is known.",
  standards: ["OMNICIV-STR-01"],
  methodKey: "struct.beam_simply_supported",
  lessonRef: { courseId: "beam-statics", lessonId: "sfd-bmd" },
  blocks: [
    { kind: "heading", text: "Determinacy and equilibrium" },
    {
      kind: "prose",
      text: "A **simply-supported** beam rests on a pin at one end and a roller at the other. A roller gives one reaction, a pin two — in full 2-D — three unknowns against the three planar equilibrium equations, so the beam is statically determinate and solvable without any material properties. With only vertical loads the horizontal reaction is zero, leaving two vertical reactions to find.",
    },
    {
      kind: "params",
      title: "Nomenclature",
      parameters: [
        { symbol: "L", name: "Span between supports", role: "given", unit: "m" },
        { symbol: "w", name: "Uniformly distributed load", role: "given", unit: "kN/m" },
        { symbol: "P_i", name: "Concentrated (point) load", role: "given", unit: "kN" },
        { symbol: "R_A", name: "Left support reaction", role: "derived", unit: "kN" },
        { symbol: "R_B", name: "Right support reaction", role: "derived", unit: "kN" },
        { symbol: "M_{max}", name: "Maximum sagging moment", role: "derived", unit: "kN·m" },
      ],
    },
    {
      kind: "math",
      latex: "\\sum F_x = 0, \\qquad \\sum F_y = 0, \\qquad \\sum M = 0",
      caption: "Planar static equilibrium: three independent equations.",
    },
    { kind: "heading", text: "Reactions, then the diagrams" },
    {
      kind: "prose",
      text: "Taking moments about A removes R_A (its lever arm is zero), giving R_B directly; vertical equilibrium then gives R_A. A UDL is replaced by its resultant w·L acting at mid-span for this purpose. With the reactions known, the shear force V(x) and bending moment M(x) are integrated along the beam, and the moment peaks where the shear passes through zero.",
    },
    {
      kind: "math",
      latex: "R_B = \\dfrac{\\sum P_i\\,a_i + \\tfrac{1}{2}\\,w\\,L^2}{L}, \\qquad M(x) = R_A x - \\tfrac{1}{2} w x^2 - \\sum P_i \\langle x - a_i\\rangle",
      caption: "Moment equilibrium about A for R_B, and the bending moment at any section x.",
    },
    {
      kind: "callout",
      tone: "warn",
      title: "Sign convention",
      text: "Take upward forces and sagging moments as positive, and stay consistent. A sagging moment puts the bottom fibre in tension — the usual convention for the bending-moment diagram.",
    },
    { kind: "heading", text: "Any determinate beam — supports, spans and loads" },
    {
      kind: "prose",
      text: "**Two counts, one support.** In full 2-D a pin has 2 reactions, a roller 1 and a fixed end 3, against the three equations ΣF_x = 0, ΣF_y = 0, ΣM = 0. This beam carries transverse loads only, so ΣF_x = 0 is already satisfied and this chapter counts only the transverse restraints: pin/roller 1, fixed 2, against ΣF_y = 0 and ΣM = 0. The same equilibrium solves far more than a pin-and-roller pair. Because the loads here are transverse — no axial force — the horizontal equation ΣF_x = 0 is satisfied automatically and a pin's horizontal reaction is zero, so it is the **vertical restraints** that matter, weighed against the two remaining equations ΣF_y = 0 and ΣM = 0. Count the restraints r each support supplies: a pin or a roller gives one; a built-in (**fixed**) end gives two — a vertical reaction *and* a fixing moment (the truss chapter counts full 2-D reactions, so the same pin counts 2 there). When **r = 2** the beam is statically determinate — a **cantilever** (one fixed end), an **overhang** (a support set inside the span so the beam projects beyond it), or the classic simply-supported span are all solved from equilibrium alone. **r < 2** is a mechanism: unstable, it cannot carry load, and the engine refuses it. **r > 2** is statically **indeterminate** — equilibrium alone no longer suffices — and the engine now solves it too, by compatibility (the direct-stiffness method below): continuous, propped-cantilever and fixed-fixed beams all run.",
    },
    {
      kind: "math",
      latex:
        "r \\;=\\; \\sum_{\\text{supports}} r_i, \\quad r_i = \\begin{cases} 1 & \\text{pin / roller} \\\\ 2 & \\text{fixed} \\end{cases} \\qquad r = 2 \\ \\Rightarrow\\ \\text{determinate}",
      caption:
        "Transverse restraint count against the two transverse equilibrium equations — the badge the input form shows live as you place supports (r < 2 unstable, r = 2 determinate, r > 2 indeterminate).",
    },
    {
      kind: "prose",
      text: "Loads are just as general. A **distributed band** carries a load over any interval — 2 m to 4 m and again from 6 m to 7 m, say — and its intensity may be uniform, or ramp linearly for a **triangular / trapezoidal** load; the engine replaces each band by its resultant at its centroid to find the reactions, then integrates the actual intensity for V(x) and M(x). **Point loads** sit anywhere along the span, and an **applied couple** (a concentrated moment, counter-clockwise positive) steps the bending-moment diagram by its magnitude at its point of action.",
    },
    {
      kind: "callout",
      tone: "warn",
      title: "Hogging, sagging and contraflexure",
      text: "Over a built-in end or an interior support the moment turns **negative — hogging** — putting the *top* fibre in tension, and the diagram is drawn on that side. A beam that both overhangs a support and is loaded within the span carries both signs at once: the section where the moment passes through zero between them is a **point of contraflexure**, where the curvature reverses and no bending moment acts. The engine reports every such point — they are where the reinforcement changes face and a natural place to splice.",
    },
    { kind: "heading", text: "Indeterminate beams and compatibility" },
    {
      kind: "prose",
      text: "When there are more restraints than equilibrium can pin down — a **continuous** beam over three or more supports, a **propped cantilever** (fixed end plus a prop), a **fixed-fixed** span — the two equations ΣF_y = 0 and ΣM = 0 leave some reactions undetermined. The number left over is the **degree of static indeterminacy**, r − 2. What closes the gap is **compatibility**: the beam is one continuous elastic member, so its deflected shape must be consistent with every support — zero deflection at each prop, and additionally **zero slope** at each built-in end. Those geometric conditions supply exactly the missing equations.",
    },
    {
      kind: "math",
      latex: "\\text{degree of static indeterminacy} \\;=\\; r - 2",
      caption: "How many extra conditions compatibility must supply — one per redundant restraint.",
    },
    {
      kind: "prose",
      text: "OmniCiv solves the indeterminate beam by the **direct-stiffness (matrix displacement) method**: the beam is split into elements at every support and load break, each node carries a deflection and a rotation, and the span loads are carried as **fixed-end moments and equivalent nodal forces**. Assembling the element stiffnesses gives one linear system **K·d = F**; solving it yields the nodal displacements, and back-substitution gives every reaction and support moment. For a **prismatic** beam the reactions come out **independent of EI**, so an indeterminate beam's reactions and bending-moment diagram are solved correctly even when no stiffness is entered — EI is needed only for the deflected shape — for applied loads with no support settlement, temperature change or fabrication misfit (any of those makes the reactions depend on the stiffnesses).",
    },
    { kind: "heading", text: "The deflected shape δ(x)" },
    {
      kind: "prose",
      text: "The curvature at any section is the bending moment divided by the **flexural rigidity EI** — the product of the material's Young's modulus E and the section's second moment of area I. Integrating M(x)/EI once gives the slope, and again gives the deflection δ(x); the two constants of integration are fixed by the same support conditions used for compatibility. A stiffer beam — larger E or larger I — deflects less, and δ grows steeply with span (as L³ or L⁴). OmniCiv reports the whole curve and the maximum deflection δ_max whenever EI is supplied.",
    },
    {
      kind: "math",
      latex:
        "EI\\,\\dfrac{d^2 y}{dx^2} = M(x) \\qquad\\Longrightarrow\\qquad \\delta_{\\max}^{\\,SS,\\,UDL} = \\dfrac{5\\,w\\,L^4}{384\\,EI}, \\qquad \\delta_{\\text{tip}}^{\\,\\text{cant.}} = \\dfrac{P\\,L^3}{3\\,EI}",
      caption: "The elastic-curve equation, with two classic closed forms the engine reproduces exactly.",
    },
    {
      kind: "callout",
      tone: "note",
      title: "When the question gives a section, not I",
      text: "A problem often states the shape rather than I directly. For a solid rectangle b wide and h deep, I = bh³/12; for a solid circle of diameter d, I = πd⁴/64. Enter the section and OmniCiv shows the I = bh³/12 step, then uses EI = E·I for the deflection — every number still shows its work. Give no section or E and you still get the full reactions, SFD and BMD.",
    },
    { kind: "heading", text: "Worked example" },
    {
      kind: "worked",
      example: BEAM_EXAMPLE,
      note: "Live output of the struct.beam_simply_supported module. By symmetry R_A = R_B = 60 kN, and M_max = wL²/8 + PL/4 = 80 + 80 = 160 kN·m at mid-span. The equilibrium check ΣM_B = 0 closes exactly.",
    },
  ],
});

// Ch. RC beam flexure — struct.rc_beam_flexure — BS EN 1992-1-1 / ACI 318
const RC_BEAM_FLEXURE = defineGuide({
  slug: "rc-beam-flexure",
  title: "RC beam flexure (Eurocode 2 & ACI 318)",
  domain: "structural",
  icon: "cube",
  status: "grounded",
  summary:
    "The ultimate flexural strength of a reinforced-concrete section — rectangular or T/L-flanged, singly or doubly reinforced — from the rectangular stress block and horizontal equilibrium of the internal couple. Analyse a section for its moment capacity, or design it for a given moment; to Eurocode 2 or to ACI 318.",
  standards: ["BS EN 1992-1-1", "ACI 318"],
  methodKey: "struct.rc_beam_flexure",
  blocks: [
    { kind: "heading", text: "The internal couple" },
    {
      kind: "prose",
      text: "At the ultimate limit state a reinforced-concrete section resists moment as a **couple**: the concrete above the neutral axis carries compression, the steel below carries tension, and the two equal-and-opposite forces act over a lever arm. Eurocode 2 idealises the concrete compression as a rectangular stress block of intensity η·f_cd over a depth λ·x; ACI 318 uses the Whitney block, 0.85 f′_c over a depth a = β₁·c. The two codes differ only in how the block and the material factors are set — the equilibrium is identical.",
    },
    {
      kind: "params",
      title: "Nomenclature",
      parameters: [
        { symbol: "b", name: "Section width (rectangular)", role: "given", unit: "mm" },
        { symbol: "b_f, h_f", name: "Flange width & thickness (T/L)", role: "given", unit: "mm" },
        { symbol: "b_w", name: "Web width (T/L)", role: "given", unit: "mm" },
        { symbol: "d", name: "Effective depth to tension steel", role: "given", unit: "mm" },
        { symbol: "A_s", name: "Area of tension reinforcement", role: "given", unit: "mm²" },
        { symbol: "A'_s, d'", name: "Compression steel & its depth (doubly)", role: "given", unit: "mm²" },
        { symbol: "M_{Ed}", name: "Design moment / demand (design mode)", role: "given", unit: "kN·m" },
        { symbol: "f_{ck}\\,/\\,f'_c", name: "Characteristic / specified concrete strength", role: "given", unit: "MPa" },
        { symbol: "f_{yk}\\,/\\,f_y", name: "Characteristic / specified steel strength", role: "given", unit: "MPa" },
        { symbol: "x\\,/\\,c", name: "Neutral-axis depth", role: "derived", unit: "mm" },
        { symbol: "z", name: "Lever arm of the internal couple", role: "derived", unit: "mm" },
        { symbol: "\\phi", name: "Strength-reduction factor (ACI)", role: "derived", unit: "" },
        { symbol: "M_{Rd}", name: "Design moment of resistance", role: "derived", unit: "kN·m" },
      ],
    },
    { kind: "heading", text: "Design strengths and the neutral axis" },
    {
      kind: "prose",
      text: "Characteristic strengths are reduced to design values by the partial factors γ_c and γ_s (with α_cc for long-term concrete effects — 0.85 here, the UK National Annex value; the EC2 recommended value is 1.0). Equating the concrete compression to the steel tension fixes the neutral-axis depth; the lever arm follows, and the moment of resistance is the steel force times that arm.",
    },
    {
      kind: "math",
      latex: "f_{cd} = \\dfrac{\\alpha_{cc}\\,f_{ck}}{\\gamma_c}, \\quad f_{yd} = \\dfrac{f_{yk}}{\\gamma_s}, \\quad x = \\dfrac{A_s\\,f_{yd}}{\\eta\\,f_{cd}\\,b\\,\\lambda}",
      caption: "EC2 design strengths and the neutral-axis depth from horizontal equilibrium.",
    },
    {
      kind: "math",
      latex: "z = \\min\\!\\left(d - \\tfrac{\\lambda x}{2},\\; 0.95\\,d\\right), \\qquad M_{Rd} = A_s\\,f_{yd}\\,z",
      caption: "Lever arm (capped at 0.95d) and the design moment of resistance.",
    },
    {
      kind: "callout",
      tone: "warn",
      title: "Check ductility",
      text: "A singly-reinforced section must be under-reinforced so the steel yields before the concrete crushes. EC2 limits x/d to **0.45 for f_ck ≤ 50 MPa (0.35 above)**; beyond it, compression reinforcement is required.",
    },
    { kind: "heading", text: "Worked example — moment capacity (EC2)" },
    {
      kind: "worked",
      example: RC_BEAM_FLEXURE_EXAMPLE,
      note: "Live output of the struct.rc_beam_flexure module: f_cd = 17.0 MPa (α_cc = 0.85, UK National Annex) and f_yd = 434.8 MPa give x = 156.65 mm (x/d = 0.35 ≤ 0.45 for f_ck ≤ 50 MPa, ductile) and z = 387.34 mm, so M_Rd = 247.56 kN·m.",
    },
    { kind: "heading", text: "Any section: flanged (T/L) and doubly-reinforced" },
    {
      kind: "prose",
      text: "A **flanged** section (a slab acting with a beam web) is handled by where the compression block ends. While the stress block stays within the flange (λx ≤ h_f) the section behaves exactly like a rectangle of width b_f; once it reaches the web, the compression splits into a flange part and a web part and the two contributions are summed. A **doubly-reinforced** section adds compression steel A′_s at depth d′ — used when a singly-reinforced section would be over-reinforced (x/d beyond the ductility limit). The compression steel carries part of the couple so the tension steel can be increased while the section stays ductile.",
    },
    {
      kind: "math",
      latex: "F_c = \\eta f_{cd}\\big[\\,b_f h_f + b_w(\\lambda x - h_f)\\,\\big] \\;\\;(\\lambda x > h_f), \\qquad M_{Rd} = F_c\\,z_c + A'_s f_{yd}\\,(d - d')",
      caption: "Flange/web split of the compression resultant, and the doubly-reinforced moment (concrete couple plus the compression-steel couple).",
    },
    { kind: "heading", text: "Designing the steel (the inverse problem)" },
    {
      kind: "prose",
      text: "Design reverses the question: the demand moment M_Ed is given and the steel is the unknown. The dimensionless demand ratio K is compared with the balanced limit K′ (the value at the ductility limit). If K ≤ K′ the section is singly-reinforced — the lever arm follows directly and A_s = M_Ed/(f_yd·z). If K > K′ the concrete alone cannot carry the compression ductilely, so compression steel A′_s is added and the tension steel is sized for the combined couple.",
    },
    {
      kind: "math",
      latex: "K = \\dfrac{M_{Ed}}{b\\,d^{2}\\,f_{ck}}, \\qquad A_s = \\dfrac{M_{Ed}}{f_{yd}\\,z} \\;\\; (K \\le K')",
      caption: "The K-method: demand ratio and the required tension steel for a singly-reinforced section.",
    },
    {
      kind: "worked",
      example: RC_BEAM_FLEXURE_DESIGN_EXAMPLE,
      note: "The exact inverse of the example above, on the same section: given M_Ed = 247.56 kN·m, K = 0.1358 < K′ = 0.1673 (the EC2 limit for f_ck ≤ 50 MPa with α_cc = 0.85, UK National Annex) confirms a singly-reinforced section, and A_s = M/(f_yd·z) recovers 1470 mm² — closing the loop.",
    },
    { kind: "heading", text: "The other code: ACI 318" },
    {
      kind: "prose",
      text: "ACI 318 replaces the EC2 block with the Whitney block — a uniform 0.85 f′_c over a depth a = β₁·c — and applies material strengths at their specified (unfactored) values, reducing the nominal strength instead by a strength-reduction factor φ that depends on the net tensile strain ε_t. A tension-controlled section (ε_t ≥ 0.005) gets φ = 0.90; as the section becomes compression-controlled φ falls toward 0.65. The same section can therefore be checked to either code by flipping the code selector.",
    },
    {
      kind: "math",
      latex: "\\beta_1 = 0.85 - \\dfrac{0.05\\,(f'_c - 28)}{7}\\;(\\ge 0.65), \\qquad a = \\beta_1 c, \\qquad \\phi M_n = \\phi\\,A_s f_y\\!\\left(d - \\tfrac{a}{2}\\right)",
      caption: "ACI 318 Whitney-block factor, block depth, and the design flexural strength.",
    },
    {
      kind: "worked",
      example: RC_BEAM_FLEXURE_ACI_EXAMPLE,
      note: "The same 300 × 450 C30/500 section to ACI 318: β₁ = 0.836, the section is tension-controlled (ε_t = 0.0087) so φ = 0.90, giving φM_n = 265.9 kN·m — a useful side-by-side with the EC2 M_Rd = 247.56 kN·m on the identical section.",
    },
  ],
});

// Ch. Pad footing design — struct.pad_footing — BS 8110-1 / BS EN 1992-1-1 + BS EN 1997-1 / ACI 318
const PAD_FOOTING = defineGuide({
  slug: "pad-footing",
  title: "Pad footing design (BS 8110, Eurocode 2 & ACI 318)",
  domain: "structural",
  icon: "cube",
  status: "grounded",
  summary:
    "Design or check a concentric square/rectangular pad footing under a square/rectangular column: the plan size from the column load against the design/allowable bearing pressure, the bottom steel for the bending moment at the column face, then one-way (beam) shear, punching shear and shear at the column face — to BS 8110-1 §3.11, Eurocode 2 §6.4 with Eurocode 7 §6, or ACI 318 Chapter 13.",
  standards: ["BS 8110-1", "BS EN 1992-1-1", "BS EN 1997-1", "ACI 318"],
  methodKey: "struct.pad_footing",
  blocks: [
    { kind: "heading", text: "Sizing the plan" },
    {
      kind: "prose",
      text: "A pad footing spreads a column load over enough ground that the bearing pressure stays within what the soil can carry. The required plan area is the column load divided by the design (or allowable) bearing pressure; a square pad takes the square root of that area, rounded up to a buildable size. The applied pressure is then the load over the provided area — and it is the first utilisation the engine checks.",
    },
    {
      kind: "math",
      latex: "A_{req} = \\\\dfrac{N_{Ed}}{q_{allow}}, \\\\qquad B = \\\\sqrt{A_{req}}, \\\\qquad q = \\\\dfrac{N_{Ed}}{B\\\\,L}",
      caption: "Required plan area, the square-pad width, and the applied bearing pressure.",
    },
    {
      kind: "params",
      title: "Nomenclature",
      parameters: [
        { symbol: "N_{Ed}", name: "Design column load (concentric axial)", role: "given", unit: "kN" },
        { symbol: "q_{allow}", name: "Design / allowable bearing pressure", role: "given", unit: "kPa" },
        { symbol: "B, L", name: "Footing width & length (provided)", role: "derived", unit: "mm" },
        { symbol: "b_c, h_c", name: "Column width & depth", role: "given", unit: "mm" },
        { symbol: "d, h", name: "Effective depth & overall depth", role: "given", unit: "mm" },
        { symbol: "l_c", name: "Cantilever length from the column face", role: "derived", unit: "mm" },
        { symbol: "M", name: "Bending moment at the column face (per metre)", role: "derived", unit: "kN·m/m" },
        { symbol: "A_s", name: "Required bottom steel (per metre, each way)", role: "derived", unit: "mm²/m" },
        { symbol: "V_{Ed}, V_{Rd}", name: "One-way shear demand & resistance", role: "derived", unit: "kN" },
        { symbol: "v_{Ed}, v_{Rd}", name: "Punching shear stress & resistance", role: "derived", unit: "MPa" },
        { symbol: "U", name: "Governing utilisation", role: "derived", unit: "" },
      ],
    },
    { kind: "heading", text: "Flexure at the column face" },
    {
      kind: "prose",
      text: "The footing cantilevers out from the column face, so the ground pressure below it bends it like a beam fixed at the face: the moment at the face is the pressure times the square of the cantilever length, halved. The steel is designed on a one-metre strip exactly as a beam in flexure — the same K-method, lever arm and ductility limit — and then checked against the code's minimum steel, which for a lightly-loaded footing often governs.",
    },
    {
      kind: "math",
      latex: "l_c = \\\\dfrac{B - b_c}{2}, \\\\qquad M = \\\\dfrac{q\\\\,l_c^{2}}{2}, \\\\qquad K = \\\\dfrac{M}{b\\\\,d^{2}\\\\,f_{cu}}, \\\\qquad A_s = \\\\dfrac{M}{f_{yd}\\\\,z}",
      caption: "Cantilever length, face moment, demand ratio and the required steel (BS 8110 form; EC2 and ACI use the same moment with their own block).",
    },
    {
      kind: "callout",
      tone: "warn",
      title: "The minimum steel usually governs",
      text: "A pad footing is often lightly stressed in bending, so the moment needs less steel than the code minimum — BS 8110 Table 3.25 (0.13% of the gross section for f_y = 460), EC2 §9.2.1.1, or ACI 318 §13.3.3.2 (0.0018·b·h for Grade 60). Design the steel for the moment, then provide at least the minimum.",
    },
    { kind: "heading", text: "Worked example — design (BS 8110-1 §3.11)" },
    {
      kind: "worked",
      example: PAD_FOOTING_EXAMPLE,
      note: "A 1200 kN column on 150 kPa ground, 400 × 400 mm column, d = 550 mm, h = 650 mm: A_req = 8.000 m² → a 2850 × 2850 mm pad, q = 147.74 kPa (U = 0.985, bearing governs). The face moment is 110.849 kN·m/m; flexure needs 530.4 mm²/m but the Table 3.25 minimum of 845.0 mm²/m governs. One-way shear 284.2 kN < V_Rd = 520.7 kN; punching 0.1284 MPa < v_c = 0.3322 MPa on the 1.5d perimeter.",
    },
    { kind: "heading", text: "Shear: one-way and punching" },
    {
      kind: "prose",
      text: "A pad footing is checked in shear two ways. **One-way (beam) shear** is checked at a section one effective depth from the column face, carrying the pressure on the strip beyond it, against the concrete-alone resistance (no shear reinforcement in a pad). **Punching (two-way) shear** is checked on a perimeter around the column — at 1.5d for BS 8110 (square corners), at 2d for EC2 (rounded corners, β = 1.15 for a concentric interior load), at d/2 for ACI — against the concrete punching resistance, with the load inside the perimeter deducted from the demand. The shear at the column face itself is also checked against the code's crushing limit.",
    },
    {
      kind: "math",
      latex: "V_{Ed} = q\\\\,B\\\\,(l_c - d), \\\\qquad v_{Ed} = \\\\dfrac{\\\\beta\\\\,V_{Ed,net}}{u_1\\\\,d}",
      caption: "One-way shear at d from the face, and the punching stress on the critical perimeter (β = 1 for BS 8110 and ACI; 1.15 for EC2 interior columns).",
    },
    {
      kind: "callout",
      tone: "warn",
      title: "No shear reinforcement — and no moment",
      text: "This module carries shear in the concrete alone: if any shear check fails, deepen the footing (or enlarge the plan) rather than adding links. And the scope is a concentric axial load with uniform pressure — a footing with moment or eccentricity needs a different calculation, not this one.",
    },
    { kind: "heading", text: "The same footing to Eurocode 2" },
    {
      kind: "worked",
      example: PAD_FOOTING_EC2_EXAMPLE,
      note: "The identical 1200 kN / 2850 × 2850 mm footing to EC2: the same face moment (110.849 kN·m/m), flexure needing 487.9 mm²/m but the §9.2.1.1 minimum of 828.4 mm²/m governing, one-way resistance 609.9 kN set by v_min, and punching 0.0494 MPa against 0.3891 MPa — much lower than the BS 8110 value because the control perimeter sits at 2d, enclosing more area. Bearing still governs at U = 0.985.",
    },
    { kind: "heading", text: "The same footing to ACI 318" },
    {
      kind: "prose",
      text: "ACI 318 Chapter 13 uses the Whitney block for flexure, the §13.3.3.2 minimum (0.0018·b·h for Grade 60 steel), one-way shear from Table 22.5.5.1(c) with λ_s = 1.0 for footings (§13.2.6.2), and punching on the d/2 perimeter with φ = 0.75. The plan and the face moment are identical — only the resistances and the minimum steel change.",
    },
    {
      kind: "worked",
      example: PAD_FOOTING_ACI_EXAMPLE,
      note: "The identical footing to ACI 318: flexure needs 537.5 mm²/m but the §13.3.3.2 minimum of 1170.0 mm²/m governs — the heaviest minimum of the three codes. One-way φV_c = 546.6 kN and punching φv_c = 1.3556 MPa against v_u = 0.5104 MPa are both comfortable; bearing still governs at U = 0.985.",
    },
  ],
});

// Ch. RC slab — struct.rc_slab — BS 8110-1 / BS EN 1992-1-1 / ACI 318
const RC_SLAB = defineGuide({
  slug: "rc-slab",
  title: "RC slab — one-way design & punching check (BS 8110, Eurocode 2 & ACI 318)",
  domain: "structural",
  icon: "cube",
  status: "grounded",
  summary:
    "Design or check a one-way spanning solid RC slab as a 1 m wide strip: the moments and shear from the support condition, the main steel for the governing moment, the code minimum and distribution steel, one-way shear at the support and the deflection check — to BS 8110-1 §3.5, Eurocode 2 §§6.1/6.2.2/7.4.2/9.3.1.1, or ACI 318 Chapter 7 — with an internal slab–column punching check when a column load is supplied.",
  standards: ["BS 8110-1", "BS EN 1992-1-1", "ACI 318"],
  methodKey: "struct.rc_slab",
  blocks: [
    { kind: "heading", text: "One-way slab as a 1 m strip" },
    {
      kind: "prose",
      text: "A one-way slab carries its load to the supports in one direction, so it is designed as a 1 m wide strip of slab — a beam of width 1000 mm whose load is the design pressure w_Ed in kN/m². The strip's moments and shear come from elastic analysis of a single span with the stated support condition: simply supported (wL²/8 at midspan), one end continuous (wL²/8 at the support, 9wL²/128 in the span), both ends continuous (wL²/12 at the supports, wL²/24 in the span) or cantilever (wL²/2 at the support). Continuous multi-span coefficient tables are not applied — a genuinely continuous slab needs its own analysis.",
    },
    {
      kind: "math",
      latex: "M = c\\\\,w\\\\,L^{2}, \\\\qquad V = c_V\\\\,w\\\\,L",
      caption: "Design moment and shear on the 1 m strip: c and c_V are the elastic coefficients for the support condition (1/8 and 1/2 for a simply supported span).",
    },
    {
      kind: "params",
      title: "Nomenclature",
      parameters: [
        { symbol: "L", name: "Effective span", role: "given", unit: "mm" },
        { symbol: "w_{Ed}", name: "Total design load, including self-weight", role: "given", unit: "kN/m²" },
        { symbol: "d, h", name: "Effective depth & overall depth", role: "given", unit: "mm" },
        { symbol: "M_{Ed}", name: "Design moment (governing, span or support)", role: "derived", unit: "kN·m/m" },
        { symbol: "A_s", name: "Required main steel (per metre)", role: "derived", unit: "mm²/m" },
        { symbol: "A_{s,trans}", name: "Transverse / distribution steel (per metre)", role: "derived", unit: "mm²/m" },
        { symbol: "V_{Ed}, V_{Rd}", name: "One-way shear demand & resistance", role: "derived", unit: "kN/m" },
        { symbol: "d_{req}", name: "Required effective depth (flexure + deflection)", role: "derived", unit: "mm" },
        { symbol: "v_{Ed}, v_{Rd}", name: "Punching shear stress & resistance", role: "derived", unit: "MPa" },
        { symbol: "N_{Ed}, b_c", name: "Column load & width (punching check)", role: "given", unit: "kN, mm" },
        { symbol: "U", name: "Governing utilisation", role: "derived", unit: "" },
      ],
    },
    { kind: "heading", text: "Flexure and the minimum steel" },
    {
      kind: "prose",
      text: "Flexure on the strip is the beam K-method on a 1000 mm wide section: the demand ratio K against the balanced limit K′, the lever arm z, and A_s = M/(f_yd·z). The steel is then checked against the code minimum — and, as in a pad footing, the minimum often governs: BS 8110 Table 3.25 (0.13% of the gross section for f_y = 460), EC2 §9.2.1.1, or ACI 318 §7.6.1.1 (0.0018·b·h for Grade 60 steel). The distribution steel across the strip is the same Table 3.25 minimum for BS 8110, 20% of the main steel for EC2 (§9.3.1.1(2)), and the §24.4.3.2 shrinkage-and-temperature steel for ACI.",
    },
    {
      kind: "math",
      latex: "K = \\\\dfrac{M}{b\\\\,d^{2}\\\\,f_{cu}}, \\\\qquad z = d\\\\left[0.5 + \\\\sqrt{0.25 - \\\\dfrac{K}{0.9}}\\\\right] \\\\le 0.95d, \\\\qquad A_s = \\\\dfrac{M}{f_{yd}\\\\,z}",
      caption: "The K-method on the 1 m strip (BS 8110 form; EC2 and ACI use the same moment with their own block).",
    },
    {
      kind: "callout",
      tone: "warn",
      title: "The design load already includes self-weight",
      text: "w_Ed is the total design load per square metre including the slab self-weight — the module does not add it, because in design mode the depth is part of the answer and the self-weight depends on it. Add the slab's own weight (24 kN/m³ times the depth) to the factored imposed and dead loads before entering w_Ed.",
    },
    { kind: "heading", text: "Worked example — design (BS 8110-1 §3.5)" },
    {
      kind: "worked",
      example: RC_SLAB_EXAMPLE,
      note: "A simply supported 4000 mm slab under 12 kN/m², d = 185 mm, h = 210 mm: M_Ed = 24.000 kN·m/m, K = 0.0234 < K′ = 0.1558, so flexure needs 341.4 mm²/m — above the Table 3.25 minimum of 273.0 mm²/m, which is also the distribution steel. One-way shear 24.0 kN/m < V_Rd = 85.8 kN/m; deflection allows L/d = 30.72 against an actual 21.62 (utilisation 0.704, governing); the required depth is 148.7 mm.",
    },
    { kind: "heading", text: "One-way shear and deflection" },
    {
      kind: "prose",
      text: "One-way shear is checked at the support against the concrete-alone resistance — no shear reinforcement in a slab — and the check is conservative: no deduction is made for the load within d of the support. Deflection is checked three different ways by the three codes: BS 8110 by the span/effective-depth ratio (basic ratio from Table 3.9 — 20 for a simply supported span — modified by the Table 3.10 factor, which depends on the steel stress and the moment), Eurocode 2 by the limiting l/d ratio of §7.4.2 (Eqs 7.16a/b, capped at 40K), and ACI 318 by the minimum overall thickness of Table 7.3.1.1 (ℓ/20 for a simply supported slab, adjusted for f_y ≠ 420 MPa). The required depth d_req is the larger of the flexure depth and the deflection depth, found by bisection.",
    },
    {
      kind: "math",
      latex: "V_{Rd} = v_c\\\\,b\\\\,d, \\\\qquad \\\\dfrac{L}{d} \\\\le \\\\text{basic} \\\\times MF",
      caption: "One-way shear resistance, and the BS 8110 deflection check — the basic ratio times the Table 3.10 modification factor.",
    },
    { kind: "heading", text: "The same slab to Eurocode 2" },
    {
      kind: "worked",
      example: RC_SLAB_EC2_EXAMPLE,
      note: "The identical 4000 mm slab to EC2: the same moment (24.000 kN·m/m), flexure needing 314.1 mm²/m against a §9.2.1.1 minimum of 278.6 mm²/m, transverse steel 62.8 mm²/m (20% of the main steel), one-way resistance 100.3 kN/m set by v_min, and the §7.4.2 deflection ratio capped at 40K — allowable l/d = 40.00 against an actual 21.62 (utilisation 0.541). The required depth is 128.6 mm.",
    },
    { kind: "heading", text: "The same slab to ACI 318" },
    {
      kind: "prose",
      text: "ACI 318 Chapter 7 uses the Whitney block for flexure, the §7.6.1.1 minimum (0.0018·b·h for Grade 60 steel), one-way shear from Table 22.5.5.1 Eq (c) with the size factor λ_s, and the Table 7.3.1.1 minimum thickness for deflection. The moment is identical — only the steel, the resistances and the deflection check change.",
    },
    {
      kind: "worked",
      example: RC_SLAB_ACI_EXAMPLE,
      note: "The identical slab to ACI 318: flexure needs 348.6 mm²/m but the §7.6.1.1 minimum of 378.0 mm²/m governs — and is also the §24.4.3.2 shrinkage-and-temperature steel. One-way φV_c = 63.6 kN/m; the minimum thickness is h_min = 200 mm against h = 210 mm (utilisation 0.952, governing); the required depth is 175.0 mm.",
    },
    { kind: "heading", text: "Punching at an internal column" },
    {
      kind: "prose",
      text: "Where a flat slab meets a column, the column load punches through the slab on a critical perimeter around the column — at 1.5d for BS 8110 (square corners), at 2d for EC2 (rounded corners, β = 1.15 for a concentric interior load), at d/2 for ACI (φ = 0.75). The check is optional: supply the column load N_Ed and the column width b_c and the engine checks it; leave them out and the slab is designed as a one-way strip only. Only internal columns are covered — an edge or corner column, or moment transfer at the connection, needs a different calculation.",
    },
    { kind: "heading", text: "Two-way flat plate — the ACI 318 Direct Design Method" },
    {
      kind: "prose",
      text: "A flat plate designed to ACI 318 does not use coefficient tables — it uses the Direct Design Method (§8.10), a floor-system method: the total factored static moment for one direction, M_o = q_u·l_2·l_n²/8, is first distributed along the span and then across the strip. The method only applies to a regular floor: at least three continuous spans in each direction, rectangular panels with longer/shorter ≤ 2.0, successive spans within one-third of the longer, columns offset at most 10% of the span, gravity loads only, uniformly distributed, and unfactored L/D ≤ 2. Along the span (§8.10.4) an interior span takes negative 0.65·M_o and positive 0.35·M_o; an end span of a flat plate without an edge beam takes exterior negative 0.26·M_o, positive 0.52·M_o and interior negative 0.70·M_o (Table 8.10.4.2). Across the strip (§8.10.5/§8.10.6, no beams) the column strip — 0.25·l_1 or 0.25·l_2 each side of the column centreline, whichever is smaller — takes 1.00 of the exterior negative, 0.60 of the positive and 0.75 of the interior negative moments; the middle strip takes the remainder. Steel is sized per strip location by the Whitney block (φ = 0.90, verified tension-controlled), with the §8.6.1.1 minimum of 0.0018·b·h; beam shear (Table 22.5.5.1(c)) and punching shear at the interior column (Table 22.6.5.2) are checked, and Table 8.3.1.1 sets the minimum thickness. One run designs one direction — run it again with l1 and l2 swapped for the other direction. The BS 8110 two-way coefficient tables (Tables 3.13/3.14) are a different method for a single panel, covered in the Learn course; EC2 has no coefficient method for two-way slabs (EN 1992-1-1 Annex I requires a proven analysis).",
    },
    {
      kind: "math",
      latex: "M_o = \\\\dfrac{q_u\\\\\\\\,l_2\\\\\\\\,l_n^{2}}{8}, \\\\\\\\qquad M_{neg,int} = 0.65\\\\\\\\,M_o, \\\\\\\\qquad M_{pos,int} = 0.35\\\\\\\\,M_o",
      caption: "Total factored static moment and its longitudinal distribution (ACI 318-19 §8.10.3.2/§8.10.4) — end-span factors for a flat plate without edge beam are 0.26/0.52/0.70 (Table 8.10.4.2).",
    },
    {
      kind: "worked",
      example: RC_SLAB_DDM_EXAMPLE,
      note: "SkyCiv's ACI 318-19 example: a flat plate 6000 × 4000 mm, 500 mm square columns, no beams, q_u = 12.56 kN/m² (D = 7.8, L = 2.0 kN/m²), 3 × 3 spans, h = 200 mm, d = 170 mm, f′c = 25 MPa, f_y = 420 MPa. l_n = 5500 mm, so M_o = 189.97 kN·m; the end-span totals are 49.39 / 98.78 / 132.98 kN·m and the interior-span totals 123.48 / 66.49 kN·m. The column strip (2000 mm) takes 0.75 of the interior negative, 99.73 kN·m, and its steel governs at 1629.2 mm². Beam shear 129.62 kN < φV_c = 254.42 kN (Table 22.5.5.1 row (c) — SkyCiv prints 433.50 kN, the row-(a) value); punching shear 295.80 kN < φV_c = 563.80 kN; the minimum thickness (5500/30 = 183.3 mm against h = 200 mm) governs the utilisation at 0.917.",
    },
    {
      kind: "callout",
      tone: "warn",
      title: "What this module does not do",
      text: "Two-way slab moments are now computed by the RC slab — two-way method (BS 8110 Tables 3.13/3.14 only) and the RC slab — two-way design (ACI Direct Design Method) method — but the EC2 analysis approach is still out of scope, because EN 1992-1-1 publishes no coefficient table for two-way slabs. The DDM is flat plate without beams and exterior edge without edge beam: slabs with beams, drop panels, moment transfer to columns and the Equivalent Frame Method are out of scope. Prestressing, openings, edge/corner punching and moment transfer are likewise out of scope; a slab that needs any of those needs a fuller design, not this strip.",
    },
  ],
});

// Ch. Steel beam — struct.steel_beam — BS 5950-1 / BS EN 1993-1-1 / AISC 360
const STEEL_BEAM = defineGuide({
  slug: "steel-beam",
  title: "Steel beam — bending, buckling & deflection (BS 5950-1, Eurocode 3 & AISC 360)",
  domain: "structural",
  icon: "cube",
  status: "grounded",
  summary:
    "Bending, shear and deflection of a hot-rolled I-section beam under a uniformly distributed vertical load — cross-section resistance, lateral-torsional buckling over the unrestrained length, and the deflection check — to BS 5950-1 §4.2/§4.3.6, Eurocode 3 §§6.2/6.3.2, or AISC 360 Chapters F/G — with a design mode that returns the required plastic section modulus and second moment of area.",
  standards: ["BS 5950-1", "BS EN 1993-1-1", "AISC 360"],
  methodKey: "struct.steel_beam",
  blocks: [
    { kind: "heading", text: "A beam that can buckle sideways" },
    {
      kind: "prose",
      text: "A steel beam in bending rarely fails by the cross-section yielding — it fails by buckling sideways first. The compression flange, pushed sideways by the bending, drags the whole section out of plane and twists it: lateral-torsional buckling. So a beam is checked three ways at once: the cross-section in bending and shear, the member against lateral-torsional buckling over the unrestrained length between points of lateral restraint, and the deflection under the service load. This module does all three, for a hot-rolled I-section under a uniformly distributed vertical load, on a single span with the stated support condition. The section properties are typed in from the published tables (BS 4-1 / the Blue Book, or the AISC Steel Manual) — there is no section database, so the numbers checked are the numbers you entered.",
    },
    {
      kind: "math",
      latex: "M = c\\\\,w\\\\,L^{2}, \\\\qquad V = c_V\\\\,w\\\\,L",
      caption: "Design moment and shear on the span: c and c_V are the elastic coefficients for the support condition (1/8 and 1/2 for a simply supported span).",
    },
    {
      kind: "params",
      title: "Nomenclature",
      parameters: [
        { symbol: "L", name: "Span", role: "given", unit: "mm" },
        { symbol: "L_b", name: "Unrestrained length for lateral-torsional buckling", role: "given", unit: "mm" },
        { symbol: "w_{Ed}", name: "Total design load, including self-weight", role: "given", unit: "kN/m" },
        { symbol: "w_{SLS}", name: "Serviceability load (deflection check)", role: "given", unit: "kN/m" },
        { symbol: "D, b_f, t_f, t_w", name: "Section depth, flange width, flange and web thickness", role: "given", unit: "mm" },
        { symbol: "S_x, Z_x", name: "Plastic and elastic section modulus (major axis)", role: "given", unit: "mm³" },
        { symbol: "I_x, I_y, r_y", name: "Second moments of area and minor-axis radius of gyration", role: "given", unit: "mm⁴, mm" },
        { symbol: "J, C_w", name: "Torsion and warping constants (LTB only)", role: "given", unit: "mm⁴, mm⁶" },
        { symbol: "M_{Ed}, V_{Ed}", name: "Design moment and shear", role: "derived", unit: "kN·m, kN" },
        { symbol: "M_{Rd}, V_{Rd}", name: "Moment and shear resistance", role: "derived", unit: "kN·m, kN" },
        { symbol: "M_{b,Rd}", name: "Lateral-torsional buckling resistance", role: "derived", unit: "kN·m" },
        { symbol: "S_{req}, I_{req}", name: "Required plastic modulus and second moment of area (design mode)", role: "derived", unit: "mm³, mm⁴" },
        { symbol: "\\delta", name: "Deflection under the service load", role: "derived", unit: "mm" },
        { symbol: "U", name: "Governing utilisation", role: "derived", unit: "" },
      ],
    },
    { kind: "heading", text: "Cross-section: bending and shear" },
    {
      kind: "prose",
      text: "The section is classified first — the flange outstand and the web slenderness against the code's limits (BS 5950 Table 11, EC3 Table 5.2, AISC Table B4.1b) — because the class decides which resistance applies. A class 1 or 2 section reaches its plastic moment (BS 5950 M_c = p_y·S, capped at 1.2·p_y·Z for a simply supported beam or cantilever; EC3 M_c,Rd = W_pl·f_y/γ_M0; AISC M_p = F_y·Z_x with φ_b = 0.90); a class 3 section is limited to first yield (M_c = p_y·Z, or W_el·f_y/γ_M0). Shear is the web alone: BS 5950 P_v = 0.6·p_y·A_v with A_v = t·D, EC3 V_pl,Rd = A_v·(f_y/√3)/γ_M0, AISC V_n = 0.6·F_y·A_w·C_v1 with φ_v = 0.90. When the shear is high — above 0.6·P_v for BS 5950, above 0.5·V_pl,Rd for EC3 — the moment resistance is reduced for the shear it already carries (§4.2.5.3, §6.2.8). A class 4 section, or a web slender enough to need a shear-buckling check, fails honestly instead of being given an effective section it does not have.",
    },
    {
      kind: "math",
      latex: "M_c = p_y\\\\,S \\\\le 1.2\\\\,p_y\\\\,Z, \\\\qquad P_v = 0.6\\\\,p_y\\\\,A_v, \\\\qquad A_v = t\\\\,D",
      caption: "BS 5950 moment capacity (simply supported cap) and shear capacity on the rolled I-section.",
    },
    {
      kind: "callout",
      tone: "warn",
      title: "The design load already includes self-weight",
      text: "w_Ed is the total design load including the beam self-weight — the module does not add it, because in design mode the section is part of the answer and the self-weight depends on it. Add the beam's own weight to the factored imposed and dead loads before entering w_Ed.",
    },
    { kind: "heading", text: "Worked example — check (BS 5950-1 §4.2/§4.3.6)" },
    {
      kind: "worked",
      example: STEEL_BEAM_EXAMPLE,
      note: "A UB 457×191×67 in S275, simply supported over 6000 mm (unrestrained for the full span) under 30 kN/m: M_Ed = 135.000 kN·m, V_Ed = 90.0 kN. Class 1, so M_c = 404.5 kN·m and P_v = 635.9 kN — both comfortable. Buckling is the story: λ_LT = 112.7, p_b = 105.2 MPa (Annex B.2.1), M_b = 154.8 kN·m over m_LT = 0.925 → M_b/m_LT = 167.3 kN·m, utilisation 0.807, governing. Deflection 5.604 mm against L/360 = 16.67 mm.",
    },
    { kind: "heading", text: "Lateral-torsional buckling" },
    {
      kind: "prose",
      text: "Buckling is where the three codes diverge most. BS 5950 builds a slenderness λ_LT = u·v·λ·√β_w from the effective length over the minor-axis radius of gyration (with the conservative u = 0.9, x = D/T), turns it into a bending strength p_b on the Annex B.2.1 Perry–Robertson curve, and divides the buckling moment by m_LT — the Table 18 factor for the shape of the moment diagram (0.925 for a simply supported beam under a uniform load, 1.00 for a cantilever). Eurocode 3 instead finds the elastic critical moment M_cr (NCCI SN003a, load at the top flange — the destabilising case), turns it into a non-dimensional slenderness λ_LT, and reads a reduction factor χ_LT off the UK National Annex buckling curve (curve c for this section, α_LT = 0.49), modified by the f-factor for the moment distribution. AISC 360 compares the unrestrained length with the limiting lengths L_p and L_r: short enough and the full plastic moment applies, between them the strength interpolates (F2-2), past L_r it is elastic (F2-3, with C_b from Eq. F1-1 for the moment diagram) — and flange local buckling (F3) can govern instead. Whichever code, restrain the compression flange fully and the buckling check disappears: M_b,Rd = M_Rd. The hogging region of a continuous beam needs its own restraint check at the supports — the check here uses the span moment diagram and the unrestrained length supplied.",
    },
    {
      kind: "math",
      latex: "\\\\lambda_{LT} = u\\\\,v\\\\,\\\\lambda\\\\sqrt{\\\\beta_w}, \\\\qquad M_b = \\\\dfrac{p_b\\\\,S_x}{m_{LT}}, \\\\qquad M_{cr} = C_1\\\\dfrac{\\\\pi^{2}EI_z}{(kL)^{2}}\\\\left\\\\{\\\\sqrt{\\\\left(\\\\dfrac{k}{k_w}\\\\right)^{2}\\\\dfrac{I_w}{I_z} + \\\\dfrac{(kL)^{2}GI_t}{\\\\pi^{2}EI_z} + (C_2 z_g)^{2}} - C_2 z_g\\\\right\\\\}",
      caption: "BS 5950 buckling slenderness and moment (left), and the SN003a elastic critical moment behind the Eurocode check (right).",
    },
    {
      kind: "callout",
      tone: "warn",
      title: "A long beam is a buckling problem, not a bending problem",
      text: "On a 6 m span this UB's cross-section could carry 404.5 kN·m but buckling caps it at 167.3 kN·m (BS 5950) — less than half. Restrain the compression flange (a slab on top, or bracing at intervals) and the same beam carries far more: with full restraint the utilisation here falls to 0.336, governed by deflection. Shortening the unrestrained length is usually cheaper than upsizing the section.",
    },
    { kind: "heading", text: "The same beam to Eurocode 3" },
    {
      kind: "worked",
      example: STEEL_BEAM_EC3_EXAMPLE,
      note: "The identical beam to EC3: the same moment (135.000 kN·m) and the same cross-section resistance (404.5 kN·m), shear 649.9 kN, and buckling 194.5 kN·m — M_cr = 194.5 kN·m, λ_LT = 1.4422, curve c, χ_LT = 0.48500, χ_LT,mod = 0.48079 (capped at 1/λ_LT², so M_b,Rd equals M_cr here). Utilisation 0.694, governing — the Eurocode gives this beam more room than BS 5950 at this slenderness.",
    },
    { kind: "heading", text: "The same beam to AISC 360" },
    {
      kind: "prose",
      text: "AISC 360 uses the same section in the higher A992 grade (F_y = 345 MPa), so the plastic moment is larger (507.5 kN·m) — but the 6 m unrestrained length puts the beam past L_r = 4982.3 mm into elastic lateral-torsional buckling (F2-3), with C_b = 1.136 for the uniform-load moment diagram and F_cr = 202.8 MPa. The flange and web are both compact, so F3 does not reduce the strength, and shear (§G2.1, no stiffeners) is comfortable at φ_v·V_n = 718.0 kN.",
    },
    {
      kind: "worked",
      example: STEEL_BEAM_AISC_EXAMPLE,
      note: "The identical beam to AISC 360: φ_b·M_n = 236.6 kN·m governs the utilisation at 0.571 — the kindest of the three codes here, because φ_b = 0.90 sits on the higher F_y and the elastic LTB curve runs above the BS 5950 Perry curve at this length. Deflection 5.744 mm (0.345); the required plastic modulus is Z_req = 434783 mm³.",
    },
    { kind: "heading", text: "Deflection and sizing a section" },
    {
      kind: "prose",
      text: "Deflection is the serviceability check: δ = k·w_SLS·L⁴/(E·I_x) against the project limit, L/360 by default. BS 5950 Table 8 suggests L/360 for beams carrying plaster or a brittle finish and L/200 otherwise; EC3 §7.2 and AISC Chapter L leave the limit to the National Annex or the building code, so it is a project input here. Design mode turns the problem around: from the span and loads it returns the required plastic section modulus S_req (the cross-section level — LTB not included) and the required second moment of area I_req, so the user can pick a section that meets both and re-run it in check mode, where buckling may still govern.",
    },
    {
      kind: "math",
      latex: "\\\\delta = \\\\dfrac{k\\\\,w_{SLS}\\\\,L^{4}}{E\\\\,I_x} \\\\le \\\\dfrac{L}{\\\\text{limit}}, \\\\qquad S_{req} = \\\\dfrac{M_{Ed}}{p_y}, \\\\qquad I_{req} = \\\\dfrac{k\\\\,w_{SLS}\\\\,L^{3}\\\\,(\\\\text{limit})}{E}",
      caption: "Deflection, the required plastic modulus and the required second moment of area (k = 5/384 simply supported).",
    },
    {
      kind: "callout",
      tone: "warn",
      title: "What this module does not do",
      text: "Connections, combined axial load and bending, torsion, web openings, cold-formed sections and fire design are all out of scope — a beam that needs any of those needs a fuller design, not this check. So is shear buckling (BS 5950 §4.4.5, EN 1993-1-5, AISC Chapter G beyond §G2.1): a web slender enough to need it fails honestly instead of being given a resistance it does not have — the gate is d/t ≤ 70ε for a rolled section and 62ε for a welded one (BS 5950-1 §4.2.3, ε = √(275/p_y)).",
    },
  ],
});

// Ch. RC beam shear — struct.rc_beam_shear — BS EN 1992-1-1 / ACI 318
const RC_BEAM_SHEAR = defineGuide({
  slug: "rc-beam-shear",
  title: "RC beam shear (Eurocode 2 & ACI 318)",
  domain: "structural",
  icon: "cube",
  status: "grounded",
  summary:
    "The shear strength of a reinforced-concrete section — the internal truss that carries shear, the vertical links that act as its ties, and the concrete web that forms its struts. Design a section for a given shear to size the links, or check the resistance of a section with given links; by Eurocode 2's variable-strut-inclination truss or ACI 318's V_c + V_s model.",
  standards: ["BS EN 1992-1-1", "ACI 318"],
  methodKey: "struct.rc_beam_shear",
  blocks: [
    { kind: "heading", text: "Shear as a truss" },
    {
      kind: "prose",
      text: "After a beam cracks diagonally, it carries shear not as a solid body but as an internal **truss**. The top of the section is a compression chord, the longitudinal tension steel is the bottom chord, the concrete between the diagonal cracks forms inclined **struts**, and the vertical shear links are the **ties** that hang the load between the chords. Both Eurocode 2 and ACI 318 size the shear reinforcement from this picture — they differ only in how the strut angle and the concrete contribution are handled.",
    },
    {
      kind: "params",
      title: "Nomenclature",
      parameters: [
        { symbol: "b_w", name: "Web width (shear-carrying)", role: "given", unit: "mm" },
        { symbol: "d", name: "Effective depth to tension steel", role: "given", unit: "mm" },
        { symbol: "V_{Ed}\\,/\\,V_u", name: "Design shear (demand)", role: "given", unit: "kN" },
        { symbol: "A_{sw}, s", name: "Link area per set & spacing", role: "given", unit: "mm², mm" },
        { symbol: "f_{ck}\\,/\\,f'_c", name: "Characteristic / specified concrete strength", role: "given", unit: "MPa" },
        { symbol: "f_{ywk}\\,/\\,f_{yt}", name: "Characteristic / specified link yield", role: "given", unit: "MPa" },
        { symbol: "z", name: "Lever arm for shear (≈ 0.9d)", role: "derived", unit: "mm" },
        { symbol: "\\theta", name: "Strut inclination (EC2)", role: "derived", unit: "°" },
        { symbol: "V_{Rd,max}", name: "Web-crushing (strut) limit", role: "derived", unit: "kN" },
        { symbol: "V_{Rd}\\,/\\,\\phi V_n", name: "Shear resistance", role: "derived", unit: "kN" },
        { symbol: "A_{sw}/s", name: "Required link intensity", role: "derived", unit: "mm²/mm" },
        { symbol: "V_c, V_s", name: "Concrete & stirrup contributions (ACI)", role: "derived", unit: "kN" },
      ],
    },
    { kind: "heading", text: "Eurocode 2 — the variable-strut-inclination truss" },
    {
      kind: "prose",
      text: "EC2 (§6.2.3) lets the designer **choose** the strut angle θ within 21.8° ≤ θ ≤ 45° (i.e. 1.0 ≤ cot θ ≤ 2.5). A flatter strut (larger cot θ) crosses more links, so more of them share the shear and less steel is needed — provided the concrete struts do not crush. The design therefore uses the flattest strut (θ = 21.8°, cot θ = 2.5) whenever the web-crushing limit V_Rd,max allows, and steepens it only if the demand approaches that limit.",
    },
    {
      kind: "math",
      latex: "z \\approx 0.9\\,d, \\qquad V_{Rd,s} = \\dfrac{A_{sw}}{s}\\,z\\,f_{ywd}\\,\\cot\\theta, \\qquad V_{Rd,max} = \\dfrac{\\alpha_{cw}\\,b_w\\,z\\,\\nu_1\\,f_{cd}}{\\cot\\theta + \\tan\\theta}",
      caption: "The lever arm, the link (tie) resistance and the web-crushing (strut) limit; ν₁ = 0.6(1 − f_ck/250).",
    },
    {
      kind: "callout",
      tone: "warn",
      title: "The web can crush",
      text: "If the demand exceeds V_Rd,max even at θ = 45°, the concrete struts crush before the links can yield — no amount of shear reinforcement helps, and the section must be made larger or the concrete strengthened. The engine reports this honestly rather than returning an unattainable link spacing.",
    },
    { kind: "heading", text: "Worked example — required links (EC2)" },
    {
      kind: "worked",
      example: RC_BEAM_SHEAR_EXAMPLE,
      note: "Live output of the struct.rc_beam_shear module: a 300 × 500 C30 section under V_Ed = 400 kN. d = 450 mm is the effective depth (500 mm total depth less 50 mm cover); never use the total depth as d. With α_cc = 0.85 (UK National Annex), V_Rd,max = 376.06 kN at the flattest strut (cot θ = 2.5) — below the 400 kN demand — so the strut steepens to θ = 23.59° (cot θ = 2.290), and A_sw/s = V_Ed/(z·f_ywd·cot θ) = 0.9921 mm²/mm — above the code minimum 0.2629.",
    },
    { kind: "heading", text: "Checking a section (the inverse problem)" },
    {
      kind: "prose",
      text: "Analysis reverses the question: the links are given and the shear resistance is the unknown. The links act as the ties (resistance V_Rd,s) while the web concrete forms the struts (crushing limit V_Rd,max); the shear resistance is the smaller of the two. If the links govern the section is under-reinforced in shear and can be strengthened; if the web-crushing limit governs the section is at its concrete ceiling.",
    },
    {
      kind: "math",
      latex: "V_{Rd} = \\min\\!\\big(V_{Rd,s},\\; V_{Rd,max}\\big)",
      caption: "The shear resistance is the lesser of the link-tie resistance and the web-crushing limit.",
    },
    {
      kind: "worked",
      example: RC_BEAM_SHEAR_CAPACITY_EXAMPLE,
      note: "The inverse of the design example on the same 300 × 500 C30 section (d = 450 mm): links A_sw = 157 mm² at s = 200 mm give A_sw/s = 0.785 mm²/mm, so V_Rd,s = 345.60 kN governs over V_Rd,max = 376.04 kN and V_Rd = 345.60 kN.",
    },
    { kind: "heading", text: "The other code: ACI 318" },
    {
      kind: "prose",
      text: "ACI 318 (§22.5) fixes the strut at 45° and splits the resistance into a concrete contribution V_c and a stirrup contribution V_s, reducing the nominal total by φ = 0.75. The concrete carries V_c = 0.17·λ·√f′_c·b_w·d; the stirrups make up the balance V_s = V_u/φ − V_c, giving the required intensity A_v/s = V_s/(f_yt·d). V_s is capped at 0.66√f′_c·b_w·d — ACI's equivalent of the web-crushing limit.",
    },
    {
      kind: "math",
      latex: "V_c = 0.17\\,\\lambda\\sqrt{f'_c}\\,b_w\\,d, \\qquad V_s = \\dfrac{V_u}{\\phi} - V_c, \\qquad \\dfrac{A_v}{s} = \\dfrac{V_s}{f_{yt}\\,d}",
      caption: "ACI 318 §22.5: the concrete contribution, the required stirrup shear and the stirrup intensity.",
    },
    {
      kind: "worked",
      example: RC_BEAM_SHEAR_ACI_EXAMPLE,
      note: "The same 300 × 500 section (d = 450 mm) under V_u = 400 kN to ACI 318: V_c = 0.17√30·300·450 = 125.70 kN, V_s = 400/0.75 − 125.70 = 407.63 kN, and A_v/s = V_s/(f_yt·d) = 1.8117 mm²/mm — a useful side-by-side with the EC2 A_sw/s = 0.9921 on the identical section (ACI's fixed 45° strut needs far more steel than EC2's flat strut).",
    },
    {
      kind: "figure",
      title: "Shear truss (EC2, θ = 23.59°)",
      caption:
        "The strut-and-tie model of the worked EC2 section: the compression and tension chords z apart, the concrete struts inclined at θ = 23.59°, and the vertical links as the ties carrying V_Rd = 400 kN.",
      plot: RC_BEAM_SHEAR_EXAMPLE.plot as PlotSpec,
    },
  ],
});

// Ch. Manning open-channel flow — hyd.manning — Chow
const MANNING = defineGuide({
  slug: "manning-open-channel-flow",
  title: "Uniform flow by the Manning equation",
  domain: "hydraulics",
  icon: "activity",
  status: "grounded",
  summary:
    "Steady uniform flow in any prismatic open channel — rectangular, triangular, trapezoidal or a circular pipe running part-full. The section geometry gives the area and hydraulic radius, the Manning equation gives the velocity and discharge, and the Froude number classifies the regime. Solve for whichever quantity is unknown: discharge from a depth, the normal depth from a discharge (by iteration), or the bed slope or roughness by back-calculation.",
  standards: ["Chow — Open-Channel Hydraulics"],
  methodKey: "hyd.manning",
  blocks: [
    { kind: "heading", text: "Uniform flow" },
    {
      kind: "prose",
      text: "In **uniform (normal) flow** the water surface runs parallel to the channel bed: gravity driving the flow is exactly balanced by boundary friction, so the depth is constant. Manning's empirical resistance law relates the mean velocity to the channel's hydraulic radius, its slope, and a roughness coefficient n that captures the boundary material.",
    },
    {
      kind: "params",
      title: "Nomenclature",
      parameters: [
        { symbol: "b", name: "Channel bottom width (0 for a triangle)", role: "given", unit: "m" },
        { symbol: "y", name: "Flow (normal) depth", role: "given", unit: "m" },
        { symbol: "z", name: "Side slope (H per unit V; 0 for a rectangle)", role: "given", unit: "" },
        { symbol: "D", name: "Pipe diameter (circular section)", role: "given", unit: "m" },
        { symbol: "n", name: "Manning roughness coefficient", role: "given", unit: "" },
        { symbol: "S", name: "Channel bed slope", role: "given", unit: "m/m" },
        { symbol: "\\theta", name: "Fill (subtended) angle of a part-full pipe", role: "derived", unit: "rad" },
        { symbol: "A", name: "Flow cross-sectional area", role: "derived", unit: "m²" },
        { symbol: "R", name: "Hydraulic radius (A/P)", role: "derived", unit: "m" },
        { symbol: "Q", name: "Discharge", role: "derived", unit: "m³/s" },
        { symbol: "y_n", name: "Normal depth (when solved from a discharge)", role: "derived", unit: "m" },
        { symbol: "Fr", name: "Froude number", role: "derived", unit: "" },
      ],
    },
    { kind: "heading", text: "Geometry, velocity, discharge" },
    {
      kind: "prose",
      text: "For a trapezoidal channel the area and wetted perimeter come from the geometry; their ratio is the hydraulic radius. Manning's equation then gives the velocity, and discharge is velocity times area.",
    },
    {
      kind: "math",
      latex: "A = (b + z\\,y)\\,y, \\quad P = b + 2y\\sqrt{1 + z^2}, \\quad R = \\dfrac{A}{P}",
      caption: "Trapezoidal section geometry and the hydraulic radius.",
    },
    {
      kind: "math",
      latex: "V = \\dfrac{1}{n}\\,R^{2/3}\\,S^{1/2}, \\qquad Q = V\\,A",
      caption: "The Manning equation (SI form) and the discharge.",
    },
    {
      kind: "callout",
      tone: "note",
      title: "Subcritical or supercritical?",
      text: "The Froude number Fr = V/√(gA/T) compares flow speed to the speed of a surface wave. Fr < 1 is tranquil, subcritical flow (downstream controls); Fr > 1 is rapid, supercritical flow (upstream controls). Fr = 1 is critical.",
    },
    { kind: "heading", text: "Worked example" },
    {
      kind: "worked",
      example: MANNING_EXAMPLE,
      note: "Live output of the hyd.manning module: a 6 m trapezoidal channel at 2 m depth gives A = 20.0 m², R = 1.338 m, V = 1.536 m/s and Q = 30.72 m³/s, with Fr = 0.41 — subcritical.",
    },
    { kind: "heading", text: "Any section — including circular pipes" },
    {
      kind: "prose",
      text: "Everything downstream of the geometry — R, V, Q, T, Fr — is the same for any section; only the area and wetted perimeter change. A **circular pipe running part-full** is the most common real-world case. Its geometry follows from the **fill angle** θ subtended at the centre by the water surface: the deeper the flow, the larger θ.",
    },
    {
      kind: "math",
      latex: "\\theta = 2\\arccos\\!\\left(1 - \\dfrac{2y}{D}\\right), \\quad A = \\dfrac{D^2}{8}\\,(\\theta - \\sin\\theta), \\quad P = \\dfrac{D\\,\\theta}{2}, \\quad T = D\\,\\sin\\tfrac{\\theta}{2}",
      caption: "Part-full circular geometry from the fill angle θ (θ in radians).",
    },
    {
      kind: "callout",
      tone: "warn",
      title: "A pipe carries most at ~94% full, not 100%",
      text: "As a circular pipe approaches full bore the wetted perimeter keeps growing while the area barely does, so the discharge Q(y) actually peaks near y ≈ 0.94D and then dips slightly to the full-bore value. Normal depth is taken on the sub-maximum branch; the module reports the maximum available discharge honestly if a target exceeds it rather than inventing a depth.",
    },
    { kind: "heading", text: "Solving for the unknown" },
    {
      kind: "prose",
      text: "Real problems rarely hand you the depth. The module solves for whichever quantity is unknown. Given a discharge, the **normal depth** is found by iteration — Manning's Q(y) rises monotonically (on a pipe's sub-maximum branch), so the depth is bracketed and squeezed by **bisection**, and every iteration is shown. The **bed slope** and the **roughness** invert the Manning equation in closed form.",
    },
    {
      kind: "math",
      latex: "\\text{find } y_n:\\; Q(y_n) = Q_{\\text{target}}, \\qquad S = \\left(\\dfrac{Q\\,n}{A\\,R^{2/3}}\\right)^{2}, \\qquad n = \\dfrac{A\\,R^{2/3}\\,S^{1/2}}{Q}",
      caption: "Normal depth by iteration; bed slope and roughness by back-calculation.",
    },
    {
      kind: "worked",
      example: MANNING_CIRCULAR_EXAMPLE,
      note: "Live output of the hyd.manning module solving for normal depth: a 1.2 m pipe (n = 0.013, S = 0.004) carrying 1.5 m³/s runs at y_n = 0.676 m (θ = 3.39 rad, A = 0.656 m², R = 0.322 m, V = 2.286 m/s), with Fr = 0.98 — subcritical. The bisection trace shows the depth converging.",
    },
  ],
});

// Ch. Pressurised pipe flow — hyd.pipe_flow — Darcy–Weisbach / Colebrook / Hazen–Williams
const PIPE_FLOW = defineGuide({
  slug: "pipe-flow-head-loss",
  title: "Head loss in a pressurised pipe",
  domain: "hydraulics",
  icon: "activity",
  status: "grounded",
  summary:
    "Head loss in a full-bore pipe running under pressure. Continuity gives the velocity, the Reynolds number sorts the regime, the friction factor comes from the Colebrook–White (or Swamee–Jain) law, and Darcy–Weisbach turns it into a head loss. Solve for whichever quantity is unknown: the friction head loss down a known pipe, the discharge a known available head can drive, or the smallest diameter that keeps the loss within a budget. Hazen–Williams gives the empirical water-only alternative, and minor fitting losses add on.",
  standards: ["Darcy–Weisbach / Colebrook–White", "Hazen–Williams"],
  methodKey: "hyd.pipe_flow",
  blocks: [
    { kind: "heading", text: "Full-bore flow under pressure" },
    {
      kind: "prose",
      text: "A pipe running **full** carries flow under pressure, not under gravity: there is no free surface, so the driving force is the drop in the energy (hydraulic) grade line. Friction against the wall dissipates energy at a rate set by the flow speed, the pipe's bore and length, and the roughness of its wall. **Darcy–Weisbach** is the physically general statement of that loss, valid for any fluid and any flow regime once the dimensionless **friction factor** f is known.",
    },
    {
      kind: "params",
      title: "Nomenclature",
      parameters: [
        { symbol: "L", name: "Pipe length", role: "given", unit: "m" },
        { symbol: "D", name: "Internal diameter", role: "given", unit: "m" },
        { symbol: "Q", name: "Discharge", role: "given", unit: "m³/s" },
        { symbol: "V", name: "Mean velocity (Q/A)", role: "derived", unit: "m/s" },
        { symbol: "\\varepsilon", name: "Absolute wall roughness", role: "given", unit: "mm" },
        { symbol: "\\nu", name: "Kinematic viscosity of the fluid", role: "given", unit: "m²/s" },
        { symbol: "Re", name: "Reynolds number (VD/ν)", role: "derived", unit: "" },
        { symbol: "f", name: "Darcy friction factor", role: "derived", unit: "" },
        { symbol: "h_f", name: "Friction (major) head loss", role: "derived", unit: "m" },
        { symbol: "\\Sigma K", name: "Sum of minor-loss coefficients", role: "given", unit: "" },
        { symbol: "h", name: "Total head loss (friction + minor)", role: "derived", unit: "m" },
        { symbol: "C", name: "Hazen–Williams roughness coefficient", role: "given", unit: "" },
      ],
    },
    { kind: "heading", text: "Continuity, Reynolds number, Darcy–Weisbach" },
    {
      kind: "prose",
      text: "The bore fixes the flow area; continuity turns the discharge into a mean velocity. The **Reynolds number** — the ratio of inertial to viscous forces — then decides the regime, and Darcy–Weisbach converts the friction factor into a head loss that grows with length, with the inverse of the bore, and with the square of the velocity.",
    },
    {
      kind: "math",
      latex: "A = \\dfrac{\\pi}{4}D^2, \\quad V = \\dfrac{Q}{A}, \\quad Re = \\dfrac{V\\,D}{\\nu}",
      caption: "Flow area, mean velocity from continuity, and the Reynolds number.",
    },
    {
      kind: "math",
      latex: "h_f = f\\,\\dfrac{L}{D}\\,\\dfrac{V^2}{2g}",
      caption: "The Darcy–Weisbach friction head loss.",
    },
    { kind: "heading", text: "The friction factor: laminar to turbulent" },
    {
      kind: "prose",
      text: "In **laminar** flow (Re ≤ 2300) the friction factor is exactly f = 64/Re — independent of roughness. Above the **transitional** band (2300–4000) the flow is **turbulent** and f depends on both Re and the **relative roughness** ε/D through the **Colebrook–White** law. That law is *implicit* — f appears on both sides — so it is solved by iteration; the explicit **Swamee–Jain** formula reproduces it to within about 2 % in one evaluation and makes an excellent starting guess.",
    },
    {
      kind: "math",
      latex: "f_{\\text{lam}} = \\dfrac{64}{Re}, \\qquad \\dfrac{1}{\\sqrt{f}} = -2\\log_{10}\\!\\left(\\dfrac{\\varepsilon}{3.7D} + \\dfrac{2.51}{Re\\sqrt{f}}\\right)",
      caption: "Hagen–Poiseuille (laminar) and Colebrook–White (turbulent) friction factors.",
    },
    {
      kind: "math",
      latex: "f_{\\text{SJ}} = \\dfrac{0.25}{\\left[\\log_{10}\\!\\left(\\dfrac{\\varepsilon}{3.7D} + \\dfrac{5.74}{Re^{0.9}}\\right)\\right]^2}",
      caption: "The explicit Swamee–Jain approximation to Colebrook–White.",
    },
    {
      kind: "callout",
      tone: "note",
      title: "The Moody chart",
      text: "Plotting f against Re on log–log axes for a family of ε/D lines is the classic Moody chart. The laminar line falls as a straight 64/Re; the turbulent curves fall and then flatten toward a fully-rough floor set by ε/D. The operating point (Re, f) of any pipe sits on the curve for its own relative roughness.",
    },
    { kind: "heading", text: "Worked example — a cast-iron transmission main" },
    {
      kind: "worked",
      example: PIPE_FLOW_EXAMPLE,
      note: "Live output of the hyd.pipe_flow module: a 1 km, 300 mm cast-iron main (ε = 0.045 mm) carrying Q = 0.1 m³/s of water (ν = 1.004×10⁻⁶ m²/s). Continuity gives V = 0.1/0.070686 = 1.4147 m/s; the Reynolds number Re = 1.4147·0.3/1.004e-6 = 422,724 is turbulent; the relative roughness ε/D = 1.5×10⁻⁴ and Colebrook–White converge on f = 0.015218; and Darcy–Weisbach gives hf = 0.015218·(1000/0.3)·1.4147²/(2·9.81) = 5.175 m. Every number is checkable by hand.",
    },
    {
      kind: "figure",
      title: "The Moody chart with this pipe's operating point",
      caption:
        "The friction factor against Reynolds number on log–log axes: the laminar line f = 64/Re on the left, the turbulent Colebrook–White curve for ε/D = 1.5×10⁻⁴, and the shaded transitional band between Re = 2300 and 4000. The operating point Re = 422,724, f = 0.015218 sits on the turbulent curve — the value Darcy–Weisbach turns into 5.175 m of head loss.",
      plot: PIPE_FLOW_EXAMPLE.plot as PlotSpec,
    },
    { kind: "heading", text: "Hazen–Williams — the water-only shortcut" },
    {
      kind: "prose",
      text: "For clean water near 15–20 °C the empirical **Hazen–Williams** formula skips the friction factor entirely: a single roughness coefficient C (higher = smoother — cast iron ≈ 130 when new (much lower when old/tuberculated — check the pipe's condition), PVC ≈ 150) drives a power law in discharge and diameter. It is quick and widely used for water-distribution mains, but — unlike Darcy–Weisbach — it is dimensional, water-specific and inaccurate outside ordinary distribution velocities.",
    },
    {
      kind: "math",
      latex: "h_f = \\dfrac{10.67\\,L\\,Q^{1.852}}{C^{1.852}\\,D^{4.87}} \\qquad (\\text{SI, water})",
      caption: "The Hazen–Williams head loss.",
    },
    { kind: "heading", text: "Solving for the unknown" },
    {
      kind: "prose",
      text: "Real problems rarely ask only for the head loss. The module solves for whichever quantity is unknown. **Head loss** is direct once f is known. **Discharge** — the flow a known available head will drive — is implicit (f depends on V, which depends on Q), so it is found by iteration. **Diameter** — the smallest bore that keeps the loss within an available-head budget — is likewise iterated. The same continuity, Reynolds and friction relations serve all three, so one analysis answers whichever question the network poses.",
    },
    {
      kind: "callout",
      tone: "note",
      title: "Minor (local) losses",
      text: "Bends, valves, entries, exits and other fittings each shed a head K·V²/2g. Their coefficients sum to ΣK, and the total head loss is h = hf + ΣK·V²/2g. For a long transmission main friction dominates and ΣK is often neglected; for a short, fitting-rich run the minor losses can be the larger part.",
    },
  ],
});

// Ch. Discrete (Type I) settling — env.sedimentation — Stokes / Newton drag
const SEDIMENTATION = defineGuide({
  slug: "discrete-particle-settling",
  title: "Discrete particle settling & the ideal basin",
  domain: "environmental",
  icon: "sparkle",
  status: "grounded",
  summary:
    "How a grit chamber, plain settling tank or primary clarifier removes discrete (Type I) particles. A force balance between submerged weight and drag fixes the terminal settling velocity — Stokes' law in the laminar range, the general drag law through the transitional and Newton regimes — and the particle Reynolds number sorts which applies. The ideal-basin surface overflow rate vo = Q/A then turns that velocity into a removal efficiency, and one relationship answers whichever quantity is unknown: the removal of a given particle, its settling velocity, the plan area a target removal needs, or the smallest particle a basin fully captures.",
  standards: ["Stokes / Newton drag (Type I settling)"],
  methodKey: "env.sedimentation",
  blocks: [
    { kind: "heading", text: "Discrete settling and the terminal velocity" },
    {
      kind: "prose",
      text: "A **discrete** (Type I) particle settles on its own — keeping its size and shape, neither flocculating with neighbours nor hindered by them. Released into still water it **accelerates** until the upward **drag** grows to balance its net downward **submerged weight**; from then on it falls at a constant **terminal settling velocity** v_s. Sizing a grit chamber or a plain sedimentation tank comes down to this one velocity and to how much of the flow's plan area the basin offers it.",
    },
    {
      kind: "params",
      title: "Nomenclature",
      parameters: [
        { symbol: "d", name: "Particle diameter", role: "given", unit: "mm" },
        { symbol: "\\rho_p", name: "Particle (grain) density", role: "given", unit: "kg/m³" },
        { symbol: "\\rho", name: "Fluid density", role: "given", unit: "kg/m³" },
        { symbol: "\\mu", name: "Dynamic viscosity", role: "given", unit: "Pa·s" },
        { symbol: "\\nu", name: "Kinematic viscosity (μ/ρ)", role: "derived", unit: "m²/s" },
        { symbol: "C_D", name: "Drag coefficient", role: "derived", unit: "" },
        { symbol: "Re_p", name: "Particle Reynolds number", role: "derived", unit: "" },
        { symbol: "v_s", name: "Terminal settling velocity", role: "derived", unit: "mm/s" },
        { symbol: "Q", name: "Design flow", role: "given", unit: "m³/d" },
        { symbol: "A", name: "Basin plan (surface) area", role: "given", unit: "m²" },
        { symbol: "v_o", name: "Surface overflow rate (Q/A)", role: "derived", unit: "m/d" },
        { symbol: "E", name: "Removal efficiency", role: "derived", unit: "%" },
        { symbol: "t_d", name: "Detention (retention) time", role: "derived", unit: "h" },
      ],
    },
    { kind: "heading", text: "The force balance and Stokes' law" },
    {
      kind: "prose",
      text: "The **submerged weight** of a spherical grain is its buoyant weight, (π/6)d³(ρp−ρ)g. The **drag** is C_D·(½ρv_s²)·(π/4)d² — the drag coefficient times the dynamic pressure times the frontal area. Set them equal and solve for the velocity to get the **general** terminal-velocity law, valid in every regime once C_D is known.",
    },
    {
      kind: "math",
      latex: "\\underbrace{\\tfrac{\\pi}{6}d^3(\\rho_p-\\rho)g}_{\\text{submerged weight}} = \\underbrace{C_D\\,\\tfrac12\\rho v_s^2\\,\\tfrac{\\pi}{4}d^2}_{\\text{drag}} \\;\\Rightarrow\\; v_s = \\sqrt{\\dfrac{4\\,g\\,(\\rho_p-\\rho)\\,d}{3\\,C_D\\,\\rho}}",
      caption: "Force balance on a settling sphere and the general terminal-velocity law.",
    },
    {
      kind: "prose",
      text: "In the **laminar** range the drag coefficient is simply C_D = 24/Re_p; substituting it collapses the general law to a closed form independent of velocity — **Stokes' law**, the workhorse for the fine particles (silts, fine sands, grit) that dominate plain sedimentation.",
    },
    {
      kind: "math",
      latex: "C_D = \\dfrac{24}{Re_p} \\;\\Rightarrow\\; v_s = \\dfrac{g\\,(\\rho_p-\\rho)\\,d^2}{18\\,\\mu}, \\qquad Re_p = \\dfrac{v_s\\,d}{\\nu}",
      caption: "Stokes' law (laminar, Re_p ≤ 1) and the particle Reynolds number that must confirm it.",
    },
    {
      kind: "callout",
      tone: "warn",
      title: "Always check Re_p",
      text: "Stokes' law assumes creeping (laminar) flow around the particle, Re_p ≤ 1. Compute v_s, then Re_p = v_s·d/ν, and confirm it. For coarse sand and grit Re_p exceeds 1 and Stokes over-predicts the velocity — the general drag law is needed instead.",
    },
    { kind: "heading", text: "The drag regimes: Stokes → transitional → Newton" },
    {
      kind: "prose",
      text: "As the particle grows the flow around it stops being creeping: a wake forms and C_D stops following 24/Re. A single **general correlation** captures all three regimes — the laminar 24/Re term, a transitional √Re term, and a constant that is the turbulent floor.",
    },
    {
      kind: "math",
      latex: "C_D = \\dfrac{24}{Re_p} + \\dfrac{3}{\\sqrt{Re_p}} + 0.34",
      caption: "The general drag law: Stokes (first term) → transitional (all three) → Newton (the constant 0.34).",
    },
    {
      kind: "prose",
      text: "Three regimes follow from the particle Reynolds number. In **Stokes** flow (Re_p ≤ 1) the 24/Re term dominates and v_s ∝ d² — the steep limb of the settling curve. In the **Newton** range (Re_p ≥ 1000) C_D is nearly constant, **≈ 0.34–0.46 over Re_p = 10³–10⁵** (the correlation tends to 0.34); the textbook round value 0.4 is the same range quoted loosely — and v_s ∝ √d, the shallow limb. Between them (**transitional**, 1 < Re_p < 1000) all three terms matter, and because C_D depends on Re_p which depends on the very velocity being solved for, there is no closed form: the engine iterates v_s → Re_p → C_D → v_s until it converges.",
    },
    {
      kind: "callout",
      tone: "note",
      title: "The settling-velocity chart",
      text: "On log–log axes v_s = k·d² plots as a straight line of slope 2 (Stokes) and v_s = k·√d as a line of slope ½ (Newton); the full curve is the smooth bend between them. It is the settling-velocity chart every basin design reads its operating point off — the direct counterpart of the Moody chart for pipe friction.",
    },
    { kind: "heading", text: "The ideal basin: overflow rate and removal" },
    {
      kind: "prose",
      text: "In an **ideal horizontal-flow basin** (uniform flow, no short-circuiting, no resuspension) a particle is carried along at the flow velocity while it settles at v_s. Follow the geometry through and the slowest particle that still reaches the floor by the outlet has a settling velocity equal to the **surface overflow rate** — the flow divided by the *plan* area, remarkably **independent of depth**.",
    },
    {
      kind: "math",
      latex: "v_o = \\dfrac{Q}{A}, \\qquad E = \\min\\!\\left(\\dfrac{v_s}{v_o},\\,1\\right)\\times 100\\%, \\qquad t_d = \\dfrac{A\\,H}{Q}",
      caption: "Surface overflow rate, the ideal-basin removal rule, and the detention time. Depth reappears only in the time, not the removal.",
    },
    {
      kind: "prose",
      text: "A particle with **v_s ≥ v_o** settles fast enough to be **completely removed** wherever it enters; a slower one is removed only in the fraction of the depth it can fall in the detention time, v_s/v_o. Depth does not change the removal of a discrete particle — only the detention time.",
    },
    { kind: "heading", text: "Worked example — fine sand in a plain settling tank" },
    {
      kind: "worked",
      example: SEDIMENTATION_EXAMPLE,
      note: "Live output of the env.sedimentation module: fine sand (ρp = 2650 kg/m³, d = 0.02 mm) settling in water at 20 °C. Fluid properties come from the temperature (ρ = 998.2 kg/m³, μ = 1.00175×10⁻³ Pa·s); Stokes' law gives v_s = 9.81·1651.8·(2×10⁻⁵)²/(18·1.00175×10⁻³) = 3.595×10⁻⁴ m/s = 0.3595 mm/s = 31.06 m/d; Re_p = v_s·d/ν = 7.2×10⁻³ ≤ 1 confirms the laminar regime. For Q = 8000 m³/d over A = 200 m² the overflow rate is v_o = 40 m/d, so E = min(31.057/40, 1) = 77.64 %, with detention time t_d = 200·3/8000 = 0.075 d = 1.8 h. Every number is checkable by hand.",
    },
    {
      kind: "figure",
      title: "Settling velocity vs particle diameter (log–log)",
      caption:
        "The engine's v_s–d sweep for fine sand in water at 20 °C: the Stokes d² slope below Re_p = 1 (≈ 0.104 mm) bending through the transitional band toward the Newton √d slope. The operating particle (0.02 mm, 0.3595 mm/s) sits on the Stokes limb; the overflow-rate cut-off v_o = 40 m/d fixes the critical fully-removed size d* ≈ 0.0227 mm.",
      plot: SEDIMENTATION_EXAMPLE.plot as PlotSpec,
    },
    { kind: "heading", text: "Solving for the unknown" },
    {
      kind: "prose",
      text: "One relationship, four questions. Given a particle and a basin → the removal E. Given a particle only → its settling velocity v_s. Need to fully remove a design particle → set v_o = v_s and get the required area A = Q/v_s. Given a basin → invert the settling law at v_s = v_o for the smallest fully-removed diameter d*. The module solves for whichever quantity the design leaves unknown, from the same force balance, drag law and overflow-rate relations.",
    },
    {
      kind: "callout",
      tone: "tip",
      title: "Why grit chambers are shallow and wide",
      text: "Because removal depends on Q/A and not on depth, capacity is bought with plan **area**, not volume. That is why settling tanks and grit chambers are broad and shallow rather than deep — and why a basin that short-circuits (its effective area below the nominal A) under-performs its design overflow rate.",
    },
  ],
});

// Ch. Levelling reduction — svy.levelling — rise-and-fall / height of collimation
const LEVELLING = defineGuide({
  slug: "levelling-reduction",
  title: "Levelling — reducing a level book",
  domain: "surveying",
  icon: "activity",
  status: "grounded",
  summary:
    "How a line of levels becomes reduced levels. A levelled telescope sweeps a horizontal line of collimation; every staff reading is a drop from that plane, so differencing successive readings walks the reduced level along the run. Two standard reductions — rise-and-fall and height of collimation — return identical levels but carry different checks, and three arithmetic checks (ΣBS−ΣFS = last−first, ΣRise−ΣFall = last−first, and the collimation Σ-check that alone catches a mis-reduced intermediate sight) prove the book is self-consistent. A run that closes on a benchmark reports its misclosure, tests it against a permissible tolerance, and distributes it — by chainage or per set-up — so the last level closes exactly.",
  standards: ["Rise-and-fall", "Height of collimation", "Schofield & Breach — Engineering Surveying"],
  methodKey: "svy.levelling",
  blocks: [
    { kind: "heading", text: "The line of collimation and the reduced level" },
    {
      kind: "prose",
      text: "**Levelling** finds the height of points relative to one another. Once the instrument is set up and its telescope levelled, the **line of collimation** (the line of sight) sweeps out a **horizontal plane**. A graduated **staff** held vertically on a point is read where that plane cuts it, and because the plane is horizontal the **difference** between two staff readings is the difference in height between the two points. A larger reading means a lower point. Every reduced level in the book is built from that one fact.",
    },
    {
      kind: "params",
      title: "Nomenclature",
      parameters: [
        { symbol: "RL", name: "Reduced level (height above datum)", role: "derived", unit: "m" },
        { symbol: "RL_0", name: "Datum reduced level (known, at BM)", role: "given", unit: "m" },
        { symbol: "BS", name: "Backsight — first reading of a set-up, on a point of known RL", role: "given", unit: "m" },
        { symbol: "IS", name: "Intermediate sight — reading between BS and FS", role: "given", unit: "m" },
        { symbol: "FS", name: "Foresight — last reading of a set-up", role: "given", unit: "m" },
        { symbol: "\\text{CP}", name: "Change point — carries FS (closes a set-up) and BS (opens the next)", role: "given", unit: "" },
        { symbol: "HPC", name: "Height of plane of collimation = RL + BS", role: "derived", unit: "m" },
        { symbol: "e", name: "Misclosure (computed − known closing RL)", role: "derived", unit: "mm" },
      ],
    },
    {
      kind: "prose",
      text: "A run starts on a **bench mark (BM)** of known reduced level — the **datum**. The first reading, taken back onto that known point, is the **backsight (BS)**. Readings taken forward to new points are **intermediate sights (IS)** until the last one before the instrument is moved, the **foresight (FS)**. When the sightline can reach no further the staff stays put on a **change point (CP)** while the instrument leapfrogs ahead: the same point gives an FS from the old set-up and a BS from the new one, tying the two set-ups together.",
    },
    { kind: "heading", text: "Rise-and-fall reduction" },
    {
      kind: "prose",
      text: "In the **rise-and-fall** method each reading is compared with the one before it *at the same set-up*. A smaller reading means the ground rose (a **rise**); a larger one means it fell (a **fall**). Add the rise or subtract the fall from the previous reduced level to carry it forward.",
    },
    {
      kind: "math",
      latex: "\\text{rise/fall} = r_{i-1} - r_i \\;(>0\\ \\text{rise},\\ <0\\ \\text{fall}), \\qquad RL_i = RL_{i-1} + \\text{rise} - \\text{fall}",
      caption: "Rise-and-fall reduction: difference successive readings, then carry the reduced level forward.",
    },
    {
      kind: "callout",
      tone: "note",
      title: "Why a change point is read twice",
      text: "The reduced level can only be carried across an instrument move through a point read from both set-ups. The FS closes the old set-up onto the change point; the BS on the same point re-establishes the line of collimation for the new set-up. Miss it and the two set-ups float free of each other.",
    },
    { kind: "heading", text: "Height of collimation, and why the methods agree" },
    {
      kind: "prose",
      text: "The **height of collimation (HPC)** method works from the height of the sightline itself. Once per set-up, add the backsight to the known reduced level of the point it was taken on: HPC = RL + BS. Then *every* point in that set-up — intermediate sights and the closing foresight alike — is simply HPC minus its own reading. It is quicker than rise-and-fall when a set-up has many intermediate sights, because you subtract from one number instead of differencing down a column.",
    },
    {
      kind: "math",
      latex: "HPC = RL + BS \\quad(\\text{once per set-up}), \\qquad RL_i = HPC - (\\text{IS or FS})",
      caption: "Height-of-collimation reduction: fix the plane height per set-up, then drop every sight from it.",
    },
    {
      kind: "callout",
      tone: "note",
      title: "Same levels, different bookkeeping",
      text: "Rise-and-fall and height of collimation are two ways of doing the same arithmetic — they return identical reduced levels at every point, differing only in the check they carry and in which is faster for a given book. The module runs both and confirms they agree.",
    },
    { kind: "heading", text: "The three arithmetic checks" },
    {
      kind: "prose",
      text: "Three **checks** prove the reduction is internally consistent. The **arithmetic check** works for both methods: the sum of the backsights minus the sum of the foresights must equal the last reduced level minus the first. Intermediate sights never enter it. The **rise-and-fall check** is the same identity in that method's terms. The **collimation check** is the one that guards the intermediate sights the first check ignores.",
    },
    {
      kind: "math",
      latex: "\\sum BS - \\sum FS = RL_{\\text{last}} - RL_{\\text{first}}, \\quad \\sum\\text{Rise} - \\sum\\text{Fall} = RL_{\\text{last}} - RL_{\\text{first}}, \\quad \\sum RL_{\\text{reduced}} = \\sum HPC\\cdot n_i - \\sum(IS + FS)",
      caption: "The arithmetic check, the rise/fall check and the collimation Σ-check.",
    },
    {
      kind: "callout",
      tone: "warn",
      title: "Which check catches what",
      text: "ΣBS−ΣFS proves the set-up-to-set-up spine but says nothing about a mis-reduced intermediate sight — no BS or FS changed. Reduce an IS wrongly and only the collimation Σ-check fails. A book that passes ΣBS−ΣFS is not yet proven; run the collimation check too.",
    },
    { kind: "heading", text: "Worked example — a two-set-up level run" },
    {
      kind: "worked",
      example: LEVELLING_EXAMPLE,
      note: "Live output of the svy.levelling module: a two-set-up book from a datum RL of 100.000 m at BM. Both methods give 100.500 (A), 101.000 (B), 101.200 (CP1), 101.800 (C) and 100.500 m (D). The set-ups fix HPC₁ = 100.000 + 2.000 = 102.000 m and HPC₂ = 101.200 + 1.800 = 103.000 m; all three checks agree at +0.500 m (ΣBS−ΣFS = 3.800 − 3.300; ΣRise−ΣFall = 1.800 − 1.300; Σ RL reduced = 505.000 = 512.000 − 7.000). Closing on a benchmark of 100.480 m the misclosure is +0.020 m = +20 mm, within the **specified** 25 mm allowance for this run (supplied with the book — not computed here from ±12√K), and a distance-weighted adjustment brings the last level exactly onto 100.480 m. Every number is checkable by hand.",
    },
    {
      kind: "figure",
      title: "Reduced-level profile along the run",
      caption:
        "The engine's reduced level at every station plotted against chainage: rising from the datum RL = 100.000 m at BM to 101.800 m at C then falling to 100.500 m at D. The square marks the datum, the diamond the change point CP1, open circles the intermediate sights and the filled circle the closing foresight; the dashed line is the profile after the misclosure is distributed onto the 100.480 m benchmark.",
      plot: LEVELLING_EXAMPLE.plot as PlotSpec,
    },
    { kind: "heading", text: "Misclosure, tolerance and adjustment" },
    {
      kind: "prose",
      text: "A run that starts on one bench mark and closes on another (or returns to the first) is **checked levelling**: the closing point has a *known* reduced level, so the computed value can be compared with it. The difference is the **misclosure** e = RL_computed − RL_known — the accumulated small errors of reading, refraction and collimation, reported in millimetres. Whether it is acceptable is set by a **permissible misclosure**, commonly of the order of ±12√K mm for K kilometres levelled.",
    },
    {
      kind: "math",
      latex: "e = RL_{\\text{computed}} - RL_{\\text{known}}, \\qquad |e| \\le e_{\\text{allow}}, \\qquad RL_i' = RL_i - e\\cdot w_i,\\quad w_0=0,\\ w_n=1",
      caption: "Misclosure, the tolerance test, and a weighted correction that removes the whole misclosure by the closing point.",
    },
    {
      kind: "prose",
      text: "If |e| exceeds the allowance the work is flagged for review and re-levelling; adjustment is withheld. Within tolerance the error can be **distributed** using a cumulative weight that grows from zero at the start to one at the close. With a **chainage** at every station, use distance from the starting chainage divided by this run's total distance. Without distances, use completed set-ups divided by total set-ups. These are assumed error-sharing models. The final correction is −e, while the starting benchmark remains fixed.",
    },
    {
      kind: "callout",
      tone: "tip",
      title: "Solve for any level, check any book",
      text: "The module reduces any run of set-ups, change points and intermediate sights by both methods, runs all three checks, and — when a closing benchmark is given — reports the misclosure, tests the tolerance and distributes the error. Give chainages for distance weighting or leave them out for per-set-up weighting; the choice never changes whether the run passes, only how the accepted error is shared out.",
    },
    ...LEVELLING_FIELD_BLOCKS,
  ],
});

// Ch. Concrete compressive strength — mat.concrete_strength — BS EN 12390-3
const CONCRETE_STRENGTH = defineGuide({
  slug: "concrete-compressive-strength",
  title: "Concrete compressive strength & conformity",
  domain: "materials",
  icon: "beaker",
  status: "grounded",
  summary:
    "Reducing crushed-cube loads to compressive strengths, estimating the characteristic strength from the sample statistics, and applying the BS EN 206 conformity criteria for a specified class.",
  standards: ["BS EN 12390-3", "BS EN 206"],
  methodKey: "mat.concrete_strength",
  blocks: [
    { kind: "heading", text: "From failure load to strength" },
    {
      kind: "prose",
      text: "A hardened concrete specimen — usually a 150 mm cube — is crushed in a compression machine, and the failure load divided by the loaded area gives its compressive strength. A set of specimens from one batch is summarised by its mean and scatter, because concrete strength is inherently variable and design works to a **characteristic** value, not the mean.",
    },
    {
      kind: "params",
      title: "Nomenclature",
      parameters: [
        { symbol: "P", name: "Failure load (per specimen)", role: "given", unit: "kN" },
        { symbol: "d", name: "Nominal specimen dimension", role: "given", unit: "mm" },
        { symbol: "k", name: "Lower-fractile factor (5%)", role: "given", unit: "" },
        { symbol: "f_{c,i}", name: "Compressive strength (per specimen)", role: "derived", unit: "MPa" },
        { symbol: "f_{cm}", name: "Mean compressive strength", role: "derived", unit: "MPa" },
        { symbol: "s", name: "Sample standard deviation", role: "derived", unit: "MPa" },
        { symbol: "f_{ck}", name: "Characteristic strength", role: "derived", unit: "MPa" },
      ],
    },
    {
      kind: "math",
      latex: "f_{c,i} = \\dfrac{P_i}{A}, \\quad f_{cm} = \\dfrac{1}{n}\\sum f_{c,i}, \\quad s = \\sqrt{\\dfrac{\\sum (f_{c,i} - f_{cm})^2}{n-1}}",
      caption: "Specimen strengths and the sample statistics.",
    },
    {
      kind: "math",
      latex: "f_{ck} = f_{cm} - k\\,s",
      caption: "The characteristic strength: the 5% lower fractile (k = 1.64 for a normal distribution).",
    },
    { kind: "heading", text: "Conformity to BS EN 206" },
    {
      kind: "prose",
      text: "For a specified class, BS EN 206 applies two acceptance criteria — one on the group mean and one on the weakest individual result — so that neither a run of average-but-low results nor a single very weak specimen passes unnoticed.",
    },
    {
      kind: "math",
      latex: "f_{cm} \\ge f_{ck} + \\Delta \\qquad\\text{and}\\qquad f_{ci,\\min} \\ge f_{ck} - 4",
      caption: "Mean and individual criteria (Δ = 4 MPa for initial production, n < 15).",
    },
    {
      kind: "callout",
      tone: "warn",
      title: "Cubes are not cylinders",
      text: "Cube and cylinder strengths differ for the same concrete, and the two must never be mixed. The specified class must refer to the specimen type actually tested — the engine performs no cube↔cylinder conversion.",
    },
    { kind: "heading", text: "Worked example" },
    {
      kind: "worked",
      example: CONCRETE_STRENGTH_EXAMPLE,
      note: "Live output of the mat.concrete_strength module: three cubes at 30/33/36 MPa give f_cm = 33.0, s = 3.0 and f_ck = 28.08 MPa. Against a specified C25, both EN 206 criteria pass, so the concrete conforms. k = 1.64 assumes the strengths are normally distributed; with only three cubes the scatter estimate itself is uncertain — treat 28.08 MPa as an estimate, not a precise fractile, and prefer more specimens for a conformity decision.",
    },
  ],
});

// Ch. Column buckling — struct.column_buckling — Euler / EC3 / AISC
const COLUMN_BUCKLING = defineGuide({
  slug: "column-buckling",
  title: "Column buckling (Euler, Eurocode 3 & AISC 360)",
  domain: "structural",
  icon: "cube",
  status: "grounded",
  summary:
    "The buckling of an axially loaded compression member: the ideal elastic (Euler) critical load, then the real design resistance that folds in imperfections and yielding — Eurocode 3's reduction factor χ giving N_b,Rd, and AISC 360's F_cr giving φ_c·P_n. Works for any section (I & A direct, rectangular, solid or hollow circular) and any end restraint, and can be inverted to find the longest column that carries a target load.",
  standards: ["BS EN 1993-1-1", "AISC 360"],
  methodKey: "struct.column_buckling",
  blocks: [
    { kind: "heading", text: "Why a column buckles" },
    {
      kind: "prose",
      text: "A slender column under axial compression fails long before the material squashes: at a critical load the straight form becomes unstable and the column deflects sideways. Euler found that load for an ideal pin-ended column — initially straight, prismatic, perfectly axial, linear-elastic. It is the theoretical **ceiling**, and every real design method sits below it because real columns have initial crookedness, residual stresses and eccentric load.",
    },
    {
      kind: "params",
      title: "Nomenclature",
      parameters: [
        { symbol: "E", name: "Modulus of elasticity", role: "given", unit: "GPa" },
        { symbol: "I", name: "Second moment of area (buckling axis)", role: "given", unit: "mm⁴" },
        { symbol: "A", name: "Cross-sectional area", role: "given", unit: "mm²" },
        { symbol: "L", name: "Unbraced length", role: "given", unit: "mm" },
        { symbol: "K", name: "Effective-length factor (end restraint)", role: "given", unit: "" },
        { symbol: "f_y\\,/\\,F_y", name: "Yield strength (EC3 / AISC)", role: "given", unit: "MPa" },
        { symbol: "L_e", name: "Effective length K·L", role: "derived", unit: "mm" },
        { symbol: "r", name: "Radius of gyration √(I/A)", role: "derived", unit: "mm" },
        { symbol: "\\lambda", name: "Slenderness ratio L_e/r", role: "derived", unit: "" },
        { symbol: "P_{cr}\\,/\\,N_{cr}", name: "Euler critical load", role: "derived", unit: "kN" },
        { symbol: "\\bar\\lambda", name: "Non-dimensional slenderness (EC3)", role: "derived", unit: "" },
        { symbol: "\\chi", name: "EC3 reduction factor (≤ 1)", role: "derived", unit: "" },
        { symbol: "N_{b,Rd}", name: "EC3 design buckling resistance", role: "derived", unit: "kN" },
        { symbol: "F_{cr}", name: "AISC critical stress", role: "derived", unit: "MPa" },
        { symbol: "\\phi_c P_n", name: "AISC design compressive strength (LRFD)", role: "derived", unit: "kN" },
      ],
    },
    { kind: "heading", text: "The Euler critical load" },
    {
      kind: "prose",
      text: "The end restraints are captured by the **effective length** L_e = K·L — the distance between points of contraflexure. From it come the radius of gyration, the slenderness, and the Euler load. The critical stress σ_cr = P_cr/A also equals π²E/λ², so a column's buckling stress depends only on its slenderness and its modulus — not its strength.",
    },
    {
      kind: "math",
      latex: "L_e = K\\,L, \\quad r = \\sqrt{\\dfrac{I}{A}}, \\quad \\lambda = \\dfrac{L_e}{r}, \\quad P_{cr} = \\dfrac{\\pi^2 E I}{L_e^{2}} = \\dfrac{\\pi^2 E A}{\\lambda^{2}}",
      caption: "Effective length, radius of gyration, slenderness and the Euler critical load.",
    },
    {
      kind: "callout",
      tone: "define",
      title: "Effective-length factor K",
      text: "**Theoretical** effective-length factors (ideal end fixity): pinned–pinned K = 1.0; fixed–fixed K = 0.5; fixed–pinned K = 0.7; fixed–free K = 2.0. For design, use the **recommended** K in the code you are working to (EC3 / AISC 360 Table C-A-7.1) — real fixity is never ideal, and the recommended values are larger than the theoretical ones. A bigger K means a longer effective length and a lower buckling load.",
    },
    {
      kind: "callout",
      tone: "warn",
      title: "The short-column limit",
      text: "Euler assumes the material stays elastic to buckling. When σ_cr exceeds the yield strength the column squashes before it can buckle elastically, and the Euler load is unattainable. The limiting slenderness λ₁ = π√(E/f_y) marks the boundary: below it, yielding governs and a design curve — not Euler — must be used.",
    },
    { kind: "heading", text: "Worked example — Euler critical load" },
    {
      kind: "worked",
      example: COLUMN_BUCKLING_EXAMPLE,
      note: "Live output of the struct.column_buckling module: a 100×100 solid steel column, 3 m long and pinned–pinned, gives L_e = 3000 mm, r = 28.87 mm, λ = 103.92 and P_cr = 1827.70 kN (σ_cr = 182.77 MPa ≤ f_y = 275 MPa, so elastic buckling governs).",
    },
    { kind: "heading", text: "Real design resistance — Eurocode 3 buckling curves" },
    {
      kind: "prose",
      text: "Eurocode 3 (§6.3.1) reduces the squash load A·f_y by a factor χ that depends on the **non-dimensional slenderness** λ̄ = √(A·f_y/N_cr) and on an imperfection factor α read from a buckling curve (a0/a/b/c/d = 0.13/0.21/0.34/0.49/0.76), chosen for the section type and buckling axis. Below λ̄ = 0.2 there is no reduction (χ = 1). The design resistance is then N_b,Rd = χ·A·f_y/γ_M1.",
    },
    {
      kind: "math",
      latex: "\\bar\\lambda = \\sqrt{\\dfrac{A f_y}{N_{cr}}}, \\;\\; \\Phi = 0.5\\big[1 + \\alpha(\\bar\\lambda - 0.2) + \\bar\\lambda^{2}\\big], \\;\\; \\chi = \\dfrac{1}{\\Phi + \\sqrt{\\Phi^{2} - \\bar\\lambda^{2}}} \\le 1, \\;\\; N_{b,Rd} = \\dfrac{\\chi A f_y}{\\gamma_{M1}}",
      caption: "EC3 §6.3.1: non-dimensional slenderness, the Φ term, the reduction factor χ and the design buckling resistance.",
    },
    {
      kind: "worked",
      example: COLUMN_BUCKLING_EC3_EXAMPLE,
      note: "The same column to EC3, curve c: λ̄ = 1.227, Φ = 1.5038, χ = 0.4213, so N_b,Rd = χ·A·f_y/γ_M1 = 1158.46 kN — just 63 % of the ideal Euler load. The marker drops from the Euler branch (0.665) onto the EC3 curve (0.421).",
    },
    { kind: "heading", text: "US practice — AISC 360 §E3" },
    {
      kind: "prose",
      text: "AISC 360 §E3 works in stress. The elastic buckling stress F_e = π²E/(L_e/r)² is compared with a slenderness limit: if L_e/r ≤ 4.71√(E/F_y) the column is **inelastic** and F_cr = 0.658^(F_y/F_e)·F_y; otherwise it is **elastic** and F_cr = 0.877·F_e. The nominal strength is P_n = F_cr·A_g, and LRFD applies the resistance factor φ_c = 0.90. (Report P_n and an ASD check is simply P_n/Ω_c with Ω_c = 1.67.)",
    },
    {
      kind: "math",
      latex: "F_e = \\dfrac{\\pi^2 E}{(L_e/r)^2}, \\quad F_{cr} = \\begin{cases} 0.658^{\\,F_y/F_e}\\,F_y & L_e/r \\le 4.71\\sqrt{E/F_y} \\\\ 0.877\\,F_e & \\text{otherwise} \\end{cases}, \\quad \\phi_c P_n = 0.90\\,F_{cr} A_g",
      caption: "AISC 360 §E3: elastic stress, the inelastic/elastic split for F_cr, and the LRFD design strength.",
    },
    {
      kind: "worked",
      example: COLUMN_BUCKLING_AISC_EXAMPLE,
      note: "The same column to AISC 360: λ = 103.92 ≤ 4.71√(E/F_y) = 127.02, so the inelastic branch applies — F_cr = 0.658^(275/182.77)·275 = 146.50 MPa, P_n = 1464.98 kN and φ_c·P_n = 1318.48 kN. A useful side-by-side with the EC3 N_b,Rd = 1158.46 kN on the identical column.",
    },
    { kind: "heading", text: "Any section" },
    {
      kind: "prose",
      text: "Only A and I enter the calculation, so any section works. Enter I and A directly, or give the dimensions of a real one and the engine derives them about the **weak axis** — the axis that governs buckling. A rectangle uses I = b·h³/12 on its minor axis; a solid circle uses I = πD⁴/64, A = πD²/4; a hollow tube subtracts the bore, I = π(D⁴−d⁴)/64 with d = D−2t.",
    },
    {
      kind: "math",
      latex: "I_{rect} = \\dfrac{b\\,h^{3}}{12}, \\qquad I_{solid} = \\dfrac{\\pi D^{4}}{64}, \\qquad I_{hollow} = \\dfrac{\\pi\\,(D^{4} - d^{4})}{64}\\;\\;(d = D - 2t)",
      caption: "Second moment of area for the built-in section shapes (weak axis for the rectangle).",
    },
    { kind: "heading", text: "Solving for the maximum length" },
    {
      kind: "prose",
      text: "The commonest design question is the inverse: **how long can this strut be under a given load?** Because capacity falls monotonically with length, this has a unique answer. For Euler it is closed-form, L_max = (1/K)√(π²EI/P_target); for the EC3 and AISC curves the engine solves capacity(L) = P_target numerically and shows the iteration trace, then verifies the capacity at the length it found.",
    },
    {
      kind: "math",
      latex: "L_{max} = \\dfrac{1}{K}\\sqrt{\\dfrac{\\pi^2 E I}{P_{target}}}",
      caption: "The closed-form maximum length for the Euler method; the code curves invert capacity(L) = P_target iteratively.",
    },
    {
      kind: "heading", text: "The slenderness curve" },
    {
      kind: "prose",
      text: "The reduction curve below plots χ = N/N_pl against the non-dimensional slenderness λ̄. The ideal **Euler branch** χ = 1/λ̄² is the ceiling; the **yield cap** χ = 1 is the squash limit for stocky columns; and the **code reduction curve** (EC3 or AISC) runs below both, the gap being the penalty for real imperfections. The marker shows where this column sits on its governing curve.",
    },
    {
      kind: "figure",
      title: "EC3 reduction curve (buckling curve c)",
      caption:
        "The EC3 curve-c reduction for the worked column: the marker at (λ̄ = 1.227, χ = 0.421) sits well below the Euler branch and the yield cap — the design penalty for imperfections and yielding.",
      plot: COLUMN_BUCKLING_EC3_EXAMPLE.plot as PlotSpec,
    },
  ],
});

const RC_COLUMN = defineGuide({
  slug: "rc-column",
  title: "RC column — axial–moment (N–M) interaction",
  domain: "structural",
  icon: "cube",
  status: "grounded",
  summary:
    "A short reinforced-concrete column carries axial load and bending together, and its strength is not a single number but an envelope of (N, M) pairs — the interaction diagram. This builds that diagram from strain compatibility: the squash load, the balanced point, pure bending and pure tension anchors, then the moment capacity M_Rd at a given axial load, or a utilisation check of a demand pair. Works for a rectangular or circular section by EC2, ACI 318 or BS 8110, and for a rectangular section under biaxial bending to BS 8110-1 §3.8.4.5.",
  standards: ["BS 8110-1", "BS EN 1992-1-1", "ACI 318"],
  methodKey: "struct.rc_column",
  blocks: [
    { kind: "heading", text: "Why a column has an interaction diagram" },
    {
      kind: "prose",
      text: "A beam has one bending capacity; a column does not. Adding axial compression first **helps** — it closes the tension crack and lets the section carry more moment — until the concrete reaches its crushing strain, after which more axial load **reduces** the moment it can also carry. The full strength is therefore a curve in the (N, M) plane: the **interaction diagram**. A demand point (N_Ed, M_Ed) is safe when it falls inside that envelope. Every point on the curve is a different **neutral-axis depth c**, found from the same rule as a beam — plane sections stay plane, the concrete crushes at its ultimate strain ε_cu, and the steel is elastic–perfectly-plastic to ±f_yd.",
    },
    {
      kind: "params",
      title: "Nomenclature",
      parameters: [
        { symbol: "b, h", name: "Rectangular width and depth", role: "given", unit: "mm" },
        { symbol: "D", name: "Circular diameter", role: "given", unit: "mm" },
        { symbol: "A_{st}", name: "Total longitudinal steel area", role: "given", unit: "mm²" },
        { symbol: "f_{ck}\\,/\\,f'_c", name: "Concrete strength (EC2 / ACI)", role: "given", unit: "MPa" },
        { symbol: "f_{yk}\\,/\\,f_y", name: "Steel yield (EC2 / ACI)", role: "given", unit: "MPa" },
        { symbol: "N_{Ed}\\,/\\,P_u", name: "Factored axial load", role: "given", unit: "kN" },
        { symbol: "M_{Ed}\\,/\\,M_u", name: "Factored moment (check mode)", role: "given", unit: "kN·m" },
        { symbol: "c", name: "Neutral-axis depth", role: "derived", unit: "mm" },
        { symbol: "\\varepsilon_{cu}", name: "Ultimate concrete strain", role: "derived", unit: "" },
        { symbol: "N_0", name: "Squash load (pure axial)", role: "derived", unit: "kN" },
        { symbol: "N_{bal}, M_{bal}", name: "Balanced-point axial and moment", role: "derived", unit: "kN / kN·m" },
        { symbol: "M_0", name: "Pure-bending capacity (N = 0)", role: "derived", unit: "kN·m" },
        { symbol: "N_t", name: "Pure-tension capacity", role: "derived", unit: "kN" },
        { symbol: "M_{Rd}", name: "Moment capacity at N_Ed", role: "derived", unit: "kN·m" },
      ],
    },
    { kind: "heading", text: "The four anchor points" },
    {
      kind: "prose",
      text: "The whole envelope is pinned down by four points that need no iteration. The **squash load** N₀ is the pure axial capacity — the entire concrete and all the steel in compression. The **pure-tension** capacity N_t is all the steel yielding in tension with the concrete cracked out. Between them, the **balanced point** is where the extreme tension steel just reaches yield as the concrete crushes — the transition between compression-controlled (above) and tension-controlled (below) behaviour — and **pure bending** M₀ is the moment when the net axial force is zero, the section acting as a beam.",
    },
    {
      kind: "math",
      latex: "N_0 = f_{cd}(A_g - A_{st}) + f_{yd}A_{st}, \\quad N_t = -f_{yd}A_{st}, \\quad c_{bal} = \\dfrac{\\varepsilon_{cu}}{\\varepsilon_{cu} + \\varepsilon_y}\\,d",
      caption: "Squash load, pure-tension anchor, and the neutral-axis depth at the balanced point (ε_y = f_yd/E_s).",
    },
    {
      kind: "callout",
      tone: "define",
      title: "Compression- vs tension-controlled",
      text: "Above the balanced point (N > N_bal) the concrete crushes before the steel yields — a brittle, compression-controlled failure. Below it the steel yields first, giving warning by deflection and cracking. Codes reward the ductile region: EC2 through the strain limits, ACI 318 by raising φ from 0.65 toward 0.90 as the net tensile strain grows.",
    },
    { kind: "heading", text: "EC2 — the rectangular stress block" },
    {
      kind: "prose",
      text: "Eurocode 2 models the compression zone as a rectangular block of depth λ·c carrying a uniform stress η·f_cd, with f_cd = α_cc·f_ck/γ_c (α_cc = 0.85, UK National Annex — the EC2 recommended value is 1.0; γ_c = 1.5) and steel design yield f_yd = f_yk/γ_s (γ_s = 1.15). For strengths up to C50/60, λ = 0.8, η = 1.0 and the crushing strain ε_cu = 0.0035. Summing the concrete block and every reinforcement layer at its own strain gives the axial force N(c) and moment M(c) for any neutral-axis depth c.",
    },
    {
      kind: "math",
      latex: "f_{cd} = \\dfrac{\\alpha_{cc} f_{ck}}{\\gamma_c}, \\quad f_{yd} = \\dfrac{f_{yk}}{\\gamma_s}, \\quad \\text{block: depth } \\lambda c \\text{ at stress } \\eta f_{cd}, \\;\\; \\varepsilon_{cu} = 0.0035",
      caption: "EC2 §3.1.7 design strengths and the rectangular stress-block geometry.",
    },
    { kind: "heading", text: "ACI 318 — the Whitney block" },
    {
      kind: "prose",
      text: "ACI 318 uses the equivalent rectangular (Whitney) block: a uniform stress 0.85·f'_c over a depth a = β₁·c, with β₁ = 0.85 for f'_c ≤ 28 MPa reducing by 0.05 per 7 MPa above (floor 0.65), and ε_cu = 0.003. The nominal capacity is then reduced by a strength-reduction factor φ that varies with the net tensile strain — 0.65 for compression-controlled sections, rising to 0.90 when the section is tension-controlled — and a tied column's axial strength is capped at 0.80·φ·P₀.",
    },
    {
      kind: "math",
      latex: "\\sigma = 0.85\\,f'_c, \\quad a = \\beta_1 c, \\quad \\varepsilon_{cu} = 0.003, \\quad \\phi P_n \\le 0.80\\,\\phi P_0 \\;(\\text{tied})",
      caption: "ACI 318 §22.2 / §22.4: the Whitney block, its depth factor, and the tied-column axial cap.",
    },
    { kind: "heading", text: "Any section" },
    {
      kind: "prose",
      text: "The method only needs the concrete outline and where the steel sits, so it generalises to any section. A **rectangular** column takes b × h with the steel given per face — rectangular columns in this module use **symmetric steel (A_s′ = A_s per face)**; the plastic centroid is the geometric centroid only then, and an asymmetric section needs a different treatment. A **circular** column takes the diameter D with n bars spread on a ring at the cover radius, and the engine integrates the curved compression zone the same way. In both, each reinforcement layer contributes at the strain its depth implies under the assumed neutral axis.",
    },
    { kind: "heading", text: "Solving for the unknown" },
    {
      kind: "prose",
      text: "Two questions share one machine. **Capacity** (solve for the moment): given the factored axial load N_Ed, find the neutral-axis depth c whose axial force matches it, and read off M_Rd = M(c) — the moment the column can carry at that axial load. **Check** (utilisation): given a demand pair (N_Ed, M_Ed), find M_Rd at that N_Ed and report util = M_Ed/M_Rd ≤ 1, i.e. whether the point sits inside the envelope. Because N(c) is monotonic, the depth that matches N_Ed is unique.",
    },
    {
      kind: "math",
      latex: "\\text{find } c:\\; N_d(c) = N_{Ed} \\;\\Rightarrow\\; M_{Rd} = M_d(c), \\qquad \\text{util} = \\dfrac{M_{Ed}}{M_{Rd}} \\le 1",
      caption: "The capacity solve (neutral-axis depth matching N_Ed) and the utilisation check against the envelope.",
    },
    { kind: "heading", text: "Worked example — moment capacity at N_Ed (EC2)" },
    {
      kind: "worked",
      example: RC_COLUMN_EXAMPLE,
      note: "Live output of the struct.rc_column module: a 300 × 500 mm EC2 column with symmetric steel (1470 mm² per face). f_cd = 17.0 MPa (α_cc = 0.85, UK National Annex), squash N₀ = 3778.3 kN, pure tension N_t = −1278.3 kN. At N_Ed = 1107.57 kN the neutral axis lands at c = 277.59 mm — exactly the balanced depth — so M_Rd = 408.0 kN·m equals the balanced moment.",
    },
    {
      kind: "figure",
      title: "N–M interaction diagram",
      caption:
        "The interaction envelope for the worked column, swept from pure tension (N_t = −1278 kN) through pure bending (M₀ = 262 kN·m) and the balanced point to the squash load (N₀ = 3778 kN). The marker at (M = 408, N = 1108) sits on the balanced nose, where moment capacity peaks.",
      plot: RC_COLUMN_EXAMPLE.plot as PlotSpec,
    },
    { kind: "heading", text: "Biaxial bending (BS 8110-1 §3.8.4.5)" },
    {
      kind: "prose",
      text: "A corner column bends about **both** axes at once, and checking each axis separately overstates its strength. For a symmetrically-reinforced rectangular section, BS 8110-1 §3.8.4.5 combines the two moments into a single **equivalent uniaxial moment M′** about the governing axis: M_x′ = M_x + β·(h′/b′)·M_y when M_x/h′ ≥ M_y/b′ (eq 40), otherwise M_y′ = M_y + β·(b′/h′)·M_x (eq 41). The coefficient β comes from Table 3.22 at the axial ratio N/(b·h·f_cu) — 1.00 at zero axial load, falling to 0.30 at a ratio of 0.6 or more — and h′ and b′ are the effective depths from Figure 3.22 (h − cover and b − cover here, since each face carries one layer of steel). The equivalent moment is then checked against the uniaxial capacity about the governing axis at the same axial load, util = M′/M_R,gov ≤ 1. The method is BS 8110 only: Eurocode 2 §5.8.9 uses a power-law interaction instead, and ACI 318 has no simplified biaxial equation at all.",
    },
    {
      kind: "math",
      latex: "M_x' = M_x + \\beta\\,\\dfrac{h'}{b'}\\,M_y \\;\\; (M_x/h' \\ge M_y/b'), \\qquad M_y' = M_y + \\beta\\,\\dfrac{b'}{h'}\\,M_x \\;\\; (M_x/h' < M_y/b'), \\qquad \\text{util} = \\dfrac{M'}{M_{R,gov}} \\le 1",
      caption: "BS 8110-1 §3.8.4.5 eqs 40–41: the equivalent uniaxial moment and its utilisation.",
    },
  ],
});

const BEARING_CAPACITY = defineGuide({
  slug: "bearing-capacity",
  title: "Bearing capacity of a shallow foundation",
  domain: "geotechnical",
  icon: "layers",
  status: "grounded",
  summary:
    "How much pressure can the ground under a footing carry before it fails by shear? The answer is the classic three-term equation q_ult = c·N_c + q·N_q + ½γB·N_γ — a cohesion term, a surcharge (embedment) term and a self-weight term, each corrected for the footing's shape, its depth and the load's inclination. This builds that equation from first principles for any footing (strip, square, circular or rectangular), drained or undrained, by Terzaghi, Meyerhof or Eurocode 7 — then either reports the capacity of a footing or sizes the least footing that carries a load.",
  standards: ["Terzaghi 1943", "Meyerhof 1963", "BS EN 1997-1"],
  methodKey: "geotech.bearing_capacity",
  blocks: [
    { kind: "heading", text: "The bearing-capacity failure" },
    {
      kind: "prose",
      text: "Load a footing until the soil beneath it gives way and it does not squeeze out gently — it fails in **shear**. A rigid wedge of soil directly under the base is driven down, pushing radial shear fans out to each side that lift passive wedges up and away. **Ultimate bearing capacity** q_ult is the contact pressure at which that whole mechanism forms. Terzaghi's insight (1943) was that the pressure needed to trigger it is the sum of three independent resistances: the soil's **cohesion**, the **surcharge** of the ground sitting beside the footing at founding level, and the **self-weight** of the failing soil wedge itself.",
    },
    {
      kind: "params",
      title: "Nomenclature",
      parameters: [
        { symbol: "B", name: "Footing width (diameter if circular)", role: "given", unit: "m" },
        { symbol: "L", name: "Footing length (rectangular)", role: "given", unit: "m" },
        { symbol: "D_f", name: "Founding depth below ground", role: "given", unit: "m" },
        { symbol: "\\gamma", name: "Soil unit weight", role: "given", unit: "kN/m³" },
        { symbol: "c", name: "Cohesion: c′ drained, c_u undrained", role: "given", unit: "kPa" },
        { symbol: "\\varphi'", name: "Angle of shearing resistance", role: "given", unit: "°" },
        { symbol: "q", name: "Surcharge at founding level = γ·D_f", role: "derived", unit: "kPa" },
        { symbol: "N_c, N_q, N_\\gamma", name: "Bearing-capacity factors (functions of φ)", role: "derived", unit: "" },
        { symbol: "s, d, i", name: "Shape, depth and inclination factors", role: "derived", unit: "" },
        { symbol: "q_{ult}", name: "Ultimate bearing capacity", role: "derived", unit: "kPa" },
        { symbol: "q_{net}", name: "Net ultimate = q_ult − q", role: "derived", unit: "kPa" },
        { symbol: "q_{all}", name: "Allowable = q_ult / FS", role: "derived", unit: "kPa" },
        { symbol: "Q_{all}", name: "Allowable load = q_all · A", role: "derived", unit: "kN" },
      ],
    },
    { kind: "heading", text: "The three-term equation" },
    {
      kind: "prose",
      text: "For an infinitely long **strip** footing the ultimate capacity is the bare superposition below. The first term is the shear strength contributed by **cohesion**; the second is the confinement from the **surcharge** q = γ·D_f of soil beside the footing (deeper footings are stronger); the third is the weight of the failing wedge, which grows with the footing width B. The three factors N_c, N_q and N_γ are pure functions of the friction angle φ and carry all the bearing theory — they climb steeply as φ increases, which is why dense sand and stiff ground carry so much more than loose or soft soil.",
    },
    {
      kind: "math",
      latex: "q_{ult} = c\\,N_c + q\\,N_q + \\tfrac12\\,\\gamma B\\,N_\\gamma, \\qquad q = \\gamma D_f",
      caption: "Terzaghi's three-term superposition for a strip footing: cohesion, surcharge and self-weight.",
    },
    {
      kind: "callout",
      tone: "note",
      title: "Real footings need correction factors",
      text: "That equation is for a vertically loaded strip. A real footing is square, circular or rectangular, is founded at some depth, and may carry an inclined load — so each term is multiplied by a shape factor s, a depth factor d and an inclination factor i. The full equation the engine assembles is q_ult = c·N_c·s_c·d_c·i_c + q·N_q·s_q·d_q·i_q + ½γB·N_γ·s_γ·d_γ·i_γ.",
    },
    { kind: "heading", text: "The bearing-capacity factors — three methods" },
    {
      kind: "prose",
      text: "The methods agree on the physics but differ in how they compute N_γ and which corrections they carry. **Terzaghi (1943)** — the original theory — uses closed forms for N_c and N_q and empirical shape constants (0.4γB for a square, 0.3γB for a circle), with no depth or inclination factors. **Meyerhof (1963)** adopts the Prandtl–Reissner N_q = e^{π tanφ}·tan²(45+φ/2) and adds a full set of shape, depth and inclination factors — the general-purpose working-stress method. **Eurocode 7** shares that N_q but sets N_γ = 2(N_q−1)·tanφ and, crucially, applies **partial factors** to the ground strength rather than a single global factor of safety.",
    },
    {
      kind: "math",
      latex: "N_q = e^{\\pi\\tan\\varphi}\\tan^2\\!\\left(45+\\tfrac{\\varphi}{2}\\right), \\quad N_c = (N_q-1)\\cot\\varphi, \\quad N_\\gamma = \\begin{cases}(N_q-1)\\tan(1.4\\varphi) & \\text{Meyerhof}\\\\ 2(N_q-1)\\tan\\varphi & \\text{EC7}\\end{cases}",
      caption: "Meyerhof / EC7 bearing-capacity factors. Terzaghi uses N_q = a²/(2cos²(45+φ/2)) with a = e^{(3π/4−φ/2)tanφ}, and N_γ read from his published table (Bowles 1988), interpolated between tabulated angles.",
    },
    { kind: "heading", text: "Drained vs undrained" },
    {
      kind: "prose",
      text: "The strength you use depends on how fast the load is applied relative to how fast the soil drains. A **drained** analysis uses effective-stress parameters c′ and φ′ — the long-term case, and the natural one for sand. An **undrained** analysis is the total-stress, short-term case for clay: with φ = 0 the factors collapse to N_c = 5.14 (π+2; Terzaghi uses 5.7), N_q = 1 and **N_γ = 0**, so the self-weight term vanishes and q_ult = c_u·N_c·(shape·depth) + q. Choosing the wrong condition can change the answer several-fold, so it is the first decision the engine asks you to make.",
    },
    {
      kind: "callout",
      tone: "warn",
      title: "Net capacity and the water table",
      text: "The footing only adds q_net = q_ult − q over what the excavated soil already imposed, so settlement and safety are judged on the net capacity. And a water table inside the failure zone replaces γ with the submerged γ′ ≈ γ − 9.81, roughly halving the self-weight term — always check where the water is.",
    },
    { kind: "heading", text: "Eurocode 7 — a design resistance, not an allowable" },
    {
      kind: "prose",
      text: "Terzaghi and Meyerhof give a working-stress **allowable** pressure q_all = q_ult / FS, with a global factor of safety FS ≈ 3 covering every uncertainty at once. Eurocode 7 instead factors the **sources** of uncertainty: the design strengths are φ_d = arctan(tanφ′/γ_φ) and c_d = c′/γ_c (γ_φ = γ_c = 1.25; γ_cu = 1.4 on undrained strength), the factors are recomputed from those weakened strengths, and the result is a **design resistance** q_Rd checked directly against the design action. Same physics, a more transparent treatment of risk.",
    },
    {
      kind: "math",
      latex: "\\text{TER/MEY:}\\;\\; q_{all} = \\dfrac{q_{ult}}{FS} \\qquad\\qquad \\text{EC7:}\\;\\; \\varphi_d = \\arctan\\!\\dfrac{\\tan\\varphi'}{\\gamma_\\varphi},\\;\\; c_d = \\dfrac{c'}{\\gamma_c} \\;\\Rightarrow\\; q_{Rd}",
      caption: "Global factor of safety (working stress) versus EC7's partial factors on the ground strength.",
    },
    { kind: "heading", text: "Solving for the unknown" },
    {
      kind: "prose",
      text: "Two questions share one engine. **Capacity**: given the footing size, report q_ult, the net and allowable capacities and the allowable load Q_all = q_all·A — and, if a working load is supplied, the mobilised factor of safety. **Footing size**: given a required load Q, find the least width B (diameter, or width at a fixed L/B) whose allowable capacity carries it. Sizing needs iteration because the self-weight term ½γB·N_γ itself grows with B, so the engine solves q_all(B)·A(B) = Q by bisection. An impossible load is reported honestly rather than fabricated.",
    },
    {
      kind: "math",
      latex: "\\text{capacity: } Q_{all} = \\dfrac{q_{ult}}{FS}\\,A \\qquad \\text{footing size: find } B:\\; q_{all}(B)\\,A(B) = Q",
      caption: "The two solve directions — the capacity of a given footing, or the least footing for a given load.",
    },
    { kind: "heading", text: "Worked example — Meyerhof strip footing (drained)" },
    {
      kind: "worked",
      example: BEARING_CAPACITY_EXAMPLE,
      note: "Live output of the geotech.bearing_capacity module: a 2 m strip footing founded 1 m deep in a drained sand (γ = 18 kN/m³, c′ = 0, φ′ = 30°) by Meyerhof. The factors are N_c = 30.14, N_q = 18.40, N_γ = 15.67; with depth factors d_c = 1.173, d_q = d_γ = 1.087 (Meyerhof, D_f/B = 0.5, φ′ = 30°): surcharge 18·18.40·1.087 = 360 kPa, self-weight ½·18·2·15.67·1.087 = 306 kPa, q_ult = 666.4 kPa, giving q_all = 222.1 kPa and an allowable line load of 444.3 kN/m at FS = 3.",
    },
    {
      kind: "figure",
      title: "Bearing capacity vs footing width, and the three-term split",
      caption:
        "Left: q_ult climbs with the footing width B as the self-weight term grows, with the operating point marked at B = 2 m. Right: q_ult split into its cohesion, surcharge and self-weight contributions — here (c′ = 0) the capacity is all surcharge (360 kPa) and self-weight (306 kPa).",
      plot: BEARING_CAPACITY_EXAMPLE.plot as PlotSpec,
    },
  ],
});

const PILE_CAPACITY = defineGuide({
  slug: "pile-capacity",
  title: "Axial pile capacity (BS 8004, Eurocode 7 & ACI 318)",
  domain: "geotechnical",
  icon: "layers",
  status: "grounded",
  summary:
    "How much axial load can a single pile carry before the soil gives way? The answer is the sum of two resistances — the friction along the shaft and the bearing at the base — each from the soil's strength, factored per code: a global factor of safety under BS 8004 and ACI 318, partial factors with a correlation factor under Eurocode 7 §7. This builds both resistances from first principles for a pile in undrained clay (the α-method) or drained sand (the β-method), then either reports the capacity of a given pile or finds the least pile length that carries a load — with an optional pile-cap check, the cap treated as a pad on piles.",
  standards: ["BS 8004", "BS EN 1997-1", "ACI 318"],
  methodKey: "geotech.pile_capacity",
  blocks: [
    { kind: "heading", text: "Shaft friction plus end bearing" },
    {
      kind: "prose",
      text: "A pile carries its load in two ways at once. The soil gripping the shaft resists by friction along the whole embedded length, and the soil under the base resists by bearing on the pile's cross-section. The ultimate capacity Q_u is the sum of the two — the shaft resistance Q_s and the end-bearing resistance Q_b — and the capacity the designer may actually use is that sum divided by a factor of safety, or factored by partial factors, depending on the code. Nothing else enters: no group effect, no lateral load, no settlement — this module answers the axial question only.",
    },
    {
      kind: "math",
      latex: "Q_u = Q_s + Q_b, \\qquad Q_s = A_s\\,f_s, \\qquad Q_b = A_b\\,q_b",
      caption: "Ultimate capacity as the sum of shaft and end-bearing resistance; A_s = πDL is the shaft area, A_b = πD²/4 the base area.",
    },
    {
      kind: "params",
      title: "Nomenclature",
      parameters: [
        { symbol: "D, L", name: "Pile diameter & length", role: "given", unit: "m" },
        { symbol: "A_s, A_b", name: "Shaft area & base area", role: "derived", unit: "m²" },
        { symbol: "f_s", name: "Unit shaft friction (average over the length)", role: "derived", unit: "kPa" },
        { symbol: "q_b", name: "End-bearing pressure at the base", role: "derived", unit: "kPa" },
        { symbol: "Q_s, Q_b", name: "Shaft & end-bearing resistance", role: "derived", unit: "kN" },
        { symbol: "Q_u", name: "Ultimate capacity", role: "derived", unit: "kN" },
        { symbol: "Q_a, R_{c;d}", name: "Allowable capacity (FS) / design resistance (EC7)", role: "derived", unit: "kN" },
        { symbol: "U, FS_{mob}", name: "Utilisation (load ÷ capacity) & mobilised factor of safety", role: "derived", unit: "" },
        { symbol: "L_{req}", name: "Required pile length (pile_length mode)", role: "derived", unit: "m" },
        { symbol: "\\alpha, N_c", name: "Adhesion factor & end-bearing factor (clay)", role: "given", unit: "" },
        { symbol: "\\beta", name: "Shaft coefficient (sand; Burland default when omitted)", role: "given", unit: "" },
        { symbol: "N_q", name: "End-bearing factor (sand, from φ′)", role: "derived", unit: "" },
        { symbol: "\\varphi', \\gamma'", name: "Friction angle & effective unit weight (sand)", role: "given", unit: "°, kN/m³" },
      ],
    },
    { kind: "heading", text: "The α-method in clay" },
    {
      kind: "prose",
      text: "In an undrained clay the shaft friction is a fraction of the undrained strength: f_s = α·c_u, where α is the adhesion factor — 0.7 is the bored-pile value for a stiff clay, and a driven pile takes a higher α because driving remoulds and then re-gains the clay differently. The end bearing is the bearing-capacity pressure at the base, q_b = N_c·c_u, with N_c = 9 for a deep pile base. Both use the same strength the site investigation reports; where the base clay is stronger than the shaft average, the base strength is entered separately and the shaft keeps its own average.",
    },
    {
      kind: "math",
      latex: "f_s = \\alpha\\,c_u, \\qquad q_b = N_c\\,c_u, \\qquad N_c = 9",
      caption: "The α-method: shaft friction from the adhesion factor, end pressure from the deep bearing factor.",
    },
    { kind: "heading", text: "The β-method in sand" },
    {
      kind: "prose",
      text: "In a drained sand the shaft friction grows with the effective stress: f_s = β·σ′_v, taken at the mid-length of the pile (the average of a linear variation), and the end bearing is q_b = N_q·σ′_v at the base, where N_q is the Prandtl–Reissner bearing factor for the friction angle. When no β is given, Burland's value β = (1 − sinφ′)·tanφ′ is used — the shaft friction of a pile in sand is a friction on the pile-soil interface, so it is bounded by the sand's own friction angle. No critical-depth cap is applied to q_b; a very long pile in a dense sand will show a large end pressure, and the engineer should check it against the site's own limits.",
    },
    {
      kind: "math",
      latex: "f_s = \\beta\\,\\sigma'_v, \\qquad q_b = N_q\\,\\sigma'_v, \\qquad \\beta = (1 - \\sin\\varphi')\\tan\\varphi'",
      caption: "The β-method: shaft friction from the effective stress at mid-length, end pressure at the base; Burland's β when none is given.",
    },
    { kind: "heading", text: "Worked example — capacity (BS 8004)" },
    {
      kind: "worked",
      example: PILE_CAPACITY_EXAMPLE,
      note: "Live output of the geotech.pile_capacity module: a bored pile, D = 0.6 m, L = 15 m, in clay with c_u = 60 kPa along the shaft and 80 kPa at the base, α = 0.7, N_c = 9. Shaft area 28.27 m² at f_s = 42.0 kPa gives Q_s = 1,187.5 kN; base area 0.2827 m² at q_b = 720.0 kPa gives Q_b = 203.6 kN; Q_u = 1,391.1 kN and, at FS = 2.5, Q_all = 556.4 kN. With an applied load of 500 kN the utilisation is 0.899 and the mobilised factor of safety 2.78.",
    },
    { kind: "heading", text: "Factoring the capacity: BS 8004 / ACI vs Eurocode 7" },
    {
      kind: "prose",
      text: "BS 8004 and ACI 318 both work on the ultimate capacity and divide it by a global factor of safety — Q_all = Q_u / FS, with FS = 2.5 the usual value for a single pile. Eurocode 7 instead factors the inputs and the result, under Design Approach 1, Combination 2 (DA1-C2, UK National Annex): the design strength c_u,d = c_u / γ_cu (γ_cu = 1.4) is used for both shaft and base, the calculated resistance R_c;cal is divided by the correlation factor ξ = 1.55 (UK NA Table A.NA.10, one ground-test profile) to give the characteristic resistance R_c;k, and that is divided by the total resistance factor γ_t = 2.0 (UK NA Table A.NA.7, bored pile, R4 without explicit SLS verification) and the model factor γ_Rd = 1.4 (UK NA A.3.3.2, for design by calculation) to give the design resistance R_c;d — a lumped divisor of 4.34. The EC7 numbers are therefore smaller at every step, and the module reports no Q_all or mobilised FS on that path — the utilisation against R_c;d is the verdict.",
    },
    {
      kind: "math",
      latex: "Q_a = \\dfrac{Q_u}{FS}, \\qquad R_{c;k} = \\dfrac{R_{c;cal}}{\\xi}, \\qquad R_{c;d} = \\dfrac{R_{c;k}}{\\gamma_t}",
      caption: "Global factor of safety (BS 8004 / ACI) against the EC7 partial-factor chain.",
    },
    { kind: "heading", text: "The same pile to Eurocode 7" },
    {
      kind: "worked",
      example: PILE_CAPACITY_EC7_EXAMPLE,
      note: "The identical 0.6 m × 15 m pile to EC7 (DA1-C2, UK NA: γ_cu = 1.4, ξ = 1.55, γ_t = 2.0, γ_Rd = 1.4): design strengths 42.86 kPa (shaft) and 57.14 kPa (base), f_s,d = 30.0 kPa, Q_s,cal = 848.2 kN, q_b,d = 514.29 kPa, Q_b,cal = 145.4 kN, R_c;cal = 993.6 kN, R_c;k = 641.1 kN and R_c;d = 228.9 kN. The same pile, the same ground — the design resistance is 228.9 kN against an allowable 556.4 kN under BS 8004.",
    },
    { kind: "heading", text: "The same question in sand, to ACI" },
    {
      kind: "worked",
      example: PILE_CAPACITY_ACI_EXAMPLE,
      note: "A 0.5 m × 12 m pile in sand (φ′ = 32°, γ′ = 10 kN/m³, β = 0.3, FS = 3): N_q = 23.18, average shaft friction 18.0 kPa, Q_s = 339.3 kN, end pressure 2,781.21 kPa, Q_b = 546.1 kN, Q_u = 885.4 kN and Q_all = 295.1 kN. With β left out, Burland's value at φ′ = 32° is 0.2937 — close to the 0.3 used here.",
    },
    { kind: "heading", text: "Solving for the pile length" },
    {
      kind: "prose",
      text: "In pile_length mode the question is turned around: the load is given and the length is the answer. The shaft resistance grows linearly with length while the end bearing grows with the square of the length (the effective stress at the base is γ′·L in sand, and in clay the shaft term alone is linear), so the required length is the root of a quadratic — solved in closed form, then rounded up to the next 0.5 m, because a pile is built in half-metre lengths. For the BS 8004 clay pile above, a load of 800 kN needs an exact length of 22.69 m, so L_req = 23.0 m, at which Q_ult = 2,024.4 kN and Q_all = 809.8 kN. If the load is so large that no length in the search range carries it, the module says so honestly — an anomaly, not a fabricated number.",
    },
    { kind: "heading", text: "The pile cap — a pad on piles" },
    {
      kind: "prose",
      text: "Where the pile meets the column, a cap spreads the column load onto the pile heads. The check is optional and treats the cap exactly as the pad-footing module treats a pad: the concentric column load is shared equally between the piles of a square grid centred on the column; the bending moment at the column face comes from the pile reactions outside the face; one-way shear is checked at d from the face against the reactions beyond that section; punching is checked on the perimeter around the column, deducting the piles that fall inside it; and the shear at the column face is checked against the code maximum. The cap is always a check of a given cap and provided steel — it is never sized. BS 8110-1 §3.11, EC2 §6.4 and ACI 318 Chapter 13 each supply their own punching perimeter and resistance, as in the pad-footing chapter.",
    },
    {
      kind: "callout",
      tone: "warn",
      title: "What this module does not do",
      text: "Pile groups and group efficiency are out of scope — this is a single pile, and a group of piles interferes in ways a single-pile factor cannot honestly represent. Lateral loading, negative skin friction, settlement, dynamic or load-test calibration, and bored-versus-driven installation effects beyond the stated α/β values are likewise out of scope; a pile that needs any of those needs a fuller geotechnical design, not this module. FHWA LRFD pile methods are not cited — their documents could not be verified from the sources available, so they are left out rather than asserted.",
    },
  ],
});

const LATERAL_EARTH_PRESSURE = defineGuide({
  slug: "lateral-earth-pressure",
  title: "Lateral earth pressure & retaining walls",
  domain: "geotechnical",
  icon: "layers",
  status: "grounded",
  summary:
    "How hard does retained soil push on a wall, and does the wall stand? The push depends on how the wall moves: yield away from the fill and it drops to its least (active, K_a); shove into the fill and it rises to its greatest (passive, K_p); hold a rigid wall still and it sits between (at-rest, K₀). This builds the earth-pressure coefficient from Rankine and Coulomb for any backfill — cohesion and its tension crack, a sloping surface, a surcharge, wall friction and a battered face, and a water table — integrates the pressure into the resultant thrust at its line of action, then checks a gravity wall against overturning, sliding and base pressure — and, when the foundation soil is given, against bearing capacity (FS ≥ 3.0, Das Ch. 19).",
  standards: ["Rankine 1857", "Coulomb 1776", "BS EN 1997-1", "BS 8002"],
  methodKey: "geotech.lateral_earth_pressure",
  blocks: [
    { kind: "heading", text: "Three states of a retained soil" },
    {
      kind: "prose",
      text: "At rest, the ground pushes sideways with a pressure that is some fraction K₀ of the vertical stress. Let the wall **yield away** from the fill — even a few millimetres — and the soil mobilises its own shear strength to help hold itself up, so the push drops to a minimum: the **active** state, coefficient K_a. Drive the wall **into** the fill instead and the soil resists, so the push climbs to a maximum: the **passive** state, K_p — this is what a footing toe or an anchor block relies on. The whole subject is the value of that coefficient K and the thrust P = ½K γ H² it produces on a wall of height H.",
    },
    {
      kind: "params",
      title: "Nomenclature",
      parameters: [
        { symbol: "H", name: "Retained height of the wall", role: "given", unit: "m" },
        { symbol: "\\gamma", name: "Backfill unit weight (γ_sat below water)", role: "given", unit: "kN/m³" },
        { symbol: "\\varphi'", name: "Angle of shearing resistance", role: "given", unit: "°" },
        { symbol: "c'", name: "Cohesion of the backfill", role: "given", unit: "kPa" },
        { symbol: "\\beta", name: "Backfill surface slope from horizontal", role: "given", unit: "°" },
        { symbol: "\\delta", name: "Wall friction angle (Coulomb)", role: "given", unit: "°" },
        { symbol: "q", name: "Uniform surcharge on the surface", role: "given", unit: "kPa" },
        { symbol: "K_a, K_p, K_0", name: "Active / passive / at-rest coefficient", role: "derived", unit: "" },
        { symbol: "\\sigma'_h", name: "Lateral effective pressure = K·σ′_v", role: "derived", unit: "kPa" },
        { symbol: "z_c", name: "Tension-crack depth (cohesive active)", role: "derived", unit: "m" },
        { symbol: "P", name: "Resultant thrust on the wall", role: "derived", unit: "kN/m" },
        { symbol: "\\bar{y}", name: "Line of action above the base", role: "derived", unit: "m" },
      ],
    },
    { kind: "heading", text: "Rankine's coefficients" },
    {
      kind: "prose",
      text: "Rankine (1857) treats the soil as a semi-infinite mass at the point of shear failure against a **smooth vertical wall**. For a level, cohesionless backfill the coefficient is a pure function of φ, and the active and passive values are reciprocals — a compact result that shows how much larger the passive resistance is (for φ = 30°, K_a = ⅓ but K_p = 3, a nine-fold ratio). A backfill sloping up at β reduces the active resistance and complicates the closed form.",
    },
    {
      kind: "math",
      latex: "K_a = \\dfrac{1-\\sin\\varphi}{1+\\sin\\varphi} = \\tan^2\\!\\left(45-\\tfrac{\\varphi}{2}\\right), \\qquad K_p = \\dfrac{1}{K_a} = \\tan^2\\!\\left(45+\\tfrac{\\varphi}{2}\\right)",
      caption: "Rankine active and passive coefficients for a level, cohesionless backfill against a smooth vertical wall.",
    },
    {
      kind: "math",
      latex: "K_a = \\cos\\beta\\;\\dfrac{\\cos\\beta-\\sqrt{\\cos^2\\beta-\\cos^2\\varphi}}{\\cos\\beta+\\sqrt{\\cos^2\\beta-\\cos^2\\varphi}} \\qquad (\\text{backfill sloping at }\\beta)",
      caption: "Sloping-backfill Rankine coefficient; the thrust then acts parallel to the surface, inclined at β.",
    },
    { kind: "heading", text: "Coulomb's wedge — wall friction and a battered face" },
    {
      kind: "prose",
      text: "Coulomb (1776) — the older theory — considers the equilibrium of the soil wedge that slides on a trial plane, and finds the plane that makes the thrust a maximum (active) or minimum (passive). Its strength is that it admits **wall friction** δ between soil and wall, a **battered** back face at angle θ from horizontal, and a sloping surface β all at once. Because the wall is rough, the thrust is inclined at δ to the normal, giving both a horizontal component P_h (which overturns and slides the wall) and a vertical component P_v (which helps hold it down). Rankine is the special case δ = 0, θ = 90°.",
    },
    {
      kind: "math",
      latex: "K_a = \\dfrac{\\sin^2(\\theta+\\varphi)}{\\sin^2\\theta\\,\\sin(\\theta-\\delta)\\left[1+\\sqrt{\\dfrac{\\sin(\\varphi+\\delta)\\,\\sin(\\varphi-\\beta)}{\\sin(\\theta-\\delta)\\,\\sin(\\theta+\\beta)}}\\,\\right]^2}",
      caption: "Coulomb active coefficient: θ is the back-face angle from horizontal, δ the wall friction, β the surface slope.",
    },
    { kind: "heading", text: "The at-rest state — Jaky's K₀" },
    {
      kind: "prose",
      text: "A wall stiff enough not to move (a basement wall braced by its floors, a rigid box culvert) never lets the soil reach the active state, so it must be designed for the larger **at-rest** pressure. For a normally consolidated soil Jaky's formula K₀ = 1 − sinφ′ is the standard estimate; over-consolidation locks in higher horizontal stress, raised by the factor OCR^{sinφ′}. Because K₀ > K_a, ignoring wall stiffness and designing for active pressure on a rigid wall is unconservative.",
    },
    {
      kind: "math",
      latex: "K_0 = (1-\\sin\\varphi')\\,\\mathrm{OCR}^{\\sin\\varphi'} \\qquad (\\text{Jaky, with Mayne–Kulhawy over-consolidation})",
      caption: "At-rest coefficient; OCR = 1 (normally consolidated) recovers Jaky's K₀ = 1 − sinφ′.",
    },
    { kind: "heading", text: "Cohesion and the tension crack" },
    {
      kind: "prose",
      text: "Cohesion c′ shifts the whole active pressure profile down by the constant 2c′√K_a, so near the surface the computed pressure is **negative** — the soil would have to pull on the wall, which it cannot. In reality it opens a **tension crack** down to the depth z_c where the active pressure first reaches zero; only below that does the wall feel any push. The crack can fill with rainwater and impose its own hydrostatic load, so a cohesive backfill is treated with care. Passive pressure gains the opposite bonus, +2c′√K_p.",
    },
    {
      kind: "math",
      latex: "\\sigma'_a = K_a\\,\\sigma'_v - 2c'\\sqrt{K_a}, \\qquad z_c = \\dfrac{2c'}{\\gamma\\sqrt{K_a}}",
      caption: "Active pressure with cohesion, and the depth of the tension crack where σ′_a = 0.",
    },
    {
      kind: "callout",
      tone: "warn",
      title: "Water pushes far harder than soil",
      text: "Below the water table the fill is buoyant (γ′ ≈ γ_sat − 9.81), so its effective push nearly halves — but the water fills the gap with a full hydrostatic pressure that acts on the wall with coefficient 1, not K. Undrained backfill behind a wall is the classic cause of failure: the water thrust ½γ_w h² can dwarf the earth thrust. Good drainage behind the wall is a design decision, not a detail.",
    },
    { kind: "heading", text: "From pressure to thrust and its line of action" },
    {
      kind: "prose",
      text: "The pressure grows linearly with depth, so for a dry cohesionless backfill it is a triangle and its area — the **resultant thrust** per metre of wall — is P = ½K γ H², acting at the centroid, ⅓ of the height above the base. A surcharge adds a uniform rectangle K·q that acts at mid-height; water adds its own triangle. The engine integrates whatever profile the inputs produce and reports the true line of action ȳ, because the overturning moment about the base is P·ȳ — and that moment is what the wall must resist.",
    },
    {
      kind: "math",
      latex: "P = \\tfrac12 K\\gamma H^2 + K q H + \\tfrac12\\gamma_w h_w^2, \\qquad \\bar{y} = \\dfrac{\\sum P_i\\,y_i}{\\sum P_i}",
      caption: "Total thrust as the sum of earth-triangle, surcharge-rectangle and water-triangle, at their combined centroid ȳ.",
    },
    { kind: "heading", text: "Does the gravity wall stand?" },
    {
      kind: "prose",
      text: "A gravity wall resists the horizontal thrust by its own weight W. Three checks decide it **in the traditional working-stress approach** (EC7 instead factors the actions and the ground strength — see the bearing-capacity chapter). **Overturning**: the restoring moment of W about the toe must beat the overturning moment P_h·ȳ, with FS ≥ 2. **Sliding**: base friction W·tanδ_b plus any base adhesion and passive toe resistance must beat P_h, with FS ≥ 1.5. Include P_p only where the toe soil is certain to remain; otherwise neglect it. **Bearing**: the resultant of W and P must land within the middle third of the base (eccentricity e ≤ B/6) or the heel lifts off; the base pressure then runs linearly from q_toe to q_heel, and q_toe must stay under the allowable bearing capacity. A fourth check, the **foundation bearing capacity**, compares the ultimate capacity q_ult (Meyerhof general equation, Das Ch. 19) with the toe pressure: FS_bearing = q_ult/q_toe ≥ 3.0 — and it needs the foundation soil's own φ, c, γ and embedment depth, which are not the backfill's and are never assumed.",
    },
    {
      kind: "math",
      latex: "FS_{ot} = \\dfrac{W\\,x_W}{P_h\\,\\bar{y}}, \\quad FS_{sl} = \\dfrac{W\\tan\\delta_b + c_b B + P_p}{P_h}, \\quad q_{toe,heel} = \\dfrac{\\sum V}{B}\\left(1 \\pm \\dfrac{6e}{B}\\right)",
      caption: "Overturning, sliding and base-bearing checks for a gravity wall; e = B/2 − ΣM_net/ΣV.",
    },
    {
      kind: "callout",
      tone: "note",
      title: "One engine, two questions",
      text: "Choose Earth thrust to get the coefficient, the pressure profile and the resultant on any wall — the demand a structural designer needs. Choose Wall stability to also size up a gravity wall: the same thrust is combined with the wall's weight to return the three factors of safety, the eccentricity and the toe/heel pressures.",
    },
    { kind: "heading", text: "Worked example — Rankine active gravity wall" },
    {
      kind: "worked",
      example: LATERAL_EARTH_PRESSURE_EXAMPLE,
      note: "Live output of the geotech.lateral_earth_pressure module: a 5 m gravity wall retaining a dry cohesionless sand (γ = 18 kN/m³, φ′ = 30°) by Rankine active. K_a = ⅓ gives a base pressure of 30 kPa and a thrust P = 75 kN/m acting ȳ = 1.667 m above the base. With the wall's weight the factors of safety come out at 3.0 against overturning and 2.31 against sliding, the resultant sits **exactly on the middle-third limit** (e = B/6), so the heel pressure is zero — any further out and the heel would lift off — and the base pressure runs from 240 kPa at the toe to 0 at the heel. The foundation bearing-capacity check is not run here — no foundation soil is supplied; with φ_f = 30°, c_f = 0, γ_f = 18 kN/m³, D_f = 1.0 m it would give q_ult = 333.95 kPa and FS_bearing = 1.39, failing the FS ≥ 3.0 requirement.",
    },
    {
      kind: "figure",
      title: "Lateral-pressure distribution and the gravity-wall check",
      caption:
        "Left: the active pressure grows linearly to 30 kPa at the base, its triangular resultant P = 75 kN/m acting a third of the height up. Right: the same wall as a block — weight W and thrust P, the base-bearing trapezoid from toe to heel, and the resultant sitting exactly on the middle-third limit (e = B/6).",
      plot: LATERAL_EARTH_PRESSURE_EXAMPLE.plot as PlotSpec,
    },
  ],
});


const SLOPE_STABILITY = defineGuide({
  slug: "slope-stability",
  title: "Slope stability & the factor of safety",
  domain: "geotechnical",
  icon: "layers",
  status: "grounded",
  summary:
    "Will a slope stand or slide? Every method answers the same question — is the shear the soil must carry along a failure surface less than the strength it can mobilise there — and reports the ratio as the factor of safety. This builds three of them from first principles: the infinite slope (a long uniform slope failing on a plane parallel to its surface), Culmann's planar wedge (a trial plane through the toe, giving the critical height of a steep cut), and the circular method of slices solved both the Fellenius and the iterative Bishop way. It carries cohesion and friction, a pore-pressure ratio or slope-parallel seepage, and a surcharge; then it either reports the factor of safety of a slope as configured, or inverts for the critical slip depth or critical height at limiting equilibrium. A slope below FS = 1 fails the stability check and the result reports anomaly — FS = 1 is limiting equilibrium — and an advisory design-target check (FS ≥ 1.5 permanent / 1.3 temporary, BS 6031:2009) states the shortfall without flipping a stable slope to a failure.",
  standards: ["Culmann 1866", "Fellenius 1936", "Bishop 1955", "BS 6031"],
  methodKey: "geotech.slope_stability",
  blocks: [
    { kind: "heading", text: "What makes a slope fail" },
    {
      kind: "prose",
      text: "A slope fails when the **shear stress** the soil must carry along some surface exceeds the **shear strength** it can mobilise there. The **factor of safety** is the ratio of the two — available strength over demand — evaluated along the most dangerous surface the soil can find. FS > 1 means the slope stands with margin, FS = 1 is limiting equilibrium (failure impending), FS < 1 means it has already moved. The whole subject is two decisions: what shape is the failure surface, and how do we sum forces or moments around it.",
    },
    {
      kind: "params",
      title: "Nomenclature",
      parameters: [
        { symbol: "\\beta", name: "Slope angle from horizontal", role: "given", unit: "°" },
        { symbol: "\\gamma", name: "Unit weight of the soil", role: "given", unit: "kN/m³" },
        { symbol: "\\varphi'", name: "Angle of shearing resistance", role: "given", unit: "°" },
        { symbol: "c'", name: "Effective cohesion", role: "given", unit: "kPa" },
        { symbol: "z", name: "Slip depth (infinite slope)", role: "given", unit: "m" },
        { symbol: "H", name: "Slope / cut height (finite)", role: "given", unit: "m" },
        { symbol: "r_u", name: "Pore-pressure ratio u/(γz)", role: "given", unit: "" },
        { symbol: "u", name: "Pore water pressure on the slip surface", role: "derived", unit: "kPa" },
        { symbol: "\\sigma_n", name: "Total normal stress on the slip surface", role: "derived", unit: "kPa" },
        { symbol: "\\tau", name: "Driving shear stress", role: "derived", unit: "kPa" },
        { symbol: "\\tau_f", name: "Available shear strength", role: "derived", unit: "kPa" },
        { symbol: "\\alpha_i", name: "Inclination of slice i's base", role: "derived", unit: "°" },
        { symbol: "W_i", name: "Weight of slice i", role: "derived", unit: "kN/m" },
        { symbol: "\\theta_{cr}", name: "Critical plane angle (Culmann)", role: "derived", unit: "°" },
        { symbol: "H_c", name: "Critical height at FS = 1", role: "derived", unit: "m" },
        { symbol: "FS", name: "Factor of safety", role: "derived", unit: "" },
      ],
    },
    { kind: "heading", text: "Strength, pore pressure and the factor of safety" },
    {
      kind: "prose",
      text: "The strength along the slip surface is the **Mohr–Coulomb** drained strength: a cohesion intercept c′ plus a frictional part that depends on the **effective** normal stress σ′ = σ_n − u. That is why water is so dangerous — it raises the pore pressure u, cuts σ′, and so removes frictional strength without touching the cohesion or the driving shear. Every method here computes FS the same way, as resisting over driving; only the bookkeeping of the surface and the forces differs.",
    },
    {
      kind: "math",
      latex: "\\tau_f = c' + \\sigma'\\tan\\varphi' = c' + (\\sigma_n - u)\\tan\\varphi', \\qquad FS = \\dfrac{\\sum \\text{resisting}}{\\sum \\text{driving}}",
      caption: "Mohr–Coulomb strength on the slip surface, and the factor of safety as the ratio of resistance to demand.",
    },
    {
      kind: "prose",
      text: "The pore pressure is specified either as a **pore-pressure ratio** r_u = u/(γz) — a convenient dimensionless average used across a whole slope — or, more physically, as steady **seepage parallel to the slope**, where the flow net fixes u on a plane at depth z. Setting r_u = 0 (or no seepage) recovers the dry slope.",
    },
    {
      kind: "math",
      latex: "u = r_u\\,\\gamma z \\qquad\\text{or}\\qquad u = \\gamma_w\\,z\\cos^2\\beta \\ \\ (\\text{slope-parallel seepage})",
      caption: "Two ways to put water on the slip surface: an averaged ratio r_u, or the seepage pressure for flow parallel to the slope.",
    },
    { kind: "heading", text: "The infinite slope" },
    {
      kind: "prose",
      text: "When a slope is long and uniform and the failure plane runs **parallel to the surface** at a shallow depth z, the two ends of any block cancel, so a single column of unit width captures the whole problem. The weight resolves into a normal component γz cos²β and a shear component γz sinβ cosβ on the plane, and FS is a closed form. For a **dry cohesionless** slope it collapses to the classic result FS = tanφ′ / tanβ — the slope stands as long as its angle is below the friction angle, independent of height. Cohesion adds a height-dependent bonus; pore pressure eats into the frictional term.",
    },
    {
      kind: "math",
      latex: "FS = \\dfrac{c' + (\\gamma z\\cos^2\\beta - u)\\tan\\varphi'}{\\gamma z\\sin\\beta\\cos\\beta} \\;\\xrightarrow{\\,c'=0,\\ u=0\\,}\\; \\dfrac{\\tan\\varphi'}{\\tan\\beta}",
      caption: "Infinite-slope factor of safety; the dry cohesionless limit is the familiar tanφ′/tanβ.",
    },
    { kind: "heading", text: "Culmann's planar wedge and the critical height" },
    {
      kind: "prose",
      text: "A **steep cut of finite height** in a soil with cohesion fails not on a shallow parallel plane but on a single plane through the **toe**. Culmann (1866) writes the equilibrium of that wedge and finds the plane inclination θ that gives the lowest FS — the critical plane sits at θ_cr = (β + φ′)/2. Setting FS = 1 and solving for the height gives the **critical height** H_c, the tallest a vertical or steep cut will stand unsupported: the basis of trench, cutting and temporary-works design. Pore pressure acts on the plane too: with a pore-pressure ratio r_u the total pore force is **U = r_u·γ·A/cosθ**, and it cuts the effective normal **N′ = N − U**, so a wet cut stands shorter than a dry one — the critical height falls as r_u rises (for β = 60°, φ′ = 20°, c′ = 15 kPa, γ = 18 kN/m³, H_c drops from 11.59 m dry to 8.24 m at r_u = 0.3). It is exact only for a planar face and a plane failure, but it is the right tool for a steep, cohesive cut.",
    },
    {
      kind: "math",
      latex: "\\theta_{cr} = \\tfrac12(\\beta + \\varphi'), \\qquad H_c = \\dfrac{4c'}{\\gamma}\\,\\dfrac{\\sin\\beta\\,\\cos\\varphi'}{1-\\cos(\\beta-\\varphi')}",
      caption: "Culmann's critical plane angle and the critical height of a steep cut at limiting equilibrium (FS = 1).",
    },
    { kind: "heading", text: "Circular slips — the method of slices" },
    {
      kind: "prose",
      text: "Most real slope failures are **rotational**, on a curved surface well modelled by a circular arc. The sliding mass is cut into vertical **slices**; each has a weight W acting at its centroid and a base of length ℓ = b/cosα inclined at α. Taking moments about the circle's centre, each slice's weight drives the failure through W sinα, while the strength mobilised on its base resists it. FS is the total resisting moment over the total driving moment, and the analysis is repeated over many trial circles to find the critical one.",
    },
    {
      kind: "math",
      latex: "\\ell_i = \\dfrac{b_i}{\\cos\\alpha_i}, \\qquad \\sum\\text{driving} = \\sum W_i\\sin\\alpha_i",
      caption: "Slice base length and the driving term — the down-slope component of every slice's weight, summed around the arc.",
    },
    { kind: "heading", text: "Fellenius and Bishop — two ways to close the sum" },
    {
      kind: "prose",
      text: "The difference between the two classic solutions is how they handle the forces **between** slices. **Fellenius** (the ordinary method, 1936) ignores them entirely — it resolves each slice normal to its own base — which needs no iteration and is **generally** conservative — usually a few percent below Bishop — so it is the quick lower bound, but it is not guaranteed safe in every case (notably at high pore pressure). **Bishop's simplified** method (1955) assumes the inter-slice forces are horizontal and enforces vertical equilibrium of each slice; that puts FS on both sides of the equation, so it is solved by **iteration** (start from the Fellenius value, recompute, repeat until it settles). Bishop typically comes out a few percent higher and much closer to rigorous methods, which is why it is the everyday standard.",
    },
    {
      kind: "math",
      latex: "FS_{Fell} = \\dfrac{\\sum\\left[c'\\ell + (W\\cos\\alpha - u\\ell)\\tan\\varphi'\\right]}{\\sum W\\sin\\alpha}",
      caption: "Fellenius (ordinary): each slice resolved normal to its base — direct, generally conservative, no iteration.",
    },
    {
      kind: "math",
      latex: "FS_{Bishop} = \\dfrac{\\sum \\dfrac{c'b + (W - ub)\\tan\\varphi'}{m_\\alpha}}{\\sum W\\sin\\alpha}, \\qquad m_\\alpha = \\cos\\alpha\\left(1 + \\dfrac{\\tan\\alpha\\,\\tan\\varphi'}{FS}\\right)",
      caption: "Bishop simplified: FS appears on both sides through m_α, so it is solved by iteration from the Fellenius seed.",
    },
    {
      kind: "callout",
      tone: "warn",
      title: "Water is the usual culprit",
      text: "A slope stable when dry can slide after rain with nothing else changed. Raising the pore-pressure ratio r_u, or the water table, cuts the effective normal stress σ_n − u and with it the frictional strength — the numerator of every FS here shrinks. The flagship example is a cohesionless slope that would stand at tanφ′/tanβ dry, but sits at FS = 1.094 once r_u = 0.3 is applied: marginal, and one wet season from failure.",
    },
    {
      kind: "callout",
      tone: "note",
      title: "One engine, three methods, two questions",
      text: "Pick Infinite slope for a long uniform slope, Culmann planar for a steep cohesive cut, or Method of slices for a circular slip (which returns both the Fellenius and the Bishop FS). Then choose Factor of safety to grade the slope as configured, or Critical slip depth / height to invert the problem and find the limiting z or H at which FS falls to your target.",
    },
    { kind: "heading", text: "Worked example — infinite slope with pore pressure" },
    {
      kind: "worked",
      example: SLOPE_STABILITY_EXAMPLE,
      note: "Live output of the geotech.slope_stability module: a long cohesionless slope at β = 18° (γ = 20 kN/m³, φ′ = 28°, c′ = 0) with a slip plane at z = 4 m and a pore-pressure ratio r_u = 0.3. The plane carries a normal stress σ_n = 72.36 kPa and, once the pore pressure u = 24 kPa is subtracted, an available strength τ_f = 25.71 kPa against a driving shear τ = 23.51 kPa — a factor of safety of 1.094, marginally stable. Swept over the slope angle the same closed form shows FS crossing 1.0 near 18° and reaching 0 around 57°, the steepest this wet sand can stand.",
    },
    {
      kind: "figure",
      title: "Factor of safety versus slope angle",
      caption:
        "The infinite-slope FS as the slope steepens: high at shallow angles, crossing the green FS = 1 limit-equilibrium line near the operating slope of 18° (FS = 1.094), and falling to zero around 57° where the effective normal stress — and with it all frictional strength — vanishes at this pore pressure.",
      plot: SLOPE_STABILITY_EXAMPLE.plot as PlotSpec,
    },
  ],
});


// Ch. One-dimensional consolidation — geotechnical
const CONSOLIDATION = defineGuide({
  slug: "consolidation-settlement",
  title: "Consolidation settlement & time-rate",
  domain: "geotechnical",
  icon: "layers",
  status: "grounded",
  summary:
    "When a load is placed on saturated clay the water cannot escape at once, so the clay gives up volume — and settles — only as slowly as that water can drain away. Two questions follow, and this chapter answers both from first principles. How much: the primary consolidation settlement Sc, taken from the change in void ratio along the e–log σ′ compression line (the compression index Cc on the virgin line, the recompression index Cr below the preconsolidation stress σ′p, so the soil may be normally- or over-consolidated and the load may sit below, cross, or stay above σ′p), or from the oedometer's volume-compressibility mv directly. How fast: Terzaghi's one-dimensional theory, where the time factor Tv = cv·t/H_dr² carries the degree of consolidation U — the time to reach a target U, the U (and settlement S(t) = U·Sc) reached at an elapsed time, and the coefficient of consolidation cv back-figured from an oedometer t₅₀ or t₉₀ fitting. Single- or double-sided drainage sets the path H_dr.",
  standards: ["Terzaghi 1D theory", "BS 1377-5", "ASTM D2435"],
  methodKey: "geotech.consolidation",
  blocks: [
    { kind: "heading", text: "Why clay settles slowly" },
    {
      kind: "prose",
      text: "Put a load on saturated clay and, at the first instant, the water carries all of it: the pore pressure jumps by the full stress increment and the effective stress — the part the soil skeleton actually feels — barely changes. Clay is almost impermeable, so that **excess pore pressure** can only bleed off as water is slowly squeezed toward a draining boundary. As it does, the load transfers grain to grain, the **effective stress** rises, the **void ratio** falls, and the layer settles. This time-dependent squeezing-out of water under a constant total stress is **primary consolidation**, and it governs how much a clay layer settles and — crucially for construction — over what period, often years.",
    },
    {
      kind: "callout",
      tone: "define",
      title: "Consolidation vs. compaction",
      text: "They sound alike but are opposites. Compaction densifies an unsaturated soil quickly by expelling air with mechanical effort. Consolidation is the slow expulsion of water from a saturated soil under a sustained load, its rate set by permeability. This chapter is about the second.",
    },
    {
      kind: "params",
      title: "Nomenclature",
      parameters: [
        { symbol: "H_0", name: "Initial thickness of the compressible layer", role: "given", unit: "m" },
        { symbol: "e_0", name: "Initial void ratio", role: "given", unit: "" },
        { symbol: "\\sigma'_0", name: "Initial (in-situ) effective stress", role: "given", unit: "kPa" },
        { symbol: "\\Delta\\sigma'", name: "Applied stress increment", role: "given", unit: "kPa" },
        { symbol: "\\sigma'_f", name: "Final effective stress, σ′₀ + Δσ′", role: "derived", unit: "kPa" },
        { symbol: "\\sigma'_p", name: "Preconsolidation stress (max past stress)", role: "given", unit: "kPa" },
        { symbol: "C_c", name: "Compression index (virgin line slope)", role: "given", unit: "" },
        { symbol: "C_r", name: "Recompression index (reload slope)", role: "given", unit: "" },
        { symbol: "m_v", name: "Coefficient of volume compressibility", role: "given", unit: "m²/MN" },
        { symbol: "\\Delta e", name: "Change in void ratio under the load", role: "derived", unit: "" },
        { symbol: "S_c", name: "Primary consolidation settlement", role: "derived", unit: "m" },
        { symbol: "\\varepsilon_v", name: "Vertical strain, Sc/H₀", role: "derived", unit: "%" },
        { symbol: "OCR", name: "Over-consolidation ratio, σ′p/σ′₀", role: "derived", unit: "" },
        { symbol: "c_v", name: "Coefficient of consolidation", role: "given", unit: "m²/yr" },
        { symbol: "T_v", name: "Time factor (dimensionless)", role: "derived", unit: "" },
        { symbol: "U", name: "Average degree of consolidation", role: "derived", unit: "%" },
        { symbol: "H_{dr}", name: "Longest drainage path", role: "derived", unit: "m" },
        { symbol: "t", name: "Elapsed time", role: "given", unit: "yr" },
      ],
    },
    { kind: "heading", text: "How much: the e–log σ′ compression law" },
    {
      kind: "prose",
      text: "The magnitude of settlement is a volume-change bookkeeping exercise. In one-dimensional consolidation the soil cannot spread sideways, so all the volume change is vertical, and the layer's strain equals the change in void ratio spread over the initial solids: **ε_v = Δe/(1+e₀)**, hence **Sc = H₀·Δe/(1+e₀)**. Everything reduces to finding Δe. Plotted against the logarithm of effective stress, a clay's void ratio falls along a straight **virgin compression line** whose slope is the **compression index Cc**, so the void ratio lost as the stress rises from σ′₀ to σ′f is Δe = Cc·log₁₀(σ′f/σ′₀).",
    },
    {
      kind: "math",
      latex: "\\varepsilon_v = \\dfrac{\\Delta e}{1+e_0}, \\qquad S_c = \\dfrac{H_0}{1+e_0}\\,\\Delta e = \\dfrac{H_0}{1+e_0}\\,C_c\\,\\log_{10}\\dfrac{\\sigma'_f}{\\sigma'_0}",
      caption: "One-dimensional settlement for a normally-consolidated clay: the void-ratio drop on the virgin line, spread over the layer.",
    },
    { kind: "heading", text: "Stress history: the preconsolidation stress and Cr" },
    {
      kind: "prose",
      text: "A clay remembers the greatest effective stress it has ever carried — its **preconsolidation stress σ′p** (from past burial, desiccation, or long-vanished ice). Below σ′p the soil is **over-consolidated** and merely *re-*compresses along the much flatter **recompression line** of slope Cr (typically Cc/5 to Cc/10), giving little settlement. Only once the stress climbs past σ′p does it rejoin the steep virgin line. The **over-consolidation ratio OCR = σ′p/σ′₀** classifies the soil: OCR = 1 is normally consolidated, OCR > 1 over-consolidated. Three cases follow, and the engine picks the right one automatically from where σ′₀ and σ′f fall relative to σ′p.",
    },
    {
      kind: "math",
      latex: "\\text{stays below }\\sigma'_p:\\; S_c = \\dfrac{H_0}{1+e_0}\\,C_r\\log_{10}\\dfrac{\\sigma'_f}{\\sigma'_0} \\qquad OCR = \\dfrac{\\sigma'_p}{\\sigma'_0}",
      caption: "An over-consolidated clay whose load never reaches σ′p recompresses on the flat Cr line — small settlement.",
    },
    {
      kind: "math",
      latex: "\\text{crosses }\\sigma'_p:\\; S_c = \\dfrac{H_0}{1+e_0}\\left[\\,C_r\\log_{10}\\dfrac{\\sigma'_p}{\\sigma'_0} + C_c\\log_{10}\\dfrac{\\sigma'_f}{\\sigma'_p}\\right]",
      caption: "The general two-part law: recompression from σ′₀ up to σ′p, then virgin compression from σ′p to σ′f. Setting σ′p = σ′₀ recovers the normally-consolidated case.",
    },
    { kind: "heading", text: "The mv shortcut" },
    {
      kind: "prose",
      text: "When an oedometer test is reported as a **coefficient of volume compressibility m_v** — the volumetric strain per unit stress increase over a particular stress range — the settlement is a one-liner: **Sc = m_v·Δσ′·H₀**. It needs no void ratio and no indices, but because m_v is not constant (it falls as stress rises) it is only valid for the stress range it was measured over. It is the everyday tool for routine settlement on a well-characterised site; the Cc/Cr method is the more fundamental one and the only way to honour stress history.",
    },
    {
      kind: "math",
      latex: "S_c = m_v\\,\\Delta\\sigma'\\,H_0",
      caption: "The volume-compressibility form — mv in m²/MN, Δσ′ in kPa, H₀ in m (units reconcile to give Sc in the same length unit as H₀).",
    },
    { kind: "heading", text: "How fast: Terzaghi's time factor" },
    {
      kind: "prose",
      text: "The rate follows from watching the **excess pore pressure** dissipate. Terzaghi modelled it as one-dimensional diffusion, whose solution collapses onto a single dimensionless curve linking the **average degree of consolidation U** (the fraction of the ultimate settlement realised so far, so S(t) = U·Sc) to the **time factor T_v = c_v·t/H_dr²**. Here c_v is the coefficient of consolidation — a soil constant bundling permeability and compressibility — and H_dr is the **longest path a water particle must travel to reach a drained boundary**. That path is the crux: a layer draining to sand both above and below has H_dr = H₀/2, but one drained on a single face has H_dr = H₀ — and because time scales with H_dr², double drainage consolidates four times faster.",
    },
    {
      kind: "math",
      latex: "T_v = \\dfrac{c_v\\,t}{H_{dr}^{2}}, \\qquad U \\le 60\\%:\\; T_v = \\dfrac{\\pi}{4}\\left(\\dfrac{U}{100}\\right)^2, \\qquad U > 60\\%:\\; T_v = 1.781 - 0.933\\log_{10}(100 - U)",
      caption: "Terzaghi's time factor and the two-branch U–T_v relation. Invert the pair to go either way — time for a target U, or U reached at a given time.",
    },
    {
      kind: "callout",
      tone: "warn",
      title: "Get the drainage path right",
      text: "The single biggest error in rate calculations is H_dr. Sketch the layer: is there a permeable stratum (sand, gravel, a drainage blanket) against both faces, or only one? Double drainage uses H₀/2; single drainage uses the full H₀ and takes four times as long to reach the same degree. The magnitude Sc does not care about drainage — only the timetable does.",
    },
    { kind: "heading", text: "Measuring cv — the oedometer fitting methods" },
    {
      kind: "prose",
      text: "c_v is read from the same oedometer test by watching one load stage settle over time and matching its shape to the theoretical U–T_v curve. **Casagrande's log-time** method locates the time for 50 % consolidation, t₅₀, where the theoretical time factor is T = 0.197. **Taylor's √-time** method locates t₉₀, where T = 0.848. Either way, c_v = T·H_dr²/t with the specimen's own drainage path (a specimen drained top and bottom uses half its height). The two methods usually agree within the scatter of the test.",
    },
    {
      kind: "math",
      latex: "c_v = \\dfrac{T\\,H_{dr}^{2}}{t}, \\qquad t_{50}:\\,T = 0.197 \\;\\;(\\text{log-time}), \\qquad t_{90}:\\,T = 0.848 \\;\\;(\\sqrt{\\text{-time}})",
      caption: "Back-figuring the coefficient of consolidation from a laboratory compression stage.",
    },
    {
      kind: "callout",
      tone: "note",
      title: "One module, four questions",
      text: "Choose Settlement to size the final consolidation Sc (by Cc/Cr or by mv); Time to a degree for how long to reach, say, 90 % consolidation; Degree at a time for the U — and the settlement S(t) so far — after a set period; or cv from oedometer to back-figure the coefficient from a lab t₅₀/t₉₀. The same soil model and drainage path feed all four, so a single analysis answers whichever question the site poses.",
    },
    { kind: "heading", text: "Worked example — normally-consolidated settlement" },
    {
      kind: "worked",
      example: CONSOLIDATION_EXAMPLE,
      note: "Live output of the geotech.consolidation module: a 6 m normally-consolidated clay (e₀ = 0.90, Cc = 0.30) under an added Δσ′ = 120 kPa that lifts the effective stress from 100 to 220 kPa. The void ratio falls Δe = Cc·log₁₀(220/100) = 0.1027 along the virgin line, so the layer settles Sc = 6·0.1027/1.90 = 0.324 m — a vertical strain of 5.4 %. The e–log σ′ curve is swept from σ′/3 to 3σ′ with σ′₀ and σ′f marked; every intermediate number is checkable by hand.",
    },
    {
      kind: "figure",
      title: "The e–log σ′ compression curve",
      caption:
        "The virgin compression line for this clay on a logarithmic stress axis: the void ratio drops from e = 0.90 at σ′₀ = 100 kPa to e = 0.797 at σ′f = 220 kPa — a fall of Δe = 0.1027 whose slope is the compression index Cc = 0.30. That void-ratio change, spread over the 6 m layer, is the 0.324 m of settlement.",
      plot: CONSOLIDATION_EXAMPLE.plot as PlotSpec,
    },
  ],
});


// Ch. Horizontal curve & super-elevation — transportation
const HORIZONTAL_CURVE = defineGuide({
  slug: "horizontal-curve-superelevation",
  title: "Horizontal curves & super-elevation",
  domain: "transportation",
  icon: "grid",
  status: "grounded",
  summary:
    "Why do highway curves bank, how sharp may a curve be for a given speed, and how fast may a car take a curve already built? All of it comes from one equation — the point-mass balance e + f = V²/(gR), which pits the centrifugal effect of the turn against the banking (super-elevation e) and the side friction f the tyres supply. Fix any three of speed, radius, banking and friction and the fourth follows in closed form, so a single relationship answers four different design questions: the minimum radius for a speed, the super-elevation a chosen radius needs, the greatest safe speed of a built curve, and the side-friction demand check on an existing one. This chapter derives each, adds the no-super-elevation radius, the sight-line clearance and the super-elevation runoff, and works entirely in metric or US customary units.",
  standards: ["AASHTO Green Book"],
  methodKey: "trn.horizontal_curve",
  blocks: [
    { kind: "heading", text: "The forces on a vehicle in a curve" },
    {
      kind: "prose",
      text: "A vehicle of mass m travelling at speed V around a curve of radius R needs a **centripetal force** mV²/R pulling it toward the centre. Two things supply it: the road can be tilted inward — **super-elevation** e, the tangent of the bank angle — so a component of the vehicle's weight points into the turn, and the tyres can develop a **side-friction** force across the tread, measured as the side-friction factor f. Setting the available inward force equal to the demand and dividing through by the weight gives the master equation of curve design, in which the mass cancels — a heavy truck and a light car obey the same balance.",
    },
    {
      kind: "params",
      title: "Nomenclature",
      parameters: [
        { symbol: "V", name: "Design / operating speed", role: "given", unit: "km/h or mph" },
        { symbol: "R", name: "Curve radius", role: "given", unit: "m or ft" },
        { symbol: "e", name: "Super-elevation (tan of bank angle)", role: "given", unit: "" },
        { symbol: "e_{max}", name: "Maximum super-elevation allowed", role: "given", unit: "" },
        { symbol: "f", name: "Side-friction factor demanded", role: "derived", unit: "" },
        { symbol: "f_{max}", name: "Allowable side friction (given or from the speed table)", role: "given", unit: "" },
        { symbol: "K", name: "Unit constant — 127 metric, 15 US customary", role: "given", unit: "" },
        { symbol: "R_{min}", name: "Minimum radius at the design speed", role: "derived", unit: "m or ft" },
        { symbol: "R_{nc}", name: "Radius beyond which no super-elevation is needed", role: "derived", unit: "m or ft" },
        { symbol: "V_{safe}", name: "Greatest safe speed of a built curve", role: "derived", unit: "km/h or mph" },
        { symbol: "S", name: "Sight distance (optional)", role: "given", unit: "m or ft" },
        { symbol: "M", name: "Middle-ordinate sight-line clearance", role: "derived", unit: "m or ft" },
        { symbol: "\\Delta", name: "Maximum relative gradient for runoff (optional)", role: "given", unit: "" },
        { symbol: "L_r", name: "Super-elevation runoff length", role: "derived", unit: "m or ft" },
      ],
    },
    { kind: "heading", text: "One equation, both unit systems" },
    {
      kind: "prose",
      text: "Written with g and consistent units, the balance is e + f = V²/(gR). In practice speed comes in km/h (or mph) and radius in metres (or feet), so the gravitational constant and the unit conversions are folded into a single number **K**: K = 3.6²·g = 127 in metric (V in km/h, R in m), and K = g·1.4667² = 15 in US customary (V in mph, R in ft). One equation, one constant to swap — the algebra below is identical in either system.",
    },
    {
      kind: "math",
      latex: "e + f = \\dfrac{V^2}{gR} = \\dfrac{V^2}{K\\,R}, \\qquad K = 127\\ (\\text{metric}),\\quad 15\\ (\\text{US customary})",
      caption: "The point-mass balance. Two small quantities, e and f, together carry the whole centrifugal demand V²/(KR).",
    },
    {
      kind: "callout",
      tone: "define",
      title: "Why side friction is capped",
      text: "f_max is not the tyre-road skid limit (which is far higher) — it is a comfort-and-safety ceiling below which an unwary driver feels no discomfort and keeps a wide margin against skidding or rolling. It falls as speed rises (0.17 at 30 km/h down to ~0.09 at 120 km/h in AASHTO's table). Supply your own f_max to override, or leave it and the engine reads the table for your speed and interpolates.",
    },
    { kind: "heading", text: "Question 1 — the minimum radius for a speed" },
    {
      kind: "prose",
      text: "The sharpest curve a given speed allows is the one that uses **both** resources fully: bank it to the maximum e_max and let the tyres supply the maximum comfortable f_max. Putting e + f = e_max + f_max in the balance and solving for R gives the **minimum radius** R_min — sharper than this and the curve cannot be held at the design speed within the allowable banking and friction. At R_min the curve is fully super-elevated, so the super-elevation to build there is simply e = e_max.",
    },
    {
      kind: "math",
      latex: "R_{min} = \\dfrac{V^2}{K\\,(e_{max}+f_{max})}",
      caption: "Minimum radius: both banking and side friction at their allowable maxima.",
    },
    { kind: "heading", text: "The no-super-elevation radius" },
    {
      kind: "prose",
      text: "At the other extreme, a very flat curve needs no banking at all — side friction alone holds the vehicle, and the road can keep its ordinary **normal crown** (drained to the sides). Setting e = 0 and letting friction carry the whole demand gives the **no-super-elevation radius** R_nc. For R ≥ R_nc the curve needs no super-elevation; between R_min and R_nc the required banking tapers from e_max down to zero, which is exactly the design chart this module draws.",
    },
    {
      kind: "math",
      latex: "R_{nc} = \\dfrac{V^2}{K\\,f_{max}}",
      caption: "No-super-elevation radius: side friction alone suffices, so a normal crown is adequate.",
    },
    { kind: "heading", text: "Question 2 — the super-elevation a chosen radius needs" },
    {
      kind: "prose",
      text: "If the radius is already fixed (by the alignment, a bridge, right-of-way), the question flips: how much must we bank it? The demand e + f = V²/(KR) is known; charging side friction up to f_max first and letting super-elevation take the rest gives the **required super-elevation** e = V²/(KR) − f_max. If that comes out negative, R already exceeds R_nc and a normal crown suffices; if it exceeds e_max, the radius is too sharp for the speed and must be increased (or e_max raised, or the speed lowered). The engine reports the required value, then the design value it would adopt, e_design = min(e_required, e_max), clamped at zero.",
    },
    {
      kind: "math",
      latex: "e = \\dfrac{V^2}{K\\,R} - f_{max}, \\qquad e_{design} = \\min\\!\\big(\\max(e,\\,0),\\ e_{max}\\big)",
      caption: "Required super-elevation (friction charged first), and the design value adopted within the crown-to-e_max band.",
    },
    { kind: "heading", text: "Question 3 — the greatest safe speed of a built curve" },
    {
      kind: "prose",
      text: "For a curve already in the ground — a known radius R and built super-elevation e — the safe speed is found by charging side friction to f_max and solving the balance for V. Because f_max itself depends on the (still unknown) speed, when it is taken from the table the engine iterates: guess a speed, read f_max, recompute, and repeat until it settles (a handful of passes). If an intended design speed was also given, the result is reported as a margin — how many km/h of headroom the curve has, or how far short it falls.",
    },
    {
      kind: "math",
      latex: "V_{safe} = \\sqrt{K\\,R\\,(e + f_{max})}",
      caption: "Greatest safe speed: the built banking plus the maximum comfortable side friction, converted back to a speed.",
    },
    { kind: "heading", text: "Question 4 — the side-friction demand check" },
    {
      kind: "prose",
      text: "The direct check on an existing curve: at a stated operating speed, how much side friction does the curve actually demand, and is it within the allowable? The banking covers part of the demand and friction covers the rest, f = V²/(KR) − e. The verdict is the **utilisation** f/f_max — at or below 1.0 the curve is safe and comfortable; above 1.0 the demand exceeds the allowable side friction and the curve is unsafe at that speed. A negative f means the curve is over-banked for the speed (safe — a slow vehicle tends to slide inward, not outward).",
    },
    {
      kind: "math",
      latex: "f = \\dfrac{V^2}{K\\,R} - e, \\qquad \\text{utilisation} = \\dfrac{f}{f_{max}} \\le 1 \\ \\Rightarrow\\ \\text{safe}",
      caption: "Side-friction demand and its utilisation against the allowable f_max.",
    },
    { kind: "heading", text: "Two extras: sight-line clearance and super-elevation runoff" },
    {
      kind: "prose",
      text: "Two optional outputs round out the design. On the **inside** of a curve, a barrier, wall or cut slope blocks the driver's line of sight; the lateral offset that must be kept clear to preserve a required sight distance S is the **middle ordinate** M of the arc the sight-line subtends. Separately, the pavement cannot jump from a normal crown to full super-elevation instantly — it is rotated gradually over the **super-elevation runoff** length L_r, set by the rotated width w, the number of lanes rotated n, the super-elevation e and the maximum relative gradient Δ between the pavement edge and the axis of rotation.",
    },
    {
      kind: "math",
      latex: "M = R\\left[1 - \\cos\\dfrac{28.65\\,S}{R}\\right], \\qquad L_r = \\dfrac{w\\,n\\,e}{\\Delta}",
      caption: "Middle-ordinate sight-line clearance for a sight distance S, and the super-elevation runoff length.",
    },
    {
      kind: "callout",
      tone: "note",
      title: "One engine, four questions, two unit systems",
      text: "Choose Minimum radius to size a curve for a speed, Required super-elevation to bank a fixed radius, Safe speed to rate a built curve, or Side-friction check to audit an existing one — each is the same equation solved for a different unknown. Pick metric (km/h, m, K = 127) or US customary (mph, ft, K = 15). Add a sight distance for the clearance, or a rotated width and relative gradient for the runoff length; leave them out and those steps are simply skipped.",
    },
    {
      kind: "callout",
      tone: "warn",
      title: "This designs the curve; it does not set it out",
      text: "The point-mass model gives the geometry of the curve — radius, banking, speed. It is not a skid or rollover analysis against the true tyre-road limit, and it does not produce setting-out data (tangent length, chainages, deflection angles) or model the transition (spiral). For pegging a curve of known R and Δ in the field, use the circular-curve setting-out method instead.",
    },
    { kind: "heading", text: "Worked example — minimum radius at 80 km/h" },
    {
      kind: "worked",
      example: HORIZONTAL_CURVE_EXAMPLE,
      note: "Live output of the trn.horizontal_curve module: a metric curve designed for V = 80 km/h with e_max = 0.07 and f_max = 0.150. The balance gives R_min = 80²/(127·(0.07+0.150)) = 6400/27.940 = 229.062 m — the sharpest curve holdable at 80 km/h — fully super-elevated at e = e_max = 0.07. Beyond R_nc = 6400/(127·0.150) = 335.958 m a normal crown needs no banking at all. Every figure is reproduced by hand in the steps.",
    },
    {
      kind: "figure",
      title: "Required super-elevation versus radius at 80 km/h",
      caption:
        "The design chart: required super-elevation e = V²/(K·R) − f_max falling as the curve flattens. It meets the e_max = 0.07 ceiling at the minimum radius R_min = 229.062 m (the shaded band left of it is infeasible — too sharp), and crosses zero at R_nc = 335.958 m, beyond which a normal crown suffices. The faint upper curve is the total demand e + f. The operating marker sits on R_min where the curve is fully super-elevated.",
      plot: HORIZONTAL_CURVE_EXAMPLE.plot as PlotSpec,
    },
  ],
});


export const GUIDES: Guide[] = [
  defineGuide(TRUSS_GUIDE),
  EFFECTIVE_STRESS,
  MOHR_COULOMB_STRENGTH,
  TRIAXIAL,
  ATTERBERG,
  COMPACTION,
  PARTICLE_SIZE,
  DIRECT_SHEAR,
  BEARING_CAPACITY,
  PILE_CAPACITY,
  LATERAL_EARTH_PRESSURE,
  SLOPE_STABILITY,
  CONSOLIDATION,
  BEAM_STATICS,
  RC_BEAM_FLEXURE,
  PAD_FOOTING,
  RC_SLAB,
  STEEL_BEAM,
  RC_BEAM_SHEAR,
  COLUMN_BUCKLING,
  RC_COLUMN,
  MANNING,
  PIPE_FLOW,
  CONCRETE_STRENGTH,
  HORIZONTAL_CURVE,
  SEDIMENTATION,
  LEVELLING,
];

export function getGuide(slug: string): Guide | undefined {
  return GUIDES.find((g) => g.slug === slug);
}

/** Guides grouped by department, in the canonical DOMAINS display order. */
export function guidesByDomain(): { domain: string; name: string; icon: IconName; guides: Guide[] }[] {
  const order = DOMAINS.map((d) => d.key);
  const groups = new Map<string, Guide[]>();
  for (const g of GUIDES) {
    const list = groups.get(g.domain);
    if (list) list.push(g);
    else groups.set(g.domain, [g]);
  }
  return [...groups.keys()]
    .sort((a, b) => {
      const ia = order.indexOf(a);
      const ib = order.indexOf(b);
      return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    })
    .map((key) => {
      const d = DOMAINS.find((x) => x.key === key);
      return {
        domain: key,
        name: d?.name ?? key,
        icon: (d?.icon ?? "book") as IconName,
        guides: groups.get(key)!,
      };
    });
}

/** Guides that cite a given standard code — for the standard detail cross-link.
 *  Matches on slug so "BS 1377-8" and "bs-1377-8" resolve identically. */
export function guidesCitingStandard(code: string): Guide[] {
  const target = slugify(code);
  return GUIDES.filter((g) => g.standards.some((c) => slugify(c) === target));
}

/**
 * The heading blocks of a guide, each with a stable, unique anchor id — the
 * single source of truth for both the article's `<section id>` anchors and the
 * sticky table of contents, so a click always lands on the right section.
 * Duplicate headings get a numeric suffix so ids stay unique.
 */
export function guideHeadings(blocks: GuideBlock[]): { id: string; text: string }[] {
  const seen = new Map<string, number>();
  const out: { id: string; text: string }[] = [];
  for (const b of blocks) {
    if (b.kind !== "heading") continue;
    const base = slugify(b.text) || "section";
    const n = (seen.get(base) ?? 0) + 1;
    seen.set(base, n);
    out.push({ id: n === 1 ? base : `${base}-${n}`, text: b.text });
  }
  return out;
}
