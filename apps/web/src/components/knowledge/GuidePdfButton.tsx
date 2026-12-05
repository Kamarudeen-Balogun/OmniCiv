"use client";

import { useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { useToast } from "@/components/ui/Toast";
import { downloadPagePdf } from "@/lib/knowledge/download-pdf";

/**
 * "Download as PDF" — one tap, the file lands in Downloads, no print
 * dialog. Renders the chapter as it looks on screen (KaTeX, SVG diagrams,
 * worked examples) with html-to-image + jsPDF: pdfme can't render that
 * rich content, and the old button just opened the browser's print dialog
 * (window.print) and left the user to pick "Save as PDF". The print route
 * still exists for anyone who wants it (browser print / Ctrl+P).
 */
export function GuidePdfButton({
  targetId,
  filename,
  label = "Download guide as PDF",
}: {
  /** id of the page region to capture (hero + article). */
  targetId: string;
  /** e.g. "beam-analysis-reactions-sfd-bmd-deflection.pdf" — the guide slug. */
  filename: string;
  label?: string;
}) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  async function onClick() {
    if (busy) return;
    setBusy(true);
    try {
      await downloadPagePdf({ rootId: targetId, filename });
      toast.success("PDF downloaded", filename);
    } catch (err) {
      toast.error(
        "PDF download failed",
        err instanceof Error ? err.message : "Try the browser print instead (Ctrl+P).",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={busy}
      title="Download this chapter as a PDF file"
      className="btn btn-soft h-10 disabled:cursor-not-allowed disabled:opacity-50"
    >
      <Icon name={busy ? "activity" : "download"} size={15} className={busy ? "animate-spin" : undefined} />
      {busy ? "Preparing PDF…" : label}
    </button>
  );
}
