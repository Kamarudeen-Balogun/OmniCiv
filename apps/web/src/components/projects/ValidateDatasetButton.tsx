"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/ui/Icon";
import { useToast } from "@/components/ui/Toast";
import { validateDatasetAction } from "@/app/(app)/projects/[id]/data/actions";
import type { DatasetStatus } from "@/lib/data/projects";

/** The outcome of one Validate run, for the row to render inline. */
export type DatasetValidationOutcome = {
  status: DatasetStatus;
  method: string | null;
  rowsChecked: number;
  rowsValid: number;
  rowsSkipped: number;
  warnings: string[];
  reason: string | null;
};

/**
 * "Validate" for one dataset row. Runs the stored rows against the
 * calculation method the dataset's kind points to (server action) and hands
 * the outcome back to the row, which renders the summary inline. The status
 * chip moves at once from the outcome; router.refresh() re-seeds from the
 * server so the chip — and the dashboard's Needs attention — stay true.
 * Editor-only on the server: a viewer gets the honest permission error
 * back instead of a silent no-op.
 */
export function ValidateDatasetButton({
  projectSlug,
  datasetSlug,
  datasetName,
  onResult,
}: {
  projectSlug: string;
  datasetSlug: string;
  datasetName: string;
  onResult: (outcome: DatasetValidationOutcome | null, error?: string) => void;
}) {
  const router = useRouter();
  const toast = useToast();
  const [pending, startTransition] = useTransition();

  return (
    <button
      type="button"
      disabled={pending}
      aria-label={`Validate ${datasetName}`}
      onClick={() => {
        startTransition(async () => {
          const res = await validateDatasetAction({ projectSlug, datasetSlug });
          if (!res.ok) {
            onResult(null, res.error);
            toast.error("Validation failed", res.error);
            return;
          }
          const outcome: DatasetValidationOutcome = {
            status: res.status,
            method: res.method,
            rowsChecked: res.rowsChecked,
            rowsValid: res.rowsValid,
            rowsSkipped: res.rowsSkipped,
            warnings: res.warnings,
            reason: res.reason,
          };
          onResult(outcome);
          if (res.status === "Validated") {
            toast.success(
              "Dataset validated",
              `${res.rowsValid} of ${res.rowsChecked} rows fit the ${res.method ?? "method"} schema${
                res.rowsSkipped > 0 ? `, ${res.rowsSkipped} skipped` : ""
              }.`,
            );
          } else {
            toast.error("Dataset failed validation", res.reason ?? "The rows don't fit the method.");
          }
          router.refresh();
        });
      }}
      className="btn btn-soft h-8 w-8 shrink-0 p-0"
      title="Validate"
    >
      {pending ? (
        <Icon name="activity" size={15} className="animate-spin" />
      ) : (
        <Icon name="check" size={15} className="text-success" />
      )}
    </button>
  );
}
