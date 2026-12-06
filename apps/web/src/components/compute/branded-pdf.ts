/**
 * branded-pdf — the branded report PDF, built with pdfme (MIT, JSON templates).
 *
 * This REPLACES the old print-view PDF ("open a print window, choose Save as
 * PDF"). The Word export is untouched and still comes from report-doc.ts;
 * certificates keep their own print-to-PDF path (certificate-doc.ts).
 *
 * What the PDF carries — cover page with the OmniCiv name, report title,
 * project + date; styled results tables; the full worked calculation; the
 * recorded sign-off block (Prepared / Reviewed / Approved with names + dates,
 * "not yet …" where a step hasn't happened); and a footer on every page with
 * the verification link. No branding assets are invented: the wordmark is the
 * site's own name (or the workspace branding the report already carries) and
 * the accent is the validated workspace accent, falling back to OmniCiv teal.
 *
 * Layout: one template page per logical page (cover, one per analysis, one
 * sign-off), laid out in millimetres on A4. pdfme's dynamic layout
 * (getDynamicTemplate, run inside generate()) measures the real text/table
 * heights and inserts page breaks where a table or paragraph overflows, so a
 * long worked calculation flows across pages with the table header repeated —
 * this module only has to order the blocks and estimate heights in the right
 * ballpark. Formulas are plain text (latexToText): pdfme text fields cannot
 * render KaTeX or <sub>/<sup> HTML, and the Unicode sub/superscripts read
 * correctly in the bundled Roboto font.
 *
 * Pure construction + one generate() call. The caller (ReportExport) owns the
 * figure rasterization and the download; this module takes the same
 * ReportDocMeta / ReportDocSection shapes buildReportHtml takes, so the PDF
 * and the Word document can never drift apart in content.
 */
import { generate } from "@pdfme/generator";
import { image, table, text } from "@pdfme/schemas";
import type { Schema, Template } from "@pdfme/common";
import { latexToText } from "@/lib/compute/sci-format";
import { formatMoney, formatQty, type BoqResolved } from "@/lib/compute/boq";
import { MODULE_NAMES } from "@/lib/compute/result-meta";
import { calculationSources } from "@/lib/compute/citations";
import { displayQuantity, type UnitPreferences } from "@/lib/units";
import {
  normalizeAccent,
  type ReportBranding,
  type ReportDocMeta,
  type ReportDocSection,
  type ReportSignOff,
  type ReportTemplateKey,
  type SignOffEntry,
} from "./report-doc";
import type { WorkedExample } from "@/lib/compute/types";

// ── page geometry (millimetres; A4 = 210 × 297) ─────────────────────────────
const PAGE_W = 210;
const PAGE_H = 297;
/** Content margins: left/right 15, top 14, bottom 16 (footer sits below). */
const MARGIN_X = 15;
const MARGIN_TOP = 14;
const MARGIN_BOTTOM = 16;
const CONTENT_W = PAGE_W - MARGIN_X * 2;
const FOOTER_Y = 286;

const INK = "#0f172a";
const MUTED = "#475569";
const FAINT = "#94a3b8";
const ZEBRA = "#f8fafc";
const BORDER = "#e2e8f0";
const WHITE = "#ffffff";

function fmtDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" });
}

/** Value + unit as plain text ("60 kN", "24.27°", "0.791 mm"). */
function valUnit(value: unknown, unit?: string | null): string {
  const raw = unit ? (unit === "deg" ? "°" : latexToText(unit)) : "";
  if (value == null || value === "") return raw;
  const tail = raw ? (raw === "°" ? raw : ` ${raw}`) : "";
  return `${String(value)}${tail}`;
}

/**
 * Rough text height in mm: average glyph ≈ 0.52 × font size. Deliberately
 * conservative (slightly over) — pdfme re-measures the real height and
 * reflows, so this only has to order the blocks and stay in the right range.
 */
function estimateTextHeight(text: string, fontSize: number, widthMm: number, lineHeight: number): number {
  const charW = fontSize * 0.52 * 0.3528; // pt → mm
  const perLine = Math.max(8, Math.floor(widthMm / charW));
  let lines = 0;
  for (const para of text.split("\n")) {
    lines += Math.max(1, Math.ceil(para.length / perLine));
  }
  return lines * fontSize * lineHeight * 0.3528;
}

type AnySchema = Record<string, unknown>;

/** One logical page under construction: schemas in flow order + their values. */
class PageBuilder {
  schemas: AnySchema[] = [];
  input: Record<string, string | string[][]> = {};
  private y = MARGIN_TOP;
  constructor(private prefix: string) {}

