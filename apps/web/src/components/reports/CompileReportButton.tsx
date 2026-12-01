"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/ui/Icon";
import { useToast } from "@/components/ui/Toast";
import { createCombinedReportAction, createReportAction } from "@/app/(app)/reports/actions";

/**
 * CompileReportButton — the project Reports tab's "Compile report" action, now
 * live. Opens a small form: name the report (defaults to a combined-report
 * title) and choose whether to seed it with every verified analysis in the
 * project (the combined report the product promises) or start empty and add
 * analyses later. On success it opens the new report.
 */
export function CompileReportButton({
  projectSlug,
  projectName,
  analysisCount,
}: {
  projectSlug: string;
  projectName: string;
  analysisCount: number;
}) {
  const router = useRouter();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [includeAll, setIncludeAll] = useState(true);
  const [error, setError] = useState<string | null>(null);
  // Plain useState, not useTransition — a transition's pending flag only
  // clears once the navigation's server render settles (see CreateClassForm).
  const [status, setStatus] = useState<"idle" | "busy" | "done">("idle");
  const pending = status !== "idle";

  const defaultName = `${projectName} — combined report`;
  const seed = includeAll && analysisCount > 0;

  async function compile() {
    if (status !== "idle") return;
    setError(null);
    setStatus("busy");
    const title = name.trim() || defaultName;
    const res = seed
      ? await createCombinedReportAction({ projectSlug, title })
      : await createReportAction({ projectSlug, title });
    if (res.ok) {
      setOpen(false);
      toast.success(
        seed ? "Report compiled" : "Report created",
        seed
          ? `${title} · ${analysisCount} ${analysisCount === 1 ? "section" : "sections"}`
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
          <div className="absolute left-0 z-50 mt-1.5 w-80 max-w-[calc(100vw-2rem)] overflow-hidden rounded-lg border border-border bg-surface p-3 shadow-lg fade-in sm:left-auto sm:right-0">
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
                checked={seed}
                onChange={(e) => setIncludeAll(e.target.checked)}
                disabled={pending || analysisCount === 0}
                className="mt-0.5 h-4 w-4"
              />
              <span>
                Include all {analysisCount} {analysisCount === 1 ? "analysis" : "analyses"}
                <span className="block text-xs text-faint">
                  {analysisCount === 0
                    ? "No verified analyses yet — the report starts empty."
                    : seed
                      ? "One section per verified analysis in this project."
                      : "Start empty — add analyses later."}
                </span>
              </span>
            </label>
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
