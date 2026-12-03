"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/ui/Icon";
import { useToast } from "@/components/ui/Toast";
import type { UserView } from "@/lib/auth";
import { updateProfileAction } from "@/app/(app)/settings/actions";

/**
 * Profile section of Settings. Shows the current identity and, on Edit, an
 * inline field to change the display name. Saving writes the profile and
 * refreshes the route so the new name appears here and in the shell (top bar,
 * sidebar) at once. Email is tied to the account and shown read-only.
 */
export function ProfileCard({ user }: { user: UserView | null }) {
  const router = useRouter();
  const toast = useToast();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(user?.name ?? "");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function open() {
    setName(user?.name ?? "");
    setError(null);
    setEditing(true);
  }

  function save() {
    const trimmed = name.trim();
    if (!trimmed || pending) return;
    setError(null);
    start(async () => {
      const res = await updateProfileAction({ fullName: trimmed });
      if (res.ok) {
        setEditing(false);
        toast.success("Profile saved", trimmed);
        router.refresh();
      } else {
        setError(res.error);
      }
    });
  }

  return (
    <details className="card group">
      <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 [&::-webkit-details-marker]:hidden">
        <h2 className="text-sm font-semibold">Profile</h2>
        <Icon name="chevron-down" size={16} className="text-faint transition-transform group-open:rotate-180" />
      </summary>
      <div className="flex items-center gap-4 border-t border-border p-4">
        <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-primary text-lg font-bold text-primary-fg">
          {user?.initials ?? "OC"}
        </span>

        {editing ? (
          <form
            className="min-w-0 flex-1"
            onSubmit={(e) => {
              e.preventDefault();
              save();
            }}
          >
            <label className="block">
              <span className="text-xs font-medium text-faint">Display name</span>
              <input
                autoFocus
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={120}
                placeholder="Your name"
                className="mt-1 h-10 w-full rounded-md border border-border bg-surface px-3 text-sm outline-none focus:border-primary"
              />
            </label>
            {error ? <p className="mt-1.5 text-xs text-danger">{error}</p> : null}
            <p className="mt-1.5 text-xs text-faint">
              {user?.email ?? "Not signed in"} · email is tied to your account
            </p>
          </form>
        ) : (
          <div className="min-w-0 flex-1">
            <p className="break-words font-medium">{user?.name ?? "Guest"}</p>
            <p className="truncate text-sm text-muted">{user?.email ?? "Not signed in"}</p>
          </div>
        )}

        {editing ? (
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setEditing(false)}
              disabled={pending}
              className="btn btn-ghost h-9"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={save}
              disabled={pending || name.trim().length === 0}
              className="btn btn-primary h-9 disabled:opacity-60"
            >
              <Icon name={pending ? "activity" : "check"} size={15} className={pending ? "animate-spin" : ""} />
              {pending ? "Saving…" : "Save"}
            </button>
          </div>
        ) : (
          <button type="button" onClick={open} className="btn btn-ghost h-9 shrink-0">
            <Icon name="pencil" size={15} /> Edit
          </button>
        )}
      </div>
    </details>
  );
}
