/**
 * report-doc — turn one or many verified analyses into a single, well-presented
 * document that a user can save as **PDF** (a print-styled window → "Save as
 * PDF") or **Word** (an `application/msword` `.doc` blob). One HTML builder
 * feeds both, so the two formats are identical in content and nearly identical
 * in look; the only differences are wrapper metadata (Word office namespaces) and
 * an auto-print script (PDF only).
 *
 * The document is deliberately comprehensive and self-labelling, per the product
 * promise: a cover with the project name, report title, status, date, the
 * standards in play and every test type included; then, per analysis, its test
 * type + governing standard + module version, the headline results, the declared
 * parameters, the assumptions, the FULL worked calculation (every step, its
 * substitution and its citation), the figures (rasterized to PNG so Word renders
 * them), the engine self-checks and the provenance (module + SHA-256 note).
 *
 * Figures arrive already rasterized to PNG data-URLs (see `svgToPngDataUrl`) —
 * this module is pure string assembly plus two tiny browser-only delivery
 * helpers, so it has no dependency on the DOM at build time.
 */
import type { WorkedExample } from "@/lib/compute/types";
import { MODULE_NAMES } from "@/lib/compute/result-meta";
import { latexToHtml } from "@/lib/compute/sci-format";

export type ReportDocMeta = {
  reportTitle: string;
  projectName: string;
  /** UI-facing status word, e.g. "Draft" | "Final". */
  statusLabel: string;
  /** ISO timestamp the document was generated at. */
  generatedISO: string;
  standards: string[];
  /** Friendly test-type names included, de-duplicated (for the cover). */
  testTypes: string[];
};

export type ReportDocFigure = { title: string; dataUrl: string };

export type ReportDocSection = {
  /** Section heading — the analysis label (defaults to its test type). */
  label: string;
  example: WorkedExample;
  /** Figures for this analysis, already rasterized to PNG data-URLs, in order. */
  figures: ReportDocFigure[];
};

// ── palette (concrete colors — Word does not resolve CSS custom properties) ──
const INK = "#0f172a";
const MUTED = "#475569";
const FAINT = "#94a3b8";
const ACCENT = "#0f766e"; // teal-700 — OmniCiv's verified accent, print-safe
const DANGER = "#b91c1c";
const BORDER = "#e2e8f0";
const ZEBRA = "#f8fafc";
const HEAD_BG = "#f1f5f9";

const esc = (v: unknown): string =>
  String(v ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

function fmtDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return esc(iso);
  return d.toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" });
}

const testTypeOf = (ex: WorkedExample): string =>
  MODULE_NAMES[ex.provenance.moduleKey] ?? ex.provenance.moduleKey;

function statusOf(ex: WorkedExample): { label: string; ok: boolean } {
  if (ex.status === "ok") return { label: "Verified", ok: true };
  if (ex.status === "anomaly") return { label: "Anomaly", ok: false };
  return { label: "Validation error", ok: false };
}

/** Value + unit, spacing the degree sign tight and every other unit with a gap.
 *  The unit is typeset through latexToHtml so exponents like "s·m^{-1/3}" render
 *  as a real superscript (s·m⁻¹ᐟ³), not raw braces; plain units pass through. */
function valUnit(value: unknown, unit?: string | null): string {
  const raw = unit ? (unit === "deg" ? "°" : unit) : "";
  const u = raw ? latexToHtml(raw) : "";
  if (value == null || value === "") return u;
  const tail = u ? (raw === "°" ? u : ` ${u}`) : "";
  return `${esc(value)}${tail}`;
}

// ── section renderers ───────────────────────────────────────────────────────

function resultsTable(ex: WorkedExample): string {
  if (!ex.results.length) return "";
  const rows = ex.results
    .map(
      (r) => `<tr>
        <td class="sym">${latexToHtml(r.symbol)}</td>
        <td>${esc(r.label)}</td>
        <td class="num">${valUnit(r.value, r.unit)}</td>
      </tr>`,
    )
    .join("");
  return `<h3>Results</h3>
    <table class="grid">
      <thead><tr><th style="width:22%">Symbol</th><th>Quantity</th><th style="width:30%">Value</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>`;
}

