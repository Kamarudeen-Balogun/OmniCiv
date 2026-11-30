"use client";

import { useMemo, useRef, useState, type CSSProperties } from "react";
import { Icon } from "@/components/ui/Icon";
import { useToast } from "@/components/ui/Toast";
import type { WorkedExample } from "@/lib/compute/types";
import { MODULE_NAMES } from "@/lib/compute/result-meta";
import { plotFigures } from "./plot-figures";
import { svgToPngDataUrl, safeFilename } from "./plot-export";
import {
  buildReportHtml,
  openPrintWindow,
  downloadWordDoc,
  type ReportBranding,
  type ReportDocFigure,
  type ReportDocSection,
  type ReportSignOff,
  type ReportTemplateKey,
} from "./report-doc";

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
};

export type ReportExportSection = { label: string; example: WorkedExample };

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
}) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState<null | "pdf" | "word">(null);
  const [error, setError] = useState<string | null>(null);
  const hostRefs = useRef<Map<string, HTMLDivElement | null>>(new Map());
  const toast = useToast();

  // Flatten every section's figures into one render plan (si = section index,
  // fi = figure index within that section) so each has a stable offscreen host.
  const figPlan = useMemo(
    () =>
      sections.flatMap((s, si) => {
        const figs = s.example.plot ? plotFigures(s.example.plot) : [];
        return figs.map((f, fi) => ({ si, fi, title: f.title, node: f.node }));
      }),
    [sections],
  );

  const testTypes = useMemo(() => {
    const seen = new Set<string>();
    const out: string[] = [];
    for (const s of sections) {
      const name = MODULE_NAMES[s.example.provenance.moduleKey] ?? s.example.provenance.moduleKey;
      if (!seen.has(name)) {
        seen.add(name);
        out.push(name);
      }
    }
    return out;
  }, [sections]);

  const disabled = sections.length === 0;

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

      const docSections: ReportDocSection[] = sections.map((s, si) => ({
        label: s.label,
        example: s.example,
        figures: bySection[si],
      }));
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
        { forWord: kind === "word", branding, templateKey },
      );

      const fname = safeFilename(`${meta.projectName}-${meta.reportTitle}`);
      if (kind === "pdf") {
        const ok = openPrintWindow(html);
        if (ok) {
          toast.success("Opening print view", "Choose “Save as PDF” in the dialog.");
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

  const h = size === "sm" ? "h-9 text-xs" : "h-10 text-sm";

  return (
    <div className={`relative ${className ?? ""}`}>
      <button
        type="button"
        disabled={disabled || busy !== null}
        onClick={() => setOpen((v) => !v)}
        className={`btn btn-soft ${h} disabled:opacity-50`}
        title={disabled ? "Add an analysis first" : "Export as PDF or Word"}
      >
        <Icon name="download" size={size === "sm" ? 15 : 16} />
        {busy ? (busy === "pdf" ? "Building PDF…" : "Building Word…") : buttonLabel}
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
          <div className="absolute right-0 z-50 mt-1.5 w-64 overflow-hidden rounded-lg border border-border bg-surface shadow-lg fade-in">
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
                  Opens a print view — choose “Save as PDF”.
                </span>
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
