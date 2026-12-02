/**
 * Smoke for the shutdown re-run fixes (2026-12-02, owner tapped "Fix all").
 *
 * Exercises the pure helpers behind the fixes — no DB, no network:
 *  - F3  projects "Most recent" sort (compareProjectsByRecent)
 *  - F4  report filename (reportFilename)
 *  - F5  docs search (topDocMatches — api-compute must surface on "beam")
 *  - F7  dashboard pluralise (plural)
 *  - F8  class overdue at end of day (isOverdueAtEndOfDay)
 *  - F2  chat on-screen fallback (answerFromOnScreenResult)
 *  - /verify units (convertUnit)
 *  - what-if governing checks (diffChecks)
 *  - F1c Validate smoke: the sample datasets from the Data tab's
 *    "Load sample datasets" button, run through the same resolver the
 *    Validate action uses (resolveDatasetMethod + resolveDatasetGrid),
 *    plus the BH-06-style unknown kind that must fail honestly.
 *
 * Run from the repo root (the tsx + tsconfig form resolves the `@/` alias
 * — see AGENTS.md, class-test smoke quirk):
 *   npx tsx --tsconfig apps/web/tsconfig.json apps/web/scripts/smoke-rerun-fixes.mts
 */
import { compareProjectsByRecent, type Project } from "@/lib/data/projects";
import { DOCS, docSearchText, topDocMatches } from "@/lib/data/docs";
import { reportFilename } from "@/components/compute/plot-export";
import { plural } from "@/lib/text";
import { isOverdueAtEndOfDay } from "@/lib/dates";
import { convertUnit } from "@/lib/compute/unit-convert";
import { diffChecks } from "@/lib/compute/what-if";
import { answerFromOnScreenResult } from "@/lib/orchestrator/on-screen-answer";
import { resolveDatasetGrid, resolveDatasetMethod } from "@/lib/compute/dataset-prefill";
import { SAMPLE_DATASETS } from "@/lib/data/sample-datasets";
import type { WorkedExample } from "@/lib/compute/types";

let failures = 0;
function check(name: string, actual: unknown, expected: unknown): void {
  const ok = Object.is(actual, expected);
  if (!ok) failures += 1;
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: got ${JSON.stringify(actual)}, want ${JSON.stringify(expected)}`);
}
function checkIncludes(name: string, actual: string | null, needle: string): void {
  const ok = actual !== null && actual.includes(needle);
  if (!ok) failures += 1;
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: ${ok ? "contains" : "missing"} ${JSON.stringify(needle)} in ${JSON.stringify(actual)}`);
}

// ── F3: "Most recent" sorts by last activity, not creation order ────────────
const mkProject = (over: Partial<Project>): Project =>
  ({
    id: "x",
    name: "X",
    client: "",
    location: "",
    domain: "",
    status: "Active",
    updated: "",
    order: 0,
    datasets: 0,
    analyses: 0,
    reports: 0,
    standards: [],
    description: "",
    templateKey: null,
    ...over,
  }) as Project;
const bamboo = mkProject({ id: "bamboo", name: "Bamboo", order: 9, lastActivityAt: "2026-09-01T10:00:00Z" });
const quizFix = mkProject({ id: "quiz", name: "Quiz fix", order: 1, lastActivityAt: "2026-12-02T07:00:00Z" });
check(
  "F3 recent: 2h-old project sorts before 3-month-old one",
  [bamboo, quizFix].sort(compareProjectsByRecent).map((p) => p.id).join(","),
  "quiz,bamboo",
);
check(
  "F3 tie: equal activity falls back to order desc",
  [mkProject({ id: "a", order: 1, lastActivityAt: "2026-12-02T00:00:00Z" }), mkProject({ id: "b", order: 5, lastActivityAt: "2026-12-02T00:00:00Z" })]
    .sort(compareProjectsByRecent)
    .map((p) => p.id)
    .join(","),
  "b,a",
);
check(
  "F3 missing timestamps: falls back to order desc",
  [mkProject({ id: "a", order: 1 }), mkProject({ id: "b", order: 5 })].sort(compareProjectsByRecent).map((p) => p.id).join(","),
  "b,a",
);

// ── F4: report filename — full title, date, never truncated ─────────────────
check(
  "F4 filename",
  reportFilename("Testing", "RC beam flexure analysis or design of a very long title that used to truncate mid-word", new Date("2026-12-02T00:00:00Z")),
  "Testing — RC beam flexure analysis or design of a very long title that used to truncate mid-word — 2026-12-02",
);
check("F4 illegal chars replaced", reportFilename("A/B", "C:D", new Date("2026-12-02T00:00:00Z")), "A-B — C-D — 2026-12-02");

// ── F5: docs search "beam" surfaces api-compute ────────────────────────────
const flat = DOCS.map((doc) => ({ doc, haystack: docSearchText(doc) }));
const beamAll = topDocMatches("beam", flat, flat.length);
check("F5 beam: api-compute is among all matches", beamAll.some((m) => m.doc.slug === "api-compute"), true);
check("F5 beam: more than 3 matches exist", beamAll.length > 3, true);
// No doc title contains "beam" — all 8 matches are body hits, so the
// title-before-body ordering is checked synthetically instead.
const synthetic = topDocMatches("beam", [
  { doc: { slug: "body-only", title: "Run a computation" }, haystack: "beam results here" },
  { doc: { slug: "title-hit", title: "Beam basics" }, haystack: "beam basics" },
  { doc: { slug: "body-only-2", title: "Other" }, haystack: "a beam example" },
], 3);
check(
  "F5 ordering: title hits come before body hits",
  synthetic.map((m) => m.doc.slug).join(","),
  "title-hit,body-only,body-only-2",
);

