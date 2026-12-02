/**
 * Project domain data. Today this is a curated in-memory sample so the UI is
 * fully navigable; the shapes match what the Supabase queries will return, so
 * swapping the source later is a drop-in. Every list in the app reads from
 * here (projects list, project hub, command palette) — one source of truth.
 *
 * `order` is a monotonic recency rank used for "most recent" sorts without
 * depending on wall-clock time.
 */

import { DEMO_USER_ID } from "@/lib/demo";

export type ProjectStatus = "Active" | "Draft" | "Archived";

/** Slug + name the signup seed writes for a new workspace's example project
 *  (see lib/db/onboarding.ts, which re-exports the slug). The constant lives
 *  here — not in onboarding — because this module is client-safe and the
 *  derivation below is used by client components too. */
export const EXAMPLE_PROJECT_SLUG = "example-project";
export const EXAMPLE_PROJECT_NAME = "Example project — Riverside Bridge";

/** Slugs of the demo projects `runSeed` copied from the fixtures below into
 *  the live DB (Riverside Bridge, Harbor Extension, Ridgeline Slope Study,
 *  Meridian Tower). They carry live test analyses, so they are labelled —
 *  never deleted. A slug alone is not proof of seeding: the DB layer also
 *  requires the row to be created by the demo identity. */
export const SEEDED_PROJECT_SLUGS: ReadonlySet<string> = new Set([
  "riverside",
  "harbor",
  "ridgeline",
  "meridian",
]);

/**
 * Is this project row a seeded demo example, not the owner's own work?
 * The single derivation for the "Seeded example" chip (and for the
 * attention layer's seeded skip) — every surface uses this, so a seeded
 * project can never be labelled in one place and missed in another.
 *
 * Two shapes of seeded project exist (live-verified 2026-12-02, fix A2):
 *  - the four demo-workspace copies: a known seeded slug AND created by
 *    the demo identity (a user project that happens to share a slug is
 *    NOT labelled);
 *  - the per-user onboarding copy: the signup seed writes exactly this
 *    slug + name into the new user's own workspace, created by that user —
 *    so the demo-identity check above never matches it. Slug alone is not
 *    proof here either (a user could name a project "Example project");
 *    slug + the exact seeded name together identify the planted copy.
 */
export function isSeededProject(row: {
  slug?: string | null;
  name?: string | null;
  created_by?: string | null;
}): boolean {
  const slug = row.slug ?? "";
  if (SEEDED_PROJECT_SLUGS.has(slug) && row.created_by === DEMO_USER_ID) return true;
  return slug === EXAMPLE_PROJECT_SLUG && row.name === EXAMPLE_PROJECT_NAME;
}

export type Project = {
  id: string;
  name: string;
  client: string;
  location: string;
  domain: string;
  status: ProjectStatus;
  updated: string;
  order: number;
  /** ISO timestamp of the project's last activity (its own creation or
   *  its newest dataset / analysis / report) — what "Most recent" sorts
   *  by (re-run failure 3, 2026-12-02: `order`/`sort_order` is set once
   *  at creation and never moves, so a 3-month-old project outranked one
   *  worked on 2 hours ago). Optional: the static fixtures carry no real
   *  timestamp, so they sort by `order` alone. */
  lastActivityAt?: string | null;
  datasets: number;
  analyses: number;
  reports: number;
  standards: string[];
  description: string;
  /** Key of the template this project was started from, or null for blank /
   *  pre-template projects. Drives the hub's suggested first analyses. */
  templateKey: string | null;
  /** True when the project lives in someone else's workspace and was
   *  shared with the viewer (per-project invite). */
  shared?: boolean;
  /** True when the project is a seeded demo example, not the owner's own
   *  work — rendered as a "Seeded example" chip wherever it is listed. */
  seeded?: boolean;
};

/**
 * "Most recent" sort for the projects list (re-run failure 3, 2026-12-02):
 * last ACTIVITY (newest dataset / analysis / report, else creation) —
 * not `order`, which is set once at creation and never moves, so a
 * 3-month-old project outranked one worked on 2 hours ago. Ties (or
 * missing timestamps, as in the static fixtures) fall back to `order`
 * so the sort is still deterministic. Pure, so the smoke test can
 * exercise it directly.
 */