  private gap(mm: number): void {
    this.y += mm;
  }

  addText(
    name: string,
    text: string,
    opts: { fontSize: number; lineHeight?: number; color?: string; alignment?: string },
  ): void {
    if (text === "") return;
    const lineHeight = opts.lineHeight ?? 1.45;
    const height = Math.max(
      opts.fontSize * lineHeight * 0.3528 + 1,
      estimateTextHeight(text, opts.fontSize, CONTENT_W, lineHeight) + 1,
    );
    this.schemas.push({
      name: `${this.prefix}_${name}`,
      type: "text",
      position: { x: MARGIN_X, y: this.y },
      width: CONTENT_W,
      height,
      fontSize: opts.fontSize,
      lineHeight,
      alignment: opts.alignment ?? "left",
      verticalAlignment: "top",
      characterSpacing: 0,
      fontColor: opts.color ?? INK,
      backgroundColor: "",
    });
    this.input[`${this.prefix}_${name}`] = text;
    this.y += height + 2;
  }

  addHeading(name: string, text: string, accent: string, size = 12): void {
    this.gap(2);
    this.addText(name, text, { fontSize: size, lineHeight: 1.3, color: accent });
    this.gap(1);
  }

  addTable(
    name: string,
    head: string[],
    widths: number[],
    rows: string[][],
    opts: { accent: string; align?: Record<number, "left" | "center" | "right" | "justify">; fontSize?: number },
  ): void {
    const fontSize = opts.fontSize ?? 9.5;
    const headH = 8;
    const rowH = fontSize * 1.35 * 0.3528 + 3.5;
    const height = headH + Math.max(1, rows.length) * rowH + 2;
    const cell = (fontColor: string, backgroundColor: string): Record<string, unknown> => ({
      alignment: "left",
      verticalAlignment: "middle",
      fontSize,
      lineHeight: 1.35,
      characterSpacing: 0,
      fontColor,
      backgroundColor,
      borderColor: BORDER,
      borderWidth: { top: 0.25, right: 0.25, bottom: 0.25, left: 0.25 },
      padding: { top: 1.5, right: 2, bottom: 1.5, left: 2 },
    });
    this.schemas.push({
      name: `${this.prefix}_${name}`,
      type: "table",
      position: { x: MARGIN_X, y: this.y },
      width: CONTENT_W,
      height,
      showHead: true,
      head,
      headWidthPercentages: widths,
      repeatHead: true,
      tableStyles: { borderColor: BORDER, borderWidth: 0.25 },
      headStyles: cell(WHITE, opts.accent),
      bodyStyles: { ...cell(INK, WHITE), alternateBackgroundColor: ZEBRA },
      columnStyles: {
        alignment: Object.fromEntries(
          Object.entries(opts.align ?? {}).map(([k, v]) => [Number(k), v]),
        ) as Record<number, "left" | "center" | "right" | "justify">,
      },
    });
    this.input[`${this.prefix}_${name}`] = rows;
    this.y += height + 3;
  }

  addImage(name: string, dataUrl: string, heightMm: number): void {
    this.schemas.push({
      name: `${this.prefix}_${name}`,
      type: "image",
      position: { x: MARGIN_X, y: this.y },
      width: CONTENT_W,
      height: heightMm,
      objectFit: "contain",
      objectPosition: "center center",
    });
    this.input[`${this.prefix}_${name}`] = dataUrl;
    this.y += heightMm + 3;
  }
}

// ── section content (mirrors report-doc.ts sectionHtml, in plain text) ─────

function testTypeOf(ex: WorkedExample): string {
  return MODULE_NAMES[ex.provenance.moduleKey] ?? ex.provenance.moduleKey;
}

function statusOf(ex: WorkedExample): string {
  if (ex.status === "ok") return "Verified";
  if (ex.status === "anomaly") return "Anomaly";
  return "Validation error";
}

/**
 * The bill as a PDF page: the same table the screen shows (description,
 * quantity, rate, amount, total) with the same honesty notes — a moved
 * quantity shows its old value, a frozen one says so, a cheaper option names
 * its variant and its saving. Amounts are quantity × rate from the resolved
 * bill, never a stored total.
 */
