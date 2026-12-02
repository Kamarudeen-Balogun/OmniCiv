"use client";

import { Icon } from "@/components/ui/Icon";

/**
 * "Download guide as PDF" (shutdown re-run improvement, Amara): the
 * browser's print-to-PDF, with the app chrome hidden by print CSS
 * (styles/globals.css) so the PDF is the chapter, not the dashboard.
 * pdfme can't render the guide's rich content (KaTeX, diagrams, worked
 * examples), so print is the honest route — the button says so in its
 * title, and the file is saved by the browser's own dialog.
 */
export function GuidePdfButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      title="Save this chapter as a PDF with your browser's print dialog"
      className="btn btn-soft h-10"
    >
      <Icon name="download" size={15} /> Download guide as PDF
    </button>
  );
}
