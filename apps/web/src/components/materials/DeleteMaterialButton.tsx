"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/ui/Icon";
import { deleteMaterialAction } from "@/app/(app)/materials/actions";

/**
 * DeleteMaterialButton — permanently remove a workspace-owned material. Two-step
 * (click → confirm) so a stray click can't destroy a spec sheet; on success the
 * page navigates back to the library. Only rendered for owned materials, but the
 * server re-checks ownership, and a real failure is surfaced rather than hidden.
 */
export function DeleteMaterialButton({ slug }: { slug: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function remove() {
    setError(null);
    start(async () => {
      const res = await deleteMaterialAction(slug);
      if (res.ok) {
        router.push("/materials");
        router.refresh();
      } else {
        setError(res.error);
        setConfirm(false);
      }
    });
  }

  return (
    <div className="flex flex-col items-end gap-1">
      {confirm ? (
        <span className="inline-flex items-center gap-1.5">
          <button
            type="button"
            onClick={remove}
            disabled={pending}
            className="btn h-9 bg-danger px-3 text-xs font-medium text-white hover:opacity-90 disabled:opacity-60"
          >
            {pending ? "Deleting…" : "Confirm delete"}
          </button>
          <button
            type="button"
            onClick={() => setConfirm(false)}
            disabled={pending}
            className="btn btn-ghost h-9 px-3 text-xs"
          >
            Cancel
          </button>
        </span>
      ) : (
        <button
          type="button"
          onClick={() => setConfirm(true)}
          className="btn btn-ghost h-9 px-3 text-xs text-danger hover:bg-danger/10"
        >
          <Icon name="x" size={14} /> Delete
        </button>
      )}
      {error ? <p className="text-xs text-danger">{error}</p> : null}
    </div>
  );
}
