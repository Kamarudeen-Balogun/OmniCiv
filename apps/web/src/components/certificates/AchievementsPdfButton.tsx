"use client";

import { useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { useToast } from "@/components/ui/Toast";
import type { AchievementsData } from "@/lib/achievements-pdf";

/**
 * "Download my achievements (PDF)" — one page for a CV (shutdown re-run
 * improvement, Fatima): track certificates, earlier course certificates
 * and best track-exam scores. pdfme is loaded on demand, like the report
 * export, so the library never ships to readers who never click it.
 */
export function AchievementsPdfButton({ data }: { data: AchievementsData }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  async function download() {
    if (busy) return;
    setBusy(true);
    try {
      const { buildAchievementsPdf } = await import("@/lib/achievements-pdf");
      const pdf = await buildAchievementsPdf(data);
      const blob = new Blob([pdf as BlobPart], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "omniciv-achievements.pdf";
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast.success("PDF downloaded", "omniciv-achievements.pdf");
    } catch (e) {
      toast.error("Could not build the PDF", e instanceof Error ? e.message : "Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      onClick={() => void download()}
      disabled={busy}
      className="btn btn-soft h-10 disabled:opacity-60"
    >
      <Icon name="download" size={15} className={busy ? "animate-spin" : ""} />
      {busy ? "Building PDF…" : "Download my achievements (PDF)"}
    </button>
  );
}
