"use client";

import { useState, useTransition } from "react";
import { useToast } from "@/components/ui/Toast";
import { acceptInviteAction } from "@/components/collab/actions";

/**
 * "Join project" button on the invite accept page. The server action
 * redirects to the project on success; a failure (invite used, expired,
 * or already a member with a different role) shows as a toast.
 */
export function AcceptInviteButton({ token }: { token: string }) {
  const toast = useToast();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <div>
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            setError(null);
            const res = await acceptInviteAction(token);
            // The action redirects on success, so reaching here means it failed.
            if (res && !res.ok) {
              setError(res.error);
              toast.error("Could not join the project", res.error);
            }
          })
        }
        className="btn btn-primary h-11 w-full px-4 text-sm disabled:opacity-50"
      >
        {pending ? "Joining…" : "Join project"}
      </button>
      {error ? <p className="mt-2 text-xs text-danger">{error}</p> : null}
    </div>
  );
}