function buildBoqPage(
  boq: BoqResolved,
  label: string,
  index: number,
  accent: string,
): { schemas: AnySchema[]; input: Record<string, string | string[][]> } {
  const b = new PageBuilder(`s${index}`);
  b.addText("heading", `${index}. ${label}`, { fontSize: 15, lineHeight: 1.3, color: accent });
  b.addText(
    "tags",
    `Bill of quantities  ·  ${boq.currency}  ·  ${boq.lines.length} ${boq.lines.length === 1 ? "line" : "lines"}`,
    { fontSize: 9.5, lineHeight: 1.4, color: MUTED },
  );
  if (boq.lines.length) {
    const rows = boq.lines.map((line, i) => {
      const unit = line.currentUnit ?? line.quantityUnit;
      const qty = line.currentValue ?? line.quantityValue;
      let desc = `${line.description} (${line.quantityLabel})`;
      if (line.currentValue === null) {
        desc += " — source analysis deleted, quantity frozen";
      } else if (line.changed) {
        desc += ` — was ${formatQty(line.quantityValue, line.quantityUnit)}`;
      }
      if (line.cheaper) {
        desc += ` — cheaper option: ${line.cheaper.variantLabel}, ${formatQty(line.cheaper.quantityValue, line.cheaper.quantityUnit)}, saves ${formatMoney(line.cheaper.saving, boq.currency)}`;
      }
      return [
        String(i + 1),
        desc,
        formatQty(qty, unit),
        `${formatMoney(line.rate, boq.currency)}${unit ? ` / ${unit}` : ""}`,
        formatMoney(line.amount, boq.currency),
      ];
    });
    rows.push(["", "Total", "", "", formatMoney(boq.total, boq.currency)]);
    b.addTable(
      "boq",
      ["#", "Description", "Quantity", "Rate", "Amount"],
      [6, 40, 16, 20, 18],
      rows,
      { accent, align: { 2: "right", 3: "right", 4: "right" } },
    );
  } else {
    b.addText("empty", "No lines yet.", { fontSize: 10.5, lineHeight: 1.5, color: INK });
  }
  b.addText(
    "note",
    "Every amount is quantity × rate, re-derived from the engine values above; the total is the sum of the lines. Quantities come from the saved analyses — rates are entered by the author, and there is no price database behind this bill.",
    { fontSize: 9, lineHeight: 1.4, color: FAINT },
  );
  return { schemas: b.schemas, input: b.input };
}

function buildSectionPage(
  section: ReportDocSection,
  index: number,
  accent: string,
  prefs?: UnitPreferences | null,
): { schemas: AnySchema[]; input: Record<string, string | string[][]> } {
  if ("boq" in section) return buildBoqPage(section.boq, section.label, index, accent);
  const ex = section.example;
  const b = new PageBuilder(`s${index}`);
  const sources = calculationSources(ex.steps, ex.provenance.standard);

  b.addText("heading", `${index}. ${section.label}`, { fontSize: 15, lineHeight: 1.3, color: accent });
  b.addText(
    "tags",
    `Test: ${testTypeOf(ex)}  ·  Module: ${ex.provenance.moduleKey} v${ex.provenance.moduleVersion}  ·  ${statusOf(ex)}`,
    { fontSize: 9.5, lineHeight: 1.4, color: MUTED },
  );
  if (ex.summary) {
    b.addText("summary", ex.summary, { fontSize: 10.5, lineHeight: 1.5, color: INK });
  }

  if (ex.results.length) {
    b.addHeading("results_h", "Results", accent);
    const shown = ex.results.map((r) => ({ ...r, display: displayQuantity(r.value, r.unit, prefs ?? null) }));
    const anyConverted = shown.some((r) => r.display.converted);
    b.addTable(
      "results",
      ["Symbol", "Quantity", "Value"],
      [16, 54, 30],
      shown.map((r) => [latexToText(r.symbol), r.label, valUnit(r.display.value, r.display.unit)]),
      { accent, align: { 2: "right" } },
    );
    if (anyConverted) {
      b.addText(
        "results_units_note",
        "Results shown in your preferred units — the worked calculation below keeps the engine's units.",
        { fontSize: 9, lineHeight: 1.4, color: FAINT },
      );
    }
  }

  const params = ex.parameters ?? [];
  if (params.length) {
    b.addHeading("params_h", "Parameters & nomenclature", accent);
    b.addTable(
      "params",
      ["Symbol", "Name", "Value", "Role", "Note"],
      [14, 32, 20, 10, 24],
      params.map((p) => [
        latexToText(p.symbol),
        p.name,
        valUnit(p.value, p.unit),
        p.role,
        p.note ?? "",
      ]),
      { accent, align: { 2: "right" } },
    );
  }

  if (ex.assumptions.length) {
    b.addHeading("assump_h", "Assumptions", accent);
    b.addText("assump", ex.assumptions.map((a) => `•  ${a}`).join("\n"), {
      fontSize: 10,
      lineHeight: 1.5,
    });
  }

  if (sources.length) {
    b.addHeading("refs_h", "References", accent);
    b.addText(
      "refs",
      sources.map((s, i) => `[${i + 1}]  ${s}`).join("\n"),
      { fontSize: 9.5, lineHeight: 1.45, color: MUTED },
    );
  }

  if (ex.steps.length) {
    b.addHeading("steps_h", "Worked calculation", accent);
    const refOf = (citation: string | null | undefined): string => {
      if (!citation) return "";
      const n = sources.indexOf(citation) + 1;
      return n > 0 ? ` [Ref. ${n}]` : "";
    };
    b.addTable(
      "steps",
      ["#", "Step", "Working", "Result"],
      [6, 30, 44, 20],
      ex.steps.map((s, i) => {
        const working = [s.expression ? latexToText(s.expression) : "", s.substituted ?? ""]
          .filter(Boolean)
          .join("\n");
        return [
          String(i + 1),
          `${s.label}${s.note ? ` — ${s.advisory ? "Design advice: " : ""}${s.note}` : ""}${refOf(s.citation)}`,
          working || "—",
          s.value != null ? valUnit(s.value, s.unit) : "",
        ];
      }),
      { accent, align: { 0: "center", 3: "right" } },
    );
  }

  if (section.figures.length) {
    b.addHeading("figs_h", "Figures", accent);
    section.figures.forEach((f, j) => {
      b.addText(`figcap_${j}`, `Figure ${index}.${j + 1} — ${f.title}`, {
        fontSize: 9,
        lineHeight: 1.4,
        color: MUTED,
      });
      // The raster is 440 px wide; at print width the aspect is roughly 3:2.
      b.addImage(`fig_${j}`, f.dataUrl, 62);
    });
  }

  if (ex.checks.length) {
    b.addHeading("checks_h", "Engine self-checks", accent);
    b.addText(
      "checks",
      ex.checks
        .map((c) =>
          c.passed
            ? `✓  ${c.detail}`
            : c.level === "advisory"
              ? `ⓘ Design advice: ${c.detail}`
              : `✕  ${c.detail}`,
        )
        .join("\n"),
      { fontSize: 10, lineHeight: 1.5 },
    );
  }

  b.addText(
    "prov",
    `${ex.provenance.moduleKey} v${ex.provenance.moduleVersion}  ·  Inputs SHA-256 hashed  ·  Reproducible from the stored inputs`,
    { fontSize: 9, lineHeight: 1.4, color: FAINT },
  );

  return { schemas: b.schemas, input: b.input };
}

