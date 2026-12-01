"use client";

import { useMemo, useRef, useState, type CSSProperties } from "react";
import { Icon } from "@/components/ui/Icon";
import { useToast } from "@/components/ui/Toast";
import { MODULE_NAMES } from "@/lib/compute/result-meta";
import { plotFigures } from "./plot-figures";
import { svgToPngDataUrl, safeFilename } from "./plot-export";
import type { ReportExportSection } from "./ReportExport";
import type { UnitPreferences } from "@/lib/units";
import {
  buildBatchReportHtml,
  openPrintWindow,
  downloadWordDoc,
  type ReportBranding,
  type ReportDocFigure,
  type ReportDocSection,
  type ReportTemplateKey,
} from "./report-doc";

/**
 * BatchReportExport — the "combine several reports into one document" control,
 * the multi-report sibling of ReportExport. Given the CURRENTLY SELECTED reports
 * (each already resolved to its sections' verified snapshots), it renders every
 * figure across every selected report OFF-SCREEN via the shared `plotFigures`,
 * rasterizes each to a PNG data-URL, then assembles ONE document — cover +
 * contents + sections per report, page-broken between reports — via
 * `buildBatchReportHtml`, delivered as a print view (PDF) or a Word `.doc`.
 *
 * Like ReportExport, this is presentation only: it renders from the stored
 * snapshots and never recomputes a value. The parent owns selection; this control
 * receives the selected set and disables itself when the set is empty.
 */
export type BatchReportItem = {
  reportSlug: string;
  projectSlug: string;
  meta: { reportTitle: string; projectName: string; statusLabel: string; standards: string[] };
  templateKey: ReportTemplateKey;
  sections: ReportExportSection[];
};

const OFFSCREEN: CSSProperties = {
  position: "fixed",
  left: "-100000px",
  top: 0,
  width: "440px",
  opacity: 0,
  pointerEvents: "none",
};

/** De-duplicated friendly test-type names across a report's sections (for the cover).
 *  A bill is not a test type, so it contributes nothing here. */
function testTypesOf(sections: ReportExportSection[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const s of sections) {
    if (!("example" in s)) continue;
    const name = MODULE_NAMES[s.example.provenance.moduleKey] ?? s.example.provenance.moduleKey;
    if (!seen.has(name)) {
      seen.add(name);
      out.push(name);
    }
  }
  return out;
}

export function BatchReportExport({
  reports,
  branding,
  unitPreferences = null,
  className,
}: {
  reports: BatchReportItem[];
  /** Workspace branding for the covers — omit to fall back to OmniCiv defaults. */
  branding?: ReportBranding;
  /** The viewer's unit preferences — headline results in the combined
   *  document are re-expressed in them (display only; the worked
   *  calculations keep engine units). */
  unitPreferences?: UnitPreferences | null;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState<null | "pdf" | "word">(null);
  const [error, setError] = useState<string | null>(null);
  const hostRefs = useRef<Map<string, HTMLDivElement | null>>(new Map());
  const toast = useToast();

  // Flatten every selected report's every section's figures into one render plan
  // (ri = report, si = section, fi = figure) so each has a stable offscreen host.
  // Only analysis sections have plots — a bill has none.
  const figPlan = useMemo(
    () =>
      reports.flatMap((r, ri) =>
        r.sections.flatMap((s, si) => {
          if (!("example" in s) || !s.example.plot) return [];
          const figs = plotFigures(s.example.plot);
          return figs.map((f, fi) => ({ ri, si, fi, title: f.title, node: f.node }));
        }),
      ),
    [reports],
  );

  const count = reports.length;
  const disabled = count === 0;

  async function generate(kind: "pdf" | "word") {
    setError(null);
    setOpen(false);
    setBusy(kind);
    try {
      // Rasterize each figure to a PNG data-URL, keyed back to its report+section
      // (sequential — keeps concurrent image decodes bounded; figure counts are small).
      const figuresByReport: ReportDocFigure[][][] = reports.map((r) => r.sections.map(() => []));
      for (const { ri, si, fi, title } of figPlan) {
        const host = hostRefs.current.get(`${ri}:${si}:${fi}`);
        const svgs = host ? Array.from(host.querySelectorAll("svg")) : [];
        if (!svgs.length) continue;
        // Force fixed-light colors so the document reads white-backed in any theme.
        const dataUrl = await svgToPngDataUrl(svgs, { scale: 2, light: true });
        figuresByReport[ri][si].push({ title, dataUrl });
      }

      const generatedISO = new Date().toISOString();
      const batch = reports.map((r, ri) => ({
        meta: {
          reportTitle: r.meta.reportTitle,
          projectName: r.meta.projectName,
          statusLabel: r.meta.statusLabel,
          standards: r.meta.standards,
          generatedISO,
          testTypes: testTypesOf(r.sections),
        },
        sections: r.sections.map(
          (s, si): ReportDocSection =>
            "example" in s
              ? {
                  label: s.label,
                  example: s.example,
                  figures: figuresByReport[ri][si],
                }
              : { label: s.label, boq: s.boq },
        ),
        templateKey: r.templateKey,
      }));

      const html = buildBatchReportHtml(batch, { forWord: kind === "word", branding, unitPreferences });
      const orgName = branding?.orgName?.trim() || "OmniCiv";
      const fname = safeFilename(`${orgName}-report-pack-${count}`);
      if (kind === "pdf") {
        const ok = openPrintWindow(html);
        if (ok) {
          toast.success("Opening print view", `${count} ${count === 1 ? "report" : "reports"} — choose “Save as PDF”.`);
        } else {
          setError("Allow pop-ups for this site, then export again.");
          toast.error("Pop-up blocked", "Allow pop-ups for this site, then export again.");
        }
      } else {
        downloadWordDoc(html, fname);
        toast.success("Word document downloaded", `${fname}.doc`);
      }
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Could not build the document.";
      setError(msg);
      toast.error("Export failed", msg);
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className={`relative ${className ?? ""}`}>
      <button
        type="button"
        disabled={disabled || busy !== null}
        onClick={() => setOpen((v) => !v)}
        className="btn btn-primary h-10 disabled:opacity-50"
        title={disabled ? "Select reports to export" : "Export the selected reports as one document"}
      >
        <Icon name="download" size={16} />
        {busy
          ? busy === "pdf"
            ? "Building PDF…"
            : "Building Word…"
          : `Export selected${count ? ` (${count})` : ""}`}
        {!busy ? <Icon name="chevron-down" size={14} className="opacity-80" /> : null}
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
          <div className="absolute left-0 z-50 mt-1.5 w-72 max-w-[calc(100vw-2rem)] overflow-hidden rounded-lg border border-border bg-surface shadow-lg fade-in sm:left-auto sm:right-0">
            <p className="border-b border-border px-3 py-2 text-xs font-medium text-faint">
              Combine {count} {count === 1 ? "report" : "reports"} into one document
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
                <span className="block text-xs text-muted">Opens a print view — choose “Save as PDF”.</span>
              </span>
            </button>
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
                <span className="block text-xs text-muted">Editable .doc — opens in Word, Docs or Pages.</span>
              </span>
            </button>
          </div>
        </>
      ) : null}

      {error ? <p className="mt-1.5 text-xs text-danger">{error}</p> : null}

      {/* Off-screen figure render for the selected reports: rasterized on demand. */}
      <div aria-hidden style={OFFSCREEN}>
        {figPlan.map(({ ri, si, fi, node }) => (
          <div
            key={`${ri}:${si}:${fi}`}
            ref={(el) => {
              hostRefs.current.set(`${ri}:${si}:${fi}`, el);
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
