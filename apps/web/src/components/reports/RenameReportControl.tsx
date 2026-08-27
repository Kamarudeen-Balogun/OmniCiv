"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/ui/Icon";
import { useToast } from "@/components/ui/Toast";
import { renameReportAction } from "@/app/(app)/reports/actions";

/**
 * RenameReportControl — inline rename of a report title. The slug stays stable
 * (server-side), so the URL and any links keep working after a rename.
 */
export function RenameReportControl({
  projectSlug,
  reportSlug,
  title,
}: {
  projectSlug: string;
  reportSlug: string;
  title: string;
}) {
  const router = useRouter();
  const toast = useToast();
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(title);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function cancel() {
    setEditing(false);
    setValue(title);
    setError(null);
  }

  function save() {
    const next = value.trim();
    if (!next || next === title) return cancel();
    setError(null);
    start(async () => {
      const res = await renameReportAction({ projectSlug, reportSlug, title: next });
      if (res.ok) {
        setEditing(false);
        toast.success("Report renamed", next);
        router.refresh();
      } else {
        setError(res.error);
      }
    });
  }

  if (editing) {
    return (
      <div>
        <div className="flex items-center gap-2">
          <input
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") save();
              if (e.key === "Escape") cancel();
            }}
            className="input h-10 w-72 max-w-full text-lg font-semibold"
            autoFocus
            disabled={pending}
          />
          <button type="button" onClick={save} disabled={pending} className="btn btn-primary h-10 px-3">
            {pending ? "Saving…" : "Save"}
          </button>
          <button type="button" onClick={cancel} disabled={pending} className="btn btn-ghost h-10 px-3">
            Cancel
          </button>
        </div>
        {error ? <p className="mt-1 text-xs text-danger">{error}</p> : null}
      </div>
    );
  }
  return (
    <div className="flex items-center gap-2">
      <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
      <button
        type="button"
        onClick={() => setEditing(true)}
        className="btn btn-ghost h-8 px-2 text-xs text-muted"
        title="Rename report"
      >
        <Icon name="file-text" size={14} /> Rename
      </button>
    </div>
  );
}