// ── cover + sign-off ────────────────────────────────────────────────────────

function buildCoverPage(
  meta: ReportDocMeta,
  sections: ReportDocSection[],
  branding: ReportBranding | undefined,
  templateKey: ReportTemplateKey,
  accent: string,
): { schemas: AnySchema[]; input: Record<string, string | string[][]> } {
  const b = new PageBuilder("c");
  const orgName = branding?.orgName?.trim() || "OmniCiv";
  const tagline = branding?.tagline?.trim() || "Verified engineering";

  b.addText("brand", `${orgName}  ·  ${tagline}`, { fontSize: 13, lineHeight: 1.3, color: accent });
  b.addText("title", meta.reportTitle, { fontSize: 26, lineHeight: 1.25, color: INK });
  const metaLines = [
    `Project:  ${meta.projectName}`,
    `Status:  ${meta.statusLabel}`,
    `Generated:  ${fmtDate(meta.generatedISO)}`,
    `Sections:  ${sections.length} ${sections.length === 1 ? "section" : "sections"}`,
  ];
  if (meta.standards.length) metaLines.push(`Standards:  ${meta.standards.join(", ")}`);
  metaLines.push(
    `Tests included:  ${meta.testTypes.length ? meta.testTypes.join(", ") : "—"}`,
  );
  b.addText("meta", metaLines.join("\n"), { fontSize: 11, lineHeight: 1.6 });

  // Contents — same rule as the print document: Formal always, otherwise ≥2.
  const min = templateKey === "formal" ? 1 : 2;
  if (sections.length >= min) {
    b.addHeading("contents_h", "Contents", accent, 12);
    b.addText(
      "contents",
      sections
        .map((s, i) => {
          const testType = "example" in s ? testTypeOf(s.example) : null;
          return `${i + 1}.  ${s.label}${testType && testType !== s.label ? `  (${testType})` : ""}`;
        })
        .join("\n"),
      { fontSize: 11, lineHeight: 1.6 },
    );
  }
  return { schemas: b.schemas, input: b.input };
}

