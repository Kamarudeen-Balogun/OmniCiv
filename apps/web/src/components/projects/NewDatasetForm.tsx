"use client";

import { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { Route } from "next";
import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { useToast } from "@/components/ui/Toast";
import { createDatasetAction } from "@/app/(app)/projects/[id]/data/actions";
import { IMPORT_SCHEMAS, buildTemplateCsv } from "@/lib/import/resolver";
import { resolveDatasetGrid, resolveDatasetMethod } from "@/lib/compute/dataset-prefill";
import { screenUploadText, UPLOAD_MAX_BYTES } from "@/lib/import/screen";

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

function parseGrid(text: string): { columns: string[]; rows: string[][] } | null {
  const s = summarize(text);
  if (!s || s.columns.length === 0) return null;
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  const first = lines[0];
  const delim = first.includes("\t") ? "\t" : first.includes(",") ? "," : first.includes(";") ? ";" : ",";
  return {
    columns: s.columns,
    rows: lines.slice(1).map((l) => l.split(delim).map((c) => c.trim())),
  };
}

const SCHEMA_OPTIONS = Object.values(IMPORT_SCHEMAS);

/**
 * Register a dataset for a project — by file upload or by pasting.
 *
 * The accepted file structure is published on the form itself: pick a kind
 * and the form shows the exact columns it expects (with units), the minimum
 * rows, the header spellings it accepts, and a downloadable template CSV.
 * Near-miss headers are corrected, not rejected — the resolver matches
 * "Cell presure" to Cell pressure σ₃ and says so in the preview, and the
 * server re-does the match authoritatively on save. Every upload is
 * screened before it is accepted (size, binary, markup, formula cells)
 * and stored under a random name, never the filename you picked.
 */
export function NewDatasetForm({ projectSlug }: { projectSlug: string }) {
  const router = useRouter();
  const toast = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState("");
  const [kindSel, setKindSel] = useState("");
  const [customKind, setCustomKind] = useState("");
  const [standard, setStandard] = useState("");
  const [data, setData] = useState("");
  const [upload, setUpload] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Plain useState, not useTransition — a transition's pending flag only
  // clears once the navigation's server render settles (see CreateClassForm).
  const [status, setStatus] = useState<"idle" | "busy" | "done">("idle");
  const [saved, setSaved] = useState<{ slug: string; corrections: string[]; storedAs: string | null } | null>(null);
  const pending = status !== "idle";

  const preview = useMemo(() => summarize(data), [data]);
  const kind = kindSel === "__other" ? customKind : kindSel;
  const method = useMemo(() => (kind ? resolveDatasetMethod(kind) : null), [kind]);
  const schema = method ? IMPORT_SCHEMAS[method] : null;
  // Live resolution preview — same resolver the server runs on save.
  const resolution = useMemo(() => {
    if (!schema || !data.trim()) return null;
    const grid = parseGrid(data);
    if (!grid) return null;
    return resolveDatasetGrid(grid, method!);
  }, [schema, data, method]);
  const canSubmit = name.trim().length > 0 && !pending;

  function downloadTemplate() {
    if (!schema || !method) return;
    const blob = new Blob([buildTemplateCsv(schema)], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${method}-template.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function pickFile(file: File | undefined) {
    if (!file) return;
    if (file.size > UPLOAD_MAX_BYTES) {
      setError(`That file is ${(file.size / 1_000_000).toFixed(1)} MB — the limit is 1 MB. Split the data or paste fewer rows.`);
      return;
    }
    const text = await file.text();
    const screened = screenUploadText(text);
    if (!screened.ok) {
      setError(screened.error);
      return;
    }
    setError(null);
    setData(text);
    setUpload(true);
    setFileName(file.name);
    if (!name.trim()) {
      setName(file.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ").trim());
    }
  }

  async function submit() {
    if (!canSubmit) return;
    setError(null);
    setStatus("busy");
    const res = await createDatasetAction({ projectSlug, name, kind, standard, data, upload });
    if (res.ok) {
      setSaved({ slug: res.slug, corrections: res.corrections ?? [], storedAs: res.storedAs ?? null });
      setStatus("done");
      toast.success("Dataset registered", name.trim());
    } else {
      setError(res.error);
      setStatus("idle");
    }
  }

  const field =
    "mt-1 h-10 w-full rounded-md border border-border bg-surface px-3 text-sm outline-none focus:border-primary";

  if (saved) {
    return (
      <div className="mx-auto max-w-2xl">
        <div className="card space-y-3 p-6">
          <p className="flex items-center gap-2 font-medium">
            <Icon name="check" size={18} className="text-success" /> Dataset registered
          </p>
          {saved.corrections.length > 0 ? (
            <div>
              <p className="text-sm text-muted">Headers corrected on upload:</p>
              <ul className="mt-1 space-y-1 text-sm">
                {saved.corrections.map((c) => (
                  <li key={c} className="flex items-start gap-2">
                    <Icon name="check" size={14} className="mt-0.5 shrink-0 text-accent" /> {c}
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <p className="text-sm text-muted">No header corrections needed — the columns matched the schema exactly.</p>
          )}
          {saved.storedAs ? (
            <p className="text-xs text-muted">
              Stored as <span className="mono">{saved.storedAs}</span> — a random name, not the file you picked.
            </p>
          ) : null}
          <div className="flex justify-end pt-1">
            <Link href={`/projects/${projectSlug}/data` as Route} className="btn btn-primary h-10 px-5">
              Open dataset
            </Link>
          </div>
        </div>
      </div>
    );
  }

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
            <select
              value={kindSel}
              onChange={(e) => setKindSel(e.target.value)}
              className={field}
            >
              <option value="">No kind yet</option>
              {SCHEMA_OPTIONS.map((s) => (
                <option key={s.method} value={s.method}>
                  {s.title}
                </option>
              ))}
              <option value="__other">Other (no schema)</option>
            </select>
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

        {kindSel === "__other" ? (
          <label className="block">
            <span className="text-xs font-medium text-faint">Custom kind</span>
            <input
              value={customKind}
              onChange={(e) => setCustomKind(e.target.value)}
              placeholder="e.g. triaxial-cu, sieve"
              className={field}
            />
            <span className="mt-1.5 block text-xs text-faint">
              No schema matches this kind — the file is still screened, but its columns can&apos;t be checked until
              you pick a known kind.
            </span>
          </label>
        ) : null}

        {schema ? (
          <div className="rounded-md border border-info bg-info-soft/60 px-4 py-3 text-sm">
            <p className="font-medium">{schema.title}</p>
            <p className="mt-1 text-muted">{schema.hint}</p>
            <ul className="mt-2 space-y-1 text-muted">
              {schema.fields.map((f) => (
                <li key={f.key}>
                  <span className="mono text-text">{f.label}</span>
                  {f.unit ? ` (${f.unit})` : ""}
                  <span className="text-faint"> — also accepts: {f.aliases.slice(0, 4).join(", ")}</span>
                </li>
              ))}
            </ul>
            <p className="mt-2 text-muted">At least {schema.minRows} usable rows.</p>
            <button type="button" onClick={downloadTemplate} className="btn btn-ghost mt-3 h-9">
              <Icon name="download" size={15} /> Download template CSV
            </button>
          </div>
        ) : null}

        <div>
          <span className="text-xs font-medium text-faint">Data — upload a file or paste it</span>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <input
              ref={fileRef}
              type="file"
              accept=".csv,.tsv,.txt"
              className="hidden"
              onChange={(e) => {
                void pickFile(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
            <button type="button" onClick={() => fileRef.current?.click()} className="btn btn-ghost h-10">
              <Icon name="upload" size={16} /> Choose file
            </button>
            {fileName ? (
              <span className="inline-flex items-center gap-1.5 text-xs text-muted">
                <Icon name="check" size={13} className="text-accent" /> {fileName}
              </span>
            ) : (
              <span className="text-xs text-faint">CSV, TSV or plain text — 1 MB max. Or paste below.</span>
            )}
          </div>
          <textarea
            value={data}
            onChange={(e) => {
              setData(e.target.value);
              setUpload(false);
              setFileName(null);
            }}
            rows={6}
            placeholder={"depth,moisture,density\n1.5,18.2,1.92\n3.0,21.7,1.88"}
            className="mono mt-3 w-full rounded-md border border-border bg-surface px-3 py-2 text-xs outline-none focus:border-primary"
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
          {resolution && !resolution.ok ? (
            <p className="mt-1.5 flex items-start gap-2 text-xs text-danger">
              <Icon name="shield" size={13} className="mt-px shrink-0" /> {resolution.error}
            </p>
          ) : null}
          {resolution?.ok && resolution.warnings.length > 0 ? (
            <ul className="mt-1.5 space-y-1">
              {resolution.warnings.map((w) => (
                <li key={w} className="flex items-start gap-2 text-xs text-muted">
                  <Icon name="check" size={13} className="mt-px shrink-0 text-accent" /> {w}
                </li>
              ))}
            </ul>
          ) : null}
        </div>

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
            {status === "busy" ? "Saving…" : "Register dataset"}
          </button>
        </div>
      </form>

      <p className="mt-3 flex items-center gap-2 px-1 text-xs text-muted">
        <Icon name="shield" size={13} className="shrink-0 text-accent" />
        Every file is screened before it is accepted (size, binary content, markup, spreadsheet formulas) and stored
        under a random name — the file is read as plain text and never run. Run Validate on the Data tab to confirm
        the dataset against its schema.
      </p>
    </div>
  );
}