export function compareProjectsByRecent(a: Project, b: Project): number {
  const at = a.lastActivityAt ? Date.parse(a.lastActivityAt) : NaN;
  const bt = b.lastActivityAt ? Date.parse(b.lastActivityAt) : NaN;
  if (Number.isFinite(at) && Number.isFinite(bt) && at !== bt) return bt - at;
  return b.order - a.order;
}

export type DatasetStatus = "Validated" | "Pending" | "Failed";export type Dataset = {
  id: string;
  name: string;
  kind: string;
  rows: number;
  status: DatasetStatus;
  standard: string;
  updated: string;
  order: number;
  /** True when the dataset's pasted rows are stored and loadable. */
  hasData: boolean;
  /** Wizard method this dataset loads into, or null when its kind matches none. */
  loadMethod: string | null;
};

export type AnalysisStatus = "Verified" | "Review" | "Draft";
export type Analysis = {
  id: string;
  name: string;
  module: string;
  status: AnalysisStatus;
  result: string;
  updated: string;
  order: number;
};

export type ReportStatus = "Final" | "Draft" | "In review";
export type Report = {
  id: string;
  name: string;
  status: ReportStatus;
  pages: number;
  updated: string;
  order: number;
  /** Archived (hidden from the reports lists) — orthogonal to status. */
  archived?: boolean;
};

export const PROJECTS: Project[] = [
  {
    id: "riverside",
    name: "Riverside Bridge",
    client: "Cascadia DOT",
    location: "Willamette River, OR",
    domain: "Geotechnical",
    status: "Active",
    updated: "2h ago",
    order: 100,
    datasets: 6,
    analyses: 8,
    reports: 2,
    standards: ["BS 1377", "Eurocode 7"],
    description:
      "Foundation and abutment assessment for a 4-span river crossing. Triaxial and SPT campaigns across six boreholes.",
    templateKey: null,
    seeded: true,
  },
  {
    id: "harbor",
    name: "Harbor Extension",
    client: "Port Authority",
    location: "Anacortes, WA",
    domain: "Geotechnical",
    status: "Active",
    updated: "yesterday",
    order: 80,
    datasets: 3,
    analyses: 3,
    reports: 1,
    standards: ["ASTM D2850", "Eurocode 7"],
    description:
      "Bearing capacity and settlement study for a new deep-water quay and container yard on reclaimed ground.",
    templateKey: null,
    seeded: true,
  },
  {
    id: "ridgeline",
    name: "Ridgeline Slope Study",
    client: "GeoSolve Ltd",
    location: "Snoqualmie Pass",
    domain: "Geotechnical",
    status: "Draft",
    updated: "last week",
    order: 60,
    datasets: 2,
    analyses: 1,
    reports: 0,
    standards: ["BS 1377"],
    description:
      "Slope stability and drained-shear characterization for a proposed cut adjacent to an active rail corridor.",
    templateKey: null,
    seeded: true,
  },
  {
    id: "meridian",
    name: "Meridian Tower",
    client: "Aria Developments",
    location: "Bellevue, WA",
    domain: "Geotechnical",
    status: "Archived",
    updated: "2 months ago",
    order: 20,
    datasets: 4,
    analyses: 5,
    reports: 3,
    standards: ["Eurocode 7", "ASTM D2850"],
    description:
      "Completed pile-group capacity and consolidation study for a 32-storey mixed-use tower. Archived on handover.",
    templateKey: null,
    seeded: true,
  },
];

