"use client";

import { useMemo, useRef, useState, type CSSProperties } from "react";
import { Icon } from "@/components/ui/Icon";
import { useToast } from "@/components/ui/Toast";
import { MODULE_NAMES } from "@/lib/compute/result-meta";
import { plotFigures } from "./plot-figures";
import { svgToPngDataUrl, safeFilename } from "./plot-export";
import {
  buildReportHtml,
  downloadWordDoc,
  type ReportBranding,
  type ReportDocFigure,
  type ReportDocSection,
  type ReportExportSection,
  type ReportSignOff,
  type ReportTemplateKey,
} from "./report-doc";
import type { UnitPreferences } from "@/lib/units";

// buildBrandedPdf is NOT imported statically: it pulls in the whole pdfme
// stack (~2.1 MB raw: pdfme generator + schemas + pdf-lib + fontkit), which
// used to ship on first load of every page with a ReportExport (saved
// analysis, report, share). It is dynamic-imported inside generate("pdf")
// instead, so the library downloads only when the user actually asks for a
// PDF — the button already shows a busy spinner while generating, which
// covers the one-time chunk fetch.

/**
 * ReportExport — the "choose a document type, then get a well-presented file"
 * control. It works for a single analysis (one section) or a whole compiled
 * report (many sections), so the same button lives on the analysis detail page
 * AND the report detail page.
 *
 * On a choice it renders every figure OFF-SCREEN via the shared `plotFigures`
 * (so a report figure looks and labels exactly like the on-screen one, including
 * multi-figure tests such as Atterberg), rasterizes each to a PNG data-URL, and
 * hands the assembled HTML to the print window (PDF) or a Word `.doc` download.
 * Rasterizing needs the live, themed DOM, which is why this is a client island
 * rather than server-rendered.
 */
export type ReportExportMeta = {
  reportTitle: string;
  projectName: string;
  statusLabel: string;
  standards: string[];
  /** The recorded sign-off — renders in the Formal template's approval block. */
  signOff?: ReportSignOff;
  /** Verification link for the branded PDF footer — the public /r/<token> link
   *  when the report is shared, else the report/analysis page itself. */
  verifyUrl?: string;
};

/** Re-exported: a section as the exporters receive it — one verified analysis
 *  snapshot, or the report's resolved bill. (Defined in report-doc.ts.) */
export type { ReportExportSection } from "./report-doc";

const OFFSCREEN: CSSProperties = {
  position: "fixed",
  left: "-100000px",
  top: 0,
  width: "440px",
  opacity: 0,
  pointerEvents: "none",
};

