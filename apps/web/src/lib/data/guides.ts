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
  | { kind: "worked"; example: WorkedExample; note?: string }; // full live VerifiablePanel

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
      text: "A **simply-supported** beam rests on a pin at one end and a roller at the other. A roller gives one reaction, a pin two — three unknowns against the three planar equilibrium equations, so the beam is statically determinate and solvable without any material properties. With only vertical loads the horizontal reaction is zero, leaving two vertical reactions to find.",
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
      text: "The same equilibrium solves far more than a pin-and-roller pair. Because the loads here are transverse — no axial force — the horizontal equation ΣF_x = 0 is satisfied automatically and a pin's horizontal reaction is zero, so it is the **vertical restraints** that matter, weighed against the two remaining equations ΣF_y = 0 and ΣM = 0. Count the restraints r each support supplies: a pin or a roller gives one; a built-in (**fixed**) end gives two — a vertical reaction *and* a fixing moment. When **r = 2** the beam is statically determinate — a **cantilever** (one fixed end), an **overhang** (a support set inside the span so the beam projects beyond it), or the classic simply-supported span are all solved from equilibrium alone. **r < 2** is a mechanism: unstable, it cannot carry load, and the engine refuses it. **r > 2** is statically **indeterminate** — equilibrium alone no longer suffices — and the engine now solves it too, by compatibility (the direct-stiffness method below): continuous, propped-cantilever and fixed-fixed beams all run.",
    },
    {
      kind: "math",
      latex:
        "r \\;=\\; \\sum_{\\text{supports}} r_i, \\quad r_i = \\begin{cases} 1 & \\text{pin / roller} \\\\ 2 & \\text{fixed} \\end{cases} \\qquad r = 2 \\ \\Rightarrow\\ \\text{determinate}",
      caption:
        "Restraint count against the two equilibrium equations — the badge the input form shows live as you place supports (r < 2 unstable, r = 2 determinate, r > 2 indeterminate).",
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
      text: "OmniCiv solves the indeterminate beam by the **direct-stiffness (matrix displacement) method**: the beam is split into elements at every support and load break, each node carries a deflection and a rotation, and the span loads are carried as **fixed-end moments and equivalent nodal forces**. Assembling the element stiffnesses gives one linear system **K·d = F**; solving it yields the nodal displacements, and back-substitution gives every reaction and support moment. For a **prismatic** beam the reactions come out **independent of EI**, so an indeterminate beam's reactions and bending-moment diagram are solved correctly even when no stiffness is entered — EI is needed only for the deflected shape.",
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
      text: "Characteristic strengths are reduced to design values by the partial factors γ_c and γ_s (with α_cc for long-term concrete effects). Equating the concrete compression to the steel tension fixes the neutral-axis depth; the lever arm follows, and the moment of resistance is the steel force times that arm.",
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
      text: "A singly-reinforced section must be under-reinforced so the steel yields before the concrete crushes. EC2 limits x/d (≈ 0.45 for lower-strength concrete); beyond it, compression reinforcement is required.",
    },
    { kind: "heading", text: "Worked example — moment capacity (EC2)" },
    {
      kind: "worked",
      example: RC_BEAM_FLEXURE_EXAMPLE,
      note: "Live output of the struct.rc_beam_flexure module: f_cd = 17.0 MPa and f_yd = 434.8 MPa give x = 156.65 mm (x/d = 0.35 ≤ 0.45, ductile) and z = 387.34 mm, so M_Rd = 247.56 kN·m.",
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
      note: "The exact inverse of the example above, on the same section: given M_Ed = 247.56 kN·m, K = 0.1358 < K′ = 0.1673 confirms a singly-reinforced section, and A_s = M/(f_yd·z) recovers 1470 mm² — closing the loop.",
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
      note: "Live output of the struct.rc_beam_shear module: a 300 × 500 C30 section under V_Ed = 400 kN. V_Rd,max(cot θ = 2.5) = 491.6 kN ≥ 400, so the flattest strut θ = 21.8° is used, and A_sw/s = V_Ed/(z·f_ywd·cot θ) = 0.8178 mm²/mm — above the code minimum 0.2629.",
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
      note: "The inverse of the design example on the same 300 × 500 C30 section: links A_sw = 157 mm² at s = 200 mm give A_sw/s = 0.785 mm²/mm, so V_Rd,s = 383.99 kN governs over V_Rd,max = 491.56 kN and V_Rd = 383.99 kN.",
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
      note: "The same 300 × 500 section under V_u = 400 kN to ACI 318: V_c = 0.17√30·300·500 = 139.67 kN, V_s = 400/0.75 − 139.67 = 393.66 kN, and A_v/s = V_s/(f_yt·d) = 1.5747 mm²/mm — a useful side-by-side with the EC2 A_sw/s = 0.8178 on the identical section (ACI's fixed 45° strut needs far more steel than EC2's flat strut).",
    },
    {
      kind: "figure",
      title: "Shear truss (EC2, θ = 21.8°)",
      caption:
        "The strut-and-tie model of the worked EC2 section: the compression and tension chords z apart, the concrete struts inclined at θ = 21.8°, and the vertical links as the ties carrying V_Rd = 400 kN.",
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
      note: "Live output of the mat.concrete_strength module: three cubes at 30/33/36 MPa give f_cm = 33.0, s = 3.0 and f_ck = 28.08 MPa. Against a specified C25, both EN 206 criteria pass, so the concrete conforms.",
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
      text: "Pinned–pinned K = 1.0; fixed–fixed K = 0.5; fixed–pinned K = 0.7; fixed–free cantilever K = 2.0. A bigger K means a longer effective length and a lower buckling load.",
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
    "A short reinforced-concrete column carries axial load and bending together, and its strength is not a single number but an envelope of (N, M) pairs — the interaction diagram. This builds that diagram from strain compatibility: the squash load, the balanced point, pure bending and pure tension anchors, then the moment capacity M_Rd at a given axial load, or a utilisation check of a demand pair. Works for a rectangular or circular section by EC2 or ACI 318.",
  standards: ["BS EN 1992-1-1", "ACI 318"],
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
      latex: "N_0 = \\sigma(A_g - A_{st}) + f_{yd}A_{st}, \\quad N_t = -f_{yd}A_{st}, \\quad c_{bal} = \\dfrac{\\varepsilon_{cu}}{\\varepsilon_{cu} + \\varepsilon_y}\\,d",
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
      text: "Eurocode 2 models the compression zone as a rectangular block of depth λ·c carrying a uniform stress η·f_cd, with f_cd = α_cc·f_ck/γ_c (α_cc = 0.85, γ_c = 1.5) and steel design yield f_yd = f_yk/γ_s (γ_s = 1.15). For strengths up to C50/60, λ = 0.8, η = 1.0 and the crushing strain ε_cu = 0.0035. Summing the concrete block and every reinforcement layer at its own strain gives the axial force N(c) and moment M(c) for any neutral-axis depth c.",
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
      text: "The method only needs the concrete outline and where the steel sits, so it generalises to any section. A **rectangular** column takes b × h with the steel given per face; a **circular** column takes the diameter D with n bars spread on a ring at the cover radius, and the engine integrates the curved compression zone the same way. In both, each reinforcement layer contributes at the strain its depth implies under the assumed neutral axis.",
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
      note: "Live output of the struct.rc_column module: a 300 × 500 mm EC2 column with symmetric steel (1470 mm² per face). f_cd = 17.0 MPa, squash N₀ = 3778.3 kN, pure tension N_t = −1278.3 kN. At N_Ed = 1107.57 kN the neutral axis lands at c = 277.59 mm — exactly the balanced depth — so M_Rd = 408.0 kN·m equals the balanced moment.",
    },
    {
      kind: "figure",
      title: "N–M interaction diagram",
      caption:
        "The interaction envelope for the worked column, swept from pure tension (N_t = −1278 kN) through pure bending (M₀ = 262 kN·m) and the balanced point to the squash load (N₀ = 3778 kN). The marker at (M = 408, N = 1108) sits on the balanced nose, where moment capacity peaks.",
      plot: RC_COLUMN_EXAMPLE.plot as PlotSpec,
    },
  ],
});

/* ──────────────────────────────────────────────────────────────────────────
   The catalogue. Order sets prev/next reading flow: foundations first, then
   geotechnical applications, structural, hydraulics, materials.
   ────────────────────────────────────────────────────────────────────────── */
export const GUIDES: Guide[] = [
  EFFECTIVE_STRESS,
  MOHR_COULOMB_STRENGTH,
  TRIAXIAL,
  ATTERBERG,
  COMPACTION,
  PARTICLE_SIZE,
  DIRECT_SHEAR,
  BEAM_STATICS,
  RC_BEAM_FLEXURE,
  RC_BEAM_SHEAR,
  COLUMN_BUCKLING,
  RC_COLUMN,
  MANNING,
  CONCRETE_STRENGTH,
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
