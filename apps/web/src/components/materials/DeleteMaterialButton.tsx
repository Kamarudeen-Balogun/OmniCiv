"use client";

import { useState } from "react";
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
    const res = await deleteMaterialAction(slug);
    if (res.ok) {
      setOpen(false);
      toast.success("Material deleted");
      setStatus("done");
      // Push alone — never follow it with router.refresh(). The refresh
      // re-renders the CURRENT (now deleted) route and cancels/leaves the
      // navigation (same defect class as the project delete, 2026-12-01).
      // The push itself fetches fresh data for /materials.
      router.push("/materials");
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
          // Warm the library while the member reads the warning — same
          // cold-push lag as the project delete (see DeleteProjectButton).
          router.prefetch("/materials");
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
        busyLabel={status === "done" ? "Deleted — going back…" : "Deleting…"}
        description="This permanently removes the material and its spec sheet from your workspace library. Analyses that already used it keep their saved inputs — a report never recomputes."
      />
    </>
  );
}
