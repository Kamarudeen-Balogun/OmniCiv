"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { Route } from "next";
import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { useToast } from "@/components/ui/Toast";
import { createDatasetAction } from "@/app/(app)/projects/[id]/data/actions";

/** Presentational mirror of the server's parser — the server recomputes this
 *  authoritatively on save, so this is only for the live preview. */
function summarize(text: string): { rowCount: number; columns: string[] } | null {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  if (lines.length === 0) return null;
  const first = lines[0];
  const delim = first.includes("\t") ? "\t" : first.includes(",") ? "," : first.includes(";") ? ";" : ",";
  const columns = first
    .split(delim)
    .map((c) => c.trim())
    .filter(Boolean);
  return { rowCount: Math.max(0, lines.length - 1), columns };
}

/**
 * Register a dataset for a project. Name is required; kind, source standard and
 * a pasted CSV/TSV are optional. Pasting data gives an honest row count and
 * column list right away. On success we return to the project's Data tab.
 */
export function NewDatasetForm({ projectSlug }: { projectSlug: string }) {
  const router = useRouter();
  const toast = useToast();
  const [name, setName] = useState("");
  const [kind, setKind] = useState("");
  const [standard, setStandard] = useState("");
  const [data, setData] = useState("");
  const [error, setError] = useState<string | null>(null);
  // Plain useState, not useTransition — a transition's pending flag only
  // clears once the navigation's server render settles (see CreateClassForm).
  const [status, setStatus] = useState<"idle" | "busy" | "done">("idle");
  const pending = status !== "idle";

  const preview = useMemo(() => summarize(data), [data]);
  const canSubmit = name.trim().length > 0 && !pending;

  async function submit() {
    if (!canSubmit) return;
    setError(null);
    setStatus("busy");
    const res = await createDatasetAction({ projectSlug, name, kind, standard, data });
    if (res.ok) {
      toast.success("Dataset registered", name.trim());
      setStatus("done");
      router.push(`/projects/${projectSlug}/data` as Route);
      router.refresh();
    } else {
      setError(res.error);
      setStatus("idle");
    }
  }

  const field =
    "mt-1 h-10 w-full rounded-md border border-border bg-surface px-3 text-sm outline-none focus:border-primary";

  return (
    <div className="mx-auto max-w-2xl">
      <form
        className="card space-y-5 p-6"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <label className="block">
          <span className="text-xs font-medium text-faint">
            Dataset name <span className="text-danger">*</span>
          </span>
          <input
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Borehole BH-03 — triaxial CU series"
            className={field}
          />
        </label>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="text-xs font-medium text-faint">Kind / schema</span>
            <input
              value={kind}
              onChange={(e) => setKind(e.target.value)}
              placeholder="e.g. triaxial-cu, atterberg, sieve"
              className={field}
            />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-faint">Source standard</span>
            <input
              value={standard}
              onChange={(e) => setStandard(e.target.value)}
              placeholder="e.g. BS 1377-2"
              className={field}
            />
          </label>
        </div>

        <label className="block">
          <span className="text-xs font-medium text-faint">Paste data (CSV / TSV)</span>
          <textarea
            value={data}
            onChange={(e) => setData(e.target.value)}
            rows={6}
            placeholder={"depth,moisture,density\n1.5,18.2,1.92\n3.0,21.7,1.88"}
            className="mono mt-1 w-full rounded-md border border-border bg-surface px-3 py-2 text-xs outline-none focus:border-primary"
          />
          {preview ? (
            <span className="mt-1.5 inline-flex items-center gap-1.5 text-xs text-accent">
              <Icon name="check" size={13} />
              {preview.columns.length} column{preview.columns.length === 1 ? "" : "s"} · {preview.rowCount} row
              {preview.rowCount === 1 ? "" : "s"} detected
              {preview.columns.length > 0 ? ` — ${preview.columns.slice(0, 6).join(", ")}` : ""}
            </span>
          ) : (
            <span className="mt-1.5 block text-xs text-faint">
              First row is treated as the header. Optional — you can register the dataset without data.
            </span>
          )}
        </label>

        {error ? (
          <p className="flex items-start gap-2 text-sm text-danger">
            <Icon name="shield" size={15} className="mt-px shrink-0" /> {error}
          </p>
        ) : null}

        <div className="flex items-center justify-between gap-3 pt-1">
          <Link href={`/projects/${projectSlug}/data` as Route} className="btn btn-ghost h-10">
            Cancel
          </Link>
          <button type="submit" disabled={!canSubmit} className="btn btn-primary h-10 px-5 disabled:opacity-60">
            <Icon name={pending ? "activity" : "plus"} size={16} className={pending ? "animate-spin" : ""} />
            {status === "done" ? "Saved — opening…" : status === "busy" ? "Saving…" : "Register dataset"}
          </button>
        </div>
      </form>

      <p className="mt-3 flex items-center gap-2 px-1 text-xs text-muted">
        <Icon name="shield" size={13} className="shrink-0 text-accent" />
        File upload to storage and automatic validation against the standard schema are coming. For now this
        records the dataset and its verified row count in the project, marked <span className="mono">pending</span>.
      </p>
    </div>
  );
}