function parametersTable(ex: WorkedExample): string {
  const params = ex.parameters ?? [];
  if (!params.length) return "";
  const rows = params
    .map(
      (p) => `<tr>
        <td class="sym">${latexToHtml(p.symbol)}</td>
        <td>${esc(p.name)}</td>
        <td class="num">${valUnit(p.value, p.unit)}</td>
        <td><span class="role role-${p.role === "given" ? "given" : "derived"}">${esc(p.role)}</span></td>
        <td class="note">${esc(p.note ?? "")}</td>
      </tr>`,
    )
    .join("");
  return `<h3>Parameters &amp; nomenclature</h3>
    <table class="grid">
      <thead><tr><th style="width:16%">Symbol</th><th>Name</th><th style="width:20%">Value</th><th style="width:14%">Role</th><th>Note</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>`;
}

function assumptionsList(ex: WorkedExample): string {
  if (!ex.assumptions.length) return "";
  const items = ex.assumptions.map((a) => `<li>${esc(a)}</li>`).join("");
  return `<h3>Assumptions</h3><ul class="assump">${items}</ul>`;
}

function stepsTable(ex: WorkedExample): string {
  if (!ex.steps.length) return "";
  const rows = ex.steps
    .map((s, i) => {
      // The symbolic expression is LaTeX-ish → typeset it; the substituted line
      // is already plain Unicode, so it only needs HTML-escaping.
      const exprHtml = s.expression ? `<div>${latexToHtml(s.expression)}</div>` : "";
      const subHtml = s.substituted ? `<div>${esc(s.substituted)}</div>` : "";
      const working = exprHtml + subHtml;
      const cite = s.citation ? `<div class="cite">${esc(s.citation)}</div>` : "";
      const note = s.note ? `<div class="cite">${esc(s.note)}</div>` : "";
      return `<tr>
        <td class="num idx">${i + 1}</td>
        <td>${esc(s.label)}${cite}${note}</td>
        <td class="mono">${working || "&mdash;"}</td>
        <td class="num mono">${s.value != null ? valUnit(s.value, s.unit) : ""}</td>
      </tr>`;
    })
    .join("");
  return `<h3>Worked calculation</h3>
    <table class="grid steps">
      <thead><tr><th style="width:6%">#</th><th style="width:34%">Step</th><th>Working</th><th style="width:20%">Result</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>`;
}

function figuresBlock(section: ReportDocSection, sectionIndex: number): string {
  if (!section.figures.length) return "";
  const figs = section.figures
    .map(
      (f, j) => `<figure class="fig">
        <img src="${f.dataUrl}" alt="${esc(f.title)}" />
        <figcaption>Figure ${sectionIndex}.${j + 1} — ${esc(f.title)}</figcaption>
      </figure>`,
    )
    .join("");
  return `<h3>Figures</h3>${figs}`;
}

function checksBlock(ex: WorkedExample): string {
  if (!ex.checks.length) return "";
  const items = ex.checks
    .map(
      (c) =>
        `<li><span class="mark ${c.passed ? "pass" : "fail"}">${c.passed ? "✓" : "✕"}</span> ${esc(c.detail)}</li>`,
    )
    .join("");
  return `<h3>Engine self-checks</h3><ul class="checks">${items}</ul>`;
}

