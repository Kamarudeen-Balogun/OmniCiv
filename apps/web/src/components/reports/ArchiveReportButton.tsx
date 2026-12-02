"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { useToast } from "@/components/ui/Toast";
import { archiveReportAction, unarchiveReportAction } from "@/app/(app)/reports/actions";

/**
 * ArchiveReportButton — hide a report from the reports lists (Archive) or
 * bring it back (Bring back). Archiving never touches the report's status:
 * a sealed report stays sealed, a draft stays a draft, and the share link
 * keeps working — it is tidiness, not deletion. Clicking opens a centered
 * confirmation modal (not an inline button swap); on success the page stays
 * put and refreshes so the archived banner + Manage card re-render. A real
 * failure is surfaced inside the dialog.
 */
export function ArchiveReportButton({
  projectSlug,
  reportSlug,
  archived,
}: {
  projectSlug: string;
  reportSlug: string;
  archived: boolean;
}) {
  const router = useRouter();
  const toast = useToast();
  // Plain useState, not useTransition — same reason as DeleteReportButton:
  // the pending flag only clears once the server render settles.
  const [status, setStatus] = useState<"idle" | "busy" | "done">("idle");
  const pending = status !== "idle";
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run() {
    if (status !== "idle") return;
    setError(null);
    setStatus("busy");
    const res = archived
      ? await unarchiveReportAction({ projectSlug, reportSlug })
      : await archiveReportAction({ projectSlug, reportSlug });
    if (res.ok) {
      setOpen(false);
      toast.success(archived ? "Report back in the lists" : "Report archived");
      setStatus("done");
      // No navigation here (unlike Delete): the page stays put, so refresh
      // the server render to show the new archived state at once.
      router.refresh();
      setStatus("idle");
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
        }}
        className="btn btn-soft h-11"
        title={archived ? "Bring this report back to the reports lists" : "Hide this report from the reports lists"}
      >
        {archived ? "Bring back" : "Archive"}
      </button>
      <ConfirmDialog
        open={open}
        onClose={() => setOpen(false)}
        onConfirm={run}
        pending={pending}
        error={error}
        title={archived ? "Bring this report back?" : "Archive this report?"}
        confirmLabel={archived ? "Bring back" : "Archive report"}
        busyLabel={status === "done" ? "Done…" : archived ? "Bringing back…" : "Archiving…"}
        description={
          archived
            ? "This returns the report to the reports lists in its exact prior state — same status, same seal, same share link."
            : "This hides the report from the reports lists. Nothing is deleted — its status, seal and share link stay exactly as they are, and you can bring it back any time."
        }
      />
    </>
  );
}
