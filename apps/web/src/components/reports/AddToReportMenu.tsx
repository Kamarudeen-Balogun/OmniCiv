"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/ui/Icon";
import { useToast } from "@/components/ui/Toast";
import {
  listProjectReportsAction,
  createReportFromAnalysisAction,
  addAnalysisSectionAction,
} from "@/app/(app)/reports/actions";

/**
 * AddToReportMenu — the control behind "Add to report" on an analysis. It fixes
 * the old dead-end (which just navigated to /reports and added nothing): here you
 * either name a NEW report seeded with this analysis, or drop the analysis into
 * an EXISTING report in the same project. Either way it lands you on the report
 * so you can see it was added. Reusable from the analysis detail page and the
 * wizard's post-save panel.
 */
type ExistingReport = { slug: string; title: string; sections: number };

export function AddToReportMenu({
  projectSlug,
  analysisSlug,
  label,
  size = "md",
  align = "right",
  tone = "primary",
}: {
  projectSlug: string;
  analysisSlug: string;
  /** Section label override (defaults server-side to the test type). */
  label?: string;
  size?: "sm" | "md";
  align?: "left" | "right";
  /** Trigger button style — `soft` when it sits beside another primary action. */
  tone?: "primary" | "soft";
}) {
  const router = useRouter();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [reports, setReports] = useState<ExistingReport[] | null>(null);
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  // Which write is running — one flag per action, plain useState. This used
  // to be a shared useTransition, whose pending flag only clears once the
  // navigation's server render settles (see CreateClassForm): after a
  // successful create the whole menu stayed disabled on "Creating…" long
  // after the report existed.
  const [creating, setCreating] = useState(false);
  const [addingSlug, setAddingSlug] = useState<string | null>(null);
  const pending = creating || addingSlug !== null;
  const loadedFor = useRef<string | null>(null);

  // Load the project's existing reports the first time the menu opens.
  useEffect(() => {
    if (!open || loadedFor.current === projectSlug) return;
    loadedFor.current = projectSlug;
    listProjectReportsAction(projectSlug)
      .then(setReports)
      .catch(() => setReports([]));
  }, [open, projectSlug]);

  function goTo(reportSlug: string) {
    setOpen(false);
    router.push(`/projects/${projectSlug}/reports/${reportSlug}`);
  }

  async function createNew() {
    if (creating) return;
    setError(null);
    setCreating(true);
    try {
      const res = await createReportFromAnalysisAction({
        projectSlug,
        analysisSlug,
        title: name.trim() || undefined,
      });
      if (res.ok) {
        toast.success("Report created", "Seeded with this analysis.");
        goTo(res.reportSlug);
      } else {
        setError(res.error);
        toast.error("Couldn’t create report", res.error);
      }
    } finally {
      setCreating(false);
    }
  }

  async function addTo(reportSlug: string, reportTitle: string) {
    if (addingSlug) return;
    setError(null);
    setAddingSlug(reportSlug);
    try {
      const res = await addAnalysisSectionAction({ projectSlug, reportSlug, analysisSlug, label });
      if (res.ok) {
        if (res.already) toast.info("Already in this report", reportTitle);
        else toast.success("Added to report", reportTitle);
        goTo(reportSlug);
      } else {
        setError(res.error);
        toast.error("Couldn’t add analysis", res.error);
      }
    } finally {
      setAddingSlug(null);
    }
  }

  const h = size === "sm" ? "h-9 text-xs" : "h-10 text-sm";

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={`btn ${tone === "soft" ? "btn-soft" : "btn-primary"} ${h}`}
      >
        <Icon name="plus" size={size === "sm" ? 15 : 16} /> Add to report
        <Icon name="chevron-down" size={14} className="opacity-70" />
      </button>

      {open ? (
        <>
          <button
            type="button"
            aria-label="Close menu"
            className="fixed inset-0 z-40 cursor-default"
            onClick={() => setOpen(false)}
          />
          <div
            className={`absolute ${align === "right" ? "right-0" : "left-0"} z-50 mt-1.5 w-72 overflow-hidden rounded-lg border border-border bg-surface shadow-lg fade-in`}
          >
            {/* Create a new report seeded with this analysis */}
            <div className="border-b border-border p-3">
              <label className="mb-1.5 block text-xs font-medium text-faint">New report</label>
              <div className="flex gap-1.5">
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") createNew();
                  }}
                  placeholder="Report name (optional)"
                  className="input h-9 flex-1 text-sm"
                  disabled={pending}
                />
                <button
                  type="button"
                  onClick={createNew}
                  disabled={pending}
                  className="btn btn-primary h-9 shrink-0 px-3 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {creating ? (
                    <>
                      <Icon name="activity" size={15} className="animate-spin" /> Creating…
                    </>
                  ) : (
                    <>
                      <Icon name="plus" size={15} /> Create
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Or append to an existing report in this project */}
            <div className="max-h-64 overflow-y-auto">
              <p className="px-3 pb-1 pt-2.5 text-xs font-medium text-faint">Add to existing</p>
              {reports === null ? (
                <p className="px-3 py-3 text-xs text-muted">Loading…</p>
              ) : reports.length === 0 ? (
                <p className="px-3 py-3 text-xs text-muted">No reports yet — name one above to create your first</p>
              ) : (
                reports.map((r) => (
                  <button
                    key={r.slug}
                    type="button"
                    onClick={() => addTo(r.slug, r.title)}
                    disabled={pending}
                    className="flex w-full items-center gap-2.5 px-3 py-2 text-left transition-colors hover:bg-surface-2 disabled:opacity-50"
                  >
                    <span className="grid h-7 w-7 shrink-0 place-items-center rounded-md bg-info-soft text-info">
                      <Icon name="reports" size={14} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm">{r.title}</span>
                      <span className="block text-xs text-faint">
                        {r.sections} {r.sections === 1 ? "section" : "sections"}
                      </span>
                    </span>
                    {addingSlug === r.slug ? (
                      <span className="inline-flex shrink-0 items-center gap-1 text-xs text-muted">
                        <Icon name="activity" size={14} className="animate-spin" /> Adding…
                      </span>
                    ) : (
                      <Icon name="plus" size={14} className="shrink-0 text-faint" />
                    )}
                  </button>
                ))
              )}
            </div>

            {error ? (
              <p className="border-t border-border px-3 py-2 text-xs text-danger">{error}</p>
            ) : null}
          </div>
        </>
      ) : null}
    </div>
  );
}
