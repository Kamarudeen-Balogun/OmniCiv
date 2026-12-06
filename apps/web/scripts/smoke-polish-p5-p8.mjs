// Static smoke for polish batch P5–P8 (2026-12-06 live test pass).
// No test runner ships with apps/web, so this asserts the invariants in
// the tree instead of hitting a live DB or browser:
//   P5 — report compile offers a per-analysis picker (not include-all
//        or start-empty only), and the server honours the chosen subset.
//   P6 — BOQ draft lines show their quantity before the first save, and
//        the "Saving…" / "All changes saved" states never show at once.
//   P7 — API key "Last used" paints the moment a key is tested, and no
//        redundant router.refresh() churns the list after a mutation
//        (the action's revalidatePath re-renders it once on its own).
//   P8 — guide PDF render libs load on tap, not in the guide page's
//        first-load JS (a cold-load tap before hydration was silently
//        dropped while the ~330 KB jsPDF chunk parsed).
// Run: node scripts/smoke-polish-p5-p8.mjs  (exit non-zero on any failure)
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const web = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const src = path.join(web, "src");

let failures = 0;
function check(name, ok) {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}`);
  if (!ok) failures++;
}
function read(rel, base = src) {
  return readFileSync(path.join(base, rel), "utf8");
}

const reportsDb = read("lib/db/reports.ts");
const apiActions = read("app/(app)/settings/api-actions.ts");
const compileBtn = read("components/reports/CompileReportButton.tsx");
const reportsPage = read("app/(app)/projects/[id]/reports/page.tsx");
const boqEditor = read("components/reports/BoqEditor.tsx");
const apiCard = read("components/settings/ApiAccessCard.tsx");
const downloadPdf = read("lib/knowledge/download-pdf.ts");
const guideBtn = read("components/knowledge/GuidePdfButton.tsx");

// ── P5: per-analysis compile picker ──────────────────────────────────
check(
  "P5 createCombinedReport accepts an analysisSlugs subset",
  reportsDb.includes("analysisSlugs?: string[]"),
);
check(
  "P5 subset narrows the compile query to the chosen slugs",
  reportsDb.includes('query.in("slug", input.analysisSlugs)'),
);
check(
  "P5 fetchCompilableAnalyses lists snapshot-carrying analyses, oldest first",
  reportsDb.includes("export async function fetchCompilableAnalyses") &&
    reportsDb.includes('.not("result_payload", "is", null)') &&
    reportsDb.includes('.order("sort_order", { ascending: true })'),
);
check(
  "P5 picker takes the compilable list and offers a checkbox per analysis",
  compileBtn.includes("analyses: { slug: string; label: string }[]") &&
    compileBtn.includes("toggleOne") &&
    compileBtn.includes('type="checkbox"'),
);
check(
  "P5 picker sends only the chosen slugs (include-all sends none)",
  compileBtn.includes("analysisSlugs: selected") &&
    compileBtn.includes("await createCombinedReportAction({ projectSlug, title })"),
);
check(
  "P5 compile result carries its section count for the toast",
  compileBtn.includes("res.sections"),
);
check(
  "P5 Reports page fetches the compilable list and passes it to the picker",
  reportsPage.includes("fetchCompilableAnalyses") &&
    reportsPage.includes("analyses={compilable}"),
);

// ── P6: BOQ quantity + save states ───────────────────────────────────
check(
  "P6 unsaved draft line resolves its quantity from the picked engine result",
  boqEditor.includes("localResult") &&
    boqEditor.includes("formatQty(localResult.value, localResult.unit)"),
);
check(
  "P6 save status reads Saving… while pending, never All changes saved beside it",
  boqEditor.indexOf("{pending ? (") !== -1 &&
    boqEditor.indexOf(
      "All changes saved.",
      boqEditor.indexOf("{pending ? ("),
    ) !== -1,
);
check(
  "P6 qty placeholder survives only as the last resort for an unresolvable line",
  boqEditor.includes('{qty ? `qty ${qty}` : "qty —"}'),
);

// ── P7: API key Last used + single re-render ─────────────────────────
check(
  "P7 createApiKeyAction returns the new key id for row matching",
  apiActions.includes("id: res.row.id"),
);
check(
  "P7 tested key carries its id on screen",
  apiCard.includes("id: res.id"),
);
check(
  "P7 a tested key paints Last used at once on any answer but 401",
  apiCard.includes("res.status !== 401") && apiCard.includes("last_used_at: usedAt"),
);
check(
  "P7 no manual refreshList helper left (revalidatePath re-renders once)",
  !apiCard.includes("function refreshList") &&
    !/^ *refreshList\(\);$/m.test(apiCard),
);
check(
  "P7 every api-action still revalidates /settings on success",
  (apiActions.match(/revalidatePath\("\/settings"\)/g) ?? []).length >= 6,
);

// ── P8: guide PDF libs load on tap ────────────────────────────────────
check(
  "P8 no static import of the PDF render libs in download-pdf",
  !/^import .*["'](html-to-image|jspdf)["']/m.test(downloadPdf),
);
check(
  "P8 render libs load on demand inside downloadPagePdf",
  downloadPdf.includes('import("html-to-image")') && downloadPdf.includes('import("jspdf")'),
);
check(
  "P8 button shows Preparing PDF… while the on-tap load + render run",
  guideBtn.includes("Preparing PDF…"),
);

if (failures > 0) {
  console.error(`\n${failures} check(s) failed.`);
  process.exit(1);
}
console.log("\nAll polish P5–P8 checks passed.");
