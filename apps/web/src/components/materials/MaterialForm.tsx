"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import type { Route } from "next";
import { Icon } from "@/components/ui/Icon";
import { useToast } from "@/components/ui/Toast";
import {
  AUTHORABLE_SOURCES,
  MATERIAL_CATEGORIES,
  type Material,
  type MaterialCategory,
  type MaterialParam,
  type MaterialSource,
} from "@/lib/data/materials";
import { createMaterialAction, updateMaterialAction } from "@/app/(app)/materials/actions";

/**
 * Create / edit a material. One form drives three paths:
 *   - New material           (no initial, no editSlug)
 *   - Duplicate to customise (initial from a Library row, no editSlug → creates)
 *   - Edit                   (initial + editSlug → updates in place)
 * Parameters are a live list of {label, value, unit} rows the user grows or
 * trims, so a material can carry as many characteristic values as it needs.
 */
export function MaterialForm({ initial, editSlug }: { initial?: Material; editSlug?: string }) {
  const router = useRouter();
  const toast = useToast();
  const editMode = !!editSlug;

  const [name, setName] = useState(initial?.name ?? "");
  const [key, setKey] = useState(initial?.key ?? "");
  const [category, setCategory] = useState<MaterialCategory>(initial?.category ?? "Soil");
  const [source, setSource] = useState<MaterialSource>(
    initial && AUTHORABLE_SOURCES.includes(initial.source) ? initial.source : "Custom",
  );
  const [standard, setStandard] = useState(initial?.standard ?? "");
  const [summary, setSummary] = useState(initial?.summary ?? "");
  const [params, setParams] = useState<MaterialParam[]>(
    initial?.params.length ? initial.params.map((p) => ({ ...p })) : [{ label: "", value: "", unit: "" }],
  );
  const [error, setError] = useState<string | null>(null);
  // Plain useState, not useTransition — a transition's pending flag only
  // clears once the navigation's server render settles (see CreateClassForm).
  const [status, setStatus] = useState<"idle" | "busy" | "done">("idle");
  const pending = status !== "idle";

  const canSubmit = name.trim().length > 0 && !pending;

  function setParam(i: number, patch: Partial<MaterialParam>) {
    setParams((rows) => rows.map((r, idx) => (idx === i ? { ...r, ...patch } : r)));
  }
  function addParam() {
    setParams((rows) => [...rows, { label: "", value: "", unit: "" }]);
  }
  function removeParam(i: number) {
    setParams((rows) => (rows.length === 1 ? rows : rows.filter((_, idx) => idx !== i)));
  }

  async function submit() {
    if (!canSubmit) return;
    setError(null);
    const input = { name, key, category, source, standard, summary, params };
    setStatus("busy");
    const res = editMode
      ? await updateMaterialAction(editSlug, input)
      : await createMaterialAction(input);
    if (res.ok) {
      toast.success(editMode ? "Material saved" : "Material created", name.trim());
      setStatus("done");
      router.push(`/materials/${res.slug}` as Route);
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
            Material name <span className="text-danger">*</span>
          </span>
          <input
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Stiff clay (CH)"
            className={field}
          />
        </label>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="text-xs font-medium text-faint">Category</span>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as MaterialCategory)}
              className={field}
            >
              {MATERIAL_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="text-xs font-medium text-faint">Source</span>
            <select
              value={source}
              onChange={(e) => setSource(e.target.value as MaterialSource)}
              className={field}
            >
              {AUTHORABLE_SOURCES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="text-xs font-medium text-faint">Source standard</span>
            <input
              value={standard}
              onChange={(e) => setStandard(e.target.value)}
              placeholder="e.g. BS 1377-2"
              className={field}
            />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-faint">Machine key</span>
            <input
              value={key}
              onChange={(e) => setKey(e.target.value)}
              placeholder="auto — e.g. soil.clay.stiff"
              className={`${field} mono`}
            />
          </label>
        </div>

        <label className="block">
          <span className="text-xs font-medium text-faint">Summary</span>
          <textarea
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            rows={2}
            placeholder="One line on what this material is and where it applies (optional)"
            className="mt-1 w-full rounded-md border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-primary"
          />
        </label>

        {/* Parameters — a growable list of characteristic values */}
        <div>
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-faint">Characteristic parameters</span>
            <button
              type="button"
              onClick={addParam}
              className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
            >
              <Icon name="plus" size={13} /> Add parameter
            </button>
          </div>
          <div className="mt-2 space-y-2">
            {params.map((p, i) => (
              <div key={i} className="flex items-center gap-2">
                <input
                  value={p.label}
                  onChange={(e) => setParam(i, { label: e.target.value })}
                  placeholder="Symbol / label (e.g. φ′)"
                  className="mono h-9 w-1/3 rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                />
                <input
                  value={p.value}
                  onChange={(e) => setParam(i, { value: e.target.value })}
                  placeholder="Value"
                  className="mono h-9 flex-1 rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                />
                <input
                  value={p.unit}
                  onChange={(e) => setParam(i, { unit: e.target.value })}
                  placeholder="Unit"
                  className="mono h-9 w-24 rounded-md border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
                />
                <button
                  type="button"
                  onClick={() => removeParam(i)}
                  disabled={params.length === 1}
                  aria-label="Remove parameter"
                  className="grid h-9 w-9 shrink-0 place-items-center rounded-md text-faint hover:bg-surface-2 hover:text-danger disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-faint"
                >
                  <Icon name="x" size={15} />
                </button>
              </div>
            ))}
          </div>
        </div>

        {error ? (
          <p className="flex items-start gap-2 text-sm text-danger">
            <Icon name="shield" size={15} className="mt-px shrink-0" /> {error}
          </p>
        ) : null}

        <div className="flex items-center justify-between gap-3 border-t border-border pt-4">
          <Link
            href={(editMode ? `/materials/${editSlug}` : "/materials") as Route}
            className="btn btn-ghost h-10"
          >
            Cancel
          </Link>
          <button type="submit" disabled={!canSubmit} className="btn btn-primary h-10 px-5 disabled:opacity-60">
            <Icon
              name={pending ? "activity" : editMode ? "check" : "plus"}
              size={16}
              className={pending ? "animate-spin" : ""}
            />
            {status === "done"
              ? editMode
                ? "Saved — opening…"
                : "Created — opening…"
              : pending
                ? "Saving…"
                : editMode
                  ? "Save changes"
                  : "Create material"}
          </button>
        </div>
      </form>

      <p className="mt-3 flex items-center gap-2 px-1 text-xs text-muted">
        <Icon name="shield" size={13} className="shrink-0 text-accent" />
        Saved to your workspace library — edit or update it any time. Shared library materials stay
        read-only.
      </p>
    </div>
  );
}
