"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Route } from "next";
import { Icon } from "@/components/ui/Icon";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { useToast } from "@/components/ui/Toast";
import { deleteAnalysisAction } from "@/app/(app)/projects/[id]/analyses/[analysisId]/actions";

/**
 * DeleteAnalysisButton — permanently remove one analysis (its results,
 * worked steps, provenance and plots go with it; its variations survive
 * and lose only the baseline link; reports that embed it keep their own
 * snapshot). Added 2026-12-01: there was no delete control for an analysis
 * anywhere, so a what-if variation could not be removed at all.
 *
 * Clicking opens a centered confirmation modal (not an inline button swap);
 * on success the page navigates back to the project's analyses list. A real
 * failure is surfaced inside the dialog.
 */
export function DeleteAnalysisButton({
  projectSlug,
  analysisSlug,
}: {
  projectSlug: string;
  analysisSlug: string;
}) {
  const router = useRouter();
  const toast = useToast();
  // Plain useState, not useTransition — a transition's pending flag only
  // clears once the navigation's server render settles (see CreateClassForm).
  const [status, setStatus] = useState<"idle" | "busy" | "done">("idle");
  const pending = status !== "idle";
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function remove() {
    if (status !== "idle") return;
    setError(null);
    setStatus("busy");
    const res = await deleteAnalysisAction({ projectSlug, analysisSlug });
    if (res.ok) {
      setOpen(false);
      toast.success("Analysis deleted");
      setStatus("done");
      // Push alone — never follow it with router.refresh(). The refresh
      // re-renders the CURRENT (now deleted) route and cancels/leaves the
      // navigation (same defect class as the project delete, 2026-12-01).
      // The push itself fetches fresh data for the analyses list.
      router.push(`/projects/${projectSlug}/analyses` as Route);
    } else {
      setError(res.error);
      setStatus("idle");
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setError(null);
          setOpen(true);
          // Warm the analyses list while the member reads the warning — the
          // push after delete fetches the force-dynamic list's RSC payload,
          // and the prefetch lets it land at once instead of fetching cold.
          router.prefetch(`/projects/${projectSlug}/analyses` as Route);
        }}
        className="btn btn-ghost h-9 text-danger hover:bg-danger/10"
        title="Delete this analysis"
      >
        <Icon name="x" size={15} /> Delete
      </button>
      <ConfirmDialog
        open={open}
        onClose={() => setOpen(false)}
        onConfirm={remove}
        pending={pending}
        error={error}
        title="Delete this analysis?"
        confirmLabel="Delete analysis"
        busyLabel={status === "done" ? "Deleted — going back…" : "Deleting…"}
        description="This permanently removes the analysis, its results, worked steps and plots. Variations of it keep their numbers and lose only the baseline link; reports that embed it keep their own snapshot."
      />
    </>
  );
}
