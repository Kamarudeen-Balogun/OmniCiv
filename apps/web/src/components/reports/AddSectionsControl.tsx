"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/ui/Icon";
import { addAnalysisSectionAction } from "@/app/(app)/reports/actions";

/**
 * AddSectionsControl — add a project analysis to THIS report. Lists the
 * analyses in the project that aren't already sectioned (the report detail's
 * `candidates`), each with a compact result preview; clicking one appends it.
 */
type Candidate = { analysisSlug: string; label: string; testType: string; result: string };

export function AddSectionsControl({
  projectSlug,
  reportSlug,
  candidates,
}: {
  projectSlug: string;
  reportSlug: string;
  candidates: Candidate[];
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const [busy, setBusy] = useState<string | null>(null);

  function add(analysisSlug: string) {
    setBusy(analysisSlug);
    start(async () => {
      await addAnalysisSectionAction({ projectSlug, reportSlug, analysisSlug });
      setBusy(null);
      setOpen(false);
      router.refresh();
    });
  }

  const disabled = candidates.length === 0;

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        disabled={disabled}
        className="btn btn-soft h-10 disabled:opacity-50"
        title={
          disabled
            ? "Every verified analysis in this project is already in the report"
            : "Add an analysis to this report"
        }
      >
        <Icon name="plus" size={16} /> Add analysis
      </button>

      {open && !disabled ? (
        <>
          <button
            type="button"
            aria-label="Close"
            className="fixed inset-0 z-40 cursor-default"
            onClick={() => setOpen(false)}
          />
          <div className="absolute right-0 z-50 mt-1.5 max-h-80 w-80 overflow-y-auto rounded-lg border border-border bg-surface shadow-lg fade-in">
            <p className="border-b border-border px-3 py-2 text-xs font-medium text-faint">
              Analyses not yet in this report
            </p>
            {candidates.map((c) => (
              <button
                key={c.analysisSlug}
                type="button"
                onClick={() => add(c.analysisSlug)}
                disabled={pending}
                className="flex w-full items-start gap-2.5 px-3 py-2.5 text-left transition-colors hover:bg-surface-2 disabled:opacity-50"
              >
                <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-md bg-accent-soft text-accent">
                  <Icon name="beaker" size={14} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">{c.label}</span>
                  <span className="mono block truncate text-xs text-faint">{c.result}</span>
                </span>
                {busy === c.analysisSlug ? (
                  <span className="mt-1 shrink-0 text-xs text-muted">Adding…</span>
                ) : (
                  <Icon name="plus" size={14} className="mt-1.5 shrink-0 text-faint" />
                )}
              </button>
            ))}
          </div>
        </>
      ) : null}
    </div>
  );
}
