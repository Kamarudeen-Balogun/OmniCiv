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
import { diffInputPayloads, diffResults, fmtNum } from "@/lib/compute/what-if";
import { restoreAnalysisVersionAction } from "@/app/(app)/projects/[id]/analyses/[analysisId]/actions";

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
}: {
  projectSlug: string;
  analysisSlug: string;
  versions: AnalysisVersion[];
  currentExample: WorkedExample;
  currentInputPayload: Json | null;
}) {
  if (versions.length === 0) return null;
  return (
    <div className="rounded-lg border border-border p-4">
      <p className="flex items-center gap-2 text-sm font-semibold">
        <Icon name="clock" size={16} className="text-primary" /> Version history
      </p>
      <p className="mt-1 text-xs text-muted">
        Every re-save keeps the previous version — view it or restore it. The current analysis is
        always the latest.
      </p>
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
                    .map((r) => `${r.symbol} = ${fmtNum(r.value)}${r.unit ? ` ${r.unit}` : ""}`)
                    .join(" · ")}
                </p>
              ) : null}
              {resultChanges.length > 0 ? (
                <p className="mt-1 text-xs text-faint">
                  Results moved since the current run:{" "}
                  {resultChanges
                    .slice(0, 3)
                    .map(
                      (d) =>
                        `${d.symbol}: ${fmtNum(d.baseline)} → ${fmtNum(d.variant)}${d.unit ? ` ${d.unit}` : ""}`,
                    )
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
    </div>
  );
}

function fmtValue(v: unknown): string {
  if (typeof v === "number") return fmtNum(v);
  if (typeof v === "string") return v;
  if (v === null || v === undefined) return "—";
  return JSON.stringify(v).slice(0, 40);
}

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
