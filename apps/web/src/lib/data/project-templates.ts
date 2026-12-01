import type { IconName } from "@/components/ui/Icon";
import { METHODS, type Method } from "./methods";

/**
 * Project templates — the eleven, 3 of 11.
 *
 * A template is a starting point for a new project, not a pre-filled
 * calculation: picking one sets the lead department and a starter
 * description (both still editable in the form), and the template key is
 * stored on the project so the hub can suggest the first analyses to run.
 *
 * Suggested methods resolve against the live catalog at render time — a
 * method that is planned, renamed or removed simply drops out of the list,
 * so a template can never link to a computation that does not run.
 */

export type ProjectTemplate = {
  key: string;
  name: string;
  blurb: string;
  icon: IconName;
  /** Department display name, matching DOMAINS[].name. Empty for blank. */
  domain: string;
  /** Starter description written into the form (editable). Empty for blank. */
  description: string;
  /** Method ids from the catalog, in suggested order. */
  methods: string[];
};

export const BLANK_TEMPLATE_KEY = "blank";

export const PROJECT_TEMPLATES: ProjectTemplate[] = [
  {
    key: "blank",
    name: "Blank project",
    blurb: "Start empty — add your own datasets and analyses.",
    icon: "plus",
    domain: "",
    description: "",
    methods: [],
  },
  {
    key: "residential-building",
    name: "Residential building",
    blurb: "House or block of flats: beams, columns, slabs and foundations.",
    icon: "home",
    domain: "Structural",
    description:
      "Residential building — structural design of the beams, columns, slabs and foundations.",
    methods: ["beam-simply-supported", "rc-beam-flexure", "rc-section", "load-combinations"],
  },
  {
    key: "bridge-culvert",
    name: "Bridge & culvert",
    blurb: "Deck, girders and supports over a watercourse or road.",
    icon: "cube",
    domain: "Structural",
    description:
      "Bridge or culvert — deck and girder analysis, supports, and the load combinations the structure must carry.",
    methods: ["frame-2d", "beam-simply-supported", "truss-joints", "load-combinations"],
  },
  {
    key: "road-drainage",
    name: "Road & drainage",
    blurb: "Highway geometry, pavement and roadside drainage.",
    icon: "grid",
    domain: "Transportation",
    description:
      "Road project — horizontal and vertical alignment with the roadside drainage the alignment must serve.",
    methods: ["horizontal-curve", "vertical-curve", "manning-open-channel"],
  },
  {
    key: "water-hydraulics",
    name: "Water & hydraulics",
    blurb: "Open channels, pipes and hydraulic structures.",
    icon: "activity",
    domain: "Water & Hydraulics",
    description:
      "Water project — open-channel and pipe flow with the hydraulic structures on the line.",
    methods: ["manning-open-channel", "pipe-flow", "hydraulic-jump"],
  },
  {
    key: "geotech-investigation",
    name: "Geotechnical investigation",
    blurb: "Site investigation: lab tests, bearing capacity and settlement.",
    icon: "layers",
    domain: "Geotechnical",
    description:
      "Geotechnical investigation — laboratory classification and strength tests with bearing-capacity assessment of the ground.",
    methods: ["atterberg-limits", "particle-size", "triaxial-cu", "bearing-capacity"],
  },
  {
    key: "structural-frame",
    name: "Structural frame",
    blurb: "Multi-bay frame: members, joints and load paths.",
    icon: "beaker",
    domain: "Structural",
    description:
      "Structural frame — member and joint analysis of a multi-bay frame under its load combinations.",
    methods: ["frame-2d", "truss-joints", "column-buckling", "load-combinations"],
  },
];

/** Unknown, null or missing keys fall back to the blank template. */
export function getProjectTemplate(key: string | null | undefined): ProjectTemplate {
  return PROJECT_TEMPLATES.find((t) => t.key === key) ?? PROJECT_TEMPLATES[0];
}

/** Live catalog entries for a template's suggested methods, in order.
 *  Unknown ids and non-live methods are skipped, never linked. */
export function resolveTemplateMethods(template: ProjectTemplate): Method[] {
  const out: Method[] = [];
  for (const id of template.methods) {
    const m = METHODS.find((x) => x.id === id);
    if (m && m.status === "live" && m.href) out.push(m);
  }
  return out;
}
