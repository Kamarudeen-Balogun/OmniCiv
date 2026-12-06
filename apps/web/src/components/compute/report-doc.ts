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
import { calculationSources, sourceNumber } from "@/lib/compute/citations";
import { MODULE_NAMES } from "@/lib/compute/result-meta";
import { latexToHtml } from "@/lib/compute/sci-format";
import { formatMoney, formatQty, type BoqResolved } from "@/lib/compute/boq";
import { displayQuantity, type UnitPreferences } from "@/lib/units";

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
  /**
   * The recorded sign-off for this report (Formal template only). Each slot
   * names the person who did the step and when — taken from the report row
   * (created/reviewed/approved by + timestamps), never invented. A null slot
   * means the step hasn't happened yet and renders as "not yet …", not as a
   * blank line pretending a signature exists.
   */
  signOff?: ReportSignOff;
};

/** One recorded sign-off step: who did it, and when (ISO, null when the
 *  migration that added the timestamp hasn't been applied yet — the audit
 *  log still carries the exact time). */
export type SignOffEntry = { name: string; dateISO: string | null };

export type ReportSignOff = {
  prepared: SignOffEntry | null;
  /**
   * First reviewer (earliest) — kept so every existing reader (card,
   * export, PDF) keeps working. The full list is `reviewers` below.
   */
  reviewed: SignOffEntry | null;
  /**
   * EVERY reviewer, earliest first. Reviews accumulate: a second review
   * appends to this list, it never replaces the first entry (R1,
   * 2026-12-05 — reports.reviewed_by held one id, so each review erased
   * the last). Empty when nobody has reviewed yet.
   */
  reviewers: SignOffEntry[];
  approved: SignOffEntry | null;
};

export type ReportDocFigure = { title: string; dataUrl: string };

/**
 * A section as the exporters receive it — one verified analysis snapshot, or
 * the report's resolved bill of quantities. The Word/HTML builder and the
 * branded PDF both dispatch on the shape, so a bill exports with the same
 * fidelity as an analysis section.
 */
export type ReportExportSection =
  | { label: string; example: WorkedExample }
  | { label: string; boq: BoqResolved };

export type ReportDocSection = ReportAnalysisSection | { label: string; boq: BoqResolved };

/** One verified analysis section, with its figures already rasterized. */
export type ReportAnalysisSection = {
  /** Section heading — the analysis label (defaults to its test type). */
  label: string;
  example: WorkedExample;
  /** Figures for this analysis, already rasterized to PNG data-URLs, in order. */
  figures: ReportDocFigure[];
};

/**
 * Workspace-level report branding. Every field is optional — a report with no
 * branding falls back to OmniCiv's own name, tagline and teal accent, so the
 * document is always complete. `logoDataUrl` MUST be a self-contained data: URL
 * (never a remote href) so the exported doc opens offline in Word, exactly like
 * the rasterized figures.
 */
export type ReportBranding = {
  orgName?: string;
  tagline?: string;
  /** CSS hex accent (#rgb or #rrggbb); anything else falls back to teal. */
  accent?: string;
  logoDataUrl?: string;
};

/** Presentation template — changes layout/spacing ONLY, never the numbers. */
export type ReportTemplateKey = "standard" | "formal" | "compact";

export const REPORT_TEMPLATES: { key: ReportTemplateKey; label: string; blurb: string }[] = [
  { key: "standard", label: "Standard", blurb: "Cover, contents, one analysis per page." },
  { key: "formal", label: "Formal", blurb: "Adds a contents list and the Prepared / Reviewed / Approved sign-off record." },
  { key: "compact", label: "Compact", blurb: "Tighter spacing, no forced page break between analyses." },
];

// ── palette (concrete colors — Word does not resolve CSS custom properties) ──
const INK = "#0f172a";
const MUTED = "#475569";
const FAINT = "#94a3b8";
const ACCENT = "#0f766e"; // teal-700 — OmniCiv's verified accent, print-safe
const DANGER = "#b91c1c";
const INFO = "#2563eb"; // blue-600 — design-advice notes, print-safe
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

/** Accept only a real CSS hex color; anything else (empty, named, url(), an
 *  injection attempt) falls back to the teal accent. This runs before the value
 *  is interpolated into a <style> block, so it doubles as a CSS-injection guard. */
