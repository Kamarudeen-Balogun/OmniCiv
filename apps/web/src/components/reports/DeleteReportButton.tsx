"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Route } from "next";
import { Icon } from "@/components/ui/Icon";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { useToast } from "@/components/ui/Toast";
import { deleteReportAction } from "@/app/(app)/reports/actions";

/**
 * DeleteReportButton — permanently remove a whole report (its sections go with
 * it; the source analyses do not). Clicking opens a centered confirmation
 * modal (not an inline button swap); on success the page navigates back to the
 * project's reports list. A real failure is surfaced inside the dialog.
 */
export function DeleteReportButton({
  projectSlug,
  reportSlug,
  isSealed,
}: {
  projectSlug: string;
  reportSlug: string;
  /** A sealed report is the source of truth and can never be deleted — the
   *  button renders disabled with the reason instead of opening a dialog
   *  that could only fail. The server guard is the backstop. */
  isSealed?: boolean;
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
    const res = await deleteReportAction({ projectSlug, reportSlug });
    if (res.ok) {
      setOpen(false);
      toast.success("Report deleted");
      setStatus("done");
      // Push alone — never follow it with router.refresh(). The refresh
      // re-renders the CURRENT (now deleted) route and cancels/leaves the
      // navigation (same defect class as the project delete, 2026-12-01).
      // The push itself fetches fresh data for the reports list.
      router.push(`/projects/${projectSlug}/reports` as Route);
    } else {
      setError(res.error);
      setStatus("idle");
    }
  }

  if (isSealed) {
    return (
      <div>
        <button
          type="button"
          disabled
          className="btn btn-ghost h-11 text-danger opacity-50"
          title="Sealed reports cannot be deleted — archive it instead"
        >
          <Icon name="x" size={15} /> Delete
        </button>
        <p className="mt-2 text-sm text-muted">
          Sealed reports are the source of truth and cannot be deleted — archive it instead.
        </p>
      </div>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setError(null);
          setOpen(true);
          // Warm the reports list while the member reads the warning —
          // same cold-push lag as the project delete (see
          // DeleteProjectButton): the push after delete fetches the
          // force-dynamic list's RSC payload, and the prefetch lets it
          // land at once instead of fetching cold.
          router.prefetch(`/projects/${projectSlug}/reports` as Route);
        }}
        className="btn btn-ghost h-11 text-danger hover:bg-danger/10"
        title="Delete this report"
      >
        <Icon name="x" size={15} /> Delete
      </button>
      <ConfirmDialog
        open={open}
        onClose={() => setOpen(false)}
        onConfirm={remove}
        pending={pending}
        error={error}
        title="Delete this report?"
        confirmLabel="Delete report"
        busyLabel={status === "done" ? "Deleted — going back…" : "Deleting…"}
        description="This permanently removes the report and all of its sections. The source analyses are not affected — only this compiled document."
      />
    </>
  );
}