// ── F7: pluralise ──────────────────────────────────────────────────────────
check("F7 plural 1", plural(1, "Report", "Reports"), "Report");
check("F7 plural 0", plural(0, "Report", "Reports"), "Reports");
check("F7 plural 2", plural(2, "Project", "Projects"), "Projects");

// ── F8: overdue only after end of the due day ──────────────────────────────
const noonDec2 = new Date("2026-12-02T12:00:00");
check("F8 due today at noon is NOT overdue", isOverdueAtEndOfDay("2026-12-02", noonDec2), false);
check("F8 due yesterday at noon IS overdue", isOverdueAtEndOfDay("2026-12-01", noonDec2), true);
check("F8 due yesterday at 23:59:59.999 local is NOT overdue yet", isOverdueAtEndOfDay("2026-12-01", new Date("2026-12-01T23:59:59")), false);
check("F8 due yesterday, now past midnight, IS overdue", isOverdueAtEndOfDay("2026-12-01", new Date("2026-12-02T00:00:01")), true);
check("F8 no due date is never overdue", isOverdueAtEndOfDay(null, noonDec2), false);

// ── /verify units ─────────────────────────────────────────────────────────
check("units 60000 N = 60 kN", convertUnit(60000, "N", "kN"), 60);
check("units 60 kN stays 60 kN", convertUnit(60, "kN", "kN"), 60);
check("units 45 kN·m stays 45 kN·m", convertUnit(45, "kN·m", "kN·m"), 45);
check("units unknown unit returns null", convertUnit(60, "furlongs", "kN"), null);
check("units cross-dimension returns null", convertUnit(60, "kN", "m"), null);

// ── what-if governing checks ───────────────────────────────────────────────
const baseChecks = [
  { name: "M_max", passed: true, detail: "45 kN·m ≤ 60 kN·m" },
  { name: "V_max", passed: true, detail: "30 kN ≤ 80 kN" },
];
check(
  "what-if no change → no diffs",
  diffChecks(baseChecks, baseChecks).length,
  0,
);
const changed = diffChecks(baseChecks, [
  { name: "M_max", passed: false, detail: "68 kN·m > 60 kN·m" },
  { name: "V_max", passed: true, detail: "34 kN ≤ 80 kN" },
]);
check("what-if one newly failing check", changed.length, 1);
check("what-if newly failing is M_max", changed[0]?.name, "M_max");
check("what-if newly failing variant=false", changed[0]?.variant, false);

// ── F2: chat answers from the result on screen ─────────────────────────────
const beamExample = {
  results: [
    { key: "r_a", symbol: "R_A", label: "Left reaction", value: 30, unit: "kN", classification: "result" },
    { key: "r_b", symbol: "R_B", label: "Right reaction", value: 30, unit: "kN", classification: "result" },
    { key: "m_max", symbol: "M_max", label: "Maximum moment", value: 45, unit: "kN·m", classification: "result" },
    { key: "v_max", symbol: "V_max", label: "Maximum shear", value: 30, unit: "kN", classification: "result" },
  ],
  steps: [
    {
      label: "Maximum moment",
      expression: "M_{max} = \\frac{wL^2}{8}",
      substituted: "M_max = 10 × 6² / 8",
      value: 45,
      unit: "kN·m",
      citation: "Beam theory",
    },
  ],
} as unknown as WorkedExample;
const followUp = answerFromOnScreenResult("Why is M_max 45?", beamExample);
checkIncludes("F2 follow-up names the result", followUp, "Maximum moment is 45 kN·m");
checkIncludes("F2 follow-up shows the step", followUp, "10 × 6² / 8");
check("F2 unrelated question returns null", answerFromOnScreenResult("What is the weather?", beamExample), null);
check(
  "F2 standard beam numbers present",
  beamExample.results.map((r) => r.value).join("/"),
  "30/30/45/30",
);

// ── F1c: Validate smoke over the sample datasets ───────────────────────────
function parseCsv(text: string): { columns: string[]; rows: string[][] } {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const delim = lines[0].includes("\t") ? "\t" : ",";
  return { columns: lines[0].split(delim).map((c) => c.trim()), rows: lines.slice(1).map((l) => l.split(delim).map((c) => c.trim())) };
}
for (const sample of SAMPLE_DATASETS) {
  const method = resolveDatasetMethod(sample.kind);
  check(`F1c ${sample.name}: kind resolves to a method`, typeof method, "string");
  const grid = parseCsv(sample.data);
  const result = method ? resolveDatasetGrid(grid, method) : null;
  check(`F1c ${sample.name}: grid validates`, result?.ok, true);
  if (result?.ok) check(`F1c ${sample.name}: rows valid`, result.rows.length, grid.rows.length);
}
check("F1c BH-06-style unknown kind resolves to no method", resolveDatasetMethod("bh-06-invalid"), null);
const badGrid = resolveDatasetGrid({ columns: ["Foo", "Bar"], rows: [["1", "2"]] }, resolveDatasetMethod("atterberg") ?? "atterberg");
check("F1c wrong columns fail honestly", badGrid.ok, false);

console.log(failures === 0 ? "\nAll re-run fix smokes passed." : `\n${failures} smoke(s) FAILED.`);
process.exit(failures === 0 ? 0 : 1);
