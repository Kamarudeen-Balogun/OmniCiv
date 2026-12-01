"use client";

import { useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { useToast } from "@/components/ui/Toast";

/**
 * One-click Excel download of the lecturer's overall-best board.
 * Lecturer only — the button is not rendered for students, and the route
 * answers 403 for anyone who is not a lecturer of at least one class.
 */
export function OverallExportButton() {
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  async function download() {
    if (busy) return;
    setBusy(true);
    try {
      const res = await fetch("/api/classes/overall/xlsx", { method: "POST" });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { error?: string } | null;
        const msg = data?.error ?? "Excel export failed.";
        toast.error("Excel export failed", msg);
        return;
      }
      const blob = await res.blob();
      const name =
        res.headers.get("content-disposition")?.match(/filename="([^"]+)"/)?.[1] ??
        "overall-best.xlsx";
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 5000);
      toast.success("Spreadsheet downloaded", name);
    } catch {
      toast.error("Excel export failed", "Could not reach the server — check your connection and try again.");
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
      <Icon name="table" size={16} />
      {busy ? "Building spreadsheet…" : "Excel"}
    </button>
  );
}
