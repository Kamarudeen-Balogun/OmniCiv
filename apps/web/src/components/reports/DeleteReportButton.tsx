"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { Route } from "next";
import { Icon } from "@/components/ui/Icon";
import { deleteReportAction } from "@/app/(app)/reports/actions";

/**
 * DeleteReportButton — permanently remove a whole report (its sections go with
 * it; the source analyses do not). Two-step (click → confirm); on success the
 * page navigates back to the project's reports list. Errors are surfaced inline.
 */
export function DeleteReportButton({
  projectSlug,
  reportSlug,
}: {
  projectSlug: string;
  reportSlug: string;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function remove() {
    setError(null);
    start(async () => {
      const res = await deleteReportAction({ projectSlug, reportSlug });
      if (res.ok) {
        router.push(`/projects/${projectSlug}/reports` as Route);
        router.refresh();
      } else {
        setError(res.error);
        setConfirm(false);
      }
    });
  }

  if (confirm) {
    return (
      <span className="inline-flex items-center gap-1.5">
        <button
          type="button"
          onClick={remove}
          disabled={pending}
          className="btn h-9 bg-danger px-3 text-sm font-medium text-white hover:opacity-90 disabled:opacity-60"
        >
          {pending ? "Deleting…" : "Confirm delete"}
        </button>
        <button
          type="button"
          onClick={() => setConfirm(false)}
          disabled={pending}
          className="btn btn-ghost h-9 px-3 text-sm"
        >
          Cancel
        </button>
      </span>
    );
  }

  return (
    <button
      type="button"
      onClick={() => setConfirm(true)}
      className="btn btn-ghost h-9 text-danger hover:bg-danger/10"
      title={error ?? "Delete this report"}
    >
      <Icon name="x" size={15} /> Delete
    </button>
  );
}