const DATASETS: Record<string, Dataset[]> = {
  riverside: [
    { id: "bh04-triaxial", name: "BH-04 · Triaxial CD", kind: "Triaxial", rows: 3, status: "Validated", standard: "BS 1377-8", updated: "2h ago", order: 100, hasData: false, loadMethod: null },
    { id: "bh02-triaxial", name: "BH-02 · Triaxial CD", kind: "Triaxial", rows: 3, status: "Validated", standard: "BS 1377-8", updated: "1d ago", order: 90, hasData: false, loadMethod: null },
    { id: "bh01-spt", name: "BH-01 · SPT profile", kind: "SPT", rows: 18, status: "Validated", standard: "BS 1377-9", updated: "3d ago", order: 80, hasData: false, loadMethod: null },
    { id: "bh03-atterberg", name: "BH-03 · Atterberg limits", kind: "atterberg", rows: 4, status: "Validated", standard: "BS 1377-2", updated: "3d ago", order: 70, hasData: true, loadMethod: "atterberg" },
    { id: "bh05-oedometer", name: "BH-05 · Oedometer", kind: "Consolidation", rows: 16, status: "Validated", standard: "BS 1377-5", updated: "4d ago", order: 60, hasData: true, loadMethod: null },
    { id: "bh06-grading", name: "BH-06 · Particle grading", kind: "particle-size", rows: 9, status: "Validated", standard: "BS 1377-2", updated: "5d ago", order: 50, hasData: true, loadMethod: "particle-size" },
  ],
  harbor: [
    { id: "cpt-01", name: "CPT-01 · Cone profile", kind: "CPT", rows: 240, status: "Validated", standard: "ASTM D5778", updated: "yesterday", order: 100, hasData: false, loadMethod: null },
    { id: "bh-q1-triaxial", name: "Quay-1 · Triaxial UU", kind: "Triaxial", rows: 3, status: "Validated", standard: "ASTM D2850", updated: "2d ago", order: 90, hasData: false, loadMethod: null },
    { id: "fill-grading", name: "Reclaim fill · Grading", kind: "particle-size", rows: 9, status: "Validated", standard: "ASTM D6913", updated: "3d ago", order: 80, hasData: true, loadMethod: "particle-size" },
  ],
  ridgeline: [
    { id: "rl-triaxial", name: "Test pit 2 · Triaxial CD", kind: "Triaxial", rows: 3, status: "Validated", standard: "BS 1377-8", updated: "last week", order: 100, hasData: false, loadMethod: null },
    { id: "rl-shearbox", name: "Test pit 4 · Shear box", kind: "Direct shear", rows: 4, status: "Pending", standard: "BS 1377-7", updated: "last week", order: 90, hasData: false, loadMethod: null },
  ],
  meridian: [
    { id: "md-pile", name: "Pile PL-2 · Load test", kind: "Pile test", rows: 60, status: "Validated", standard: "ASTM D1143", updated: "2 months ago", order: 40, hasData: false, loadMethod: null },
  ],
};

const ANALYSES: Record<string, Analysis[]> = {
  riverside: [
    { id: "ax-bh04", name: "Triaxial CD — Borehole BH-04", module: "geotech.triaxial", status: "Verified", result: "φ′ = 24.32°, c′ = 25.82 kPa", updated: "just now", order: 100 },
    { id: "ax-bh02", name: "Triaxial CD — Borehole BH-02", module: "geotech.triaxial", status: "Verified", result: "φ′ = 26.10°, c′ = 21.4 kPa", updated: "2h ago", order: 90 },
    { id: "ax-bearing-p3", name: "Bearing capacity — Pier 3", module: "geotech.bearing", status: "Review", result: "q_ult flagged for review", updated: "yesterday", order: 80 },
  ],
  harbor: [
    { id: "hx-bearing-q1", name: "Bearing capacity — Quay 1", module: "geotech.bearing", status: "Verified", result: "q_ult = 512 kPa", updated: "yesterday", order: 100 },
    { id: "hx-settle", name: "Settlement — Container yard", module: "geotech.consolidation", status: "Draft", result: "in progress", updated: "2d ago", order: 90 },
  ],
  ridgeline: [
    { id: "rx-slope", name: "Slope stability — Section A", module: "geotech.slope", status: "Draft", result: "in progress", updated: "last week", order: 100 },
  ],
  meridian: [],
};

const REPORTS: Record<string, Report[]> = {
  riverside: [
    { id: "rp-gir", name: "Ground Investigation Report", status: "Draft", pages: 42, updated: "yesterday", order: 100 },
    { id: "rp-found", name: "Foundation Design Basis", status: "Final", pages: 18, updated: "1w ago", order: 90 },
  ],
  harbor: [{ id: "hp-gir", name: "GI Factual Report", status: "Final", pages: 55, updated: "1w ago", order: 100 }],
  ridgeline: [],
  meridian: [],
};

export function getProject(id: string): Project | undefined {
  return PROJECTS.find((p) => p.id === id);
}
export function getDatasets(id: string): Dataset[] {
  return DATASETS[id] ?? [];
}
export function getAnalyses(id: string): Analysis[] {
  return ANALYSES[id] ?? [];
}
export function getReports(id: string): Report[] {
  return REPORTS[id] ?? [];
}

export const STATUS_VARIANT: Record<ProjectStatus, "verified" | "assumption" | "neutral"> = {
  Active: "verified",
  Draft: "assumption",
  Archived: "neutral",
};
