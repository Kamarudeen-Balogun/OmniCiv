"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/ui/Icon";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { useToast } from "@/components/ui/Toast";
import { deleteMaterialAction } from "@/app/(app)/materials/actions";

/**
 * DeleteMaterialButton — permanently remove a workspace-owned material. Clicking
 * opens a centered confirmation modal (not an inline button swap) so a stray
 * click can't destroy a spec sheet; on success the page navigates back to the
 * library. Only rendered for owned materials, but the server re-checks
 * ownership, and a real failure is surfaced in the dialog rather than hidden.
 */
export function DeleteMaterialButton({ slug }: { slug: string }) {
  const router = useRouter();
  const toast = useToast();
  const [pending, start] = useTransition();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function remove() {
    setError(null);
    start(async () => {
      const res = await deleteMaterialAction(slug);
      if (res.ok) {
        setOpen(false);
        toast.success("Material deleted");
        router.push("/materials");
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
        className="btn btn-ghost h-9 px-3 text-xs text-danger hover:bg-danger/10"
      >
        <Icon name="x" size={14} /> Delete
      </button>
      <ConfirmDialog
        open={open}
        onClose={() => setOpen(false)}
        onConfirm={remove}
        pending={pending}
        error={error}
        title="Delete this material?"
        confirmLabel="Delete material"
        busyLabel="Deleting…"
        description="This permanently removes the material and its spec sheet from your workspace library. Analyses that already used it keep their saved inputs — a report never recomputes."
      />
    </>
  );
}