function sectionHtml(section: ReportDocSection, index: number): string {
  const ex = section.example;
  const st = statusOf(ex);
  const tags = [
    `Test: <strong>${esc(testTypeOf(ex))}</strong>`,
    `Standard: ${esc(ex.provenance.standard)}`,
    `Module: ${esc(ex.provenance.moduleKey)} v${esc(ex.provenance.moduleVersion)}`,
    `<span class="stat ${st.ok ? "ok" : "bad"}">${esc(st.label)}</span>`,
  ].join(" &nbsp;·&nbsp; ");
  return `<section class="analysis${index > 1 ? " break" : ""}">
    <h2>${index}. ${esc(section.label)}</h2>
    <p class="tags">${tags}</p>
    ${ex.summary ? `<p class="summary">${esc(ex.summary)}</p>` : ""}
    ${resultsTable(ex)}
    ${parametersTable(ex)}
    ${assumptionsList(ex)}
    ${stepsTable(ex)}
    ${figuresBlock(section, index)}
    ${checksBlock(ex)}
    <p class="prov">${esc(ex.provenance.moduleKey)} v${esc(ex.provenance.moduleVersion)} &nbsp;·&nbsp; ${esc(ex.provenance.standard)} &nbsp;·&nbsp; Inputs SHA-256 hashed · reproducible</p>
  </section>`;
}

function coverHtml(meta: ReportDocMeta, sectionCount: number): string {
  const row = (k: string, v: string) =>
    v ? `<tr><th>${esc(k)}</th><td>${v}</td></tr>` : "";
  const standards = meta.standards.length
    ? meta.standards.map((s) => `<span class="pill">${esc(s)}</span>`).join(" ")
    : `<span class="faint">—</span>`;
  const tests = meta.testTypes.length
    ? meta.testTypes.map((t) => esc(t)).join(", ")
    : `<span class="faint">—</span>`;
  return `<header class="cover">
    <div class="brand">OmniCiv<span>Verified engineering</span></div>
    <h1>${esc(meta.reportTitle)}</h1>
    <table class="meta">
      ${row("Project", esc(meta.projectName))}
      ${row("Status", `<span class="stat ${meta.statusLabel === "Final" ? "ok" : "draft"}">${esc(meta.statusLabel)}</span>`)}
      ${row("Generated", fmtDate(meta.generatedISO))}
      ${row("Sections", `${sectionCount} ${sectionCount === 1 ? "analysis" : "analyses"}`)}
      ${row("Standards", standards)}
      ${row("Tests included", tests)}
    </table>
  </header>`;
}

function contentsHtml(sections: ReportDocSection[]): string {
  if (sections.length < 2) return "";
  const items = sections
    .map(
      (s, i) =>
        `<li><span class="c-idx">${i + 1}.</span> ${esc(s.label)} <span class="c-type">${esc(testTypeOf(s.example))}</span></li>`,
    )
    .join("");
  return `<nav class="contents"><h2>Contents</h2><ol>${items}</ol></nav>`;
}

