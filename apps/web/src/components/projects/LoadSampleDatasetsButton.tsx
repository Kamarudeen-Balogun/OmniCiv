"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/ui/Icon";
import { useToast } from "@/components/ui/Toast";
import { loadSampleDatasetsAction } from "@/app/(app)/projects/[id]/data/actions";

/**
 * "Load sample datasets" — the Data tab's empty-state button (shutdown
 * re-run improvement, Ibrahim). Loads the labelled sample datasets for
 * this project's template (its own department's samples, or at most two
 * generic ones when the department has none yet) so a user can see what a
 * validated BH-03-style record looks like before uploading their own.
 * Samples are ordinary datasets: labelled "Sample — …", deletable, and
 * never loaded twice.
 */
export function LoadSampleDatasetsButton({ projectSlug }: { projectSlug: string }) {
  const router = useRouter();
  const toast = useToast();
  const [loading, setLoading] = useState(false);

  async function load() {
    if (loading) return;
    setLoading(true);
    try {
      const res = await loadSampleDatasetsAction({ projectSlug });
      if (!res.ok) {
        toast.error("Could not load the samples", res.error ?? "Try again.");
        return;
      }
      if (res.loaded.length > 0) {
        toast.success(
          "Sample datasets loaded",
          `${res.loaded.length} sample${res.loaded.length === 1 ? "" : "s"} — run Validate on one to see the validated state. They delete like any dataset.`,
        );
      } else {
        toast.success("Samples already loaded", "The sample datasets are already in this project.");
      }
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      onClick={() => void load()}
      disabled={loading}
      className="btn btn-soft h-11 px-5 disabled:opacity-60"
    >
      <Icon name="table" size={16} className={loading ? "animate-spin" : ""} />
      {loading ? "Loading samples…" : "Load sample datasets"}
    </button>
  );
}
