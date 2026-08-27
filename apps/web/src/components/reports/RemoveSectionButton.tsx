"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/ui/Icon";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { useToast } from "@/components/ui/Toast";
import { removeReportSectionAction } from "@/app/(app)/reports/actions";

/**
 * RemoveSectionButton — drop one analysis section from a report. Clicking opens
 * a centered confirmation modal (not an inline button swap) so a stray click
 * doesn't silently alter the document; the section's underlying analysis is
 * untouched, only its inclusion in the report. Failures surface in the dialog.
 */
export function RemoveSectionButton({
  projectSlug,
  reportSlug,
  sectionId,
  label,
}: {
  projectSlug: string;
  reportSlug: string;
  sectionId: string;
  label: string;
}) {
  const router = useRouter();
  const toast = useToast();
  const [pending, start] = useTransition();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function remove() {
    setError(null);
    start(async () => {
      const res = await removeReportSectionAction({ projectSlug, reportSlug, sectionId });
      if (res.ok) {
        setOpen(false);
        toast.success("Section removed", label);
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
        className="btn btn-ghost h-8 px-2.5 text-xs"
        title={`Remove ${label} from this report`}
      >
        <Icon name="x" size={14} /> Remove
      </button>
      <ConfirmDialog
        open={open}
        onClose={() => setOpen(false)}
        onConfirm={remove}
        pending={pending}
        error={error}
        title="Remove this section?"
        confirmLabel="Remove section"
        busyLabel="Removing…"
        description={
          <>
            Removes <span className="font-medium text-text">{label}</span> from this report. The
            underlying analysis is untouched — only its inclusion here.
          </>
        }
      />
    </>
  );
}
