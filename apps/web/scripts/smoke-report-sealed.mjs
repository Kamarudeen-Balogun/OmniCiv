// Static smoke for audit findings #3 (real sealed state) and #4 (/reports
// "New report" creation step), plus the sealed-archive flow (owner decision
// 2026-12-02: a sealed report is never deleted — archive it instead). No
// test runner ships with apps/web, so this asserts the invariants in the
// tree instead of hitting a live DB:
//   - the reports CHECK allows 'sealed' (no migration needed)
//   - a writer sets status "sealed", reopen refuses sealed, edits are
//     guarded, the Seal action + UI exist, the audit/webhook carry "sealed"
//   - "New report" routes to the project picker, which lands on the
//     per-project Reports tab where Compile lives
//   - sealed delete refused, archive/unarchive write archived_at + audit,
//     archived hidden from the default lists, visible via an Archived
//     filter, sealed+archived keeps the sealed state
// Run: node scripts/smoke-report-sealed.mjs  (exit non-zero on any failure)
import { readFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const web = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const repo = path.resolve(web, "..", "..");
const src = path.join(web, "src");

let failures = 0;
function check(name, ok) {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}`);
  if (!ok) failures++;
}
function read(rel, base = src) {
  return readFileSync(path.join(base, rel), "utf8");
}
function fnBody(srcText, fnName) {
  let start = srcText.indexOf(`export async function ${fnName}(`);
  if (start < 0) start = srcText.indexOf(`async function ${fnName}(`); // private helper
  if (start < 0) return "";
  // Body ends at the next top-level "export async function" / "export function".
  const rest = srcText.slice(start);
  const next = rest.search(/\n(?=export (async )?function )/);
  const body = next < 0 ? rest : rest.slice(0, next);
  // Strip block comments — doc comments may name the very thing the check
  // is looking for (e.g. sealReport's "Stamps `sealed_at`" sits inside
  // approveReport's slice); checks are about code, not prose.
  return body.replace(/\/\*[\s\S]*?\*\//g, "");
}

// ── #3: real sealed state ──────────────────────────────────────────────
const initSql = read("0001_init.sql", path.join(repo, "supabase/migrations"));
check(
  "DB CHECK allows 'sealed' (0001_init.sql, no migration needed)",
  /check\s*\(status in \('draft','in_review','approved','sealed'\)\)/.test(initSql),
);

const reports = read("lib/db/reports.ts");
check("sealReport() exists", /export async function sealReport\(/.test(reports));
check(
  "sealReport writes status \"sealed\" + sealed_at",
  fnBody(reports, "sealReport").includes('status: "sealed"') &&
    fnBody(reports, "sealReport").includes("sealed_at: now"),
);
check(
  "sealReport audits as report_sealed + webhook to_status \"sealed\"",
  fnBody(reports, "sealReport").includes('"report_sealed"') &&
    fnBody(reports, "sealReport").includes('toStatus: "sealed"'),
);
check(
  "approveReport no longer stamps sealed_at (approval is not sealing)",
  !fnBody(reports, "approveReport").includes("sealed_at"),
);
check(
  "reopenReport refuses a sealed report",
  fnBody(reports, "reopenReport").includes('report.status === "sealed"') &&
    /cannot be reopened/.test(fnBody(reports, "reopenReport")),
);
const guards = (reports.match(/const sealed = sealedError\(report\);/g) ?? []).length;
check(`sealed edit guard in 7 edit paths (found ${guards})`, guards === 7);
check(
  "audit action union includes report_sealed",
  read("lib/db/audit.ts").includes('"report_sealed"'),
);

const actions = read("app/(app)/reports/actions.ts");
check("sealReportAction exported", /export async function sealReportAction\(/.test(actions));

const signOff = read("components/reports/SignOffControl.tsx");
check("SignOffControl offers Seal on approved reports", signOff.includes("Seal report"));
check(
  "SignOffControl has no reopen path for sealed reports",
  !/\{\s*liveStatus === "approved" \|\| liveStatus === "sealed" \? \(/.test(signOff) &&
    signOff.includes('liveStatus === "approved" ? ('),
);
check(
  "SignOffControl shows a locked note for sealed reports",
  /sealed and locked/i.test(signOff),
);

const status = read("lib/reports/report-status.ts");
check(
  "reportStatusLabel still treats sealed as Final",
  /status === "approved" \|\| status === "sealed"/.test(status),
);
const chip = read("components/reports/ReportStatusChip.tsx");
check(
  "header chip still treats sealed as Final",
  /liveStatus === "approved" \|\| liveStatus === "sealed" \? "verified"/.test(chip),
);

// ── #4: /reports "New report" creation step ───────────────────────────
const reportsPage = read("app/(app)/reports/page.tsx");
check(
  '"New report" links to the picker, not /projects',
  reportsPage.includes('<Link href="/reports/new" className="btn btn-primary h-10">') &&
    !reportsPage.includes('href="/projects" className="btn btn-primary h-10"'),
);
const pickerPath = path.join(src, "app/(app)/reports/new/page.tsx");
check("project picker page exists at /reports/new", existsSync(pickerPath));
if (existsSync(pickerPath)) {
  const picker = readFileSync(pickerPath, "utf8");
  check("picker lists the user's projects", picker.includes("fetchProjects()"));
  check(
    "picker links each project to its Reports tab (where Compile lives)",
    picker.includes("`/projects/${project.id}/reports`"),
  );
  check("picker handles zero projects", picker.includes('href="/projects/new"'));
}
const projectReportsPage = read("app/(app)/projects/[id]/reports/page.tsx");
check(
  "per-project Reports tab still hosts the Compile button",
  projectReportsPage.includes("CompileReportButton"),
);

// ── Sealed reports are never deleted — archive instead ─────────────────
// Owner decision 2026-12-02: a sealed report is the source of truth, so
// delete is refused and archiving is the way to put one away. Archiving is
// orthogonal to status (sealed stays sealed), hidden from the default lists,
// visible via an Archived filter, and reversible to the exact prior state.
const migrationPath = path.join(repo, "supabase/migrations/20261202091500_reports_archived_at.sql");
check("migration adds archived_at to reports", existsSync(migrationPath));
if (existsSync(migrationPath)) {
  const migration = readFileSync(migrationPath, "utf8");
  check(
    "migration alters public.reports with archived_at timestamptz",
    /alter table public\.reports add column if not exists archived_at timestamptz/i.test(migration),
  );
}
check(
  "database.types reports Row carries archived_at",
  read("lib/db/database.types.ts").includes("archived_at: string | null"),
);
check(
  "updateReportArchived helper exists and writes archived_at (honest error pre-migration)",
  /async function updateReportArchived\(/.test(reports) &&
    fnBody(reports, "updateReportArchived").includes(".update({ archived_at: archivedAt })") &&
    fnBody(reports, "updateReportArchived").includes("20261202091500_reports_archived_at.sql"),
);
check(
  "archiveReport stamps archived_at via the helper + audits report_archived",
  fnBody(reports, "archiveReport").includes("updateReportArchived(db, report.id, project.id, now)") &&
    fnBody(reports, "archiveReport").includes('"report_archived"') &&
    fnBody(reports, "archiveReport").includes("if (report.archived_at) return { ok: true };"),
);
check(
  "unarchiveReport clears archived_at via the helper + audits report_unarchived",
  fnBody(reports, "unarchiveReport").includes("updateReportArchived(db, report.id, project.id, null)") &&
    fnBody(reports, "unarchiveReport").includes('"report_unarchived"') &&
    fnBody(reports, "unarchiveReport").includes("if (!report.archived_at) return { ok: true };"),
);
check(
  "deleteReport refuses a sealed report",
  fnBody(reports, "deleteReport").includes('report.status === "sealed"') &&
    /cannot be deleted/.test(fnBody(reports, "deleteReport")),
);
check(
  "audit action union includes report_archived + report_unarchived",
  read("lib/db/audit.ts").includes('"report_archived"') &&
    read("lib/db/audit.ts").includes('"report_unarchived"'),
);
check(
  "listProjectReports excludes archived reports",
  fnBody(reports, "listProjectReports").includes(".filter((r) => r.archived_at == null)"),
);
check(
  "fetchReportDetail returns archived + archivedAtISO",
  fnBody(reports, "fetchReportDetail").includes("archived: report.archived_at != null"),
);
check(
  "archive/unarchive actions exported",
  /export async function archiveReportAction\(/.test(actions) &&
    /export async function unarchiveReportAction\(/.test(actions),
);

const archiveBtnPath = path.join(src, "components/reports/ArchiveReportButton.tsx");
check("ArchiveReportButton component exists", existsSync(archiveBtnPath));
if (existsSync(archiveBtnPath)) {
  const archiveBtn = readFileSync(archiveBtnPath, "utf8");
  check(
    "Archive button confirms via ConfirmDialog, never window.confirm",
    archiveBtn.includes("ConfirmDialog") && !archiveBtn.includes("window.confirm"),
  );
  check(
    "Archive button calls the archive + unarchive actions",
    archiveBtn.includes("archiveReportAction") && archiveBtn.includes("unarchiveReportAction"),
  );
}
const deleteBtn = read("components/reports/DeleteReportButton.tsx");
check(
  "Delete button takes isSealed and disables with the reason on sealed",
  deleteBtn.includes("isSealed?: boolean") &&
    deleteBtn.includes("if (isSealed)") &&
    /cannot be deleted — archive it instead/.test(deleteBtn),
);

const detailPage = read("app/(app)/projects/[id]/reports/[reportId]/page.tsx");
check(
  "detail page shows an Archived banner",
  detailPage.includes("report.archived ? (") && /Archived — hidden from the reports lists/.test(detailPage),
);
check(
  "detail page Manage card has Archive + Delete with the sealed gate",
  detailPage.includes("<ArchiveReportButton") &&
    detailPage.includes('isSealed={report.dbStatus === "sealed"}'),
);

const projectsDb = read("lib/db/projects.ts");
const archivedFilters = (projectsDb.match(/opts\?\.includeArchived \|\| r\.archived_at == null/g) ?? []).length;
check(
  `fetchReports + fetchWorkspaceReports hide archived by default (found ${archivedFilters})`,
  archivedFilters === 2,
);
const stats = read("lib/db/stats.ts");
check(
  "dashboard reports count excludes archived reports",
  stats.includes('.is("archived_at", null)'),
);

const explorer = read("components/projects/ResourceExplorers.tsx");
check(
  "project Reports tab has an Archived filter + chip",
  explorer.includes('predicate: (r) => r.archived === true') &&
    explorer.includes('{r.archived ? <Chip variant="neutral">Archived</Chip> : null}'),
);
const selectList = read("components/reports/ReportsSelectList.tsx");
check(
  "/reports list has an Archived filter + chip",
  selectList.includes('["archived", "Archived"]') &&
    selectList.includes('status === "archived"') &&
    selectList.includes('{r.archived ? <Chip variant="neutral">Archived</Chip> : null}'),
);
check(
  "both list pages fetch with includeArchived: true (the list filters, not the fetch)",
  projectReportsPage.includes("fetchReports(params.id, { includeArchived: true })") &&
    reportsPage.includes("fetchWorkspaceReports({ includeArchived: true })"),
);
const sharedPage = read("app/r/[token]/page.tsx");
check(
  "shared report page marks an archived report",
  sharedPage.includes('{report.archived ? <Chip variant="neutral">Archived</Chip> : null}'),
);

if (failures > 0) {
  console.error(`\n${failures} check(s) failed.`);
  process.exit(1);
}
console.log("\nAll report sealed-state + creation + archive smoke checks passed.");
