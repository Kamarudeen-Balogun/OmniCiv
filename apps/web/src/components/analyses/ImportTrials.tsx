"use client";

import { useRef, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { Chip } from "@/components/ui/Chip";
import { parseSpreadsheet } from "@/lib/import/spreadsheet";
import { IMPORT_SCHEMAS, resolveGrid, type ResolveResult } from "@/lib/import/resolver";

type Preview = {
  result: ResolveResult;
  sourceName: string;
  kind: string;
};

const KIND_LABEL: Record<string, string> = {
  csv: "CSV",
  tsv: "Tab-separated",
  xlsx: "Excel (.xlsx)",
};

/**
 * Import a method's trial table from a spreadsheet. Parses .csv/.tsv/.xlsx in
 * the browser, fuzzy-maps the columns to the method's expected fields, and
 * shows a full preview (mapping + rows + any warnings) before the user applies
 * it. Applying only fills the editable trial table — the user still reviews and
 * can edit every value, and the engine still recomputes server-side on save.
 */
export function ImportTrials({
  method,
  onImport,
}: {
  method: string;
  onImport: (rows: Array<Record<string, number>>) => void;
}) {
  const schema = IMPORT_SCHEMAS[method];
  const [open, setOpen] = useState(false);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  if (!schema) return null;

  async function handleFile(file: File | undefined | null) {
    if (!file) return;
    setError(null);
    setPreview(null);
    setBusy(true);
    try {
      const { grid, kind, sourceName } = await parseSpreadsheet(file);
      const result = resolveGrid(grid, schema);
      setPreview({ result, sourceName, kind });
      if (!result.ok && result.error) setError(result.error);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't read that file.");
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  function apply() {
    if (preview?.result.ok) {
      onImport(preview.result.rows);
      reset();
      setOpen(false);
    }
  }
  function reset() {
    setPreview(null);
    setError(null);
  }

  // Build a ready-to-fill CSV from the schema (header + representative rows) and
  // download it, so the user sees exactly which columns the importer expects.
  function downloadTemplate() {
    const header = schema.fields.map((f) => (f.unit ? `${f.label} (${f.unit})` : f.label));
    const depth = Math.max(1, ...schema.fields.map((f) => f.sample?.length ?? 0));
    const lines = [header.join(",")];
    for (let i = 0; i < depth; i++) {
      lines.push(schema.fields.map((f) => f.sample?.[i] ?? "").join(","));
    }
    const blob = new Blob([lines.join("\r\n") + "\r\n"], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `omniciv-${schema.method}-template.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex w-full items-center gap-2 rounded-lg border border-dashed border-border bg-surface-2/40 px-3 py-2 text-left text-xs text-muted transition-colors hover:border-primary hover:text-text"
      >
        <Icon name="upload" size={15} className="text-primary" />
        <span className="font-medium">Import {schema.title.toLowerCase()} from a spreadsheet</span>
        <span className="ml-auto flex items-center gap-1 text-faint">
          .csv · .xlsx <Icon name="chevron-right" size={13} />
        </span>
      </button>
    );
  }

  const r = preview?.result;

  return (
    <div className="rounded-lg border border-border bg-surface-2/30 p-3">
      <div className="flex items-center justify-between gap-2">
        <p className="flex items-center gap-2 text-sm font-medium">
          <Icon name="upload" size={16} className="text-primary" />
          Import from spreadsheet
        </p>
        <button
          type="button"
          onClick={() => {
            reset();
            setOpen(false);
          }}
          className="btn btn-ghost h-7 px-2 text-xs"
          aria-label="Close import"
        >
          <Icon name="x" size={14} /> Close
        </button>
      </div>

      {/* Accepted-data documentation. */}
      <div className="mt-2 rounded-md border border-border bg-surface p-2.5">
        <div className="flex items-center justify-between gap-2">
          <p className="flex items-center gap-1.5 text-xs font-medium text-faint">
            <Icon name="table" size={13} /> Columns this reads
          </p>
          <button
            type="button"
            onClick={downloadTemplate}
            className="flex items-center gap-1 text-[11px] font-medium text-primary hover:underline"
          >
            <Icon name="copy" size={12} /> Download CSV template
          </button>
        </div>
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {schema.fields.map((f) => (
            <Chip key={f.key} variant="info" icon="list">
              {f.label}
              {f.unit ? ` (${f.unit})` : ""}
            </Chip>
          ))}
        </div>
        <p className="mt-1.5 text-[11px] leading-relaxed text-muted">
          {schema.hint} Headers are matched loosely — e.g.{" "}
          {schema.fields.map((f, i) => (
            <span key={f.key}>
              {i > 0 ? "; " : ""}
              <span className="text-faint">“{f.aliases.slice(0, 3).join("”, “")}”</span>
            </span>
          ))}
          . Accepts <span className="text-faint">.csv</span>,{" "}
          <span className="text-faint">.tsv</span>, <span className="text-faint">.xlsx</span> — first sheet, first
          header row.
        </p>
      </div>

      {/* Dropzone / file picker. */}
      {!preview ? (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            void handleFile(e.dataTransfer.files?.[0]);
          }}
          className={`mt-2 flex flex-col items-center justify-center gap-1 rounded-md border border-dashed px-3 py-6 text-center transition-colors ${
            dragOver ? "border-primary bg-accent-soft/40" : "border-border"
          }`}
        >
          <Icon name={busy ? "activity" : "upload"} size={20} className={busy ? "animate-spin text-primary" : "text-faint"} />
          <p className="text-xs text-muted">
            {busy ? "Reading…" : "Drag a file here, or"}{" "}
            {!busy ? (
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                className="font-medium text-primary hover:underline"
              >
                browse
              </button>
            ) : null}
          </p>
          <input
            ref={inputRef}
            type="file"
            accept=".csv,.tsv,.txt,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            className="hidden"
            onChange={(e) => void handleFile(e.target.files?.[0])}
          />
        </div>
      ) : null}

      {/* Error (parse failed or nothing resolved). */}
      {error && !r?.ok ? (
        <div className="mt-2 flex items-start gap-2 rounded-md border border-danger/40 bg-danger/5 p-2.5 text-xs text-danger">
          <Icon name="shield" size={14} className="mt-px shrink-0" />
          <div>
            <p className="font-medium">{error}</p>
            <button type="button" onClick={reset} className="mt-1 font-medium underline">
              Try another file
            </button>
          </div>
        </div>
      ) : null}

      {/* Preview of a successful resolve. */}
      {r?.ok && preview ? (
        <div className="mt-2 space-y-2">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <Chip variant="verified" icon="check">
              {r.rows.length} rows resolved
            </Chip>
            <span className="text-muted">
              from <span className="font-medium text-text">{preview.sourceName}</span> ·{" "}
              {KIND_LABEL[preview.kind] ?? preview.kind}
            </span>
          </div>

          {/* Column mapping. */}
          <div className="rounded-md border border-border bg-surface p-2">
            <p className="mb-1 text-[11px] font-medium uppercase tracking-wide text-faint">Column mapping</p>
            <div className="flex flex-col gap-1">
              {schema.fields.map((f) => {
                const col = r.mapping[f.key];
                const src =
                  col == null
                    ? "—"
                    : r.headerRow
                      ? r.headerRow[col]?.trim() || `Column ${col + 1}`
                      : `Column ${col + 1}`;
                return (
                  <div key={f.key} className="flex items-center gap-2 text-xs">
                    <span className="min-w-0 flex-1 truncate text-muted">
                      <span className="font-mono text-faint">{src}</span>
                    </span>
                    <Icon name="arrow-right" size={12} className="shrink-0 text-faint" />
                    <span className="min-w-0 flex-1 truncate text-right font-medium">
                      {f.label}
                      {f.unit ? <span className="text-faint"> ({f.unit})</span> : null}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* First few resolved rows. */}
          <div className="overflow-x-auto rounded-md border border-border">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-border bg-surface-2/60 text-left text-faint">
                  <th className="px-2 py-1 font-medium">#</th>
                  {schema.fields.map((f) => (
                    <th key={f.key} className="px-2 py-1 font-medium">
                      {f.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {r.rows.slice(0, 6).map((row, i) => (
                  <tr key={i} className="border-b border-border/60 last:border-0">
                    <td className="px-2 py-1 text-faint">{i + 1}</td>
                    {schema.fields.map((f) => (
                      <td key={f.key} className="px-2 py-1 font-mono">
                        {row[f.key]}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            {r.rows.length > 6 ? (
              <p className="px-2 py-1 text-[11px] text-faint">+{r.rows.length - 6} more rows</p>
            ) : null}
          </div>

          {/* Warnings (non-blocking). */}
          {r.warnings.length ? (
            <div className="flex flex-col gap-1">
              {r.warnings.map((w, i) => (
                <p key={i} className="flex items-start gap-1.5 text-[11px] text-warning">
                  <Icon name="sparkle" size={12} className="mt-px shrink-0" /> {w}
                </p>
              ))}
            </div>
          ) : null}

          <div className="flex items-center gap-2 pt-0.5">
            <button type="button" onClick={apply} className="btn btn-primary h-9 px-4 text-sm">
              <Icon name="check" size={15} /> Replace table with {r.rows.length} rows
            </button>
            <button type="button" onClick={reset} className="btn btn-ghost h-9 px-3 text-sm">
              <Icon name="refresh" size={14} /> Another file
            </button>
          </div>
          <p className="text-[11px] text-muted">
            This replaces the rows in the table below. You can still edit any value before computing.
          </p>
        </div>
      ) : null}
    </div>
  );
}
