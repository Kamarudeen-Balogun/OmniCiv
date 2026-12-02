"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import type { Route } from "next";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/ui/Icon";
import { useToast } from "@/components/ui/Toast";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import type { AnalysisVersion } from "@/lib/db/analyses";
import type { Json } from "@/lib/db/database.types";
import type { WorkedExample } from "@/lib/compute/types";
import { diffInputPayloads, diffResults, fmtInputValue, fmtNum } from "@/lib/compute/what-if";
import { restoreAnalysisVersionAction } from "@/app/(app)/projects/[id]/analyses/[analysisId]/actions";
import { displayQuantity, type UnitPreferences } from "@/lib/units";

/**
 * Version history — every re-save of the same analysis keeps the previous
 * version instead of deleting it (persistAnalysis archives the outgoing row
 * into `analysis_versions` before replacing it). The current analysis is
 * always the latest; the list is the history.
 *
 * Versions of one analysis share inputs (the slug is deterministic from
 * them), so what usually differs between versions is WHEN it was computed,
 * WHICH engine ran it, and the numbers it produced — the list shows all
 * three, and the "what changed" line names any result that moved. Restoring
 * re-runs the version's stored inputs through the CURRENT engine and saves
 * the result as the current analysis; the outgoing current row is itself
 * archived, so nothing is ever lost.
 */
export function VersionHistory({
  projectSlug,
  analysisSlug,
  versions,
  currentExample,
  currentInputPayload,
  unitPreferences = null,
}: {
  projectSlug: string;
  analysisSlug: string;
  versions: AnalysisVersion[];
  currentExample: WorkedExample;
  currentInputPayload: Json | null;
  /**
   * The viewer's unit preferences. The version's headline results and the
   * "results moved" lines are re-expressed in them (display only); the
   * input changes stay in the engine's units — they are the record of
   * what was varied.
   */
  unitPreferences?: UnitPreferences | null;
}) {
  // The section always renders — even with no versions yet. A what-if
  // variation is a NEW analysis row, not a version, and a version only
  // appears when this analysis is re-saved (persistAnalysis archives the
  // outgoing row first); an analysis saved once therefore legitimately
  // has zero versions. Hiding the section entirely read as "no version
  // history exists" (shutdown test D14, 2026-12-02) — the empty state
  // says so plainly instead.
  return (
    <div className="rounded-lg border border-border p-4">
      <p className="flex items-center gap-2 text-sm font-semibold">
        <Icon name="clock" size={16} className="text-primary" /> Version history
      </p>
      <p className="mt-1 text-xs text-muted">
        Every re-save keeps the previous version — view it or restore it. The current analysis is
        always the latest.
      </p>
      {versions.length === 0 ? (
        <p className="mt-3 text-sm text-faint">
          No previous versions yet — this analysis has been saved once. Re-saving it keeps the
          earlier run here, so you can view it or restore it.
        </p>
      ) : (
      <ul className="mt-3 space-y-3">
        {versions.map((v) => {
          const inputChanges = diffInputPayloads(v.inputPayload, currentInputPayload);
          const resultChanges = v.example
            ? diffResults(currentExample.results, v.example.results).filter(
                (d) => d.delta !== null && d.delta !== 0,
              )
            : [];
          return (
            <li key={v.version} className="rounded-md border border-border p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-medium">
                  Version {v.version}{" "}
                  <span className="font-normal text-muted">
                    · {v.when}
                    {v.engineVersion ? ` · engine ${v.engineVersion}` : ""}
                  </span>
                </p>
                <div className="flex items-center gap-2">
                  <Link
                    href={`/projects/${projectSlug}/analyses/${analysisSlug}?version=${v.version}` as Route}
                    className="btn btn-soft h-8 px-3 text-xs"
                  >
                    View
                  </Link>
                  <RestoreVersionButton
                    projectSlug={projectSlug}
                    analysisSlug={analysisSlug}
                    version={v.version}
                  />
                </div>
              </div>
              {v.example ? (
                <p className="mt-1.5 text-xs text-muted">
                  {v.example.results
                    .slice(0, 3)
                    .map((r) => {
                      const shown = displayQuantity(r.value, r.unit, unitPreferences);
                      return `${r.symbol} = ${fmtNum(shown.value)}${shown.unit ? ` ${shown.unit}` : ""}`;
                    })
                    .join(" · ")}
                </p>
              ) : null}
              {resultChanges.length > 0 ? (
                <p className="mt-1 text-xs text-faint">
                  Results moved since the current run:{" "}
                  {resultChanges
                    .slice(0, 3)
                    .map((d) => {
                      const b = d.baseline === null ? null : displayQuantity(d.baseline, d.unit, unitPreferences);
                      const v2 = d.variant === null ? null : displayQuantity(d.variant, d.unit, unitPreferences);
                      const unit = (b ?? v2)?.unit ?? d.unit;
                      return `${d.symbol}: ${fmtNum(b?.value ?? null)} → ${fmtNum(v2?.value ?? null)}${unit ? ` ${unit}` : ""}`;
                    })
                    .join("; ")}
                  {resultChanges.length > 3 ? ` (+${resultChanges.length - 3} more)` : ""}
                </p>
              ) : null}
              {inputChanges.length > 0 ? (
                <p className="mt-1 text-xs text-faint">
                  Inputs changed since:{" "}
                  {inputChanges
                    .slice(0, 3)
                    .map((c) => `${c.label}: ${fmtValue(c.oldValue)} → ${fmtValue(c.newValue)}`)
                    .join("; ")}
                  {inputChanges.length > 3 ? ` (+${inputChanges.length - 3} more)` : ""}
                </p>
              ) : null}
            </li>
          );
        })}
      </ul>
      )}
    </div>
  );
}

// Shared with the what-if comparison: engine quantity objects
// ({value, unit}) render as "8 m", never "[object Object]" or raw JSON.
const fmtValue = fmtInputValue;

/** Restore one version: re-run its stored inputs through the current engine
 *  and save the result as the current analysis (the outgoing row is archived
 *  as a version, so nothing is lost). */
export function RestoreVersionButton({
  projectSlug,
  analysisSlug,
  version,
  label = "Restore",
}: {
  projectSlug: string;
  analysisSlug: string;
  version: number;
  label?: string;
}) {
  const router = useRouter();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const doRestore = () => {
    setError(null);
    startTransition(async () => {
      const res = await restoreAnalysisVersionAction({ projectSlug, analysisSlug, version });
      if (!res.ok) {
        setError(res.error);
        toast.error("Could not restore", res.error);
        return;
      }
      setOpen(false);
      toast.success("Version restored", `Version ${version} re-ran as the current analysis.`);
      router.push(`/projects/${projectSlug}/analyses/${res.slug}` as Route);
      router.refresh();
    });
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="btn btn-soft h-8 px-3 text-xs"
      >
        <Icon name="refresh" size={14} /> {label}
      </button>
      <ConfirmDialog
        open={open}
        onClose={() => {
          if (!pending) setOpen(false);
        }}
        onConfirm={doRestore}
        title={`Restore version ${version}?`}
        description="The engine re-runs this version's stored inputs and saves the result as the current analysis. The current analysis is kept as a version, so nothing is lost."
        confirmLabel="Restore"
        busyLabel="Restoring…"
        tone="primary"
        pending={pending}
        error={error}
        icon="refresh"
      />
    </>
  );
}