const STYLES = `
  * { box-sizing: border-box; }
  body { margin: 0; color: ${INK}; background: #fff;
    font-family: Georgia, "Times New Roman", serif; font-size: 11pt; line-height: 1.5; }
  .page { max-width: 820px; margin: 0 auto; padding: 28px 34px 48px; }
  h1 { font-size: 26pt; margin: 6px 0 18px; letter-spacing: -0.01em; }
  h2 { font-size: 15pt; margin: 0 0 6px; color: ${INK};
    font-family: "Segoe UI", Arial, sans-serif; }
  h3 { font-size: 10.5pt; text-transform: uppercase; letter-spacing: 0.06em;
    color: ${ACCENT}; margin: 18px 0 7px; font-family: "Segoe UI", Arial, sans-serif; }
  p { margin: 7px 0; }
  .faint { color: ${FAINT}; }
  .mono { font-family: "JetBrains Mono", Consolas, "Courier New", monospace; font-size: 9.5pt; }

  .cover { border-bottom: 3px solid ${ACCENT}; padding-bottom: 16px; margin-bottom: 8px; }
  .brand { font-family: "Segoe UI", Arial, sans-serif; font-weight: 700; font-size: 13pt;
    color: ${ACCENT}; letter-spacing: -0.01em; }
  .brand span { color: ${FAINT}; font-weight: 400; font-size: 9pt; margin-left: 8px;
    letter-spacing: 0.04em; text-transform: uppercase; }
  table.meta { border-collapse: collapse; width: 100%; margin-top: 6px;
    font-family: "Segoe UI", Arial, sans-serif; font-size: 10pt; }
  table.meta th { text-align: left; color: ${MUTED}; font-weight: 600; width: 150px;
    padding: 5px 12px 5px 0; vertical-align: top; white-space: nowrap; }
  table.meta td { padding: 5px 0; vertical-align: top; }
  .pill { display: inline-block; border: 1px solid ${BORDER}; border-radius: 999px;
    padding: 1px 9px; margin: 0 2px 2px 0; font-size: 9pt; color: ${MUTED}; background: ${ZEBRA}; }

  .contents { margin: 14px 0 4px; }
  .contents h2 { font-size: 12pt; }
  .contents ol { list-style: none; margin: 6px 0; padding: 0;
    font-family: "Segoe UI", Arial, sans-serif; font-size: 10pt; }
  .contents li { padding: 3px 0; border-bottom: 1px dotted ${BORDER}; }
  .c-idx { color: ${ACCENT}; font-weight: 600; margin-right: 6px; }
  .c-type { color: ${FAINT}; font-size: 9pt; }

  .analysis { margin-top: 22px; }
  .analysis.break { page-break-before: always; }
  .tags { font-family: "Segoe UI", Arial, sans-serif; font-size: 9.5pt; color: ${MUTED};
    margin: 2px 0 10px; }
  .summary { font-style: italic; color: ${MUTED}; }
  .stat { display: inline-block; border-radius: 4px; padding: 1px 7px; font-size: 8.5pt;
    font-weight: 600; font-family: "Segoe UI", Arial, sans-serif; }
  .stat.ok { background: #ccfbf1; color: #0f766e; }
  .stat.bad { background: #fee2e2; color: ${DANGER}; }
  .stat.draft { background: #fef3c7; color: #92400e; }

  table.grid { border-collapse: collapse; width: 100%; margin: 4px 0 8px;
    font-family: "Segoe UI", Arial, sans-serif; font-size: 9.5pt; page-break-inside: auto; }
  table.grid th { background: ${HEAD_BG}; color: ${MUTED}; text-align: left; font-weight: 600;
    padding: 6px 9px; border: 1px solid ${BORDER}; }
  table.grid td { padding: 6px 9px; border: 1px solid ${BORDER}; vertical-align: top; }
  table.grid tbody tr:nth-child(even) { background: ${ZEBRA}; }
  table.grid .num { text-align: right; white-space: nowrap; }
  table.grid .sym { font-family: "JetBrains Mono", Consolas, monospace; color: ${ACCENT}; white-space: nowrap; }
  table.grid .idx { color: ${FAINT}; }
  table.grid .note { color: ${MUTED}; font-size: 9pt; }
  .steps tr { page-break-inside: avoid; }
  .cite { color: ${FAINT}; font-size: 8.5pt; margin-top: 2px; }
  .role { border-radius: 4px; padding: 1px 6px; font-size: 8.5pt; font-weight: 600; }
  .role-given { background: #e0f2fe; color: #075985; }
  .role-derived { background: #ede9fe; color: #5b21b6; }

  ul.assump, ul.checks { margin: 6px 0; padding-left: 18px;
    font-family: "Segoe UI", Arial, sans-serif; font-size: 9.5pt; }
  ul.checks { list-style: none; padding-left: 0; }
  ul.checks li { padding: 2px 0; }
  .mark { display: inline-block; width: 15px; font-weight: 700; }
  .mark.pass { color: ${ACCENT}; }
  .mark.fail { color: ${DANGER}; }

  figure.fig { margin: 10px 0 14px; padding: 10px; border: 1px solid ${BORDER};
    border-radius: 6px; background: #fff; page-break-inside: avoid; text-align: center; }
  figure.fig img { max-width: 100%; height: auto; }
  figure.fig figcaption { margin-top: 7px; font-family: "Segoe UI", Arial, sans-serif;
    font-size: 8.5pt; color: ${MUTED}; }

  .prov { margin-top: 12px; padding-top: 8px; border-top: 1px solid ${BORDER};
    font-family: "JetBrains Mono", Consolas, monospace; font-size: 8pt; color: ${FAINT}; }
  .doc-foot { margin-top: 26px; padding-top: 10px; border-top: 1px solid ${BORDER};
    font-family: "Segoe UI", Arial, sans-serif; font-size: 8.5pt; color: ${FAINT}; text-align: center; }
`;

