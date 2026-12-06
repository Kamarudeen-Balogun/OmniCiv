import { COMPRESSION } from "@/lib/compute/consolidation-example";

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
 */

export type SampleDataset = {
  name: string;
  kind: string;
  standard: string;
  /** Pasted CSV — header + data rows, in the columns the wizard's import
   *  resolver recognises for this kind. */
  data: string;
};

export const SAMPLE_DATASETS: SampleDataset[] = [
  {
    name: "Sample — BH-03 · Atterberg limits",
    kind: "atterberg",
    standard: "BS 1377-2",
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
    data: [
      "Effective stress σ′,Void ratio e",
      ...COMPRESSION.map((p) => `${p.sigma},${p.e}`),
    ].join("\n"),
  },
];

/** A dataset is a sample when its name carries the sample prefix. */
export function isSampleDataset(name: string): boolean {
  return name.startsWith("Sample — ");
}
