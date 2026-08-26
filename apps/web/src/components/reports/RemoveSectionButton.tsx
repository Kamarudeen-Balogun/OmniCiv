"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/ui/Icon";
import { removeReportSectionAction } from "@/app/(app)/reports/actions";

/**
 * RemoveSectionButton — drop one analysis section from a report. Two-step
 * (click → confirm) so a stray click doesn't silently alter the document; the
 * section's underlying analysis is untouched, only its inclusion in the report.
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
  const [pending, start] = useTransition();
  const [confirm, setConfirm] = useState(false);

  function remove() {
    start(async () => {
      const res = await removeReportSectionAction({ projectSlug, reportSlug, sectionId });
      if (res.ok) router.refresh();
      setConfirm(false);
    });
  }

  if (!confirm) {
    return (
      <button
        type="button"
        onClick={() => setConfirm(true)}
        className="btn btn-ghost h-8 px-2.5 text-xs"
        title={`Remove ${label} from this report`}
      >
        <Icon name="x" size={14} /> Remove
      </button>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5">
      <button
        type="button"
        onClick={remove}
        disabled={pending}
        className="btn btn-primary h-8 px-2.5 text-xs"
      >
        {pending ? "Removing…" : "Confirm"}
      </button>
      <button
        type="button"
        onClick={() => setConfirm(false)}
        disabled={pending}
        className="btn btn-ghost h-8 px-2.5 text-xs"
      >
        Cancel
      </button>
    </span>
  );
}
