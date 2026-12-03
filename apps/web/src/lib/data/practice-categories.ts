import type { Method } from "@/lib/data/methods";

/**
 * Practice categories — the region/standards pack a user picks at join, so
 * they start on what they are familiar with, and can switch later (Settings).
 * The choice only ever HIGHLIGHTS: the Methods catalog shows the pack first
 * and offers a "Your pack" filter; nothing is hidden and every method stays
 * reachable. Learn keeps the NUC BMAS path regardless — it is already the
 * Nigerian curriculum, and there is no alternate path to switch to yet.
 *
 * Categories are grounded in the standards the catalog actually cites
 * (measured 2026-12-03 against lib/data/methods.ts — 136 parsed methods):
 *
 *   • nigeria — the BS family (57 methods): BS 1377 test standards + BS EN
 *     + BS 8110-1 and BS 8004, i.e. BS & Eurocode as used in Nigerian
 *     practice. Nigeria's practice IS the British family, so this pack and
 *     the Eurocode pack genuinely overlap — the difference is scope, not a
 *     different code base.
 *   • eurocode — the Eurocodes proper, BS EN 199x (20 methods): EC2/EC3/EC7
 *     design codes, without the BS test standards.
 *   • us — ACI / ASTM / AASHTO (53 methods): the US code family.
 *
 * 66 methods cite neither family — first-principles and classical-theory
 * methods (beam, truss, frame, Manning, …) that belong to no code. They match
 * no pack and are never hidden; they show in the full catalog below the pack,
 * as they should.
 *
 * A method can sit in more than one pack (most geotech methods cite both
 * BS 1377 and an ASTM twin) — packs are "cites this family", not exclusive
 * membership. BS 8110-1 is cited by the RC design methods and the
 * load-combinations method, and NIS 87 (sandcrete blocks) is cited by
 * masonry-compressive — the first Nigerian-only standard in the catalog; the
 * Nigeria pack is the BS/Eurocode practice as taught and used in Nigeria, and
 * Learn follows the NUC BMAS path.
 *
 * The category also sets the DEFAULT design code on a calculation form
 * (nothing more): Nigeria → BS 8110, Europe → EC2, US → ACI 318 — and for
 * load combinations Nigeria → BS 8110, Europe → EN 1990, US → ASCE 7. The
 * user can still switch code by hand on the form, and a stored run's code
 * wins when a run is duplicated or a template applied. Calculations with no
 * design-code choice (first-principles, or a test method) have nothing to
 * default — they simply cite all their applicable codes.
 */

export type PracticeCategoryId = "nigeria" | "eurocode" | "us";

export type PracticeCategory = {
  id: PracticeCategoryId;
  /** Card / section heading. */
  name: string;
  /** One line, shown under the name wherever the picker appears. */
  blurb: string;
  /** Standards family the pack highlights, named for the catalog section. */
  standardsNote: string;
  /** A method matches when any of its cited standards starts with one of these. */
  prefixes: string[];
};

export const PRACTICE_CATEGORIES: PracticeCategory[] = [
  {
    id: "nigeria",
    name: "Nigeria & West Africa",
    blurb: "BS & Eurocode as used in Nigerian practice — Learn follows the NUC BMAS path.",
    standardsNote: "BS & Eurocode standards",
    prefixes: ["BS "],
  },
  {
    id: "eurocode",
    name: "Europe & Commonwealth",
    blurb: "The Eurocodes — BS EN 1992, 1993 and 1997 — and British Standards.",
    standardsNote: "BS EN 199 Eurocode standards",
    prefixes: ["BS EN 199"],
  },
  {
    id: "us",
    name: "United States",
    blurb: "ACI, ASTM & AASHTO — the US code family.",
    standardsNote: "ACI, ASTM & AASHTO standards",
    prefixes: ["ACI ", "ASTM ", "AASHTO "],
  },
];

export function practiceCategoryById(id: string | null | undefined): PracticeCategory | null {
  if (!id) return null;
  return PRACTICE_CATEGORIES.find((c) => c.id === id) ?? null;
}

export function isPracticeCategoryId(value: unknown): value is PracticeCategoryId {
  return typeof value === "string" && PRACTICE_CATEGORIES.some((c) => c.id === value);
}

/** True when the method cites at least one standard of the category's family. */
export function methodMatchesCategory(method: Pick<Method, "standards">, category: PracticeCategoryId): boolean {
  const cat = practiceCategoryById(category);
  if (!cat) return false;
  return (method.standards ?? []).some((s) => cat.prefixes.some((p) => s.startsWith(p)));
}

/** The catalog's methods that cite this category's standards, in catalog order. */
export function packMethods(methods: Method[], category: PracticeCategoryId): Method[] {
  return methods.filter((m) => methodMatchesCategory(m, category));
}