export function normalizeAccent(accent?: string | null): string {
  if (typeof accent === "string") {
    const v = accent.trim();
    if (/^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(v)) return v;
  }
  return ACCENT;
}

/** Coerce a stored/user template key to a known one (default: standard). */
export function normalizeTemplateKey(k?: string | null): ReportTemplateKey {
  return k === "formal" || k === "compact" ? k : "standard";
}

/** Render the branding logo only when it's a self-contained data:image URL —
 *  never a remote href (keeps the doc offline-complete) and never something that
 *  could break out of the src="" attribute. Returns "" otherwise. */
function logoImg(branding: ReportBranding, orgName: string): string {
  const url = branding.logoDataUrl;
  if (typeof url !== "string") return "";
  if (!url.startsWith("data:image/") || url.includes('"') || url.includes("<")) return "";
  return `<img class="brand-logo" src="${url}" alt="${esc(orgName)} logo" />`;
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

/**
 * Headline results. Re-expressed in the viewer's units when preferences are
 * passed (display only — the worked calculation table below keeps the engine's
 * units, and the note under the table says so whenever anything converted).
 * Parameters, steps and figures are the engine's record and never convert.
 */
function resultsTable(ex: WorkedExample, prefs?: UnitPreferences | null): string {
  if (!ex.results.length) return "";
  const shown = ex.results.map((r) => ({ ...r, display: displayQuantity(r.value, r.unit, prefs ?? null) }));
  const anyConverted = shown.some((r) => r.display.converted);
  const rows = shown
    .map(
      (r) => `<tr>
        <td class="sym">${latexToHtml(r.symbol)}</td>
        <td>${esc(r.label)}</td>
        <td class="num">${valUnit(r.display.value, r.display.unit)}</td>
      </tr>`,
    )
    .join("");
  return `<h3>Results</h3>
    <table class="grid">
      <thead><tr><th style="width:22%">Symbol</th><th>Quantity</th><th style="width:30%">Value</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>${anyConverted ? `<p style="font-size:11px;color:#666;margin:4px 0 0">Results shown in your preferred units — the worked calculation below keeps the engine&apos;s units.</p>` : ""}`;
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

function stepsTable(ex: WorkedExample, sources: string[], sectionIndex: number): string {
  if (!ex.steps.length) return "";
  const rows = ex.steps
    .map((s, i) => {
      // The symbolic expression is LaTeX-ish → typeset it; the substituted line
      // is already plain Unicode, so it only needs HTML-escaping.
      const exprHtml = s.expression ? `<div>${latexToHtml(s.expression)}</div>` : "";
      const subHtml = s.substituted ? `<div>${esc(s.substituted)}</div>` : "";
      const working = exprHtml + subHtml;
      const reference = sourceNumber(sources, s.citation);
      const cite = reference ? `<div class="cite"><a href="#analysis-${sectionIndex}-ref-${reference}">Ref. ${reference}</a></div>` : "";
      const note = s.note
        ? s.advisory
          ? `<div class="advisory-note"><strong>Design advice:</strong> ${esc(s.note)}</div>`
          : `<div class="cite">${esc(s.note)}</div>`
        : "";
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

function figuresBlock(section: ReportAnalysisSection, sectionIndex: number): string {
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
        // Advisory checks (e.g. a slope below its design target but above
        // FS = 1) are design notes, not failures — "ⓘ" in blue, never "✕" in red.
        `<li><span class="mark ${c.passed ? "pass" : c.level === "advisory" ? "advisory" : "fail"}">${c.passed ? "✓" : c.level === "advisory" ? "ⓘ" : "✕"}</span> ${esc(c.detail)}</li>`,
    )
    .join("");
  return `<h3>Engine self-checks</h3><ul class="checks">${items}</ul>`;
}

/**
 * The bill of quantities as a document section: the same table the screen
 * shows — description, quantity (live engine value), rate, amount — with the
 * total, and the same honesty notes (a moved quantity shows its old value,
 * a frozen one says so, a cheaper option names its variant and its saving).
 * Amounts are quantity × rate and the total is the sum of the lines, computed
 * here from the resolved bill, never copied from a stored total.
 */
function boqSectionHtml(boq: BoqResolved, label: string, index: number): string {
  const { currency, lines, total } = boq;
  const rows = lines
    .map((line, i) => {
      const unit = line.currentUnit ?? line.quantityUnit;
      const qty = line.currentValue ?? line.quantityValue;
      const notes: string[] = [];
      if (line.currentValue === null) {
        notes.push("Source analysis deleted — quantity frozen at the last saved value.");
      } else if (line.changed) {
        notes.push(
          `Quantity was ${formatQty(line.quantityValue, line.quantityUnit)} — the source analysis was re-run.`,
        );
      }
      if (line.cheaper) {
        notes.push(
          `Cheaper option: ${line.cheaper.variantLabel} — ${formatQty(line.cheaper.quantityValue, line.cheaper.quantityUnit)}, saves ${formatMoney(line.cheaper.saving, currency)} at this rate. The variant passed all engine checks.`,
        );
      }
      // The description defaults to the result's own label, and
      // quantityLabel IS that label — print it only when it adds
      // information, or the export reads the same words twice.
      const sub = [
        line.quantityLabel !== line.description ? line.quantityLabel : null,
        notes.length ? notes.join(" ") : null,
      ]
        .filter((p): p is string => p !== null)
        .join(" — ");
      return `<tr>
        <td>${i + 1}</td>
        <td>${esc(line.description)}${sub ? `<br><span class="faint">${esc(sub)}</span>` : ""}</td>
        <td class="num">${esc(formatQty(qty, unit))}</td>
        <td class="num">${esc(formatMoney(line.rate, currency))}${unit ? ` / ${esc(unit)}` : ""}</td>
        <td class="num"><strong>${esc(formatMoney(line.amount, currency))}</strong></td>
      </tr>`;
    })
    .join("");
  return `<section class="analysis${index > 1 ? " break" : ""}">
    <h2>${index}. ${esc(label)}</h2>
    <p class="tags">Bill of quantities &nbsp;·&nbsp; ${esc(currency)} &nbsp;·&nbsp; ${lines.length} ${lines.length === 1 ? "line" : "lines"}</p>
    ${
      lines.length
        ? `<table class="results">
      <thead><tr><th>#</th><th>Description</th><th>Quantity</th><th>Rate</th><th>Amount</th></tr></thead>
      <tbody>${rows}</tbody>
      <tfoot><tr><td></td><td><strong>Total</strong></td><td></td><td></td><td class="num"><strong>${esc(formatMoney(total, currency))}</strong></td></tr></tfoot>
    </table>`
        : `<p class="summary">No lines yet.</p>`
    }
    <p class="prov">Every amount is quantity × rate, re-derived from the engine values above; the total is the sum of the lines. Quantities come from the saved analyses — rates are entered by the author, and there is no price database behind this bill.</p>
  </section>`;
}

function sectionHtml(section: ReportDocSection, index: number, prefs?: UnitPreferences | null): string {
  if ("boq" in section) return boqSectionHtml(section.boq, section.label, index);
  const ex = section.example;
  const sources = calculationSources(ex.steps, ex.provenance.standard);
  const st = statusOf(ex);
  const tags = [
    `Test: <strong>${esc(testTypeOf(ex))}</strong>`,
    `Module: ${esc(ex.provenance.moduleKey)} v${esc(ex.provenance.moduleVersion)}`,
    `<span class="stat ${st.ok ? "ok" : "bad"}">${esc(st.label)}</span>`,
  ].join(" &nbsp;·&nbsp; ");
  return `<section class="analysis${index > 1 ? " break" : ""}">
    <h2>${index}. ${esc(section.label)}</h2>
    <p class="tags">${tags}</p>
    ${ex.summary ? `<p class="summary">${esc(ex.summary)}</p>` : ""}
    ${resultsTable(ex, prefs)}
    ${parametersTable(ex)}
    ${assumptionsList(ex)}
    ${sources.length ? `<div class="references"><strong>References</strong>${sources.map((source, i) => `<p id="analysis-${index}-ref-${i + 1}" class="cite">[${i + 1}] ${esc(source)}</p>`).join("")}</div>` : ""}
    ${stepsTable(ex, sources, index)}
    ${figuresBlock(section, index)}
    ${checksBlock(ex)}
    <p class="prov">${esc(ex.provenance.moduleKey)} v${esc(ex.provenance.moduleVersion)} &nbsp;·&nbsp; Inputs SHA-256 hashed · reproducible</p>
  </section>`;
}

function coverHtml(
  meta: ReportDocMeta,
  sectionCount: number,
  branding: ReportBranding,
): string {
  const orgName = branding.orgName?.trim() || "OmniCiv";
  const tagline = branding.tagline?.trim() || "Verified engineering";
  const logo = logoImg(branding, orgName);
  const row = (k: string, v: string) =>
    v ? `<tr><th>${esc(k)}</th><td>${v}</td></tr>` : "";
  const standards = meta.standards.length
    ? meta.standards.map((s) => `<span class="pill">${esc(s)}</span>`).join(" ")
    : ""; // empty → row() omits the line entirely (no bare "Standards —")
  const tests = meta.testTypes.length
    ? meta.testTypes.map((t) => esc(t)).join(", ")
    : `<span class="faint">—</span>`;
  return `<header class="cover">
    <div class="brand-row">
      ${logo}
      <div class="brand">${esc(orgName)}<span>${esc(tagline)}</span></div>
    </div>
    <h1>${esc(meta.reportTitle)}</h1>
    <table class="meta">
      ${row("Project", esc(meta.projectName))}
      ${row("Status", `<span class="stat ${meta.statusLabel === "Final" ? "ok" : "draft"}">${esc(meta.statusLabel)}</span>`)}
      ${row("Generated", fmtDate(meta.generatedISO))}
      ${row("Sections", `${sectionCount} ${sectionCount === 1 ? "section" : "sections"}`)}
      ${row("Standards", standards)}
      ${row("Tests included", tests)}
    </table>
  </header>`;
}

/**
 * The Prepared / Reviewed / Approved sign-off record — Formal template only.
 * Each slot shows the person who did the step and the date, taken from the
 * report's recorded sign-off. A step that hasn't happened yet renders as
 * "not yet …" — never a blank line, and never a fabricated name. There is no
 * wet-signature row: in OmniCiv the signature IS the record — every step is
 * written to the audit trail with who did it and when, which the footnote
 * says plainly.
 */
function signOffHtml(templateKey: ReportTemplateKey, signOff?: ReportSignOff): string {
  if (templateKey !== "formal") return "";
  const nameCell = (entry: SignOffEntry | null | undefined) =>
    entry ? `<td><strong>${esc(entry.name)}</strong></td>` : `<td><span class="faint">—</span></td>`;
  const dateCell = (entry: SignOffEntry | null | undefined, pending: string) =>
    entry
      ? `<td>${entry.dateISO ? fmtDate(entry.dateISO) : `<span class="faint">date not recorded</span>`}</td>`
      : `<td><span class="faint">${esc(pending)}</span></td>`;
  // Reviewed by lists EVERY reviewer (R1) — one line per reviewer, earliest
  // first; a report with no review yet reads "No review recorded" — a state,
  // not a pending action (polish P4, 2026-12-06: "Not yet reviewed" read odd
  // on a Final report approved without a review step).
  const reviewers = signOff?.reviewers?.length
    ? signOff.reviewers
    : signOff?.reviewed
      ? [signOff.reviewed]
      : [];
  const reviewedNameCell =
    reviewers.length > 0
      ? `<td>${reviewers.map((r) => `<strong>${esc(r.name)}</strong>`).join("<br>")}</td>`
      : `<td><span class="faint">—</span></td>`;
  const reviewedDateCell =
    reviewers.length > 0
      ? `<td>${reviewers
          .map((r) => (r.dateISO ? fmtDate(r.dateISO) : `<span class="faint">date not recorded</span>`))
          .join("<br>")}</td>`
      : `<td><span class="faint">No review recorded</span></td>`;
  return `<section class="sign-off">
    <h2>Approval</h2>
    <table class="sign">
      <thead><tr><th></th><th>Prepared by</th><th>Reviewed by</th><th>Approved by</th></tr></thead>
      <tbody>
        <tr><th>Name</th>${nameCell(signOff?.prepared)}${reviewedNameCell}${nameCell(signOff?.approved)}</tr>
        <tr><th>Date</th>${dateCell(signOff?.prepared, "—")}${reviewedDateCell}${dateCell(signOff?.approved, "Not yet approved")}</tr>
      </tbody>
    </table>
    <p class="sign-note">Sign-off is recorded in the OmniCiv audit trail — each entry names the person and the time it was made. A signature here means the results above were independently checked against the cited standards.</p>
  </section>`;
}

function contentsHtml(sections: ReportDocSection[], templateKey: ReportTemplateKey): string {
  // Standard/Compact show a contents list only when it earns its space (≥2
  // sections); Formal always includes one, even for a single-analysis report.
  const min = templateKey === "formal" ? 1 : 2;
  if (sections.length < min) return "";
  const items = sections
    .map((s, i) => {
      // A section added without a custom label defaults its label to the test
      // type, so showing both would print the same title twice. Show the test
      // type only when it adds information. A bill has no test type.
      const testType = "example" in s ? testTypeOf(s.example) : null;
      const type = testType && testType !== s.label ? ` <span class="c-type">${esc(testType)}</span>` : "";
      return `<li><span class="c-idx">${i + 1}.</span> ${esc(s.label)}${type}</li>`;
    })
    .join("");
  return `<nav class="contents"><h2>Contents</h2><ol>${items}</ol></nav>`;
}

/**
 * The document footer. Honest about the bill: analysis values are engine-
 * derived and cross-checkable; bill rates are author-entered, and every
 * amount is quantity × rate.
 */
function docFoot(
  orgName: string,
  generatedISO: string,
  sections: ReportDocSection[],
  extra = "",
): string {
  const hasBoq = sections.some((s) => "boq" in s);
  const rates = hasBoq
    ? " Bill-of-quantities rates are entered by the author; every amount is quantity × rate."
    : "";
  return `<p class="doc-foot">Generated by ${esc(orgName)} on ${fmtDate(generatedISO)}${extra} · Every value is derived by the verifiable compute engine and cross-checkable from the worked steps above.${rates}</p>`;
}

/**
 * Build the stylesheet for a chosen accent + template. The `accent` (a validated
 * hex) drives brand chrome only — cover rule, org name, section headings, symbol
 * column, contents index; the "Verified"/"✓" semantics keep their fixed green so
 * a verified result never changes meaning with a firm's color. `compact` tightens
 * spacing and drops the per-analysis page break; `formal` reuses the base layout
 * and simply gains the contents + sign-off blocks emitted elsewhere.
 */
function stylesFor(accent: string, templateKey: ReportTemplateKey): string {
  const compact = templateKey === "compact";
  const bodyFont = compact ? "10pt" : "11pt";
  const bodyLine = compact ? "1.42" : "1.5";
  const pagePad = compact ? "20px 30px 32px" : "28px 34px 48px";
  const analysisTop = compact ? "14px" : "22px";
  const breakRule = compact ? "auto" : "always";
  return `
  * { box-sizing: border-box; }
  body { margin: 0; color: ${INK}; background: #fff;
    font-family: Georgia, "Times New Roman", serif; font-size: ${bodyFont}; line-height: ${bodyLine}; }
  .page { max-width: 820px; margin: 0 auto; padding: ${pagePad}; }
  h1 { font-size: 26pt; margin: 6px 0 18px; letter-spacing: -0.01em; }
  h2 { font-size: 15pt; margin: 0 0 6px; color: ${INK};
    font-family: "Segoe UI", Arial, sans-serif; }
  h3 { font-size: 10.5pt; text-transform: uppercase; letter-spacing: 0.06em;
    color: ${accent}; margin: 18px 0 7px; font-family: "Segoe UI", Arial, sans-serif; }
  p { margin: 7px 0; }
  .faint { color: ${FAINT}; }
  .mono { font-family: "JetBrains Mono", Consolas, "Courier New", monospace; font-size: 9.5pt; }

  .cover { border-bottom: 3px solid ${accent}; padding-bottom: 16px; margin-bottom: 8px; }
  .brand-row { display: flex; align-items: center; gap: 14px; margin-bottom: 2px; }
  .brand-logo { max-height: 48px; max-width: 220px; width: auto; height: auto; }
  .brand { font-family: "Segoe UI", Arial, sans-serif; font-weight: 700; font-size: 13pt;
    color: ${accent}; letter-spacing: -0.01em; }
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
  .c-idx { color: ${accent}; font-weight: 600; margin-right: 6px; }
  .c-type { color: ${FAINT}; font-size: 9pt; }

  .analysis { margin-top: ${analysisTop}; }
  .analysis.break { page-break-before: ${breakRule}; }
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
  table.grid .sym { font-family: "JetBrains Mono", Consolas, monospace; color: ${accent}; white-space: nowrap; }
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
  .mark.advisory { color: ${INFO}; }
  .advisory-note { border-left: 3px solid ${INFO}; background: #eff6ff;
    padding: 6px 8px; margin-top: 4px; font-size: 9pt; color: ${INK}; }

  figure.fig { margin: 10px 0 14px; padding: 10px; border: 1px solid ${BORDER};
    border-radius: 6px; background: #fff; page-break-inside: avoid; text-align: center; }
  figure.fig img { max-width: 100%; height: auto; }
  figure.fig figcaption { margin-top: 7px; font-family: "Segoe UI", Arial, sans-serif;
    font-size: 8.5pt; color: ${MUTED}; }

  .sign-off { margin-top: 26px; page-break-inside: avoid; }
  .sign-off h2 { font-size: 13pt; }
  table.sign { border-collapse: collapse; width: 100%; margin-top: 8px;
    font-family: "Segoe UI", Arial, sans-serif; font-size: 9.5pt; }
  table.sign th { color: ${MUTED}; font-weight: 600; padding: 6px 10px;
    border: 1px solid ${BORDER}; background: ${HEAD_BG}; }
  table.sign thead th { text-align: center; }
  table.sign tbody th { text-align: left; width: 20%; white-space: nowrap; }
  table.sign td { border: 1px solid ${BORDER}; padding: 20px 10px 6px; }
  .sign-note { color: ${FAINT}; font-size: 8.5pt; margin-top: 6px;
    font-family: "Segoe UI", Arial, sans-serif; }

  .prov { margin-top: 12px; padding-top: 8px; border-top: 1px solid ${BORDER};
    font-family: "JetBrains Mono", Consolas, monospace; font-size: 8pt; color: ${FAINT}; }
  .doc-foot { margin-top: 26px; padding-top: 10px; border-top: 1px solid ${BORDER};
    font-family: "Segoe UI", Arial, sans-serif; font-size: 8.5pt; color: ${FAINT}; text-align: center; }
`;
}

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
  opts: {
    forWord?: boolean;
    branding?: ReportBranding;
    templateKey?: ReportTemplateKey;
    /** The viewer's unit preferences — headline results are re-expressed in
     *  them (display only); the worked calculation keeps the engine's units. */
    unitPreferences?: UnitPreferences | null;
  } = {},
): string {
  const forWord = opts.forWord ?? false;
  const branding = opts.branding ?? {};
  const templateKey = normalizeTemplateKey(opts.templateKey);
  const accent = normalizeAccent(branding.accent);
  const orgName = branding.orgName?.trim() || "OmniCiv";
  const pageMargin = templateKey === "compact" ? "12mm 12mm" : "16mm 14mm";
  const body = `<div class="page">
    ${coverHtml(meta, sections.length, branding)}
    ${contentsHtml(sections, templateKey)}
    ${sections.map((s, i) => sectionHtml(s, i + 1, opts.unitPreferences)).join("")}
    ${signOffHtml(templateKey, meta.signOff)}
    ${docFoot(orgName, meta.generatedISO, sections)}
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
    @page { size: A4; margin: ${pageMargin}; }
    ${stylesFor(accent, templateKey)}
  </style>
</head>
<body>
  ${body}
  ${printScript}
</body>
</html>`;
}

/**
 * Assemble ONE self-contained document from several reports — the batch export.
 * Each report keeps its own cover, contents and (Formal only) sign-off block, and
 * a hard page break separates one report from the next, so a reviewer opens a
 * single file that reads as an ordered pack. When two or more reports are
 * combined, a short title page up front lists what's inside.
 *
 * The pack draws its accent + brand from the one workspace branding and
 * normalizes body spacing to the Standard template for a consistent read across
 * reports; each report's own template still governs its contents list and whether
 * it carries a sign-off block. As everywhere in this module, the figures are
 * already rasterized and nothing here recomputes a value — batch export is
 * presentation only, identical in content to exporting each report on its own.
 */
export function buildBatchReportHtml(
  reports: {
    meta: ReportDocMeta;
    sections: ReportDocSection[];
    templateKey?: ReportTemplateKey;
  }[],
  opts: {
    forWord?: boolean;
    branding?: ReportBranding;
    batchTitle?: string;
    /** The viewer's unit preferences — headline results are re-expressed in
     *  them (display only); the worked calculation keeps the engine's units. */
    unitPreferences?: UnitPreferences | null;
  } = {},
): string {
  const forWord = opts.forWord ?? false;
  const branding = opts.branding ?? {};
  const accent = normalizeAccent(branding.accent);
  const orgName = branding.orgName?.trim() || "OmniCiv";
  const tagline = branding.tagline?.trim() || "Verified engineering";
  const generatedISO = reports[0]?.meta.generatedISO ?? "";
  const count = reports.length;
  const showTitlePage = count >= 2;
  const batchTitle = opts.batchTitle?.trim() || "Combined report pack";

  const titlePage = showTitlePage
    ? `<header class="cover batch-title">
        <div class="brand-row">
          ${logoImg(branding, orgName)}
          <div class="brand">${esc(orgName)}<span>${esc(tagline)}</span></div>
        </div>
        <h1>${esc(batchTitle)}</h1>
        <table class="meta">
          <tr><th>Generated</th><td>${fmtDate(generatedISO)}</td></tr>
          <tr><th>Reports</th><td>${count} reports</td></tr>
        </table>
        <nav class="contents"><h2>In this pack</h2><ol>${reports
          .map(
            (r, i) =>
              `<li><span class="c-idx">${i + 1}.</span> ${esc(r.meta.reportTitle)} <span class="c-type">${esc(r.meta.projectName)}</span></li>`,
          )
          .join("")}</ol></nav>
      </header>`
    : "";

  const blocks = reports
    .map((r, ri) => {
      const tpl = normalizeTemplateKey(r.templateKey);
      // Break before every report when a title page leads; otherwise the first
      // report opens on page 1 and each subsequent one starts a fresh page.
      const brk = showTitlePage || ri > 0;
      return `<section class="batch-report${brk ? " batch-break" : ""}">
        ${coverHtml(r.meta, r.sections.length, branding)}
        ${contentsHtml(r.sections, tpl)}
        ${r.sections.map((s, i) => sectionHtml(s, i + 1, opts.unitPreferences)).join("")}
        ${signOffHtml(tpl, r.meta.signOff)}
      </section>`;
    })
    .join("");

  const body = `<div class="page">
    ${titlePage}
    ${blocks}
    ${docFoot(orgName, generatedISO, reports.flatMap((r) => r.sections), ` · ${count} ${count === 1 ? "report" : "reports"}`)}
  </div>`;

  const htmlOpen = forWord
    ? `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">`
    : `<html lang="en">`;
  const wordHead = forWord
    ? `<!--[if gte mso 9]><xml><w:WordDocument><w:View>Print</w:View><w:Zoom>100</w:Zoom></w:WordDocument></xml><![endif]-->`
    : "";
  const printScript = forWord ? "" : `<script>${PRINT_SCRIPT}</script>`;
  const docTitle = showTitlePage
    ? `${batchTitle} — ${count} reports`
    : reports[0]?.meta.reportTitle ?? batchTitle;

  return `<!DOCTYPE html>
${htmlOpen}
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${esc(docTitle)}</title>
  ${wordHead}
  <style>
    @page { size: A4; margin: 16mm 14mm; }
    ${stylesFor(accent, "standard")}
    .batch-break { page-break-before: always; }
    .batch-title .contents { margin-top: 16px; }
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
