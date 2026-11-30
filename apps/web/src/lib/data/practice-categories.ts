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
 * (measured 2026-11-30 against lib/data/methods.ts — 120 parsed methods):
 *
 *   • nigeria — the BS family (49 methods): BS 1377 test standards + BS EN,
 *     i.e. BS & Eurocode as used in Nigerian practice. Nigeria's practice IS
 *     the British family, so this pack and the Eurocode pack genuinely overlap
 *     — the difference is scope, not a different code base.
 *   • eurocode — the Eurocodes proper, BS EN 199x (15 methods): EC2/EC3/EC7
 *     design codes, without the BS test standards.
 *   • us — ACI / ASTM / AASHTO (47 methods): the US code family.
 *
 * 57 methods cite neither family — first-principles and classical-theory
 * methods (beam, truss, frame, Manning, …) that belong to no code. They match
 * no pack and are never hidden; they show in the full catalog below the pack,
 * as they should.
 *
 * A method can sit in more than one pack (most geotech methods cite both
 * BS 1377 and an ASTM twin) — packs are "cites this family", not exclusive
 * membership. No Nigerian-only standard (NIS / SON / BS 8110) is cited by any
 * method yet, so none is claimed here; the Nigeria pack is the BS/Eurocode
 * practice as taught and used in Nigeria, and Learn follows the NUC BMAS path.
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
