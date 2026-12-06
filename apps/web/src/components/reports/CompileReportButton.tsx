"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/ui/Icon";
import { useToast } from "@/components/ui/Toast";
import { createCombinedReportAction, createReportAction } from "@/app/(app)/reports/actions";

/**
 * CompileReportButton — the project Reports tab's "Compile report" action, now
 * live. Opens a small form: name the report (defaults to a combined-report
 * title) and choose which verified analyses seed it — all of them, a picked
 * subset, or none (start empty and add analyses later). On success it opens
 * the new report.
 *
 * Polish P5 (2026-12-06): the compile used to offer only include-all or
 * start-empty — a QS compiling a report for one analysis had to take all 9
 * or build it up by hand. The picker lists exactly the analyses a compile
 * can include (a snapshot carried, oldest first), all selected by default;
 * unchecking narrows the compile to the chosen ones. The list scrolls
 * inside the popover, never pushing the page down.
 */
export function CompileReportButton({
  projectSlug,
  projectName,
  analyses,
}: {
  projectSlug: string;
  projectName: string;
  /** Compilable analyses — a snapshot carried, oldest first (fetchCompilableAnalyses). */
  analyses: { slug: string; label: string }[];
}) {
  const router = useRouter();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  // Selected slugs, in list order. All selected by default — the compile
  // covers the whole project unless the member narrows it.
  const [selected, setSelected] = useState<string[]>(() => analyses.map((a) => a.slug));
  const [error, setError] = useState<string | null>(null);
  // Plain useState, not useTransition — a transition's pending flag only
  // clears once the navigation's server render settles (see CreateClassForm).
  const [status, setStatus] = useState<"idle" | "busy" | "done">("idle");
  const pending = status !== "idle";

  const analysisCount = analyses.length;
  const allSelected = analysisCount > 0 && selected.length === analysisCount;
  const seed = selected.length > 0;
  const defaultName = `${projectName} — combined report`;

  const toggleAll = () => {
    setSelected(allSelected ? [] : analyses.map((a) => a.slug));
  };
  const toggleOne = (slug: string) => {
    setSelected((prev) =>
      prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug],
    );
  };

  async function compile() {
    if (status !== "idle") return;
    setError(null);
    setStatus("busy");
    const title = name.trim() || defaultName;
    const res = seed
      ? allSelected
        ? await createCombinedReportAction({ projectSlug, title })
        : await createCombinedReportAction({ projectSlug, title, analysisSlugs: selected })
      : await createReportAction({ projectSlug, title });
    if (res.ok) {
      setOpen(false);
      toast.success(
        seed ? "Report compiled" : "Report created",
        seed
          ? `${title} · ${res.sections ?? selected.length} ${(res.sections ?? selected.length) === 1 ? "section" : "sections"}`
          : title,
      );
      setStatus("done");
      router.push(`/projects/${res.projectSlug}/reports/${res.reportSlug}`);
    } else {
      setError(res.error);
      setStatus("idle");
    }
  }

  return (
    <div className="relative shrink-0">
      <button type="button" onClick={() => setOpen((v) => !v)} className="btn btn-primary h-10">
        <Icon name="plus" size={16} /> Compile report
      </button>

      {open ? (
        <>
          <button
            type="button"
            aria-label="Close"
            className="fixed inset-0 z-40 cursor-default"
            onClick={() => setOpen(false)}
          />
          {/* Right-anchored on every width: the button sits at the header's
              right edge, so a left-anchored popover ran off the screen on
              phones (the 320px panel started at the button and extended
              right, past the viewport). */}
          <div className="absolute right-0 z-50 mt-1.5 w-80 max-w-[calc(100vw-2rem)] overflow-hidden rounded-lg border border-border bg-surface p-3 shadow-lg fade-in">
            <label className="mb-1.5 block text-xs font-medium text-faint">Report name</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") compile();
              }}
              placeholder={defaultName}
              className="input h-9 w-full text-sm"
              disabled={pending}
            />
            <label className="mt-3 flex items-start gap-2.5 text-sm">
              <input
                type="checkbox"
                checked={allSelected}
                onChange={toggleAll}
                disabled={pending || analysisCount === 0}
                className="mt-0.5 h-4 w-4"
              />
              <span>
                Include all {analysisCount} {analysisCount === 1 ? "analysis" : "analyses"}
                <span className="block text-xs text-faint">
                  {analysisCount === 0
                    ? "No verified analyses yet — the report starts empty."
                    : seed
                      ? allSelected
                        ? "One section per verified analysis in this project."
                        : `${selected.length} of ${analysisCount} selected — uncheck to narrow it further.`
                      : "Start empty — add analyses later."}
                </span>
              </span>
            </label>
            {analysisCount > 0 ? (
              <ul className="mt-2 max-h-56 space-y-1 overflow-y-auto rounded-md border border-border bg-surface-2/40 p-1.5">
                {analyses.map((a) => (
                  <li key={a.slug}>
                    <label className="flex cursor-pointer items-center gap-2.5 rounded px-1.5 py-1.5 text-sm hover:bg-surface">
                      <input
                        type="checkbox"
                        checked={selected.includes(a.slug)}
                        onChange={() => toggleOne(a.slug)}
                        disabled={pending}
                        className="h-4 w-4 shrink-0"
                      />
                      <span className="min-w-0 truncate">{a.label}</span>
                    </label>
                  </li>
                ))}
              </ul>
            ) : null}
            {error ? <p className="mt-2 text-xs text-danger">{error}</p> : null}
            <button
              type="button"
              onClick={compile}
              disabled={pending}
              className="btn btn-primary mt-3 h-9 w-full"
            >
              {status === "done" ? "Compiled — opening…" : status === "busy" ? "Compiling…" : "Compile report"}
            </button>
          </div>
        </>
      ) : null}
    </div>
  );
}