function signOffCell(entry: SignOffEntry | null | undefined, pending: string): { name: string; date: string } {
  if (!entry) return { name: "—", date: pending };
  return { name: entry.name, date: entry.dateISO ? fmtDate(entry.dateISO) : "date not recorded" };
}

function buildSignOffPage(
  signOff: ReportSignOff | undefined,
  accent: string,
): { schemas: AnySchema[]; input: Record<string, string | string[][]> } {
  const b = new PageBuilder("a");
  b.addText("heading", "Approval", { fontSize: 15, lineHeight: 1.3, color: accent });
  const prepared = signOffCell(signOff?.prepared, "—");
  // Reviewed by lists EVERY reviewer (R1), comma-joined in review order;
  // the legacy single `reviewed` slot is the fallback when the list is
  // absent (e.g. a caller that built a ReportSignOff by hand).
  const reviewers = signOff?.reviewers?.length
    ? signOff.reviewers
    : signOff?.reviewed
      ? [signOff.reviewed]
      : [];
  const reviewed =
    reviewers.length > 0
      ? {
          name: reviewers.map((r) => r.name).join(", "),
          date: reviewers
            .map((r) => (r.dateISO ? fmtDate(r.dateISO) : "date not recorded"))
            .join(", "),
        }
      : { name: "—", date: "No review recorded" };
  const approved = signOffCell(signOff?.approved, "Not yet approved");
  b.addTable(
    "signoff",
    ["", "Prepared by", "Reviewed by", "Approved by"],
    [16, 28, 28, 28],
    [
      ["Name", prepared.name, reviewed.name, approved.name],
      ["Date", prepared.date, reviewed.date, approved.date],
    ],
    { accent },
  );
  b.addText(
    "note",
    "Sign-off is recorded in the OmniCiv audit trail — each entry names the person and the time it was made. A signature here means the results above were independently checked against the cited standards.",
    { fontSize: 10, lineHeight: 1.5, color: MUTED },
  );
  return { schemas: b.schemas, input: b.input };
}

// ── entry point ─────────────────────────────────────────────────────────────

/**
 * Build the branded report PDF for one report (or one analysis). Returns the
 * PDF bytes; the caller downloads them. Throws only when pdfme itself fails —
 * the caller turns that into an honest "could not build the PDF" error.
 */
export async function buildBrandedPdf(
  meta: ReportDocMeta,
  sections: ReportDocSection[],
  opts: {
    branding?: ReportBranding;
    templateKey?: ReportTemplateKey;
    /** Verification link for the footer — the public /r/<token> link when the
     *  report is shared, else the report/analysis page itself. */
    verifyUrl?: string;
    /** The viewer's unit preferences — headline results are re-expressed in
     *  them (display only); the worked calculation keeps the engine's units. */
    unitPreferences?: UnitPreferences | null;
  },
): Promise<Uint8Array> {
  const accent = normalizeAccent(opts.branding?.accent);
  const templateKey: ReportTemplateKey = opts.templateKey ?? "standard";
  const verifyLine = opts.verifyUrl
    ? `Verify this report at ${opts.verifyUrl}  ·  OmniCiv — Verified engineering`
    : "OmniCiv — Verified engineering";

  const pages = [buildCoverPage(meta, sections, opts.branding, templateKey, accent)];
  sections.forEach((s, i) => pages.push(buildSectionPage(s, i + 1, accent, opts.unitPreferences)));
  pages.push(buildSignOffPage(meta.signOff, accent));

  const template: Template = {
    basePdf: {
      width: PAGE_W,
      height: PAGE_H,
      padding: [MARGIN_TOP, MARGIN_X, MARGIN_BOTTOM, MARGIN_X],
      staticSchema: [
        {
          name: "footer",
          type: "text",
          content: verifyLine,
          position: { x: MARGIN_X, y: FOOTER_Y },
          width: CONTENT_W,
          height: 7,
          fontSize: 8,
          lineHeight: 1.2,
          alignment: "center",
          verticalAlignment: "top",
          characterSpacing: 0,
          fontColor: FAINT,
          backgroundColor: "",
        },
      ],
    },
    schemas: pages.map((p) => p.schemas) as unknown as Schema[][],
  };
  const inputs = pages.map((p) => ({ ...p.input, footer: verifyLine }));

  // The check is by plugin value (each plugin's defaultSchema.type), not by
  // key — but every schema type used (text, table, image) needs its plugin
  // present. Omitting `text` throws "[@pdfme/common] text of
  // template.schemas is not found in plugins."
  return generate({ template, inputs, plugins: { Text: text, Table: table, Image: image } });
}