const PRINT_SCRIPT = `
  (function(){
    function go(){ try { window.focus(); window.print(); } catch (e) {} }
    var imgs = Array.prototype.slice.call(document.images || []);
    var pending = imgs.filter(function(i){ return !i.complete; });
    if (!pending.length) { setTimeout(go, 200); return; }
    var n = pending.length;
    function tick(){ if (--n <= 0) setTimeout(go, 200); }
    pending.forEach(function(i){ i.addEventListener('load', tick); i.addEventListener('error', tick); });
  })();
`;

/**
 * Assemble the full, self-contained HTML document. Identical body for both
 * formats; `forWord` adds the Office namespaces + print view Word wants and
 * omits the auto-print script (Word ignores scripts, but there's no reason to
 * ship it). The PDF path injects the script so the print dialog opens once the
 * embedded figures have decoded.
 */
export function buildReportHtml(
  meta: ReportDocMeta,
  sections: ReportDocSection[],
  opts: { forWord?: boolean } = {},
): string {
  const forWord = opts.forWord ?? false;
  const body = `<div class="page">
    ${coverHtml(meta, sections.length)}
    ${contentsHtml(sections)}
    ${sections.map((s, i) => sectionHtml(s, i + 1)).join("")}
    <p class="doc-foot">Generated by OmniCiv on ${fmtDate(meta.generatedISO)} · Every value is derived by the verifiable compute engine and cross-checkable from the worked steps above.</p>
  </div>`;

  const htmlOpen = forWord
    ? `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">`
    : `<html lang="en">`;
  const wordHead = forWord
    ? `<!--[if gte mso 9]><xml><w:WordDocument><w:View>Print</w:View><w:Zoom>100</w:Zoom></w:WordDocument></xml><![endif]-->`
    : "";
  const printScript = forWord ? "" : `<script>${PRINT_SCRIPT}</script>`;

  return `<!DOCTYPE html>
${htmlOpen}
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${esc(meta.reportTitle)} — ${esc(meta.projectName)}</title>
  ${wordHead}
  <style>
    @page { size: A4; margin: 16mm 14mm; }
    ${STYLES}
  </style>
</head>
<body>
  ${body}
  ${printScript}
</body>
</html>`;
}

// ── delivery (browser-only) ─────────────────────────────────────────────────

/**
 * Open the report in a new window and trigger the print dialog (→ "Save as
 * PDF"). Returns false if the popup was blocked, so the caller can tell the
 * user to allow popups. The auto-print script embedded in the HTML waits for
 * the figure images to decode before printing.
 */
export function openPrintWindow(html: string): boolean {
  const w = window.open("", "_blank");
  if (!w) return false;
  w.document.open();
  w.document.write(html);
  w.document.close();
  return true;
}

/** Download the report as a Word `.doc` (HTML with an msword MIME type — opens
 *  natively in Word, LibreOffice and Google Docs). */
export function downloadWordDoc(html: string, filename: string): void {
  // A BOM helps Word detect UTF-8 so σ, φ, ° and · survive.
  const blob = new Blob(["﻿", html], { type: "application/msword" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename.toLowerCase().endsWith(".doc") ? filename : `${filename}.doc`;
  a.style.display = "none";
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 2000);
}
