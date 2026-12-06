import { COMPRESSION } from "@/lib/compute/consolidation-example";
import { getProjectTemplate } from "./project-templates";

/**
 * Sample datasets — the "Load sample datasets" empty-state button on the
 * project Data tab (shutdown re-run improvement, Ibrahim: see what a
 * validated BH-03 record looks like before uploading his own).
 *
 * These are illustrative lab rows, not records from a real site: the
 * Atterberg trials use the import resolver's own sample values, the
 * triaxial specimens likewise, the sieve stack uses the particle-size
 * schema's sample values, and the oedometer curve is the engine's own
 * flagship consolidation compression curve (e–log σ′, e₀ = 0.90, Cc =
 * 0.30). They are labelled "Sample — …" in the name (and shown with a
 * Sample chip on the Data tab) so they can never be mistaken for real
 * borehole data, and they delete like any dataset. They register as
 * `pending`, exactly like a pasted upload — run Validate on one to see
 * the validated state.
 *
 * Every sample carries the department (`domain`) its lab test belongs to.
 * The loader picks samples for the project's own template first (a
 * geotechnical project gets all four); a project whose department has no
 * samples yet (Water & Hydraulics, Structural, Transportation — and a
 * blank project, which has no department) gets at most TWO generic
 * samples from other departments, never four wrong ones. No water samples
 * exist yet because the water methods (Manning, pipe flow, hydraulic
 * jump) take scalar inputs, not trial rows — there is no import schema a
 * water dataset could validate against, so inventing one would be a fake.
 */

export type SampleDataset = {
  name: string;
  kind: string;
  standard: string;
  /** Department display name, matching the template `domain`. */
  domain: string;
  /** Short label for the empty-state copy ("Atterberg limits"). */
  label: string;
  /** Pasted CSV — header + data rows, in the columns the wizard's import
   *  resolver recognises for this kind. */
  data: string;
};

export const SAMPLE_DATASETS: SampleDataset[] = [
  {
    name: "Sample — BH-03 · Atterberg limits",
    kind: "atterberg",
    standard: "BS 1377-2",
    domain: "Geotechnical",
    label: "Atterberg limits",
    data: [
      "Blows N,Empty tin m_c,Tin + wet soil m_tw,Tin + dry soil m_td",
      "15,12,40.4,32",
      "20,12,39.8,32",
      "28,12,39.2,32",
      "33,12,38.8,32",
    ].join("\n"),
  },
  {
    name: "Sample — BH-02 · Triaxial CU",
    kind: "triaxial-cu",
    standard: "BS 1377-8",
    domain: "Geotechnical",
    label: "Triaxial CU",
    data: [
      "Cell pressure σ₃,Proving-ring reading R,Axial deformation ΔL,Pore pressure u",
      "160,180,5,60",
      "300,305,8,100",
    ].join("\n"),
  },
  {
    name: "Sample — BH-06 · Particle grading",
    kind: "particle-size",
    standard: "BS 1377-2",
    domain: "Geotechnical",
    label: "Particle grading",
    data: [
      "Sieve aperture,Mass retained",
      "10,40",
      "6.3,35",
      "3.35,75",
      "2,50",
      "1.18,60",
      "0.6,90",
      "0.3,60",
      "0.15,40",
      "0.063,30",
    ].join("\n"),
  },
  {
    name: "Sample — BH-05 · Oedometer",
    kind: "consolidation",
    standard: "BS 1377-5",
    domain: "Geotechnical",
    label: "Oedometer",
    data: [
      "Effective stress σ′,Void ratio e",
      ...COMPRESSION.map((p) => `${p.sigma},${p.e}`),
    ].join("\n"),
  },
];

/** Samples for a project: its own template's department first; when that
 *  department has no samples, two picked at random from the bank. The pick
 *  is seeded by the project slug, so it varies from project to project
 *  but is stable for one project — the empty-state copy and the loader
 *  both compute the same pair, and deleting + reloading gives the same two
 *  back. `matched` says whether the samples belong to the project's
 *  department — the empty-state copy uses it to say so plainly. */
export function selectSamplesForTemplate(
  templateKey: string | null | undefined,
  seed = "",
): { samples: SampleDataset[]; matched: boolean } {
  const template = getProjectTemplate(templateKey);
  const matched = template.domain
    ? SAMPLE_DATASETS.filter((s) => s.domain === template.domain)
    : [];
  if (matched.length > 0) return { samples: matched, matched: true };
  // No seed → the bank's first two, so the smoke stays exact.
  if (!seed) return { samples: SAMPLE_DATASETS.slice(0, 2), matched: false };
  // Seeded shuffle (FNV-1a hash → mulberry32): two random samples, stable
  // per project.
  const shuffled = [...SAMPLE_DATASETS];
  let h = 0x811c9dc5;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  let state = h >>> 0;
  const next = () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return { samples: shuffled.slice(0, 2), matched: false };
}

/** A dataset is a sample when its name carries the sample prefix. */
export function isSampleDataset(name: string): boolean {
  return name.startsWith("Sample — ");
}
