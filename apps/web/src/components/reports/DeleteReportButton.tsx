"use client";

import { useState, useTransition } from "react";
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
}: {
  projectSlug: string;
  reportSlug: string;
}) {
  const router = useRouter();
  const toast = useToast();
  const [pending, start] = useTransition();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function remove() {
    setError(null);
    start(async () => {
      const res = await deleteReportAction({ projectSlug, reportSlug });
      if (res.ok) {
        setOpen(false);
        toast.success("Report deleted");
        router.push(`/projects/${projectSlug}/reports` as Route);
        router.refresh();
      } else {
        setError(res.error);
      }
    });
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setError(null);
          setOpen(true);
        }}
        className="btn btn-ghost h-9 text-danger hover:bg-danger/10"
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
        busyLabel="Deleting…"
        description="This permanently removes the report and all of its sections. The source analyses are not affected — only this compiled document."
      />
    </>
  );
}
