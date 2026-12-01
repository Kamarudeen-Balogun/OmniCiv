"use client";

import { useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { useToast } from "@/components/ui/Toast";
import { downloadWordDoc } from "@/components/compute/report-doc";
import { buildClassReportHtml } from "@/components/classes/class-report-doc";
import type { ClassReportData } from "@/lib/db/classes";

/**
 * Lecturer-only class report download (PDF or Word). The report data is
 * fetched from /api/classes/[id]/report when the lecturer clicks — the
 * route enforces the lecturer check, and the buttons are not rendered
 * for students at all. The class page never pays for a report nobody
 * downloads.
 */
export function ClassReportExport({
  classId,
  fileBase,
}: {
  classId: string;
  fileBase: string;
}) {
  const toast = useToast();
  const [busy, setBusy] = useState<"pdf" | "word" | null>(null);

  async function loadReport(): Promise<ClassReportData | null> {
    const res = await fetch(`/api/classes/${classId}/report`);
    if (!res.ok) {
      const data = (await res.json().catch(() => null)) as { error?: string } | null;
      toast.error("Could not load the report", data?.error ?? "Try again.");
      return null;
    }
    const data = (await res.json()) as { report: ClassReportData };
    return data.report;
  }

  async function downloadPdf() {
    setBusy("pdf");
    try {
      const report = await loadReport();
      if (!report) return;
      const { buildClassReportPdf } = await import("@/components/classes/class-report-pdf");
      const bytes = await buildClassReportPdf(report);
      const blob = new Blob([bytes as unknown as BlobPart], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${fileBase}-class-report.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 5000);
      toast.success("Class report downloaded", `${fileBase}-class-report.pdf`);
    } catch {
      toast.error("Could not build the PDF", "The report data is fine — try again, or take the Word version.");
    } finally {
      setBusy(null);
    }
  }

  async function downloadWord() {
    setBusy("word");
    try {
      const report = await loadReport();
      if (!report) return;
      downloadWordDoc(buildClassReportHtml(report), `${fileBase}-class-report.doc`);
      toast.success("Class report downloaded", `${fileBase}-class-report.doc`);
    } catch {
      toast.error("Could not build the Word file", "Try the PDF version.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <span className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={() => void downloadPdf()}
        disabled={busy !== null}
        className="btn btn-soft h-10 disabled:opacity-60"
      >
        <Icon name="download" size={16} />
        {busy === "pdf" ? "Building PDF…" : "Class report (PDF)"}
      </button>
      <button
        type="button"
        onClick={() => void downloadWord()}
        disabled={busy !== null}
        className="btn btn-ghost h-10 disabled:opacity-60"
      >
        <Icon name="file-text" size={16} />
        {busy === "word" ? "Building…" : "Word"}
      </button>
    </span>
  );
}
