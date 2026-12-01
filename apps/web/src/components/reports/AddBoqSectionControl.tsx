"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/ui/Icon";
import { useToast } from "@/components/ui/Toast";
import { addBoqSectionAction } from "@/app/(app)/reports/actions";

/**
 * AddBoqSectionControl — the header button that adds the report's single
 * Bill of Quantities section (empty, NGN). Disabled once a bill exists —
 * the bill is edited in place, never duplicated.
 */
export function AddBoqSectionControl({
  projectSlug,
  reportSlug,
  hasBoq,
}: {
  projectSlug: string;
  reportSlug: string;
  hasBoq: boolean;
}) {
  const router = useRouter();
  const toast = useToast();
  const [pending, start] = useTransition();
  const [busy, setBusy] = useState(false);

  function add() {
    setBusy(true);
    start(async () => {
      const res = await addBoqSectionAction({ projectSlug, reportSlug });
      setBusy(false);
      if (res.ok) {
        if (res.already) toast.info("Bill already exists", "This report already has a bill of quantities.");
        else toast.success("Bill added", "Add lines priced from the project's saved analyses.");
        router.refresh();
      } else {
        toast.error("Couldn’t add bill", res.error);
      }
    });
  }

  return (
    <button
      type="button"
      onClick={add}
      disabled={hasBoq || pending}
      className="btn btn-soft h-10 disabled:opacity-50"
      title={
        hasBoq
          ? "This report already has a bill of quantities"
          : "Add a bill of quantities priced from saved analyses"
      }
    >
      <Icon name="table" size={16} /> {busy ? "Adding…" : "Add bill of quantities"}
    </button>
  );
}