export function ReportExport({
  meta,
  sections,
  branding,
  templateKey,
  buttonLabel = "Download report",
  size = "md",
  className,
  excel,
  unitPreferences,
}: {
  meta: ReportExportMeta;
  sections: ReportExportSection[];
  /** Workspace branding for the cover — omit to fall back to OmniCiv defaults. */
  branding?: ReportBranding;
  /** Presentation template — omit for Standard. */
  templateKey?: ReportTemplateKey;
  buttonLabel?: string;
  size?: "sm" | "md";
  className?: string;
  /**
   * Excel export — only for a single saved analysis (the engine re-runs its
   * stored inputs). A compiled multi-section report has no single input set,
   * so it offers PDF + Word only.
   */
  excel?: { projectSlug: string; analysisSlug: string };
  /**
   * The viewer's unit preferences. The PDF and Word documents re-express
   * headline results in them (display only — the worked calculation inside
   * keeps the engine's units); the Excel workbook is built by the engine and
   * stays canonical.
   */
  unitPreferences?: UnitPreferences | null;
}) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState<null | "pdf" | "word" | "xlsx">(null);
  const [error, setError] = useState<string | null>(null);
  const hostRefs = useRef<Map<string, HTMLDivElement | null>>(new Map());
  const toast = useToast();

  // Flatten every section's figures into one render plan (si = section index,
  // fi = figure index within that section) so each has a stable offscreen host.
  // Only analysis sections have plots — a bill has none.
  const figPlan = useMemo(
    () =>
      sections.flatMap((s, si) => {
        if (!("example" in s) || !s.example.plot) return [];
        const figs = plotFigures(s.example.plot);
        return figs.map((f, fi) => ({ si, fi, title: f.title, node: f.node }));
      }),
    [sections],
  );

  const testTypes = useMemo(() => {
    const seen = new Set<string>();
    const out: string[] = [];
    for (const s of sections) {
      if (!("example" in s)) continue; // a bill is not a test type
      const name = MODULE_NAMES[s.example.provenance.moduleKey] ?? s.example.provenance.moduleKey;
      if (!seen.has(name)) {
        seen.add(name);
        out.push(name);
      }
    }
    return out;
  }, [sections]);

  const disabled = sections.length === 0;

  function downloadBlob(blob: Blob, filename: string): void {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 5000);
  }

  /** Excel — the engine re-runs the analysis's stored inputs and streams the
   *  workbook back. A 503/422 from the route is shown honestly (engine asleep
   *  or inputs unrunnable) instead of a stale file. */
  async function generateExcel(): Promise<void> {
    if (!excel) return;
    setError(null);
    setOpen(false);
    setBusy("xlsx");
    try {
      const res = await fetch("/api/analyses/xlsx", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          projectSlug: excel.projectSlug,
          analysisSlug: excel.analysisSlug,
        }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { error?: string } | null;
        const msg = data?.error ?? "Excel export failed.";
        setError(msg);
        toast.error("Excel export failed", msg);
        return;
      }
      const blob = await res.blob();
      const fname = safeFilename(`${meta.projectName}-${meta.reportTitle}`);
      downloadBlob(blob, `${fname}.xlsx`);
      toast.success("Spreadsheet downloaded", `${fname}.xlsx`);
    } catch {
      const msg = "Could not reach the server — check your connection and try again.";
      setError(msg);
      toast.error("Excel export failed", msg);
    } finally {
      setBusy(null);
    }
  }

  async function generate(kind: "pdf" | "word") {
    setError(null);
    setOpen(false);
    setBusy(kind);
    try {
      // Rasterize each figure to a PNG data-URL (sequential — keeps concurrent
      // image decodes bounded; the figure count per report is small).
      const bySection: ReportDocFigure[][] = sections.map(() => []);
      for (const { si, fi, title } of figPlan) {
        const host = hostRefs.current.get(`${si}:${fi}`);
        const svgs = host ? Array.from(host.querySelectorAll("svg")) : [];
        if (!svgs.length) continue;
        // Force fixed-light colors so the document reads white-backed in any theme.
        const dataUrl = await svgToPngDataUrl(svgs, { scale: 2, light: true });
        void fi;
        bySection[si].push({ title, dataUrl });
      }

      const docSections: ReportDocSection[] = sections.map((s, si) =>
        "example" in s
          ? {
              label: s.label,
              example: s.example,
              figures: bySection[si],
            }
          : { label: s.label, boq: s.boq },
      );
      const fname = safeFilename(`${meta.projectName}-${meta.reportTitle}`);
      if (kind === "pdf") {
        // Single-analysis PDF (only AnalysisReportBar passes `excel`): name
        // the file by project slug + analysis slug + download date, e.g.
        // quiz-fix-verification-2026-12-02-beam-2026-12-02.pdf. Each slug is
        // sanitised on its own so the trailing date can never be cut off by
        // safeFilename's length cap. Compiled reports (no `excel`) keep the
        // existing project–title name; the PDF contents are unchanged either way.
        const pdfFname = excel
          ? `${safeFilename(excel.projectSlug)}-${safeFilename(excel.analysisSlug)}-${new Date().toISOString().slice(0, 10)}`
          : fname;
        // Branded pdfme PDF — cover, styled tables, worked calculation,
        // sign-off, verification footer. Downloads directly; no print window.
        // pdfme is loaded on demand here (see the note at the top of this
        // file) — the first PDF click also fetches its chunk, under the
        // busy spinner already shown while generating.
        const { buildBrandedPdf } = await import("./branded-pdf");
        const pdf = await buildBrandedPdf(
          {
            reportTitle: meta.reportTitle,
            projectName: meta.projectName,
            statusLabel: meta.statusLabel,
            standards: meta.standards,
            generatedISO: new Date().toISOString(),
            testTypes,
            signOff: meta.signOff,
          },
          docSections,
          { branding, templateKey, verifyUrl: meta.verifyUrl, unitPreferences },
        );
        downloadBlob(new Blob([pdf as BlobPart], { type: "application/pdf" }), `${pdfFname}.pdf`);
        toast.success("PDF downloaded", `${pdfFname}.pdf`);
        return;
      }

      const html = buildReportHtml(
        {
          reportTitle: meta.reportTitle,
          projectName: meta.projectName,
          statusLabel: meta.statusLabel,
          standards: meta.standards,
          generatedISO: new Date().toISOString(),
          testTypes,
          signOff: meta.signOff,
        },
        docSections,
        { forWord: true, branding, templateKey, unitPreferences },
      );
      downloadWordDoc(html, fname);
      toast.success("Word document downloaded", `${fname}.doc`);
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Could not build the document.";
      setError(msg);
      toast.error("Export failed", msg);
    } finally {
      setBusy(null);
    }
  }

  const h = size === "sm" ? "h-9 text-xs" : "h-10 text-sm";

  return (
    <div className={`relative ${className ?? ""}`}>
      <button
        type="button"
        disabled={disabled || busy !== null}
        onClick={() => setOpen((v) => !v)}
        className={`btn btn-soft ${h} disabled:opacity-50`}
        title={
          disabled
            ? "Add a section first"
            : excel
              ? "Export as PDF, Excel or Word"
              : "Export as PDF or Word"
        }
      >
        <Icon name="download" size={size === "sm" ? 15 : 16} />
        {busy
          ? busy === "pdf"
            ? "Building PDF…"
            : busy === "xlsx"
              ? "Building spreadsheet…"
              : "Building Word…"
          : buttonLabel}
        {!busy ? <Icon name="chevron-down" size={14} className="text-faint" /> : null}
      </button>

      {open && !disabled ? (
        <>
          {/* click-away backdrop */}
          <button
            type="button"
            aria-label="Close menu"
            className="fixed inset-0 z-40 cursor-default"
            onClick={() => setOpen(false)}
          />
          {/* Left-anchored on phones: the toolbar wraps there, so the Download
              button can sit at the left edge and a right-anchored 256px menu
              ran past the left viewport edge (2026-12-01). Right-anchored
              from sm up, where the button sits at the toolbar's right end. */}
          <div className="absolute left-0 z-50 mt-1.5 w-64 max-w-[calc(100vw-2rem)] overflow-hidden rounded-lg border border-border bg-surface shadow-lg fade-in sm:left-auto sm:right-0">
            <p className="border-b border-border px-3 py-2 text-xs font-medium text-faint">
              Choose a document type
            </p>
            <button
              type="button"
              onClick={() => generate("pdf")}
              className="flex w-full items-start gap-2.5 px-3 py-2.5 text-left transition-colors hover:bg-surface-2"
            >
              <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-md bg-danger-soft text-danger">
                <Icon name="file-text" size={16} />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-medium">PDF document</span>
                <span className="block text-xs text-muted">
                  Branded PDF — cover, tables, worked calculation, sign-off.
                </span>
              </span>
            </button>
            {excel ? (
              <button
                type="button"
                onClick={() => void generateExcel()}
                className="flex w-full items-start gap-2.5 border-t border-border px-3 py-2.5 text-left transition-colors hover:bg-surface-2"
              >
                <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-md bg-accent-soft text-accent">
                  <Icon name="table" size={16} />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-medium">Excel spreadsheet</span>
                  <span className="block text-xs text-muted">
                    Inputs, results and worked steps — re-run by the engine.
                  </span>
                </span>
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => generate("word")}
              className="flex w-full items-start gap-2.5 border-t border-border px-3 py-2.5 text-left transition-colors hover:bg-surface-2"
            >
              <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-md bg-info-soft text-info">
                <Icon name="reports" size={16} />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-medium">Word document</span>
                <span className="block text-xs text-muted">
                  Editable .doc — opens in Word, Docs or Pages.
                </span>
              </span>
            </button>
          </div>
        </>
      ) : null}

      {error ? <p className="mt-1.5 text-xs text-danger">{error}</p> : null}

      {/* Off-screen figure render: rasterized on demand into the document. */}
      <div aria-hidden style={OFFSCREEN}>
        {figPlan.map(({ si, fi, node }) => (
          <div
            key={`${si}:${fi}`}
            ref={(el) => {
              hostRefs.current.set(`${si}:${fi}`, el);
            }}
            style={{ width: "440px" }}
          >
            {node}
          </div>
        ))}
      </div>
    </div>
  );
}
