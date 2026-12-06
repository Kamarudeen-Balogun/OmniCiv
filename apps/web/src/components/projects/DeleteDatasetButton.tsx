"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/ui/Icon";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { useToast } from "@/components/ui/Toast";
import { deleteDatasetAction } from "@/app/(app)/projects/[id]/data/actions";

/**
 * DeleteDatasetButton — permanently remove one dataset (its stored rows go
 * with it). Added 2026-12-06: there was no delete control for a dataset
 * anywhere, so a wrong or stale upload could not be removed at all.
 *
 * Clicking opens a centered confirmation modal (not an inline button swap);
 * on success the Data tab list refreshes in place. Analyses made from the
 * dataset keep their numbers and lose only the dataset link (the server
 * unlinks them before deleting). A real failure is surfaced inside the
 * dialog.
 */
export function DeleteDatasetButton({
  projectSlug,
  datasetSlug,
  datasetName,
}: {
  projectSlug: string;
  datasetSlug: string;
  datasetName: string;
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
    const res = await deleteDatasetAction({ projectSlug, datasetSlug });
    if (res.ok) {
      setOpen(false);
      toast.success(
        "Dataset deleted",
        res.unlinked > 0
          ? `"${res.name}" is gone. ${res.unlinked} ${res.unlinked === 1 ? "analysis" : "analyses"} made from it kept ${res.unlinked === 1 ? "its" : "their"} numbers and lost only the dataset link.`
          : `"${res.name}" is gone.`,
      );
      setStatus("done");
      // Same page, list re-render: the action revalidated the Data tab,
      // so a refresh re-fetches the server list with the row gone.
      router.refresh();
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
        className="btn btn-ghost h-8 w-8 shrink-0 p-0 text-danger hover:bg-danger/10"
        title="Delete this dataset"
        aria-label={`Delete ${datasetName}`}
      >
        <Icon name="x" size={15} />
      </button>
      <ConfirmDialog
        open={open}
        onClose={() => setOpen(false)}
        onConfirm={remove}
        pending={pending}
        error={error}
        title="Delete this dataset?"
        confirmLabel="Delete dataset"
        busyLabel={status === "done" ? "Deleted" : "Deleting…"}
        description="This permanently removes the dataset and its stored rows. Analyses made from it keep their numbers and lose only the dataset link."
      />
    </>
  );
}
