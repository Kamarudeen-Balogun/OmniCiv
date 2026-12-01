"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/ui/Icon";
import { useToast } from "@/components/ui/Toast";
import {
  addAnalysisSectionAction,
  addAnalysisSectionsAction,
} from "@/app/(app)/reports/actions";

/**
 * AddSectionsControl — add project analyses to THIS report. Lists the analyses
 * in the project that aren't already sectioned (the report detail's
 * `candidates`), each with a compact result preview, and supports three flows:
 *
 *   • one-by-one — the per-row "Add" button appends just that analysis and
 *     keeps the menu open so more can follow;
 *   • pick-and-batch — tick the checkboxes on the ones you want, then "Add
 *     selected (N)" inserts them all in a single write; and
 *   • select-all — the header toggle checks every candidate at once.
 *
 * The selection is always reconciled against the live candidate list, so a slug
 * that was just added (and has dropped off the list after refresh) can never
 * linger in the selection or a batch payload.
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
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const [busy, setBusy] = useState<string | null>(null); // one-by-one spinner
  const [batchBusy, setBatchBusy] = useState(false); // batch spinner
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const disabled = candidates.length === 0;

  // Effective selection = the intersection of the ticked slugs with the slugs
  // still on offer; this is what the count and the batch payload use.
  const selectedList = candidates.map((c) => c.analysisSlug).filter((s) => selected.has(s));
  const allSelected = candidates.length > 0 && selectedList.length === candidates.length;

  function toggle(slug: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(slug)) next.delete(slug);
      else next.add(slug);
      return next;
    });
  }

  function selectAllOrClear() {
    setSelected(allSelected ? new Set() : new Set(candidates.map((c) => c.analysisSlug)));
  }

  function close() {
    setOpen(false);
    setSelected(new Set());
  }

  // One-by-one: append a single analysis, drop it from the selection, keep the
  // menu open so more can be added without reopening.
  function addOne(slug: string) {
    const label = candidates.find((c) => c.analysisSlug === slug)?.label;
    setBusy(slug);
    start(async () => {
      const res = await addAnalysisSectionAction({ projectSlug, reportSlug, analysisSlug: slug });
      setBusy(null);
      if (res.ok) {
        if (res.already) toast.info("Already in this report", label);
        else toast.success("Added to report", label);
        setSelected((prev) => {
          const next = new Set(prev);
          next.delete(slug);
          return next;
        });
        router.refresh();
      } else {
        toast.error("Couldn’t add analysis", res.error);
      }
    });
  }

  // Batch: append every selected analysis in one write, then close.
  function addBatch() {
    if (selectedList.length === 0) return;
    const count = selectedList.length;
    setBatchBusy(true);
    start(async () => {
      const res = await addAnalysisSectionsAction({
        projectSlug,
        reportSlug,
        analysisSlugs: selectedList,
      });
      setBatchBusy(false);
      if (res.ok) {
        const skipped = res.skipped > 0 ? ` · ${res.skipped} already in the report` : "";
        if (res.added > 0) {
          toast.success(
            `Added ${res.added} ${res.added === 1 ? "analysis" : "analyses"}`,
            `to this report${skipped}`,
          );
        } else {
          toast.info("Nothing to add", `All ${count} were already in the report`);
        }
        setSelected(new Set());
        setOpen(false);
        router.refresh();
      } else {
        toast.error("Couldn’t add analyses", res.error);
      }
    });
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => (open ? close() : setOpen(true))}
        disabled={disabled}
        className="btn btn-soft h-10 disabled:opacity-50"
        title={
          disabled
            ? "Every verified analysis in this project is already in the report"
            : "Add one or more analyses to this report"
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
            onClick={close}
          />
          <div className="absolute left-0 z-50 mt-1.5 flex max-h-[26rem] w-96 max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-lg border border-border bg-surface shadow-lg fade-in sm:left-auto sm:right-0">
            {/* header: title + select-all / clear toggle */}
            <div className="flex items-center justify-between gap-2 border-b border-border px-3 py-2">
              <p className="text-xs font-medium text-faint">Analyses not yet in this report</p>
              <button
                type="button"
                onClick={selectAllOrClear}
                className="shrink-0 text-xs font-medium text-accent transition-colors hover:underline"
              >
                {allSelected ? "Clear" : "Select all"}
              </button>
            </div>

            {/* candidate rows: checkbox + clickable label + one-by-one quick add */}
            <div className="min-h-0 flex-1 overflow-y-auto">
              {candidates.map((c) => {
                const checked = selected.has(c.analysisSlug);
                return (
                  <div
                    key={c.analysisSlug}
                    className={`flex items-start gap-2.5 px-3 py-2.5 transition-colors ${
                      checked ? "bg-accent-soft" : "hover:bg-surface-2"
                    }`}
                  >
                    <label className="flex min-w-0 flex-1 cursor-pointer items-start gap-2.5">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggle(c.analysisSlug)}
                        className="mt-1 h-4 w-4 shrink-0 accent-[var(--accent)]"
                        aria-label={`Select ${c.label}`}
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium">{c.label}</span>
                        <span className="mono block truncate text-xs text-faint">{c.result}</span>
                      </span>
                    </label>
                    <button
                      type="button"
                      onClick={() => addOne(c.analysisSlug)}
                      disabled={pending}
                      title="Add just this analysis"
                      className="btn btn-ghost h-7 shrink-0 px-2.5 text-xs disabled:opacity-50"
                    >
                      {busy === c.analysisSlug ? "Adding…" : "Add"}
                    </button>
                  </div>
                );
              })}
            </div>

            {/* footer: batch add */}
            <div className="flex items-center justify-between gap-2 border-t border-border px-3 py-2.5">
              <span className="text-xs text-muted">
                {selectedList.length > 0
                  ? `${selectedList.length} selected`
                  : "Tick analyses to batch-add"}
              </span>
              <button
                type="button"
                onClick={addBatch}
                disabled={selectedList.length === 0 || pending}
                className="btn btn-primary h-8 px-3 text-xs disabled:opacity-50"
              >
                {batchBusy
                  ? `Adding ${selectedList.length}…`
                  : `Add selected${selectedList.length > 0 ? ` (${selectedList.length})` : ""}`}
              </button>
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}
